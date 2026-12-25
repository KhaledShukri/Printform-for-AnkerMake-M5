"""Draws icon.ico and docs/icon.png: printed layers, drawn by this code."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent
image = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)
draw.rounded_rectangle((8, 8, 504, 504), 110, fill=(16, 26, 51, 255))
for y, color in ((300, (50, 104, 242)), (228, (74, 196, 214)), (156, (255, 196, 75))):
    draw.polygon([(256, y - 70), (408, y), (256, y + 70), (104, y)], fill=color + (255,))
    draw.polygon([(104, y), (256, y + 70), (256, y + 104), (104, y + 34)], fill=tuple(c * 6 // 10 for c in color) + (255,))
    draw.polygon([(408, y), (256, y + 70), (256, y + 104), (408, y + 34)], fill=tuple(c * 8 // 10 for c in color) + (255,))
image.save(root / 'icon.ico', sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
image.resize((256, 256), Image.LANCZOS).save(root / 'docs/icon.png')
