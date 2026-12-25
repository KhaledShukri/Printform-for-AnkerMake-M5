import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectMesh,scaleMesh,serviceEndpoint} from '../src/photo-mesh.js';
const a=[0,0,0],b=[1,0,0],c=[0,1,0],d=[0,0,1];
const solid=[[a,c,b],[a,b,d],[a,d,c],[b,c,d]];
test('closed tetrahedron accepted; open/reversed/degenerate faces rejected',()=>{
 assert.equal(inspectMesh(solid).closed,true);
 assert.equal(inspectMesh(solid.slice(1)).closed,false);
 assert.equal(inspectMesh([[...solid[0]].reverse(),...solid.slice(1)]).closed,false);
 assert.equal(inspectMesh([...solid,[a,a,b]]).closed,false);
 assert.throws(()=>inspectMesh([]));
 assert.throws(()=>inspectMesh([[[NaN,0,0],b,c]]));
});
test('scaling preserves fractional size, grounds Z and centers XY',()=>{
 const mesh=scaleMesh(solid,179.5),info=inspectMesh(mesh);
 assert.equal(Math.max(...info.size),179.5);
 assert.equal(info.min[2],0);assert.equal(info.min[0]+info.max[0],0);
 assert.equal(info.closed,true);
 for(const size of [0,-1,251,NaN,Infinity])assert.throws(()=>scaleMesh(solid,size));
});
test('endpoint allowlists prevent secrets, arbitrary uploads and remote local helper',()=>{
 assert.equal(serviceEndpoint('https://owner-photo.hf.space','cloud'),'https://owner-photo.hf.space');
 assert.equal(serviceEndpoint('http://127.0.0.1:7861','local'),'http://127.0.0.1:7861');
 for(const url of ['http://owner-photo.hf.space','https://evil.test','https://user:pass@owner.hf.space','https://owner.hf.space/?token=secret','https://owner.hf.space/#x','https://owner.hf.space:444/','https://owner.hf.space/path'])assert.throws(()=>serviceEndpoint(url,'cloud'));
 for(const url of ['http://192.168.1.2:7861','https://127.0.0.1:7861','http://127.0.0.1:7861/path','http://localhost:7861'])assert.throws(()=>serviceEndpoint(url,'local'));
});

test('separate closed shells that overlap are reported as a warning, never as an open mesh', () => {
  const tet = (offset) => {
    const v = [[0, 0, 0], [10, 0, 0], [0, 10, 0], [0, 0, 10]].map(p => p.map((x, i) => x + offset[i]));
    return [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]].map(f => f.map(i => v[i]));
  };
  const overlapping = inspectMesh([...tet([0, 0, 0]), ...tet([2, 2, 2])]);
  assert.equal(overlapping.closed, true);   // edges alone cannot see the overlap
  assert.equal(overlapping.shells, 2);
  assert.equal(overlapping.overlap, true);
  const apart = inspectMesh([...tet([0, 0, 0]), ...tet([50, 0, 0])]);
  assert.equal(apart.shells, 2);
  assert.equal(apart.overlap, false);
  assert.equal(inspectMesh(tet([0, 0, 0])).overlap, false);
});

test('two closed bodies touching at one single point are not a valid solid', () => {
  const tet = (sign) => {
    const v = [[0, 0, 0], [sign, 0, 0], [0, sign, 0], [0, 0, sign]];
    const f = sign > 0 ? [[0, 2, 1], [0, 1, 3], [1, 2, 3], [0, 3, 2]] : [[0, 1, 2], [0, 3, 1], [1, 3, 2], [0, 2, 3]];
    return f.map(t => t.map(i => v[i]));
  };
  const pinched = inspectMesh([...tet(1), ...tet(-1)]);
  assert.equal(pinched.badEdges, 0);
  assert.equal(pinched.pinched, 1);
  assert.equal(pinched.closed, false);
  assert.equal(inspectMesh(tet(1)).pinched, 0);
  assert.equal(inspectMesh(tet(1)).closed, true);
});

test('overlap is still found with more than 50 separate parts, and a huge count is reported as unchecked', () => {
  const tet = (offset) => {
    const v = [[0, 0, 0], [10, 0, 0], [0, 10, 0], [0, 0, 10]].map(p => p.map((x, i) => x + offset[i]));
    return [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]].map(f => f.map(i => v[i]));
  };
  const far = Array.from({ length: 60 }, (_, i) => tet([100 + i * 20, 0, 0])).flat();
  const withOverlap = inspectMesh([...tet([0, 0, 0]), ...tet([2, 2, 2]), ...far]);
  assert.equal(withOverlap.shells, 62);
  assert.equal(withOverlap.overlap, true);
  const apartOnly = inspectMesh([...tet([0, 0, 0]), ...far]);
  assert.equal(apartOnly.overlap, false);
  assert.equal(apartOnly.overlapChecked, true);
  const many = inspectMesh(Array.from({ length: 5001 }, (_, i) => tet([i * 20, 0, 0])).flat());
  assert.equal(many.overlapChecked, false);
});

test('the typed size can be the height or the width instead of the longest side', () => {
  const p = (x, y, z) => [x * 10, y * 20, z * 40];
  const quads = [[p(0,0,0),p(0,1,0),p(1,1,0),p(1,0,0)],[p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1)],[p(0,0,0),p(1,0,0),p(1,0,1),p(0,0,1)],
    [p(0,1,0),p(0,1,1),p(1,1,1),p(1,1,0)],[p(0,0,0),p(0,0,1),p(0,1,1),p(0,1,0)],[p(1,0,0),p(1,1,0),p(1,1,1),p(1,0,1)]];
  const faces = quads.flatMap(([a,b,c,d]) => [[a,b,c],[a,c,d]]);
  const size = mesh => inspectMesh(mesh).size.map(n => Math.round(n * 1000) / 1000);
  assert.deepEqual(size(scaleMesh(faces, 80)), [20, 40, 80]);
  assert.deepEqual(size(scaleMesh(faces, 80, 2)), [20, 40, 80]);
  assert.deepEqual(size(scaleMesh(faces, 30, 0)), [30, 60, 120]);
  assert.deepEqual(size(scaleMesh(faces, 30, 1)), [15, 30, 60]);
});
