"""Render an illustrative adaptation of Pezon, Schmutz & Gerstner (2024).

https://www.biorxiv.org/content/10.1101/2024.02.28.582565v1.full-text
CC BY 4.0. The sample positions are synthetic and the palette is customized.
Requires NumPy.
"""

from pathlib import Path

import numpy as np

# Hand-traced centerline of the reference. Depth sets the crossing order.
# Each row contains x, y, depth and local scatter in image coordinates.
PATH = np.array([
    [156, 80, 20, 5], [174, 85, 17, 5], [180, 103, 10, 5],
    [174, 122, 0, 5], [159, 130, -8, 4], [143, 118, -15, 4],
    [123, 86, -21, 4], [101, 55, -23, 4], [77, 29, -22, 4],
    [57, 21, -19, 4], [41, 36, -10, 5], [32, 68, 0, 6],
    [29, 104, 7, 6], [36, 138, 12, 6], [53, 153, 16, 5],
    [76, 144, 20, 5], [100, 117, 24, 5], [125, 92, 23, 5],
])
COLORS = [
    "e5367a", "ed6751", "e9c748", "91c953", "4cbc86", "24b8a8",
    "21a5c4", "3170bb", "283691", "3c3698", "862f91", "ce287a",
]


def curve(t):
    """Interpolate along the loop with a closed Catmull–Rom spline."""
    i = t.astype(int)
    u = (t - i)[:, None]
    a, b, c, d = (PATH[(i + j) % len(PATH)] for j in (-1, 0, 1, 2))
    return b + 0.5 * (
        u * (c - a)
        + u**2 * (2*a - 5*b + 4*c - d)
        + u**3 * (3*(b - c) + d - a)
    )


def render(count=23_000):
    rng = np.random.default_rng(42)
    t = rng.uniform(0, len(PATH), count)
    states = curve(t)
    spread = 1.03 * states[:, 3] * rng.choice([1, 1.4], count, p=[0.92, 0.08])
    points = states[:, :3] + spread[:, None] * rng.normal(size=(count, 3))
    depth = points[:, 2] / 38

    phase = (t + 1.15) * len(COLORS) / len(PATH)
    palette = np.array([list(bytes.fromhex(c)) for c in COLORS])
    colors = np.column_stack([
        np.interp(phase, np.arange(len(COLORS)), channel, period=len(COLORS))
        for channel in palette.T
    ])
    colors += rng.normal(0, 8, (count, 1)) + depth[:, None] * 5
    colors = np.clip(colors, 0, 255).astype(np.uint8)

    radii = 0.87 * rng.uniform(0.65, 1.32, count)
    # Use hundredths of a unit to keep SVG coordinates compact.
    xy = np.rint(points[:, :2] * 100).astype(int)
    sizes = np.rint(radii * 100).astype(int)
    yield '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20400 17600">'
    yield '<title>Neural manifold adapted from Pezon et al. (2024)</title>'
    # Apply opacity once so overlapping dots retain the original translucency.
    yield '<g opacity=".84">'
    for i in np.argsort(depth):
        x, y = xy[i]
        color = colors[i].tobytes().hex()
        yield f'<circle cx="{x}" cy="{y}" r="{sizes[i]}" fill="#{color}"/>'
    yield '</g></svg>'


if __name__ == "__main__":
    output = Path(__file__).resolve().parents[1] / "images" / "neural-manifold.svg"
    temporary = output.with_name(".manifold.svg")
    temporary.write_text("\n".join(render()) + "\n", encoding="utf-8")
    temporary.replace(output)
