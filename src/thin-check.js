// Thin parts (owner request 10 Dec 2026). Straight lines are cast through the model along X, Y and Z on a grid; every
// stretch of a line that lies inside the solid is a local thickness along that axis. A warning only. Every tapered
// edge (a fin edge, a leaf edge) has a narrow thin band and a slanted wall measures a little thicker than it is, so the
// warning needs at least 3% of the lines to be thin. The M5 nozzle is 0.4 mm: under 0.8 mm (two lines) a part is
// fragile, under 0.4 mm the nozzle may skip it.
export const THIN_LIMIT = 0.8, TOO_THIN = 0.4, M5_LONGEST = 235;
const SHARE = 0.03, SEVERE_SHARE = 0.01, MIN_LINES = 8;
const JITTER = [0.5 + 0.000137, 0.5 + 0.000291]; // keeps the lines off exact edges and corners of the triangles

// Every inside stretch of every line, sorted, measured once per model. Thickness grows in proportion to a uniform
// scale (and 90 degree turns only swap the axes), so a size change reuses it: see thinAt().
export function thicknessProfile(faces, { rays = 40000 } = {}) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const tri of faces) for (const v of tri) for (let i = 0; i < 3; i++) { if (v[i] < min[i]) min[i] = v[i]; if (v[i] > max[i]) max[i] = v[i]; }
  const pieces = [];
  let lines = 0;
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3, w = (axis + 2) % 3;
    const su = max[u] - min[u], sw = max[w] - min[w];
    if (!(su > 0 && sw > 0)) continue;
    const step = Math.max(0.05, Math.sqrt(su * sw / rays));
    const nu = Math.max(1, Math.ceil(su / step)), nw = Math.max(1, Math.ceil(sw / step));
    const hits = new Map();
    for (const [a, b, c] of faces) {
      const ux = [a[u], b[u], c[u]], wx = [a[w], b[w], c[w]];
      const d = (b[u] - a[u]) * (c[w] - a[w]) - (c[u] - a[u]) * (b[w] - a[w]);
      if (Math.abs(d) < 1e-14) continue;                 // seen edge-on along this axis: no line goes through it
      const i0 = Math.max(0, Math.ceil((Math.min(...ux) - min[u]) / step - JITTER[0]));
      const i1 = Math.min(nu - 1, Math.floor((Math.max(...ux) - min[u]) / step - JITTER[0]));
      const j0 = Math.max(0, Math.ceil((Math.min(...wx) - min[w]) / step - JITTER[1]));
      const j1 = Math.min(nw - 1, Math.floor((Math.max(...wx) - min[w]) / step - JITTER[1]));
      for (let i = i0; i <= i1; i++) {
        const pu = min[u] + (i + JITTER[0]) * step;
        for (let j = j0; j <= j1; j++) {
          const pw = min[w] + (j + JITTER[1]) * step;
          const l1 = ((b[u] - pu) * (c[w] - pw) - (c[u] - pu) * (b[w] - pw)) / d;
          const l2 = ((c[u] - pu) * (a[w] - pw) - (a[u] - pu) * (c[w] - pw)) / d;
          const l3 = 1 - l1 - l2;
          if (l1 < 0 || l2 < 0 || l3 < 0) continue;
          const at = l1 * a[axis] + l2 * b[axis] + l3 * c[axis];
          const key = i * nw + j;
          const list = hits.get(key);
          // d > 0: the face points along +axis (the line leaves the solid here); d < 0: it enters.
          if (list) list.push(at, d > 0 ? -1 : 1); else hits.set(key, [at, d > 0 ? -1 : 1]);
        }
      }
    }
    for (const list of hits.values()) {
      lines++;
      const order = [];
      for (let k = 0; k < list.length; k += 2) order.push(k);
      order.sort((p, q) => list[p] - list[q]);
      let depth = 0, start = 0, broken = false;
      const found = [];
      for (const k of order) {
        const before = depth;
        depth += list[k + 1];
        if (depth < 0) { broken = true; break; }
        if (before === 0 && depth > 0) start = list[k];
        if (before > 0 && depth === 0) found.push(list[k] - start);
      }
      if (broken || depth !== 0) continue;               // an open or self-crossing place: not measured
      for (const piece of found) if (piece > 1e-4) pieces.push(piece);
    }
  }
  pieces.sort((p, q) => p - q);
  return { lines, pieces, longest: Math.max(...max.map((x, i) => x - min[i])) };
}

// The warning for the model scaled so its longest side is `longest` mm (default: the size it was measured at).
export function thinAt(profile, longest = profile.longest, limit = THIN_LIMIT) {
  const k = longest / profile.longest, lines = profile.lines;
  const thin = [];
  for (const piece of profile.pieces) { const t = piece * k; if (t >= limit) break; thin.push(t); }
  const allowed = Math.max(MIN_LINES, Math.floor(SHARE * lines));
  const found = lines > 0 && thin.length >= allowed;
  const severe = found && thin.filter(x => x < TOO_THIN).length >= Math.max(MIN_LINES, SEVERE_SHARE * lines);
  // Scaling by k makes every piece k times thicker: the thin share drops under 3% once the allowed-th thinnest piece reaches 0.8 mm.
  const grow = found ? limit / thin[allowed - 1] : 1;
  return {
    lines, thinLines: thin.length, found, severe,
    share: lines ? thin.length / lines : 0,
    typical: thin.length ? thin[Math.floor(thin.length / 2)] : null,
    grow,
  };
}

const words = {
  en: {
    thin: 'Thin parts: about {p}% of the model is under 0.8 mm thick (typically {t} mm), so those parts may print weak or break.',
    severe: 'Some are under 0.4 mm and the M5 nozzle may skip them.',
    grow: 'Making the longest side about {s} mm would make them thick enough.',
    cannot: 'Even the largest M5 size would not make them thick enough; thicken them in a 3D program or choose another model.',
  },
  ar: {
    thin: 'أجزاء رفيعة: حوالي {p}% من المجسّم سُمكه أقل من 0.8 مم (غالبًا {t} مم)، فالأجزاء دي ممكن تطلع ضعيفة أو تتكسر.',
    severe: 'وفيه أجزاء أقل من 0.4 مم ممكن فوهة الـM5 ما تطبعهاش.',
    grow: 'لو كبّرت أطول ضلع لحوالي {s} مم هتبقى تخينة كفاية.',
    cannot: 'حتى أكبر مقاس في الـM5 مش هيخليها تخينة كفاية؛ تخّنها في برنامج 3D أو اختار موديل تاني.',
  },
};

export function thinText(result, language, longest) {
  if (!result?.found || !(result.typical > 0) || !(result.grow > 0)) return '';
  const copy = words[language] || words.en;
  const needed = longest * result.grow;
  const parts = [copy.thin.replace('{p}', String(Math.max(1, Math.round(result.share * 100)))).replace('{t}', result.typical.toFixed(2))];
  if (result.severe) parts.push(copy.severe);
  parts.push(needed <= M5_LONGEST ? copy.grow.replace('{s}', String(Math.ceil(needed - 1e-6))) : copy.cannot);
  return parts.join(' ');
}

export const thinParts = (faces, options) => thinAt(thicknessProfile(faces, options));
