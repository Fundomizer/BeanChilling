"""Stand-in for torch on the phone-only build, so the leaf-scan service can be
imported. There is no model checkpoint on the phone, so the service answers
503 before it would ever call torch."""
import types

nn = types.SimpleNamespace(Module=object)
