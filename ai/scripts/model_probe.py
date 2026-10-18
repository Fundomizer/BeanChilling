"""Probe (M-001): are other image models better than ResNet-18 for this task? Asked for
by the research adviser (2026-10-06). Same photos, crop (leaf box + 8% margin, grey-
padded 224 square), gray-world + CLAHE and frozen-feature probes as crop_probe.py /
backbone_probe.py; only the model that turns a photo into numbers changes.

Candidates (from the literature review in the write-up, section 3.17):
  resnet18         torchvision ImageNet ResNet-18 (the paper's model; reference)
  efficientnet_b0  torchvision ImageNet  } CNN families most often compared in
  mobilenet_v3_l   torchvision ImageNet  } coffee-leaf papers
  convnext_tiny    torchvision ImageNet  }
  dinov2_s14       DINOv2 ViT-S/14 (self-supervised, 142M images; most robust backbone
                   in a 2026 lab-to-field plant benchmark)
  dinov2_b14       DINOv2 ViT-B/14
  clip_b16         OpenAI CLIP ViT-B/16 (image-text)
  bioclip          BioCLIP ViT-B/16 (CLIP trained on 10M images across the tree of life)
BioCLIP is also run ZERO-SHOT: it names the species from text alone (Coffea arabica vs
Coffea canephora) without ever training on our photos, so it cannot learn our phone/day
shortcuts. Prompts fixed in advance (ZS_PROMPTS); a class's text embedding is the mean
over its prompts.

Decided BEFORE running.
  * A model goes on to real training only if its leave-one-phone-out probe score is
    >= ResNet-18's + 0.05. (Eight candidates: the best of eight is flattered by chance,
    so "not clearly worse" is not enough here.)
  * Zero-shot BioCLIP is worth pursuing only if its balanced accuracy is >= 0.60 on
    EACH of XR / 12 mini / 15.
Also reported: leaf, session and day scores, parameters, CPU milliseconds per photo
(the backend runs on a CPU server).

Usage: python scripts/model_probe.py   (writes experiments/model_probe/)
"""
import json
import time
from pathlib import Path

import numpy as np
import torch
from torchvision import models

import crop_probe as cp
import preprocess_probe as pp

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "model_probe"
DEV = pp.DEVICE
IMNET = ([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
CLIPN = ([0.48145466, 0.4578275, 0.40821073], [0.26862954, 0.26130258, 0.27577711])
ZS_PROMPTS = {
    "arabica": ["a photo of Coffea arabica.", "a photo of Arabica coffee leaf.",
                "a photo of Plantae Tracheophyta Magnoliopsida Gentianales Rubiaceae Coffea arabica."],
    "robusta": ["a photo of Coffea canephora.", "a photo of Robusta coffee leaf.",
                "a photo of Plantae Tracheophyta Magnoliopsida Gentianales Rubiaceae Coffea canephora."],
}


def torchvision_model(name):
    if name == "resnet18":
        m = models.resnet18(weights=models.ResNet18_Weights.DEFAULT); m.fc = torch.nn.Identity()
    elif name == "efficientnet_b0":
        m = models.efficientnet_b0(weights=models.EfficientNet_B0_Weights.DEFAULT); m.classifier = torch.nn.Identity()
    elif name == "mobilenet_v3_l":
        m = models.mobilenet_v3_large(weights=models.MobileNet_V3_Large_Weights.DEFAULT); m.classifier = torch.nn.Identity()
    elif name == "convnext_tiny":
        m = models.convnext_tiny(weights=models.ConvNeXt_Tiny_Weights.DEFAULT); m.classifier[2] = torch.nn.Identity()
    return m, IMNET


def load(name):
    """(image model returning one feature vector per photo, (mean, std), open_clip extras or None)"""
    if name in ("resnet18", "efficientnet_b0", "mobilenet_v3_l", "convnext_tiny"):
        m, norm = torchvision_model(name)
        return m, norm, None
    if name.startswith("dinov2"):
        import timm
        arch = {"dinov2_s14": "vit_small_patch14_dinov2.lvd142m", "dinov2_b14": "vit_base_patch14_dinov2.lvd142m"}[name]
        return timm.create_model(arch, pretrained=True, num_classes=0, img_size=224), IMNET, None
    import open_clip
    spec = {"clip_b16": ("ViT-B-16", "openai"), "bioclip": ("hf-hub:imageomics/bioclip", None)}[name]
    m, _, _ = open_clip.create_model_and_transforms(spec[0], pretrained=spec[1]) if spec[1] else \
        open_clip.create_model_and_transforms(spec[0])
    tok = open_clip.get_tokenizer(spec[0])
    return m, CLIPN, (m, tok)


@torch.no_grad()
def embed(m, norm, imgs, clip=False, device=DEV):
    mean, std = (torch.tensor(v).view(1, 3, 1, 1) for v in norm)
    out = []
    for i in range(0, len(imgs), 64):
        x = ((torch.from_numpy(imgs[i:i + 64]).permute(0, 3, 1, 2) - mean) / std).to(device)
        f = m.encode_image(x) if clip else m(x)
        out.append(f.float().cpu())
    return torch.cat(out).numpy()


def cpu_ms_per_photo(m, norm, imgs, clip):
    m = m.to("cpu")
    embed(m, norm, imgs[:4], clip, "cpu")  # warm-up
    t = time.time()
    embed(m, norm, imgs[:32], clip, "cpu")
    return round((time.time() - t) / 32 * 1000, 1)


@torch.no_grad()
def zero_shot(model, tok, E, rows):
    feats = torch.from_numpy(E)
    feats = feats / feats.norm(dim=-1, keepdim=True)
    text = []
    for cls in ("arabica", "robusta"):
        t = model.encode_text(tok(ZS_PROMPTS[cls]).to(DEV)).float().cpu()
        t = t / t.norm(dim=-1, keepdim=True)
        text.append(t.mean(0) / t.mean(0).norm())
    pred = (feats @ torch.stack(text).T).argmax(1).numpy()
    y = np.array([int(r["class"] == "robusta") for r in rows])
    phone = np.array([r["phone"] for r in rows])
    per = {h: pp.bal_acc(pred[phone == h], y[phone == h]) for h in ("XR", "12mini", "15")}
    return {"per_phone": per, "all": pp.bal_acc(pred, y), "pred_robusta": float(pred.mean())}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    rows, dropped = cp.attach_boxes(pp.load_rows())
    crops, regions = zip(*(cp.leaf_crop(r["path"], r["box"]) for r in rows))
    norm_fn = pp.compose(pp.gray_world, pp.clahe)
    imgs = np.stack([cp.leaf_only(norm_fn, reg)(x) for x, reg in zip(crops, regions)]).astype(np.float32)
    print(f"{len(rows)} photos (vivo excluded; dropped {dict(dropped)}); loaded in {time.time() - t0:.0f}s")

    results, zs = [], None
    for name in ("resnet18", "efficientnet_b0", "mobilenet_v3_l", "convnext_tiny", "dinov2_s14", "dinov2_b14",
                 "clip_b16", "bioclip"):
        t = time.time()
        m, norm, clip = load(name)
        m = m.eval().to(DEV)
        E = embed(m, norm, imgs, clip is not None)
        res = {"model": name, "params_m": round(sum(p.numel() for p in (m.visual if clip else m).parameters()) / 1e6, 1),
               "dim": int(E.shape[1]), **pp.run_probes(E, rows)}
        if name == "bioclip":
            zs = zero_shot(m, clip[1], E, rows)
        res["cpu_ms_per_photo"] = cpu_ms_per_photo(m.visual if clip else m, norm, imgs, False) if clip else \
            cpu_ms_per_photo(m, norm, imgs, False)
        res["seconds"] = round(time.time() - t, 1)
        results.append(res)
        print(f"{name:<16} {res['params_m']:>6}M  session {res['session']:.3f}  day {res['day']:.3f}  leaf {res['leaf']:.3f}  "
              f"lopo {res['lopo']:.3f} {({k: round(v, 3) for k, v in res['lopo_per_phone'].items()})}  "
              f"CPU {res['cpu_ms_per_photo']} ms/photo", flush=True)
        del m
        torch.cuda.empty_cache()

    ref = results[0]["lopo"]
    for r in results[1:]:
        r["advances"] = r["lopo"] >= ref + 0.05
    zs["worth_pursuing"] = all(v >= 0.60 for v in zs["per_phone"].values())
    print(f"\nadvance to real training (lopo >= {ref + 0.05:.3f}): {[r['model'] for r in results[1:] if r['advances']] or 'none'}")
    print(f"BioCLIP zero-shot: {({k: round(v, 3) for k, v in zs['per_phone'].items()})}, predicts Robusta "
          f"{zs['pred_robusta']:.0%} -> {'worth pursuing' if zs['worth_pursuing'] else 'not worth pursuing'} (pre-declared rule)")
    json.dump({"results": results, "zero_shot_bioclip": zs, "prompts": ZS_PROMPTS, "n": len(rows)},
              open(OUT / "results.json", "w"), indent=2)
    print(f"done in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
