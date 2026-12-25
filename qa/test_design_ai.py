"""Isolated CPU policy/HTTP tests. No real inference, uploads or printer calls."""
import copy,json,os,threading,unittest,urllib.request,urllib.error
from unittest.mock import patch
from http.server import ThreadingHTTPServer
from design_ai import core,service
def scene():return {'title':'Synthetic sphere','summary':'40 mm sphere','color':'#ffffff','parts':[{'shape':'sphere','size':[40,40,40],'position':[0,0,20],'rotation':[0,0,0],'operation':'add'}]}
class DesignTests(unittest.TestCase):
 def test_bounded_json_not_executable_code(self):
  self.assertEqual(core.validate_scene(scene())['parts'][0]['size'],[40,40,40])
  for key,value in [('shape','python'),('size',[float('nan'),40,40]),('operation','subtract'),('position',[0,0,999]),('rotation',[0,0,181])]:
   value_scene=scene();value_scene['parts'][0][key]=value
   with self.assertRaises(core.DesignError):core.validate_scene(value_scene)
  value_scene=scene();value_scene['command']='os.system(...)'
  with self.assertRaises(core.DesignError):core.validate_scene(value_scene)
 def test_polite_words_after_a_ball_request_still_pin_the_size(self):
  for prompt in ['white ball diameter 50 mm please','ball diameter 50 mm','كرة بيضاء قطرها ٥٠ ملم لو سمحت']:
   self.assertEqual(core.prepare_request(prompt,'engineering')['schema']['properties']['parts']['maxItems'],1,prompt)
  self.assertNotEqual(core.prepare_request('ball diameter 50 mm with a base','engineering')['schema']['properties']['parts']['maxItems'],1)
 def test_model_provider_is_strictly_loopback(self):
  for url in ['https://127.0.0.1:11434','http://example.com','http://localhost:11434','http://user:password@127.0.0.1:11434','http://127.0.0.1:11434/path']:
   with patch.dict(os.environ,{'PRINTFORM_OLLAMA_URL':url}):
    with self.assertRaises(core.DesignError):core.local_ollama()
 def test_schema_constrained_response_still_validated(self):
  with patch.dict(os.environ,{'PRINTFORM_AI_MODEL':'synthetic-test:1','PRINTFORM_OLLAMA_URL':'http://127.0.0.1:11434'}),patch.object(core,'request_json',return_value={'message':{'content':json.dumps(scene())}}) as request:
   self.assertEqual(core.infer_scene('كرة بيضاء قطرها ٤ سم. جسم واحد فقط بدون أي إضافات.','engineering')['color'],'#ffffff')
   body=request.call_args.args[1]
   parts=body['format']['properties']['parts']
   self.assertEqual(parts['maxItems'],1)
   self.assertEqual(parts['items']['properties']['shape']['const'],'sphere')
   self.assertEqual(parts['items']['properties']['size']['const'],[40]*3)
   self.assertEqual(body['format']['properties']['color']['const'],'#ffffff')
   self.assertFalse(body['stream'])
   for prompt in ['فكرة لصندوق','stand for a ball diameter 40 mm','ball diameter 40 mm with spikes','كرة قطرها 40 مم مع قاعدة']:
    with self.subTest(prompt=prompt):
     core.infer_scene(prompt,'engineering')
     self.assertEqual(request.call_args.args[1]['format'],core.SCHEMA)
  with patch.object(core,'request_json',return_value={'message':{'content':'{"python":"bad"}'}}):
   with self.assertRaises(core.DesignError):core.infer_scene('synthetic','artistic')
 def test_missing_engine_never_claims_ready_or_runs_inference(self):
  with patch.dict(os.environ,{'PRINTFORM_BLENDER':'/does-not-exist','PRINTFORM_AI_MODEL':'synthetic:1'}),patch.object(core,'request_json') as request:
   state=core.status();self.assertFalse(state['ready']);self.assertEqual(state['reason'],'blender_missing');self.assertIn('blender_missing',state['missing'])
   self.assertTrue(all(call.args[0].endswith('/api/tags') for call in request.call_args_list))  # only the local model list is read, never a generate call
 def test_explicit_arabic_color_is_not_lost_to_model_guess(self):
  guessed=scene();guessed['color']='#000000'
  with patch.object(core,'request_json',return_value={'message':{'content':json.dumps(guessed)}}):
   self.assertEqual(core.infer_scene('كرة بيضاء قطرها 40 مم','artistic')['color'],'#ffffff')
   with self.assertRaises(core.DesignError):core.infer_scene('white and red ball','artistic')
 def test_provider_redirects_are_not_followed(self):
  class Redirect(service.Handler):
   def do_GET(self):self.send_response(302);self.send_header('Location','http://example.invalid/never-contact');self.end_headers()
  server=ThreadingHTTPServer(('127.0.0.1',0),Redirect);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
  try:
   with self.assertRaises(core.DesignError):core.request_json(f'http://127.0.0.1:{server.server_port}/status')
  finally:server.shutdown();server.server_close();thread.join()
 def test_second_helper_cannot_bind_the_same_port(self):
  server=service.DesignServer(('127.0.0.1',0),service.Handler)
  try:
   with self.assertRaises(OSError):service.DesignServer(('127.0.0.1',server.server_port),service.Handler)
  finally:server.server_close()
 def test_http_origin_host_routes_and_explicit_request(self):
  server=ThreadingHTTPServer(('127.0.0.1',0),service.Handler);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base=f'http://127.0.0.1:{server.server_port}'
  def call(path,body=None,origin='http://127.0.0.1:8766',host=None):
   headers={'Origin':origin,'Content-Type':'application/json'}
   if host:headers['Host']=host
   request=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
   try:
    with urllib.request.urlopen(request,timeout=5) as result:return result.status,json.load(result)
   except urllib.error.HTTPError as error:
    with error:return error.code,json.load(error)
  try:
   with patch.object(service,'status',return_value={'protocol':core.PROTOCOL,'ready':True}),patch.object(service,'infer_scene',return_value=scene()) as infer,patch.object(service,'render_scene',return_value=b'fake-local-mesh') as render:
    self.assertEqual(call('/status')[0],200);infer.assert_not_called()
    self.assertEqual(call('/status',origin='https://evil.example')[0],403)
    self.assertEqual(call('/status',host='evil.example')[0],403)
    self.assertEqual(call('/generate',{'prompt':'synthetic','mode':'engineering'},origin='')[0],403)
    self.assertEqual(call('/generate',{'prompt':'synthetic','mode':'engineering','code':'bad'})[0],400)
    self.assertEqual(call('/print',{})[0],404)
    response=call('/generate',{'prompt':'synthetic sphere','mode':'artistic'});self.assertEqual(response[0],200);self.assertEqual(response[1]['engine'],'Blender');infer.assert_called_once();render.assert_called_once()
  finally:server.shutdown();server.server_close();thread.join()
class UnitSpellingTests(unittest.TestCase):
 def test_every_spelling_of_cm_and_mm_pins_the_ball(self):
  for prompt in ['كرة بيضاء قطرها 4 سم','كرة بيضاء قطرها 4 سنتي','كورة قطرها ٤ سنتى','كرة قطرها 40 ملي','ball diameter 4 cms','ball diameter 4 centimeters','ball diameter 40 millimetres']:
   self.assertEqual(core.prepare_request(prompt,'engineering')['diameter'],40,prompt)
  self.assertEqual(core.prepare_request('a hook 3 سنتي wide','engineering')['text'],'a hook 30 mm wide')
  self.assertEqual(core.millimetres('سمكة 2 سمكات'),'سمكة 2 سمكات')
if __name__=='__main__':unittest.main()
