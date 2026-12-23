"""Optional asset preparation: turns the two light switch photos into one WebP.

Regular builds use the checked-in src/assets/desk/switch.webp and need no Python.
To rebuild it: pip install opencv-python numpy pillow, then python3 scripts/pack-switch.py

The left half of the output is on (rocker up), the right half is off (rocker down).
Both halves share one plate, so only the rocker changes when the theme flips.
"""
import cv2
import numpy as np
from PIL import Image

W, H = 700, 1146  # A standard 2.75 x 4.5 inch plate
OUT = (88, 144)  # Each half, 4x its size inside the button
# Plate corners in each photo, clockwise from the top left
CORNERS = {
    'on': [(510, 505), (1397, 501), (1357, 1771), (561, 1776)],
    'off': [(429, 509), (1429, 491), (1393, 1901), (504, 1922)],
}
OPENING = (194, 264, 506, 904)  # Rocker and its frame, on the straightened plate


def straighten(name):
    photo = cv2.imread(f'artwork/desk/switch-{name}.jpeg')
    target = np.float32([(0, 0), (W, 0), (W, H), (0, H)])
    matrix = cv2.getPerspectiveTransform(np.float32(CORNERS[name]), target)
    return cv2.warpPerspective(photo, matrix, (W, H), flags=cv2.INTER_AREA)


def box(x0, y0, x1, y1, feather=0):
    mask = np.zeros((H, W), np.float32)
    mask[y0:y1, x0:x1] = 1
    return cv2.GaussianBlur(mask, (0, 0), feather) if feather else mask


def clean(plate):
    """Paint out the marks on the flat face. Screws and rocker stay untouched."""
    lab = cv2.cvtColor(plate, cv2.COLOR_BGR2LAB).astype(np.float32)
    base = cv2.GaussianBlur(cv2.medianBlur(plate, 151), (0, 0), 12)
    base_lab = cv2.cvtColor(base, cv2.COLOR_BGR2LAB).astype(np.float32)
    marks = ((lab[..., 2] - base_lab[..., 2] > 3) | (base_lab[..., 0] - lab[..., 0] > 9)).astype(np.uint8)
    face = box(48, 560, 652, 1040) - box(198, 0, 508, 912)
    for y in (131, 1033):
        cv2.circle(face, (350, y), 46, 0, -1)
    marks = (marks * (face > 0)).astype(np.uint8)
    marks = cv2.morphologyEx(marks, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    marks = cv2.dilate(marks, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23)))
    marks = (marks * (face > 0)).astype(np.uint8)
    painted = cv2.inpaint(plate, marks, 9, cv2.INPAINT_TELEA)
    smooth = cv2.GaussianBlur(painted, (0, 0), 9)
    soft = cv2.GaussianBlur(marks.astype(np.float32), (0, 0), 3)[..., None]
    return painted * (1 - soft) + smooth * soft


def light(image):
    """Neutralise the blue room cast and lift the plate to a warm white."""
    x = np.clip(image / 255, 0, 1) * np.array([1.0, 1.0, 1.035])
    return np.clip(1.0 * (x / 0.80), 0, 1.25) ** 0.72


def shade(image, name):
    """Deepen the light the photos already show so the tilt survives at small sizes."""
    x0, y0, x1, y1 = 226, 302, 474, 878
    mask = box(x0, y0, x1, y1, 1.2)
    v = np.clip((np.arange(H) - y0) / (y1 - y0), 0, 1)
    if name == 'on':  # Top pressed in, lower half catches the light
        ramp = np.where(v < 0.5, 0.81 + 0.16 * v, 1.05 + 0.05 * v)
    else:  # Bottom pressed in, upper half leans out under its lip
        ramp = np.where(v < 0.5, 1.06 - 0.10 * v, 0.88 - 0.16 * (v - 0.5))
    ramp = cv2.GaussianBlur(ramp.astype(np.float32).reshape(-1, 1), (0, 0), 7)
    tint = np.array([0.965, 1.0, 1.005])  # Match the warmer plate
    image = image * (1 + mask[..., None] * (tint - 1))
    image = image * (1 + mask[..., None] * (ramp[:, None, :] - 1))
    # The raised end throws a short shadow into the frame.
    drop = box(230, 874, 482, 890, 4) if name == 'on' else box(470, 306, 482, 560, 3)
    lip = box(230, 866, 470, 874, 1.2) if name == 'on' else box(230, 306, 470, 324, 1.2)
    image = image * (1 - 0.55 * drop[..., None])
    return image + 0.16 * lip[..., None]


plate = clean(straighten('on'))
frames = []
for name in ('on', 'off'):
    source = straighten(name).astype(np.float32)
    ring = (box(170, 240, 530, 930) - box(*OPENING)) > 0
    source *= np.median(plate[ring], 0) / np.median(source[ring], 0)
    blend = box(*OPENING, 4)[..., None]
    image = shade(light(plate * (1 - blend) + source * blend), name)
    image = np.clip(image, 0, 1)
    alpha = np.zeros((H, W), np.uint8)
    r, inset = 12, 4
    cv2.rectangle(alpha, (inset + r, inset + r), (W - inset - r, H - inset - r), 255, -1)
    alpha = cv2.dilate(alpha, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2))
    rgba = np.dstack([(image[..., ::-1] * 255).astype(np.uint8), alpha])
    frames.append(Image.fromarray(rgba).resize(OUT, Image.LANCZOS))
sheet = Image.new('RGBA', (OUT[0] * 2, OUT[1]))
for i, frame in enumerate(frames):
    sheet.paste(frame, (i * OUT[0], 0))
sheet.save('src/assets/desk/switch.webp', quality=90, method=6)
