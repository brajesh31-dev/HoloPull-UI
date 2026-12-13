"""Prepare a die-cut WebP from an illustration you have permission to use.

Install: python -m pip install -r tools/requirements-artwork.txt
Example: python tools/make_sticker.py drawing.png new-sticker.webp
"""
from pathlib import Path
import argparse

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage


def remove_backdrop(image, tolerance):
    pixels = np.array(image)
    rgb = pixels[..., :3].astype(float)
    perimeter = np.concatenate((rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]))
    background = np.median(perimeter, axis=0)
    difference = np.linalg.norm(rgb - background, axis=2)
    eligible = difference <= tolerance
    seeds = np.zeros(eligible.shape, dtype=bool)
    seeds[[0, -1], :] = eligible[[0, -1], :]
    seeds[:, [0, -1]] = eligible[:, [0, -1]]
    connected = ndimage.binary_propagation(seeds, mask=eligible)
    if connected.any():
        distance = ndimage.distance_transform_edt(~connected)
        edge = np.clip((difference - tolerance * 0.65) / (tolerance * 0.8), 0, 1)
        matte = np.where(connected, 0, np.where(distance <= 2, edge, 1))
        pixels[..., 3] = np.rint(pixels[..., 3] * matte).astype(np.uint8)
    return Image.fromarray(pixels)


def colored_layer(color, alpha):
    layer = Image.new("RGBA", alpha.shape[::-1], color)
    layer.putalpha(Image.fromarray(np.rint(255 * alpha).astype(np.uint8)))
    return layer


def render(source, size, border, ink, chroma, tolerance):
    with Image.open(source) as opened:
        art = ImageOps.exif_transpose(opened).convert("RGBA")
    if chroma == "always" or (chroma == "auto" and art.getchannel("A").getextrema()[0] == 255):
        art = remove_backdrop(art, tolerance)
    bounds = art.getchannel("A").point(lambda a: 255 if a > 28 else 0).getbbox()
    if bounds is None:
        raise ValueError("No visible subject remains; try --chroma none or a lower tolerance.")
    art = art.crop(bounds)
    margin = int(np.ceil(border + ink)) + 4
    inner = size - 2 * margin
    if inner < 8:
        raise ValueError("Canvas is too small for the requested outline.")
    scale = min(inner / art.width, inner / art.height)
    art = art.resize((max(1, round(art.width * scale)), max(1, round(art.height * scale))), Image.Resampling.LANCZOS)
    subject = Image.new("RGBA", (size, size))
    subject.paste(art, ((size - art.width) // 2, (size - art.height) // 2))
    solid = np.asarray(subject.getchannel("A")) > 64
    if not solid.any():
        raise ValueError("Subject is too transparent to form a sticker.")
    distance = ndimage.distance_transform_edt(~solid)
    outer = np.clip(border + ink + 0.5 - distance, 0, 1)
    inner_alpha = np.clip(border + 0.5 - distance, 0, 1)
    base = colored_layer("#3d2470", outer)
    base = Image.alpha_composite(base, colored_layer("#fffaf2", inner_alpha))
    return Image.alpha_composite(base, subject)


def main():
    parser = argparse.ArgumentParser(description="Create a transparent die-cut WebP sticker.")
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--size", type=int, default=512)
    parser.add_argument("--border", type=float, default=22)
    parser.add_argument("--ink", type=float, default=6)
    parser.add_argument("--chroma", choices=("auto", "always", "none"), default="auto")
    parser.add_argument("--tol", type=float, default=46)
    parser.add_argument("--quality", type=int, default=92)
    parser.add_argument("--overwrite", action="store_true", help="Allow replacement of an existing output file.")
    args = parser.parse_args()
    if not (32 <= args.size <= 4096 and 1 <= args.quality <= 100 and 0 < args.tol <= 442 and 0 <= args.border <= args.size / 2 and 0 <= args.ink <= args.size / 2):
        parser.error("Invalid size, quality, tolerance or border width.")
    if args.output.suffix.lower() != ".webp" or args.input.resolve() == args.output.resolve():
        parser.error("Use a separate .webp output path.")
    if args.output.exists() and not args.overwrite:
        parser.error("Output exists; choose a new path or pass --overwrite.")
    try:
        result = render(args.input, args.size, args.border, args.ink, args.chroma, args.tol)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        result.save(args.output, "WEBP", quality=args.quality, method=6)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(f"Saved {args.output} ({args.size} x {args.size})")


if __name__ == "__main__":
    main()
