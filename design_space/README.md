---
title: Printform AI Design
sdk: gradio
sdk_version: 5.49.1
python_version: 3.12.12
app_file: app.py
short_description: Describe an object in words and get a printable STL
---

# Printform AI Design

Describe one object in Arabic or English. A language model (Qwen2.5-7B-Instruct, Apache-2.0) plans it as a short list
of bounded shapes; a fixed geometry engine (Manifold) builds one closed, connected body within the AnkerMake M5 limits
(235 x 235 x 250 mm) and returns a binary STL. No generated code is executed. Hugging Face ZeroGPU quotas apply.
Your description is sent to this Space; do not include private information.
