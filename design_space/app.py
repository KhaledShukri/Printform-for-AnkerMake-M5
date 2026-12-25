"""Printform AI Design - free Hugging Face ZeroGPU Space. Same scene rules as the local helper (core.py), Manifold instead of Blender."""
import base64,json,os,re
import gradio as gr
import spaces
import torch
from transformers import AutoModelForCausalLM,AutoTokenizer
from core import PROTOCOL,DesignError,prepare_request,finish_scene
import manifold_engine
MODEL_ID='Qwen/Qwen2.5-7B-Instruct'
tokenizer=AutoTokenizer.from_pretrained(MODEL_ID)
model=AutoModelForCausalLM.from_pretrained(MODEL_ID,torch_dtype=torch.bfloat16).to('cuda')
def parse(text):
 text=text.strip();text=re.sub(r'^```(?:json)?|```$','',text,flags=re.I).strip()
 try:return json.loads(text)
 except ValueError:
  a,b=text.find('{'),text.rfind('}')
  if a<0 or b<=a:raise
  return json.loads(text[a:b+1])
def ask(messages):
 ids=tokenizer.apply_chat_template(messages,add_generation_prompt=True,return_tensors='pt').to('cuda')
 with torch.inference_mode():out=model.generate(ids,max_new_tokens=1400,do_sample=False,pad_token_id=tokenizer.eos_token_id)
 return tokenizer.decode(out[0][ids.shape[1]:],skip_special_tokens=True)
@spaces.GPU(duration=90)
def plan_scene(prompt,plan):
 """One GPU claim: ask the model, and if its JSON breaks the rules ask once more with the exact problem."""
 messages=[{'role':'system','content':plan['system']},{'role':'user','content':plan['text']}]
 last=None
 for attempt in range(2):
  answer=ask(messages)
  try:return finish_scene(parse(answer),plan)
  except (ValueError,DesignError) as error:
   last=error;messages+=[{'role':'assistant','content':answer},{'role':'user','content':'That reply broke the rules ('+type(error).__name__+'). Reply ONLY with corrected JSON that matches the schema.'}]
 raise last
def status():
 return {'protocol':PROTOCOL,'ready':True,'reason':'ready','missing':[],'engine':'Manifold','model':MODEL_ID,'units':'mm','mode':'cloud'}
def generate(prompt,mode):
 stage='request'
 try:
  plan=prepare_request(prompt,mode);stage='inference'
  if plan['match']:
   # An explicit "ball/sphere, diameter N" is exact: build it without spending GPU time on a model.
   d=plan['diameter'];scene=finish_scene({'title':'Sphere','summary':f'{d:g} mm sphere','color':plan['color'] or '#d9d9d9','parts':[{'shape':'sphere','size':[d,d,d],'position':[0,0,d/2],'rotation':[0,0,0],'operation':'add'}]},plan)
  else:scene=plan_scene(prompt,plan)
  stage='geometry';data=manifold_engine.render_scene(scene)
  return {'protocol':PROTOCOL,'stl_base64':base64.b64encode(data).decode(),'color':scene['color'],'summary':scene['summary'],'title':scene['title'],'engine':'Manifold','units':'mm','parts':len(scene['parts'])}
 except gr.Error:raise
 except Exception as error:
  raise gr.Error(f'generation:{stage}:{type(error).__name__}') from None
with gr.Blocks(delete_cache=(600,3600)) as demo:
 gr.Markdown('# Printform AI Design\nDescribe one object; the result is an AI estimate. Review size, walls and supports before slicing. Free quotas apply.')
 gr.Button('Status').click(status,outputs=gr.JSON(),api_name='status')
 prompt=gr.Textbox(label='Description',max_lines=6);mode=gr.Dropdown(['engineering','artistic'],value='engineering',label='Mode');result=gr.JSON()
 gr.Button('Generate').click(generate,inputs=[prompt,mode],outputs=result,api_name='generate',concurrency_limit=2)
demo.queue(max_size=8).launch()
