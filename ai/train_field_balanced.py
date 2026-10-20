"""Trains the Arabica/Robusta classifier on data_field_balanced/ -- every
on-site photo from data_field_days/ *except* Apple iPhone 16 Pro Max's, the
one phone that (as of this run) still hasn't shot both varieties. Everything
else here shot at least a handful of each after the mid-project correction
(scripts/audit_bias.py found the original multi-phone batch had each phone
shooting only one variety -- a shortcut so strong the model scored *worse*
than chance on a held-out phone, p=1.0 against 200 label-shuffles).

Same architecture as train_field.py (frozen ResNet-18 backbone, linear head),
but two cross-validations instead of one, because audit_bias.py already
showed the two disagree sharply on this kind of data:

  - "random CV" (ordinary StratifiedKFold): the number a naive re-run of
    train_field.py's own methodology would report. A fold can put photos
    from the same phone in both train and validation, so it can look good
    for the wrong reason -- exactly what happened before the fix.
  - "leave-one-camera-out CV" (a manual per-group split, 4 groups -- vivo
    V40 and V2032 merged, matching audit_bias.py, since V2032 alone is only
    14 photos): each fold trains on every phone but one and tests on that
    phone alone, scored with balanced accuracy since a held-out phone's two
    classes aren't evenly sized. This is the number that actually stood at
    chance (0.499) in the post-fix audit, so it is reported as the headline
    figure, not random CV.

The final deployable model is still trained on every included image, same as
train_field.py -- there is no held-out set for it to be scored on; the CV
numbers above are the only accuracy evidence that travels with it.
"""
from collections import Counter

import torch
from sklearn.metrics import accuracy_score, balanced_accuracy_score
from sklearn.model_selection import StratifiedKFold
from torch import nn, optim
from torch.utils.data import DataLoader, Subset, WeightedRandomSampler
from torchvision import datasets, models, transforms

SEED = 42
DATA_DIR = "data_field_balanced"
BATCH_SIZE = 16
EPOCHS = 15
LEARNING_RATE = 1e-3
MODEL_PATH = "coffee_classifier_balanced.pt"
IMAGE_SIZE = 224
N_RANDOM_FOLDS = 5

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
def predict(model, loader, device):
    model.eval()
    all_preds, all_labels = [], []
    for images, labels in loader:
        images = images.to(device)
        preds = model(images).argmax(dim=1).cpu()
        all_preds.extend(preds.tolist())
        all_labels.extend(labels.tolist())
    return all_preds, all_labels


def run_fold(train_full, eval_full, train_idx, val_idx, class_names, device, balanced=False):
    """`balanced=True` scores with balanced accuracy (mean per-class recall)
    instead of plain accuracy. A held-out camera group is not necessarily
    50/50 (Apple iPhone 12 mini's is 90 Arabica / 149 Robusta), so plain
    accuracy there would reward the majority class the way the phone shortcut
    itself used to -- the opposite of what this split exists to check. Plain
    accuracy is kept for the random-fold CV to match train_field.py's existing
    number."""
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

    preds, labels = predict(model, val_loader, device)
    return balanced_accuracy_score(labels, preds) if balanced else accuracy_score(labels, preds)


def camera_groups(samples, class_to_idx):
    """One group id per image, read from manifest.csv by matching each
    ImageFolder sample's filename -- vivo's two phone models merged into one
    group (see the module docstring)."""
    import csv
    manifest = {(r["class"], r["file"]): r["camera"] for r in csv.DictReader(open(f"{DATA_DIR}/manifest.csv", encoding="utf-8"))}
    idx_to_class = {v: k for k, v in class_to_idx.items()}
    groups = []
    for path, label in samples:
        filename = path.split("/")[-1].split("\\")[-1]
        camera = manifest[(idx_to_class[label], filename)]
        groups.append("vivo" if "vivo" in camera else camera)
    return groups


def cross_validate(device):
    train_full = datasets.ImageFolder(DATA_DIR, transform=train_transform)
    eval_full = datasets.ImageFolder(DATA_DIR, transform=eval_transform)
    class_names = train_full.classes
    targets = [label for _, label in train_full.samples]
    groups = camera_groups(train_full.samples, train_full.class_to_idx)
    print("camera groups:", Counter(groups))

    print(f"\n-- random {N_RANDOM_FOLDS}-fold CV (a fold can mix phones -- the number a naive re-run would report) --")
    skf = StratifiedKFold(n_splits=N_RANDOM_FOLDS, shuffle=True, random_state=SEED)
    random_accuracies = []
    for fold, (train_idx, val_idx) in enumerate(skf.split(range(len(targets)), targets), start=1):
        acc = run_fold(train_full, eval_full, train_idx, val_idx, class_names, device)
        print(f"  fold {fold}/{N_RANDOM_FOLDS}: {acc:.4f} ({len(val_idx)} images)")
        random_accuracies.append(acc)
    random_mean = sum(random_accuracies) / len(random_accuracies)
    random_std = (sum((a - random_mean) ** 2 for a in random_accuracies) / len(random_accuracies)) ** 0.5
    print(f"  random CV accuracy: {random_mean:.4f} +/- {random_std:.4f}")

    group_names = sorted(set(groups))
    n_groups = len(group_names)
    print(f"\n-- leave-one-camera-out CV ({n_groups} phone groups; each fold trains on every phone but one) --")
    # A manual per-group split, not StratifiedGroupKFold: with n_splits == the
    # number of groups that function only approximates one whole group per
    # fold, where this needs an exact guarantee -- and it matches
    # audit_bias.py's logo_predict exactly, so the two numbers are comparable.
    group_accuracies = []
    for held_out in group_names:
        val_idx = [i for i, g in enumerate(groups) if g == held_out]
        train_idx = [i for i, g in enumerate(groups) if g != held_out]
        acc = run_fold(train_full, eval_full, train_idx, val_idx, class_names, device, balanced=True)
        print(f"  held out {held_out}: {acc:.4f} balanced accuracy ({len(val_idx)} images)")
        group_accuracies.append(acc)
    group_mean = sum(group_accuracies) / len(group_accuracies)
    group_std = (sum((a - group_mean) ** 2 for a in group_accuracies) / len(group_accuracies)) ** 0.5
    print(f"  leave-one-camera-out CV accuracy: {group_mean:.4f} +/- {group_std:.4f}")

    return {
        "random_mean": random_mean, "random_std": random_std,
        "group_mean": group_mean, "group_std": group_std,
        "class_names": class_names,
    }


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

    cv = cross_validate(device)

    print(f"\ntraining final model on all {DATA_DIR} images...")
    final_model = train_final_model(cv["class_names"], device)

    notes = (
        f"Trained on {DATA_DIR} -- every on-site SAMCIS/Domolpos photo in "
        f"data_field_days/ except Apple iPhone 16 Pro Max's (57 Arabica-only "
        f"photos; that phone had not yet shot Robusta as of this training run, "
        f"so its photos were left out rather than left in as a one-sided class "
        f"cue). Reported here: random {N_RANDOM_FOLDS}-fold CV accuracy "
        f"{cv['random_mean']:.4f} +/- {cv['random_std']:.4f}, and the honest "
        f"number, leave-one-camera-out balanced accuracy {cv['group_mean']:.4f} +/- "
        f"{cv['group_std']:.4f} (4 phone groups, vivo's two models merged; each "
        f"fold tests on a phone excluded from training entirely). A prior batch "
        f"of these same on-site photos was audited (scripts/audit_bias.py) and "
        f"found each phone had shot only one variety -- a shortcut so strong the "
        f"model scored worse than chance on a held-out phone (leave-phone-out "
        f"0.291, permutation p=1.0). Phones were reassigned to shoot both "
        f"varieties and the shortcut was gone on re-audit (leave-phone-out "
        f"0.499, chance), but that also means no leaf-reading signal was "
        f"demonstrated across phones the model hasn't seen -- interpret the "
        f"leave-one-camera-out number above accordingly, and prefer it over the "
        f"random-fold number, which can still look better for the same reason "
        f"the original multi-phone data did. NOT marked validated."
    )

    checkpoint = {
        "state_dict": final_model.state_dict(),
        "class_names": cv["class_names"],
        "image_size": IMAGE_SIZE,
        "normalize_mean": IMAGENET_MEAN,
        "normalize_std": IMAGENET_STD,
        "validated": False,
        "cv_accuracy_mean": cv["random_mean"],
        "cv_accuracy_std": cv["random_std"],
        "leave_one_camera_out_balanced_accuracy_mean": cv["group_mean"],
        "leave_one_camera_out_balanced_accuracy_std": cv["group_std"],
        "notes": notes,
    }
    torch.save(checkpoint, MODEL_PATH)
    print(f"\nsaved model checkpoint to {MODEL_PATH}")


if __name__ == "__main__":
    main()
