"""
Prepare the Baggage Sort art for the app. Run from the repo root:

    python scripts/prepare_baggage_sort_assets.py

Reads docs/baggage-sort/Baggage_Sort_assets/ and writes the board, the 28 bag sprites and
the title splash. The Home tile and the Self-control skill icon are placeholders cut from
the same art until the artist supplies them.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "docs" / "baggage-sort" / "Baggage_Sort_assets"
CROPS = SRC / "suitcase_crops_alpha"
PUBLIC = ROOT / "public"
OUT = PUBLIC / "baggage-assets"

SIZES = ("tiny", "small", "medium", "large")
COLOURS = range(1, 8)

# Square around the logo on the start screen.
TILE_BOX = (130, 0, 825, 695)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    board = Image.open(SRC / "Airport_Sort_Background.png").convert("RGB")
    # webp, because the service worker precaches webp and not jpg: the lane signs are
    # painted on the board, and offline the game is unplayable without it.
    board.save(OUT / "board.webp", quality=85)

    for size in SIZES:
        for n in COLOURS:
            Image.open(CROPS / f"{size}_{n}.png").save(OUT / f"bag-{size}-{n}.png", optimize=True)

    start = Image.open(SRC / "StartScreen_Baggage Sort_02.png").convert("RGB")
    start.save(PUBLIC / "games" / "splash-baggage.webp", quality=85)

    tile_size = Image.open(PUBLIC / "games" / "tile-station.png").size
    tile = start.crop(TILE_BOX).resize(tile_size, Image.LANCZOS)
    tile.save(PUBLIC / "games" / "tile-baggage.png", optimize=True)

    icon_size = Image.open(PUBLIC / "skills" / "sustainedAttention.webp").size
    icon = Image.new("RGBA", icon_size, (0, 0, 0, 0))
    bag = Image.open(CROPS / "large_1.png").convert("RGBA")
    bag.thumbnail((icon_size[0] - 30, icon_size[1] - 30), Image.LANCZOS)
    icon.paste(bag, ((icon_size[0] - bag.width) // 2, (icon_size[1] - bag.height) // 2))
    icon.save(PUBLIC / "skills" / "selfControl.webp", quality=90)


if __name__ == "__main__":
    main()
