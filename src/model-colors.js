import { strToU8, zipSync } from 'three/addons/libs/fflate.module.js';

export function parseHex(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(text)) return text;
  if (/^#[0-9a-f]{3}$/.test(text)) return '#' + [...text.slice(1)].map(digit => digit.repeat(2)).join('');
  return null;
}

export function colorStops(bands, height, letterHeight) {
  const stops = new Map();
  for (const band of bands) {
    const z = band.letters && letterHeight != null ? letterHeight : height * band.percent / 100;
    const at = band.letters ? Math.fround(z) : Math.round(z * 1e6) / 1e6;
    if (at > 0 && at < height) stops.set(at, band.color);
  }
  return Array.from(stops, ([height, color]) => ({ height, color })).sort((a, b) => a.height - b.height);
}

const equal = (a, b) => a.every((coordinate, i) => Math.abs(coordinate - b[i]) < 1e-9);

function append(polygon, point) {
  if (!polygon.length || !equal(polygon.at(-1), point)) polygon.push(point);
}

function cut(polygon, height) {
  const lower = [];
  const upper = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const below = a[2] <= height;
    append(below ? lower : upper, a);
    if (below === (b[2] <= height)) continue;
    const [lo, hi] = below ? [a, b] : [b, a];
    const t = (height - lo[2]) / (hi[2] - lo[2]);
    const intersection = [lo[0] + t * (hi[0] - lo[0]), lo[1] + t * (hi[1] - lo[1]), height];
    append(lower, intersection);
    append(upper, intersection);
  }
  return [lower, upper];
}

function triangulate(output, polygon, color) {
  if (polygon.length > 1 && equal(polygon[0], polygon.at(-1))) polygon.pop();
  for (let i = 1; i + 1 < polygon.length; i++) {
    const a = polygon[0], b = polygon[i], c = polygon[i + 1];
    const u = b.map((coordinate, axis) => coordinate - a[axis]);
    const v = c.map((coordinate, axis) => coordinate - a[axis]);
    const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    if (area > 1e-10) output.push({ face: [a, b, c], color });
  }
}

export function colorTriangles(faces, base, stops = []) {
  if (!stops.length) return faces.map(face => ({ face, color: base }));
  const output = [];
  for (const face of faces) {
    let polygon = face;
    let color = base;
    for (const stop of stops) {
      if (polygon.every(point => point[2] <= stop.height)) break;
      const [lower, upper] = cut(polygon, stop.height);
      triangulate(output, lower, color);
      polygon = upper;
      color = stop.color;
    }
    triangulate(output, polygon.slice(), color);
  }
  return output;
}

const packageTypes = '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
const packageRels = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';

export function toColor3MF(triangles) {
  const vertices = [];
  const vertexIds = new Map();
  const palette = new Map();
  const coordinate = n => Number(n.toFixed(7)).toString();
  const vertex = point => {
    const [x, y, z] = point.map(coordinate);
    const key = [x, y, z].join(',');
    if (!vertexIds.has(key)) {
      vertexIds.set(key, vertices.length);
      vertices.push(`<vertex x="${x}" y="${y}" z="${z}"/>`);
    }
    return vertexIds.get(key);
  };
  const rows = [];
  for (const { face, color } of triangles) {
    const [a, b, c] = face.map(vertex);
    if (a === b || a === c || b === c) continue;
    if (!palette.has(color)) palette.set(color, palette.size);
    rows.push(`<triangle v1="${a}" v2="${b}" v3="${c}" pid="1" p1="${palette.get(color)}"/>`);
  }
  const materials = Array.from(palette, ([color]) => `<base name="${color.toUpperCase()}" displaycolor="${color.toUpperCase()}FF"/>`).join('');
  const model = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">${materials}</basematerials><object id="2" type="model" pid="1" pindex="0"><mesh><vertices>${vertices.join('')}</vertices><triangles>${rows.join('')}</triangles></mesh></object></resources><build><item objectid="2"/></build></model>`;
  return zipSync({
    '[Content_Types].xml': strToU8(packageTypes),
    '_rels/.rels': strToU8(packageRels),
    '3D/3dmodel.model': strToU8(model)
  });
}
