import test from 'node:test';
import assert from 'node:assert/strict';
import {readModel,orientModel,parseToolpaths,fitsM5} from '../src/import-model.js';
import {inspectMesh} from '../src/photo-mesh.js';
const obj='v 0 0 0\nv 1 0 0\nv 0 2 0\nv 0 0 3\nf 1 3 2\nf 1 2 4\nf 1 4 3\nf 2 3 4\n';
test('OBJ geometry imports, scales precisely and rotates without cumulative drift',async()=>{
 const faces=await readModel(new TextEncoder().encode(obj).buffer,'model.obj');
 assert.equal(inspectMesh(faces).closed,true);
 const initial=inspectMesh(orientModel(faces,[0,0,0],179.5));
 assert.equal(initial.size[2],179.5);
 const rotated=inspectMesh(orientModel(faces,[1,0,0],179.5));
 assert.ok(Math.abs(rotated.size[1]-179.5)<1e-8);
 assert.equal(rotated.min[2],0);assert.equal(rotated.closed,true);
 assert.equal(fitsM5([235,235,250]),true);assert.equal(fitsM5([236,100,100]),false);
});
test('empty, unsupported and remote-resource GLB inputs are rejected before network access',async()=>{
 await assert.rejects(()=>readModel(new ArrayBuffer(0),'x.stl'));
 await assert.rejects(()=>readModel(new TextEncoder().encode(obj).buffer,'x.3mf'));
 const json=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0'},buffers:[{uri:'https://example.invalid/private.bin',byteLength:12}]}));
 const padded=Math.ceil(json.length/4)*4,buffer=new ArrayBuffer(20+padded),view=new DataView(buffer);
 view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,buffer.byteLength,true);view.setUint32(12,padded,true);view.setUint32(16,0x4e4f534a,true);
 new Uint8Array(buffer,20).fill(32);new Uint8Array(buffer,20,json.length).set(json);
 await assert.rejects(()=>readModel(buffer,'x.glb'),/external/);
});
test('ASCII STL imports the closed surface with source dimensions',async()=>{
 const vertices=[[0,0,0],[1,0,0],[0,2,0],[0,0,3]],indices=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]];
 const text='solid example\n'+indices.map(t=>'facet normal 0 0 0\nouter loop\n'+t.map(i=>'vertex '+vertices[i].join(' ')).join('\n')+'\nendloop\nendfacet').join('\n')+'\nendsolid example';
 const info=inspectMesh(await readModel(new TextEncoder().encode(text).buffer,'example.stl'));
 assert.equal(info.closed,true);assert.deepEqual(info.size,[1,2,3]);
});
test('linear G-code parses actual extrusion layers, retraction and slicer metadata',()=>{
 const code='; estimated printing time (normal mode) = 1m 23s\n; filament used [g] = 2.4\nG21\nG90\nM82\nG1 X10 Y10 Z0.2\nG1 X20 E1\nG1 E0.5\nG1 E1\nG1 Y20 E2\nG1 Z0.4\nG1 X10 E3';
 const result=parseToolpaths(code);assert.equal(result.layers.length,2);assert.equal(result.total,3);assert.equal(result.meta.time,'1m 23s');assert.equal(result.meta.grams,'2.4');
 assert.deepEqual(result.layers[0].segments[0],[10,10,.2,20,10,.2]);
 const relative=parseToolpaths('G90\nM83\nG1 X0 Y0 Z0.2\nG91\nG1 X1 E1\nG1 Y1 E1');
 assert.equal(relative.total,2);assert.deepEqual(relative.layers[0].segments[1],[1,0,.2,1,1,.2]);
 assert.throws(()=>parseToolpaths('G2 X10 Y10 E2'),/unsupported/);
 assert.throws(()=>parseToolpaths('G20'),/unsupported/);
 assert.throws(()=>parseToolpaths('G1 X0 Y0 Z0.2'));
});
test('embedded GLB imports real geometry and converts Y-up to Z-up',async()=>{
 const positions=new Float32Array([0,0,0,0,2,0,1,0,0, 0,0,0,1,0,0,0,0,3, 0,0,0,0,0,3,0,2,0, 1,0,0,0,2,0,0,0,3]);
 const doc={asset:{version:'2.0'},buffers:[{byteLength:positions.byteLength}],bufferViews:[{buffer:0,byteLength:positions.byteLength}],accessors:[{bufferView:0,componentType:5126,count:12,type:'VEC3',min:[0,0,0],max:[1,2,3]}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}],scene:0};
 const json=new TextEncoder().encode(JSON.stringify(doc)),n=Math.ceil(json.length/4)*4,buffer=new ArrayBuffer(28+n+positions.byteLength),v=new DataView(buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,buffer.byteLength,true);v.setUint32(12,n,true);v.setUint32(16,0x4e4f534a,true);new Uint8Array(buffer,20,n).fill(32);new Uint8Array(buffer,20,json.length).set(json);v.setUint32(20+n,positions.byteLength,true);v.setUint32(24+n,0x004e4942,true);new Uint8Array(buffer,28+n).set(new Uint8Array(positions.buffer));
 const info=inspectMesh(await readModel(buffer,'test.glb'));assert.equal(info.closed,true);assert.ok(Math.abs(info.size[2]-2)<1e-6);assert.ok(Math.abs(info.size[1]-3)<1e-6);
});

test('G-code preview: plus signs are numbers, relative moves never make a position known, G29 is ignored like in the Python check', async () => {
  const { parseToolpaths } = await import('../src/import-model.js');
  const ok = parseToolpaths('G90\nG1 X+10.0 Y+10 Z+0.2\nG1 X+20 E+1\n');
  assert.equal(ok.total, 1);
  assert.deepEqual(ok.layers[0].segments[0], [10, 10, 0.2, 20, 10, 0.2]);
  assert.throws(() => parseToolpaths('G91\nG1 X10 Y10 Z1\nG1 X10 E1\n'), /unsupportedGcode/);
  assert.equal(parseToolpaths('G90\nG1 X1 Y1 Z.2\nG29\nG1 X5 E1\n').total, 1);
});

test('the preview refuses what the area check refuses, and flags travel outside the M5 volume', () => {
  const base = 'G90\nM82\nG1 X10 Y10 Z0.2\nG1 X20 E1\n';
  for (const bad of ['G5 X100 Y100 E2', 'G92 X200', 'T4', 'M600']) assert.throws(() => parseToolpaths(base + bad + '\nG1 Y20 E3\n'), /unsupportedGcode/, bad);
  assert.equal(parseToolpaths(base).travel, false);
  assert.equal(parseToolpaths(base + 'G1 X300\n').travel, true);
});

test('lay flat turns a tilted block onto its largest face', async () => {
  const { layFlat } = await import('../src/import-model.js');
  const { inspectMesh } = await import('../src/photo-mesh.js');
  const p = (x, y, z) => [x * 40, y * 30, z * 6];
  const quads = [[p(0,0,0),p(0,1,0),p(1,1,0),p(1,0,0)],[p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1)],[p(0,0,0),p(1,0,0),p(1,0,1),p(0,0,1)],
    [p(0,1,0),p(0,1,1),p(1,1,1),p(1,1,0)],[p(0,0,0),p(0,0,1),p(0,1,1),p(0,1,0)],[p(1,0,0),p(1,1,0),p(1,1,1),p(1,0,1)]];
  const plate = quads.flatMap(([a,b,c,d]) => [[a,b,c],[a,c,d]]);
  assert.equal(layFlat(plate), null);                       // already on its 40 x 30 face
  const t = 0.7, c = Math.cos(t), s = Math.sin(t);         // tilt it about X and Y
  const tilted = plate.map(tri => tri.map(([x, y, z]) => { const y1 = y * c - z * s, z1 = y * s + z * c; return [x * c + z1 * s, y1, -x * s + z1 * c]; }));
  const flat = layFlat(tilted);
  const size = inspectMesh(flat).size.map(n => Math.round(n * 10) / 10).sort((a, b) => a - b);
  assert.deepEqual(size, [6, 30, 40]);
  assert.ok(Math.abs(inspectMesh(flat).size[2] - 6) < 1e-6);
});
