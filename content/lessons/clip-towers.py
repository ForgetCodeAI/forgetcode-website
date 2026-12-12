import torch
import torch.nn.functional as F

# Tiny stand-ins for image and text features.
image_inputs = torch.eye(3)
text_inputs = torch.tensor([[1., 0., 0., 0.],
                            [0., 1., 0., 0.],
                            [0., 0., 1., 1.]])
image_projection = torch.tensor([[1., 0.],
                                 [0., 1.], [1., 1.]])
text_projection = torch.tensor([[1., .1], [.1, 1.],
                                [.5, .4], [.5, .4]])

image_features = image_inputs @ image_projection
text_features = text_inputs @ text_projection
image_vectors = F.normalize(image_features, dim=1)
text_vectors = F.normalize(text_features, dim=1)
similarity = image_vectors @ text_vectors.T
print(similarity)
