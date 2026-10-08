"""One-off helper: JMuBEN2's healthy-arabica zip has 18,984 images -- far
more than needed and wildly unbalanced against RoCoLe's 791 healthy robusta
images. Extracts a random sample (default 800, seeded) into
raw_arabica_jmuben2/ instead of the full archive.
"""
import random
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
ZIP_PATH = HERE / "jmuben2_healthy.zip"
OUT_DIR = HERE / "raw_arabica_jmuben2"
SAMPLE_SIZE = 800
SEED = 42


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(ZIP_PATH) as z:
        names = [n for n in z.namelist() if n.lower().endswith(".jpg")]
        random.Random(SEED).shuffle(names)
        chosen = names[:SAMPLE_SIZE]
        for name in chosen:
            # flatten "Healthy/2 (990).jpg" -> "2_990.jpg" to keep filenames simple
            flat_name = Path(name).name.replace(" ", "_").replace("(", "").replace(")", "")
            with z.open(name) as src, open(OUT_DIR / flat_name, "wb") as dst:
                dst.write(src.read())
    print(f"extracted {len(chosen)} of {len(names)} images to {OUT_DIR}")


if __name__ == "__main__":
    main()
