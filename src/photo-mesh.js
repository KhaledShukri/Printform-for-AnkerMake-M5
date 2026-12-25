// Geometry-only checks: these do not certify wall thickness or physical printability.
export const MAX_FACES = 200000;
export function inspectMesh(faces) {
  if (!faces.length || faces.length > MAX_FACES) throw Error('mesh');
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const edges = new Map();
  let degenerate = 0, volume = 0;
  // Separate closed shells that overlap each other are not a valid solid. Edge checks cannot see that, so shells are grouped by shared corners and their boxes compared (a warning only, never a block).
  const parent = new Map();
  const links = new Map();
  const find = k => { if (!parent.has(k)) parent.set(k, k); let r = k; while (parent.get(r) !== r) r = parent.get(r); while (parent.get(k) !== r) { const next = parent.get(k); parent.set(k, r); k = next; } return r; };
  const join = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
  for (const tri of faces) {
    if (tri.length !== 3) throw Error('mesh');
    for (const v of tri) {
      if (v.length !== 3 || v.some(x => !Number.isFinite(x))) throw Error('mesh');
      v.forEach((x, i) => { min[i] = Math.min(min[i], x); max[i] = Math.max(max[i], x); });
    }
    const [a,b,c] = tri;
    const cross = [(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]), (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]), (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];
    if (Math.hypot(...cross) < 1e-12) degenerate++;
    volume += (a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
    const keys = tri.map(v => v.map(x => Math.round(x * 1e6)).join(','));
    join(keys[0], keys[1]); join(keys[1], keys[2]);
    // Vertex link: the faces around one corner must form ONE fan. Two fans meeting at a single point is not a solid.
    for (let i=0;i<3;i++) {
      const link=links.get(keys[i]) || links.set(keys[i],new Map()).get(keys[i]);
      const x=keys[(i+1)%3], y=keys[(i+2)%3];
      for (const k of [x,y]) if (!link.has(k)) link.set(k,k);
      const lf=k=>{let r=k;while(link.get(r)!==r)r=link.get(r);return r;};
      const rx=lf(x), ry=lf(y); if (rx!==ry) link.set(rx,ry);
    }
    for (let i=0;i<3;i++) {
      const x=keys[i], y=keys[(i+1)%3], key=x<y?`${x}|${y}`:`${y}|${x}`;
      const edge=edges.get(key) || [0,0]; edge[0]++; edge[1]+=x<y?1:-1; edges.set(key,edge);
    }
  }
  const size=max.map((x,i)=>x-min[i]);
  if (size.some(x=>x<=0 || !Number.isFinite(x))) throw Error('mesh');
  let badEdges=0;
  for (const [count, direction] of edges.values()) if (count!==2 || direction!==0) badEdges++;
  let pinched=0;
  for (const link of links.values()) {
    const roots=new Set();
    for (const k of link.keys()) { let r=k; while(link.get(r)!==r) r=link.get(r); roots.add(r); }
    if (roots.size>1) pinched++;
  }
  const boxes = new Map();
  for (const tri of faces) {
    const root = find(tri[0].map(x => Math.round(x * 1e6)).join(','));
    const box = boxes.get(root) || [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (const v of tri) v.forEach((x, i) => { box[0][i] = Math.min(box[0][i], x); box[1][i] = Math.max(box[1][i], x); });
    boxes.set(root, box);
  }
  const shells = [...boxes.values()];
  let overlap = false, overlapChecked = true;
  if (shells.length > 5000) overlapChecked = false;  // too many parts to compare: say so instead of reporting "no overlap"
  else if (shells.length > 1) {
    // Sweep along X: only boxes whose X ranges overlap are compared with each other.
    const order = shells.map((_, i) => i).sort((a, b) => shells[a][0][0] - shells[b][0][0]);
    for (let a = 0; a < order.length && !overlap; a++) {
      const A = shells[order[a]];
      for (let b = a + 1; b < order.length; b++) {
        const B = shells[order[b]];
        if (B[0][0] >= A[1][0] - 1e-6) break;
        if ([1, 2].every(axis => Math.min(A[1][axis], B[1][axis]) - Math.max(A[0][axis], B[0][axis]) > 1e-6)) { overlap = true; break; }
      }
    }
  }
  return {min,max,size,degenerate,badEdges,volume:Math.abs(volume),closed:!degenerate&&!badEdges&&!pinched&&Math.abs(volume)>1e-12,shells:shells.length,overlap,overlapChecked,pinched};
}
// `axis`: 'longest' (default) or 0, 1, 2 for width (X), depth (Y), height (Z): the typed size is that side's real
// measurement, for example the height measured on the real object (owner request 10 Dec 2026).
export function scaleMesh(faces, longest, axis = 'longest') {
  if (!Number.isFinite(longest) || longest<5 || longest>250) throw Error('size');
  const info=inspectMesh(faces), side=axis==='longest'?Math.max(...info.size):info.size[axis];
  if (!(side>0)) throw Error('size');
  const scale=longest/side;
  const center=info.min.map((x,i)=>(x+info.max[i])/2);
  return faces.map(tri=>tri.map(v=>v.map((x,i)=>(x-(i===2?info.min[i]:center[i]))*scale)));
}
export function serviceEndpoint(value, mode) {
  let url;
  try { url=new URL(value.trim()); } catch { throw Error('endpoint'); }
  if (url.username || url.password || url.search || url.hash) throw Error('endpoint');
  if (mode==='local') {
    if (url.origin!=='http://127.0.0.1:7861' || url.pathname!=='/') throw Error('endpoint');
  } else if (url.protocol!=='https:' || !/^[a-z0-9]+(?:-[a-z0-9]+)*\.hf\.space$/.test(url.hostname) || url.port || url.pathname!=='/') throw Error('endpoint');
  return url.origin;
}
