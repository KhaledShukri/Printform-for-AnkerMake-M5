import {Client} from '@gradio/client';
export const DESIGN_AI_PROTOCOL='printform-design-ai-v1';
export const DEFAULT_CLOUD_URL='https://khaledsiam-printform-ai-design.hf.space';
export function designEndpoint(mode,value=''){
 const url=new URL(mode==='local'?'http://127.0.0.1:7862':(value.trim()||DEFAULT_CLOUD_URL));
 if(url.username||url.password||url.search||url.hash||!['','/'].includes(url.pathname))throw Error('endpoint');
 if(mode==='local'&&url.origin!=='http://127.0.0.1:7862')throw Error('endpoint');
 if(mode==='cloud'&&(url.protocol!=='https:'||url.port||!/^[-a-z0-9]+\.hf\.space$/i.test(url.hostname)))throw Error('endpoint');
 if(!['local','cloud'].includes(mode))throw Error('endpoint');
 return url.origin;
}
// The free Cloud service is a Hugging Face Gradio Space: it is called with the Gradio client (like Photo to 3D) so the
// ZeroGPU quota of each visitor is counted, not the owner's. The local helper keeps its plain loopback HTTP routes.
export function cloudQuota(error){
 const text=String(error?.message??error??'');
 if(!/quota|exceeded|zerogpu|too many requests|rate.?limit|\b429\b/i.test(text))return null;
 return {wait:(text.match(/(?:again in|after)\s+(\d{1,2}:\d{2}(?::\d{2})?)/i)||[])[1]||''};
}
async function gradioRequest(base,path,body,connect){
 let client,cancelled=false,clock;
 const limit=new Promise((_,reject)=>{clock=setTimeout(()=>{cancelled=true;reject(Error('timeout'));},body?360000:30000);});
 try{
  const work=(async()=>{
   const opened=await connect(base,{events:['status','data'],record_history:false});
   client=opened;
   // The time ran out while connecting: close the late connection and never send the prompt.
   if(cancelled){opened?.close?.();throw Error('timeout');}
   const result=await opened.predict(path,body?[body.prompt,body.mode]:[]);
   return result.data?.[0];
  })();
  work.catch(()=>{});  // a late failure after the timeout must not become an unhandled rejection
  const data=await Promise.race([work,limit]);
  if(!data||data.protocol!==DESIGN_AI_PROTOCOL)throw Error('protocol');return data;
 }finally{clearTimeout(clock);cancelled=true;client?.close?.();}
}
export async function designRequest(base,path,body,request=fetch,connect=(url,options)=>Client.connect(url,options)){
 if(new URL(base).hostname.endsWith('.hf.space'))return gradioRequest(base,path,body,connect);
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),body?360000:10000);
 try{
  const response=await request(base+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:abort.signal});
  const reader=response.body.getReader(),parts=[];let bytes=0;
  while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>15*1024*1024){await reader.cancel();throw Error('size');}parts.push(value);}
  const full=new Uint8Array(bytes);let offset=0;for(const part of parts){full.set(part,offset);offset+=part.length;}
  if(!response.ok)throw Error('service');let data;try{data=JSON.parse(new TextDecoder().decode(full));}catch{throw Error('service');}
  if(data.protocol!==DESIGN_AI_PROTOCOL)throw Error('protocol');return data;
 }finally{clearTimeout(timer);}
}
export function designSTL(data){
 if(data.units!=='mm'||!['Blender','Manifold'].includes(data.engine)||typeof data.stl_base64!=='string'||data.stl_base64.length>14*1024*1024||!/^#[\da-f]{6}$/i.test(data.color))throw Error('result');
 const raw=atob(data.stl_base64);if(raw.length<84||raw.length>10*1024*1024)throw Error('result');
 const count=raw.charCodeAt(80)+raw.charCodeAt(81)*256+raw.charCodeAt(82)*65536+raw.charCodeAt(83)*16777216;
 if(raw.length!==84+50*count)throw Error('result');   // a binary STL is exactly an 84-byte header plus 50 bytes per triangle
 return Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer;
}
