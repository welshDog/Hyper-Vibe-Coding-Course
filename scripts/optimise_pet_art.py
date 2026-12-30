"""Make web-sized pet and shop art. Needs Pillow.

  python scripts/optimise_pet_art.py pets <path to BROskiPets-LLM-dNFT/broski_pets>
  python scripts/optimise_pet_art.py shop

pets: 5 evolution pictures per species -> frontend/public/pets/<species>/evo<n>.webp
shop: shrinks big PNGs in place. File names stay the same because the
      database (shop_items) points at them. Safe to run again.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

PUBLIC = Path(__file__).resolve().parent.parent / "frontend" / "public"
SPECIES = [
    "apex_dragon", "blizzard_lizard", "chaos_cat", "cyber_fox", "gigabyte_guinea_pig",
    "hyper_beam_bunny", "hyper_hamster", "hyperfocus_horse", "power_pup", "sonic_spider",
]
PET_PX = 640   # biggest on-page size is 288 CSS px, doubled for sharp screens
SHOP_PX = 512


def pet(job):
    src, dst = job
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im.convert("RGB").resize((PET_PX, PET_PX), Image.LANCZOS).save(dst, "WEBP", quality=82, method=6)


def shop(path):
    with Image.open(path) as im:
        if max(im.size) <= SHOP_PX:
            return
        see_through = "A" in im.getbands() and im.getchannel("A").getextrema()[0] < 255
        small = im.convert("RGBA" if see_through else "RGB")
    small.thumbnail((SHOP_PX, SHOP_PX), Image.LANCZOS)
    if not see_through:  # 256 colours puts stripes in see-through frames
        small = small.quantize(256, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.FLOYDSTEINBERG)
    small.save(path, optimize=True)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode == "pets" and len(sys.argv) == 3:
        root = Path(sys.argv[2])
        work, jobs = pet, [
            (root / s / f"{s}_evo{n}.png", PUBLIC / "pets" / s / f"evo{n}.webp")
            for s in SPECIES for n in range(1, 6)
        ]
    elif mode == "shop":
        work, jobs = shop, sorted((PUBLIC / "images" / "shop").rglob("*.png"))
    else:
        sys.exit(__doc__)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(work, jobs))
    print(f"{len(jobs)} files done")
