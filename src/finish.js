import { MAX_FACES } from './photo-mesh.js';

// Soft finish for every code-built shape (owner request 12 Dec 2026: all shapes with the desk set quality).
// It only ever removes material: rounded vertical corners, a rounded top edge (outside and inside) and a small
// bottom chamfer. A step that would break a shape (lose a part, eat a thin detail) is skipped for that shape.

// Shapes that must keep their exact sharp edges: fit tests, mating parts and cutting edges.
export const SHARP = new Set(['calcube', 'toltest', 'gear', 'nut', 'hexbolt', 'allenkey', 'buildbrick', 'ruler',
  'cookiestar', 'cookieheart', 'cookiecircle', 'desktray', 'traycup']);
const CORNER = 1.5, TOP = 1.2, FOOT = .5, SLACK = .01, STEPS = 6;

const ringArea = ring => ring.reduce((sum, [x, y], i) => sum + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y, 0) / 2;
const key = (x, y) => `${x.toFixed(5)},${y.toFixed(5)}`;

// For every outline point: the direction that moves both of its edges inwards by 1 mm (outlines run with the
// material on their left, so the same rule shrinks holes outwards).
function insets(rings) {
  const map = new Map();
  for (const ring of rings) ring.forEach(([x, y], i) => {
    const [ax, ay] = ring[(i + ring.length - 1) % ring.length], [bx, by] = ring[(i + 1) % ring.length];
    const left = (dx, dy) => { const n = Math.hypot(dx, dy) || 1; return [-dy / n, dx / n]; };
    const a = left(x - ax, y - ay), b = left(bx - x, by - y);
    const scale = 1 / Math.max(.5, 1 + a[0] * b[0] + a[1] * b[1]);
    map.set(key(x, y), [(a[0] + b[0]) * scale, (a[1] + b[1]) * scale]);
  });
  return map;
}

// The triangles of a solid, exactly as they are stored. Corners that land on the same point (to 0.000001 mm) are
// welded, and a triangle that collapses because of it is dropped, which keeps the solid closed.
function welded(solid) {
  const mesh = solid.getMesh(), { numProp, vertProperties: data, triVerts } = mesh, count = data.length / numProp;
  const grid = new Float64Array(count * 3);
  for (let i = 0; i < count; i++) for (let a = 0; a < 3; a++) grid[i * 3 + a] = Math.round(data[i * numProp + a] * 1e6);
  const compare = (p, q) => grid[p * 3] - grid[q * 3] || grid[p * 3 + 1] - grid[q * 3 + 1] || grid[p * 3 + 2] - grid[q * 3 + 2];
  const order = Array.from({ length: count }, (_, i) => i).sort(compare);
  const id = new Int32Array(count);
  order.forEach((index, i) => { id[index] = i && !compare(order[i - 1], index) ? id[order[i - 1]] : index; });
  const triangles = [];
  for (let i = 0; i < triVerts.length; i += 3) {
    const a = id[triVerts[i]], b = id[triVerts[i + 1]], c = id[triVerts[i + 2]];
    if (a !== b && b !== c && c !== a) triangles.push([a, b, c]);
  }
  return { data, numProp, count, triangles };
}

export function facesOf(solid) {
  const { data, numProp, triangles } = welded(solid), points = new Map();
  const corner = index => {
    if (!points.has(index)) points.set(index, Array.from(data.subarray(index * numProp, index * numProp + 3)));
    return points.get(index);
  };
  return triangles.map(([a, b, c]) => [corner(a), corner(b), corner(c)]);
}

// The same rules as the closed-solid check of the photo and import pages (photo-mesh.js), without its text keys:
// no triangle without area, every edge used once in each direction, one fan of faces around every corner.
function isClosed(solid) {
  const { data, numProp, count, triangles } = welded(solid);
  const around = new Map();  // corner -> (next corner -> the one after it)
  for (const tri of triangles) {
    const [p, q, r] = tri.map(i => i * numProp);
    const ux = data[q] - data[p], uy = data[q + 1] - data[p + 1], uz = data[q + 2] - data[p + 2];
    const vx = data[r] - data[p], vy = data[r + 1] - data[p + 1], vz = data[r + 2] - data[p + 2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-12) return false;
    for (let k = 0; k < 3; k++) {
      let fan = around.get(tri[k]);
      if (!fan) around.set(tri[k], fan = new Map());
      if (fan.has(tri[(k + 1) % 3])) return false;
      fan.set(tri[(k + 1) % 3], tri[(k + 2) % 3]);
    }
  }
  for (const fan of around.values()) {
    const [start] = fan.keys();
    let next = start, steps = 0;
    do { next = fan.get(next); steps++; } while (next !== undefined && next !== start && steps <= fan.size);
    if (next !== start || steps !== fan.size) return false;
  }
  return triangles.length > 0 && triangles.length <= MAX_FACES && count > 0;
}

export function finish(solid, kind, keep, { Manifold, CrossSection }) {
  if (SHARP.has(kind)) return solid;
  const parts = shape => { const list = shape.decompose(); const n = list.length; list.forEach(p => p.delete()); return n; };
  const count = parts(solid);
  // Accept a step only when the shape stays whole and loses little material.
  const accept = (next, was, loss) => next.status() === 'NoError' && !next.isEmpty()
    && parts(next) === count && next.volume() >= was.volume() * (1 - loss);
  const sizeOf = shape => { const b = shape.boundingBox(); return { min: b.min, max: b.max, size: b.max.map((v, i) => v - b.min[i]) }; };
  let result = solid;

  // 1. Rounded vertical corners on the outline seen from above.
  {
    const { min, max, size } = sizeOf(result);
    const radius = Math.min(CORNER, size[0] / 12, size[1] / 12);
    const outline = keep(result.project());
    const opened = keep(keep(outline.offset(-radius, 'Round', 2, 48)).offset(radius + .005, 'Round', 2, 48));
    if (!opened.isEmpty() && opened.area() >= outline.area() * .97) {
      const column = keep(keep(Manifold.extrude(opened, max[2] - min[2] + 2)).translate([0, 0, min[2] - 1]));
      const next = keep(Manifold.intersection([result, column]));
      const after = sizeOf(next).size;
      // Never change a measurement: a shape whose size is set by a sharp tip keeps it.
      if (accept(next, result, .03) && after.every((v, i) => size[i] - v <= .05)) result = next;
    }
  }

  // 2. Rounded top edge and 3. bottom chamfer, both following the outline found just inside that face.
  const soften = (top, wanted) => {
    let radius = wanted;
    if (radius < .25) return;
    const { min, max } = sizeOf(result);
    const face = top ? max[2] : min[2];
    const edge = top ? face - wanted : face + wanted;
    const section = keep(keep(result.slice(edge)).simplify(.01));
    const near = keep(result.slice(top ? face - .02 : face + .02));
    // Not a flat face (dome, cone tip, ridge): leave it as it is.
    if (section.isEmpty() || near.area() < section.area() * .9) return;
    // A wall keeps a flat strip on top: the radius stays well under half of its thickness.
    const pieces = cs => { const list = cs.decompose(); const n = list.length; list.forEach(p => p.delete()); return n; };
    const whole = pieces(section);
    const keepsWalls = r => { const inner = keep(section.offset(-r * 1.3, 'Miter', 2)); return !inner.isEmpty() && pieces(inner) >= whole; };
    while (radius >= .25 && !keepsWalls(radius)) radius *= .7;
    if (radius < .25) return;
    const rings = section.toPolygons();
    if (!rings.length || rings.some(ring => ring.length < 3 || Math.abs(ringArea(ring)) < radius * radius * 4)) return;
    const move = insets(rings);
    const envelope = keep(keep(Manifold.extrude(section, radius, STEPS - 1)).warp(point => {
      const m = move.get(key(point[0], point[1]));
      if (!m) return;
      const t = Math.min(1, Math.max(0, point[2] / radius));
      // Top: a quarter circle towards the face. Bottom: a straight 45 degree chamfer.
      const d = top ? radius - Math.sqrt(Math.max(0, radius * radius - (t * radius) ** 2)) : radius * (1 - t);
      point[0] += m[0] * (d - SLACK);
      point[1] += m[1] * (d - SLACK);
    }));
    if (envelope.status() !== 'NoError') return;
    const placed = keep(envelope.translate([0, 0, top ? face - radius : face]));
    const all = sizeOf(result);
    const band = keep(keep(Manifold.cube([all.size[0] + 2, all.size[1] + 2, radius + .01]))
      .translate([min[0] - 1, min[1] - 1, top ? face - radius : face - .01]));
    const next = keep(Manifold.difference([result, keep(Manifold.difference([band, placed]))]));
    if (accept(next, result, .08) && sizeOf(next).size.every((v, i) => all.size[i] - v <= .05)) result = next;
  };
  const height = sizeOf(result).size[2];
  soften(true, Math.min(TOP, height * .2));
  soften(false, Math.min(FOOT, height * .1));
  if (result === solid) return solid;
  // Drop the hair-thin triangles left by the cuts. If no pass gives a closed solid, keep the shape unfinished.
  for (const tolerance of [.005, .01, .02]) {
    const clean = keep(result.simplify(tolerance));
    if (clean.status() === 'NoError' && !clean.isEmpty() && parts(clean) === count && isClosed(clean)) return clean;
  }
  return solid;
}
