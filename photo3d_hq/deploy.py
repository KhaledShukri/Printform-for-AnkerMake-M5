"""Creates (if needed) and uploads the HQ Photo Space. Reads the Hugging Face token ONLY from the HF_TOKEN environment variable;
never writes it anywhere. Usage: HF_TOKEN=... python photo3d_hq/deploy.py "commit message"  (REPO can be overridden with HQ_REPO)."""
import os, sys
from pathlib import Path
from huggingface_hub import HfApi
REPO = os.environ.get('HQ_REPO', 'khaledsiam/printform-photo-3d-hq')
folder = Path(__file__).resolve().parent
api = HfApi(token=os.environ['HF_TOKEN'])
api.create_repo(REPO, repo_type='space', space_sdk='gradio', space_hardware='zero-a10g', exist_ok=True)
print(api.upload_folder(folder_path=str(folder), repo_id=REPO, repo_type='space',
                        ignore_patterns=['deploy.py', '__pycache__', '*.pyc'], commit_message=sys.argv[1] if len(sys.argv) > 1 else 'Update'))
