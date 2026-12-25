"""Uploads the Space. Reads the Hugging Face token ONLY from the HF_TOKEN environment variable; never writes it anywhere.
Usage: HF_TOKEN=... python design_space/deploy.py   (core.py and manifold_engine.py are copied from design_ai/, the single source)."""
import os,shutil,sys,tempfile
from pathlib import Path
from huggingface_hub import HfApi
REPO='khaledsiam/printform-ai-design'
root=Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory() as temp:
 t=Path(temp)
 for f in ['README.md','requirements.txt','app.py']:shutil.copy(root/'design_space'/f,t/f)
 for f in ['core.py','manifold_engine.py']:shutil.copy(root/'design_ai'/f,t/f)
 print(HfApi(token=os.environ['HF_TOKEN']).upload_folder(folder_path=str(t),repo_id=REPO,repo_type='space',commit_message=sys.argv[1] if len(sys.argv)>1 else 'Update'))
