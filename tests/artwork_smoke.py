"""Synthetic artwork-tool regression: never reads or writes repository artwork."""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as directory:
    directory = Path(directory)
    source = directory / "synthetic.png"
    output = directory / "synthetic.webp"
    image = Image.new("RGBA", (64, 64))
    ImageDraw.Draw(image).rectangle((16, 16, 47, 47), fill=(40, 100, 220, 255))
    image.save(source)
    command = [sys.executable, str(root / "tools/make_sticker.py"), str(source),
               str(output), "--size", "128", "--border", "5", "--ink", "2",
               "--chroma", "none"]
    subprocess.run(command, check=True)
    with Image.open(output) as result:
        assert result.size == (128, 128)
        assert result.mode == "RGBA"
        assert result.getchannel("A").getextrema() == (0, 255)
    original = output.read_bytes()
    assert subprocess.run(command, capture_output=True).returncode != 0
    assert output.read_bytes() == original
    bad = command.copy()
    bad[bad.index("--size") + 1] = "0"
    assert subprocess.run(bad, capture_output=True).returncode != 0
print("Synthetic artwork-tool smoke test passed.")
