"""
Slice the Station Master art set into public/station-assets/.

Run from the repo root:

    python scripts/slice_station_master_assets.py

The sheet (station_master_asset_sheet_alpha_preview.png) has real transparency and its
sprites do not touch, so plain alpha-channel connected components find every one of them.
Components are then assigned to the sheet's four rows by their y position and ordered by x
within the row:

    row 1  tracks      straight, two "/", two "\\", two Y   (one of each kind is kept)
    row 2  stations    cyan pink purple yellow red blue green orange
    row 3  engines     the same eight colours, same order
    row 4  signals, scenery, back and sound buttons, a cream pill and a green bar

The pill and the bar are NOT exported. They are drawn in CSS so they can carry translated
text. Fragments under MIN_AREA (anti-alias dust, loose pixels) are ignored.

Two colours are not usable as drawn:

* Yellow reads as orange next to the sheet's orange. The yellow station and engine are
  shifted toward lemon (greener, lighter) in HSV. Only warm yellow roof and body pixels
  move (saturation > SAT_FLOOR, hue in the yellow band), so the tan stone, the outline,
  the flowers and the engine's lamps keep their colours.
* Grey is the "not yet picked" station. It is built from the cyan station by desaturating
  every cyan pixel (roof, sign, rim, outline) while keeping each pixel's own luminance, then
  scaling so the region's mean is GREY_HEX. The shading survives, no hue does, and the stone
  arch is left alone.

The script then measures each colour's mean roof (or body) colour in CIELAB and refuses to
finish unless every pair of stations, and every pair of engines, is at least MIN_DELTA_E
apart (CIE76). It prints every crop box and the eight mean body hex values; those are the
source of truth for the game's palette, do not eyeball them off the image.
"""

from __future__ import annotations

import colorsys
import json
import sys
from itertools import combinations
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from skimage.color import rgb2lab

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets-src" / "Station_Master_Assets"
OUT = ROOT / "public" / "station-assets"

SHEET = "station_master_asset_sheet_alpha_preview.png"
BACKGROUND = "Station_background.png"

ALPHA_FLOOR = 40
# Components smaller than this are dust, not sprites.
MIN_AREA = 1500
# Transparent margin kept around each sprite so it never renders flush to its edge.
PAD = 2
JPEG_QUALITY = 88

# Row boundaries on the sheet (y of the gap between rows).
ROW_EDGES = (300, 560, 820)

COLOURS = ["cyan", "pink", "purple", "yellow", "red", "blue", "green", "orange"]

# Row 1: which of the seven pieces, by x order, becomes which file.
# 0 straight, 1-2 lean right ("/"), 3-4 lean left ("\"), 5-6 Y.
TRACK_PICKS = {
    "track-straight": 0,
    "track-diag-right": 1,
    "track-diag-left": 3,
    "track-y": 5,
}
# Row 4 by x order. The last two (pill, bar) are deliberately dropped.
ROW4_NAMES = [
    "signal-green", "signal-red", "tree", "bush", "flowers", "rock", "grass",
    "btn-back", "btn-sound",
]
ROW4_UNUSED = 2

# Colour work.
SAT_FLOOR = 0.35
VAL_FLOOR = 0.35
# A station's roof is its upper part; below that is stone, with a flower at each foot.
STATION_ROOF_FRACTION = 0.62
# An engine's lamps sit at the top and the headlamps at the foot; the body is between.
ENGINE_BODY_BAND = (0.22, 0.78)
# The lemon shift also reaches the engine's cab top and rim, above and below that band, so
# the yellow engine does not read as the orange one at phone size. Only the lamps keep their
# colour: the roof lamp and the two headlamps, as (x0, x1, y0, y1) fractions of the sprite.
# The yellow engine's shaded amber starts lower in hue than its yellow, so its band opens
# lower and the amber end is pulled harder (see shift_hue).
ENGINE_AMBER_FLOOR = 20.0
ENGINE_AMBER_PULL = 0.9
ENGINE_LAMPS = ((0.36, 0.67, 0.0, 0.19), (0.16, 0.37, 0.79, 0.93), (0.66, 0.87, 0.79, 0.93))
# The yellow band, in degrees of hue.
YELLOW_HUE = (38.0, 70.0)
# Lemon: hue moved toward green, a little lighter.
LEMON_HUE_SHIFT = 10.0
LEMON_VALUE_BOOST = 0.06
# Orange moved a little toward red (negative degrees). The lemon shift alone left the
# engines at dE76 21.8, under MIN_DELTA_E; zero would leave the orange untouched.
ORANGE_HUE_SHIFT = -4.0

GREY_HEX = "#9AA0A6"
# Everything cyan on the station is roof, sign or outline, so the region to grey is picked by
# hue alone with a low saturation floor, which also catches the pale edge highlights and the
# dark teal ring round the sign. The stone is tan and the flowers green, so neither is in it.
CYAN_HUE = (140.0, 230.0)
GREY_SAT_FLOOR = 0.04

MIN_DELTA_E = 25.0


def die(msg: str) -> None:
    print(f"ERROR: {msg}", file=sys.stderr)
    raise SystemExit(1)


def hex_of(rgb: np.ndarray) -> str:
    r, g, b = (int(round(float(c))) for c in rgb)
    return f"#{r:02X}{g:02X}{b:02X}"


def find_sprites(rgba: np.ndarray, labels: np.ndarray) -> list[dict]:
    """Every sprite on the sheet: its crop box and row, ordered by row then x."""
    sprites = []
    for i, (ys, xs) in enumerate(ndimage.find_objects(labels), start=1):
        area = int((labels[ys, xs] == i).sum())
        if area < MIN_AREA:
            continue
        row = int(np.searchsorted(ROW_EDGES, (ys.start + ys.stop) / 2))
        sprites.append({"label": i, "row": row, "x": xs.start,
                        "box": (xs.start, ys.start, xs.stop, ys.stop)})
    return sorted(sprites, key=lambda s: (s["row"], s["x"]))


def cut(rgba: np.ndarray, sprite: dict, labels: np.ndarray) -> np.ndarray:
    """The sprite's pixels with padding. Neighbours' alpha is knocked out of the crop."""
    x0, y0, x1, y1 = sprite["box"]
    h, w = rgba.shape[:2]
    x0, y0, x1, y1 = max(x0 - PAD, 0), max(y0 - PAD, 0), min(x1 + PAD, w), min(y1 + PAD, h)
    piece = rgba[y0:y1, x0:x1].copy()
    piece[:, :, 3] = np.where(labels[y0:y1, x0:x1] == sprite["label"], piece[:, :, 3], 0)
    sprite["crop"] = (x0, y0, x1, y1)
    return piece


def hsv_planes(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Hue in degrees, saturation 0..1, value 0..1."""
    f = rgb.astype(float) / 255.0
    mx, mn = f.max(axis=2), f.min(axis=2)
    d = mx - mn
    safe = np.where(d == 0, 1, d)
    r, g, b = f[:, :, 0], f[:, :, 1], f[:, :, 2]
    h = np.zeros_like(mx)
    h = np.where(mx == r, ((g - b) / safe) % 6, h)
    h = np.where((mx == g) & (mx != r), (b - r) / safe + 2, h)
    h = np.where((mx == b) & (mx != r) & (mx != g), (r - g) / safe + 4, h)
    h = np.where(d == 0, 0, h) * 60.0
    s = np.where(mx == 0, 0, d / np.where(mx == 0, 1, mx))
    return h, s, mx


def from_hsv(h: np.ndarray, s: np.ndarray, v: np.ndarray) -> np.ndarray:
    flat = [colorsys.hsv_to_rgb(a / 360.0, b, c) for a, b, c in zip(h, s, v)]
    return (np.array(flat).reshape(-1, 3) * 255).round()


def coloured_mask(piece: np.ndarray, kind: str) -> np.ndarray:
    """Roof and sign pixels of a station, or body pixels of an engine."""
    _, s, v = hsv_planes(piece[:, :, :3])
    mask = (piece[:, :, 3] > 200) & (s > SAT_FLOOR) & (v > VAL_FLOOR)
    rows = np.arange(piece.shape[0])[:, None] / piece.shape[0]
    if kind == "station":
        mask &= rows < STATION_ROOF_FRACTION
    elif kind == "engine-full":
        cols = np.arange(piece.shape[1])[None, :] / piece.shape[1]
        for x0, x1, y0, y1 in ENGINE_LAMPS:
            mask &= ~((cols >= x0) & (cols <= x1) & (rows >= y0) & (rows <= y1))
    else:
        mask &= (rows > ENGINE_BODY_BAND[0]) & (rows < ENGINE_BODY_BAND[1])
    return mask


def shift_hue(piece: np.ndarray, kind: str, band: tuple[float, float],
              shift: float, lift: float, pull: float = 0.0) -> np.ndarray:
    """
    Move hue by `shift` degrees and value by `lift` for coloured pixels with hue in `band`.

    `pull` moves the amber end harder: a pixel below YELLOW_HUE's floor also gets `pull`
    degrees for each degree it sits under it, so the shaded amber folds in with the yellow.
    """
    h, s, v = hsv_planes(piece[:, :, :3])
    mask = coloured_mask(piece, kind) & (h >= band[0]) & (h <= band[1])
    out = piece.copy()
    moved = h[mask] + shift + pull * np.clip(YELLOW_HUE[0] - h[mask], 0, None)
    out[:, :, :3][mask] = from_hsv(moved, s[mask], np.clip(v[mask] + lift, 0, 1))
    return out


def mean_hex_and_lab(piece: np.ndarray, kind: str) -> tuple[str, np.ndarray]:
    mask = coloured_mask(piece, kind)
    if not mask.any():
        die(f"no coloured pixels found in a {kind}")
    mean = piece[:, :, :3][mask].astype(float).mean(axis=0)
    lab = rgb2lab((mean / 255.0).reshape(1, 1, 3))[0, 0]
    return hex_of(mean), lab


def cyan_region(cyan: np.ndarray) -> np.ndarray:
    h, sat, _ = hsv_planes(cyan[:, :, :3])
    return (cyan[:, :, 3] > 0) & (sat > GREY_SAT_FLOOR) & (h >= CYAN_HUE[0]) & (h <= CYAN_HUE[1])


def make_grey(cyan: np.ndarray) -> np.ndarray:
    """
    The cyan station with every cyan pixel desaturated to a shaded grey; stone untouched.

    Each pixel keeps its own luminance, so the facets, the sign's rim and the black outline
    survive. Luminance is scaled so the region's mean lands on GREY_HEX, then each pixel is
    the same fixed grey tint scaled by that luminance, so no cyan can leak through the shading.
    """
    target = np.array([int(GREY_HEX[i:i + 2], 16) for i in (1, 3, 5)], dtype=float)
    weights = np.array([0.2126, 0.7152, 0.0722])
    mask = cyan_region(cyan)
    lum = (cyan[:, :, :3].astype(float) @ weights)[mask]
    gain = (target @ weights) / lum.mean()
    tint = target / (target @ weights)
    out = cyan.copy()
    out[:, :, :3][mask] = np.clip(np.outer(lum * gain, tint), 0, 255).round()
    return out


def check_distinct(label: str, labs: dict[str, np.ndarray]) -> bool:
    ok = True
    gaps = []
    for (a, la), (b, lb) in combinations(labs.items(), 2):
        de = float(np.linalg.norm(la - lb))
        gaps.append(de)
        if de < MIN_DELTA_E:
            print(f"  FAIL {label} {a} vs {b}: dE76 {de:.1f} < {MIN_DELTA_E}")
            ok = False
    if ok:
        print(f"  {label}: all pairs distinct, smallest dE76 {min(gaps):.1f}")
    return ok


def main() -> None:
    if not SRC.exists():
        die(f"missing source directory {SRC}")
    OUT.mkdir(parents=True, exist_ok=True)

    rgba = np.array(Image.open(SRC / SHEET).convert("RGBA"))
    labels, _ = ndimage.label(rgba[:, :, 3] > ALPHA_FLOOR, structure=np.ones((3, 3)))
    sprites = find_sprites(rgba, labels)
    rows = [[s for s in sprites if s["row"] == r] for r in range(4)]

    expected = [7, 8, 8, len(ROW4_NAMES) + ROW4_UNUSED]
    if [len(r) for r in rows] != expected:
        die(f"sheet rows hold {[len(r) for r in rows]} sprites, expected {expected}")

    saved: dict[str, np.ndarray] = {}
    boxes: dict[str, tuple] = {}

    def keep(name: str, sprite: dict) -> None:
        saved[name] = cut(rgba, sprite, labels)
        boxes[name] = sprite["crop"]

    for name, idx in TRACK_PICKS.items():
        keep(name, rows[0][idx])
    for colour, sprite in zip(COLOURS, rows[1]):
        keep(f"station-{colour}", sprite)
    for colour, sprite in zip(COLOURS, rows[2]):
        keep(f"engine-{colour}", sprite)
    for name, sprite in zip(ROW4_NAMES, rows[3]):
        keep(name, sprite)

    for kind in ("station", "engine"):
        key = f"{kind}-yellow"
        if kind == "engine":
            saved[key] = shift_hue(saved[key], "engine-full", (ENGINE_AMBER_FLOOR, YELLOW_HUE[1]),
                                   LEMON_HUE_SHIFT, LEMON_VALUE_BOOST, ENGINE_AMBER_PULL)
        else:
            saved[key] = shift_hue(saved[key], kind, YELLOW_HUE, LEMON_HUE_SHIFT, LEMON_VALUE_BOOST)
        if ORANGE_HUE_SHIFT:
            key = f"{kind}-orange"
            saved[key] = shift_hue(saved[key], kind, (0.0, 60.0), ORANGE_HUE_SHIFT, 0.0)
    saved["station-grey"] = make_grey(saved["station-cyan"])
    boxes["station-grey"] = boxes["station-cyan"]
    g = saved["station-grey"]
    region = cyan_region(saved["station-cyan"])
    _, sat_after, _ = hsv_planes(g[:, :, :3])
    print(f"Grey region mean {hex_of(g[:, :, :3][region].mean(axis=0))} (target {GREY_HEX}), "
          f"max saturation in it {sat_after[region].max():.3f} (the grey itself is 0.073)")

    print("Crops (x0, y0, x1, y1 on the sheet) and output size:")
    manifest = {}
    for name, piece in saved.items():
        Image.fromarray(piece, "RGBA").save(OUT / f"{name}.png")
        manifest[f"{name}.png"] = {"width": piece.shape[1], "height": piece.shape[0]}
        print(f"  {name:18} {boxes[name]}  {piece.shape[1]} x {piece.shape[0]}")

    print("Mean body colour:")
    labs: dict[str, dict[str, np.ndarray]] = {"station": {}, "engine": {}}
    for kind in labs:
        for colour in COLOURS:
            hx, lab = mean_hex_and_lab(saved[f"{kind}-{colour}"], kind)
            labs[kind][colour] = lab
            print(f"  {kind:8} {colour:7} {hx}")

    print("Backdrop:")
    bg = Image.open(SRC / BACKGROUND).convert("RGB")
    bg.save(OUT / "background.jpg", quality=JPEG_QUALITY, optimize=True)
    manifest["background.jpg"] = {"width": bg.width, "height": bg.height}
    print(f"  background.jpg {bg.size} {(OUT / 'background.jpg').stat().st_size // 1024} KB")

    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"\nWrote {len(manifest)} files to {OUT}")

    print("Distinctness (CIELAB, CIE76):")
    ok = check_distinct("stations", labs["station"])
    ok = check_distinct("engines", labs["engine"]) and ok
    if not ok:
        die("colour pairs too close")
    print("all pairs distinct")


if __name__ == "__main__":
    main()
