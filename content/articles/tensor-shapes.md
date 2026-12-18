---
{
  "id": "tensor-shapes",
  "title": "Slicing and reshaping tensors.",
  "subtitle": "Follow individual values through indexing, slices, reshape, and transpose.",
  "eyebrow": "FOUNDATIONS / TENSORS",
  "minutes": 3,
  "kind": "notebook"
}
---

```forgetcode
{
  "type": "player",
  "lesson": "volume",
  "title": "Tensor shapes and slices"
}
```

## A reshape can change what you predict

Say you have 4 sentences, 8 token positions per sentence, and 16 features per token. To tag each token as a person, place, or neither, apply `Linear(16, 3)` to `[4, 8, 16]`. You get `[4, 8, 3]`: three scores for each of the eight token positions.

Flatten to `[4, 128]` instead and `Linear(128, 3)` still runs. It returns `[4, 3]`: just three scores per sentence. The reshape didn't delete any input values; it changed which values the layer sees together when it makes a prediction.

```forgetcode
{
  "type": "references",
  "items": [
    {
      "title": "See the two predictions side by side",
      "url": "https://forgetcode.com/learn/pytorch-linear-shape-debugger/#study-challenge"
    }
  ]
}
```
