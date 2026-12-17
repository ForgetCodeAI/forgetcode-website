# Five-minute lab: Which checkpoint should ship?

**Goal:** Diagnose a validation-loss average that gives the wrong checkpoint.
No notebook setup or training run needed. Use unweighted cross-entropy, the
same validation examples for both checkpoints, and lower loss as the only
selection criterion.

Each target should have one vote. Your evaluation log shows:

| Batch | Valid targets | Checkpoint A mean | Checkpoint B mean |
|---|---:|---:|---:|
| Full batch | 20 | 0.30 | 0.50 |
| Mostly padding | 2 | 1.00 | 0.50 |

## Predict before checking

1. If you average the two logged means, which checkpoint wins?
2. Convert each mean to a sum using its valid-target count. Add the sums and
   divide by the total number of valid targets. Which checkpoint wins now?
3. Imagine the first batch had been logged as two 10-target batches with the
   same mean. Should this change which checkpoint you ship? Does it change
   either average?

## Check in the browser

Open the [validation loss auditor](https://forgetcode.com/learn/pytorch-validation-loss-auditor/).
Replace the input with these rows, then choose **Compare checkpoints**.

```csv
20,0.30,0.50
2,1.00,0.50
```

For question 3, replace the first line with two identical lines:
`10,0.30,0.50`. Compare again.

## Answer key

1. **B.** Giving each batch one vote produces A = 0.65 and B = 0.50.
2. **A.** There are 22 valid targets. A sums to 20 × 0.30 + 2 × 1.00 = 8.00,
   so its mean is 8/22 ≈ **0.3636**. B sums to 11.00, so its mean is **0.50**.
3. The correct answer is still **A**. The sums and the valid-target count did not
   change. But the naive mean for A falls from 0.65 to about **0.5333**: it
   changes just because the log was split into different rows.

**Takeaway:** The quantity you report should not change when you divide the
same validation set into different-sized batches. In PyTorch, use
`reduction="sum"` for each batch, accumulate the valid-target counts, and
divide once at the end. If you use class weights, use the sum of applicable
weights instead of the count. With no valid targets, there is no mean to
report.
