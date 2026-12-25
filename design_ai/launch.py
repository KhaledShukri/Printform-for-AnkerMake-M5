"""Start only this loopback design helper. Does not change Windows startup or accounts."""
import argparse,os,shutil,subprocess,time
from pathlib import Path
try:from . import core,service
except ImportError:import core,service
def find_installed(patterns):
 # Default places the official installers (winget / Homebrew casks) put programs; none of them are on PATH by default.
 for pattern in patterns:
  base,_,tail=pattern.partition('|')
  for folder in filter(None,[os.environ.get(base.strip('%'))] if base.startswith('%') else [base]):
   hits=sorted(Path(folder).glob(tail),reverse=True) if folder else []
   for hit in hits:
    if hit.is_file():return str(hit)
 return ''
def main():
 parser=argparse.ArgumentParser(description='Printform local AI design helper')
 parser.add_argument('--model',default=os.environ.get('PRINTFORM_AI_MODEL','qwen2.5:0.5b'))
 parser.add_argument('--blender',default=os.environ.get('PRINTFORM_BLENDER',''))
 parser.add_argument('--ollama',default='')
 parser.add_argument('--pull',action='store_true',help='Explicitly download the selected local model if needed')
 args=parser.parse_args();root=Path(os.environ.get('LOCALAPPDATA',Path.home()/'.local/share'))/'PrintformDesignRuntime'
 blender=args.blender or next((str(p) for p in (root/'blender').glob('*/blender.exe')),'') or shutil.which('blender') or find_installed(['%ProgramFiles%|Blender Foundation/Blender */blender.exe']) or ('/Applications/Blender.app/Contents/MacOS/Blender' if Path('/Applications/Blender.app/Contents/MacOS/Blender').is_file() else '')
 ollama=args.ollama or (str(root/'ollama'/'ollama.exe') if (root/'ollama'/'ollama.exe').is_file() else '') or shutil.which('ollama') or find_installed(['%LOCALAPPDATA%|Programs/Ollama/ollama.exe','/Applications/Ollama.app/Contents/Resources|ollama','/opt/homebrew/bin|ollama','/usr/local/bin|ollama'])
 os.environ.setdefault('PRINTFORM_OLLAMA_URL','http://127.0.0.1:11435')
 os.environ['PRINTFORM_BLENDER']=blender;os.environ['PRINTFORM_AI_MODEL']=args.model
 if not blender or not Path(blender).is_file() or not core.engine_available(core.native_path(blender),Path(blender).stat().st_mtime):print('Blender is not configured or cannot start. Set PRINTFORM_BLENDER to the executable.');return 2
 url=core.local_ollama();started=None;log=None
 try:
  try:core.request_json(url+'/api/tags')
  except Exception:
   if not ollama:print('Install/configure the local Ollama runtime first.');return 2
   root.mkdir(exist_ok=True,parents=True);log=(root/'ollama-helper.log').open('ab')
   env={**os.environ,'OLLAMA_HOST':url.removeprefix('http://'),'OLLAMA_MODELS':str(root/'models'),'OLLAMA_NO_CLOUD':'1','OLLAMA_VULKAN':'0','OLLAMA_NUM_PARALLEL':'1','OLLAMA_MAX_LOADED_MODELS':'1'}
   started=subprocess.Popen([core.native_path(ollama),'serve'],env=env,stdout=log,stderr=subprocess.STDOUT,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
   for _ in range(40):
    try:core.request_json(url+'/api/tags');break
    except Exception:time.sleep(.25)
  if args.pull:
   if not args.model or 'cloud' in args.model.lower():print('Use an installed local model, not a Cloud model.');return 2
   core.request_json(url+'/api/pull',{'model':args.model,'stream':False},timeout=900)
  info=core.status()
  if not info['ready']:print('Helper not ready:',info['reason']);return 2
  print('Local model and Blender ready. No cloud service or printer is started.',flush=True)
  # The server below runs until the window closes, so the start scripts cannot write this marker afterwards: write it now, once the model is really there.
  if args.pull:
   try:(Path(__file__).resolve().parents[1]/'.model-ready').write_text('ready')
   except OSError:pass
  service.main()
 finally:
  if started is not None and started.poll() is None:started.terminate();started.wait(timeout=10)
  if log:log.close()
 return 0
if __name__=='__main__':raise SystemExit(main())
