// Geometry for the third batch of description-only shapes (see extra-catalog-third.js). Helpers come from extra-shapes.js.
// Every solid is built with Manifold (closed by construction), sits on z = 0, is x-centered and starts at y = 0.
import { Manifold, CrossSection, curve } from './design.js';

const TAU = Math.PI * 2;
const polar = (radius, angle) => [radius * Math.cos(angle), radius * Math.sin(angle)];
const regular = (n, radius, start = 0) => Array.from({ length: n }, (_, i) => polar(radius, start + i * TAU / n));
const area = pts => pts.reduce((sum, [x, y], i) => sum + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0);
const ccw = pts => (area(pts) < 0 ? [...pts].reverse() : pts);

export function createThirdSolid(kind, v, h) {
  const { own, cube, cyl, prism, hull, revolve, diff, union, place } = h;
  const rot = (solid, angles) => own(solid.rotate(angles));
  const mv = (solid, offset) => own(solid.translate(offset));
  const extrude = (cs, height) => own(Manifold.extrude(cs, height));
  // Sphere of radius r centered on the z axis at height z (made by revolving a half circle).
  const ball = (r, z = 0, scaleZ = 1) => mv(revolve(Array.from({ length: 49 }, (_, i) => {
    const a = -Math.PI / 2 + Math.PI * i / 48;
    return [Math.max(0, r * Math.cos(a)), r * Math.sin(a) * scaleZ];
  })), [0, 0, z]);
  // A flat bar of length len, width w and height t, rotated by angle (deg) about z and centered at (cx, cy).
  const bar = (len, w, t, angle, cx, cy, z = 0) => mv(rot(cube(len, w, t, -len / 2, -w / 2, 0), [0, 0, angle]), [cx, cy, z]);

  // Desk set body: round vertical corners, a soft top rim inside and out, a filleted inside floor.
  const softBox = (width, depth, height, wall, corner) => {
    const floor = Math.max(2, wall), rim = Math.min(wall * .45, height / 6), foot = .6;
    const inner = Math.max(2, corner - wall), fillet = Math.min(4, inner, (height - floor - rim) / 2);
    const STEPS = 10;
    // Points of a rounded rectangle pulled in by `inset` (negative = pushed out) at height z.
    const ring = (w, d, radius, inset, z) => {
      const rad = Math.max(.2, radius - inset), x = w / 2 - radius, y = d / 2 - radius;
      const n = Math.ceil(curve(radius) / 4);
      return [[x, y], [-x, y], [-x, -y], [x, -y]].flatMap(([cx, cy], q) => Array.from({ length: n + 1 }, (_, i) => {
        const [px, py] = polar(rad, (q + i / n) * Math.PI / 2);
        return [cx + px, cy + py, z];
      }));
    };
    const quarter = Array.from({ length: STEPS + 1 }, (_, i) => [Math.sin(i / STEPS * Math.PI / 2), 1 - Math.cos(i / STEPS * Math.PI / 2)]);
    const out = (inset, z) => ring(width, depth, corner, inset, z);
    const shell = hull([...out(foot, 0), ...out(0, foot), ...quarter.flatMap(([s, c]) => out(rim * c, height - rim + rim * s))]);
    const into = (inset, z) => ring(width - 2 * wall, depth - 2 * wall, inner, inset, z);
    const pocket = hull([...quarter.flatMap(([s, c]) => into(fillet * (1 - s), floor + fillet * (1 - Math.cos(Math.asin(1 - s))))), ...into(0, height - rim)]);
    // The mouth flares outwards (concave profile), so it is built band by band.
    const bands = quarter.slice(1).map(([s, c], i) => {
      const [s0, c0] = quarter[i];
      return hull([...into(-rim * c0, height - rim + rim * s0), ...into(-rim * c, height - rim + rim * s)]);
    });
    const lid = hull([...into(-rim, height), ...into(-rim, height + 1)]);
    return diff(shell, union([pocket, ...bands, lid]));
  };

  switch (kind) {
    case 'desktray': return place(softBox(v.width, v.depth, v.height, v.wall, Math.min(v.width, v.depth) * .16));
    case 'traycup': return place(softBox(v.width, v.depth, v.height, v.wall, Math.min(v.width, v.depth) * .24));
    case 'hexplate': return place(prism(regular(6, v.diameter / 2, 0), v.thickness));
    case 'squareplate': return place(cube(v.side, v.side, v.thickness));
    case 'roundrect': {
      const rad = Math.min(v.width, v.depth) * .18;
      return place(extrude(CrossSection.square([v.width - 2 * rad, v.depth - 2 * rad], true).offset(rad, 'Round', 2, 32), v.thickness));
    }
    case 'rhombus': return place(prism([[-v.width / 2, 0], [0, v.depth / 2], [v.width / 2, 0], [0, -v.depth / 2]], v.thickness));
    case 'trapezoid': return place(prism([[-v.width / 2, 0], [v.width / 2, 0], [v.width * .3, v.depth], [-v.width * .3, v.depth]], v.thickness));
    case 'semicircle': {
      const r = v.diameter / 2;
      return place(prism(Array.from({ length: 49 }, (_, i) => polar(r, Math.PI * i / 48)), v.thickness));
    }
    case 'shelfbracket': {
      const t = v.thickness, g = Math.min(t, v.width * .6, 6);
      const gusset = hull([[-g / 2, 0, t], [g / 2, 0, t], [-g / 2, v.depth, t], [g / 2, v.depth, t], [-g / 2, 0, v.height], [g / 2, 0, v.height]]);
      return place(union([cube(v.width, t, v.height, -v.width / 2, 0, 0), cube(v.width, v.depth, t, -v.width / 2, 0, 0), gusset]));
    }
    case 'peg': {
      const r = v.diameter / 2;
      return place(revolve([[0, 0], [r, 0], [r, v.height * .8], [r * .55, v.height], [0, v.height]]));
    }
    case 'soapdish': {
      const w = Math.min(v.wall, v.width / 4, v.depth / 4), floor = Math.min(3, v.height / 3);
      const base = diff(cube(v.width, v.depth, v.height, -v.width / 2, 0, 0), cube(v.width - 2 * w, v.depth - 2 * w, v.height, -(v.width - 2 * w) / 2, w, floor));
      const inner = v.depth - 2 * w, ribs = [], slots = [];
      for (let i = 0; i < 4; i++) {
        const y = w + inner * (i + .5) / 4;
        ribs.push(cube(v.width - 2 * w + .02, Math.min(2.4, inner / 12), Math.min(3, v.height - floor - .5) + .01, -(v.width - 2 * w + .02) / 2, y - 1.2, floor - .01));
      }
      for (let i = 0; i < 3; i++) {
        const y = w + inner * (i + 1) / 4;
        slots.push(cube(v.width - 2 * w - 10 > 4 ? v.width - 2 * w - 10 : 4, Math.min(3, inner / 10), floor + 2, -(v.width - 2 * w - 10 > 4 ? v.width - 2 * w - 10 : 4) / 2, y - 1.5, -1));
      }
      return place(union([diff(base, ...slots), ...ribs]));
    }
    case 'toothholder': {
      const R = v.diameter / 2, hh = Math.min(v.hole, R * .62), floor = 5, cuts = [];
      for (let i = 0; i < 3; i++) { const [x, y] = polar(R * .5, i * TAU / 3 + Math.PI / 2); cuts.push(cyl(v.height, hh / 2, x, y, floor)); }
      return place(diff(cyl(v.height, R), ...cuts));
    }
    case 'keyrack': {
      const parts = [cube(v.width, 8, v.height, -v.width / 2, 0, 0)];
      const n = v.width < 90 ? 3 : 4;
      for (let i = 0; i < n; i++) {
        const x = -v.width / 2 + v.width * (i + .5) / n;
        parts.push(mv(rot(cyl(22, 3.5), [-90, 0, 0]), [x, 7.99, v.height * .45]));
        parts.push(mv(ball(5), [x, 29, v.height * .45]));
      }
      return place(union(parts.filter(Boolean)));
    }
    case 'headphone': {
      const R = v.diameter / 2, H = v.height;
      return place(union([cyl(6, R), cyl(H - 12, 6, 0, 0, 5.99), mv(rot(cyl(60, 17), [-90, 0, 0]), [0, -30, H - 17])]));
    }
    case 'napkinring': {
      const r = v.diameter / 2;
      return place(diff(cyl(v.width, r + v.thickness), cyl(v.width + 2, r, 0, 0, -1)));
    }
    case 'bead': {
      const R = v.diameter / 2, hr = Math.min(v.hole / 2, R * .6);
      return place(diff(ball(R), cyl(R * 2 + 2, hr, 0, 0, -R - 1)));
    }
    case 'wheel': {
      const R = v.diameter / 2, hr = Math.min(v.hole, R * .4) / 2, w = v.width;
      const rim = Math.min(1.5, w / 3);
      const recess = diff(cyl(rim + 1, R * .78, 0, 0, 0), cyl(rim + 3, R * .3, 0, 0, -1));
      return place(diff(cyl(w, R), cyl(w + 2, hr, 0, 0, -1), recess, mv(recess, [0, 0, w - rim])));
    }
    case 'domino': {
      const { width: w, depth: d, thickness: t } = v, cuts = [cube(1.2, d, .8, -.6, 0, t - .8)];
      const pip = Math.min(d * .09, w * .05);
      for (const sx of [-1, 1]) for (const fy of [.3, .7]) cuts.push(cyl(1.6, pip, sx * w / 4, d * fy, t - .8));
      return place(diff(cube(w, d, t, -w / 2, 0, 0), ...cuts));
    }
    case 'pencil': {
      const R = v.diameter / 2, tip = v.height * .16, body = v.height - tip;
      const ring = (radius, z) => regular(6, radius, 0).map(([x, y]) => [x, y, z]);
      return place(hull([...ring(R, 0), ...ring(R, body), ...ring(Math.max(.4, R * .12), v.height)]));
    }
    case 'bookmark': {
      const { width: w, depth: d, thickness: t } = v, hr = Math.min(3, w * .12);
      return place(diff(cube(w, d, t, -w / 2, 0, 0), cyl(t + 2, hr, 0, d - hr * 2.6, -1)));
    }
    case 'frame': {
      const wall = Math.min(v.wall, v.width / 2 - 3, v.depth / 2 - 3);
      return place(diff(cube(v.width, v.depth, v.thickness, -v.width / 2, 0, 0), cube(v.width - 2 * wall, v.depth - 2 * wall, v.thickness + 2, -(v.width - 2 * wall) / 2, wall, -1)));
    }
    case 'dumbbell': {
      const R = v.diameter / 2, plate = Math.min(12, v.height / 4);
      return place(union([cyl(plate, R), cyl(v.height - 2 * plate + .02, Math.max(2.5, R * .22), 0, 0, plate - .01), cyl(plate, R, 0, 0, v.height - plate)]));
    }
    case 'hourglass': {
      const R = v.diameter / 2, H = v.height, neck = Math.max(1.5, R * .15);
      return place(revolve([[0, 0], [R, 0], [R, Math.min(4, H * .06)], [neck, H / 2], [R, H - Math.min(4, H * .06)], [R, H], [0, H]]));
    }
    case 'bell': {
      const R = v.diameter / 2, H = v.height, rad = t => R * Math.max(.12, Math.cos(t * Math.PI / 2 * .96) ** .6);
      const outer = [[0, 0]], inner = [[0, -1], [Math.max(1, rad(0) - 2.5), -1]];
      for (let i = 0; i <= 32; i++) outer.push([rad(i / 32), H * i / 32]);
      for (let i = 1; i <= 28; i++) inner.push([Math.max(1, rad(i / 32) - 2.5), H * i / 32]);
      outer.push([0, H]); inner.push([0, H * 28 / 32]);
      return place(diff(revolve(outer), revolve(inner)));
    }
    case 'apple': {
      const R = v.diameter / 2, pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = -Math.PI / 2 + Math.PI * i / 48, deg = a * 180 / Math.PI;
        const dip = deg > 70 ? R * .18 * (deg - 70) / 20 : 0;
        pts.push([Math.max(0, R * Math.cos(a)), R * Math.sin(a) * .92 - dip]);
      }
      pts[pts.length - 1][0] = 0;
      return place(union([revolve(pts), cyl(R * .3, Math.max(.8, R * .05), 0, 0, R * .66)]));
    }
    case 'icecream': {
      const H = v.height, U = H / .8575, cone = U * .55, R = U * .15;  // U makes the top scoop end exactly at the requested height
      return place(union([cyl(cone, .5, 0, 0, 0, R), ball(R * 1.05, cone + R * .45), ball(R * .75, cone + R * 1.3)]));
    }
    case 'cactus': {
      const H = v.height, r = H * .12, arm = H * .06, dome = (radius, length) => revolve([[0, 0], [radius, 0], [radius, length],
        ...Array.from({ length: 11 }, (_, i) => { const a = (i + 1) / 12 * Math.PI / 2; return [radius * Math.cos(a), length + radius * Math.sin(a)]; }), [0, length + radius]]);
      const parts = [dome(r, H - r)];
      for (const [s, z, up] of [[-1, H * .35, H * .22], [1, H * .5, H * .26]]) {
        const len = r + H * .16;
        parts.push(mv(rot(cyl(len, arm * .85), [0, s * 90, 0]), [0, 0, z]));
        parts.push(mv(dome(arm, up), [s * len, 0, z - .01]));
      }
      return place(union(parts));
    }
    case 'openbox': {
      const w = Math.min(v.wall, v.width / 3, v.depth / 3, v.height / 2);
      return place(diff(cube(v.width, v.depth, v.height, -v.width / 2, 0, 0), cube(v.width - 2 * w, v.depth - 2 * w, v.height, -(v.width - 2 * w) / 2, w, w)));
    }
    case 'cableclip': {
      const r = v.diameter / 2, o = r + v.wall, flange = o * 2 + 14;
      const ring = diff(cyl(v.width, o), cyl(v.width + 2, r, 0, 0, -1), cube(Math.max(1, r * 1.2), o + 2, v.width + 2, -Math.max(1, r * 1.2) / 2, 0, -1));
      return place(union([ring, cube(flange, v.wall, v.width, -flange / 2, -o - v.wall + .6, 0)]));
    }
    case 'pedestal': return place(cyl(v.height, v.diameter / 2, 0, 0, 0, v.diameter / 2 * .82));
    case 'buildbrick': {
      const { width: w, depth: d, height: ht } = v, nx = Math.max(1, Math.floor(w / 8)), ny = Math.max(1, Math.floor(d / 8)), parts = [cube(w, d, ht, -w / 2, 0, 0)];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) parts.push(cyl(1.8, 2.4, -w / 2 + w * (i + .5) / nx, d * (j + .5) / ny, ht - .01));
      return place(union(parts));
    }
    case 'guitarpick': {
      const W = v.width, tri = ccw([[-.3 * W, .4 * W], [.3 * W, .4 * W], [0, -.5 * W]]);
      return place(extrude(new CrossSection([tri]).offset(.1 * W, 'Round', 2, 24), v.thickness));
    }
    case 'ibeam': {
      const t = Math.min(v.thickness, v.width / 2 - .5, v.height / 2 - .5);
      return place(union([cube(v.width, v.depth, t, -v.width / 2, 0, 0), cube(t, v.depth, v.height - .02, -t / 2, 0, .01), cube(v.width, v.depth, t, -v.width / 2, 0, v.height - t)]));
    }
    case 'allenkey': {
      const R = v.diameter / 2 * 1.1547;
      const vertical = prism(regular(6, R, 0), v.height), horizontal = rot(prism(regular(6, R, 0), v.width), [0, 90, 0]);
      return place(rot(union([vertical, horizontal]), [90, 0, 0]));  // lying flat on the bed
    }
    case 'snowflake': {
      const R = v.diameter / 2, t = v.thickness, w = Math.max(1.6, R * .06), parts = [];
      for (let k = 0; k < 3; k++) parts.push(bar(v.diameter, w, t, k * 60, 0, 0));
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3, [cx, cy] = polar(R * .6, a);
        for (const s of [-1, 1]) {
          const ang = k * 60 + s * 60, [ox, oy] = polar(R * .14, ang * Math.PI / 180);
          parts.push(bar(R * .28, w, t, ang, cx + ox, cy + oy));
        }
      }
      return place(union(parts));
    }
    case 'bottle': {
      const R = v.diameter / 2, H = v.height, neck = Math.max(3, R * .3);
      return place(revolve([[0, 0], [R * .8, 0], [R, R * .25], [R, H * .6], [R * .6, H * .75], [neck, H * .82], [neck, H * .96], [neck * 1.2, H * .96], [neck * 1.2, H], [0, H]]));
    }
    case 'bulb': {
      const R = v.diameter / 2, neck = R * .42, base = R * .9;
      return place(union([ball(R, base + R * .8), cyl(base + .01, neck), cyl(R * .35, neck * 1.05, 0, 0, 0)]));
    }
    case 'table': {
      const { width: w, depth: d, height: ht } = v, top = Math.max(2, ht * .1), leg = Math.max(2, Math.min(w, d) * .08), parts = [cube(w, d, top, -w / 2, 0, ht - top)];
      for (const sx of [-1, 1]) for (const y of [1, d - leg - 1]) parts.push(cube(leg, leg, ht - top + .02, sx > 0 ? w / 2 - leg - 1 : -w / 2 + 1, y, 0));
      return place(union(parts));
    }
    case 'chair': {
      const { width: w, depth: d, height: ht } = v, leg = Math.max(2, Math.min(w, d) * .1), seatZ = ht * .5, seat = Math.max(2, ht * .06);
      const parts = [cube(w, d, seat, -w / 2, 0, seatZ), cube(w, seat, ht - seatZ - seat + .02, -w / 2, d - seat, seatZ + seat - .01)];
      for (const sx of [-1, 1]) for (const y of [0, d - leg]) parts.push(cube(leg, leg, seatZ + .02, sx > 0 ? w / 2 - leg : -w / 2, y, 0));
      return place(union(parts));
    }
    case 'bookshelf': {
      const { width: w, depth: d, height: ht } = v, t = Math.min(v.thickness, w / 4, ht / 6), parts = [cube(t, d, ht, -w / 2, 0, 0), cube(t, d, ht, w / 2 - t, 0, 0)];
      for (let i = 0; i < 4; i++) parts.push(cube(w - 2 * t + .02, d, t, -w / 2 + t - .01, 0, i * (ht - t) / 3));
      return place(union(parts));
    }
    case 'battery': {
      const R = v.diameter / 2, H = v.height, nub = Math.max(1, Math.min(R * .35, H * .08));
      return place(union([cyl(H - nub, R), cyl(nub + .01, R * .4, 0, 0, H - nub - .01)]));
    }
    case 'hexbolt': {
      const d = v.diameter, head = d * .7;
      return place(union([prism(regular(6, d * .9, 0), head), cyl(v.height + .01, d / 2, 0, 0, head - .01)]));
    }
    case 'calcube': {
      // 20 mm XYZ cube: X on the right face, Y on the back face, Z on top, engraved 0.6 mm deep.
      const S = v.side, depth = .6, size = S * .5, w = Math.max(.8, size * .16);
      const slab = bars => union(bars.map(([len, angle, cx, cy]) => bar(len, w, depth + .02, angle, cx, cy)));
      const X = slab([[size * 1.25, 45, 0, 0], [size * 1.25, -45, 0, 0]]);
      const Y = slab([[size * .72, 45, -size / 4, size / 4], [size * .72, -45, size / 4, size / 4], [size / 2 + w / 2, 90, 0, -size / 4 + w / 4]]);
      const diag = Math.atan2(size - 2 * w, size) * 180 / Math.PI;
      const Z = slab([[size, 0, 0, size / 2 - w / 2], [size, 0, 0, -size / 2 + w / 2], [Math.hypot(size, size - 2 * w) + w * .4, diag, 0, 0]]);
      const onTop = mv(Z, [0, S / 2, S - depth]);
      const onRight = mv(rot(X, [0, 90, 0]), [S / 2 - depth, S / 2, S / 2]);
      const onBack = mv(rot(Y, [90, 0, 0]), [0, S + .02, S / 2]);
      return place(diff(cube(S, S, S, -S / 2, 0, 0), onTop, onRight, onBack));
    }
    case 'toltest': {
      // A plate with five holes, each 0.1 to 0.5 mm wider than the pin (1 to 5 dots in front), and five pins joined to
      // the plate by thin tabs (0.8 x 0.6 mm) to snap off after printing. The smallest hole a pin slides into by hand
      // is the fit clearance to type in the Design card.
      const d = v.diameter, pitch = d + .5 + 4.5, plate = 5, width = 5 * pitch + 2, depth = d + 9;
      const holes = [], dots = [], pins = [];
      for (let i = 0; i < 5; i++) {
        const x = -width / 2 + 1 + pitch * (i + .5), gap = (i + 1) / 10;
        holes.push(cyl(plate + 2, (d + gap) / 2, x, depth / 2 + 1.5, -1));
        for (let k = 0; k <= i; k++) dots.push(cyl(1, .6, x + (k - i / 2) * 1.5, 2.2, plate - .6));
        pins.push(cyl(Math.max(8, d * 1.6), d / 2, x, depth + 4 + d / 2, 0), cube(.8, 4 + d / 2, .6, x - .4, depth - .5, 0));
      }
      return place(union([diff(cube(width, depth, plate, -width / 2, 0, 0), ...holes, ...dots), ...pins]));
    }
    default: return null;
  }
}
