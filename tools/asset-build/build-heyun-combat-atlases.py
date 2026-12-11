"""Build battle cels from the project's directional body art and a sleeve/weapon rig.

Usage: python tools/asset-build/build-heyun-combat-atlases.py (requires Pillow).
"""

import base64
import json
import math
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'assets/art/ch/topdown/heyun'
OUTPUT = ART / 'combat64'
WIDTH, HEIGHT = 192, 240
ROWS = 8
BODY_WIDTH = 149
BODY_X = (WIDTH - BODY_WIDTH) // 2
FOOT_Y = 229
ACTION_TEXT = (ROOT / 'data/gameplay/heyun-actions.js').read_text(encoding='utf-8')
ACTIONS = json.loads(ACTION_TEXT.split('globalThis.HeyunActions = ', 1)[1].strip().removesuffix(';'))
COLORS = {'edge': '#342b26', 'sleeve': '#968477', 'seam': '#c7b3a0', 'skin': '#e1b9a0'}

# Torso lean, height compression, hand side shift, hand lift, blade sweep.
# The foot anchor is held in place throughout each vertical deformation.
POSES = {
    'basic':  [(-.10, .06, -8, 9, -105), (.18, .04, 11, 25, 36), (.10, .02, 9, 12, 80), (.03, .01, 3, 4, 90)],
    'sweep':  [(-.17, .12, -14, 6, -141), (.24, .06, 14, 25, 62), (.16, .10, 14, 11, 111), (.04, .04, 7, 4, 126)],
    'blade':  [(-.08, .09, -5, 5, -76), (-.14, .12, -9, 11, -94), (.15, .04, 11, 22, 27), (.06, .02, 2, 10, 67)],
    'seam':   [(-.11, .09, -8, 10, -90), (-.15, .13, -11, 17, -108), (.20, .06, 14, 22, 17), (.09, .03, 6, 10, 81)],
    'blink':  [(-.06, .11, -4, 2, 0), (.14, .21, -6, 9, 0), (.26, .15, -9, 11, 0), (.10, .09, 2, 2, 0)],
    'return': [(-.06, .13, -3, 8, 0), (-.20, .18, -8, 11, 0), (.03, .08, 3, 2, 0)],
    'swap':   [(-.03, .07, -4, 18, 0), (.09, .12, 2, 34, 0), (.20, .16, 13, 18, 0), (.07, .07, 5, 8, 0)],
    'seal':   [(-.06, .04, -3, 15, 0), (-.07, .03, 8, 58, 0), (.13, .10, 17, 41, 0), (.06, .04, 5, 19, 0)],
    'hurt':   [(-.18, .10, -5, 5, 0), (-.26, .07, -8, 18, 0), (-.10, .04, -3, 7, 0)],
    'fall':   [(-.14, .07, 0, 6, 0), (-.32, .21, 4, 13, 0), (-.46, .45, 5, 4, 0), (-.62, .64, 4, 1, 0)],
    'heal':   [(-.05, .06, 1, 17, 0), (-.06, .03, 1, 60, 0), (.04, .02, 0, 22, 0)],
}


def transformed_body(body, lean, compression, bearing):
    stretch = 1 - compression
    shear = lean * bearing
    return body.transform(
        body.size, Image.Transform.AFFINE,
        (1, shear / stretch, -shear * FOOT_Y / stretch, 0, 1 / stretch, FOOT_Y * (1 - 1 / stretch)),
        Image.Resampling.BICUBIC,
    )


def offset(point, x, y):
    return point[0] + x, point[1] + y


def limb(draw, shoulder, elbow, hand):
    draw.line((shoulder, elbow, hand), fill=COLORS['edge'], width=14, joint='curve')
    draw.line((shoulder, elbow, hand), fill=COLORS['sleeve'], width=10, joint='curve')
    draw.line((offset(shoulder, -2, -1), offset(elbow, -2, -2), offset(hand, -2, 0)),
              fill=COLORS['seam'], width=2)
    x, y = hand
    draw.rounded_rectangle((x - 4, y - 4, x + 4, y + 5), 3,
                           fill=COLORS['skin'], outline=COLORS['edge'], width=1)


def sword(draw, hand, angle):
    dx, dy = math.sin(angle), math.cos(angle) * .58
    nx, ny = -dy, dx

    def at(distance, side=0):
        return offset(hand, dx * distance + nx * side, dy * distance + ny * side)

    draw.line((at(-12), at(9)), fill='#352a23', width=6)
    draw.polygon((at(8, -4), at(43, -3), at(52), at(42, 3), at(8, 4)), fill='#dce3df', outline='#423d36', width=1)
    draw.polygon((at(9), at(51), at(42, 2.5), at(9, 3)), fill='#798b8e')
    draw.line((at(8, -7), at(8, 7)), fill='#8d735a', width=4)
    draw.line((at(8, -5), at(8, 5)), fill='#cbb195', width=1)


def fallen_body(source, bearing, amount):
    body = source.crop(source.getchannel('A').getbbox())
    scale = 1 - amount * .37
    body = body.resize((round(body.width * scale), round(body.height * scale)), Image.Resampling.LANCZOS)
    body = body.rotate(125 * amount * bearing, Image.Resampling.BICUBIC, expand=True)
    body = body.crop(body.getchannel('A').getbbox())
    if body.width > WIDTH - 6:
        body.thumbnail((WIDTH - 6, HEIGHT), Image.Resampling.LANCZOS)
    result = Image.new('RGBA', source.size)
    result.alpha_composite(body, ((WIDTH - body.width) // 2, FOOT_Y - body.height + 3))
    return result


def cel(source, angle, action, pose):
    lean, compression, reach, lift, sweep = pose
    x, depth = math.sin(angle), math.cos(angle)
    bearing = x + .46 * depth * (1 - abs(x))
    if action == 'fall':
        fall_direction = (1 if x >= 0 else -1) * (.68 + abs(x) * .32)
        return fallen_body(source, fall_direction, compression)
    body = transformed_body(source, lean, compression, bearing)
    hand_side = depth
    shoulder = (WIDTH / 2 + hand_side * (14 - abs(x) * 5) + lean * bearing * 95,
                FOOT_Y - (105 - abs(x) * 7) * (1 - compression))
    hand = offset(shoulder, hand_side * 8 + reach * bearing, 35 - lift)
    elbow = offset(shoulder, hand_side * (9 + abs(reach) * .22), 19 - lift * .35)
    layer = Image.new('RGBA', body.size)
    draw = ImageDraw.Draw(layer)
    if action in ('basic', 'sweep', 'seam', 'blade'):
        sword(draw, hand, angle + math.radians(sweep))
        limb(draw, shoulder, elbow, hand)
    elif action in ('seal', 'swap', 'heal'):
        limb(draw, shoulder, elbow, hand)
        if action == 'seal':
            other = offset(shoulder, -hand_side * (27 - abs(x) * 7), 4)
            second = offset(hand, -hand_side * max(6, 28 - lift * .35) - 5 * abs(x), 3)
            limb(draw, other, offset(other, -hand_side * 5, 16 - lift * .25), second)
        if action == 'heal':
            draw.rounded_rectangle((hand[0] - 4, hand[1] - 10, hand[0] + 5, hand[1] - 1),
                                   2, fill='#6cac9c', outline='#314b44')
    front = Image.alpha_composite(body, layer)
    if depth < -.44 and action in ('basic', 'sweep', 'seam', 'blade', 'seal', 'swap', 'heal'):
        back = Image.alpha_composite(layer, body)
        return Image.blend(front, back, min(1, (-depth - .44) / .25))
    return front


def build():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    groups = dict.fromkeys(action['group'] for action in ACTIONS.values())
    for group in groups:
        groups[group] = max(action['column'] + len(action['keys']) for action in ACTIONS.values() if action['group'] == group)
    manifest = {'directions': 64, 'degreesPerDirection': 5.625, 'zero': 'screen south',
                'width': WIDTH, 'height': HEIGHT, 'rows': ROWS, 'groups': groups,
                'foot': [WIDTH // 2, FOOT_Y], 'clips': ACTIONS}
    manifest['groups'] = {**groups, **{f'dagger-{form}': 8 for form in ('thrust', 'rise', 'drop')}}
    (OUTPUT / 'meta.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    for page in range(8):
        idle = Image.open(ART / 'directions64' / f'atlas-{page}.png').convert('RGBA')
        for group, count in groups.items():
            if group == 'dagger':  # Built from the eight painted views by build-heyun-dagger64.py.
                continue
            sheet = Image.new('RGBA', (WIDTH * count, HEIGHT * ROWS))
            for row in range(ROWS):
                direction = page * ROWS + row
                base = Image.new('RGBA', (WIDTH, HEIGHT))
                drawing = idle.crop((0, row * 300, 186, (row + 1) * 300)).resize((BODY_WIDTH, HEIGHT), Image.Resampling.LANCZOS)
                base.alpha_composite(drawing, (BODY_X, 0))
                for name, action in ACTIONS.items():
                    if action['group'] != group:
                        continue
                    for index, pose in enumerate(POSES[name]):
                        frame = cel(base, direction * math.tau / 64, name, pose)
                        sheet.alpha_composite(frame, ((action['column'] + index) * WIDTH, row * HEIGHT))
            stem = f'{group}-{page}'
            buffer = BytesIO()
            sheet.save(buffer, format='WEBP', quality=91, method=5)
            bitmap = buffer.getvalue()
            (OUTPUT / f'{stem}.webp').write_bytes(bitmap)
            encoded = base64.b64encode(bitmap).decode('ascii')
            (OUTPUT / f'{stem}.js').write_text(f'globalThis.receiveHeyunCombatAtlas("{stem}","data:image/webp;base64,{encoded}");\n', encoding='ascii')
            print(stem, len(bitmap), flush=True)


if __name__ == '__main__':
    build()
