import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / "public" / "icons"


def chunk(kind, data):
    payload = kind + data
    return struct.pack(">I", len(data)) + payload + struct.pack(">I", zlib.crc32(payload) & 0xFFFFFFFF)


def inside_rounded_rect(x, y, left, top, right, bottom, radius):
    if x < left or x > right or y < top or y > bottom:
        return False
    cx = min(max(x, left + radius), right - radius)
    cy = min(max(y, top + radius), bottom - radius)
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius**2 or (
        left + radius <= x <= right - radius or top + radius <= y <= bottom - radius
    )


def blend(dst, src):
    sr, sg, sb, sa = src
    dr, dg, db, da = dst
    alpha = sa + da * (1 - sa)
    if alpha == 0:
        return (0, 0, 0, 0)
    return (
        (sr * sa + dr * da * (1 - sa)) / alpha,
        (sg * sa + dg * da * (1 - sa)) / alpha,
        (sb * sa + db * da * (1 - sa)) / alpha,
        alpha,
    )


def pixel(size, x, y):
    samples = 4
    acc = [0.0, 0.0, 0.0, 0.0]
    for sy in range(samples):
        for sx in range(samples):
            px = x + (sx + 0.5) / samples
            py = y + (sy + 0.5) / samples
            nx = px / size
            ny = py / size
            color = (0.0, 0.0, 0.0, 0.0)

            margin = size * 0.055
            radius = size * 0.22
            if inside_rounded_rect(px, py, margin, margin, size - margin, size - margin, radius):
                t = (nx + ny) / 2
                color = ((88 + 58 * t) / 255, (91 - 6 * t) / 255, (232 - 15 * t) / 255, 1.0)

            cx = size * 0.5
            cy = size * 0.53
            dist = ((px - cx) ** 2 + (py - cy) ** 2) ** 0.5
            outer = size * 0.245
            inner = size * 0.145
            if dist <= outer:
                color = blend(color, (255, 255, 255, 1.0))
            if dist <= inner:
                color = blend(color, ((94 + 45 * t) / 255, (96 - 2 * t) / 255, (232 - 20 * t) / 255, 1.0))
            if dist <= size * 0.052:
                color = blend(color, (255, 255, 255, 0.88))

            dot_dist = ((px - size * 0.69) ** 2 + (py - size * 0.31) ** 2) ** 0.5
            if dot_dist <= size * 0.045:
                color = blend(color, (255, 255, 255, 0.95))

            for index, value in enumerate(color):
                acc[index] += value / (samples * samples)

    return tuple(max(0, min(255, round(value * 255))) for value in acc)


def write_png(size):
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            row.extend(pixel(size, x, y))
        rows.append(bytes(row))
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(
        b"IDAT", zlib.compress(b"".join(rows), 9)
    ) + chunk(b"IEND", b"")
    (ICONS / f"{size}x{size}.png").write_bytes(png)


ICONS.mkdir(parents=True, exist_ok=True)
for dimension in (16, 32, 48, 96, 128):
    write_png(dimension)
