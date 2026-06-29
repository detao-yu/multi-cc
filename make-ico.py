# -*- coding: utf-8 -*-
# Rebuild src-tauri/icons/icon.ico from icon.png with transparent rounded corners.
#
# Why this exists: `tauri icon` (and PIL's default ICO writer) mishandle the
# transparent rounded corners. Worse, PNG-compressed ICO frames get their
# transparent area filled WHITE by Windows shell / shortcut overlay compositing
# (GDI path, which ignores PNG alpha). Main-stream app icons therefore store
# frames as 32-bit BMP (BI_RGB, native alpha) — which is what this script does.
#
# Run after `pnpm tauri icon icon-source.svg`:
#     python make-ico.py
import struct, io, os
from PIL import Image, ImageDraw, ImageChops

icons_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "src-tauri", "icons")
src_path = icons_dir + r"\icon.png"   # 512x512 transparent rounded
ico_path = icons_dir + r"\icon.ico"

src = Image.open(src_path).convert("RGBA")
sizes = [16, 24, 32, 48, 64, 128, 256]
RADIUS_RATIO = 224 / 1024

def rounded_mask(size):
    ss = size * 4
    m = Image.new("L", (ss, ss), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, ss - 1, ss - 1],
                                        radius=RADIUS_RATIO * ss, fill=255)
    return m.resize((size, size), Image.LANCZOS)

def bmp_frame(im):
    """Encode an RGBA image as a 32-bit BMP ICO frame (bottom-up BGRA + empty AND mask)."""
    w, h = im.size
    px = im.load()
    xor = bytearray()
    for y in range(h - 1, -1, -1):          # BMP is bottom-up
        for x in range(w):
            r, g, b, a = px[x, y]
            xor += bytes((b, g, r, a))       # BGRA
    and_stride = ((w + 31) // 32) * 4        # 1bpp mask, rows padded to 4 bytes
    andmask = b"\x00" * (and_stride * h)     # all zero -> alpha channel governs
    # BITMAPINFOHEADER: height is doubled (XOR + AND)
    hdr = struct.pack("<IiiHHIIiiII", 40, w, h * 2, 1, 32, 0, 0, 0, 0, 0, 0)
    return hdr + bytes(xor) + andmask

frames = []
for s in sizes:
    im = src.resize((s, s), Image.LANCZOS).convert("RGBA")
    im.putalpha(ImageChops.darker(im.getchannel("A"), rounded_mask(s)))
    frames.append(bmp_frame(im))

# build ICO container
n = len(sizes)
out = struct.pack("<HHH", 0, 1, n)
offset = 6 + 16 * n
for s, fr in zip(sizes, frames):
    b = 0 if s == 256 else s
    out += struct.pack("<BBBBHHII", b, b, 0, 0, 1, 32, len(fr), offset)
    offset += len(fr)
out += b"".join(frames)
open(ico_path, "wb").write(out)
print("written 32-bit BMP ICO:", ico_path, "bytes:", len(out))
