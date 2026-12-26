"""The answers use the same helpers as your own files, one folder up. This finds them, wherever you start an answer from."""
import importlib.util
import sys
from pathlib import Path

above = Path(__file__).resolve().parent.parent
sys.path.append(str(above))
spec = importlib.util.spec_from_file_location("academy", above / "academy.py")
sys.modules["academy"] = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sys.modules["academy"])
