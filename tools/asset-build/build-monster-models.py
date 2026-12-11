"""Build animated Three.js mesh assets from the project's eight-view monster sheets."""

import base64
import io
import json
import struct
import zlib
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[2] / 'assets/art/monsters'
OUTPUT = ROOT / 'models'
STEP = 5
# The illustrations look down on the creature. The foot anchor is forward of
# the centre of the footprint in the front view.
PITCH = np.deg2rad(19)
ANGLES = np.arange(8) * np.pi / 4
VIEWS = np.stack((-np.sin(ANGLES) * np.cos(PITCH), np.full(8, np.sin(PITCH)),
                  np.cos(ANGLES) * np.cos(PITCH)), axis=1)
CORNERS = np.array([[x, y, z] for x in (0, 1) for y in (0, 1) for z in (0, 1)])
EDGES = [(a, b) for a in range(8) for b in range(a + 1, 8)
         if np.abs(CORNERS[a] - CORNERS[b]).sum() == 1]
ORIGIN = np.array([-135, -25, -135])
GRID = np.moveaxis(np.indices((55, 55, 55), dtype=np.int16), 0, -1) * STEP + ORIGIN


def project(points, view):
    x, y, z = points.T
    c, s = np.cos(ANGLES[view]), np.sin(ANGLES[view])
    return np.stack((128 + c*x + s*z, 204 - np.cos(PITCH)*y +
                     np.sin(PITCH)*(-s*x + c*z)), axis=-1)


def build_frame(images, frame):
    votes = np.zeros(GRID.shape[:3], dtype=np.int8)
    for view, image in enumerate(images):
        u, v = project(GRID.reshape(-1, 3), view).round().astype(int).T
        valid = (u >= 0) & (u < 256) & (v >= 0) & (v < 256)
        hits = valid & (image[np.clip(v, 0, 255), np.clip(u, 0, 255), 3] > 85)
        votes += hits.reshape(votes.shape)
    # The drawings are independent poses. A majority hull preserves limbs that
    # overlap or shift slightly between the eight reference views.
    inside = votes >= 5
    for axis in range(3):
        inside.swapaxes(0, axis)[[0, -1]] = False
    masks = np.stack([inside[x:x+54, y:y+54, z:z+54] for x, y, z in CORNERS], axis=-1)
    cells = np.argwhere(masks.any(axis=-1) & ~masks.all(axis=-1))
    cell_masks = masks[tuple(cells.T)]
    sums = np.zeros(cells.shape, dtype=float)
    counts = np.zeros(len(cells), dtype=int)
    for a, b in EDGES:
        cuts = cell_masks[:, a] != cell_masks[:, b]
        sums[cuts] += (CORNERS[a] + CORNERS[b]) * .5
        counts += cuts
    vertices = (cells + sums / counts[:, None]) * STEP + ORIGIN
    ids = np.full(masks.shape[:3], -1, dtype=int)
    ids[tuple(cells.T)] = np.arange(len(cells))
    faces = []
    for axis in range(3):
        begin = [slice(None)] * 3
        end = begin.copy()
        begin[axis], end[axis] = slice(None, -1), slice(1, None)
        edges = np.argwhere(inside[tuple(begin)] != inside[tuple(end)])
        side = inside[tuple(edges.T)]
        offsets = np.zeros((4, 3), dtype=int)
        offsets[:, (axis+1) % 3] = [-1, 0, 0, -1]
        offsets[:, (axis+2) % 3] = [-1, -1, 0, 0]
        quads = ids[tuple((edges[:, None, :] + offsets).transpose(2, 0, 1))]
        quads[~side] = quads[~side, ::-1]
        faces.extend([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    triangles = np.concatenate(faces)
    pts = vertices[triangles]
    normals = np.cross(pts[:, 1]-pts[:, 0], pts[:, 2]-pts[:, 0])
    centroids = pts.mean(axis=1)
    scores = normals @ VIEWS.T / np.maximum(np.linalg.norm(normals, axis=1)[:, None], 1e-6)
    projected = []
    for view, image in enumerate(images):
        uv = project(vertices, view)
        projected.append(uv)
        u, v = np.clip(project(centroids, view).round().astype(int), 0, 255).T
        scores[:, view] -= 3 * (image[v, u, 3] < 128)
    preferred = scores.argmax(axis=1)
    # Duplicate seam vertices so each textured triangle belongs to one view.
    keys, indices = np.unique((triangles*8 + preferred[:, None]).ravel(), return_inverse=True)
    source, views = np.divmod(keys, 8)
    points = vertices[source]
    assert len(points) < 65536 and len(triangles) > 0
    uv = np.stack(projected)[views, source]
    uv = np.clip(uv, 1, 254)
    uv[:, 0] = (frame*256 + uv[:, 0]) / 1024
    uv[:, 1] = 1 - (views*256 + uv[:, 1]) / 2048
    raw = b''.join((struct.pack('<I', len(points)), np.rint(points*8).astype('<i2').tobytes(),
                    np.rint(uv*65535).astype('<u2').tobytes(), indices.astype('<u2').tobytes()))
    packed = base64.b64encode(zlib.compress(raw, level=6)).decode('ascii')
    return packed, points[:, 1].min(), points[:, 1].max()


def texture_for(image):
    # Fill the few pixels outside an inconsistent silhouette with nearby pigment
    # so a textured side or sole remains solid at UV seams.
    pixels = np.array(image)
    rgb, valid = pixels[:, :, :3].copy(), pixels[:, :, 3] >= 96
    for _ in range(12):
        previous = valid.copy()
        for axis, shift in [(0, 1), (0, -1), (1, 1), (1, -1)]:
            extend = ~valid & np.roll(previous, shift, axis=axis)
            rgb[extend] = np.roll(rgb, shift, axis=axis)[extend]
            valid |= extend
    rgb[~valid] = [74, 63, 53]
    texture = io.BytesIO()
    atlas = Image.fromarray(rgb).resize((512, 1024), Image.Resampling.LANCZOS)
    atlas.putalpha(image.getchannel('A').resize(atlas.size, Image.Resampling.LANCZOS))
    atlas.save(texture, 'WEBP', quality=86, exact=True)
    return base64.b64encode(texture.getvalue()).decode('ascii')


def build(path):
    image = Image.open(path).convert('RGBA')
    frames, heights = [], []
    for frame in range(4):
        views = [np.array(image.crop((frame*256, v*256, (frame+1)*256, (v+1)*256))) for v in range(8)]
        mesh, low, high = build_frame(views, frame)
        frames.append(mesh)
        heights.append((low, high))
    data = dict(frames=frames, bottom=float(min(a for a, b in heights)), top=float(max(b for a, b in heights)),
                texture=texture_for(image))
    number = path.name.split('-')[1]
    (OUTPUT / f'monster-{number}.js').write_text(
        f'MonsterModelData["{number}"]=' + json.dumps(data, separators=(',', ':')) + ';\n', encoding='ascii')


if __name__ == '__main__':
    OUTPUT.mkdir(exist_ok=True)
    for sheet in sorted((ROOT / 'movement').glob('monster-??-move.png')):
        build(sheet)
