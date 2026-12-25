"""One command that refreshes the whole user guide after ANY change: build, recapture every guide image,
rebuild both PDFs, copy them into dist/, then verify. Run it before committing a UI/text change:
    py qa/refresh_guides.py
It leaves the new PDFs and guide-images modified so they are committed together with the change."""
import json, os, shutil, subprocess, sys
from pathlib import Path

repo = Path(__file__).resolve().parents[1]
env = dict(os.environ, PYTHONPATH=str(repo), PYTHONIOENCODING='utf-8')
env.pop('PRINTFORM_GUIDE_CAPTURE_ONLY', None)

def run(*cmd, capture=False):
    print('>>', ' '.join(cmd), flush=True)
    result = subprocess.run(cmd, cwd=repo, env=env, capture_output=capture, text=True, encoding='utf-8', shell=(cmd[0] == 'npm'))
    if result.returncode:
        print(result.stdout or '', result.stderr or '')
        sys.exit(f'FAILED: {" ".join(cmd)}')
    return result.stdout

run('npm', 'run', 'build')
run(sys.executable, 'qa/capture_quick_guides.py')
built = json.loads(run(sys.executable, 'qa/build_quick_guides.py', capture=True).strip().splitlines()[-1])
for lang, info in built['guides'].items():
    shutil.copyfile(info['pdf'], repo / f'dist/user-guide-{lang}.pdf')
    print(lang, info['pages'], 'pages copied to dist/')
run(sys.executable, 'qa/build_beginner_guide.py')  # beginner-guide-en/ar.pdf straight into dist/
run(sys.executable, 'qa/verify_quick_guides.py')
print('Guides refreshed. Review the pages in', built['directory'], 'then commit dist/ with the change.')
