import test from 'node:test';
import assert from 'node:assert/strict';
import {extrudeSketch,validateSketch,sketchPreset} from '../src/sketch-model.js';
import {inspectMesh} from '../src/photo-mesh.js';
import {designEndpoint,designRequest,designSTL} from '../src/design-ai-client.js';
const sketch=()=>({version:1,points:sketchPreset('rectangle',80.25,50.5),height:5.25,holes:[],color:'#ffffff'});
test('measured sketch extrudes exact fractional dimensions and real through-holes',()=>{
 const spec=sketch(),plain=extrudeSketch(spec);assert.deepEqual(plain.size,[80.25,50.5,5.25]);assert(inspectMesh(plain.faces).closed);
 const cut=extrudeSketch({...spec,holes:[[40,25,6]]});assert(inspectMesh(cut.faces).closed);assert(Math.abs(plain.volume-cut.volume-Math.PI*3**2*5.25)<.4);
 const inverted=extrudeSketch({...spec,points:spec.points.slice().reverse()});assert.deepEqual(inverted.size,plain.size);assert(inspectMesh(inverted.faces).closed);
});
test('concave custom outlines and round presets produce closed geometry, not a bounding box',()=>{
 const spec={...sketch(),points:sketchPreset('angle',80,50),height:6};const model=extrudeSketch(spec);assert(inspectMesh(model.faces).closed);assert(model.volume<80*50*6*.6);
 const circle=extrudeSketch({...sketch(),points:sketchPreset('circle',60,60)});assert.deepEqual(circle.size,[60,60,5.25]);assert(inspectMesh(circle.faces).closed);
});
test('crossing outlines, invalid holes, gaps, non-finite values and oversized geometry are rejected',()=>{
 const bad=[{...sketch(),points:[[0,0],[50,50],[0,50],[50,0]]},{...sketch(),holes:[[0,0,5]]},{...sketch(),holes:[[40,25,6],[40,25,7]]},{...sketch(),height:0},{...sketch(),height:251},{...sketch(),points:[[0,0],[Infinity,0],[0,40]]},{...sketch(),points:[[0,0],[.001,0],[50,20],[0,40]]},{...sketch(),command:'run python'}];
 for(const item of bad)assert.throws(()=>validateSketch(item));
 const saved=JSON.parse(JSON.stringify(sketch()));assert.deepEqual(validateSketch(saved),saved);
});
test('AI endpoint restrictions and protocol validation block arbitrary sites, credentials and oversized responses',async()=>{
 assert.equal(designEndpoint('local'),'http://127.0.0.1:7862');assert.equal(designEndpoint('cloud','https://design-test.hf.space'),'https://design-test.hf.space');
 for(const url of ['http://example.hf.space','https://evil.com','https://a.hf.space/secret','https://user:pass@a.hf.space','https://a.hf.space/?key=x','https://a.hf.space:444'])assert.throws(()=>designEndpoint('cloud',url));
 await assert.rejects(designRequest('http://127.0.0.1:7862','/status',null,async()=>new Response(JSON.stringify({ready:true}))));
 assert.throws(()=>designSTL({units:'inch',engine:'Blender',color:'#ffffff',stl_base64:'abcd'}));
 let call;
 const data=await designRequest('http://127.0.0.1:7862','/generate',{prompt:'synthetic ball',mode:'artistic'},async(url,init)=>{call={url,init};return new Response(JSON.stringify({protocol:'printform-design-ai-v1',units:'mm'}));});
 assert.equal(data.units,'mm');assert.equal(call.init.method,'POST');assert.equal(call.init.credentials,'omit');assert.equal(call.init.redirect,'error');assert.equal(JSON.parse(call.init.body).prompt,'synthetic ball');
});
