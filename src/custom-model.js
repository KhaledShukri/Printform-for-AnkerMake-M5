import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { CrossSection, Manifold, curve, meshFrom, roundedFootprint } from './design.js';

const shapes = new Set(['path', 'polygon', 'rect', 'circle', 'ellipse']);
const attributes = new Set(['xmlns', 'viewBox', 'width', 'height', 'd', 'points', 'x', 'y', 'cx', 'cy',
  'r', 'rx', 'ry', 'transform', 'fill', 'fill-rule']);

export function readFlatSVG(source) {
  const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
  if (svg.localName !== 'svg' || svg.ownerDocument.doctype) throw Error('svg');
  const elements = [svg, ...svg.querySelectorAll('*')];
  if (elements.length > 101) throw Error('svg');
  for (const element of elements) {
    if (element !== svg && element.localName !== 'g' && !shapes.has(element.localName)) throw Error('svg');
    for (const attribute of element.attributes) {
      if (!attributes.has(attribute.name) || attribute.value.length>32768 || /url\s*\(/i.test(attribute.value)) throw Error('svg');
    }
  }
  const paths = new SVGLoader().parse(svg.outerHTML).paths;
  const contours = paths.flatMap(path => SVGLoader.createShapes(path).flatMap(shape => {
    const { shape: edge, holes } = shape.extractPoints(12);
    return [edge, ...holes].map(loop => loop.map(({x, y}) => [x, -y]));
  }));
  const points = contours.flat();
  if (!points.length || points.length > 8000 || points.some(p => p.some(n => !Number.isFinite(n) || Math.abs(n) > 1e7))) throw Error('svg');
  return contours;
}

export function customMesh({ kind, width, depth, thickness, relief, wall, hole, placement, finish, contours, lettering }) {
  const owned = new Set();
  const keep = value => (owned.add(value), value);
  const inRange = (n,min,max) => Number.isFinite(n) && n >= min && n <= max;
  function fittedArtwork(maxWidth,maxDepth,x,y) {
    const points = contours.flat();
    const axes = [0,1].map(i => points.map(p => p[i]));
    const min = axes.map(a => Math.min(...a)), max = axes.map(a => Math.max(...a));
    const scale = Math.min(maxWidth/(max[0]-min[0]),maxDepth/(max[1]-min[1]));
    if (!Number.isFinite(scale) || !(scale > 0) || max.some((n,i)=>n===min[i])) throw Error('svg');
    return keep(new CrossSection(contours.map(loop => loop.map(p => [
      (p[0]-(min[0]+max[0])/2)*scale+x, (p[1]-(min[1]+max[1])/2)*scale+y
    ])), 'EvenOdd'));
  }
  try {
    let solid;
    if (kind === 'cutter') {
      if (!contours || !inRange(width,15,220) || !inRange(thickness,5,35) || !inRange(wall,.8,4)) throw Error('dimensions');
      const outline = fittedArtwork(width,width,0,0);
      if (outline.numContour() !== 1) throw Error('outline');
      const outer = keep(outline.offset(wall,'Round',2,32));
      const ring = keep(outer.subtract(outline));
      solid = keep(ring.extrude(thickness));
    } else {
      const key = kind === 'key';
      if (!inRange(width,key?36:25,235) || !inRange(depth,15,235) || !inRange(thickness,2,10) ||
          !inRange(relief,.4,3) || (finish==='engraved' && relief>thickness-1) ||
          (key && (!inRange(hole,3,8) || depth < hole+6))) throw Error('dimensions');
      const base = keep(new CrossSection([roundedFootprint(width,depth,Math.min(4,width/4,depth/4))]));
      solid = keep(base.extrude(thickness));
      const direction = placement==='right'?1:-1;
      const offset = key ? -direction*7 : 0;
      const artWidth = width-(key?22:0);
      const art = contours ? fittedArtwork(artWidth-12,depth-10,offset,depth/2)
        : keep(new CrossSection(lettering.map(([x,y,w,h])=>[
          [x+offset,y],[x+offset+w,y],[x+offset+w,y+h],[x+offset,y+h]
        ]),'NonZero'));
      if (art.isEmpty()) throw Error('art');
      const engraved = finish==='engraved';
      const feature = keep(keep(art.extrude(relief+.1)).translate([0,0,engraved?thickness-relief:thickness-.1]));
      solid = keep(engraved ? solid.subtract(feature) : solid.add(feature));
      if (key) {
        const cut = keep(keep(Manifold.cylinder(thickness+relief+2,hole/2,hole/2,curve(hole/2)))
          .translate([direction*(width/2-hole/2-3),depth/2,-1]));
        solid = keep(solid.subtract(cut));
      }
    }
    if (solid.isEmpty() || solid.status() !== 'NoError') throw Error('geometry');
    return meshFrom(solid).faces;
  } finally {
    [...owned].reverse().forEach(item => item.delete());
  }
}
