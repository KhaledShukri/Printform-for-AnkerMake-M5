"""Builds the realistic shape library (dist/library/<kind>.bin) from reviewed STL files.

Each source STL was made once with the Photo to 3D Cloud (FLUX image -> Hunyuan3D-2.1) and checked by eye.
Steps: keep the big closed parts, cut a small flat base so the model stands on the print bed, reduce the
triangle count while the surface stays closed, then store a compact file the page loads on demand.

Usage (needs trimesh, numpy, fast_simplification):
    python qa/build_shape_library.py <folder with kind.stl files> [kind ...]
    python qa/build_shape_library.py --convert      (rewrites older PFL1 files in dist/library as PFL2)

File format PFL2 (little endian, 10 Dec 2026): b'PFL2', uint32 vertices, uint32 triangles, uint8 index bytes (2 or 4),
uint8 position bytes (2 or 4), 2 padding bytes, 3 x float32 original extents, then ONE zlib block holding the
positions (all x, then all y, then all z; uint16 steps 0..65535 across each axis, or float32 0..1 when 16-bit steps
would flatten a triangle) followed by the indices. About 30% smaller than PFL1 (same header,
then 3 x float32 per vertex and the indices, uncompressed), which the page still reads.
"""
import struct
import sys
import zlib
from pathlib import Path

import numpy as np

try:  # only needed to build from STL files; --convert works without them
    import fast_simplification
    import trimesh
except ImportError:
    fast_simplification = trimesh = None

OUT = Path(__file__).resolve().parent.parent / 'dist' / 'library'
TARGET = 40_000
# Share of the height cut off at the bottom to make a flat standing base (round bottoms need more).
BASE = {'apple': 0.05, 'car': 0.05, 'icecream': 0.08, 'mushroom': 0.01, 'bulb': 0.02, 'pawn': 0.01, 'dumbbell': 0.06}


def closed_parts(mesh):
    parts = mesh.split(only_watertight=False)
    top = max(len(p.faces) for p in parts)
    keep = [p for p in parts if len(p.faces) >= 0.05 * top]
    if not all(p.is_watertight for p in keep):
        raise ValueError('open part')
    return trimesh.util.concatenate(keep) if len(keep) > 1 else keep[0]


def reduce(mesh):
    if len(mesh.faces) <= TARGET:
        return mesh
    for agg, target in ((3, TARGET), (2, int(TARGET * 1.2)), (1, int(TARGET * 1.4))):
        v, f = fast_simplification.simplify(mesh.vertices.astype(np.float32), mesh.faces.astype(np.int32),
                                            target_count=target, agg=agg)
        out = trimesh.Trimesh(v, f, process=True)
        out.update_faces(out.nondegenerate_faces())
        out.update_faces(out.unique_faces())
        out.remove_unreferenced_vertices()
        try:
            return closed_parts(out)
        except ValueError:
            continue
    raise ValueError('could not reduce and stay closed')


def fans(faces):
    """For each vertex, the groups of its triangles joined by shared edges. More than one group = a pinched point
    (two parts touching at one point), which the page's closed-solid check refuses."""
    around = {}
    for i, tri in enumerate(faces):
        for v in tri:
            around.setdefault(int(v), []).append(i)
    out = {}
    for v, tris in around.items():
        parent = {t: t for t in tris}

        def find(t):
            while parent[t] != t:
                parent[t] = parent[parent[t]]
                t = parent[t]
            return t
        seen = {}
        for t in tris:
            for w in faces[t]:
                w = int(w)
                if w == v:
                    continue
                if w in seen:
                    parent[find(t)] = find(seen[w])
                else:
                    seen[w] = t
        groups = {}
        for t in tris:
            groups.setdefault(find(t), []).append(t)
        if len(groups) > 1:
            out[v] = list(groups.values())
    return out


def unpinch(mesh):
    """Gives every group at a pinched point its own copy of the point, moved 0.2% of the model size towards
    that group's triangles, so the parts no longer touch. The surface stays closed."""
    pinched = fans(mesh.faces)
    if not pinched:
        return mesh
    vertices, faces = mesh.vertices.copy(), mesh.faces.copy()
    step = 0.002 * float(mesh.extents.max())
    extra = []
    for v, groups in pinched.items():
        for n, group in enumerate(groups):
            centre = vertices[faces[group].reshape(-1)].mean(axis=0)
            direction = centre - vertices[v]
            point = vertices[v] + step * direction / (np.linalg.norm(direction) or 1)
            index = v if n == 0 else len(vertices) + len(extra)
            if n:
                extra.append(point)
            else:
                vertices[v] = point
            for t in group:
                faces[t][faces[t] == v] = index
    out = trimesh.Trimesh(np.vstack([vertices, *extra]) if extra else vertices, faces, process=False)
    if not out.is_watertight or fans(out.faces):
        raise ValueError('pinched point could not be separated')
    return out


def separate(steps, faces):
    """Moves a point that shares its 16-bit step with another one step away, so no triangle turns flat.
    Returns the steps, or None when a triangle would still be flat (the caller then keeps exact floats)."""
    steps = steps.copy()
    for _ in range(16):
        _, first, inverse, counts = np.unique(steps, axis=0, return_index=True, return_inverse=True, return_counts=True)
        inverse = inverse.reshape(-1)
        moved = [i for i in np.where(counts[inverse] > 1)[0] if first[inverse[i]] != i]
        if not moved:
            break
        for n, i in enumerate(moved):
            axis = n % 3
            steps[i, axis] += 1 if steps[i, axis] < 65535 else -1
    else:
        return None
    a, b, c = (steps[faces[:, k]] for k in range(3))
    if not np.cross(b - a, c - a).any(axis=1).all():   # a flat triangle in whole steps
        return None
    return steps


def pack(unit, faces, ext):
    """PFL2 bytes from positions scaled 0..1 on each axis, the triangle indices and the original extents.
    Byte 13 holds the position size: 2 (uint16 steps) or 4 (float32, used when 16-bit steps would flatten a triangle)."""
    unit = np.clip(np.asarray(unit, dtype=np.float64), 0, 1)
    faces = np.asarray(faces).astype(np.int64)
    steps = separate(np.round(unit * 65535).astype(np.int64), faces)
    if steps is not None:
        positions, size = steps.astype('<u2').T.tobytes(), 2
    else:
        positions, size = unit.astype('<f4').T.tobytes(), 4
    wide = len(unit) > 65535
    idx = faces.astype('<u4' if wide else '<u2')
    body = positions + idx.tobytes()
    return b'PFL2' + struct.pack('<IIBB2x3f', len(unit), len(idx), 4 if wide else 2, size, *ext) + zlib.compress(body, 9)


def convert(path):
    """Rewrites one PFL1 file as PFL2. Returns (old size, new size)."""
    data = path.read_bytes()
    if data[:4] != b'PFL1':
        return len(data), len(data)
    vertices, triangles, index_bytes = struct.unpack_from('<IIB', data, 4)
    ext = struct.unpack_from('<3f', data, 16)
    unit = np.frombuffer(data, dtype='<f4', count=vertices * 3, offset=28).reshape(-1, 3)
    faces = np.frombuffer(data, dtype='<u4' if index_bytes == 4 else '<u2', count=triangles * 3, offset=28 + vertices * 12).reshape(-1, 3)
    packed = pack(unit, faces, ext)
    path.write_bytes(packed)
    return len(data), len(packed)


def build(kind, source):
    mesh = closed_parts(trimesh.load(source, force='mesh'))
    low, high = mesh.bounds[0][2], mesh.bounds[1][2]
    cut = low + BASE.get(kind, 0.015) * (high - low)
    mesh = mesh.slice_plane([0, 0, cut], [0, 0, 1], cap=True)
    mesh = unpinch(reduce(closed_parts(mesh)))
    if mesh.volume < 0:
        mesh.invert()
    lo, hi = mesh.bounds
    ext = hi - lo
    data = pack((mesh.vertices - lo) / ext, mesh.faces, ext)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f'{kind}.bin').write_bytes(data)
    return len(mesh.faces), mesh.is_watertight, len(data)


if __name__ == '__main__':
    if sys.argv[1:] == ['--convert']:
        for path in sorted(OUT.glob('*.bin')):
            before, after = convert(path)
            print(f'{path.stem}: {before // 1024} KB -> {after // 1024} KB')
        sys.exit(0)
    folder = Path(sys.argv[1])
    kinds = sys.argv[2:] or [p.stem for p in sorted(folder.glob('*.stl'))]
    for kind in kinds:
        try:
            faces, closed, size = build(kind, folder / f'{kind}.stl')
            print(f'{kind}: {faces} triangles, closed={closed}, {size // 1024} KB')
        except Exception as error:  # report and continue with the next shape
            print(f'{kind}: FAILED {error}')
