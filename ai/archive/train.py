"""Trains a 2-class (Arabica / Robusta) coffee leaf classifier via transfer
learning on a pretrained ResNet-18: all layers are frozen except the
replaced final layer. Reads data/arabica/ and data/robusta/ (built by
scripts/prepare_data.py), does an 80/20 stratified train/validation split,
prints validation accuracy, and saves a checkpoint bundle to
coffee_classifier.pt: state_dict plus class_names, input preprocessing
(image_size / normalize_mean / normalize_std), and a validated flag +
free-text notes. Bundling this metadata alongside the weights (rather than
saving a bare state_dict) is what lets the backend's classifier service
load any future retrained checkpoint without matching hardcoded constants
across two codebases -- swapping in a better model later is "replace this
file," not "update the serving code too."

data/arabica/ (JMuBEN2, Kenya) and data/robusta/ (RoCoLe, Ecuador) are both
real-world field photos, chosen specifically to avoid the photography-setup
shortcut a studio-background arabica dataset created -- see
scripts/prepare_data.py's module docstring. A weighted sampler still evens
out the two classes' counts (791 robusta vs ~800 arabica, close enough that
this mostly matters for reproducibility, not correction of a real skew).

After the normal validation split, the trained model is also evaluated on
holdout_bracol/ -- healthy arabica leaves from BRACOL (white studio
background), never trained on. This checks whether the model recognizes
arabica leaves shot under a photography setup it has never seen, which a
held-out split of JMuBEN2 itself could not tell us.
"""
import torch
from PIL import Image
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split
from torch import nn, optim
from torch.utils.data import DataLoader, Dataset, Subset, WeightedRandomSampler
from torchvision import datasets, models, transforms
from pathlib import Path

SEED = 42
DATA_DIR = "data"
HOLDOUT_DIR = Path("holdout_bracol")
BATCH_SIZE = 16
EPOCHS = 15
LEARNING_RATE = 1e-3
MODEL_PATH = "coffee_classifier.pt"
IMAGE_SIZE = 224

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

train_transform = transforms.Compose([
    transforms.RandomResizedCrop(IMAGE_SIZE, scale=(0.8, 1.0)),
    transforms.RandomHorizontalFlip(),
    transforms.ToTensor(),
    transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
])

eval_transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(IMAGE_SIZE),
    transforms.ToTensor(),
    transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
])


def build_datasets():
    # Two ImageFolder instances over the same directory so train and val
    # subsets can use different transforms (augmentation only on train).
    train_full = datasets.ImageFolder(DATA_DIR, transform=train_transform)
    eval_full = datasets.ImageFolder(DATA_DIR, transform=eval_transform)

    targets = [label for _, label in train_full.samples]
    train_idx, val_idx = train_test_split(
        range(len(targets)),
        test_size=0.2,
        stratify=targets,
        random_state=SEED,
    )

    train_set = Subset(train_full, train_idx)
    val_set = Subset(eval_full, val_idx)
    return train_set, val_set, train_full.classes, [targets[i] for i in train_idx]


def build_train_loader(train_set, train_targets):
    # Inverse-frequency weighting so the minority class (arabica, ~144
    # images vs robusta's ~791) is sampled about as often as the majority
    # one, rather than the model mostly seeing robusta.
    class_counts = [train_targets.count(c) for c in set(train_targets)]
    class_weights = [1.0 / c for c in class_counts]
    sample_weights = [class_weights[label] for label in train_targets]
    sampler = WeightedRandomSampler(sample_weights, len(sample_weights), replacement=True)
    return DataLoader(train_set, batch_size=BATCH_SIZE, sampler=sampler)


class FlatImageDataset(Dataset):
    """All images in a directory, no class subfolders -- every image shares
    the same true label (used for the BRACOL arabica holdout check)."""

    def __init__(self, directory: Path, label: int, transform):
        self.paths = sorted(directory.glob("*.jpg"))
        self.label = label
        self.transform = transform

    def __len__(self):
        return len(self.paths)

    def __getitem__(self, idx):
        img = Image.open(self.paths[idx]).convert("RGB")
        return self.transform(img), self.label


def build_model(num_classes: int, device: torch.device) -> nn.Module:
    model = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
    for param in model.parameters():
        param.requires_grad = False
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    return model.to(device)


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
def evaluate(model, val_set, class_names, device):
    model.eval()
    loader = DataLoader(val_set, batch_size=BATCH_SIZE)
    all_preds, all_labels = [], []
    for images, labels in loader:
        images = images.to(device)
        outputs = model(images)
        preds = outputs.argmax(dim=1).cpu()
        all_preds.extend(preds.tolist())
        all_labels.extend(labels.tolist())

    accuracy = accuracy_score(all_labels, all_preds)
    print(f"\nValidation accuracy: {accuracy:.4f} ({len(all_labels)} images)")
    print(classification_report(all_labels, all_preds, target_names=class_names))
    return accuracy


@torch.no_grad()
def evaluate_holdout(model, class_names, device):
    if not HOLDOUT_DIR.exists():
        return None
    arabica_idx = class_names.index("arabica")
    holdout_set = FlatImageDataset(HOLDOUT_DIR, label=arabica_idx, transform=eval_transform)
    if len(holdout_set) == 0:
        return None

    model.eval()
    loader = DataLoader(holdout_set, batch_size=BATCH_SIZE)
    correct = total = 0
    for images, labels in loader:
        images = images.to(device)
        preds = model(images).argmax(dim=1).cpu()
        correct += (preds == labels).sum().item()
        total += labels.size(0)

    accuracy = correct / total
    print(f"\nBRACOL holdout (unseen photography setup, all arabica): "
          f"{correct}/{total} correctly recognized as arabica ({accuracy:.4f})")
    return accuracy


def main():
    torch.manual_seed(SEED)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"using device: {device}")

    train_set, val_set, class_names, train_targets = build_datasets()
    print(f"classes: {class_names}")
    print(f"train: {len(train_set)} images, val: {len(val_set)} images")

    train_loader = build_train_loader(train_set, train_targets)
    model = build_model(len(class_names), device)

    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.fc.parameters(), lr=LEARNING_RATE)

    for epoch in range(1, EPOCHS + 1):
        loss = train_one_epoch(model, train_loader, criterion, optimizer, device)
        print(f"epoch {epoch}/{EPOCHS} - train loss: {loss:.4f}")

    val_accuracy = evaluate(model, val_set, class_names, device)
    holdout_accuracy = evaluate_holdout(model, class_names, device)

    notes = (
        f"Trained on RoCoLe (robusta, Ecuador field photos) + a JMuBEN2 "
        f"sample (arabica, Kenya field photos). Validation accuracy "
        f"{val_accuracy:.4f}, but only {holdout_accuracy:.4f} on the BRACOL "
        f"holdout (arabica leaves photographed under a different, unseen "
        f"setup) -- evidence the model has learned to tell the two source "
        f"datasets apart rather than genuine leaf morphology. NOT validated "
        f"for real-world use; do not treat predictions as reliable until "
        f"retrained on labeled photos from a single consistent source."
        if holdout_accuracy is not None
        else f"Validation accuracy {val_accuracy:.4f}. No holdout set was "
             f"available for this run -- cross-domain generalization unknown."
    )

    checkpoint = {
        "state_dict": model.state_dict(),
        "class_names": class_names,
        "image_size": IMAGE_SIZE,
        "normalize_mean": IMAGENET_MEAN,
        "normalize_std": IMAGENET_STD,
        "validated": False,
        "val_accuracy": val_accuracy,
        "holdout_accuracy": holdout_accuracy,
        "notes": notes,
    }
    torch.save(checkpoint, MODEL_PATH)
    print(f"saved model checkpoint to {MODEL_PATH}")


if __name__ == "__main__":
    main()
