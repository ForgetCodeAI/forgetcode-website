---
{
  "id": "broadcasting",
  "kind": "notebook",
  "title": "Broadcasting and picking the top values.",
  "subtitle": "Add a bias across rows, turn scores into probabilities, and inspect top-k values and indices.",
  "eyebrow": "PYTORCH / BROADCASTING",
  "minutes": 4
}
---

A matrix with three rows and four columns meets a bias vector with four values. Follow the addition to see how the same bias applies to each row. Then inspect the row-wise softmax and the two highest values selected from each row.

```forgetcode
{
  "type": "player",
  "sample": "broadcast",
  "title": "Broadcasting and reductions"
}
```
