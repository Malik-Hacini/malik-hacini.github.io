"""Render a synthetic neural manifold. Requires NumPy and Pillow 11.2 or newer."""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

# Control points around the loop: screen x, screen y, depth, local spread.
STATES = np.array([
    [34, 89, 0, 7], [58, 74, -20, 6], [84, 48, -32, 6],
    [104, 37, -40, 6], [126, 54, -44, 5], [137, 95, -44, 4],
    [141, 153, -30, 5], [153, 187, -15, 6], [183, 179, 0, 7],
    [206, 154, 15, 6], [205, 128, 24, 6], [163, 106, 36, 5],
    [133, 87, 43, 5], [117, 124, 45, 5], [103, 176, 42, 6],
    [78, 201, 34, 7], [52, 185, 26, 7], [40, 137, 15, 6],
])
COLORS = [
    "f16b4f", "e89c29", "b4a32b", "83b63f", "39ae56", "0eb482",
    "0ba8aa", "1483cb", "3f50b2", "8344aa", "d84e9a", "ef5482",
]


def curve(t):
    """Evaluate the closed Catmull–Rom spline at each sample."""
    i = t.astype(int)
    u = (t - i)[:, None]
    a, b, c, d = (STATES[(i + j) % len(STATES)] for j in (-1, 0, 1, 2))
    return b + 0.5 * (
        u * (c - a)
        + u**2 * (2*a - 5*b + 4*c - d)
        + u**3 * (3*(b - c) + d - a)
    )


def render(count=10800):
    rng = np.random.default_rng(42)
    t = rng.uniform(0, len(STATES), count)
    path = curve(t)
    # A wider distribution for a few samples softens the edges of the cloud.
    spread = path[:, 3] * 1.1 * rng.choice([1, 1.77], count, p=[0.9, 0.1])
    points = path[:, :3] + rng.normal(size=(count, 3)) * spread[:, None]
    points[:, 0] *= 1.1
    depth = points[:, 2] / 50

    palette = np.array([list(bytes.fromhex(c)) for c in COLORS])
    phase = t * len(COLORS) / len(STATES)
    rgb = np.column_stack([
        np.interp(phase, np.arange(len(COLORS)), channel, period=len(COLORS))
        for channel in palette.T
    ])
    rgb += 8 * rng.normal(size=(count, 1)) + 3 * depth[:, None]
    rgb = np.clip(rgb, 0, 255).astype(int)
    radii = 1.13 * rng.uniform(0.65, 1.25, count) * (1 + 0.12 * depth)

    # Draw back to front so the two branches cross at different depths.
    scale = 8
    image = Image.new("RGBA", (264 * scale, 232 * scale))
    draw = ImageDraw.Draw(image)
    for i in np.argsort(depth):
        color = (*rgb[i], int(194 + 26 * depth[i]))
        draw.circle(tuple(points[i, :2] * scale), radii[i] * scale, fill=color)
    return image.resize((1056, 928), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    render().save(Path(__file__).resolve().parents[1] / "images" / "neural-manifold.png")
