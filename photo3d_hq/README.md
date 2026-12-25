---
title: Printform Photo to 3D HQ
sdk: gradio
sdk_version: 5.49.1
python_version: 3.12.12
app_file: app.py
short_description: Object photo to printable STL (Hunyuan3D 2.1 shape)
---

# Printform Photo to 3D (HQ)

Converts one object photo into an estimated, printable 3D mesh (binary STL). Same two-call protocol as the original
Printform Photo to 3D Space (`/status`, `/generate`), so the Printform page can use either.

**Powered by Tencent Hunyuan** (Hunyuan3D-2.1, shape model only, no textures). The model and its code are used under the
Tencent Hunyuan 3D 2.1 Community License (`LICENSE-Hunyuan3D-2.1.txt`). **That license does not apply in the European
Union, the United Kingdom and South Korea, and use there is not permitted.** Please do not use this service from those
territories. Output is cleaned (floating pieces removed, holes closed, at most 120,000 triangles) before download.

`hy3dshape/` is the upstream shape package with one change: `import pymeshlab` is optional (its mesh helpers are not used).
Hugging Face ZeroGPU quotas apply. Use object photos you are authorized to upload; Gradio's cache expires after about one hour.
