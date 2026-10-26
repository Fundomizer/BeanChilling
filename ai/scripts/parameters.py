"""Every training setting, as (section title, [(setting, value), ...]). Shared by
build_experiment_doc.py (section 7) and build_experiment_log.py (sheet "Parameters"),
so the two can't disagree. Values are copied from the scripts named in each section;
update both together."""

PARAMETERS = [
    ("7.1 Photos and data preparation (prepare_field_days.py, photo_quality.py)", [
        ("Source", "On-site photos at the SAMCIS plantation, filed per variety and capture day"),
        ("Phones", "iPhone XR, 12 mini, 15, 16 Pro Max; vivo V40 and V2032 (final test only)"),
        ("Conversion", "Decoded, EXIF rotation applied, shrunk to a 1024 px shorter side (never enlarged), "
                       "re-saved as JPEG quality 95, EXIF removed, so file type and resolution can't act as clues"),
        ("Duplicates", "Exact duplicates removed (file hash)"),
        ("Screening", "3 out-of-focus photos excluded (sharpness < 7); 2 marked unusable while boxing"),
        ("Final test set", "vivo photos: never used to train, tune or choose anything"),
        ("Photos used", "448 (iPhone XR, 12 mini, 15: the phones with both varieties) for training runs; "
                        "505 (plus iPhone 16 Pro Max, Arabica only) for probes and the leaf detector"),
    ]),
    ("7.1b Round-2 photos (2026-10-09 and 10; collection tool, prepare_round2.py)", [
        ("Trees", "10 labelled trees: Arabica A1-A5, Robusta R1-R5 (A1 35, A2 15, R1 35, R2 15 leaves on 10-09; "
                  "A3 15, A4 20, A5 20, R3 15, R4 20, R5 20 on 10-10)"),
        ("Phones", "iPhone 15, Samsung Galaxy A36, Samsung Galaxy Note 9, Xiaomi tablet: every leaf by every phone; "
                   "vivo kept for the final test only"),
        ("Conversion", "As 7.1: EXIF rotation applied, 1024 px shorter side, JPEG quality 95, EXIF removed"),
        ("Leaf boxes", "Pre-drawn by the leaf detector (7.5), doubtful ones checked and redrawn by a person"),
        ("Photos used", "839 training-phone photos"),
    ]),
    ("7.2 Current best classifier (T-001, train_crop_lopo.py)", [
        ("Model", "ResNet-18 (torchvision), ImageNet-1K weights"),
        ("What is trained", "Last layer only: 512 -> 2 (1,026 numbers). All other layers frozen, "
                            "including their batch-normalisation statistics"),
        ("Input", "Hand-drawn leaf box + a margin of 8% of the box's longer side, resized so the longer side is "
                  "224 px, centred on a 224 x 224 square padded with grey (RGB 124, 116, 104)"),
        ("Colour correction", "On the leaf area only: gray-world white balance, then CLAHE on the lightness channel "
                              "(clip limit 2.0, 8 x 8 tiles)"),
        ("Pixel scaling", "ImageNet mean (0.485, 0.456, 0.406) and standard deviation (0.229, 0.224, 0.225)"),
        ("Training variations", "Each time a photo is used: margin 4-14%, shift up to 3% of the box, horizontal flip "
                                "(50%), brightness / contrast / saturation jitter 0.2 / 0.2 / 0.1 (before colour correction)"),
        ("Loss", "Cross-entropy"),
        ("Optimiser", "Adam, learning rate 0.001, no weight decay, no schedule"),
        ("Epochs / batch size", "15 / 16"),
        ("Class balance", "Weighted random sampling: both varieties drawn equally often"),
        ("Seeds", "0, 1, 2"),
    ]),
    ("7.3 How results are measured", [
        ("Main measure", "Balanced accuracy: the average of the Arabica and Robusta hit rates (0.50 = coin flip)"),
        ("Split (September photos)", "Leave-one-phone-out over XR / 12 mini / 15: train on two phones, test on the "
                                     "third; x 3 seeds = 9 runs per setup"),
        ("Split (round 2, train_round2.py)", "Whole trees in 3 groups balanced by variety x each of the 4 phones held "
                                             "out: train on the other trees' photos from the other phones, test on the "
                                             "held-out trees' photos from the held-out phone; x 3 seeds = 36 runs"),
        ("Label sets (round 2)", "Official labels, and two hypotheses reported alongside: A3/R3 swapped; A3/R3 "
                                 "swapped + R4 as Arabica (H-001). Official labels are never changed by a script"),
        ("Pass rule (training runs)", "Mean at least 0.05 above the reference AND its worst seed above the "
                                      "reference's best seed; written into the script before running"),
        ("Quick screens (probes)", "Frozen features + logistic regression (standardised, C = 0.1, balanced class "
                                   "weights, up to 3,000 iterations)"),
        ("Sanity check", "The training code must memorise 32 photos (>= 95% training accuracy)"),
        ("Final vivo test bar", "Balanced accuracy >= 0.70 AND the lower end of its 95% interval > 0.60 "
                                "(2,000 resamples of whole trees); agreed and written 4 October, before the test"),
    ]),
    ("7.4 Model currently in the app (train_field.py)", [
        ("Model", "ResNet-18, ImageNet-1K weights, last layer only"),
        ("Photos", "iPhone XR photos from one session (Day 1)"),
        ("Input", "Whole photo. Training: random crop of 80-100% resized to 224 px, horizontal flip, brightness / "
                  "contrast / saturation jitter 0.3 / 0.3 / 0.2. Testing: resize to 256 px, centre 224 px"),
        ("Training", "Adam, learning rate 0.001, 15 epochs, batch 16, weighted sampling, cross-entropy"),
        ("Result", "68.0% +/- 6.8% (5-fold, same phone); about 0.51 on phones it never saw"),
    ]),
    ("7.5 Leaf detector (D-001, leaf_detector.py)", [
        ("Model", "YOLO11n (Ultralytics), COCO-pretrained, one class: leaf"),
        ("Image size / epochs / batch", "640 px / 60 / 16; seed 0, deterministic"),
        ("Optimiser", "Chosen automatically by Ultralytics: AdamW, learning rate 0.002, momentum 0.9, "
                      "weight decay 0.0005, 3 warm-up epochs"),
        ("Training variations", "Ultralytics defaults: mosaic (off for the last 10 epochs), horizontal flip 50%, "
                                "scale +/-50%, shift +/-10%, hue / saturation / value 0.015 / 0.7 / 0.4"),
        ("Photos", "505 non-vivo photos with hand-drawn boxes"),
        ("Use", "Highest-confidence box (confidence >= 0.05); the crop then adds the usual 8% margin"),
    ]),
    ("7.5b Settings added in later experiments", [
        ("Deeper training (T-001 C, E-004)", "Last block (layer4) also trained: AdamW, learning rate 0.0001 "
                                             "(layer4) / 0.001 (last layer), weight decay 0.01, cosine schedule"),
        ("Leaf masks (T-003, E-005)", "Segment Anything ViT-B inside the leaf box; largest piece kept, holes "
                                      "filled, grown by 3% of the box's longer side; outside set to grey after "
                                      "colour correction"),
        ("Public data (E-001 to E-005)", "Healthy leaves: RoCoLe (Robusta, 759) and a Peruvian set (Arabica, "
                                         "499), CC BY 4.0; training only, never scored on"),
        ("Composites (E-002, E-003)", "Each public leaf cut out and pasted on a random RoCoLe photo at 45-75% of "
                                      "its height, edges softened (2 px blur)"),
    ]),
    ("7.6 Software and hardware", [
        ("Software", "Python 3.13.7, PyTorch 2.14.0 (CUDA 13.0), torchvision 0.29.0, scikit-learn 1.9.0, "
                     "OpenCV 5.0.0, Pillow 12.3.0, Ultralytics 8.4.172; timm 1.0.30 and open_clip 3.3.0 (M-001 only)"),
        ("Hardware", "NVIDIA GeForce RTX 4050 Laptop GPU (6 GB); GPU and CPU results were checked to be identical"),
    ]),
]
