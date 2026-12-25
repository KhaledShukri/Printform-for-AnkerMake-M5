// Realistic library shapes: detailed models made once with the Photo to 3D Cloud (FLUX image -> Hunyuan3D-2.1),
// reviewed, and stored in dist/library/<kind>.bin by qa/build_shape_library.py. The page loads a file only when
// that shape is requested, then stretches it to the user's sizes. A shape without a loaded file keeps its code shape.

// Kinds that have a file in dist/library (test/shape-library.test.js checks the list against the folder).
export const LIBRARY_KINDS = new Set(['apple', 'rocket', 'car', 'icecream']);

const cache = new Map();

export function decodeLibrary(buffer) {
  const bytes = new Uint8Array(buffer);
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'PFL1') throw new Error('Not a Printform library file');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const vertices = view.getUint32(4, true), triangles = view.getUint32(8, true), indexBytes = view.getUint8(12);
  const extents = [16, 20, 24].map(at => view.getFloat32(at, true));
  const start = bytes.byteOffset + 28;
  const copy = (offset, length) => bytes.buffer.slice(offset, offset + length);
  const positions = new Float32Array(copy(start, vertices * 12));
  const indexStart = start + vertices * 12;
  const indices = indexBytes === 4 ? new Uint32Array(copy(indexStart, triangles * 12))
    : new Uint16Array(copy(indexStart, triangles * 6));
  return { positions, indices, extents };
}

// PFL2 (10 Dec 2026): the same header, then one deflate (zlib) block holding the positions as 16-bit steps of each
// axis (all x, then all y, then all z) and the indices. About 30% smaller than PFL1, so a model can carry more
// triangles for the same download; 16-bit steps are 0.004 mm on a 235 mm model. Both formats are read.
export async function readLibrary(buffer) {
  const bytes = new Uint8Array(buffer);
  const magic = String.fromCharCode(...bytes.subarray(0, 4));
  if (magic === 'PFL1') return decodeLibrary(buffer);
  if (magic !== 'PFL2') throw new Error('Not a Printform library file');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const vertices = view.getUint32(4, true), triangles = view.getUint32(8, true), indexBytes = view.getUint8(12);
  const positionBytes = view.getUint8(13) || 2;   // 2: uint16 steps, 4: float32 (when steps would flatten a triangle)
  if (![2, 4].includes(indexBytes) || ![2, 4].includes(positionBytes)) throw new Error('Bad library file');
  const extents = [16, 20, 24].map(at => view.getFloat32(at, true));
  const stream = new Blob([bytes.subarray(28)]).stream().pipeThrough(new DecompressionStream('deflate'));
  const body = new Uint8Array(await new Response(stream).arrayBuffer());
  const stored = vertices * 3 * positionBytes;
  if (body.length !== stored + triangles * 3 * indexBytes) throw new Error('Bad library file');
  const planar = positionBytes === 2 ? new Uint16Array(body.buffer.slice(0, stored)) : new Float32Array(body.buffer.slice(0, stored));
  const scale = positionBytes === 2 ? 1 / 65535 : 1;
  const positions = new Float32Array(vertices * 3);
  for (let axis = 0; axis < 3; axis++) for (let i = 0; i < vertices; i++) positions[i * 3 + axis] = planar[axis * vertices + i] * scale;
  const rest = body.buffer.slice(stored);
  const indices = indexBytes === 4 ? new Uint32Array(rest) : new Uint16Array(rest);
  for (const index of indices) if (index >= vertices) throw new Error('Bad library file');
  return { positions, indices, extents };
}

export async function setLibrary(kind, buffer) {
  cache.set(kind, await readLibrary(buffer));
}

export function libraryShape(kind) {
  return cache.get(kind) ?? null;
}

// Loads the file once. Any failure (offline, missing file) leaves the code shape in use.
export async function loadLibrary(kind, base = globalThis.document?.baseURI) {
  if (!LIBRARY_KINDS.has(kind) || cache.has(kind) || !base) return libraryShape(kind);
  try {
    const answer = await fetch(new URL(`library/${kind}.bin`, base));
    if (answer.ok) await setLibrary(kind, await answer.arrayBuffer());
  } catch { /* keep the code shape */ }
  return libraryShape(kind);
}

// Scales the model so the named sizes are exact: diameter -> width and depth, width -> X, depth -> Y, height -> Z.
// An axis without a size follows the average scale of the named ones. Same placement as the code shapes:
// x-centered, starting at y = 0, standing on z = 0.
export function fitLibrary(shape, values) {
  let [ex, ey, ez] = shape.extents;
  const turn = values.width != null && values.depth != null && (values.width > values.depth) !== (ex > ey);
  if (turn) [ex, ey] = [ey, ex];
  const scale = [null, null, null];
  if (values.diameter != null) scale[0] = scale[1] = values.diameter / Math.max(ex, ey);
  if (values.width != null) scale[0] = values.width / ex;
  if (values.depth != null) scale[1] = values.depth / ey;
  if (values.height != null) scale[2] = values.height / ez;
  const known = scale.filter(s => s != null);
  const mean = known.reduce((a, b) => a + b, 0) / known.length;
  const [sx, sy, sz] = scale.map(s => s ?? mean);
  const p = shape.positions, point = [];
  for (let i = 0; i < p.length; i += 3) {
    let x = p[i] * shape.extents[0], y = p[i + 1] * shape.extents[1];
    if (turn) [x, y] = [-y + shape.extents[1], x];  // quarter turn about Z keeps the triangle order
    point.push([(x - ex / 2) * sx, y * sy, p[i + 2] * shape.extents[2] * sz]);
  }
  const faces = [];
  const t = shape.indices;
  for (let i = 0; i < t.length; i += 3) faces.push([point[t[i]], point[t[i + 1]], point[t[i + 2]]]);
  let volume = 0;
  for (const [a, b, c] of faces) {
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  const size = [ex * sx, ey * sy, ez * sz].map(n => Math.round(n * 100) / 100);
  return { faces, size, volume, library: true };
}
