# Local AI design helper

This optional CPU-capable worker takes a description, asks a **local Ollama model** for validated scene JSON and runs the **real Blender engine** to generate a closed, connected binary STL in millimeters. It does not execute AI-generated Python or provide printer commands. No account/key is shared. It is separate from Photo to 3D and the print helper.

Install Python, Blender and Ollama on the computer doing the generation. Set PRINTFORM_BLENDER to Blender's executable (macOS example /Applications/Blender.app/Contents/MacOS/Blender). Run python -m design_ai.launch --model qwen2.5:0.5b --pull once to explicitly download that small local model, then python -m design_ai.launch on later starts. The small model is a low-resource demonstration, not a guarantee of design accuracy; administrators can choose a more capable installed local model with --model. No paid/cloud model or automatic fallback. Optional PRINTFORM_BPY_PYTHON selects an isolated Python with the official bpy module instead of the Blender executable. Do not set it to the application's Python unless bpy is installed there.

The launcher discovers runtimes in %LOCALAPPDATA%/PrintformDesignRuntime on this Windows computer, uses port 11435 for its isolated model server and port 7862 for the helper. It does not enable startup tasks. A computer restart requires starting the helper again. It can also use an existing loopback provider configured with PRINTFORM_OLLAMA_URL. Native paths are resolved on Windows because MSIX redirection can make a portable Blender executable fail SxS DLL loading; this requires no admin/system repair.

Open Printform on the same computer, choose AI design, Local computer, Check connection. Enter a synthetic/test description, consent, then Generate. Review actual dimensions/geometry and approve before STL/3MF/printing. Status never sends the prompt or performs inference. Navigation never generates/uploads/prints. A phone's loopback is the phone, not a remote computer. Cloud connection is prepared for a separate compatible HTTPS *.hf.space service; none has been created or activated, and this loopback-only server is not an internet deployment template.

## Contract and limits

GET /status and POST /generate {prompt, mode: engineering|artistic}; protocol printform-design-ai-v1. The latter returns stl_base64, color, title, summary, engine=Blender and units=mm. One job at a time; model timeout 240 seconds, engine 90 seconds; no automatic retry. Host must match loopback and POST Origin must match production Printform or approved local ports 8765/8766. No LAN binding, remote-provider URL, arbitrary routes, command execution or print endpoint.

Construction is bounded to 24 added/subtracted boxes, ellipsoids/spheres, cylinders, cones and tori, with exact declared dimension/position/rotation arrays. First part adds; final geometry must be one connected closed solid, <=200k triangles, within 235x235x250 mm and <=10 MiB STL. It is **not** full Fusion/FreeCAD constraints, free sculpting, arbitrary image generation or reliable engineering design. AI can ignore a feature or choose a wrong dimension despite valid JSON. The preview/approval and full slicer review remain essential. Colors are nominal; STL has no color and actual M5 filament/strength/supports are not certified.

## Testing

python -m unittest qa.test_design_ai -v (from repository root) uses fake provider/renderer and isolated local HTTP only. Native-engine / actual model proof is recorded in the project's latest CLAUDE.md; never replace missing inference/hardware checks with a fake PASS. No real printer jobs or customer data in tests.

Sources: https://docs.ollama.com/api/chat , https://docs.ollama.com/capabilities/structured-outputs , https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html , https://www.blender.org/about/license/ . bpy module: https://pypi.org/project/bpy/ . Software/model licenses remain with their respective projects; this helper bundle contains no Blender/Ollama binaries or model weights.
