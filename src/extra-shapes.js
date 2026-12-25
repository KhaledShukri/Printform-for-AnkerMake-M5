// Geometry for the extra description-only shapes (see extra-catalog.js). Every shape is x-centered, sits on z = 0 and
// starts at y = 0, like the core shapes. All solids are made with Manifold so they are closed by construction.
import { Manifold, CrossSection, curve } from './design.js';
import { createMoreSolid } from './extra-shapes-more.js';

const TAU = Math.PI * 2;
const polar = (radius, angle) => [radius * Math.cos(angle), radius * Math.sin(angle)];

export function createExtraSolid(kind, v, keep) {
  const own = shape => keep(shape);
  const cube = (w, d, h, x = 0, y = 0, z = 0) => own(own(Manifold.cube([w, d, h])).translate([x, y, z]));
  const cyl = (h, r, x = 0, y = 0, z = 0, r2 = r, seg = curve(Math.max(r, r2), 96)) => own(own(Manifold.cylinder(h, r, r2, seg)).translate([x, y, z]));
  const area = pts => pts.reduce((sum, [x, y], i) => sum + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0);
  const prism = (points, height) => own(Manifold.extrude([area(points) < 0 ? [...points].reverse() : points], height));
  const hull = points => own(Manifold.hull(points));
  const revolve = points => own(Manifold.revolve([points], curve(Math.max(...points.map(p => Math.abs(p[0]))), 96)));
  const diff = (a, ...cuts) => own(Manifold.difference([a, ...cuts]));
  const union = list => own(Manifold.union(list));
  const place = solid => {
    const box = solid.boundingBox();
    return own(solid.translate([-(box.min[0] + box.max[0]) / 2, -box.min[1], -box.min[2]]));
  };
  switch (kind) {
    case 'cube': return place(cube(v.side, v.side, v.side));
    case 'brick': return place(cube(v.width, v.depth, v.height));
    case 'cylinder': return place(cyl(v.height, v.diameter / 2));
    case 'tube': {
      const outer = v.diameter / 2, wall = Math.min(v.wall, outer - 1);
      return place(diff(cyl(v.height, outer), cyl(v.height + 2, outer - wall, 0, 0, -1)));
    }
    case 'washer': {
      const hole = Math.min(v.hole, v.diameter - 4);
      return place(diff(cyl(v.thickness, v.diameter / 2), cyl(v.thickness + 2, hole / 2, 0, 0, -1)));
    }
    case 'nut': {
      const hex = Array.from({ length: 6 }, (_, i) => polar(v.diameter / 2, i * TAU / 6));
      const hole = Math.min(v.hole, v.diameter * .62);
      return place(diff(prism(hex, v.height), cyl(v.height + 2, hole / 2, 0, 0, -1)));
    }
    case 'cone': return place(cyl(v.height, v.diameter / 2, 0, 0, 0, 0));
    case 'pyramid': {
      const h = v.side / 2;
      return place(hull([[-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0], [0, 0, v.height]]));
    }
    case 'tetra': {
      // A regular tetrahedron standing on a face (not on an edge), so it can be printed.
      const base = [90, 210, 330].map(a => polar(v.side / Math.sqrt(3), a * Math.PI / 180));
      return place(hull([...base.map(([x, y]) => [x, y, 0]), [0, 0, v.side * Math.sqrt(2 / 3)]]));
    }
    case 'octa': {
      // A regular octahedron lying on a face (not on a corner): two opposite triangles, one turned half a turn.
      const ring = (start, z) => [0, 120, 240].map(a => [...polar(v.side / Math.sqrt(3), (start + a) * Math.PI / 180), z]);
      return place(hull([...ring(90, 0), ...ring(270, v.side * Math.sqrt(2 / 3))]));
    }
    case 'hexprism':
      return place(prism(Array.from({ length: 6 }, (_, i) => polar(v.diameter / 2, i * TAU / 6)), v.height));
    case 'triprism': {
      const x = v.width / 2;
      return place(hull([[-x, 0, 0], [x, 0, 0], [0, 0, v.height], [-x, v.depth, 0], [x, v.depth, 0], [0, v.depth, v.height]]));
    }
    case 'ramp': {
      const x = v.width / 2;
      return place(hull([[-x, 0, 0], [x, 0, 0], [-x, v.depth, 0], [x, v.depth, 0], [-x, v.depth, v.height], [x, v.depth, v.height]]));
    }
    case 'stairs': {
      // One staircase profile (depth, height) extruded across the width, so the solid is a single clean prism.
      const n = v.steps, profile = [[0, 0], [v.depth, 0]];
      for (let i = 0; i < n; i++) {
        const z = v.height * (i + 1) / n;
        profile.push([v.depth * (n - i) / n, z], [v.depth * (n - i - 1) / n, z]);
      }
      return place(own(prism(profile, v.width).rotate([90, 0, 90])));
    }
    case 'disc': return place(cyl(v.thickness, v.diameter / 2));
    case 'bowl': {
      // Rounded bowl with a flat foot: radius grows from the foot to the rim along a quarter ellipse.
      const R = v.diameter / 2, floor = Math.max(v.wall, 1.6), steps = 28;
      const curve = (foot, rim, h, z0) => Array.from({ length: steps + 1 }, (_, i) => {
        const a = (i / steps) * Math.PI / 2;
        return [foot + (rim - foot) * Math.sin(a), z0 + h * (1 - Math.cos(a))];
      });
      const foot = R * .35;
      const body = revolve([[0, 0], ...curve(foot, R, v.height, 0), [0, v.height]]);
      const inner = revolve([[0, floor], ...curve(Math.max(foot - v.wall, 1), R - v.wall, v.height - floor, floor), [R - v.wall, v.height + 1], [0, v.height + 1]]);
      return place(diff(body, inner));
    }
    case 'mug': {
      const R = v.diameter / 2, floor = Math.max(v.wall, 2);
      return place(diff(cyl(v.height, R), cyl(v.height, R - v.wall, 0, 0, floor)));
    }
    case 'vase': {
      const R = v.diameter / 2, steps = 40, floor = Math.max(v.wall * 1.2, 2);
      const radius = t => R * (.45 + .55 * Math.sin(Math.PI * t ** .8));
      const outer = [[0, 0]], inner = [[0, floor]];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, z = t * v.height;
        outer.push([radius(t), z]);
        if (z >= floor) inner.push([Math.max(radius(t) - v.wall, .5), z]);
      }
      outer.push([0, v.height]);
      inner.push([Math.max(radius(1) - v.wall, .5), v.height + 1], [0, v.height + 1]);
      return place(diff(revolve(outer), revolve(inner)));
    }
    case 'candle': {
      const R = v.diameter / 2, hole = Math.min(v.hole, v.diameter - 6), depth = v.height * .7;
      return place(diff(cyl(v.height, R), cyl(depth + 1, hole / 2, 0, 0, v.height - depth)));
    }
    case 'pawn': {
      const h = v.height, u = h / 60;  // profile drawn for a 60 mm pawn, then scaled
      const profile = [[0, 0], [12 * u, 0], [12 * u, 3 * u], [9 * u, 6 * u], [5.5 * u, 22 * u], [4.5 * u, 34 * u],
        [8 * u, 36 * u], [8 * u, 38 * u], [4 * u, 40 * u], [8 * u, 46 * u], [8 * u, 52 * u], [4.5 * u, 57 * u], [0, 60 * u]];
      return place(revolve(profile));
    }
    case 'spintop': {
      const R = v.diameter / 2, h = v.height;
      return place(revolve([[0, 0], [R * .08, 0], [R * .22, h * .22], [R, h * .58], [R, h * .72], [R * .16, h * .82], [R * .12, h], [0, h]]));
    }
    case 'torus': {
      const tube = Math.min(v.thickness, v.diameter * .45), R = v.diameter / 2 - tube / 2;
      const ring = own(Manifold.revolve(CrossSection.circle(tube / 2, curve(tube / 2, 48)).translate([R, 0]), curve(R + tube / 2, 96)));
      // Flat underside so it prints without floating: trim the lowest 15% of the tube.
      const cutter = cube(v.diameter + 4, v.diameter + 4, tube, -v.diameter / 2 - 2, -v.diameter / 2 - 2, -tube * 1.35);
      return place(diff(ring, cutter));
    }
    case 'star': {
      const pts = [];
      for (let i = 0; i < 10; i++) pts.push(polar(i % 2 ? v.diameter * .2 : v.diameter / 2, -Math.PI / 2 + i * Math.PI / 5));
      return place(prism(pts, v.thickness));
    }
    case 'heart': {
      const pts = [], count = 72;
      for (let i = 0; i < count; i++) {
        const t = i / count * TAU;
        pts.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]);
      }
      const k = v.width / 32;
      return place(prism(pts.map(([x, y]) => [x * k, y * k]), v.thickness));
    }
    case 'arrow': {
      const L = v.width, W = v.depth, head = Math.min(W * .8, L * .55), shaft = W * .4;
      return place(prism([[-L / 2, -shaft / 2], [L / 2 - head, -shaft / 2], [L / 2 - head, -W / 2], [L / 2, 0], [L / 2 - head, W / 2],
        [L / 2 - head, shaft / 2], [-L / 2, shaft / 2]], v.thickness));
    }
    case 'gear': {
      const R = v.diameter / 2, root = R * .8, n = v.teeth, p = TAU / n, pts = [];
      for (let i = 0; i < n; i++) {
        const a = i * p;
        pts.push(polar(root, a), polar(R, a + .2 * p), polar(R, a + .42 * p), polar(root, a + .62 * p));
      }
      const hole = Math.min(v.hole, root * 1.2);
      return place(diff(prism(pts, v.thickness), cyl(v.thickness + 2, hole / 2, 0, 0, -1)));
    }
    case 'bracket': {
      const t = Math.min(v.thickness, v.height - 1, v.depth - 1);
      return place(union([cube(v.width, v.depth, t, -v.width / 2, 0, 0), cube(v.width, t, v.height, -v.width / 2, 0, 0)]));
    }
    case 'capsule': {
      const r = v.diameter / 2, body = Math.max(v.height - v.diameter, .5);
      const upright = union([cyl(body, r), own(Manifold.sphere(r, curve(r, 64, 160))), own(own(Manifold.sphere(r, curve(r, 64, 160))).translate([0, 0, body]))]);
      const lying = own(upright.rotate([0, 90, 0]));
      // Lies on a small flat strip (lowest 15% trimmed) so it prints without floating.
      return place(own(Manifold.intersection([lying, cube(2000, 2000, 2000, -1000, -1000, -r * .7)])));
    }
    case 'dome': {
      const r = v.diameter / 2;
      const sphere = own(Manifold.sphere(r, curve(r, 96, 160)));
      return place(diff(sphere, cube(v.diameter + 2, v.diameter + 2, r + 1, -r - 1, -r - 1, -r - 1)));
    }
    case 'ruler': {
      const base = cube(v.width, v.depth, v.thickness, -v.width / 2, 0, 0);
      const cuts = [];
      for (let mm = 5; mm < v.width; mm += 5) {
        const long = mm % 10 === 0, length = Math.min(long ? 7 : 4, v.depth * .35);
        cuts.push(cube(.7, length, .8, -v.width / 2 + mm - .35, v.depth - length, v.thickness - .8));
      }
      return place(cuts.length ? diff(base, ...cuts) : base);
    }
    default: {
      const solid = createMoreSolid(kind, v, { own, cube, cyl, prism, hull, revolve, diff, union, place });
      if (!solid) throw new Error('Unknown design type');
      return solid;
    }
  }
}
