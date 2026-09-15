# Deployed model checkpoints

Drop `coffee_classifier.pt` here to make it the active coffee-variety
classifier. It's produced by `ai/train.py` (a bundle of state_dict +
class_names + preprocessing config + a `validated` flag and notes) --
`app/services/coffee_variety_service.py` loads whatever checkpoint is here
at request time, so **swapping models is just replacing this file** and
restarting the server. No code changes needed unless the model architecture
itself changes (currently ResNet-18).

Alternatively, point the `COFFEE_CLASSIFIER_MODEL_PATH` environment
variable at a checkpoint stored elsewhere instead of copying it in here.

The actual `.pt` file is gitignored (binary weights don't belong in git);
this README is what's tracked so the folder and the convention survive.
