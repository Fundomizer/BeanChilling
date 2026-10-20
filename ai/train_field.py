"""Trains the 2-class (Arabica / Robusta) coffee leaf classifier on the
on-site SAMCIS/Domolpos reshoot photos (data_field_v2/), as opposed to
train.py's pipeline over the public RoCoLe/JMuBEN2 datasets (data/).

Same architecture and preprocessing as train.py (frozen ResNet-18 backbone,
only the final layer trained), but a different validation strategy: with
only 100 images total (50/50), a single 80/20 split would leave just 10
images per class in validation -- one misclassification swings accuracy by
10 points. Stratified 5-fold cross-validation instead trains 5 independent
models and reports the mean/std accuracy across folds, which is far less
noisy than any single split. After CV, one final model is trained on all
100 images (no holdout) and saved as the deployable checkpoint -- the CV
score is what's reported in its notes, since the final model itself has no
held-out data to score.
"""
import copy

import torch
from sklearn.metrics import accuracy_score
from sklearn.model_selection import StratifiedKFold
from torch import nn, optim
from torch.utils.data import DataLoader, Subset, WeightedRandomSampler
from torchvision import datasets, models, transforms

SEED = 42
DATA_DIR = "data_field_v2"
BATCH_SIZE = 16
EPOCHS = 15
LEARNING_RATE = 1e-3
MODEL_PATH = "coffee_classifier_field.pt"
IMAGE_SIZE = 224
N_FOLDS = 5

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

train_transform = transforms.Compose([
    transforms.RandomResizedCrop(IMAGE_SIZE, scale=(0.8, 1.0)),
    transforms.RandomHorizontalFlip(),
    transforms.ColorJitter(brightness=0.3, contrast=0.3, saturation=0.2),
    transforms.ToTensor(),
    transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
])

eval_transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(IMAGE_SIZE),
    transforms.ToTensor(),
    transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
])


def build_model(num_classes: int, device: torch.device) -> nn.Module:
    model = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
    for param in model.parameters():
        param.requires_grad = False
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    return model.to(device)


def build_train_loader(train_set, train_targets):
    class_counts = [train_targets.count(c) for c in set(train_targets)]
    class_weights = [1.0 / c for c in class_counts]
    sample_weights = [class_weights[label] for label in train_targets]
    sampler = WeightedRandomSampler(sample_weights, len(sample_weights), replacement=True)
    return DataLoader(train_set, batch_size=BATCH_SIZE, sampler=sampler)


def train_one_epoch(model, loader, criterion, optimizer, device):
    model.train()
    running_loss = 0.0
    for images, labels in loader:
        images, labels = images.to(device), labels.to(device)
        optimizer.zero_grad()
        outputs = model(images)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()
        running_loss += loss.item() * images.size(0)
    return running_loss / len(loader.dataset)


@torch.no_grad()
def evaluate(model, loader, device):
    model.eval()
    all_preds, all_labels = [], []
    for images, labels in loader:
        images = images.to(device)
        preds = model(images).argmax(dim=1).cpu()
        all_preds.extend(preds.tolist())
        all_labels.extend(labels.tolist())
    return accuracy_score(all_labels, all_preds)


def run_fold(train_full, eval_full, train_idx, val_idx, class_names, device):
    train_targets = [train_full.samples[i][1] for i in train_idx]
    train_set = Subset(train_full, train_idx)
    val_set = Subset(eval_full, val_idx)

    train_loader = build_train_loader(train_set, train_targets)
    val_loader = DataLoader(val_set, batch_size=BATCH_SIZE)

    model = build_model(len(class_names), device)
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.fc.parameters(), lr=LEARNING_RATE)

    for _ in range(EPOCHS):
        train_one_epoch(model, train_loader, criterion, optimizer, device)

    return evaluate(model, val_loader, device)


def cross_validate(device):
    train_full = datasets.ImageFolder(DATA_DIR, transform=train_transform)
    eval_full = datasets.ImageFolder(DATA_DIR, transform=eval_transform)
    class_names = train_full.classes
    targets = [label for _, label in train_full.samples]

    skf = StratifiedKFold(n_splits=N_FOLDS, shuffle=True, random_state=SEED)
    fold_accuracies = []
    for fold, (train_idx, val_idx) in enumerate(skf.split(range(len(targets)), targets), start=1):
        acc = run_fold(train_full, eval_full, train_idx, val_idx, class_names, device)
        print(f"fold {fold}/{N_FOLDS}: validation accuracy {acc:.4f} ({len(val_idx)} images)")
        fold_accuracies.append(acc)

    mean_acc = sum(fold_accuracies) / len(fold_accuracies)
    std_acc = (sum((a - mean_acc) ** 2 for a in fold_accuracies) / len(fold_accuracies)) ** 0.5
    print(f"\n{N_FOLDS}-fold CV accuracy: {mean_acc:.4f} +/- {std_acc:.4f}")
    return mean_acc, std_acc, class_names


def train_final_model(class_names, device):
    full_train_view = datasets.ImageFolder(DATA_DIR, transform=train_transform)
    targets = [label for _, label in full_train_view.samples]

    train_loader = build_train_loader(full_train_view, targets)
    model = build_model(len(class_names), device)
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.fc.parameters(), lr=LEARNING_RATE)

    for epoch in range(1, EPOCHS + 1):
        loss = train_one_epoch(model, train_loader, criterion, optimizer, device)
        print(f"final model epoch {epoch}/{EPOCHS} - train loss: {loss:.4f}")

    return model


def main():
    torch.manual_seed(SEED)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"using device: {device}")

    mean_acc, std_acc, class_names = cross_validate(device)

    print("\ntraining final model on all data_field_v2 images...")
    final_model = train_final_model(class_names, device)

    notes = (
        f"Trained on {DATA_DIR} -- 50 Arabica / 50 Robusta on-site SAMCIS/Domolpos "
        f"photos (a reshoot after the first on-site batch was found to have three "
        f"confounds: JPG-vs-HEIC format split, a hand visible in most Robusta photos "
        f"but few Arabica ones, and a systematic brightness/framing difference between "
        f"batches). This reshoot batch was re-checked with "
        f"scripts/diagnose_domain_gap.py-style trivial color features before training: "
        f"63% accuracy from color statistics alone (vs. 98.6% on the pre-reshoot batch, "
        f"~50% being chance for a balanced 2-class problem) -- no strong shortcut "
        f"detected. {N_FOLDS}-fold cross-validation accuracy: {mean_acc:.4f} +/- "
        f"{std_acc:.4f} (10 images per class per fold -- still a small validation set, "
        f"interpret with caution). NOT marked validated: no third-party holdout set "
        f"exists yet to check generalization to a photo source/setup this model has "
        f"never seen (the way holdout_bracol/ checks train.py's model), and 100 total "
        f"training images is a small pilot dataset for a thesis-defensible claim of "
        f"real-world reliability."
    )

    checkpoint = {
        "state_dict": final_model.state_dict(),
        "class_names": class_names,
        "image_size": IMAGE_SIZE,
        "normalize_mean": IMAGENET_MEAN,
        "normalize_std": IMAGENET_STD,
        "validated": False,
        "cv_accuracy_mean": mean_acc,
        "cv_accuracy_std": std_acc,
        "notes": notes,
    }
    torch.save(checkpoint, MODEL_PATH)
    print(f"\nsaved model checkpoint to {MODEL_PATH}")


if __name__ == "__main__":
    main()
