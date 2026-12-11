"""Bake eight dagger key views into combat64 pages (Pillow, NumPy, OpenCV)."""

import base64
import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'art-source/characters/heyun/dagger8'
ART = ROOT / 'assets/art/ch/topdown/heyun'
SIZE = (192, 240)
VIEWS = ('S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW')


def load_view(name):
    if name == 'SE':
        frames = []
        for index in range(1, 9):
            with Image.open(SOURCE / f'slash-SE-{index:02}.png') as original:
                frame = Image.new('RGBA', SIZE)
                frame.alpha_composite(original.resize((179, 240), Image.Resampling.LANCZOS), (6, 0))
                frames.append(frame)
        return frames
    with Image.open(SOURCE / f'slash-{name}-keys.webp') as sheet:
        frames = []
        for index in range(8):
            x, y = index % 4 * SIZE[0], index // 4 * SIZE[1]
            frames.append(sheet.crop((x, y, x + SIZE[0], y + SIZE[1])).convert('RGBA'))
        return frames


def connected_silhouette(pixels):
    # These back views contain only the character. An isolated patch cannot
    # represent a visible dagger: the blade must meet either hand or silhouette.
    alpha = pixels[:, :, 3]
    n, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 32).astype('uint8'))
    if n > 2:
        main = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
        keep = cv2.dilate((labels == main).astype('uint8'), np.ones((3, 3), 'uint8'))
        pixels[keep == 0] = 0


def between_views(first, second, estimator, grid, steps=range(1, 8), rear=False):
    # Premultiplied colours keep invisible edge colours out of warped pixels.
    keys = [np.array(im.convert('RGBa')) for im in (first, second)]
    gray = [cv2.cvtColor(key[:, :, :3], cv2.COLOR_RGB2GRAY) for key in keys]
    forward = estimator.calc(gray[0], gray[1], None)
    backward = estimator.calc(gray[1], gray[0], None)
    if rear:
        # At disappearing contours there is no valid pixel correspondence.
        # Damp unconfirmed vectors instead of transporting the hidden hand
        # onto the back of the cape when synthesizing a neighbouring view.
        checked = []
        for flow, inverse in ((forward, backward), (backward, forward)):
            reverse = cv2.remap(inverse, grid + flow, None, cv2.INTER_LINEAR)
            error = np.linalg.norm(flow + reverse, axis=2, keepdims=True)
            checked.append(flow / (1 + (error / 5) ** 2))
        forward, backward = checked
    yield first
    for step in steps:
        # Sample the nearer painted surface to keep fine facial lines and the
        # weapon opaque when the other view occludes them behind the cape.
        index = int(step >= 4)
        flow = (forward, backward)[index]
        amount = min(step, 8 - step) / 8
        sample = grid
        for _ in range(4):
            displacement = cv2.remap(flow, sample, None, cv2.INTER_LINEAR)
            sample = grid - displacement * amount
        pixels = cv2.remap(keys[index], sample, None, cv2.INTER_LINEAR)
        if rear:
            connected_silhouette(pixels)
        frame = Image.frombytes('RGBa', SIZE, pixels.tobytes()).convert('RGBA')
        # Align the transformed boots to the same baseline as the keyed poses.
        box = frame.getchannel('A').point(lambda alpha: 255 if alpha > 64 else 0).getbbox()
        if box[3] - box[1] > 227:
            height = round(SIZE[1] * 227 / (box[3] - box[1]))
            frame = frame.resize((SIZE[0], height), Image.Resampling.LANCZOS)
            box = frame.getchannel('A').point(lambda alpha: 255 if alpha > 64 else 0).getbbox()
        aligned = Image.new('RGBA', SIZE)
        aligned.paste(frame, (0, 230 - box[3]))
        yield aligned


def form_view(name, form, estimator, grid):
    with Image.open(SOURCE / f'forms-{name}.webp') as master:
        y = ('thrust', 'rise', 'drop').index(form) * SIZE[1]
        keys = [master.crop((x * SIZE[0], y, (x + 1) * SIZE[0], y + SIZE[1])).convert('RGBA')
                for x in range(4)]
    frames = []
    for i, steps in enumerate(((3,), (1,), (2, 6))):
        frames.extend(between_views(keys[i], keys[i + 1], estimator, grid, steps, name in ('NE', 'N', 'NW')))
    return frames + [keys[-1]]


def build(form, rear_only=False):
    output = ART / 'combat64'
    grid = np.dstack(np.meshgrid(np.arange(SIZE[0]), np.arange(SIZE[1]))).astype('float32')
    estimator = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    views = [load_view(name) if form == 'slash' else form_view(name, form, estimator, grid)
             for name in VIEWS]
    group = 'dagger' if form == 'slash' else f'dagger-{form}'
    for page, current in enumerate(views):
        rear = 2 <= page <= 5
        if rear_only and not rear:
            continue
        sheet = Image.new('RGBA', (SIZE[0] * 8, SIZE[1] * 8))
        following = views[(page + 1) % len(views)]
        for col, pair in enumerate(zip(current, following)):
            for row, frame in enumerate(between_views(*pair, estimator, grid, rear=rear)):
                sheet.paste(frame, (col * SIZE[0], row * SIZE[1]))
        stem = f'{group}-{page}'
        bitmap = output / f'{stem}.webp'
        sheet.save(bitmap, quality=91, method=5)
        encoded = base64.b64encode(bitmap.read_bytes()).decode('ascii')
        (output / f'{stem}.js').write_text(
            f'globalThis.receiveHeyunCombatAtlas("{stem}","data:image/webp;base64,{encoded}");\n',
            encoding='ascii')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--form', choices=('slash', 'thrust', 'rise', 'drop'))
    parser.add_argument('--rear-only', action='store_true', help='Rebuild the pages spanning east through north to west')
    args = parser.parse_args()
    for name in ([args.form] if args.form else ('slash', 'thrust', 'rise', 'drop')):
        build(name, args.rear_only)
