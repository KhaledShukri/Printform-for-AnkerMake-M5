import { crossLimitIssue } from './cross-limits.js';
import { finish } from './finish.js';
import { Manifold, CrossSection, curve, geometry, meshFrom, roundedFootprint } from './design.js';
import { fitStand, normalizeDesign } from './catalog.js';
import { createExtraSolid } from './extra-shapes.js';
import { fitLibrary, libraryShape } from './shape-library.js';

// Fit clearance between a box and its lid insert, and around the hinge pin (owner request 10 Dec 2026). The user sets
// it from the tolerance test result; 0.35 mm is the default. The page loads the saved value (src/fit-setting.js).
export const FIT_DEFAULT = .35, FIT_RANGE = [.1, .8];
let fit = FIT_DEFAULT;
export function setFitClearance(value) {
  const n = Number(value);
  fit = Number.isFinite(n) && n >= FIT_RANGE[0] && n <= FIT_RANGE[1] ? Math.round(n * 100) / 100 : FIT_DEFAULT;
  return fit;
}
export const fitClearance = () => fit;

const rectangle = (x, y, width, depth) => [[x, y], [x + width, y], [x + width, y + depth], [x, y + depth]];

export function createDesign(kind, input, { phone, lettering } = {}) {
  const v = normalizeDesign(kind, input);
  const tooBig = crossLimitIssue(kind, v);
  if (tooBig) throw new Error(`${tooBig.field} ${tooBig.value} is too large for the other measurements (largest ${tooBig.max})`);
  if (kind === 'stand') return geometry(phone ? fitStand(v, phone) : v, phone);
  const library = libraryShape(kind);  // realistic model, when its file is loaded (see shape-library.js)
  if (library) return fitLibrary(library, v);
  const temporary = [];
  const keep = shape => (temporary.push(shape), shape);
  const shift = (shape, x, y, z) => keep(shape.translate([x, y, z]));
  const cube = (w, d, h, x, y, z) => shift(keep(Manifold.cube([w, d, h])), x, y, z);
  const roundedBox = (w, d, h, x, y, z, radius) => {
    const r = Math.min(radius, (w - .2) / 2, (d - .2) / 2);
    return shift(keep(Manifold.extrude([roundedFootprint(w, d, r)], h)), x + w / 2, y, z);
  };
  const cylinder = (h, r0, r1, x, y, z) => shift(keep(Manifold.cylinder(h, r0, r1, curve(Math.max(r0, r1)))), x, y, z);
  const union = shapes => keep(Manifold.union(shapes));
  const subtract = (shape, cuts) => cuts.length ? keep(Manifold.difference([shape, ...cuts])) : shape;
  let solid;
  let lid;
  try {
    switch (kind) {
      case 'box':
      case 'tray': {
        const { width, depth, height, wall } = v;
        const count = kind === 'tray' ? v.compartments : 1;
        const cavityWidth = (width - (count + 1) * wall) / count;
        if (cavityWidth < 6) throw new Error('Compartments too narrow');
        const corners = v.form === 'rounded' ? 7 : 0;
        const block = (w, d, h, x, y, z, r = corners) => corners
          ? roundedBox(w, d, h, x, y, z, Math.max(1, r)) : cube(w, d, h, x, y, z);
        const cuts = Array.from({ length: count }, (_, i) =>
          block(cavityWidth, depth - 2 * wall, height, -width / 2 + wall + i * (cavityWidth + wall), wall, wall, corners - wall));
        solid = subtract(block(width, depth, height, -width / 2, 0, 0), cuts);
        if (kind === 'box' && v.lid) {
          const clearance = fit;
          const offset = wall + clearance;
          const insertWidth = width - 2 * offset;
          const insertDepth = depth - 2 * offset;
          const plate = v.magnets ? 3.2 : 2;
          // Magnet pockets: 6.2 x 2.4 mm for 6 x 2 mm disc magnets, in four corner posts inside the box and matching lid corners.
          const post = 4.4, pocket = 3.1, pockets = [];
          if (v.magnets) {
            if (width < 30 || depth < 30) throw new Error('Box too small for magnets');
            const px = width / 2 - wall - post + .6, py = wall + post - .6;
            for (const sx of [-1, 1]) for (const sy of [0, 1]) pockets.push([sx * px, sy ? depth - py : py]);
            const posts = pockets.map(([x, y]) => cylinder(height, post, post, x, y, 0));
            const holes = pockets.map(([x, y]) => cylinder(2.6, pocket, pocket, x, y, height - 2.4));
            solid = subtract(union([solid, ...posts]), holes);
          }
          const notch = pockets.map(([x, y]) => cylinder(8, post + .45, post + .45, x, y, plate - 3));
          const insertBody = subtract(block(insertWidth, insertDepth, 3.2, -insertWidth / 2, offset, plate - .4, corners - offset), [
            block(insertWidth - 3.2, insertDepth - 3.2, 3.6, -insertWidth / 2 + 1.6, offset + 1.6, plate - .05, corners - offset - 1.6), ...notch
          ]);
          const lidHoles = pockets.map(([x, y]) => cylinder(2.6, pocket, pocket, x, y, plate - 2.4));
          const cover = subtract(union([block(width, depth, plate, -width / 2, 0, 0), insertBody]), lidHoles);
          if (!v.hinge) lid = cover;
          else {
            // Print-in-place pin hinge along the back edge. The lid is printed flat behind the box and folds 180 degrees over it.
            const R = 3.6, pin = 1.6, axial = .6, ya = depth + R + .5, za = (height + plate) / 2, yl = 2 * ya - depth;
            if (yl + depth > 232) throw new Error('Hinged box too deep');
            const length = Math.max(24, Math.min(90, width - 16)), seg = (length - 2 * axial) / 3;
            const along = (x0, x1, radius, y = ya, z = za) => keep(keep(keep(Manifold.cylinder(x1 - x0, radius, radius, curve(radius, 48))).rotate([0, 90, 0])).translate([x0, y, z]));
            const x0 = -length / 2;
            const knuckles = [[x0, x0 + seg], [length / 2 - seg, length / 2]];
            const bodyParts = knuckles.flatMap(([a, b]) => [along(a, b, R), cube(b - a, ya - depth + 1, za, a, depth - 1, 0)]);
            const mid = [x0 + seg + axial, x0 + 2 * seg + axial];
            const lidRing = union([along(mid[0], mid[1], R), cube(mid[1] - mid[0], yl - ya + 1, za, mid[0], ya + .5, 0)]);
            const bore = along(mid[0] - 1, mid[1] + 1, pin + fit + .05);   // 0.4 mm around the pin at the default fit
            const lidHinged = subtract(union([shift(cover, 0, yl - 0, 0), lidRing]), [bore]);
            solid = union([solid, ...bodyParts, along(x0, length / 2, pin), lidHinged]);
          }
        }
        break;
      }
      case 'pen':
      case 'pot': {
        const { diameter, height, wall } = v;
        const radius = diameter / 2;
        const flared = kind === 'pot' ? v.form !== 'straight' : v.form === 'tapered';
        const baseRadius = flared ? radius * .78 : radius;
        const atFloor = baseRadius + (radius - baseRadius) * wall / height;
        const excess = (radius - baseRadius) * 2 / height;
        const cuts = [cylinder(height - wall + 2, atFloor - wall, radius - wall + excess, 0, radius, wall)];
        if (kind === 'pot') {
          for (let i = 0; i < v.drains; i++) {
            const angle = i * 2 * Math.PI / v.drains;
            const offset = v.drains === 1 ? 0 : baseRadius * .54;
            cuts.push(cylinder(wall + 2, 2, 2, offset * Math.cos(angle), radius + offset * Math.sin(angle), -1));
          }
        }
        solid = subtract(cylinder(height, baseRadius, radius, 0, radius, 0), cuts);
        break;
      }
      case 'coaster':
      case 'saucer': {
        const { diameter, height, thickness, wall } = v;
        const radius = diameter / 2;
        if (v.form === 'square') {
          const inside = diameter - 2 * wall;
          solid = subtract(roundedBox(diameter, diameter, height, -radius, 0, 0, 6), [
            roundedBox(inside, inside, height + 1, -inside / 2, wall, thickness, Math.max(1, 6 - wall))
          ]);
          break;
        }
        const baseRadius = kind === 'saucer' ? radius - 2 : radius;
        const floorRadius = baseRadius + (radius - baseRadius) * thickness / height;
        const topRadius = radius + (radius - baseRadius) / height;
        solid = subtract(cylinder(height, baseRadius, radius, 0, radius, 0), [
          cylinder(height - thickness + 1, floorRadius - wall, topRadius - wall, 0, radius, thickness)
        ]);
        break;
      }
      case 'ball': {
        const radius = v.diameter / 2;
        const sphere = shift(keep(Manifold.sphere(radius, v.form === 'faceted' ? 12 : curve(radius, 64, 160))), 0, radius, radius * .82);
        solid = subtract(sphere, [cube(v.diameter + 2, v.diameter + 2, radius + 1, -radius - 1, -1, -radius - 1)]);
        break;
      }
      case 'cable': {
        const { channels, diameter, depth } = v;
        const diameterWithClearance = diameter + .5;
        const pitch = diameterWithClearance + 4;
        const width = channels * pitch + 4;
        const radius = diameterWithClearance / 2;
        const height = diameterWithClearance + 3;
        const cuts = [];
        for (let i = 0; i < channels; i++) {
          const x = (i - (channels - 1) / 2) * pitch;
          const opening = diameter * .82;
          const bore = keep(keep(Manifold.cylinder(depth + 2, radius, radius, curve(radius, 40))).rotate([-90, 0, 0]));
          cuts.push(shift(bore, x, -1, radius + 2.3), cube(opening, depth + 2, height, x - opening / 2, -1, radius + 2.3));
        }
        const base = v.form === 'comb' ? roundedBox(width, depth, height, -width / 2, 0, 0, 2)
          : cube(width, depth, height, -width / 2, 0, 0);
        if (v.form === 'comb') {
          for (let i = 1; i < channels; i++) {
            const x = (i - channels / 2) * pitch;
            cuts.push(cube(1.6, depth + 2, height, x - .8, -1, 2));
          }
        }
        solid = subtract(base, cuts);
        break;
      }
      case 'hook': {
        const { width, height, depth, hole } = v;
        const hookWidth = Math.min(width * .63, 26);
        const stem = height * .29;
        const lipHeight = Math.min(height * .22, 18);
        const profile = [[stem - 6, 3.5], [stem + 8, 3.5], [stem + 3, depth - 7],
          [stem + lipHeight, depth - 7], [stem + lipHeight + 2, depth],
          [stem - 3, depth], [stem - 7, depth - 4]];
        const arm = (breadth, x) => keep(keep(Manifold.extrude([profile], breadth))
          .transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, x, 0, 0, 1]));
        const doubleWidth = (width - 12) / 2;
        const arms = v.form === 'double' ? [arm(doubleWidth, -width / 2 + 2), arm(doubleWidth, 4)]
          : [arm(hookWidth, -hookWidth / 2)];
        solid = subtract(union([cube(width, height, 5, -width / 2, 0, 0), ...arms]), [
          cylinder(8, hole / 2, hole / 2, 0, 5.5, -1),
          cylinder(8, hole / 2, hole / 2, 0, height - 8, -1)
        ]);
        break;
      }
      case 'nameplate':
      case 'keytag': {
        const { width, depth, thickness, relief } = v;
        if (!lettering?.length) throw new Error('Missing lettering');
        const radius = depth / 2;
        const left = -(width - depth) / 2;
        let base;
        if (kind === 'keytag' && v.form === 'badge') {
          const half = width / 2;
          base = keep(Manifold.extrude([[[-half + 4, 0], [half - 4, 0], [half, 4], [half, depth - 4],
            [half - 4, depth], [-half + 4, depth], [-half, depth - 4], [-half, 4]]], thickness));
        } else if (kind === 'keytag') {
          base = union([
            cube(width - depth, depth, thickness, left, 0, 0),
            cylinder(thickness, radius, radius, left, radius, 0),
            cylinder(thickness, radius, radius, -left, radius, 0)
          ]);
        } else {
          base = v.form === 'rounded' ? roundedBox(width, depth, thickness, -width / 2, 0, 0, 14)
            : cube(width, depth, thickness, -width / 2, 0, 0);
        }
        const shapes = lettering.map(([x, y, w, h]) => rectangle(x, y, w, h));
        const letters = shift(keep(Manifold.extrude(shapes, relief + .12)), 0, 0, thickness - .12);
        solid = union([base, letters]);
        if (kind === 'keytag') {
          solid = subtract(solid, [cylinder(thickness + 2, v.hole / 2, v.hole / 2, 7 - width / 2, radius, -1)]);
        }
        break;
      }
      default:
        solid = createExtraSolid(kind, v, keep);
        break;
    }
    // Hinged and magnet boxes keep their exact edges (moving and mating parts).
    const soft = shape => kind === 'box' && (v.hinge || v.magnets) ? shape : finish(shape, kind, keep, { Manifold, CrossSection });
    const primary = meshFrom(soft(solid));
    if (!lid) return primary;
    const cover = meshFrom(soft(lid));
    const offset = v.width + 8;
    const faces = [
      ...primary.faces.map(face => face.map(([x, y, z]) => [x - offset / 2, y, z])),
      ...cover.faces.map(face => face.map(([x, y, z]) => [x + offset / 2, y, z]))
    ];
    return { ...primary, faces, previewSize: [v.width * 2 + 8, v.depth, v.height], parts: { body: primary.faces, lid: cover.faces } };
  } finally {
    temporary.reverse().forEach(shape => shape.delete());
  }
}

export function createLettering(text, width, depth) {
  if (!text || !/[\p{L}\p{N}]/u.test(text) || /[^\p{Script=Arabic}\p{Script=Latin}\p{N}\p{M} ._'’&-]/u.test(text)) return null;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const font = 'bold 150px Arial, Tahoma, sans-serif';
  const direction = /\p{Script=Arabic}/u.test(text) ? 'rtl' : 'ltr';
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.direction = direction;
  const m = ctx.measureText(text);
  const originalWidth = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
  const originalHeight = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  if (!originalWidth || !originalHeight) return null;
  const scale = Math.min((width - 12) / originalWidth, (depth - 10) / originalHeight, .18);
  if (originalHeight * scale < 5) return null;
  const ppmm = 5;
  const factor = scale * ppmm;
  canvas.width = Math.ceil(originalWidth * factor) + 8;
  canvas.height = Math.ceil(originalHeight * factor) + 8;
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.direction = direction;
  ctx.scale(factor, factor);
  ctx.fillText(text, m.actualBoundingBoxLeft + 4 / factor, m.actualBoundingBoxAscent + 4 / factor);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const runs = [];
  const alpha = (x, y) => data[(y * canvas.width + x) * 4 + 3] >= 112;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (!alpha(x, y)) continue;
      const start = x;
      while (x + 1 < canvas.width && alpha(x + 1, y)) x++;
      runs.push([(start - canvas.width / 2) / ppmm - .025,
        depth / 2 + (canvas.height / 2 - y - 1) / ppmm - .025,
        (x - start + 1) / ppmm + .05, 1 / ppmm + .05]);
    }
  }
  return runs.length ? runs : null;
}

export function createDesignLettering(kind, { text, width, depth }) {
  if (kind !== 'keytag') return createLettering(text, width, depth);
  // Leave space for the ring hole and the rounded end of the tag.
  return createLettering(text, width - 24, depth)?.map(([x, y, w, h]) => [x + 5, y, w, h]);
}
