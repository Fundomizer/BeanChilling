"""ResNet-18 starting weights. Both are the paper's architecture (torchvision resnet18);
only the weights differ.

  imagenet   torchvision's ImageNet weights (everything up to T-004)
  plantnet   PlantNet-300K weights (Garcin et al., NeurIPS 2021): ResNet-18 trained on
             ~300K phone photos of 1,081 plant species, ImageNet normalisation.
             File: models/plantnet300k/resnet18_weights_best_acc.tar (from the
             PlantNet-300K GitHub's pretrained-models link).
"""
from pathlib import Path

import torch
from torchvision import models

HERE = Path(__file__).resolve().parent.parent
PLANTNET = HERE / "models" / "plantnet300k" / "resnet18_weights_best_acc.tar"


def resnet18(weights="imagenet"):
    """ResNet-18 with its original classifier still attached (callers replace fc)."""
    if weights == "imagenet":
        return models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
    if weights == "plantnet":
        m = models.resnet18(num_classes=1081)
        m.load_state_dict(torch.load(PLANTNET, map_location="cpu", weights_only=False)["model"])
        return m
    raise ValueError(weights)
