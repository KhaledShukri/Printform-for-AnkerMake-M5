import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inspectMesh, scaleMesh, MAX_FACES } from './photo-mesh.js';
export const fitsM5 = size => size.every((n,i)=>Number.isFinite(n)&&n>0&&n<=[235,235,250][i]+.001);

export async function readModel(buffer, filename) {
  if (!buffer.byteLength || buffer.byteLength > 10 * 1024 * 1024) throw Error('file');
  const ext=filename.split('.').pop().toLowerCase();
  let object;
  try {
    if(ext==='stl') object=new THREE.Mesh(new STLLoader().parse(buffer));
    else if(ext==='obj') object=new OBJLoader().parse(new TextDecoder().decode(buffer));
    else if(ext==='glb') {
      const header=new DataView(buffer);
      if(buffer.byteLength<20 || header.getUint32(0,true)!==0x46546c67 || header.getUint32(4,true)!==2 || header.getUint32(8,true)!==buffer.byteLength) throw Error('file');
      // No remote buffers, textures, decoders or secondary files may be fetched.
      const jsonLength=header.getUint32(12,true);
      if(header.getUint32(16,true)!==0x4e4f534a || jsonLength>buffer.byteLength-20) throw Error('file');
      const doc=JSON.parse(new TextDecoder().decode(buffer.slice(20,20+jsonLength)));
      if([...(doc.buffers||[]),...(doc.images||[])].some(item=>item.uri && !item.uri.startsWith('data:'))) throw Error('external');
      const manager=new THREE.LoadingManager();
      manager.setURLModifier(url=>{if(!url.startsWith('data:')&&!url.startsWith('blob:'))throw Error('external');return url;});
      if(doc.animations?.length)throw Error('animated');
      const loader=new GLTFLoader(manager);
      loader.register(()=>({name:'PRINTFORM_GEOMETRY_ONLY',loadMaterial:()=>Promise.resolve(new THREE.MeshStandardMaterial())}));
      object=(await loader.parseAsync(buffer,'')).scene;
      object.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI/2)); // glTF Y-up → print-bed Z-up
    } else throw Error('file');
    object.updateMatrixWorld(true);
    const faces=[],v=new THREE.Vector3();
    object.traverse(mesh=>{
      if(!mesh.isMesh)return;
      if(mesh.isSkinnedMesh || mesh.isInstancedMesh || mesh.morphTargetInfluences?.some(x=>x!==0))throw Error('animated');
      const geometry=mesh.geometry,p=geometry.attributes.position,index=geometry.index;
      if(!p || (index?.count??p.count)%3)throw Error('file');
      const count=(index?.count??p.count)/3;
      if(faces.length+count>MAX_FACES)throw Error('complex');
      const order=mesh.matrixWorld.determinant()<0?[0,2,1]:[0,1,2];
      for(let i=0;i<count;i++)faces.push(order.map(j=>{v.fromBufferAttribute(p,index?index.getX(i*3+j):i*3+j).applyMatrix4(mesh.matrixWorld);return v.toArray();}));
    });
    inspectMesh(faces);return faces;
  } finally {
    object?.traverse(mesh=>{mesh.geometry?.dispose();for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){if(!m)continue;for(const value of Object.values(m))if(value?.isTexture)value.dispose();m.dispose();}});
  }
}
export function orientModel(faces, turns, longest, axis = 'longest') {
  const rotation=new THREE.Euler(...turns.map(n=>n*Math.PI/2),'XYZ');
  const matrix=new THREE.Matrix4().makeRotationFromEuler(rotation),v=new THREE.Vector3();
  return scaleMesh(faces.map(t=>t.map(p=>v.fromArray(p).applyMatrix4(matrix).toArray())),longest,axis);
}

// Lay flat (owner request 10 Dec 2026): turn the model so its largest flat outer face rests on the bed. Faces are
// grouped by direction (about 3 degrees); for each of the largest groups only the faces lying on the outermost plane in
// that direction count, because those are the ones that would touch the bed. Returns null when it already lies flat.
export function layFlat(faces) {
  const groups = new Map();
  const vertices = [];
  for (const tri of faces) {
    const [a, b, c] = tri;
    const n = new THREE.Vector3().crossVectors(new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));
    const area = n.length() / 2;
    if (!(area > 1e-9)) continue;
    n.normalize();
    const key = [n.x, n.y, n.z].map(x => Math.round(x * 20)).join(',');
    const group = groups.get(key) || { area: 0, normal: new THREE.Vector3(), tris: [] };
    group.area += area; group.normal.addScaledVector(n, area); group.tris.push([tri, area]);
    groups.set(key, group);
    vertices.push(a, b, c);
  }
  let best = null;
  for (const group of [...groups.values()].sort((p, q) => q.area - p.area).slice(0, 24)) {
    const n = group.normal.clone().normalize();
    let far = -Infinity;
    for (const v of vertices) far = Math.max(far, n.x * v[0] + n.y * v[1] + n.z * v[2]);
    let touching = 0;
    for (const [tri, area] of group.tris) {
      if (tri.every(v => n.x * v[0] + n.y * v[1] + n.z * v[2] >= far - .2)) touching += area;
    }
    if (!best || touching > best.touching) best = { n, touching };
  }
  if (!best || best.touching <= 0) return null;
  const down = new THREE.Vector3(0, 0, -1);
  if (best.n.dot(down) > .9995) return null;   // already resting on that face
  const turn = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(best.n, down));
  const v = new THREE.Vector3();
  const flat = faces.map(tri => tri.map(p => v.fromArray(p).applyMatrix4(turn).toArray()));
  // Then square it with the bed: the turn about Z (whole degrees) with the smallest footprint.
  const sample = [], every = Math.max(1, Math.floor(flat.length / 20000));
  for (let i = 0; i < flat.length; i += every) sample.push(...flat[i]);
  const footprint = deg => {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of sample) { const X = x * c - y * s, Y = x * s + y * c; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    return (x1 - x0) * (y1 - y0);
  };
  let angle = 0, smallest = Infinity;
  for (let deg = 0; deg < 90; deg++) { const a = footprint(deg); if (a < smallest - 1e-9) { smallest = a; angle = deg; } }
  const coarse = angle;   // then 0.02 degree steps around the best whole degree
  for (let deg = coarse - 1; deg <= coarse + 1; deg += .02) { const a = footprint(deg); if (a < smallest - 1e-9) { smallest = a; angle = deg; } }
  const c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180);
  return flat.map(tri => tri.map(([x, y, z]) => [x * c - y * s, x * s + y * c, z]));
}

// This viewer deliberately accepts only standard linear, millimeter G-code.
const SAFE_G=['G0','G1','G4','G10','G11','G21','G29','G90','G91','G92'];
const UNVERIFIED_MOTION=['M92','M206','M218','M290','M428','M600','M605'];
export function parseToolpaths(text) {
  if(!text || text.length>8*1024*1024)throw Error('gcode');
  let absolute=true,absoluteE=true,position=[0,0,0],e=0,known=[false,false,false];
  const layers=[],meta={};let current=null,total=0,travel=false;
  for(const line of text.split(/\r?\n/)){
    const estimate=line.match(/^;\s*estimated printing time \(normal mode\)\s*=\s*(.+)$/i);
    if(estimate)meta.time=estimate[1].slice(0,100);
    const grams=line.match(/^;\s*filament used \[g\]\s*=\s*([\d.]+)\s*$/i);
    if(grams)meta.grams=grams[1];
    const command=line.split(';')[0].trim().toUpperCase();if(!command)continue;
    const code=command.match(/^([GMT]\d+)/)?.[1];
    if(code==='G28'){known=[false,false,false];continue;}
    // Same rules as print_footprint.py, so the preview never shows a file the area check refuses.
    if((code?.[0]==='G'&&!SAFE_G.includes(code))||((code==='G10'||code==='G11')&&command!==code)||(code?.[0]==='T'&&code!=='T0')||UNVERIFIED_MOTION.includes(code))throw Error('unsupportedGcode');
    if(code==='G90'){absolute=true;absoluteE=true;continue;}if(code==='G91'){absolute=false;absoluteE=false;continue;}  // same rule as print_footprint.py: G90/G91 also switch the extruder, M82/M83 override it
    if(code==='M82'){absoluteE=true;continue;}if(code==='M83'){absoluteE=false;continue;}
    const args={};for(const match of command.matchAll(/([XYZE])\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))/g))args[match[1]]=Number(match[2]);
    if(code==='G92'){if('X'in args||'Y'in args||'Z'in args||!('E'in args))throw Error('unsupportedGcode');e=args.E;continue;}
    if(code!=='G0'&&code!=='G1')continue;
    const next=position.map((x,i)=>'XYZ'[i] in args?(absolute?args['XYZ'[i]]:x+args['XYZ'[i]]):x);
    const delta='E'in args?(absoluteE?args.E-e:args.E):0;
    // A relative move cannot make an unknown position known (same rule as print_footprint.py).
    const nextKnown=known.map((value,i)=>value||('XYZ'[i]in args&&absolute));
    if(delta>0&&('X'in args||'Y'in args||'Z'in args)&&!(known.every(Boolean)&&nextKnown.every(Boolean)))throw Error('unsupportedGcode');
    // A move outside the M5 volume without extrusion is shown as a warning; it does not stop anything.
    if(next.some((n,i)=>'XYZ'[i]in args&&nextKnown[i]&&(n<-0.001||n>[235,235,250][i]+0.001)))travel=true;
    if(delta>0 && known.every(Boolean) && Math.hypot(...next.map((n,i)=>n-position[i]))>1e-7){
      if(!current||Math.abs(current.z-next[2])>0.0001){current={z:next[2],segments:[]};layers.push(current);}
      if(++total>100000)throw Error('complexGcode');
      current.segments.push([...position,...next]);
    }
    position=next;known=nextKnown;if('E'in args)e=absoluteE?args.E:e+args.E;
  }
  if(!total)throw Error('gcode');
  return {layers,meta,total,travel};
}
