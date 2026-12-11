"""Bake 64-direction spear animations using the existing Heyun direction art.

Usage: python tools/asset-build/build-heyun-spear64.py (requires Pillow with WebP support).
"""

import argparse
import importlib.util
import json
import math
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'assets/art/ch/topdown/heyun/directions64'
OUT = ROOT / 'assets/art/ch/topdown/heyun/spear64'
WIDTH, HEIGHT = 256, 214
ORIGIN = (128, 163)
COLUMNS, PER_PAGE, DIRECTIONS = 16, 8, 64
UNIT, DEPTH = .52, .61
KEYS = ('A', 'S', 'D', 'Q', 'W', 'E', 'Z', 'X')

spec = importlib.util.spec_from_file_location('sideview', Path(__file__).with_name('build-heyun-sideview.py'))
rig = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = rig
spec.loader.exec_module(rig)
rig.WIDTH, rig.HEIGHT, rig.ORIGIN, rig.SCALE = WIDTH, HEIGHT, ORIGIN, 1
Cel = rig.Cel
INK, TEAL, PALE, GOLD = rig.INK, rig.TEAL, rig.PALE, rig.GOLD


class View:
    def __init__(self, index):
        angle = index * math.tau / DIRECTIONS
        self.sine, self.cosine = math.sin(angle), math.cos(angle)

    def project(self, forward, across, height):
        return (UNIT * (forward * self.sine + across * self.cosine),
                UNIT * (DEPTH * (forward * self.cosine - across * self.sine) - height))

    def depth(self, forward, across):
        return forward * self.cosine - across * self.sine


def body_art(indices):
    result = {}
    # Each cel is the actual idle material for the corresponding direction.
    for page in sorted({index // 8 for index in indices}):
        with Image.open(ART / f'atlas-{page}.png') as atlas:
            for index in (i for i in indices if i // 8 == page):
                y = (index % 8) * 300
                torso = atlas.crop((0, y, 186, y + 199)).convert('RGBA')
                mask = Image.new('L', torso.size)
                ImageDraw.Draw(mask).polygon(
                    [(0, 0), (185, 0), (185, 166), (142, 175), (133, 195), (120, 198),
                     (68, 198), (54, 194), (44, 172), (0, 166)], fill=255)
                silhouette = Image.new('RGBA', torso.size)
                silhouette.paste(torso, (0, 0), mask)
                result[index] = silhouette.resize((89, 95), Image.Resampling.LANCZOS)
    return result


def torso_position(view, pose):
    return view.project(pose.x + pose.tilt * .44, 0, 114 - pose.crouch + pose.lift)


def spear_points(view, clip, pose):
    angle = math.radians(pose.spear)
    rotary = clip.key in ('sweep', 'whirl')
    base = (pose.x + pose.grip_x, 12, pose.lift - pose.grip_y)
    tilt = -math.sin(angle) * (.46 if rotary else 1)
    if clip.key == 'skyfall':
        tilt = max(tilt, (7 - base[2]) / 98)
    axis = (math.cos(angle), math.sin(angle) * .88 if rotary else 0, tilt)

    def sample(distance):
        return tuple(a + b * distance for a, b in zip(base, axis))

    rear, hand, point = (view.project(*sample(distance)) for distance in (-29, 0, 98))
    line = rig.add(point, -hand[0], -hand[1])
    projected_length = max(math.hypot(*line), 1)
    unit = (line[0] / projected_length, line[1] / projected_length)
    return hand, rear, unit, projected_length / 98, view.depth(axis[0], axis[1])


def draw_spear(cel, hand, unit, scale, striking):
    p = lambda d, offset=0: rig.along(hand, unit, d * scale, offset)
    cel.polygon([p(-62, -1.4), p(62, -1.4), p(62, 1.5), p(-62, 1.5)], '#657275', '#243439', 1)
    cel.line([p(-58, -.6), p(63, -.6)], '#c4c5af')
    for d in (-61, -29, 6, 57):
        cel.polygon([p(d, -2), p(d + 5, -2), p(d + 5, 2), p(d, 2)], '#a77c4f', '#4b4034')
        cel.line([p(d, -1), p(d + 4, -1)], GOLD)
    q = p(61, 1.5)
    cel.polygon([q, rig.add(q, -8, 10), rig.add(q, -4, 10), rig.add(q, 2, 2)], '#3d8c7d', '#375750')
    cel.polygon([p(63), p(70, -4.4), p(83, -3.5), p(98), p(82, 3.6), p(70, 4.4)],
                '#71b3a7', '#243e40')
    cel.polygon([p(65), p(71, -3.5), p(83, -2.7), p(98), p(76, -.3)], PALE)
    cel.polygon([p(65), p(79, .25), p(97), p(81, 2.8), p(72, 3.3)], '#468080')
    cel.polygon([p(64), p(69, -2.5), p(73), p(69, 2.5)], '#e4ffef' if striking else GOLD)


def draw_leg(cel, view, pose, forward, lateral, step, near):
    p = pose
    hip = view.project(p.x, lateral * .86, 61 - p.crouch + p.lift)
    knee = view.project(p.x + forward * .52 + 8, lateral, 32 - p.crouch * .38 + p.lift + step * .62)
    boot = view.project(p.x + forward, lateral, p.lift + step)
    ankle = rig.add(boot, 0, -7)
    cloth, light = ('#88705e', '#b6a08c') if near else ('#645146', '#928074')
    rig.limb(cel, hip, knee, 6, 4.6, cloth, light, 1)
    rig.limb(cel, rig.add(knee, 0, -1), ankle, 4.3, 3.6, cloth, light, 1)
    rig.limb(cel, rig.between(knee, ankle, .56), boot, 4.5, 3.5, '#9c826e', '#c2a690', 1)
    toe = view.project(p.x + forward + 7, lateral, p.lift + step)
    cel.oval(rig.add(toe, 0, -1), 5.8, 3.2, '#a38870' if near else '#846b59', INK)
    cel.line([rig.add(toe, -3, -1), rig.add(toe, 3, -1)], '#c0a087')


def draw_arm(cel, shoulder, hand, near):
    span = math.dist(shoulder, hand)
    elbow = rig.add(rig.between(shoulder, hand, .52), -1 if near else 1, max(2, 7 - span * .12))
    cloth, light = ('#b8997f', '#d9bd9f') if near else ('#81695a', '#b59b83')
    rig.limb(cel, shoulder, elbow, 5, 4, cloth, light, 1)
    rig.limb(cel, elbow, hand, 4, 3.2, cloth, light, 1)
    cel.oval(rig.between(elbow, hand, .8), 2.8, 2.8, light, INK)
    cel.oval(hand, 3.4, 3.0, '#edc39d' if near else '#c89b7d', INK)
    cel.line([rig.add(hand, 0, 1), rig.add(hand, 2, 0)], '#a57960')


def draw_character(cel, view, clip, pose, art, frame):
    legs = [(pose.near_foot, 14, max(pose.step, 0)), (pose.far_foot, -14, max(-pose.step, 0))]
    legs.sort(key=lambda leg: view.depth(*leg[:2]))
    for index, (forward, lateral, step) in enumerate(legs):
        draw_leg(cel, view, pose, forward, lateral, step, index == 1)

    p = pose
    hand, rear, axis, scale, facing = spear_points(view, clip, p)
    grip_shoulder = view.project(p.x + p.tilt * .46 + 3, 18, p.lift + 109 - p.crouch)
    rear_shoulder = view.project(p.x + p.tilt * .46 + 3, -18, p.lift + 109 - p.crouch)
    arms = [(view.depth(0, 18), grip_shoulder, hand), (view.depth(0, -18), rear_shoulder, rear)]
    arms.sort(key=lambda arm: arm[0])
    draw_arm(cel, *arms[0][1:], False)
    if facing < -.14:
        draw_spear(cel, hand, axis, scale, frame in clip.hits)

    chest = torso_position(view, p)
    tail = view.project(p.x - 28 - max(p.tilt, 0) * .7, -3, p.lift + 24 - p.crouch)
    hip = view.project(p.x, 0, p.lift + 63 - p.crouch)
    if abs(view.sine) > .27 or view.cosine < .4:
        edge = rig.add(tail, -view.cosine * 16, -7)
        cel.curve(rig.add(chest, -8, 10), [
            (rig.add(chest, -13, 20), rig.add(edge, -9, -16), edge),
            (rig.add(tail, -4, 5), rig.add(tail, 3, 0), rig.add(tail, 8, -3)),
            (rig.add(hip, 11, 5), rig.add(chest, 11, 12), rig.add(chest, 8, 7)),
        ], '#927966', INK)
        cel.line([rig.add(hip, -6, 4), rig.add(tail, 1, -4)], '#c4a58a')

    lean = p.tilt * view.sine * .53
    body = art.rotate(-lean, Image.Resampling.BICUBIC, expand=True)
    cel.paste(body, rig.add(chest, -lean * .11, -18))
    if facing >= -.14:
        draw_spear(cel, hand, axis, scale, frame in clip.hits)
    draw_arm(cel, *arms[1][1:], True)
    if facing >= 0 and abs(view.sine) < .62:
        cel.oval(arms[0][2], 3.1, 2.7, '#d6aa87', INK)


def draw_effects(back, front, view, clip, frame, pose):
    if clip.key in ('rift-lunge', 'fold-counter', 'skyfall'):
        start, stop, forward, height = {
            'rift-lunge': (3, 17, -20, 92), 'fold-counter': (4, 23, -38, 89),
            'skyfall': (10, 29, 90, 132),
        }[clip.key]
        if start <= frame < stop:
            fade = rig.clamp(min((frame - start + 1) / 5, (stop - frame) / 6))
            center = view.project(forward, 0, height)
            rig.rift(back, center, 4 + fade * 5, 13 + fade * 15, fade)
            if clip.key == 'fold-counter':
                rig.rift(back, view.project(47, 0, 91), 4 + fade * 3, 10 + fade * 13, fade * .69)

    for hit in clip.hits:
        elapsed = frame - hit
        ttl = 5 if clip.kind == '技能' else 4
        if not 0 <= elapsed < ttl:
            continue
        life = 1 - elapsed / ttl
        contact = rig.pose_at(clip, hit)
        hand, _, axis, scale, _ = spear_points(view, clip, contact)
        tip = rig.along(hand, axis, 94 * scale)
        if clip.key in ('sweep', 'rise', 'whirl'):
            trail = []
            for i in range(11):
                sample = rig.pose_at(clip, max(0, hit - 3.5 + i * .47))
                hand_at, _, axis_at, scale_at, _ = spear_points(view, clip, sample)
                trail.append(rig.along(hand_at, axis_at, 94 * scale_at))
            back.line(trail, rig.rgba(TEAL, .42 * life), 7)
            front.line(trail, rig.rgba(TEAL, .8 * life), 3.2)
            front.line(trail[2:-1], rig.rgba(PALE, life), 1.2)
            rig.spark(front, tip, life * .8, -31)
        elif clip.key == 'skyfall':
            impact = view.project(105, 0, 3)
            for i in range(14):
                x, y = rig.vector(i * 360 / 14)
                base = view.project(105 + x * (16 + elapsed * 7), y * (16 + elapsed * 7), 1)
                front.polygon([rig.add(base, -3, 0), rig.add(base, x * 4, -life * (8 + i % 4 * 3)),
                               rig.add(base, 3, 1)], rig.rgba(TEAL, life * .82))
            rig.arc(back, impact, 15 + 4 * elapsed, .44, 0, 359, 5, life)
            rig.spark(front, impact, life, -90)
        else:
            rig.streak(front, rig.along(tip, axis, elapsed * 4), axis,
                       (37 if clip.kind == '技能' else 25) * max(.48, scale / UNIT),
                       4.2 if clip.kind == '技能' else 3.1, life)


def raster(view, clip, frame, body):
    pose = rig.pose_at(clip, frame)
    back, front = Cel(), Cel()
    draw_effects(back, front, view, clip, frame, pose)
    draw_character(back, view, clip, pose, body, frame)
    back.image.alpha_composite(front.image)
    return back.image


def page_name(clip, page):
    return f'{clip.key}-{page}.webp'


def build_page(clip, page, art):
    rows = math.ceil(clip.frames * PER_PAGE / COLUMNS)
    sheet = Image.new('RGBA', (WIDTH * COLUMNS, HEIGHT * rows))
    for slot in range(PER_PAGE):
        index = page * PER_PAGE + slot
        view = View(index)
        for frame in range(clip.frames):
            cel = raster(view, clip, frame, art[index])
            x0, y0, x1, y1 = cel.getbbox()
            if not (0 < x0 < x1 < WIDTH and 0 < y0 < y1 < HEIGHT):
                raise RuntimeError(f'Clipped {clip.key}, direction {index}, F{frame}: {cel.getbbox()}')
            offset = slot * clip.frames + frame
            sheet.paste(cel, (offset % COLUMNS * WIDTH, offset // COLUMNS * HEIGHT))
    sheet.save(OUT / page_name(clip, page), 'WEBP', quality=90, method=3, alpha_quality=100)


def manifest():
    data = {
        'fps': rig.FPS, 'directionCount': DIRECTIONS, 'angleStepDegrees': 360 / DIRECTIONS,
        'angleConvention': '0 = down, 16 = right, 32 = up, 48 = left',
        'scalePixelsPerUnit': UNIT, 'depthScale': DEPTH, 'cell': [WIDTH, HEIGHT],
        'origin': list(ORIGIN), 'columns': COLUMNS, 'directionsPerPage': PER_PAGE,
        'clips': [{
            'id': clip.key, 'name': clip.name, 'type': clip.kind, 'description': clip.description,
            'key': key, 'frames': clip.frames, 'hits': clip.hits,
            'pages': [page_name(clip, page) for page in range(DIRECTIONS // PER_PAGE)],
            'root': [[round(p.x, 2), round(p.lift, 2)]
                     for p in (rig.pose_at(clip, frame) for frame in range(clip.frames))],
        } for key, clip in zip(KEYS, rig.CLIPS)],
    }
    text = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    (OUT / 'manifest.json').write_text(text, encoding='utf-8')
    (OUT / 'manifest.js').write_text('globalThis.HeyunSpear64 = ' + text.rstrip() + ';\n', encoding='utf-8')
    return data


def cut(sheet, clip, direction, frame):
    offset = (direction % PER_PAGE) * clip['frames'] + frame
    x = offset % COLUMNS * WIDTH
    y = (offset // COLUMNS) * HEIGHT
    return sheet.crop((x, y, x + WIDTH, y + HEIGHT))


def previews(data, video):
    font = rig.fonts()
    still = Image.new('RGB', (1072, 520), '#101b1d')
    ink = ImageDraw.Draw(still)
    ink.text((16, 12), '鹤允  64 向枪系动画', font=font[34], fill='#f4ecda')
    ink.text((1056, 23), 'Q 裂隙突  ·  24 FPS', font=font[18], fill=TEAL, anchor='rt')
    samples = ['南', '东南', '东', '东北', '北', '西北', '西', '西南']
    charge = data['clips'][3]

    def paint(clip, sheet, index, frame):
        sprite = Image.new('RGBA', (WIDTH, HEIGHT), '#263c36')
        draw = ImageDraw.Draw(sprite)
        x, y = ORIGIN
        for radius in (25, 53, 89, 113):
            draw.ellipse((x - radius, y - radius * DEPTH, x + radius, y + radius * DEPTH),
                         outline='#3d5950', width=1)
        advance, lift = clip['root'][frame]
        dx, dy = View(index).project(advance, 0, 0)
        draw.ellipse((x + dx - 12 + lift * .05, y + dy - 4, x + dx + 12 - lift * .05, y + dy + 4),
                     fill='#152625')
        sprite.alpha_composite(cut(sheet, clip, index, frame))
        return sprite

    for page, filename in enumerate(charge['pages']):
        index = page * PER_PAGE
        at = (16 + (page % 4) * 264, 62 + (page // 4) * 224)
        with Image.open(OUT / filename) as sheet:
            still.paste(paint(charge, sheet, index, charge['hits'][0]), at)
        ink.text((at[0] + 9, at[1] + 8), f'{index:02d} · {samples[page]}',
                 font=font[15], fill='#d5ede2')
    still.save(OUT / 'contact-sheet.png')

    if not video:
        return

    process = subprocess.Popen([
        'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'rawvideo', '-pixel_format', 'rgb24', '-video_size', '1072x320',
        '-framerate', str(rig.FPS), '-i', '-', '-an', '-c:v', 'libx264',
        '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(OUT / 'preview.mp4'),
    ], stdin=subprocess.PIPE)
    try:
        for clip in data['clips']:
            directions = (0, 16, 32, 48)
            sheets = [Image.open(OUT / clip['pages'][index // PER_PAGE]) for index in directions]
            try:
                for frame in range(-3, clip['frames'] + 6):
                    frame = int(rig.clamp(frame, 0, clip['frames'] - 1))
                    card = Image.new('RGB', (1072, 320), '#101b1d')
                    draw = ImageDraw.Draw(card)
                    draw.text((16, 10), f"{clip['key']}  {clip['name']}", font=font[30], fill='#f4ecda')
                    draw.text((1056, 20), '鹤允 · 64 向  /  24 FPS', font=font[18], fill=TEAL, anchor='rt')
                    for slot, (index, sheet) in enumerate(zip(directions, sheets)):
                        at = (16 + slot * 264, 56)
                        card.paste(paint(clip, sheet, index, frame), at)
                        draw.text((at[0] + 8, 64), f'{index:02d} · {samples[index // PER_PAGE]}',
                                  font=font[15], fill='#d5ede2')
                    draw.text((16, 283), clip['description'], font=font[18], fill='#d5ede2')
                    draw.text((1056, 284), f"F{frame:02d} / {clip['frames'] - 1:02d}", font=font[18],
                              fill=GOLD if frame in clip['hits'] else TEAL, anchor='rt')
                    process.stdin.write(card.tobytes())
            finally:
                for sheet in sheets:
                    sheet.close()
    finally:
        process.stdin.close()
        if process.wait() != 0:
            raise RuntimeError('FFmpeg failed to encode the preview.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--clip', choices=[clip.key for clip in rig.CLIPS], help='Rebuild one move.')
    parser.add_argument('--preview-only', action='store_true', help='Reuse the existing atlas pages.')
    parser.add_argument('--video', action='store_true', help='Also encode the preview using FFmpeg.')
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    pages = range(DIRECTIONS // PER_PAGE)
    if not args.preview_only:
        art = body_art(range(DIRECTIONS))
        for clip in rig.CLIPS:
            if args.clip and clip.key != args.clip:
                continue
            for page in pages:
                build_page(clip, page, art)
            print(f'{clip.name}: {DIRECTIONS} × {clip.frames} cels', flush=True)
    if all((OUT / page_name(clip, page)).is_file() for clip in rig.CLIPS for page in pages):
        data = manifest()
        if args.preview_only or not args.clip:
            previews(data, args.video)


if __name__ == '__main__':
    main()
