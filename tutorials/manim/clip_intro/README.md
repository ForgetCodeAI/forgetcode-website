# CLIP introduction

A seven-scene, 1080p/30fps authored video for the CLIP collection. The delivery MP4 contains its narration; it needs no model, Python, Manim, or WebGL in the browser.

## Rebuild

From the repository root:

```sh
.venv/bin/python scripts/prepare_clip_intro.py
.venv-manim/bin/python scripts/render_clip_intro.py --draft
.venv-manim/bin/python scripts/render_clip_intro.py
```

`prepare_clip_intro.py` computes the toy embeddings, similarities, softmax probabilities, and symmetric contrastive loss in PyTorch, then generates and caches local Kitten narration. It records the exact length of each spoken clip. `storyboard.json` is the editable script.

`scenes.py` uses those cue times for its animations. Each scene is rendered and muxed independently, then concatenated and loudness-normalized. The render script emits the MP4, poster, short WebVTT cues, transcript, and chapter metadata into `tensor_lens/static/tutorial-media/clip-intro-v1/`, and updates the collection's `intro` descriptor.

To change a single scene, render it by id and reassemble:

```sh
.venv-manim/bin/python scripts/render_clip_intro.py loss
.venv-manim/bin/python scripts/render_clip_intro.py --assemble
```

## Composition and meaning

- The stage, title, footnote and caption band have separate vertical regions.
- Logical layout groups are checked for safe bounds and unintended overlap during rendering. Intended overlap inside icons, highlights, and paired vector markers is allowed.
- The numbers are calculated from a toy 2D embedding optimization, **not outputs of a pretrained CLIP model**. On-screen footnotes and the transcript distinguish the illustration from the real model.
- Blue means image, gold means text, green means a matched pair or selected result.
- No narration or music imitates a specific person's voice. The video uses local Kitten's Jasper voice.
- Media is loaded on demand. Native controls support pause, scrub and fullscreen. The collection remembers a watched/skipped intro and keeps a compact replay entry.
- Code-player narration and article video playback are mutually exclusive.

Technical references: [CLIP paper](https://cdn.openai.com/papers/Learning_Transferable_Visual_Models_From_Natural_Language_Supervision.pdf), [official implementation](https://github.com/openai/CLIP).
