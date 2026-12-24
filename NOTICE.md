# Notice

quran-tasmee is released under the MIT licence (see LICENSE). It includes or
uses third-party material with its own terms. The full texts and notices are in
THIRD_PARTY_LICENSES.md.

## Quran text (Tanzil Uthmani, version 1.1)

- File: `src/data/quran-uthmani.txt`, copied unchanged from the Tanzil Project.
- Licence: Creative Commons Attribution 3.0 (CC BY 3.0).
- Source: Tanzil Project, https://tanzil.net
- Rule: the text must not be changed. Spelling normalisation is only used
  internally for comparison and never alters the stored text.
- Any copy of the text, in whole or in substantial part, must keep the Tanzil
  copyright block that appears at the end of the data file, and must name the
  Tanzil Project with a link to https://tanzil.net.

## Speech model

- Model files are downloaded at run time from Hugging Face. They are not stored
  in this repository. The pinned repository is `Rayen0/whisper-base-ar-quran-onnx`
  at commit `5bd7cf8f87512f0f951b0a03b485ff1bb895cc23`, Apache-2.0.
- It is an ONNX conversion of the Whisper-based Arabic Quran model
  `tarteel-ai/whisper-base-ar-quran`, which has no ONNX files of its own.
- Whisper is by OpenAI, MIT licence.

## Recitation audio

- This repository contains no recitation audio. Audio files from third-party
  sites (for example everyayah.com) have no stated licence and must not be
  added to this repository or to a published copy of the library.
