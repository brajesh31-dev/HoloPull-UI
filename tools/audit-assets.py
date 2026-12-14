"""Read-only decoding and container validation for every tracked image and WAV.

Uses the already pinned Pillow dependency. Does not export or publish any media.
"""
from collections import Counter
from pathlib import Path
import struct
import subprocess
import xml.etree.ElementTree as ET

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
paths = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode("utf-8").split("\0")
counts = Counter()

def validate_wave(path):
    data = path.read_bytes()
    assert len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WAVE", path
    end = struct.unpack_from("<I", data, 4)[0] + 8
    assert end == len(data), (path, "RIFF length mismatch")
    offset, fmt, payload = 12, None, None
    while offset < end:
        assert offset + 8 <= end, (path, "truncated chunk header")
        tag, length = struct.unpack_from("<4sI", data, offset)
        start = offset + 8
        assert start + length <= end, (path, "truncated chunk")
        if tag == b"fmt ":
            assert fmt is None and length >= 16, (path, "invalid format chunk")
            fmt = struct.unpack_from("<HHIIHH", data, start)
        elif tag == b"data":
            assert payload is None, (path, "duplicate data chunk")
            payload = length
        offset = start + length + (length & 1)
    assert offset == end and fmt is not None and payload is not None, (path, "missing WAVE data")
    code, channels, rate, byte_rate, alignment, bits = fmt
    assert code > 0 and channels > 0 and rate > 0 and byte_rate > 0 and alignment > 0 and bits > 0, path
    assert payload > 0, (path, "empty sample data")
    if code in (1, 3):
        assert payload % alignment == 0 and byte_rate == rate * alignment, (path, "misaligned PCM/float data")

for name in filter(None, paths):
    path = ROOT / name
    ext = path.suffix.lower()
    if ext in (".png", ".webp"):
        with Image.open(path) as image:
            assert image.format == {".png": "PNG", ".webp": "WEBP"}[ext], path
            image.verify()
        with Image.open(path) as image:
            image.load()
            assert image.width > 0 and image.height > 0, path
    elif ext == ".wav":
        validate_wave(path)
    elif ext == ".svg":
        assert ET.parse(path).getroot().tag == "{http://www.w3.org/2000/svg}svg", path
    else:
        continue
    counts[ext] += 1
assert counts, "No tracked assets found"
print("Tracked asset validation passed:", dict(sorted(counts.items())))
print("Images decoded; SVG XML and WAV container structure validated. No visual or audio-quality certification.")
