"""Draw two linked synthetic neural manifolds with NumPy and Pillow 11.2+."""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SAMPLES = 460
TRAILS = 32
COLORS = [
    "e5367a", "ed6751", "e9c748", "91c953", "4cbc86", "24b8a8",
    "21a5c4", "3170bb", "283691", "3c3698", "862f91", "ce287a",
]


def loop(t, side):
    """Trace opposite strands of a Hopf link, then tilt it towards the viewer."""
    angle = t - 0.32
    radius = 78 + side * 29 * np.cos(angle) + 4 * np.cos(3*t - 0.6)
    x = radius * np.cos(t)
    y = 0.9 * radius * np.sin(t) + 4 * np.sin(2*t - 0.5)
    z = side * 29 * np.sin(angle) + 8 * np.cos(2*t + 0.45)

    tilt, turn = 0.56, 0.43
    y, z = y*np.cos(tilt) - z*np.sin(tilt), z*np.cos(tilt) + y*np.sin(tilt)
    return np.column_stack((x*np.cos(turn) - y*np.sin(turn),
                            x*np.sin(turn) + y*np.cos(turn), z))


def trajectories(rng):
    t = np.linspace(0, 2*np.pi, SAMPLES, endpoint=False)
    palette = np.array([list(bytes.fromhex(c)) for c in COLORS])
    modes = np.arange(1, 28)
    for side in (-1, 1):
        center = loop(t, side)
        for _ in range(TRAILS):
            # Periodic noise keeps each trajectory continuous across the seam.
            waves = np.sin(t[:, None] * modes + rng.uniform(0, 2*np.pi, len(modes)))
            drift = waves @ (rng.normal(size=(len(modes), 3)) / modes[:, None]**0.9)
            amplitude = rng.uniform(2.3, 6.9)
            points = center + amplitude * drift + rng.normal(0, 0.92, center.shape)
            phase = (t + 0.29 + side * 0.775 + rng.normal(0, 0.045)) / (2*np.pi)
            colors = np.column_stack([
                np.interp(phase * len(COLORS), np.arange(len(COLORS)), channel, period=len(COLORS))
                for channel in palette.T
            ])
            yield points, colors


def render():
    rng = np.random.default_rng(42)
    xyz, colors = map(np.vstack, zip(*trajectories(rng)))
    depth = xyz[:, 2] / 75
    colors += rng.normal(0, 7, (len(xyz), 1)) + depth[:, None] * 8
    colors = np.clip(colors, 0, 255).astype(int)

    # Fit the projection to the canvas, then join samples within each trail.
    size = np.array([272, 236])
    xy = xyz[:, :2]
    extent = np.ptp(xy, axis=0)
    xy = (xy - xy.min(axis=0) - extent/2) * min((size - 6) / extent) + size/2
    xy *= 8
    previous = np.roll(xy.reshape(-1, SAMPLES, 2), 1, axis=1).reshape(-1, 2)

    image = Image.new("RGBA", tuple(size * 8))
    draw = ImageDraw.Draw(image)
    dots = rng.random(len(xy)) < 0.4
    radii = rng.uniform(0.65, 1.37, len(xy))
    # Depth sorting alternates which strand is visible at each crossing.
    for i in np.argsort(depth):
        ink = (*colors[i], int(194 + 37 * depth[i]))
        draw.line([tuple(previous[i]), tuple(xy[i])], fill=ink, width=7)
        if dots[i]:
            draw.circle(tuple(xy[i]), radii[i] * 8, fill=(*colors[i], 210))
    return image.resize(tuple(size * 4), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    # Publish only complete PNGs while Jekyll is watching the directory.
    output = Path(__file__).resolve().parents[1] / "images" / "neural-manifold.png"
    temporary = output.with_name(".manifold.png")
    render().save(temporary)
    temporary.replace(output)
