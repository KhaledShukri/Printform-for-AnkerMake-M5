"""Printform Photo to 3D HQ: Hunyuan3D-2.1 shape model on a Hugging Face ZeroGPU Space.
Same protocol as photo3d/service.py (the TripoSR service): /status and /generate -> one closed binary STL (Z-up).
Deployed with photo3d_hq/deploy.py. Output is cleaned and limited to what the Printform page accepts (200k triangles, 10 MiB)."""
import os
import sys
import tempfile
from pathlib import Path
from threading import Lock, Timer

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ['GRADIO_ANALYTICS_ENABLED'] = 'False'

import gradio as gr
import numpy as np
import fast_simplification
import spaces
import torch
import trimesh
from PIL import Image

from hy3dshape.pipelines import Hunyuan3DDiTFlowMatchingPipeline, export_to_trimesh
from hy3dshape.rembg import BackgroundRemover

PROTOCOL = 'printform-photo-v1'
MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 16_000_000
TARGET_FACES = 120_000
STEPS = 30
SEED = 1234

remover = BackgroundRemover()
pipeline = Hunyuan3DDiTFlowMatchingPipeline.from_pretrained(
    'tencent/Hunyuan3D-2.1', subfolder='hunyuan3d-dit-v2-1', use_safetensors=False, device='cuda')


def load_image(path):
    path = Path(path)
    if path.stat().st_size > MAX_BYTES:
        raise gr.Error('The photo is too large.')
    with Image.open(path) as img:
        if img.format not in {'JPEG', 'PNG', 'WEBP'} or img.width * img.height > MAX_PIXELS:
            raise gr.Error('Use a JPEG, PNG or WebP photo (up to 16 million pixels).')
        img.verify()
    with Image.open(path) as img:
        return img.convert('RGBA')


def has_cutout(image):
    alpha = np.asarray(image.getchannel('A'))
    return bool((alpha < 250).mean() > 0.02)


@spaces.GPU(duration=60)
def shape(image):
    generator = torch.Generator().manual_seed(SEED)
    outputs = pipeline(image=image, num_inference_steps=STEPS, guidance_scale=5.0, generator=generator,
                       octree_resolution=256, num_chunks=8000, output_type='mesh')
    return export_to_trimesh(outputs)[0]


def clean(mesh):
    """Keep the main body (and any piece that is a real part of the object), close holes, reduce to TARGET_FACES."""
    parts = mesh.split(only_watertight=False)
    if len(parts) > 1:
        biggest = max(len(p.faces) for p in parts)
        parts = [p for p in parts if len(p.faces) >= 0.05 * biggest]
        mesh = trimesh.util.concatenate(parts) if len(parts) > 1 else parts[0]
    mesh.merge_vertices()
    mesh.remove_unreferenced_vertices()
    trimesh.repair.fill_holes(mesh)
    trimesh.repair.fix_normals(mesh)
    if len(mesh.faces) > TARGET_FACES:
        # Aggressive decimation can break the closed surface; try gentler settings until the kept parts are all closed.
        for agg, target in ((3, TARGET_FACES), (2, 150_000), (1, 160_000)):
            v, f = fast_simplification.simplify(mesh.vertices.astype(np.float32), mesh.faces.astype(np.int32),
                                                target_count=target, agg=agg)
            reduced = trimesh.Trimesh(v, f, process=True)
            reduced.update_faces(reduced.nondegenerate_faces())
            reduced.update_faces(reduced.unique_faces())
            reduced.remove_unreferenced_vertices()
            pieces = reduced.split(only_watertight=False)
            if not pieces:
                continue
            top = max(len(p.faces) for p in pieces)
            keep = [p for p in pieces if len(p.faces) >= 0.05 * top]
            if all(p.is_watertight for p in keep):
                mesh = trimesh.util.concatenate(keep) if len(keep) > 1 else keep[0]
                break
    if mesh.is_watertight and mesh.volume < 0:
        mesh.invert()
    return mesh


lock = Lock()


def status():
    return {'protocol': PROTOCOL, 'ready': True, 'reason': '', 'mode': 'cloud', 'device': 'cuda',
            'engine': 'hunyuan3d-2.1-shape'}


def generate(image_path):
    if not lock.acquire(blocking=False):
        raise gr.Error('Busy. Wait for the current job; do not resubmit.')
    try:
        image = load_image(image_path)
        if not has_cutout(image):
            image = remover(image.convert('RGB'))
        mesh = clean(shape(image))
        if not len(mesh.faces) or len(mesh.faces) > 200_000 or not np.isfinite(mesh.vertices).all():
            raise gr.Error('Mesh exceeds limits or is invalid.')
        # The model uses Y-up; the Printform page uses Z-up. This rigid rotation keeps the winding.
        mesh.apply_transform(np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]]))
        with tempfile.NamedTemporaryFile(suffix='.stl', delete=False) as file:
            output = Path(file.name)
        try:
            mesh.export(str(output), file_type='stl')
            if output.stat().st_size > MAX_BYTES:
                raise gr.Error('Mesh exceeds limits or is invalid.')
            cleanup = Timer(3600, lambda: output.unlink(missing_ok=True))
            cleanup.daemon = True
            cleanup.start()
            return str(output)
        except Exception:
            output.unlink(missing_ok=True)
            raise
    except gr.Error:
        raise
    except Exception as error:
        print('generate failed:', repr(error), file=sys.stderr)
        raise gr.Error('Conversion could not be completed.') from None
    finally:
        lock.release()


with gr.Blocks(delete_cache=(600, 3600)) as demo:
    gr.Markdown('# Printform Photo to 3D (HQ)\nAI estimate; review dimensions, walls and supports before slicing. '
                'Free quotas apply. Powered by Tencent Hunyuan. Not for use in the EU, UK or South Korea (see the license).')
    gr.Button('Status').click(status, outputs=gr.JSON(), api_name='status')
    image = gr.File(file_types=['.jpg', '.jpeg', '.png', '.webp'], type='filepath')
    output = gr.File(label='Binary STL')
    gr.Button('Generate').click(generate, inputs=image, outputs=output, api_name='generate', concurrency_limit=1)

demo.queue(max_size=4, default_concurrency_limit=1).launch(max_file_size=MAX_BYTES)
