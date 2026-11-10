# Deployed model checkpoints

Drop `coffee_classifier.pt` here to make it the active coffee-variety
classifier. It's a bundle of state_dict + class_names + preprocessing config
+ a `validated` flag and notes -- `app/services/coffee_variety_service.py`
loads whatever checkpoint is here, so **swapping models is just replacing
this file** and restarting the server.

Two kinds of checkpoint are understood:

- no `pipeline` key (the September model, `ai/train_field.py`): classifies
  the whole photo.
- `"pipeline": "leaf_crop_v1"` (the round-2 model,
  `ai/scripts/train_final.py`): also needs the leaf detector named in the
  checkpoint (`leaf_detector.onnx`, from `ai/models/`) in this folder. It finds
  the leaf, crops it and colour-corrects it before classifying. Needs
  `onnxruntime` and `opencv-python-headless` (in requirements.txt).

Alternatively, point the `COFFEE_CLASSIFIER_MODEL_PATH` environment
variable at a checkpoint stored elsewhere (the detector is looked up next to
it).

The `.pt` and `.onnx` files are gitignored (binary weights don't belong in
git); this README is what's tracked so the folder and the convention survive.
