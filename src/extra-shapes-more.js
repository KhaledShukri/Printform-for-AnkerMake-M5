// Geometry for the second batch of description-only shapes (see extra-catalog-more.js). Helpers come from extra-shapes.js.
import { Manifold, CrossSection, curve } from './design.js';
import { createThirdSolid } from './extra-shapes-third.js';

const TAU = Math.PI * 2;
const polar = (radius, angle) => [radius * Math.cos(angle), radius * Math.sin(angle)];
const regular = (n, radius, start = 0) => Array.from({ length: n }, (_, i) => polar(radius, start + i * TAU / n));
const area = pts => pts.reduce((sum, [x, y], i) => sum + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0);
const polygon = pts => new CrossSection([area(pts) < 0 ? [...pts].reverse() : pts]);
const heartPoints = (width, count = 72) => {
  const k = width / 32, pts = [];
  for (let i = 0; i < count; i++) {
    const t = i / count * TAU;
    pts.push([16 * Math.sin(t) ** 3 * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k]);
  }
  return pts;
};
const starPoints = (diameter, tips = 5, inner = .4) => Array.from({ length: tips * 2 }, (_, i) =>
  polar(i % 2 ? diameter / 2 * inner : diameter / 2, -Math.PI / 2 + i * Math.PI / tips));

export function createMoreSolid(kind, v, h) {
  const { own, cube, cyl, prism, hull, revolve, diff, union, place } = h;
  const outline = (points, height) => own(Manifold.extrude(points, height));
  const ring2d = (cs, wall) => cs.subtract(cs.offset(-wall, 'Round', 2, 24));

  switch (kind) {
    case 'octprism': return place(prism(regular(8, v.diameter / 2, Math.PI / 8), v.height));
    case 'pentprism': return place(prism(regular(5, v.diameter / 2, Math.PI / 2), v.height));
    case 'oval': return place(outline(CrossSection.circle(1, curve(Math.max(v.width, v.depth) / 2, 96)).scale([v.width / 2, v.depth / 2]), v.thickness));
    case 'halfcyl': {
      const r = v.diameter / 2, pts = Array.from({ length: 49 }, (_, i) => polar(r, Math.PI * i / 48));
      return place(own(prism(pts, v.height).rotate([90, 0, 0])));
    }
    case 'arch': {
      const t = Math.min(v.width * .2, v.height * .25), ow = Math.min(v.width * .5, (v.height - t) * 1.6), zc = (v.height - t) - ow / 2;
      const opening = union([cube(ow, v.depth + 2, zc, -ow / 2, -1, -1), own(own(cyl(v.depth + 2, ow / 2, 0, 0, 0).rotate([-90, 0, 0])).translate([0, -1, zc]))]);
      return place(diff(cube(v.width, v.depth, v.height, -v.width / 2, 0, 0), opening));
    }
    case 'squaretube': {
      const w = Math.min(v.wall, v.side / 2 - 2);
      return place(diff(cube(v.side, v.side, v.height, -v.side / 2, 0, 0), cube(v.side - 2 * w, v.side - 2 * w, v.height + 2, -(v.side - 2 * w) / 2, w, -1)));
    }
    case 'uchannel': {
      const t = Math.min(v.thickness, v.width / 2 - 1, v.height - 1);
      return place(diff(cube(v.width, v.depth, v.height, -v.width / 2, 0, 0), cube(v.width - 2 * t, v.depth + 2, v.height, -(v.width - 2 * t) / 2, -1, t)));
    }
    case 'obelisk': {
      const s = v.side / 2, top = s * .6, shaft = v.height * .85;
      const a = hull([[-s, -s, 0], [s, -s, 0], [s, s, 0], [-s, s, 0], [-top, -top, shaft], [top, -top, shaft], [top, top, shaft], [-top, top, shaft]]);
      const b = hull([[-top, -top, shaft - .01], [top, -top, shaft - .01], [top, top, shaft - .01], [-top, top, shaft - .01], [0, 0, v.height]]);
      return place(union([a, b]));
    }
    case 'diamond': {
      const R = v.diameter / 2, pts = [];
      for (const [r, z] of [[R * .12, 0], [R, v.height * .4], [R * .55, v.height]]) for (const p of regular(8, r, Math.PI / 8)) pts.push([p[0], p[1], z]);
      return place(hull(pts));
    }
    case 'funnel': {
      const R = v.diameter / 2, rs = Math.min(v.hole / 2, R - 4), neck = v.height * .35;
      const outer = revolve([[0, 0], [rs + 1.6, 0], [rs + 1.6, neck], [R, v.height], [0, v.height]]);
      const inner = revolve([[0, -1], [rs, -1], [rs, neck], [R - 1.6, v.height], [R - 1.6, v.height + 1], [0, v.height + 1]]);
      return place(diff(outer, inner));
    }
    case 'egg': {
      const Rmax = v.height * .37, a0 = .3, pts = [];
      const zOf = a => v.height * (1 - Math.cos(a)) / 2, rOf = a => Rmax * Math.sin(a) * (1 + .16 * Math.cos(a));
      const z0 = zOf(a0);
      pts.push([0, 0]);
      for (let i = 0; i <= 40; i++) { const a = a0 + (Math.PI - a0) * i / 40; pts.push([Math.max(rOf(a), .001), zOf(a) - z0]); }
      pts[pts.length - 1] = [0, v.height - z0];
      return place(revolve(pts));
    }
    case 'knob': {
      const R = v.diameter / 2, H = v.height, pts = [[0, 0], [R, 0], [R, H * .18]];
      for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2; pts.push([R * Math.cos(a), H * .18 + (H * .82) * Math.sin(a)]); }
      pts[pts.length - 1] = [0, H];
      return place(diff(revolve(pts), cyl(H * .7 + 1, Math.min(v.hole, v.diameter - 6) / 2, 0, 0, -1)));
    }
    case 'spool': {
      const R = v.diameter / 2, core = Math.max(R * .55, v.hole / 2 + 3), flange = v.height * .16;
      return place(diff(union([cyl(v.height, core), cyl(flange, R), cyl(flange, R, 0, 0, v.height - flange)]), cyl(v.height + 2, Math.min(v.hole, core * 2 - 4) / 2, 0, 0, -1)));
    }
    case 'coin': {
      const R = v.diameter / 2;
      return place(union([cyl(v.thickness, R), diff(cyl(v.thickness + .8, R), cyl(v.thickness + 3, R - 1.6, 0, 0, -1))]));
    }
    case 'mountplate': {
      const hole = Math.min(v.hole, v.width / 4, v.depth / 4), inset = Math.min(8, v.width / 4, v.depth / 4);
      const spots = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([sx, sy]) => cyl(v.thickness + 2, hole / 2, sx * (v.width / 2 - inset), sy ? v.depth - inset : inset, -1));
      return place(diff(cube(v.width, v.depth, v.thickness, -v.width / 2, 0, 0), ...spots));
    }
    case 'fingerring': return place(diff(cyl(v.width, v.diameter / 2 + v.thickness), cyl(v.width + 2, v.diameter / 2, 0, 0, -1)));
    case 'bracelet': return place(diff(cyl(v.width, v.diameter / 2 + v.thickness), cyl(v.width + 2, v.diameter / 2, 0, 0, -1)));
    case 'cap': {
      const R = v.diameter / 2, w = Math.min(v.wall, R - 2);
      return place(diff(cyl(v.height, R), cyl(v.height, R - w, 0, 0, Math.min(w, v.height - 1))));
    }
    case 'column': {
      const R = v.diameter / 2, H = v.height;
      return place(revolve([[0, 0], [R, 0], [R, H * .06], [R * .78, H * .09], [R * .7, H * .12], [R * .7, H * .86], [R * .78, H * .89], [R, H * .92], [R, H], [0, H]]));
    }
    case 'tower': {
      const R = v.diameter / 2, notch = v.height * .12;
      return place(diff(cyl(v.height, R), cube(v.diameter * .22, v.diameter + 2, notch + 1, -v.diameter * .11, -R - 1, v.height - notch), cube(v.diameter + 2, v.diameter * .22, notch + 1, -R - 1, -v.diameter * .11, v.height - notch)));
    }
    case 'trophy': {
      const R = v.diameter / 2, H = v.height;
      const outer = revolve([[0, 0], [R * .55, 0], [R * .55, H * .06], [R * .18, H * .12], [R * .12, H * .32], [R * .3, H * .38], [R * .75, H * .5], [R, H * .75], [R, H], [0, H]]);
      const inner = revolve([[0, H * .8], [R * .88, H * .96], [R * .88, H + 1], [0, H + 1]]);
      return place(diff(outer, inner));
    }
    case 'moon': {
      const R = v.diameter / 2;
      return place(outline(CrossSection.circle(R, curve(R, 96)).subtract(CrossSection.circle(R * .82, curve(R, 96)).translate([R * .42, 0])), v.thickness));
    }
    case 'cloud': {
      const w = v.width, circles = [[-.28, 0, .2], [-.06, .1, .26], [.2, .05, .22], [.35, -.03, .14]];
      const parts = circles.map(([x, y, r]) => CrossSection.circle(r * w, curve(r * w)).translate([x * w, y * w]));
      parts.push(new CrossSection([[[-.4 * w, -.17 * w], [.46 * w, -.17 * w], [.46 * w, 0], [-.4 * w, 0]]]));
      return place(outline(CrossSection.union(parts), v.thickness));
    }
    case 'flower': {
      const D = v.diameter, parts = [CrossSection.circle(D * .17, curve(D * .17, 48))];
      for (let i = 0; i < v.petals; i++) parts.push(CrossSection.circle(D * (v.petals > 8 ? .14 : .2), curve(D * .2, 48)).translate(polar(D * (v.petals > 8 ? .34 : .28), i * TAU / v.petals)));
      return place(outline(CrossSection.union(parts), v.thickness));
    }
    case 'sun': {
      const D = v.diameter, rays = Array.from({ length: 24 }, (_, i) => polar(i % 2 ? D * .34 : D / 2, i * TAU / 24));
      return place(outline(CrossSection.union([polygon(rays), CrossSection.circle(D * .34, curve(D * .34))]), v.thickness));
    }
    case 'drop': {
      const r = v.width / 2, tip = r * 3, L = tip - r, alpha = Math.acos(r / L), pts = [[0, tip], [r * Math.sin(alpha), r + r * Math.cos(alpha)]];
      const start = Math.PI / 2 - alpha, end = start - (TAU - 2 * alpha);
      pts.length = 1;
      for (let i = 0; i <= 48; i++) { const a = start - (start - end) * i / 48; pts.push([r * Math.cos(a), r + r * Math.sin(a)]); }
      return place(outline(polygon(pts), v.thickness));
    }
    case 'bolt': {
      const base = [[.40, 1], [.10, .42], [.38, .42], [.26, 0], [.78, .58], [.50, .58], [.72, 1]];
      return place(outline(polygon(base.map(([x, y]) => [x * v.height, y * v.height])), v.thickness));
    }
    case 'crown': {
      const R = v.diameter / 2, band = v.height * .45, parts = [diff(cyl(band, R), cyl(band + 2, R - 2.4, 0, 0, -1))];
      for (let i = 0; i < 5; i++) { const [x, y] = polar(R - 1.2, i * TAU / 5 + Math.PI / 2); parts.push(cyl(v.height - band + .5, Math.min(R * .2, 5), x, y, band - .5, 0.4, 24)); }
      return place(union(parts));
    }
    case 'leaf': {
      const pts = [], n = 40;
      for (let i = 0; i <= n; i++) pts.push([v.width / 2 * Math.sin(Math.PI * i / n) ** .9, v.depth * i / n]);
      for (let i = n - 1; i > 0; i--) pts.push([-v.width / 2 * Math.sin(Math.PI * i / n) ** .9, v.depth * i / n]);
      return place(outline(polygon(pts), v.thickness));
    }
    case 'house': {
      const wall = v.height * .6, w = v.width / 2;
      return place(union([cube(v.width, v.depth, wall, -w, 0, 0), hull([[-w, 0, wall - .01], [w, 0, wall - .01], [-w, v.depth, wall - .01], [w, v.depth, wall - .01], [0, 0, v.height], [0, v.depth, v.height]])]));
    }
    case 'tree': {
      const H = v.height, cone = (z0, r, hh) => cyl(hh, r, 0, 0, z0, 0, 64);
      return place(union([cyl(H * .22, H * .06), cone(H * .12, H * .3, H * .36), cone(H * .32, H * .24, H * .38), cone(H * .55, H * .17, H * .45)]));
    }
    case 'rocket': {
      const H = v.height, R = H * .14, parts = [revolve([[0, 0], [R, 0], [R, H * .62], [R * .78, H * .8], [R * .4, H * .93], [0, H]])];
      for (let i = 0; i < 3; i++) {
        const fin = hull([[R - 1, -1.2, 0], [R - 1, 1.2, 0], [R - 1, -1.2, H * .35], [R - 1, 1.2, H * .35], [R * 1.9, -1.2, 0], [R * 1.9, 1.2, 0]]);
        parts.push(own(fin.rotate([0, 0, i * 120])));
      }
      return place(union(parts));
    }
    case 'car': {
      const w = v.width, d = v.depth, H = v.height, wr = H * .2, wt = d * .14, x = w * .3, parts = [];
      parts.push(cube(w, d - wt, H * .4, -w / 2, wt / 2, wr * .6));
      parts.push(cube(w * .5, (d - wt) * .85, H * .36, -w * .22, wt / 2 + (d - wt) * .075, wr * .6 + H * .4 - .01));
      for (const sx of [-1, 1]) for (const y0 of [0, d - wt]) parts.push(own(own(cyl(wt, wr, 0, 0, 0, wr, 48).rotate([-90, 0, 0])).translate([sx * x, y0, wr])));
      return place(union(parts));
    }
    case 'mushroom': {
      const D = v.diameter, H = v.height, pts = [[0, H * .45], [D / 2, H * .45]];
      for (let i = 1; i <= 24; i++) { const a = i / 24 * Math.PI / 2; pts.push([D / 2 * Math.cos(a), H * .45 + H * .55 * Math.sin(a)]); }
      pts[pts.length - 1] = [0, H];
      return place(union([revolve(pts), cyl(H * .5, D * .2)]));
    }
    case 'cookiestar': case 'cookieheart': case 'cookiecircle': {
      const shape = kind === 'cookiestar' ? polygon(starPoints(v.diameter, 5, .42))
        : kind === 'cookieheart' ? polygon(heartPoints(v.diameter)) : CrossSection.circle(v.diameter / 2, curve(v.diameter / 2, 96));
      return place(outline(ring2d(shape, v.wall), v.height));
    }
    default: return createThirdSolid(kind, v, h);
  }
}
