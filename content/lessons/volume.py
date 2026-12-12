import torch

values = torch.arange(24)
volume = values.reshape(2, 3, 4)
row = volume[1, 1]
every_other = volume[:, :, ::2]
transposed = volume.transpose(1, 2)
print(transposed)
