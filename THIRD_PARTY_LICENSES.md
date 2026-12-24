# Third-party licences

## 1. Tanzil Quran text (Uthmani, version 1.1)

File: `src/data/quran-uthmani.txt` (unchanged copy).
Licence: Creative Commons Attribution 3.0 Unported (CC BY 3.0),
https://creativecommons.org/licenses/by/3.0/
Source: Tanzil Project, https://tanzil.net

Conditions that apply to every copy:

- Copy and distribute verbatim copies only. Changing the text is NOT allowed.
- Name the source (Tanzil Project) and link to https://tanzil.net.
- Keep the copyright notice below in all verbatim copies and in any file that
  contains a substantial part of the text.

The notice, as it appears in the data file:

```
# PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK
#====================================================================
#
#  Tanzil Quran Text (Uthmani, Version 1.1)
#  Copyright (C) 2007-2026 Tanzil Project
#  License: Creative Commons Attribution 3.0
#
#  This copy of the Quran text is carefully produced, highly
#  verified and continuously monitored by a group of specialists
#  at Tanzil Project.
#
#  TERMS OF USE:
#
#  - Permission is granted to copy and distribute verbatim copies
#    of this text, but CHANGING IT IS NOT ALLOWED.
#
#  - This Quran text can be used in any website or application,
#    provided that its source (Tanzil Project) is clearly indicated,
#    and a link is made to tanzil.net to enable users to keep
#    track of changes.
#
#  - This copyright notice shall be included in all verbatim copies
#    of the text, and shall be reproduced appropriately in all files
#    derived from or containing substantial portion of this text.
#
#  Please check updates at: http://tanzil.net/updates/
#
#====================================================================
```

## 2. Speech recognition model (downloaded at run time)

- Repository: `Rayen0/whisper-base-ar-quran-onnx`, pinned commit
  `5bd7cf8f87512f0f951b0a03b485ff1bb895cc23`.
- Licence: Apache-2.0. Files are quantized (q8). They are not stored in this
  repository.
- Upstream model: `tarteel-ai/whisper-base-ar-quran` (Apache-2.0). The official
  repository has no ONNX files; the ONNX conversion above is a separate project.
- Base model: Whisper by OpenAI (MIT licence), https://github.com/openai/whisper

## 3. JavaScript dependencies (bundled or installed)

- `@huggingface/transformers` 4.3.2, Apache-2.0,
  https://github.com/huggingface/transformers.js
- `onnxruntime-web` (pinned pre-release 1.31.0-dev.20260914-8d85527a0), MIT,
  https://github.com/microsoft/onnxruntime. The WebAssembly runtime files in
  `dist/ort/` and `dist-demo/ort/` come from this package.
- Build and test tools (TypeScript, Vite, Vitest) are not distributed in the
  published package.

## 4. Not included

No recitation audio is included. Audio from third-party sites without a stated
licence must not be added.
