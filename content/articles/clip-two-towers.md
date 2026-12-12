---
{
  "id": "clip-two-towers",
  "title": "Two towers. One shared space.",
  "subtitle": "How independently encoded images and text become comparable.",
  "eyebrow": "CLIP / REPRESENTATIONS",
  "minutes": 4,
  "kind": "notebook"
}
---

A photograph and a sentence arrive in different forms. A pixel array has no natural dot product with a sequence of word tokens. The first task is to turn both into vectors that can be compared.

```forgetcode
{
  "type": "paragraph",
  "text": "CLIP’s image encoder and text encoder process their inputs separately. Learned projections map their representations to a common embedding dimension. The loss ties the two paths together: it rewards the observed image–text pairings.",
  "source": {
    "title": "CLIP paper, §2.3",
    "url": "https://cdn.openai.com/papers/Learning_Transferable_Visual_Models_From_Natural_Language_Supervision.pdf"
  }
}
```

```forgetcode
{
  "type": "diagram",
  "kind": "towers",
  "caption": "Separate input paths, a common vector dimension, and one comparison. The towers do not share all their parameters."
}
```

## Same dimensions are only the beginning

Two vectors having the same length does not make them semantically aligned. The training objective must make their coordinates useful together. Think of the encoders as two translators learning a shared vocabulary of features.

In our small example, one input has three features and the other has four. Separate projection matrices map both to two dimensions. The numbers are chosen to make the corresponding pairs easy to inspect; they are not learned visual or language features.

```forgetcode
{
  "type": "player",
  "lesson": "clip-towers",
  "title": "Two-tower learning · interactive Python"
}
```

## What the little example leaves out

The matrices in this block stand in for much larger learned encoders and projections. They demonstrate compatible shapes and the comparison step, not the architecture or capabilities of a pretrained CLIP model. Normalizing each output makes its direction, rather than its magnitude, determine cosine similarity.

```forgetcode
{
  "type": "callout",
  "title": "The next question",
  "text": "How do the two paths learn to agree? Open **Contrastive loss** next. It takes the same kind of vectors, constructs all pairwise comparisons, and turns the observed matches into a loss."
}
```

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
