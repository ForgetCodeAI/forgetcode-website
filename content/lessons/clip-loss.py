import torch
import torch.nn.functional as F

# Illustrative encoder outputs, not pretrained CLIP.
image_features = torch.tensor([[1., 0.], [0., 1.], [1., 1.]])
text_features = torch.tensor([[1., .1], [.1, 1.], [1., .8]])
image_vectors = F.normalize(image_features, dim=1)
text_vectors = F.normalize(text_features, dim=1)

similarity = image_vectors @ text_vectors.T
logit_scale = torch.tensor(2.).log()  # illustrative scale
logits = logit_scale.exp() * similarity
labels = torch.arange(len(image_vectors))
image_probabilities = logits.softmax(dim=1)

loss_image = F.cross_entropy(logits, labels)
loss_text = F.cross_entropy(logits.T, labels)
loss = (loss_image + loss_text) / 2
print("Image to text:", loss_image.item())
print("Text to image:", loss_text.item())
print("CLIP loss:", loss.item())
