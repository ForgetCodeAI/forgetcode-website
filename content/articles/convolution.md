---
{
  "id": "convolution",
  "kind": "notebook",
  "title": "Convolution, one window at a time.",
  "subtitle": "Inspect a small image, a 2 × 2 kernel, and the feature maps they produce.",
  "eyebrow": "PYTORCH / CONVOLUTION",
  "minutes": 4
}
---

Start with a 5 × 5 image containing the numbers 0 through 24. The kernel compares the top-left and bottom-right values in each window. Step through the convolution to inspect the resulting feature map, then follow it through ReLU and pooling.

```forgetcode
{
  "type": "player",
  "sample": "network",
  "title": "Convolution and activations"
}
```

```forgetcode
{
  "type": "callout",
  "title": "Try a different kernel",
  "text": "Change the kernel values, then run the code again. Compare `features`, `activated`, and `pooled` in Visualizer. The numbers and shapes come from the execution of your edited code."
}
```
