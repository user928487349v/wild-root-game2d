"""Extract & compose Wildroot Detailed Pixel Art assets directly from assets/references/.

Reads the user's reference sheets:
- assets/references/Lembar Aset Pixel Art Wildroot.png
- assets/references/Lembar Sprite Pixel Art Wildroot.png
- assets/references/Panduan Visual Aset.png

Outputs production PNGs into public/assets/ matching the game's modular 32px architecture.
Zero external dependencies (pure Python stdlib zlib + struct).
"""

import os
import struct
import zlib
from collections import deque
from typing import Dict, List, Tuple

Color = Tuple[int, int, int, int]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF_DIR = os.path.join(ROOT, "assets", "references")
ASSETS_DIR = os.path.join(ROOT, "public", "assets")


def rgba(h: str, a: int = 255) -> Color:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


TRANSPARENT: Color = (0, 0, 0, 0)


class ImageBuf:
    def __init__(self, width: int, height: int, pixels: bytearray | None = None) -> None:
        self.w = width
        self.h = height
        self.buf = pixels if pixels is not None else bytearray(width * height * 4)

    def get(self, x: int, y: int) -> Color:
        if 0 <= x < self.w and 0 <= y < self.h:
            o = (y * self.w + x) * 4
            return (self.buf[o], self.buf[o + 1], self.buf[o + 2], self.buf[o + 3])
        return TRANSPARENT

    def set(self, x: int, y: int, c: Color) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            o = (y * self.w + x) * 4
            if c[3] == 255:
                self.buf[o] = c[0]
                self.buf[o + 1] = c[1]
                self.buf[o + 2] = c[2]
                self.buf[o + 3] = 255
            elif c[3] > 0:
                sa = c[3] / 255.0
                da = self.buf[o + 3] / 255.0
                oa = sa + da * (1.0 - sa)
                if oa <= 0:
                    return
                self.buf[o] = int((c[0] * sa + self.buf[o] * da * (1.0 - sa)) / oa)
                self.buf[o + 1] = int((c[1] * sa + self.buf[o + 1] * da * (1.0 - sa)) / oa)
                self.buf[o + 2] = int((c[2] * sa + self.buf[o + 2] * da * (1.0 - sa)) / oa)
                self.buf[o + 3] = int(oa * 255)

    def fill_rect(self, x: int, y: int, w: int, h: int, c: Color) -> None:
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.set(xx, yy, c)

    def fill_ellipse(self, cx: float, cy: float, rx: float, ry: float, c: Color) -> None:
        for yy in range(int(cy - ry - 1), int(cy + ry + 2)):
            for xx in range(int(cx - rx - 1), int(cx + rx + 2)):
                if ((xx + 0.5 - cx) / rx) ** 2 + ((yy + 0.5 - cy) / ry) ** 2 <= 1.0:
                    self.set(xx, yy, c)

    def paste(self, src: "ImageBuf", dx: int, dy: int, flip_x: bool = False) -> None:
        for y in range(src.h):
            for x in range(src.w):
                sx = (src.w - 1 - x) if flip_x else x
                c = src.get(sx, y)
                if c[3] > 0:
                    self.set(dx + x, dy + y, c)

    def save_png(self, rel_path: str) -> None:
        path = os.path.join(ASSETS_DIR, rel_path)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        raw = bytearray()
        for y in range(self.h):
            raw.append(0)
            raw.extend(self.buf[y * self.w * 4 : (y + 1) * self.w * 4])

        def chunk(tag: bytes, data: bytes) -> bytes:
            return (
                struct.pack("!I", len(data))
                + tag
                + data
                + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
            )

        ihdr = struct.pack("!IIBBBBB", self.w, self.h, 8, 6, 0, 0, 0)
        idat = zlib.compress(bytes(raw), 9)
        png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
        with open(path, "wb") as f:
            f.write(png)


def read_png(path: str) -> ImageBuf:
    with open(path, "rb") as f:
        f.read(8)
        idat = bytearray()
        w = h = ct = 0
        while True:
            hdr = f.read(8)
            if not hdr:
                break
            ln, tag = struct.unpack(">I4s", hdr)
            data = f.read(ln)
            f.read(4)
            if tag == b"IHDR":
                w, h = struct.unpack(">II", data[:8])
                ct = data[9]
            elif tag == b"IDAT":
                idat.extend(data)
            elif tag == b"IEND":
                break
    bpp = 4 if ct == 6 else 3
    raw = zlib.decompress(bytes(idat))
    stride = w * bpp
    recon = bytearray(h * stride)

    def paeth(a: int, b: int, c: int) -> int:
        p = a + b - c
        pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
        return a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)

    for y in range(h):
        ft = raw[y * (stride + 1)]
        row = raw[y * (stride + 1) + 1 : (y + 1) * (stride + 1)]
        o = y * stride
        po = (y - 1) * stride
        for i in range(stride):
            x = row[i]
            a = recon[o + i - bpp] if i >= bpp else 0
            b = recon[po + i] if y > 0 else 0
            c = recon[po + i - bpp] if (y > 0 and i >= bpp) else 0
            if ft == 0:
                val = x
            elif ft == 1:
                val = (x + a) & 0xFF
            elif ft == 2:
                val = (x + b) & 0xFF
            elif ft == 3:
                val = (x + ((a + b) // 2)) & 0xFF
            else:
                val = (x + paeth(a, b, c)) & 0xFF
            recon[o + i] = val

    if bpp == 4:
        return ImageBuf(w, h, recon)
    rgba_buf = bytearray(w * h * 4)
    for idx in range(w * h):
        rgba_buf[idx * 4 : idx * 4 + 3] = recon[idx * 3 : idx * 3 + 3]
        rgba_buf[idx * 4 + 3] = 255
    return ImageBuf(w, h, rgba_buf)


def crop_tile(src: ImageBuf, box: Tuple[int, int, int, int], inset: int = 5, out_w: int = 32, out_h: int = 32) -> ImageBuf:
    x0, y0, x1, y1 = box
    cx0, cy0 = x0 + inset, y0 + inset
    cx1, cy1 = x1 - inset, y1 - inset
    cw, ch = cx1 - cx0 + 1, cy1 - cy0 + 1
    out = ImageBuf(out_w, out_h)
    for oy in range(out_h):
        sy = cy0 + int((oy + 0.5) * ch / out_h)
        for ox in range(out_w):
            sx = cx0 + int((ox + 0.5) * cw / out_w)
            r, g, b, _ = src.get(sx, sy)
            out.set(ox, oy, (r, g, b, 255))
    return out


def _find_bg_mask(src: ImageBuf, box: Tuple[int, int, int, int]) -> Tuple[bytearray, int, int]:
    """Flood-fill dark panel background from crop edges."""
    x0, y0, x1, y1 = box
    cw, ch = x1 - x0 + 1, y1 - y0 + 1
    br, bg_c, bb, _ = src.get(x0, y0)
    is_bg = bytearray(cw * ch)
    visited = bytearray(cw * ch)
    q: deque[Tuple[int, int]] = deque()

    def match_bg(lx: int, ly: int) -> bool:
        r, g, b, _ = src.get(x0 + lx, y0 + ly)
        close_to_corner = abs(r - br) < 16 and abs(g - bg_c) < 16 and abs(b - bb) < 20
        dark_navy_panel = 18 <= r <= 54 and 18 <= g <= 58 and 26 <= b <= 86 and b >= r and (b - r) <= 36
        return close_to_corner or dark_navy_panel

    for lx in range(cw):
        for ly in (0, ch - 1):
            idx = ly * cw + lx
            if not visited[idx] and match_bg(lx, ly):
                visited[idx] = 1
                q.append((lx, ly))
    for ly in range(ch):
        for lx in (0, cw - 1):
            idx = ly * cw + lx
            if not visited[idx] and match_bg(lx, ly):
                visited[idx] = 1
                q.append((lx, ly))
    while q:
        lx, ly = q.popleft()
        is_bg[ly * cw + lx] = 1
        for nx, ny in ((lx - 1, ly), (lx + 1, ly), (lx, ly - 1), (lx, ly + 1)):
            if 0 <= nx < cw and 0 <= ny < ch:
                idx = ny * cw + nx
                if not visited[idx] and match_bg(nx, ny):
                    visited[idx] = 1
                    q.append((nx, ny))
    return is_bg, cw, ch


def _render_foreground_crop(
    clean: ImageBuf,
    out_w: int,
    out_h: int,
    pad: int,
    rotate_deg: int,
    align_bottom: bool,
    fixed_scale: float | None = None,
) -> ImageBuf:
    """Rotate (optional) and scale an isolated foreground buffer into out_w x out_h."""
    tw, th = clean.w, clean.h
    if rotate_deg != 0:
        import math
        rad = math.radians(rotate_deg)
        cos_a, sin_a = math.cos(rad), math.sin(rad)
        side = int(max(tw, th) * 1.45) + 4
        rot = ImageBuf(side, side)
        cx_d, cy_d = side / 2.0, side / 2.0
        cx_s, cy_s = tw / 2.0, th / 2.0
        for dy in range(side):
            for dx in range(side):
                rx = (dx - cx_d) * cos_a + (dy - cy_d) * sin_a + cx_s
                ry = -(dx - cx_d) * sin_a + (dy - cy_d) * cos_a + cy_s
                ix, iy = int(round(rx)), int(round(ry))
                if 0 <= ix < tw and 0 <= iy < th:
                    c = clean.get(ix, iy)
                    if c[3] > 0:
                        rot.set(dx, dy, c)
        rmin_x, rmin_y, rmax_x, rmax_y = side, side, -1, -1
        for y in range(side):
            for x in range(side):
                if rot.get(x, y)[3] > 0:
                    rmin_x, rmax_x = min(rmin_x, x), max(rmax_x, x)
                    rmin_y, rmax_y = min(rmin_y, y), max(rmax_y, y)
        if rmax_x >= rmin_x:
            ntw, nth = rmax_x - rmin_x + 1, rmax_y - rmin_y + 1
            trimmed = ImageBuf(ntw, nth)
            for y in range(nth):
                for x in range(ntw):
                    trimmed.set(x, y, rot.get(rmin_x + x, rmin_y + y))
            clean = trimmed
            tw, th = ntw, nth

    avail_w = max(1, out_w - pad * 2)
    avail_h = max(1, out_h - pad * 2)
    auto_scale = min(avail_w / tw, avail_h / th)
    scale = min(fixed_scale, auto_scale) if fixed_scale is not None else auto_scale
    rw, rh = max(1, int(round(tw * scale))), max(1, int(round(th * scale)))
    ox_pad = (out_w - rw) // 2
    oy_pad = (out_h - rh - pad) if align_bottom else (out_h - rh) // 2

    out = ImageBuf(out_w, out_h)
    for oy in range(rh):
        sy = int((oy + 0.5) * th / rh)
        for ox in range(rw):
            sx = int((ox + 0.5) * tw / rw)
            col = clean.get(sx, sy)
            if col[3] > 0:
                out.set(ox_pad + ox, oy_pad + oy, col)
    return out


def extract_transparent(
    src: ImageBuf,
    box: Tuple[int, int, int, int],
    out_w: int,
    out_h: int,
    pad: int = 0,
    rotate_deg: int = 0,
    align_bottom: bool = True,
) -> ImageBuf:
    x0, y0, _, _ = box
    is_bg, cw, ch = _find_bg_mask(src, box)
    min_x, min_y, max_x, max_y = cw, ch, -1, -1
    for ly in range(ch):
        for lx in range(cw):
            if not is_bg[ly * cw + lx]:
                min_x, max_x = min(min_x, lx), max(max_x, lx)
                min_y, max_y = min(min_y, ly), max(max_y, ly)
    if max_x < min_x:
        return ImageBuf(out_w, out_h)

    tw, th = max_x - min_x + 1, max_y - min_y + 1
    clean = ImageBuf(tw, th)
    for ly in range(th):
        for lx in range(tw):
            if not is_bg[(min_y + ly) * cw + (min_x + lx)]:
                r, g, b, _ = src.get(x0 + min_x + lx, y0 + min_y + ly)
                clean.set(lx, ly, (r, g, b, 255))
    return _render_foreground_crop(clean, out_w, out_h, pad, rotate_deg, align_bottom)


def extract_transparent_fixed(
    src: ImageBuf,
    box: Tuple[int, int, int, int],
    out_w: int,
    out_h: int,
    fixed_scale: float,
    pad_bottom: int = 1,
) -> ImageBuf:
    x0, y0, _, _ = box
    is_bg, cw, ch = _find_bg_mask(src, box)
    min_x, min_y, max_x, max_y = cw, ch, -1, -1
    for ly in range(ch):
        for lx in range(cw):
            if not is_bg[ly * cw + lx]:
                min_x, max_x = min(min_x, lx), max(max_x, lx)
                min_y, max_y = min(min_y, ly), max(max_y, ly)
    if max_x < min_x:
        return ImageBuf(out_w, out_h)

    tw, th = max_x - min_x + 1, max_y - min_y + 1
    clean = ImageBuf(tw, th)
    for ly in range(th):
        for lx in range(tw):
            if not is_bg[(min_y + ly) * cw + (min_x + lx)]:
                r, g, b, _ = src.get(x0 + min_x + lx, y0 + min_y + ly)
                clean.set(lx, ly, (r, g, b, 255))
    return _render_foreground_crop(clean, out_w, out_h, pad_bottom, 0, True, fixed_scale=fixed_scale)


def extract_panel_components(
    src: ImageBuf,
    box: Tuple[int, int, int, int],
    out_w: int,
    out_h: int,
    pad: int = 1,
    rotate_deg: int = 0,
    min_pixels: int = 200,
) -> List[ImageBuf]:
    """Isolate separate diagonal/adjacent foreground objects in a panel, sorted left-to-right."""
    x0, y0, _, _ = box
    is_bg, cw, ch = _find_bg_mask(src, box)
    seen = bytearray(cw * ch)
    found: List[Tuple[int, ImageBuf]] = []

    for ly in range(ch):
        for lx in range(cw):
            idx = ly * cw + lx
            if is_bg[idx] or seen[idx]:
                continue
            pts: List[Tuple[int, int]] = []
            q: deque[Tuple[int, int]] = deque([(lx, ly)])
            seen[idx] = 1
            while q:
                cx, cy = q.popleft()
                pts.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        if dx == 0 and dy == 0:
                            continue
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < cw and 0 <= ny < ch:
                            nidx = ny * cw + nx
                            if not is_bg[nidx] and not seen[nidx]:
                                seen[nidx] = 1
                                q.append((nx, ny))
            if len(pts) < min_pixels:
                continue
            min_px = min(p[0] for p in pts)
            max_px = max(p[0] for p in pts)
            min_py = min(p[1] for p in pts)
            max_py = max(p[1] for p in pts)
            clean = ImageBuf(max_px - min_px + 1, max_py - min_py + 1)
            for cx, cy in pts:
                r, g, b, _ = src.get(x0 + cx, y0 + cy)
                clean.set(cx - min_px, cy - min_py, (r, g, b, 255))
            rendered = _render_foreground_crop(clean, out_w, out_h, pad, rotate_deg, align_bottom=False)
            found.append((min_px, rendered))

    found.sort(key=lambda item: item[0])
    return [item[1] for item in found]


def tint_image(src: ImageBuf, mr: float, mg: float, mb: float) -> ImageBuf:
    out = ImageBuf(src.w, src.h)
    for y in range(src.h):
        for x in range(src.w):
            r, g, b, a = src.get(x, y)
            if a > 0:
                out.set(x, y, (min(255, int(r * mr)), min(255, int(g * mg)), min(255, int(b * mb)), a))
    return out


def build_terrain_tileset(ref1: ImageBuf, ref2: ImageBuf) -> None:
    # 64 tiles (16 cols x 4 rows) of 32x32 = 512x128
    sheet = ImageBuf(512, 128)

    def put_tile(idx: int, tile: ImageBuf) -> None:
        sheet.paste(tile, (idx % 16) * 32, (idx // 16) * 32)

    # Row 0: Base terrain extracted directly from Lembar Aset Pixel Art Wildroot.png
    grass_1 = crop_tile(ref1, (37, 194, 122, 280), inset=6)
    grass_tuft = crop_tile(ref1, (136, 194, 221, 280), inset=6)
    grass_daisy = crop_tile(ref1, (234, 194, 322, 280), inset=6)
    grass_flowers = crop_tile(ref1, (234, 290, 322, 376), inset=6)
    moss_1 = crop_tile(ref1, (136, 290, 221, 376), inset=6)
    moss_2 = crop_tile(ref1, (37, 290, 122, 376), inset=6)
    dirt_1 = crop_tile(ref1, (464, 194, 547, 279), inset=6)
    dirt_pebble = crop_tile(ref1, (753, 194, 835, 279), inset=6)
    stone_1 = crop_tile(ref1, (881, 194, 965, 278), inset=6)
    stone_plaza = crop_tile(ref1, (1080, 194, 1163, 278), inset=6)
    stone_mossy = crop_tile(ref1, (1179, 194, 1260, 278), inset=6)
    sand_1 = crop_tile(ref1, (1414, 194, 1503, 279), inset=6)
    sand_decor = crop_tile(ref1, (1414, 290, 1503, 376), inset=6)
    water_1 = crop_tile(ref1, (451, 465, 548, 563), inset=7)
    water_2 = crop_tile(ref1, (563, 465, 660, 563), inset=7)
    wood_deck = crop_tile(ref2, (880, 77, 944, 126), inset=4)

    # Tilled Farm Soil based on extracted dark Dirt (7)
    soil_base = crop_tile(ref1, (657, 291, 739, 376), inset=6)
    soil_dry = ImageBuf(32, 32)
    soil_wet = ImageBuf(32, 32)
    for y in range(32):
        for x in range(32):
            r, g, b, _ = soil_base.get(x, y)
            ridge = 0.78 if y % 6 in (0, 1) else (1.12 if y % 6 in (2, 3) else 0.96)
            border = x in (0, 31) or y in (0, 31)
            f = 0.65 if border else ridge
            soil_dry.set(x, y, (min(255, int(r * f * 1.08)), min(255, int(g * f * 0.98)), min(255, int(b * f * 0.92)), 255))
            soil_wet.set(x, y, (min(255, int(r * f * 0.65)), min(255, int(g * f * 0.58)), min(255, int(b * f * 0.54)), 255))

    # Cliff tiles extracted from Cliff / Tebing
    cliff_mid = crop_tile(ref1, (1039, 459, 1119, 551), inset=4)
    cliff_l = crop_tile(ref1, (941, 459, 1023, 551), inset=4)
    cliff_r = crop_tile(ref1, (1428, 459, 1509, 551), inset=4)

    put_tile(0, grass_1)
    put_tile(1, grass_daisy)
    put_tile(2, grass_flowers)
    put_tile(3, dirt_1)
    put_tile(4, wood_deck)
    put_tile(5, moss_1)
    put_tile(6, moss_2)
    put_tile(7, stone_1)
    put_tile(8, stone_mossy)
    put_tile(9, water_1)
    put_tile(10, water_2)
    put_tile(11, soil_dry)
    put_tile(12, soil_wet)
    put_tile(13, cliff_mid)
    put_tile(15, stone_plaza)
    put_tile(16, sand_1)
    put_tile(17, sand_decor)
    put_tile(18, dirt_pebble)
    put_tile(19, grass_tuft)
    put_tile(28, cliff_l)
    put_tile(29, cliff_r)

    # Bridges over extracted Water
    def make_bridge(vertical: bool) -> ImageBuf:
        b = ImageBuf(32, 32)
        b.paste(water_1, 0, 0)
        if vertical:
            b.fill_rect(2, 0, 28, 32, rgba("#8f5529"))
            b.fill_rect(1, 0, 3, 32, rgba("#542d13"))
            b.fill_rect(28, 0, 3, 32, rgba("#542d13"))
            for y in range(0, 32, 8):
                b.fill_rect(4, y, 24, 1, rgba("#472510"))
                b.fill_rect(4, y + 1, 24, 7, rgba("#c27e46"))
                b.fill_rect(4, y + 1, 24, 1, rgba("#dea064"))
        else:
            b.fill_rect(0, 2, 32, 28, rgba("#8f5529"))
            b.fill_rect(0, 1, 32, 3, rgba("#542d13"))
            b.fill_rect(0, 28, 32, 3, rgba("#542d13"))
            for x in range(0, 32, 8):
                b.fill_rect(x, 4, 1, 24, rgba("#472510"))
                b.fill_rect(x + 1, 4, 7, 24, rgba("#c27e46"))
                b.fill_rect(x + 1, 4, 1, 24, rgba("#dea064"))
        return b

    put_tile(14, make_bridge(False))
    put_tile(30, make_bridge(True))
    put_tile(31, make_bridge(False))

    # Water Shoreline Foam over extracted Water
    def make_water_foam(sides: str) -> ImageBuf:
        w = ImageBuf(32, 32)
        w.paste(water_1, 0, 0)
        foam_outer = rgba("#eefbff")
        foam_inner = rgba("#6ed4ff")
        shore_rim = rgba("#0d5bb5")
        for y in range(32):
            for x in range(32):
                wave = (x * 3 + y * 5) % 4 == 0
                dn = y if "N" in sides else 99
                ds = (31 - y) if "S" in sides else 99
                dw = x if "W" in sides else 99
                de = (31 - x) if "E" in sides else 99
                d = min(dn, ds, dw, de)
                if d == 0:
                    w.set(x, y, shore_rim)
                elif d <= (4 if wave else 3):
                    w.set(x, y, foam_outer)
                elif d <= (6 if wave else 5):
                    w.set(x, y, foam_inner)
        return w

    for idx, sides in [(20, "N"), (21, "S"), (22, "W"), (23, "E"), (24, "NW"), (25, "NE"), (26, "SW"), (27, "SE")]:
        put_tile(idx, make_water_foam(sides))

    # 16-Tile 4-bit NESW Autotile Paths composited from REAL Grass + REAL Dirt
    def build_path_row(row_start: int, grass_tile: ImageBuf) -> None:
        for mask in range(16):
            tile = ImageBuf(32, 32)
            tile.paste(grass_tile, 0, 0)
            has_n = bool(mask & 1)
            has_e = bool(mask & 2)
            has_s = bool(mask & 4)
            has_w = bool(mask & 8)

            for y in range(32):
                for x in range(32):
                    best_d = ((x - 15.5) ** 2 + (y - 15.5) ** 2) ** 0.5
                    if has_n and y <= 15.5:
                        best_d = min(best_d, abs(x - 15.5))
                    if has_s and y >= 15.5:
                        best_d = min(best_d, abs(x - 15.5))
                    if has_w and x <= 15.5:
                        best_d = min(best_d, abs(y - 15.5))
                    if has_e and x >= 15.5:
                        best_d = min(best_d, abs(y - 15.5))

                    wobble = (((x * 11 + y * 17) % 5) - 2) * 0.45
                    d = best_d + wobble
                    if d <= 8.8:
                        tile.set(x, y, dirt_1.get(x, y))
                    elif d <= 10.6:
                        dr, dg, db, _ = dirt_1.get(x, y)
                        tile.set(x, y, (int(dr * 0.78), int(dg * 0.72), int(db * 0.65), 255))
            put_tile(row_start + mask, tile)

    build_path_row(32, grass_1)
    build_path_row(48, moss_1)

    sheet.save_png("environment/terrain/terrain_tileset.png")


def build_trees_and_buildings(ref2: ImageBuf) -> None:
    # Trees: 3 x 64x96 = 192x96 from Lembar Sprite Pixel Art Wildroot.png
    trees = ImageBuf(192, 96)
    oak = extract_transparent(ref2, (355, 267, 460, 369), 64, 96, pad=1)
    pine = extract_transparent(ref2, (782, 267, 848, 369), 64, 96, pad=1)
    forest_oak = extract_transparent(ref2, (678, 267, 771, 369), 64, 96, pad=1)
    trees.paste(oak, 0, 0)
    trees.paste(pine, 64, 0)
    trees.paste(forest_oak, 128, 0)
    trees.save_png("environment/trees/trees.png")

    # Homestead Cabin (128x96) & Blacksmith Forge (96x96)
    cabin = extract_transparent(ref2, (749, 657, 948, 793), 128, 96, pad=1)
    cabin.save_png("environment/buildings/homestead_cabin.png")

    forge = extract_transparent(ref2, (966, 657, 1102, 793), 96, 96, pad=1)
    forge.save_png("environment/buildings/blacksmith_forge.png")


def build_props_and_effects(ref2: ImageBuf) -> None:
    # props.png: 14 x 32x32 = 448x32
    props = ImageBuf(448, 32)
    boulder = extract_transparent(ref2, (1365, 273, 1441, 332), 32, 32, pad=1)
    crystal = extract_transparent(ref2, (1445, 870, 1513, 967), 32, 32, pad=1)
    bush = extract_transparent(ref2, (1187, 273, 1238, 332), 32, 32, pad=1)
    campfire1 = extract_transparent(ref2, (1183, 870, 1243, 967), 32, 32, pad=1)
    campfire2 = ImageBuf(32, 32)
    campfire2.paste(campfire1, 0, 0, flip_x=True)
    crate = extract_transparent(ref2, (1254, 870, 1298, 967), 32, 32, pad=2)
    chest = extract_transparent(ref2, (1373, 870, 1437, 967), 32, 32, pad=2)
    signpost = extract_transparent(ref2, (1084, 870, 1123, 967), 32, 32, pad=1)
    pillar = extract_transparent(ref2, (1305, 348, 1348, 374), 32, 32, pad=2)
    fence = extract_transparent(ref2, (1000, 870, 1063, 916), 32, 32, pad=1)

    props.paste(boulder, 0, 0)
    props.paste(crystal, 32, 0)
    props.paste(bush, 64, 0)
    props.paste(campfire1, 96, 0)
    props.paste(campfire2, 128, 0)
    props.paste(crate, 160, 0)
    props.paste(chest, 192, 0)
    props.paste(signpost, 224, 0)
    props.paste(pillar, 256, 0)
    props.paste(fence, 13 * 32, 0)

    # Crops (9..12): Seeds, Sprout, Red Herb, Sun Berry
    # 9: Seeds
    for sx, sy in [(11, 20), (18, 19), (14, 25), (19, 25)]:
        props.fill_rect(9 * 32 + sx, sy, 3, 2, rgba("#ebd69e"))
    # 10: Sprout
    props.fill_rect(10 * 32 + 15, 20, 2, 7, rgba("#48963b"))
    props.fill_rect(10 * 32 + 11, 18, 4, 3, rgba("#75cf5b"))
    props.fill_rect(10 * 32 + 17, 17, 4, 3, rgba("#75cf5b"))
    # 11: Red Herb (from flowers in VegProps)
    herb_crop = extract_transparent(ref2, (1120, 273, 1172, 332), 32, 32, pad=3)
    props.paste(herb_crop, 11 * 32, 0)
    # 12: Sun Berry (from berry bush)
    berry_crop = extract_transparent(ref2, (784, 868, 821, 913), 32, 32, pad=4)
    props.paste(berry_crop, 12 * 32, 0)

    props.save_png("environment/props/props.png")

    # Slash VFX (48x48 x 2 = 96x48)
    fx = ImageBuf(96, 48)
    for idx, (bright, glow) in enumerate([
        ((240, 252, 255, 245), (110, 210, 255, 180)),
        ((255, 240, 200, 245), (255, 115, 55, 185)),
    ]):
        ox = idx * 48
        for y in range(6, 42):
            for x in range(16, 44):
                dx = x - 18
                dy = y - 24
                d = (dx * dx + dy * dy) ** 0.5
                if 14.0 <= d <= 23.0 and dx >= 1:
                    fx.set(ox + x, y, bright if d >= 18.5 else glow)
    fx.save_png("effects/slash_fx.png")


def build_characters(ref_char: ImageBuf) -> None:
    # Extract 4-direction animated character sheet from Lembar Sprite Karakter Wildroot RPG.png
    # 9 cols x 4 rows (32x48 frames):
    # Row 0=Down, Row 1=Left, Row 2=Right, Row 3=Up
    # Col 0=Idle, Col 1..4=Walk (4-frame step), Col 5..8=Unarmed forward Run lunges for modular swing
    rows_y = [
        (92, 170, 0.56, 0.61),   # Down (~39px tall)
        (201, 278, 0.575, 0.63), # Left
        (309, 384, 0.585, 0.64), # Right
        (418, 490, 0.63, 0.66),  # Up
    ]
    col_xs = [
        (350, 391),  # Col 0: Idle 0
        (554, 595),  # Col 1: Walk 0
        (601, 642),  # Col 2: Walk 1
        (647, 687),  # Col 3: Walk 2
        (692, 733),  # Col 4: Walk 3
        (764, 801),  # Col 5: Attack lunge 0 (Run 0)
        (801, 837),  # Col 6: Attack lunge 1 (Run 1)
        (873, 909),  # Col 7: Attack lunge 2 (Run 3)
        (944, 980),  # Col 8: Attack recover (Run 5)
    ]

    sheet = ImageBuf(32 * 9, 48 * 4)
    down_base = ImageBuf(32, 48)
    for r, (y0, y1, base_scale, run_scale) in enumerate(rows_y):
        for col, (x0, x1) in enumerate(col_xs):
            sc = run_scale if col >= 5 else base_scale
            frame = extract_transparent_fixed(ref_char, (x0, y0, x1, y1), 32, 48, fixed_scale=sc, pad_bottom=1)
            sheet.paste(frame, col * 32, r * 48)
            if r == 0 and col == 0:
                down_base = frame

    sheet.save_png("characters/player/player_unarmed.png")

    # Elder Rowan NPC: sage teal-blue scarf (neck y=23..32 only) & silver hair (head y<23 only)
    npc = ImageBuf(64, 48)
    rowan = ImageBuf(32, 48)
    for y in range(48):
        for x in range(32):
            cr, cg, cb, ca = down_base.get(x, y)
            if ca == 0:
                continue
            is_scarf_band = 23 <= y <= 31 and cr > 105 and (cr - max(cg, cb)) > 35 and cg < 100
            is_skin = y >= 15 and cr >= 165 and cg >= 110 and (cr - cb) > 25
            is_dark_detail = max(cr, cg, cb) < 62
            is_silver_armor = abs(cr - cb) < 20 and cr > 130
            is_hair = y < 23 and not is_skin and not is_dark_detail and not is_silver_armor and cr > cb + 5
            if is_scarf_band:
                rowan.set(x, y, (int(cr * 0.25), min(255, int(cr * 0.56 + cg * 0.3)), min(255, int(cr * 0.9 + cb * 0.25)), ca))
            elif is_hair:
                lum = min(246, int((cr + cg + cb) / 3 * 1.58 + 46))
                rowan.set(x, y, (lum, lum, min(255, lum + 8), ca))
            else:
                rowan.set(x, y, (cr, cg, cb, ca))
    npc.paste(rowan, 0, 0)
    npc.paste(rowan, 32, -1)
    npc.save_png("characters/npc/elder_rowan.png")


def build_enemies(ref2: ImageBuf, ref3: ImageBuf) -> None:
    # 1. Green Slime (32x32 x 4 = 128x32)
    slime = ImageBuf(128, 32)
    s_frames = [
        extract_transparent(ref2, (117, 658, 148, 692), 32, 32, pad=2),
        extract_transparent(ref2, (156, 658, 187, 692), 32, 32, pad=2),
        extract_transparent(ref2, (195, 658, 227, 692), 32, 32, pad=2),
        extract_transparent(ref2, (46, 658, 95, 692), 32, 32, pad=2),
    ]
    for i, f in enumerate(s_frames):
        slime.paste(f, i * 32, 0)
    slime.save_png("characters/enemies/slime/slime_green.png")

    # 2. Wild Boar (48x36 x 4 = 192x36)
    boar = ImageBuf(192, 36)
    b_frames = [
        extract_transparent(ref2, (465, 730, 501, 782), 48, 36, pad=1),
        extract_transparent(ref2, (506, 730, 541, 782), 48, 36, pad=1),
        extract_transparent(ref2, (596, 730, 651, 782), 48, 36, pad=1),
        extract_transparent(ref2, (547, 730, 586, 782), 48, 36, pad=1),
    ]
    for i, f in enumerate(b_frames):
        boar.paste(f, i * 48, 0)
    boar.save_png("characters/enemies/wolf/boar.png")

    # 3. Stone Golem from Panduan Visual Aset.png (48x48 x 4 = 192x48)
    golem_base = extract_transparent(ref3, (1258, 468, 1380, 547), 48, 48, pad=1)
    golem_angry = tint_image(golem_base, 1.25, 0.85, 0.85)
    golem = ImageBuf(192, 48)
    golem.paste(golem_base, 0, 0)
    golem.paste(golem_base, 48, -1)
    golem.paste(golem_base, 96, 1)
    golem.paste(golem_angry, 144, 0)
    golem.save_png("characters/enemies/golem/golem.png")

    # 4. Crag Titan Boss (64x64 x 4 = 256x64): Ancient Overlord from Panduan Visual Aset
    titan_base = extract_transparent(ref3, (1258, 468, 1380, 547), 64, 64, pad=1)
    titan_ember = tint_image(titan_base, 1.25, 0.78, 0.65)
    titan_slam = tint_image(titan_base, 1.45, 0.60, 0.50)
    titan = ImageBuf(256, 64)
    titan.paste(titan_ember, 0, 0)
    titan.paste(titan_ember, 64, -2)
    titan.paste(titan_ember, 128, 1)
    titan.paste(titan_slam, 192, 0)
    titan.save_png("characters/enemies/boss/titan_boss.png")


def build_weapons_and_items(ref2: ImageBuf, ref_char: ImageBuf) -> None:
    # Isolate all 4 full-length swords from Senjata panel, aligned +45deg top-right for modular grip
    sword_sprites = extract_panel_components(ref_char, (1095, 775, 1345, 915), 32, 32, pad=1, rotate_deg=18, min_pixels=200)
    if len(sword_sprites) >= 4:
        # Carved Oak Wooden Sword from Sword 0 (recolor upper steel blade to warm oak while keeping gold hilt)
        wooden = ImageBuf(32, 32)
        for y in range(32):
            for x in range(32):
                r, g, b, a = sword_sprites[0].get(x, y)
                if a == 0:
                    continue
                in_blade_half = (x + (31 - y)) > 23
                is_blade_metal = in_blade_half and max(r, g, b) > 85 and (b >= r - 28)
                if is_blade_metal:
                    lum = (r + g + b) / 3.0
                    wooden.set(x, y, (min(255, int(lum * 0.98 + 18)), min(255, int(lum * 0.64 + 8)), int(lum * 0.32), a))
                else:
                    wooden.set(x, y, (r, g, b, a))
        wooden.save_png("weapons/wooden_sword.png")
        sword_sprites[1].save_png("weapons/iron_sword.png")
        sword_sprites[2].save_png("weapons/golem_blade.png")
        sword_sprites[3].save_png("weapons/titan_blade.png")

    # Items extracted from ItemsRow1 & ItemsRow2
    item_boxes = {
        "healing_potion.png": (516, 868, 546, 913),
        "titan_elixir.png": (568, 868, 598, 913),
        "berserk_brew.png": (620, 868, 650, 913),
        "herb_seed.png": (672, 868, 714, 913),
        "berry_seed.png": (672, 868, 714, 913),
        "red_herb.png": (784, 868, 821, 913),
        "sun_berry.png": (838, 868, 873, 913),
        "roasted_berry.png": (732, 868, 772, 913),
        "iron_shard.png": (899, 868, 928, 913),
        "stone.png": (518, 926, 571, 969),
        "wood.png": (597, 926, 648, 969),
        "ancient_core.png": (815, 926, 847, 969),
        "titan_crest.png": (878, 926, 918, 969),
        "slime_gel.png": (117, 658, 148, 692),
        "beast_fang.png": (148, 884, 196, 941),
        "tough_hide.png": (670, 926, 714, 969),
    }
    for fname, box in item_boxes.items():
        it = extract_transparent(ref2, box, 32, 32, pad=3, align_bottom=False)
        if fname == "berry_seed.png":
            it = tint_image(it, 1.25, 0.95, 0.65)
        elif fname == "berserk_brew.png":
            it = tint_image(it, 1.35, 1.05, 0.55)
        it.save_png(f"items/{fname}")


def main() -> None:
    ref1 = read_png(os.path.join(REF_DIR, "Lembar Aset Pixel Art Wildroot.png"))
    ref2 = read_png(os.path.join(REF_DIR, "Lembar Sprite Pixel Art Wildroot.png"))
    ref3 = read_png(os.path.join(REF_DIR, "Panduan Visual Aset.png"))
    ref_char = read_png(os.path.join(REF_DIR, "Lembar Sprite Karakter Wildroot RPG.png"))

    build_terrain_tileset(ref1, ref2)
    build_trees_and_buildings(ref2)
    build_props_and_effects(ref2)
    build_characters(ref_char)
    build_enemies(ref2, ref3)
    build_weapons_and_items(ref2, ref_char)
    print("Extracted real Detailed Pixel Art assets from references into:", ASSETS_DIR)


if __name__ == "__main__":
    main()
