---
{
  "id": "clip-loss",
  "title": "Learning what belongs together.",
  "subtitle": "The contrastive loss behind CLIP, one small batch at a time.",
  "eyebrow": "CLIP / CONTRASTIVE LEARNING",
  "minutes": 6,
  "kind": "notebook"
}
---

Imagine three photographs and three captions, already paired. We want the model to find each photograph’s caption among all three candidates. One good match is useful. A good match that also beats the alternatives is a learning signal.

```forgetcode
{
  "type": "paragraph",
  "text": "CLIP uses separate image and text encoders and a symmetric contrastive objective. Its training target is the observed pairing within a batch. The original paper’s Figure 3 describes this computation; the example below makes its loss visible with tiny, illustrative vectors.",
  "source": {
    "title": "CLIP paper, §2.3",
    "url": "https://cdn.openai.com/papers/Learning_Transferable_Visual_Models_From_Natural_Language_Supervision.pdf"
  }
}
```

## A batch is a set of comparisons

Call the normalized image vectors **u** and the normalized text vectors **v**. Our batch has three pairs, so comparing every image with every caption produces a **3 × 3** matrix. Row i belongs to image i. Column j belongs to caption j. The three known matches sit on the diagonal.

```forgetcode
{
  "type": "diagram",
  "kind": "matches",
  "caption": "Three matched pairs produce nine comparisons. Blue cells are the known pairs; the other cells are competing candidates."
}
```

## Turn similarity into a choice

```forgetcode
{
  "type": "paragraph",
  "text": "For unit-length vectors, a dot product measures cosine similarity. Multiply it by a positive scale to obtain logits. The official implementation stores that scale in logarithmic form and exponentiates it before multiplying the similarities.",
  "source": {
    "title": "Official implementation",
    "url": "https://github.com/openai/CLIP/blob/main/clip/model.py"
  }
}
```

```forgetcode
{
  "type": "formula",
  "text": "sᵢⱼ = exp(t) · (uᵢ · vⱼ)",
  "caption": "A larger scale makes the softmax distribution sharper. In CLIP, t is learned; our example chooses a scale of 2 for readability."
}
```

Read one row as a multiple-choice question: “Which caption belongs to this image?” Softmax converts its logits into a distribution. If the correct caption gets probability 0.8, its negative log-probability is about 0.223. At probability 0.1, the penalty is about 2.303. Confident wrong choices cost more.

```forgetcode
{
  "type": "formula",
  "text": "Limage→text = −(1/N) Σᵢ log softmax(Sᵢ,:)ᵢ",
  "caption": "Compute the penalty for the matched caption in each row, then average across the batch."
}
```

## Watch the loss take shape

These are hand-chosen encoder outputs for three pairs, not a pretrained CLIP model. Press Play to follow normalization, pairwise scores, probabilities, and both directional losses. Click any line to pause and inspect the numbers Python actually produced.

```forgetcode
{
  "type": "player",
  "lesson": "clip-loss",
  "title": "Contrastive CLIP loss · interactive Python"
}
```

## Ask the question in both directions

Now reverse the question: given a caption, which image belongs to it? Transposing the logits lets us use the same cross-entropy call in the other direction. The two losses can differ because their softmax denominators are different. The final objective averages them.

```forgetcode
{
  "type": "formula",
  "text": "LCLIP = ½ (Limage→text + Ltext→image)",
  "caption": "One matrix of scores, two directions of classification."
}
```

```forgetcode
{
  "type": "callout",
  "title": "A useful detail in PyTorch",
  "text": "Pass **logits**, not softmax probabilities, into `F.cross_entropy`. The separate `image_probabilities` line is there to inspect the distribution. It is not an input to the loss."
}
```

## Change one thing

Try changing the illustrative scale from 2 to 10. Run the edited code in Visualizer and compare the probabilities and final loss. A sharper distribution helps when the ordering is right, but it can amplify a wrong preference. Editing the tutorial disables its authored explanation while preserving execution and inspection.

The diagonal is correct because the batch is aligned: image 0 matches caption 0, and so on. If you rearrange captions, the targets must track the new pairing. A visually similar off-diagonal item can also be a meaningful match in the real world, even though this batch objective treats it as a competitor.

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
