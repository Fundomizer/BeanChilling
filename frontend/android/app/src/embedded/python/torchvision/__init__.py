"""Stand-in for torchvision on the phone-only build (see torch/__init__.py)."""
import types

models = types.SimpleNamespace()
transforms = types.SimpleNamespace()
