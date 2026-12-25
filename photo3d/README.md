# Optional Photo to 3D worker — READY, not GPU-validated

Owner decision, 3 December 2026: keep both methods and publish the Cloud worker on a public free ZeroGPU Space. Cloud credentials, model weights and GPU installation stay outside the website. Existing parametric CAD/export/printing helpers remain separate.

## Protocol

Gradio API `/status` returns `{protocol: "printform-photo-v1", ready, reason, mode}` without uploading an image. `/generate` takes one Gradio File (JPG/PNG/WebP) and returns one binary STL File. Public website connects using pinned `@gradio/client` 2.9.0. Cloud accepts only HTTPS `*.hf.space` origins; local address fixed to `http://127.0.0.1:7861`. No secrets in the browser, history recording disabled, no paid fallback, no automatic retry. Generation requires the user's checked consent and button press. No image is uploaded for status. Generated file URLs must belong to the selected origin; redirects rejected. One queue per worker, no printer API.

## Automatic Windows installer (4 December 2026)

Printform's **Install everything** page offers `printform-photo-worker-windows.zip` and `printform-photo-worker-mac.zip` (built from `photo-worker-bundle.mjs`; also installed by `printform-install-everything-*.zip` on an NVIDIA PC or Apple Silicon Mac). It automates everything below for Windows + NVIDIA >=6 GB and uses the bundled `triposr_source.zip` (scikit-image surface extraction, no compiler). `python photo3d/service.py --prepare` downloads the official weights and tests the GPU. Untested on real NVIDIA hardware. The manual steps below remain the reference for other setups.

## Local NVIDIA worker setup (on the actual capable computer)

Use a separate Python 3.11/3.12 environment. Current development laptop has AMD/Intel graphics and Python 3.14, so **these commands have not been run here**. A supported NVIDIA CUDA GPU with at least 6 GiB VRAM is a starting requirement, not a guarantee; drivers/compiler/CUDA/PyTorch compatibility must be checked on the target computer. Apple Silicon / AMD local acceleration is not implemented; use Cloud on those devices.

1. Clone https://github.com/VAST-AI-Research/TripoSR at inspected revision `107cefdc244c39106fa830359024f6a2f1c78871` **outside** this repo. Follow its MIT license, including weights license. Do not run unreviewed downloaded shell scripts.
2. Create the isolated environment; install the correct CUDA-enabled PyTorch from https://pytorch.org/get-started/locally/ and `python -m pip install -r photo3d/requirements.txt`. `torchmcubes` needs native compilation. Resolve/install on the target machine, record `pip freeze` after successful GPU validation; dependency ranges here are not a validated lockfile.
3. Download `config.yaml` and `model.ckpt` from https://huggingface.co/stabilityai/TripoSR into a local weights folder. The upstream image encoder also downloads pretrained files at first setup: cache all dependencies before claiming offline operation. Treat model files as executable inputs; use the official source only. No user photo is needed for setup.
4. Set `PYTHONPATH` to the cloned TripoSR folder and `PRINTFORM_WEIGHTS` to that weights folder in the **current shell**. Run `python photo3d/service.py`. It binds **127.0.0.1:7861 only**, does not open a browser, and never starts printing.
5. Open Printform on **that computer**, select Local GPU and Check connection. Browser local-network permissions may be needed; if blocked from HTTPS, serve the existing `dist` on `http://127.0.0.1:8765` with a static local server. Never expose the helper to the LAN or internet. A phone's `127.0.0.1` refers to the phone, not another PC.

The local ASGI guard accepts only the production Printform origin, the loopback static origins 8765/8766 and the worker's own origin, with exact loopback Host. Other origins, DNS rebinding and originless POSTs are rejected. Model weights are blocked from file serving. Images limited to 10 MiB / 16 million pixels; mesh limited to 200k triangles. Generated originals and Gradio cache expire after approximately one hour while the service runs; a stopped worker may leave temporary cache files until maintenance/restart. Do not use customer documents. Local processing does not upload a photo; initial model/dependency download needs internet.

## Public Cloud service

**Since 9 December 2026 the Cloud Space runs Hunyuan3D-2.1 (shape model) from `photo3d_hq/`, not TripoSR.** Deploy with `HF_TOKEN=... HQ_REPO=khaledsiam/printform-photo-3d python photo3d_hq/deploy.py`. It removes the background itself, keeps closed parts, reduces to about 120k faces and returns a Z-up binary STL. License: Tencent Hunyuan community license, not valid in the EU, UK or South Korea. The TripoSR text below applies to the local worker and to the Space's history only.

The public [Printform Photo to 3D Space](https://huggingface.co/spaces/khaledsiam/printform-photo-3d) was created on 3 December 2026. The Gradio app uses free ZeroGPU and public access. The browser uses its HTTPS runtime by default. A visitor can check the connection without entering a URL or credentials. Free usage quotas and queues apply.

Space revision `8592ce377959bc1a46650659589c6239dd0afbc2` packages the worker, its dependency list, and a minimal archive of pinned TripoSR Python source with the upstream license. The Cloud worker imports the ZeroGPU runtime before CUDA initialization, downloads the official model files, and uses scikit-image for CPU mesh extraction. See the Space's Files tab for the deployed worker.

### Historical pre-deployment notes

After separate owner authorization and secure login, create a Gradio ZeroGPU Space on the owner's eligible free Hugging Face personal account. Official current requirements: verified email and account over 30 days old for up to two free ZeroGPU Spaces: https://huggingface.co/docs/hub/spaces-zerogpu . Free usage has quotas/queues; never enable prepaid/paid GPU fallback.

Stage `service.py` as `app.py`, the reviewed pinned TripoSR source under its required Python path, requirements and properly cached official weights. Select ZeroGPU only after verifying free eligibility. Set `PRINTFORM_CLOUD=1` and `PRINTFORM_WEIGHTS` to the staged cache. Uses `spaces.GPU(duration=60)` around generation and Gradio's queue. HF may require an authenticated/free quota flow; client anonymous access is not guaranteed. If access or quota is denied, fail visibly, never charge or silently route elsewhere. Read the selected Space's privacy/cache policy before consenting to upload.

Enter its resulting HTTPS `*.hf.space` URL in the Photo to 3D panel; the URL is session-only, not a deployed secret or persisted account setting. (Historical pre-deployment note, superseded by the section above: the Space now exists.) Existing third-party demos are **not** assumed compatible with this custom two-endpoint protocol.

## Actual generation / print limits

TripoSR, 128 marching-cubes resolution, neutral background composite (no automatic background removal), conservative renderer chunk 8192. Use one isolated object on a plain/transparent background. Single-photo hidden geometry is an estimate; dimensions are not recovered. Browser previews binary STL (textures not retained), scales its longest axis 5–250 mm, centers XY and puts its lowest Z on the bed. Approval invalidates on image/import/size changes. Checks finite coordinates, size, degenerate triangles, paired oriented edges and nonzero volume; blocks export on failure. Does **not** detect every self-intersection, minimum wall thickness, multiple disconnected bodies, strength or overhang. No automatic repair/AI fabrication of a different simple shape. Slicer review and a physical M5 sample remain mandatory and unverified.
