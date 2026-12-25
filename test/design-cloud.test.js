import test from 'node:test';
import assert from 'node:assert/strict';
import {designEndpoint,designRequest,designSTL,cloudQuota,DEFAULT_CLOUD_URL,DESIGN_AI_PROTOCOL} from '../src/design-ai-client.js';

test('Cloud defaults to the free Printform Space and still rejects any other address', () => {
  assert.equal(designEndpoint('cloud',''),DEFAULT_CLOUD_URL);
  assert.equal(DEFAULT_CLOUD_URL,'https://khaledsiam-printform-ai-design.hf.space');
  assert.equal(designEndpoint('cloud','https://other-space.hf.space'),'https://other-space.hf.space');
  assert.throws(()=>designEndpoint('cloud','https://evil.com'));
  assert.equal(designEndpoint('local'),'http://127.0.0.1:7862');
});

test('Cloud requests go through the Gradio client (per-visitor quota), local requests stay plain HTTP', async () => {
  const calls=[];let closed=0;
  const connect=async(url,options)=>{calls.push(['connect',url]);return {close(){closed++;},predict:async(name,args)=>{calls.push([name,args]);return {data:[{protocol:DESIGN_AI_PROTOCOL,ready:true,engine:'Manifold',units:'mm'}]};}};};
  const never=async()=>{throw Error('fetch must not be used for the Cloud');};
  const status=await designRequest(DEFAULT_CLOUD_URL,'/status',null,never,connect);
  assert.equal(status.ready,true);
  await designRequest(DEFAULT_CLOUD_URL,'/generate',{prompt:'synthetic ball',mode:'engineering'},never,connect);
  assert.deepEqual(calls.map(c=>c[0]),['connect','/status','connect','/generate']);
  assert.deepEqual(calls[3][1],['synthetic ball','engineering']);
  assert.equal(closed,2);
  const local=await designRequest('http://127.0.0.1:7862','/status',null,async()=>new Response(JSON.stringify({protocol:DESIGN_AI_PROTOCOL,ready:true})),connect);
  assert.equal(local.ready,true);
  assert.equal(calls.length,4);  // the local call never touched the Gradio client
});

test('A Cloud answer with the wrong protocol or no data is refused', async () => {
  const bad=async()=>({close(){},predict:async()=>({data:[{protocol:'other'}]})});
  await assert.rejects(designRequest(DEFAULT_CLOUD_URL,'/status',null,fetch,bad));
  const empty=async()=>({close(){},predict:async()=>({data:[]})});
  await assert.rejects(designRequest(DEFAULT_CLOUD_URL,'/status',null,fetch,empty));
});

test('Quota errors are recognised with the wait time; other errors are not quota', () => {
  assert.deepEqual(cloudQuota(new Error('You have exceeded your GPU quota. Try again in 0:07:01')),{wait:'0:07:01'});
  assert.ok(cloudQuota(new Error('HTTP 429 too many requests')));
  assert.equal(cloudQuota(new Error('generation:geometry:DesignError')),null);
});

test('Both engines are accepted by the result check, nothing else', () => {
  const stl=btoa(String.fromCharCode(...new Uint8Array(84)));
  for(const engine of ['Blender','Manifold'])assert.doesNotThrow(()=>designSTL({units:'mm',engine,color:'#ffffff',stl_base64:stl}));
  assert.throws(()=>designSTL({units:'mm',engine:'Other',color:'#ffffff',stl_base64:stl}));
});

test('A result whose size does not match its triangle count is refused', () => {
  const bytes = new Uint8Array(84 + 10);
  bytes[80] = 1;   // says one triangle (needs 134 bytes) but has 94
  assert.throws(() => designSTL({units:'mm',engine:'Manifold',color:'#ffffff',stl_base64:btoa(String.fromCharCode(...bytes))}));
  const one = new Uint8Array(84 + 50);
  one[80] = 1;
  assert.doesNotThrow(() => designSTL({units:'mm',engine:'Manifold',color:'#ffffff',stl_base64:btoa(String.fromCharCode(...one))}));
});
