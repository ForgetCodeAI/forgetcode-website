---
{
  "id": "clip-reading",
  "title": "A short reading guide to CLIP.",
  "subtitle": "A text-only note for reading the original paper with a question in mind.",
  "eyebrow": "CLIP / READING NOTES",
  "minutes": 2,
  "kind": "article"
}
---

Read the method with three questions beside you: what is an input, what counts as a match, and what produces the training signal? Keep architecture and objective separate at first.

## Start with the comparison

Sketch two rows of three boxes. Pair the first box in one row with the first in the other, and repeat. Then draw all nine possible connections. Which three are observed pairs? What would it mean for one of the other six to score highest?

## Trace the dimensions

Write a shape beside every intermediate value in the toy code. A batch of N vectors of dimension d becomes an N × N matrix when it is multiplied by the transpose of another such batch. The d dimension disappears from the result; the two batch dimensions remain.

## Separate a demonstration from a model

The examples in this collection use tiny, chosen inputs so every number is visible. They do not train image or text encoders. Use them to understand the computation, then return to the original architecture and experiments.

```forgetcode
{
  "type": "references",
  "items": [
    {
      "title": "The CLIP paper · §2.3 and Figure 3",
      "url": "https://cdn.openai.com/papers/Learning_Transferable_Visual_Models_From_Natural_Language_Supervision.pdf"
    },
    {
      "title": "Official implementation · normalized features and logits",
      "url": "https://github.com/openai/CLIP/blob/main/clip/model.py"
    }
  ]
}
```
