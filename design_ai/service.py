"""Loopback-only Blender + local Ollama bridge. No account, cloud or printer endpoints."""
import base64,json,threading,socket
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
try:from .core import PROTOCOL,status,infer_scene,render_scene
except ImportError:from core import PROTOCOL,status,infer_scene,render_scene
ORIGINS={'https://khaledshukri.github.io','http://127.0.0.1:8765','http://127.0.0.1:8766','http://localhost:8765','http://localhost:8766'}
LOCK=threading.Lock()
class DesignServer(ThreadingHTTPServer):
 allow_reuse_address=False
 daemon_threads=True
 def server_bind(self):
  if hasattr(socket,'SO_EXCLUSIVEADDRUSE'):self.socket.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
  super().server_bind()
class Handler(BaseHTTPRequestHandler):
 def setup(self):
  super().setup();self.connection.settimeout(10)
 def log_message(self,*args):pass
 def allowed(self,post=False):
  host=self.headers.get('Host','');origin=self.headers.get('Origin','');port=self.server.server_port
  return host in {f'127.0.0.1:{port}',f'localhost:{port}'} and (origin in ORIGINS or (not post and not origin))
 def reply(self,code,data):
  payload=json.dumps(data).encode();self.send_response(code);origin=self.headers.get('Origin','')
  if origin in ORIGINS:self.send_header('Access-Control-Allow-Origin',origin)
  self.send_header('Vary','Origin');self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(payload)));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.end_headers();self.wfile.write(payload)
 def do_OPTIONS(self):
  if not self.allowed(True):self.reply(403,{'error':'origin'});return
  self.send_response(204);self.send_header('Access-Control-Allow-Origin',self.headers['Origin']);self.send_header('Access-Control-Allow-Methods','GET, POST, OPTIONS');self.send_header('Access-Control-Allow-Headers','Content-Type');self.send_header('Vary','Origin');self.end_headers()
 def do_GET(self):
  if not self.allowed():self.reply(403,{'error':'origin'});return
  if self.path!='/status':self.reply(404,{'error':'route'});return
  self.reply(200,{**status(),'busy':LOCK.locked()})
 def do_POST(self):
  if not self.allowed(True):self.reply(403,{'error':'origin'});return
  if self.path!='/generate':self.reply(404,{'error':'route'});return
  try:length=int(self.headers.get('Content-Length','0'))
  except ValueError:length=0
  if not 1<=length<=8192 or self.headers.get('Content-Type','').split(';')[0]!='application/json':self.reply(400,{'error':'request'});return
  if not LOCK.acquire(blocking=False):self.reply(409,{'error':'busy'});return
  stage='request'
  try:
   request=json.loads(self.rfile.read(length));prompt=request.get('prompt');mode=request.get('mode')
   if set(request)!={'prompt','mode'} or not isinstance(prompt,str) or not 1<=len(prompt.strip())<=1500 or mode not in ['engineering','artistic']:self.reply(400,{'error':'request'});return
   state=status()
   if not state['ready']:self.reply(503,{'error':state['reason']});return
   stage='inference';scene=infer_scene(prompt,mode);stage='geometry';data=render_scene(scene)
   self.reply(200,{'protocol':PROTOCOL,'stl_base64':base64.b64encode(data).decode(),'color':scene['color'],'summary':scene['summary'],'title':scene['title'],'engine':'Blender','units':'mm','parts':len(scene['parts'])})
  except Exception as error:self.reply(422,{'error':'generation','stage':stage,'kind':type(error).__name__})
  finally:LOCK.release()
def main():
 server=DesignServer(('127.0.0.1',7862),Handler);print('Printform AI bridge: http://127.0.0.1:7862 (local only)',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
if __name__=='__main__':main()
