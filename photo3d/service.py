"""Optional, separately installed TripoSR service. Never imports the printer helper.

Local: bind loopback only. Cloud: deploy only after owner creates/authorizes a Space.
Images and generated meshes expire from Gradio's cache after one hour.
"""
import os
import sys
import tempfile
from pathlib import Path
from threading import Lock, Timer

PROTOCOL = 'printform-photo-v1'
MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 16_000_000
MAX_FACES = 200000


ALLOWED_ORIGINS = {b'https://khaledshukri.github.io', b'http://127.0.0.1:8765',
                   b'http://127.0.0.1:8766', b'http://127.0.0.1:7861'}


def allow_printform_origins():
    """Gradio's own CORS check refuses every non-localhost page for a local service, so the Printform site could never
    reach it. Let Gradio answer the browser's preflight for exactly our allowed origins; LocalOriginGuard still rejects everything else."""
    from gradio import route_utils
    cls = route_utils.CustomCORSMiddleware
    if getattr(cls, '_printform_patched', False):
        return
    original = cls.is_valid_origin

    def is_valid_origin(self, request_headers):
        if request_headers.get('origin', '').encode() in ALLOWED_ORIGINS:
            return True
        return original(self, request_headers)
    cls.is_valid_origin = is_valid_origin
    cls._printform_patched = True


class LocalOriginGuard:
    """Prevent other websites / DNS rebinding from using the local AI service."""
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope['type'] not in {'http', 'websocket'}:
            return await self.app(scope, receive, send)
        headers = dict(scope.get('headers', []))
        allowed = ALLOWED_ORIGINS
        origin = headers.get(b'origin')
        if headers.get(b'host') != b'127.0.0.1:7861' or (origin is not None and origin not in allowed) or (scope.get('method') == 'POST' and origin is None):
            if scope['type'] == 'websocket':
                await send({'type': 'websocket.close', 'code': 1008})
            else:
                await send({'type': 'http.response.start', 'status': 403, 'headers': []})
                await send({'type': 'http.response.body', 'body': b'Origin rejected'})
            return
        await self.app(scope, receive, send)


def gpu_supported(torch):
    if not torch.cuda.is_available():
        return False
    # Practical minimum for this TripoSR configuration, not a guarantee of compatibility.
    return torch.cuda.get_device_properties(0).total_memory >= 6 * 1024**3


def pick_device(torch):
    """NVIDIA (>=6 GiB) first, then Apple Silicon (MPS). CPU only when PRINTFORM_ALLOW_CPU=1 (developer test, very slow)."""
    if gpu_supported(torch):
        return 'cuda:0'
    mps = getattr(torch.backends, 'mps', None)
    if mps is not None and mps.is_available():
        return 'mps'
    if os.environ.get('PRINTFORM_ALLOW_CPU') == '1':
        return 'cpu'
    return None


def validate_image(path, Image):
    path = Path(path)
    if path.stat().st_size > MAX_BYTES:
        raise ValueError('image_size')
    with Image.open(path) as img:
        if img.format not in {'JPEG', 'PNG', 'WEBP'} or img.width * img.height > MAX_PIXELS:
            raise ValueError('image_format')
        img.verify()
    with Image.open(path) as img:
        return img.convert('RGBA')


def main():
    os.environ['GRADIO_ANALYTICS_ENABLED'] = 'False'
    import gradio as gr
    import torch
    import numpy as np
    from PIL import Image, ImageOps

    # A Hugging Face Space always sets SPACE_ID, so the public Cloud service can never expose the local-only /stop button, even if PRINTFORM_CLOUD was forgotten in its settings.
    cloud = os.environ.get('PRINTFORM_CLOUD') == '1' or bool(os.environ.get('SPACE_ID'))
    prepare = '--prepare' in sys.argv
    model = None
    reason = 'gpu'
    device = 'cuda:0' if cloud else pick_device(torch)
    if device:
        try:
            # Model download/install is an explicit setup step, never an image upload side effect.
            source = Path(__file__).with_name('triposr_source.zip')
            if source.is_file():
                # Bundled, pinned TripoSR source (MIT) + scikit-image surface extraction: no git clone, no compiler, no torchmcubes.
                import types
                from skimage.measure import marching_cubes
                sys.path.insert(0, str(source))

                def extract_surface(values, level):
                    vertices, faces, _, _ = marching_cubes(values.cpu().numpy(), level, allow_degenerate=False)
                    # TripoSR expects torchmcubes axis order before reordering to XYZ.
                    return (torch.from_numpy(vertices[:, ::-1].copy()), torch.from_numpy(faces.copy()).long())

                adapter = types.ModuleType('torchmcubes')
                adapter.marching_cubes = extract_surface
                sys.modules['torchmcubes'] = adapter
            from tsr.system import TSR
            weights = Path(os.environ.get('PRINTFORM_WEIGHTS', './weights'))
            if prepare and not all((weights / name).is_file() for name in ('config.yaml', 'model.ckpt')):
                # Explicit setup step (Install script): download the official weights once. Never done while serving.
                from huggingface_hub import snapshot_download
                snapshot_download('stabilityai/TripoSR', allow_patterns=['config.yaml', 'model.ckpt'], local_dir=str(weights))
            if not all((weights / name).is_file() for name in ('config.yaml', 'model.ckpt')):
                raise FileNotFoundError('weights')
            model = TSR.from_pretrained(str(weights), config_name='config.yaml', weight_name='model.ckpt')
            model.renderer.set_chunk_size(8192)
            model.to(device)
            model.eval()
            reason = ''
        except Exception:
            model = None   # a half-loaded model (for example the move to the graphics card failed) must never be reported as ready
            if prepare:
                raise
            reason = 'setup'
    if prepare:
        print('PRINTFORM_PHOTO3D_READY' if model is not None else 'PRINTFORM_PHOTO3D_NOT_READY (no compatible NVIDIA GPU or Apple Silicon)')
        sys.exit(0 if model is not None else 3)  # 3 = no compatible graphics card: the installers do not retry this one
    lock = Lock()

    def status():
        kind = 'cuda' if str(device).startswith('cuda') else 'mps' if device == 'mps' else 'cpu' if device else ''
        gpu_name = ''
        if kind == 'cuda':
            try:
                gpu_name = str(torch.cuda.get_device_name(0))
            except Exception:
                gpu_name = ''
        return {'protocol': PROTOCOL, 'ready': model is not None, 'reason': reason, 'mode': 'cloud' if cloud else 'local',
                'device': 'cuda' if cloud else kind, 'gpu': gpu_name, 'stop': not cloud}

    def generate(image_path):
        if model is None:
            raise gr.Error('AI setup or compatible GPU required.')
        if not lock.acquire(blocking=False):
            raise gr.Error('Busy. Wait for the current job; do not resubmit.')
        try:
            image = validate_image(image_path, Image)
            # Preserve alpha; composite onto neutral background. Use a clean/transparent input.
            image = ImageOps.contain(image, (768, 768))
            canvas = Image.new('RGBA', (768, 768), (128, 128, 128, 255))
            canvas.alpha_composite(image, ((768-image.width)//2, (768-image.height)//2))
            with torch.inference_mode():
                code = model(canvas.convert('RGB'), device=device)
                mesh = model.extract_mesh(code, has_vertex_color=False, resolution=128)[0]
            if mesh.volume < 0:
                mesh.invert()
            if not len(mesh.faces) or len(mesh.faces)>MAX_FACES or not np.isfinite(mesh.vertices).all():
                raise gr.Error('Mesh exceeds limits or is invalid.')
            # AI output uses Y-up; browser/export uses Z-up. This rigid rotation keeps winding.
            mesh.apply_transform(np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]]))
            with tempfile.NamedTemporaryFile(suffix='.stl', delete=False) as file:
                output = Path(file.name)
            try:
                mesh.export(str(output), file_type='stl')
                # Gradio copies the return value into its managed cache. Expire our original too.
                cleanup = Timer(3600, lambda: output.unlink(missing_ok=True))
                cleanup.daemon = True
                cleanup.start()
                return str(output)
            except Exception:
                output.unlink(missing_ok=True)
                raise
        except gr.Error:
            raise
        except Exception:
            raise gr.Error('Conversion could not be completed. Check setup / GPU memory.') from None
        finally:
            lock.release()

    if cloud:
        import spaces
        generate = spaces.GPU(duration=60)(generate)

    with gr.Blocks(delete_cache=(600, 3600)) as demo:
        gr.Markdown('# Printform Photo to 3D\nAI estimate; review dimensions, walls and supports before slicing. Free quotas apply.')
        gr.Button('Status').click(status, outputs=gr.JSON(), api_name='status')
        image = gr.File(file_types=['.jpg','.jpeg','.png','.webp'], type='filepath')
        output = gr.File(label='Binary STL')
        gr.Button('Generate').click(generate, inputs=image, outputs=output, api_name='generate', concurrency_limit=1)
        if not cloud:
            # Local worker only (never on the public Cloud Space): lets the Printform page switch it off, which frees the
            # graphics card memory. The origin guard above already limits this to the Printform page on this computer.
            def stop():
                timer = Timer(0.7, lambda: os._exit(0))
                timer.daemon = True
                timer.start()
                return {'stopping': True}
            gr.Button('Stop').click(stop, outputs=gr.JSON(), api_name='stop', concurrency_limit=1)
    if not cloud:
        allow_printform_origins()
    demo.queue(max_size=4, default_concurrency_limit=1).launch(
        server_name='0.0.0.0' if cloud else '127.0.0.1',
        server_port=int(os.environ.get('PORT', '7860')) if cloud else 7861,
        share=False, inbrowser=False, max_file_size=MAX_BYTES,
        allowed_paths=[], blocked_paths=[str(Path.cwd() / 'weights')],
        app_kwargs={} if cloud else {'middleware': [__import__('starlette.middleware', fromlist=['Middleware']).Middleware(LocalOriginGuard)]},
    )


if __name__ == '__main__':
    main()
