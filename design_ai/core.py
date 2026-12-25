"""Local AI -> bounded scene description -> fixed Blender driver. No generated code executes."""
import json,math,os,re,shutil,subprocess,tempfile,urllib.request
from pathlib import Path
PROTOCOL='printform-design-ai-v1'
SHAPES=['box','sphere','cylinder','cone','torus','wedge','triprism','pyramid','capsule']
VECTOR={'type':'array','items':{'type':'number'},'minItems':3,'maxItems':3}
SCHEMA={'type':'object','additionalProperties':False,'required':['title','summary','color','parts'],'properties':{'title':{'type':'string'},'summary':{'type':'string'},'color':{'type':'string'},'parts':{'type':'array','minItems':1,'maxItems':24,'items':{'type':'object','additionalProperties':False,'required':['shape','size','position','rotation','operation'],'properties':{'shape':{'type':'string','enum':SHAPES},'size':VECTOR,'position':VECTOR,'rotation':VECTOR,'operation':{'type':'string','enum':['add','subtract']}}}}}}
SCHEMA['properties']['color'].update(pattern='^#[0-9a-fA-F]{6}$',minLength=7,maxLength=7)
SCHEMA['properties']['title'].update(minLength=1,maxLength=80)
SCHEMA['properties']['summary'].update(maxLength=400)
class DesignError(ValueError):pass
def finite(n):
 try:return math.isfinite(n)
 except OverflowError:return False   # an integer too large for a float is simply out of range
def validate_scene(scene):
 if not isinstance(scene,dict) or set(scene)!={'title','summary','color','parts'}:raise DesignError('scene')
 if not isinstance(scene['title'],str) or not 1<=len(scene['title'])<=80 or not isinstance(scene['summary'],str) or len(scene['summary'])>400:raise DesignError('scene')
 if not isinstance(scene['color'],str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',scene['color']):raise DesignError('color')
 parts=scene['parts']
 if not isinstance(parts,list) or not 1<=len(parts)<=24:raise DesignError('parts')
 for i,p in enumerate(parts):
  if not isinstance(p,dict) or set(p)!={'shape','size','position','rotation','operation'} or p['shape'] not in SHAPES or p['operation'] not in ['add','subtract'] or (i==0 and p['operation']!='add'):raise DesignError('part')
  for field in ['size','position','rotation']:
   value=p[field]
   if not isinstance(value,list) or len(value)!=3 or any(type(n) not in [int,float] or not finite(n) for n in value):raise DesignError('vector')
  if any(n<.8 or n>250 for n in p['size']) or any(abs(n)>350 for n in p['position']) or any(abs(n)>180 for n in p['rotation']):raise DesignError('bounds')
 return scene
def local_ollama():
 from urllib.parse import urlsplit
 value=os.environ.get('PRINTFORM_OLLAMA_URL','http://127.0.0.1:11434');u=urlsplit(value)
 if u.scheme!='http' or u.hostname!='127.0.0.1' or u.username or u.password or u.query or u.fragment or u.path not in ['','/']:raise DesignError('local_only')
 return value.rstrip('/')
def request_json(url,data=None,timeout=4):
 body=None if data is None else json.dumps(data).encode()
 request=urllib.request.Request(url,data=body,headers={'Content-Type':'application/json'})
 # Never use system proxy settings for loopback model traffic.
 class NoRedirect(urllib.request.HTTPRedirectHandler):
  def redirect_request(self,*args,**kwargs):raise DesignError('redirect')
 opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
 with opener.open(request,timeout=timeout) as response:
  payload=response.read(256000)
  if len(payload)>=256000:raise DesignError('response_limit')
  return json.loads(payload)
def configuration():
 executable=os.environ.get('PRINTFORM_BPY_PYTHON') or os.environ.get('PRINTFORM_BLENDER') or shutil.which('blender') or ''
 model=os.environ.get('PRINTFORM_AI_MODEL','')
 return native_path(executable),model
def native_path(value):
 """Resolve an MSIX-redirected LocalAppData file before native SxS DLL probing."""
 if os.name!='nt' or not value or not Path(value).is_file():return value
 try:
  import ctypes,msvcrt
  from ctypes import wintypes
  get=ctypes.windll.kernel32.GetFinalPathNameByHandleW;get.argtypes=[wintypes.HANDLE,wintypes.LPWSTR,wintypes.DWORD,wintypes.DWORD];get.restype=wintypes.DWORD
  buffer=ctypes.create_unicode_buffer(32768)
  with open(value,'rb') as file:count=get(msvcrt.get_osfhandle(file.fileno()),buffer,len(buffer),0)
  if 0<count<len(buffer):return buffer.value.removeprefix('\\\\?\\')
 except OSError:pass
 return value
_working_engines=set()  # only successes are remembered: a failed check (slow first start, antivirus) is tried again
def engine_available(executable,modified,bpy_mode=False):
 key=(executable,modified,bpy_mode)
 if key in _working_engines:return True
 try:
  args=[executable,'-c','import bpy; print("Blender",bpy.app.version_string)'] if bpy_mode else [executable,'--background','--version']
  result=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=15,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
  if result.returncode!=0 or b'Blender' not in result.stdout:return False
  _working_engines.add(key);return True
 except (OSError,subprocess.SubprocessError):return False
def status():
 executable,model=configuration();missing=[]
 if not executable or not Path(executable).is_file() or not engine_available(executable,Path(executable).stat().st_mtime,bool(os.environ.get('PRINTFORM_BPY_PYTHON'))):missing.append('blender_missing')
 if not model or not re.fullmatch(r'[\w./:-]{1,100}',model) or 'cloud' in model.lower():missing.append('model_missing')
 else:
  try:
   models=request_json(local_ollama()+'/api/tags').get('models',[])
   present=[m for m in models if m.get('name')==model or m.get('model')==model]
   if not present or any(m.get('remote_host') or m.get('remote_model') for m in present):missing.append('model_missing')
  except Exception:missing.append('ollama_missing')
 reason=missing[0] if missing else 'ready'
 return {'protocol':PROTOCOL,'ready':reason=='ready','reason':reason,'missing':missing,'engine':'Blender','model':model if reason=='ready' else '', 'units':'mm'}
def millimetres(text):
 """Rewrites every common spelling of cm and mm to millimetres, so "4 سنتي" is 40 mm for the checks and for the model."""
 text=text.translate(str.maketrans('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫','01234567890123456789.'))
 end=r'(?![A-Za-z\u0621-\u064a])'
 text=re.sub(r'(\d+(?:\.\d+)?)\s*(?:centimet(?:er|re)s?|cms?|سنتيمتر(?:ات)?|سنتي(?:متر)?(?: متر)?|سنتى(?: متر)?|سم)'+end,lambda m:f'{round(float(m[1])*10,3):g} mm',text,flags=re.I)
 return re.sub(r'(\d+(?:\.\d+)?)\s*(?:millimet(?:er|re)s?|mm|ملليمتر|مليمتر|ملي(?:متر)?|ملى|ملم|مم)'+end,r'\1 mm',text,flags=re.I)
def prepare_request(prompt,mode):
 if not isinstance(prompt,str) or not 1<=len(prompt.strip())<=1500 or mode not in ['engineering','artistic']:raise DesignError('request')
 schema=json.loads(json.dumps(SCHEMA))
 # Pin explicit basic constraints in the generation schema rather than trusting a small model's guess.
 named=[('#ffffff',r'\bwhite\b|أبيض|ابيض|بيضاء|بيضا'),('#000000',r'\bblack\b|أسود|اسود|سوداء'),('#ff0000',r'\bred\b|أحمر|احمر|حمراء'),('#3268f2',r'\bblue\b|أزرق|ازرق|زرقاء'),('#00a651',r'\bgreen\b|أخضر|اخضر|خضراء')]
 requested={color for color,pattern in named if re.search(pattern,prompt,re.I)}
 requested.update('#'+''.join(c*2 for c in h[1:]) if len(h)==4 else h.lower() for h in re.findall(r'#[0-9a-fA-F]{6}(?![0-9a-fA-F])|#[0-9a-fA-F]{3}(?![0-9a-fA-F])',prompt))
 if len(requested)>1:raise DesignError('single_color_only')
 color=next(iter(requested),None);diameter=None
 if color:schema['properties']['color']={'type':'string','const':color}
 translated=millimetres(prompt.strip())
 dimension=r'(?P<diameter>\d+(?:\.\d+)?)\s*(?P<unit>mm|cm|مم|ملم|سم|سنتيمتر)'
 arabic=r'(?:كر[هة]|كور[هة])(?:\s+(?:بيضاء|بيضا|سوداء|حمراء|زرقاء|خضراء))?\s+قطر(?:ها|ه)?\s*[:=]?\s*'+dimension+r'\s*[.!؟]?(?:\s*جسم واحد فقط بدون أي إضافات[.!؟]?)?'
 english=r'(?:a\s+)?(?:(?:white|black|red|blue|green)\s+)?(?:ball|sphere)\s+(?:diameter\s*[:=]?\s*)'+dimension+r'\s*[.!]?'
 polite=r'(?:\s*(?:please|plz|thanks|thank you|من فضلك|لو سمحت|شكرا|شكراً))?\s*[.!؟]?'
 match=re.fullmatch(arabic+polite,translated) or re.fullmatch(english+polite,translated,re.I)
 if match:
  diameter=float(match['diameter'])*(10 if match['unit'].lower() in ['cm','سم','سنتيمتر'] else 1)
  if not .8<=diameter<=235:raise DesignError('bounds')
  schema['properties']['parts']['maxItems']=1
  item=schema['properties']['parts']['items']['properties'];item['shape']={'type':'string','const':'sphere'};item['operation']={'type':'string','const':'add'}
  item['size']={**VECTOR,'const':[diameter]*3}
 system='You design ONE connected 3D-printable object using bounded CSG primitives. Reply ONLY JSON matching this schema: '+json.dumps(schema)+'. Coordinates/size are in MILLIMETERS; position is each part CENTER. size=[width,depth,height]. rotation is XYZ degrees. First part must add. Subsequent add parts must overlap/touch the main object; subtract parts remove material. Use at least 1.2 mm walls. M5 final size <=235x235x250mm. Preserve explicit requested measurements and color. Arabic كرة means sphere, قطر means full diameter, بيضاء means white. No text, meshes, files, code, links, imaginary details or executable commands. Only these shapes: box, sphere/ellipsoid, cylinder, cone, torus, capsule (cylinder with round ends, long axis = height), pyramid (square base, apex up), wedge (right-triangle prism: the triangle is in the width-height plane, tall side at the left, extruded along depth) and triprism (isosceles-triangle prism: base on the floor, ridge on top, extruded along depth); use summary to disclose details you cannot implement. Do not claim unsupported details were implemented. Mode: '+mode+'.'
 return {'schema':schema,'system':system,'color':color,'match':bool(match),'diameter':diameter,'text':translated}
def finish_scene(scene,plan):
 """Applies the same rules to a model answer, wherever the model ran (local Ollama or the Cloud Space)."""
 color,match,diameter=plan['color'],plan['match'],plan['diameter']
 if color and isinstance(scene,dict):scene['color']=color
 scene=validate_scene(scene)
 if match and (len(scene['parts'])!=1 or scene['parts'][0]['shape']!='sphere' or scene['parts'][0]['size']!=[diameter]*3):raise DesignError('explicit_constraint')
 return scene
def infer_scene(prompt,mode):
 plan=prepare_request(prompt,mode);_,model=configuration()
 answer=request_json(local_ollama()+'/api/chat',{'model':model,'messages':[{'role':'system','content':plan['system']},{'role':'user','content':plan['text']}],'format':plan['schema'],'stream':False,'keep_alive':'2m','options':{'temperature':0,'num_predict':1600}},timeout=240)
 return finish_scene(json.loads(answer['message']['content']),plan)
def render_scene(scene,executable=None):
 scene=validate_scene(scene);executable=executable or configuration()[0]
 if not executable or not Path(executable).is_file():raise DesignError('blender_missing')
 with tempfile.TemporaryDirectory(prefix='printform-ai-scene-') as temp:
  root=Path(temp);source=root/'scene.json';target=root/'model.stl'
  source.write_text(json.dumps(scene),encoding='utf-8')
  command=[executable,'--background','--factory-startup','--disable-autoexec','--python-exit-code','1','--python',str(Path(__file__).with_name('blender_driver.py')),'--',str(source),str(target)]
  if os.environ.get('PRINTFORM_BPY_PYTHON') and native_path(os.environ['PRINTFORM_BPY_PYTHON'])==executable:command=[executable,str(Path(__file__).with_name('blender_driver.py')),'--',str(source),str(target)]
  result=subprocess.run(command,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=90,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
  if result.returncode or not target.is_file():raise DesignError('geometry')
  if not 84<target.stat().st_size<=10*1024*1024:raise DesignError('mesh_limit')
  return target.read_bytes()
