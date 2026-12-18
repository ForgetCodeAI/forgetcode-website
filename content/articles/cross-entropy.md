---
{
  "id": "cross-entropy",
  "kind": "article",
  "title": "Cross-entropy, one picture at a time.",
  "subtitle": "Two models get two out of three right. Which one would you rather trust?",
  "eyebrow": "MACHINE LEARNING / CLASSIFICATION",
  "minutes": 5
}
---

Imagine you’re training an app to sort pet photos into two albums: **Cat** and **Dog**. You’ve already labelled three photos yourself. These are the answers the app is supposed to learn.

```forgetcode
{"type":"diagram","kind":"ce-photos","caption":"The three pictures never change. Only the model’s predictions do."}
```

## Two models tie. Look at the mistake.

Both models put the first two photos in the right albums and the third in **Dog**. That's **2 out of 3** for both. But on that last photo, Model A gives Cat a real chance: **40%**. Model B gives it just **5%**. Model A’s wrong guess is close; Model B is sure of the wrong answer.

```forgetcode
{"type":"diagram","kind":"ce-tie","caption":"These bars show the two models’ predictions for the same striped cat. Each bar adds up to 100%."}
```

If all you record is right or wrong, those two mistakes look identical. During training you need a score that can tell whether the model is getting closer **before** it changes its top guess. Cross-entropy is one way to do that.

## 1. Find the number the model gave the right answer

Here are Model A’s predictions. Each row is one photo. The two numbers in the row are its guesses for Cat and Dog. **The real label tells you which column to read.** On the last row, the model picked Dog, but we read **Cat: 40%** because the photo is a cat.

```forgetcode
{"type":"diagram","kind":"ce-pick","caption":"Follow the highlighted cells from top to bottom: Cat → Dog → Cat. We are not taking the largest number in each row."}
```

## 2. Turn each picked number into a penalty

We want a small penalty when the model gave the real answer a good chance, and a larger penalty when it nearly ruled that answer out. The rule is: turn the percentage into a decimal, take its natural log, and change the sign. If you’re using a calculator, that’s the **ln** button. The result is zero at 100% and grows as the probability falls toward zero.

```forgetcode
{"type":"diagram","kind":"ce-cost","caption":"We calculate one penalty per photo, then average the three. The last photo costs the most because its true label got the least probability."}
```

Now make the same calculation for Model B. Giving the striped cat **5%** costs about **3.00** on that photo alone. Model B’s first two answers are stronger, but on these three photos that last mistake more than cancels out the gains: **Model A averages 0.55; Model B averages 1.03.** Lower is better. That’s information the accuracy tie couldn’t give us.

```forgetcode
{"type":"diagram","kind":"ce-compare","caption":"Same accuracy on these three photos, different losses. This is a comparison on this batch, not a verdict on every future photo."}
```

## Why use a log rather than another penalty?

Go back to the three probabilities we picked: **0.80, 0.60, 0.40**. Suppose we treat the three labels as independent once we know their photos. Then the model gives this exact set of answers a likelihood of **0.80 × 0.60 × 0.40 = 0.192**. Maximum-likelihood training wants to make that product as large as possible.

The log gives us a useful shortcut: the log of a product is the sum of the individual logs. So instead of multiplying a long chain of tiny numbers, we can add one score per photo. Changing the sign makes a bigger likelihood mean a **smaller** loss. Averaging gives us a per-photo score.

```forgetcode
{"type":"formula","text":"−ln(0.80 × 0.60 × 0.40) / 3 = [−ln(0.80) − ln(0.60) − ln(0.40)] / 3 ≈ 0.550","caption":"Two routes to the same answer: multiply first, or calculate each photo’s penalty and average."}
```

## Try it: improve without changing the top guess

The real label is Cat. Move its probability from **5% to 40%**. The model still guesses Dog, but its loss drops from about **3.00 to 0.92**. That’s the signal we were missing when we only counted correct guesses.

```forgetcode
{"type":"diagram","kind":"cross-entropy","caption":"Try both sides of 50%. The top guess changes, but the loss doesn’t jump."}
```

## Where the formula and the code meet

In the prediction table, the real Cat label acts like a mask: **[1, 0]** keeps Cat’s penalty and drops Dog’s. For a real Dog, **[0, 1]** does the opposite. More generally the target weights are called **p**, the model’s probabilities are **q**, and the formula **−Σ pᵢ ln(qᵢ)** just says: **weight each label’s penalty by its target weight, then add.** With an ordinary label, only one weight is 1, which is why we picked just one number per row.

## Run the same three rows in PyTorch

The labels `[0, 1, 0]` are the column numbers for **Cat, Dog, Cat**. The first calculation picks those cells and applies the penalty by hand. The second asks PyTorch for one loss per photo so we can compare them. In real training, pass the raw scores (logits) directly; PyTorch applies log-softmax internally. Here we use `prob.log()` to reconstruct a set of scores that produces our exact probability table.

```forgetcode
{
  "type": "code",
  "language": "python",
  "title": "PyTorch · the same three photos",
  "text": "import torch\nimport torch.nn.functional as F\n\n# One row per photo. Columns: Cat (0), Dog (1).\nprob = torch.tensor([\n    [0.80, 0.20],  # Ginger cat\n    [0.40, 0.60],  # Floppy-eared dog\n    [0.40, 0.60],  # Striped cat\n])\nlabels = torch.tensor([0, 1, 0])\n\npicked = prob[torch.arange(3), labels]\nmanual = -picked.log()\nprint(picked)   # [0.8000, 0.6000, 0.4000]\nprint(manual)   # [0.2231, 0.5108, 0.9163]\n\n# log(prob) recreates logits for this example.\nper_photo = F.cross_entropy(\n    prob.log(), labels, reduction=\"none\"\n)\ntorch.testing.assert_close(manual, per_photo)\nprint(per_photo.mean().item())  # ≈ 0.5501",
  "caption": "The square brackets pick one cell per row. PyTorch gives the same three penalties before we take the mean."
}
```

The next time you see cross-entropy, picture the three photos. **Find the probability on the real answer, turn it into a penalty, then average.**


## Optional: Same shape, wrong loss

A word tagger gives each token two scores, one for each class. The token labels are **0 and 1**. The raw logits below are shaped `[B, T, C]`: one sequence, two tokens, two classes.

```forgetcode
{"type": "diagram", "kind": "ce-token-axis", "caption": "The chosen scores are 4 and 1 in both cases. What changes is which score each one competes against."}
```

**The shape check passes because both axes have length 2.** For a rank-3 input with integer labels, PyTorch reads the class scores from axis 1. Pass `[B, T, C]` directly and the two tokens compete against each other. Move the class axis to position 1 so the **class scores for each token** compete instead.

```forgetcode
{"type": "code", "language": "python", "title": "PyTorch · keep the class axis straight", "text": "import torch\nimport torch.nn.functional as F\n\nlogits = torch.tensor([[[4., 0.], [3., 1.]]])  # [B, T, C]\nlabels = torch.tensor([[0, 1]])                # [B, T]\n\nwrong = F.cross_entropy(logits, labels)        # 0.313262\nright = F.cross_entropy(logits.transpose(1, 2), labels)  # 1.072539\nflat = F.cross_entropy(logits.reshape(-1, 2), labels.reshape(-1))\ntorch.testing.assert_close(right, flat)\nprint(f\"{wrong.item():.6f}, {right.item():.6f}\")", "caption": "Transposing to [B, C, T] and treating each token as a separate row give the same result."}
```

```forgetcode
{"type":"references","items":[{"title":"CrossEntropyLoss · PyTorch inputs, hard labels and soft targets","url":"https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html"}]}
```
