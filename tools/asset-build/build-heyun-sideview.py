"""Render Heyun's 24 FPS side-view spear cels. Requires Pillow."""

import argparse
import json
import math
import subprocess
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/art/ch/sideview/heyun/spear'
SIDE_ART = ROOT / 'assets/art/ch/topdown/heyun/idle'
WIDTH, HEIGHT, COLUMNS, FPS = 512, 320, 4, 24
ORIGIN = (256, 281)
SCALE = 2

INK = '#382922'
GOLD = '#e8bd79'
TEAL = '#73dccc'
PALE = '#ebfff1'


@dataclass(frozen=True)
class Pose:
    x: float
    lift: float
    crouch: float
    tilt: float
    grip_x: float
    grip_y: float
    spear: float
    near_foot: float
    far_foot: float
    step: float


# X displacement, height, crouch, torso angle, grip XY, spear angle, foot Xs,
# and signed step height. Positive step height lifts the near foot.
GUARD = (0, 0, 3, 3, 17, -90, -25, 17, -20, 0)


@dataclass(frozen=True)
class Clip:
    key: str
    name: str
    kind: str
    description: str
    frames: int
    hits: tuple
    keys: tuple


CLIPS = (
    Clip('jab', '平刺', '普攻 1', '收枪蓄力，向前点刺。', 12, (4,), (
        (0, GUARD),
        (3, (-6, 0, 10, -9, -20, -94, -8, 24, -16, 0)),
        (4, (10, 0, 7, 19, 44, -101, -4, 32, -30, 0)),
        (6, (13, 0, 8, 13, 37, -97, 3, 29, -30, 0)),
        (11, GUARD),
    )),
    Clip('sweep', '回扫', '普攻 2', '回身拉枪，扫出一弧，接续挑锋。', 14, (5,), (
        (0, GUARD),
        (4, (-5, 0, 10, -13, 4, -94, -160, 17, -24, 0)),
        (5, (5, 0, 5, 20, 22, -108, -51, 32, -29, 4)),
        (7, (11, 0, 11, 23, 34, -79, 20, 34, -28, 0)),
        (13, GUARD),
    )),
    Clip('rise', '挑锋', '普攻 3', '沉身抬枪，向斜上方挑起。', 16, (6,), (
        (0, GUARD),
        (5, (-8, 0, 18, 13, 15, -63, 33, 20, -21, 0)),
        (6, (9, 6, 2, 13, 37, -106, -42, 26, -26, 13)),
        (8, (12, 13, 1, -4, 27, -121, -69, 26, -20, 12)),
        (11, (7, 0, 12, 7, 20, -96, -35, 26, -21, 0)),
        (15, GUARD),
    )),
    Clip('rift-lunge', '裂隙突', '技能', '拉开裂隙，压身突进，前冲后就地架枪。', 24, (8,), (
        (0, GUARD),
        (6, (-8, 0, 18, -13, -16, -88, -7, 22, -24, 0)),
        (8, (27, 4, 14, 29, 39, -88, -3, 28, -33, 17)),
        (10, (61, 1, 16, 29, 40, -87, 0, 29, -31, 15)),
        (12, (72, 0, 18, 18, 33, -86, 5, 32, -29, 0)),
        (17, (74, 0, 10, 7, 24, -89, -13, 23, -18, 0)),
        (23, (74, *GUARD[1:])),
    )),
    Clip('whirl', '旋羽', '技能', '跃起回旋，枪弧两次扫过前后。', 26, (8, 13), (
        (0, GUARD),
        (5, (-6, 0, 17, -13, -6, -89, -170, 21, -24, 0)),
        (8, (5, 17, 5, 21, 28, -89, -12, 26, -23, 15)),
        (11, (15, 26, 6, 32, 12, -79, 122, -10, 29, 10)),
        (13, (21, 22, 8, -18, 26, -80, 330, 26, -23, 19)),
        (16, (25, 8, 11, 20, 29, -86, 382, 27, -23, 8)),
        (19, (24, 0, 17, 12, 24, -90, 360, 27, -20, 0)),
        (25, (24, *GUARD[1:6], 335, *GUARD[7:])),
    )),
    Clip('star-volley', '连星', '技能', '连续出枪三次，第三次刺穿折叠的空间。', 28, (7, 12, 17), (
        (0, GUARD),
        (5, (-8, 0, 10, -12, -17, -94, -5, 19, -23, 0)),
        (7, (3, 0, 7, 20, 45, -103, -6, 25, -29, 0)),
        (10, (0, 0, 10, -8, -10, -82, 9, 25, -27, 0)),
        (12, (9, 0, 12, 24, 48, -85, 7, 31, -29, 0)),
        (15, (2, 0, 15, -15, -22, -97, -5, 33, -24, 0)),
        (17, (18, 0, 8, 24, 53, -100, -5, 36, -32, 0)),
        (20, (15, 0, 9, 15, 36, -92, -1, 32, -27, 0)),
        (27, (12, *GUARD[1:])),
    )),
    Clip('fold-counter', '折界回枪', '技能', '退入菱形裂口，折步反刺后收枪。', 30, (15,), (
        (0, GUARD),
        (5, (-5, 0, 6, -8, 25, -113, -62, 17, -19, 0)),
        (9, (-36, 7, 9, -19, 0, -98, -121, 26, -28, -10)),
        (12, (-43, 0, 17, -14, -15, -82, 2, 25, -35, 0)),
        (15, (7, 6, 6, 27, 49, -102, -12, 27, -24, 15)),
        (18, (21, 0, 10, 18, 38, -89, 7, 25, -24, 0)),
        (22, (18, 0, 11, 5, 22, -88, -10, 25, -22, 0)),
        (29, (18, *GUARD[1:])),
    )),
    Clip('skyfall', '天隙坠', '技能', '跃起引动裂隙，枪尖斜落，震开地面的符纹。', 38, (21,), (
        (0, GUARD),
        (6, (-8, 0, 18, -12, 12, -101, -76, 21, -21, 0)),
        (10, (1, 26, 7, -13, 21, -107, -58, 18, -22, 11)),
        (15, (19, 58, 6, -13, 20, -102, -15, 22, -27, 21)),
        (17, (29, 56, 7, 22, 23, -95, 20, 18, -31, 22)),
        (20, (37, 23, 3, 28, 38, -68, 61, 26, -25, 12)),
        (21, (44, 0, 21, 24, 46, -65, 47, 33, -28, 0)),
        (24, (45, 0, 24, 18, 41, -59, 42, 32, -27, 0)),
        (31, (43, 0, 9, 4, 20, -88, -8, 24, -20, 0)),
        (37, (43, *GUARD[1:])),
    )),
)


def mix(a, b, t):
    return a + (b - a) * t


def clamp(a, lo=0, hi=1):
    return min(max(a, lo), hi)


def pose_at(clip, frame):
    for (start, a), (end, b) in zip(clip.keys, clip.keys[1:]):
        if frame <= end:
            t = (frame - start) / (end - start)
            eased = t * t * (3 - 2 * t)
            # Retain velocity between the accent frames while easing into holds.
            return Pose(*(mix(u, v, mix(t, eased, .56)) for u, v in zip(a, b)))
    return Pose(*clip.keys[-1][1])


def add(point, x, y):
    return point[0] + x, point[1] + y


def between(a, b, t):
    return mix(a[0], b[0], t), mix(a[1], b[1], t)


def vector(angle):
    radians = math.radians(angle)
    return math.cos(radians), math.sin(radians)


def along(point, unit, distance, offset=0):
    ux, uy = unit
    return add(point, ux * distance - uy * offset, uy * distance + ux * offset)


def rgba(color, alpha):
    return (*bytes.fromhex(color.lstrip('#')), round(clamp(alpha) * 255))


class Cel:
    """Draw in character coordinates, with the action root at ground level."""

    def __init__(self):
        self.image = Image.new('RGBA', (WIDTH * SCALE, HEIGHT * SCALE))
        self.draw = ImageDraw.Draw(self.image)

    @staticmethod
    def point(point):
        return tuple(round((position + origin) * SCALE) for position, origin in zip(point, ORIGIN))

    def line(self, points, color, width=1):
        self.draw.line([self.point(p) for p in points], color, max(1, round(width * SCALE)), joint='curve')

    def polygon(self, points, fill, edge=None, width=1.35):
        self.draw.polygon([self.point(p) for p in points], fill)
        if edge:
            self.line([*points, points[0]], edge, width)

    def oval(self, center, rx, ry, fill, outline=None, width=1):
        self.draw.ellipse([self.point(add(center, -rx, -ry)), self.point(add(center, rx, ry))],
                          fill, outline, max(1, round(width * SCALE)))

    def curve(self, start, segments, fill, edge=None, width=1.35):
        points = [start]
        for first, second, end in segments:
            for i in range(1, 13):
                t = i / 12
                u = 1 - t
                points.append(tuple(u**3 * a + 3 * u**2 * t * b + 3 * u * t**2 * c + t**3 * d
                                    for a, b, c, d in zip(start, first, second, end)))
            start = end
        if fill is None:
            self.line(points, edge, width)
        else:
            self.polygon(points, fill, edge, width)

    def stylus(self, center, rx, ry, fill, outline=None):
        return self.polygon([add(center, 0, -ry), add(center, rx, 0),
                             add(center, 0, ry), add(center, -rx, 0)], fill, outline)

    def paste(self, sprite, center):
        x, y = self.point(center)
        self.image.alpha_composite(sprite, (x - sprite.width // 2, y - sprite.height // 2))

    def finish(self, left):
        result = self.image.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
        return ImageOps.mirror(result) if left else result


def load_heads():
    heads = {}
    for direction, name in (('right', 'E'), ('left', 'W')):
        sprite = Image.open(SIDE_ART / f'dir_{name}.png').convert('RGBA')
        if direction == 'left':
            sprite = ImageOps.mirror(sprite)
        head = sprite.crop((30, 32, 138, 125))
        heads[direction] = head.resize((173, 149), Image.Resampling.LANCZOS)
    return heads


def limb(cel, a, b, upper, lower, fill, light, edge_width=1.45):
    unit = vector(math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])))
    points = [along(a, unit, 0, -upper), along(b, unit, 1, -lower),
              along(b, unit, 1, lower), along(a, unit, 0, upper)]
    cel.polygon(points, fill, INK, edge_width)
    cel.polygon([points[0], along(b, unit, -2, -lower + 1),
                 along(b, unit, -2, -lower * .34), along(a, unit, 1, -upper * .1)], light)


def leg(cel, hip, foot, near, forward):
    ankle = add(foot, -4, -10)
    knee = add(between(hip, ankle, .52), 9 + forward * .15, -1)
    cloth, light = ('#8a7160', '#b39a81') if near else ('#51433d', '#766458')
    limb(cel, hip, knee, 11.5, 8.2, cloth, light)
    limb(cel, add(knee, -.2, -1), ankle, 8.1, 5.8, cloth, light)
    cel.line([add(knee, -5, 1), add(knee, 3, 1), add(knee, 6, -2)], '#634d40', 1.2)
    top = add(ankle, (knee[0] - ankle[0]) * .39, -15)
    cel.curve(add(top, -7, 0), [
        (add(top, -2, -2), add(top, 4, -2), add(top, 8, 0)),
        (add(top, 5, 9), add(foot, 0, -13), add(foot, 5, -9)),
        (add(foot, 15, -8), add(foot, 16, -1), add(foot, 10, 0)),
        (add(foot, 4, 1), add(foot, -8, 1), add(foot, -11, -2)),
        (add(foot, -13, -6), add(top, -5, 10), add(top, -7, 0)),
    ], '#9e816b' if near else '#614e42', INK)
    cel.line([add(foot, -9, -3), add(foot, -1, -2), add(foot, 10, -2)], '#4c3630', 2)
    cel.line([add(top, -5, 1), add(top, 5, 1)], '#d6b59b' if near else '#957965')
    if near:
        cel.oval(add(top, 3, 6), 1.65, 1.65, '#ddb98c', '#6c4f3a')
        cel.oval(add(top, 2, 11), 1.4, 1.4, '#ddb98c', '#6c4f3a')


def cape(cel, shoulder, hip, wind, lift):
    tail = add(hip, -30 - wind * .65, 42 - abs(wind) * .53 - lift * .15)
    rear = add(tail, -15 - wind * .34, -14)
    point = add(tail, -9 - wind * .25, -32)
    collar = add(shoulder, -11, -8)
    cel.curve(collar, [
        (add(shoulder, -31, 8), add(rear, -8, -28), rear),
        (add(rear, 4, -2), add(tail, -6, 4), tail),
        (add(tail, 9, -12), add(hip, -7, 20), add(hip, -4, 3)),
        (add(hip, 1, -13), add(shoulder, 4, 9), collar),
    ], '#746052', INK, 1.8)
    cel.curve(collar, [
        (add(shoulder, -24, 11), add(point, -6, -12), point),
        (add(point, 12, -4), add(hip, -22, 30), add(tail, 5, -9)),
        (add(hip, -6, 13), add(shoulder, 3, 6), collar),
    ], '#ad937d', INK)
    cel.curve(add(collar, -2, 6), [
        (add(shoulder, -17, 17), add(rear, 4, -20), add(point, 2, -2)),
    ], None, '#dac0a3', 1.35)
    cel.curve(add(point, 5, 3), [(add(point, 13, 7), add(tail, 0, -12), add(tail, 4, -10))],
              None, '#c2a78d')
    cel.curve(add(shoulder, -3, 7), [
        (add(shoulder, -10, 19), add(hip, -14, 16), add(hip, -19 - wind * .27, 24)),
        (add(hip, -9, 12), add(shoulder, 5, 16), add(shoulder, -3, 7)),
    ], '#96806d')


def coat(cel, shoulder, hip, tilt):
    s = lambda x, y: add(shoulder, x, y)
    h = lambda x, y: add(hip, x, y)
    cel.curve(s(-13, -9), [
        (s(-2, -13), s(11, -13), s(16, -5)),
        (s(18, 11), h(12, -9), h(17 + tilt * .12, 14)),
        (h(11, 18), h(4, 17), h(0, 15)),
        (h(-8, 20), h(-14, 17), h(-18, 14)),
        (h(-9, -7), s(-22, 14), s(-13, -9)),
    ], '#ad9179', INK, 1.6)
    cel.polygon([s(4, 4), s(14, 1), h(11, -7), h(15, 13), h(5, 14), h(4, -6)],
                '#c8ac90')
    cel.line([s(8, 9), h(6, -8), h(3, 13)], '#715948')
    cel.line([h(-13, -5), h(-4, -7), h(3, -5), h(14, -6)], '#756050', 3)
    cel.line([h(-11, -3), h(13, -4)], '#d2ae8b')
    for t in (.50, .64, .77):
        cel.oval(between(s(12, 4), h(7, -2), t), 1.3, 1.5, '#e6c39c', '#846449', .75)
    cel.polygon([h(-11, 1), h(-1, 2), h(-3, 8), h(-12, 7)], '#c0a38c', '#70584a', 1)


def sleeve(cel, shoulder, hand, near):
    length = math.dist(shoulder, hand)
    elbow = add(between(shoulder, hand, .49), -5 if near else -8, max(5, 20 - length * .20))
    cloth, light = ('#ab8d74', '#cfb394') if near else ('#675246', '#937761')
    limb(cel, shoulder, elbow, 10.2 if near else 8.4, 7.5, cloth, light)
    limb(cel, elbow, hand, 7.4, 5.4, cloth, light)
    cuff_center = between(elbow, hand, .84)
    angle = math.degrees(math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]))
    unit = vector(angle)
    cel.polygon([along(cuff_center, unit, d, w) for d, w in ((-3, -6), (3, -5.5), (3, 5.5), (-3, 6))],
                '#bda183' if near else '#8b6d56', INK, 1)
    cel.line([along(cuff_center, unit, -1, -5), along(cuff_center, unit, -1, 5)], '#dcc2a1', .85)


def fist(cel, hand, near):
    cel.oval(hand, 5.9, 5.2, '#d8a786' if near else '#b88a70', INK, 1.35)
    cel.oval(add(hand, 1, -1.7), 4, 2.5, '#f0c9a4' if near else '#d9ae8b')
    cel.line([add(hand, 3, -.9), add(hand, 3.6, 1.1), add(hand, 2, 3.3)], '#996e53', .75)


def spear(cel, hand, angle, wind, gleam):
    axis = vector(angle)
    p = lambda d, s=0: along(hand, axis, d, s)
    cel.polygon([p(-63, -3), p(67, -2.7), p(67, 2.7), p(-63, 3)], '#576063', '#232d31', 1.6)
    cel.line([p(-58, -1.3), p(64, -1.3)], '#c9ccc1', 1)
    cel.line([p(-55, 1.4), p(58, 1.4)], '#33474a')
    for distance, length in ((-63, 8), (-36, 4), (5, 6), (58, 10)):
        cel.polygon([p(distance, -3.7), p(distance + length, -3.4),
                     p(distance + length, 3.4), p(distance, 3.7)], '#9b754d', '#4b3831', 1)
        cel.line([p(distance + 1, -2), p(distance + length - 1, -2)], GOLD)
    start = p(60, 3.5)
    tail = add(start, -9 - wind * .4, 17 + math.cos(math.radians(angle)) * 3)
    cel.curve(start, [
        (add(start, -2, 3), add(tail, 4, -6), tail),
        (add(tail, 3, -5), add(start, 6, 9), add(start, 5, 0)),
    ], '#275f5b', '#234341', 1)
    cel.line([add(start, 1, 2), add(tail, 4, -4), add(tail, 1, -1)], '#8eb4a0', .9)
    cel.polygon([p(63), p(69, -7), p(80, -5.3), p(98), p(80, 5.3), p(69, 7)],
                '#6caaa3', '#203d3d', 1.75)
    cel.polygon([p(65), p(70, -5.9), p(80, -4.4), p(97), p(77, -.5)], '#f0f6de')
    cel.polygon([p(65), p(75, .7), p(97), p(80, 4.3), p(70, 5.9)], '#3d7979')
    cel.line([p(72, 0), p(94, 0)], PALE)
    cel.polygon([p(63), p(69, -4.8), p(75), p(69, 4.8)], '#7a6245', '#304046')
    cel.polygon([p(66), p(69, -2.8), p(73), p(69, 2.8)], PALE if gleam else '#80c0ae')


def character(cel, head, p, wind, gleam):
    hip = (p.x + 1, -68 + p.crouch * .9 - p.lift)
    shoulder = add(hip, p.tilt * .91, -47 + p.crouch * .14)
    near_foot = (p.x + p.near_foot, -p.lift - max(0, p.step))
    far_foot = (p.x + p.far_foot, -p.lift + min(0, p.step))
    hand = (p.x + p.grip_x, p.grip_y - p.lift)
    support = along(hand, vector(p.spear), -29)
    leg(cel, add(hip, 1, 2), far_foot, False, p.far_foot)
    cape(cel, shoulder, hip, wind, p.lift)
    leg(cel, add(hip, 1, 2), near_foot, True, p.near_foot)
    sleeve(cel, add(shoulder, 9, 7), support, False)
    coat(cel, shoulder, hip, p.tilt)
    spear(cel, hand, p.spear, wind, gleam)
    fist(cel, support, False)
    sleeve(cel, add(shoulder, -4, 5), hand, True)
    fist(cel, hand, True)
    s = lambda x, y: add(shoulder, x, y)
    cel.curve(s(-15, -6), [
        (s(-19, -16), s(5, -20), s(15, -11)),
        (s(21, -8), s(19, -6), s(14, -3)),
        (s(7, 3), s(-4, 9), s(-17, 9)),
        (s(-14, 3), s(-17, -2), s(-15, -6)),
    ], '#c5a991', INK, 1.5)
    cel.curve(s(-14, 4), [(s(-5, 5), s(5, 0), s(14, -5))], None, '#e2cab0', 1.4)
    cel.curve(s(-13, -7), [(s(-7, -6), s(6, -5), s(14, -6))], None, '#967c63', 1.4)
    cel.oval(s(14, -4), 3.4, 3.1, '#dec19a', '#6d503c', 1.2)
    cel.oval(s(13.4, -4.8), 1, .9, '#f2dfbb')
    # Rotate the original profile around the neck instead of shearing its face.
    angle = clamp(p.tilt * .58, -14, 19)
    axis = vector(angle)
    neck = s(8, -14)
    center = along(neck, axis, -12, -31)
    cel.paste(head.rotate(-angle, Image.Resampling.BICUBIC, expand=True), center)


def arc(cel, center, radius, flatten, start, stop, thickness, life):
    def arc_point(angle, distance):
        u, v = vector(angle)
        return add(center, distance * u, distance * v * flatten)

    bands = ((2.2, TEAL, .18), (1, '#50bdb3', .72), (.38, PALE, .97))
    for width, color, opacity in bands:
        points, inner = [], []
        for index in range(31):
            t = index / 30
            angle = mix(start, stop, t)
            taper = math.sin(math.pi * t) ** .9
            points.append(arc_point(angle, radius + width * thickness * taper * .25))
            inner.append(arc_point(angle, radius - width * thickness * taper * .75))
        cel.polygon(points + inner[::-1], rgba(color, life * opacity))


def spark(cel, point, strength, angle=0, rays=6):
    for index in range(rays):
        axis = vector(angle + (index * 137.5))
        reach = (7 + (index % 4) * 3) * strength
        start = along(point, axis, reach * .38)
        cel.polygon([along(start, axis, 0, 1.25), along(start, axis, reach),
                     along(start, axis, 0, -1.25)], rgba(TEAL if index % 2 else GOLD, strength))
    cel.stylus(point, 5 * strength, 7 * strength, rgba(PALE, strength))


def streak(cel, point, axis, length, width, life):
    p = lambda d, n=0: along(point, axis, d, n)
    cel.polygon([p(-length), p(-length * .54, -width), p(11), p(-length * .48, width)],
                rgba(TEAL, life * .32))
    cel.polygon([p(-length * .85), p(-length * .37, -width * .28), p(13),
                 p(-length * .36, width * .4)], rgba(PALE, life * .82))
    for i in range(4):
        gap = (-1 if i % 2 else 1) * (width + 4 + i * 4)
        a = p(-length - i * 7, gap * .75)
        b = p(-7 - i * 19, gap)
        cel.line([a, b], rgba(TEAL, life * (.65 - i * .105)), 1.7 - i * .22)
    spark(cel, point, life, 8)


def rift(cel, center, rx, ry, life):
    p = lambda x, y: add(center, x, y)
    cel.stylus(center, rx + 4, ry + 4, rgba(TEAL, life * .18))
    cel.stylus(center, rx, ry, rgba('#112b35', life * .70), rgba(TEAL, life * .87))
    cel.line([p(-rx, 0), p(0, -ry), p(rx, 0)], rgba(PALE, life), 1.6)
    cel.line([p(0, -ry), p(-rx * .19, -ry * .18), p(rx * .19, ry * .03), p(0, ry)],
             rgba('#9cddd4', life * .8))
    for x, y in [(-rx - 4, 0), (rx + 4, 0), (0, -ry - 5), (0, ry + 5)]:
        cel.stylus(p(x, y), 1.5, 2.2, rgba(GOLD, life))


def dust(cel, x, elapsed, spread):
    life = 1 - elapsed / 7
    if life <= 0:
        return
    for i in range(12):
        direction = 1 if i % 2 else -1
        travel = 6 + (i * 13 % 37) + elapsed * (3 + i % 4) * spread
        cloud = (x + direction * travel, -1 - (i % 4 + 1) * (elapsed + 1) * .65)
        cel.oval(cloud, (3 + i % 4) * (1 + elapsed * .18), 2 + i % 3,
                 rgba('#d4be9b', life * (.13 + i % 3 * .06)))


def effects(back, front, clip, frame, pose):
    grip = (pose.x + pose.grip_x, pose.grip_y - pose.lift)
    tip = along(grip, vector(pose.spear), 91)
    if clip.key == 'rift-lunge' and 3 <= frame <= 17:
        life = clamp(min((frame - 2) / 5, (18 - frame) / 7))
        rift(back, (-21, -93), 9 + 6 * life, 28 + 22 * life, life)
        if frame >= 8:
            dust(back, pose.x, frame - 8, 1.1)
    if clip.key == 'fold-counter' and 4 <= frame <= 22:
        life = clamp(min((frame - 3) / 4, (23 - frame) / 6))
        rift(back, (-37, -93), 10 + 9 * life, 32 + 30 * life, life)
        rift(back, (45, -91), 7 + 7 * life, 26 + 26 * life, life * .75)
        if 8 <= frame <= 16:
            mark = (pose.x - 17, -90 - pose.lift)
            back.polygon([add(mark, -48, -30), add(mark, 12, -16), add(mark, 39, 2),
                          add(mark, -4, 24), add(mark, -42, 40), add(mark, -10, 3)],
                         rgba(TEAL, life * .23))
    if clip.key == 'skyfall' and 10 <= frame <= 28:
        life = clamp(min((frame - 9) / 6, (30 - frame) / 7))
        rift(back, (90, -130), 20 + life * 13, 36 + 28 * life, life * .72)
        if 16 <= frame <= 20:
            front.line([(95, -2), add(tip, 1, 2)], rgba(TEAL, life * .53), 1.4)
        if frame >= 21:
            elapsed = frame - 21
            strength = clamp(1 - elapsed / 11)
            center = (109, -4)
            radius = 17 + 8 * elapsed
            arc(back, center, radius, .115, 0, 359, 9, strength)
            dust(front, center[0], elapsed, 1.55)
            for i in range(6):
                x = (i - 2.5) * (9 + elapsed * 3)
                height = max(0, (25 + i % 3 * 8) * strength)
                front.polygon([add(center, x - 6, 1), add(center, x + 4, -height),
                               add(center, x + 9, -height * .39), add(center, x + 5, 2)],
                              rgba(TEAL, strength * .69))
            spark(front, (109, -18), strength, -81)

    for hit_index, hit in enumerate(clip.hits):
        elapsed = frame - hit
        lifetime = 6 if clip.kind == '技能' else 4
        if not 0 <= elapsed < lifetime:
            continue
        life = 1 - elapsed / lifetime
        contact = pose_at(clip, hit)
        center = (contact.x + contact.grip_x, contact.grip_y - contact.lift)
        if clip.key in ('sweep', 'rise', 'whirl'):
            if clip.key == 'sweep':
                start, end, radius, width = -145, 3, 82, 14
            elif clip.key == 'rise':
                start, end, radius, width = 39, -69, 88, 11
            elif hit_index == 0:
                start, end, radius, width = -179, -1, 101, 16
            else:
                start, end, radius, width = 170, 333, 102, 16
            layer = back if clip.key == 'whirl' and not hit_index else front
            arc(layer, center, radius + elapsed * 2, .69, start, end + elapsed * 5, width, life)
            spark(front, tip, .82 * life, end)
        elif clip.key != 'skyfall':
            contact_tip = along(center, vector(contact.spear), 90)
            length = 87 if clip.key in ('rift-lunge', 'fold-counter', 'star-volley') else 57
            width = 10 if hit_index == 2 or clip.key == 'rift-lunge' else 6
            point = along(contact_tip, vector(contact.spear), elapsed * 12)
            streak(front, point, vector(contact.spear), length, width, life)


def draw_frame(clip, frame, direction, heads):
    p = pose_at(clip, frame)
    previous = pose_at(clip, max(0, frame - 1))
    wind = clamp((p.x - previous.x) * 2 + p.tilt * .7, -14, 37)
    behind, body, front = Cel(), Cel(), Cel()
    effects(behind, front, clip, frame, p)
    character(body, heads[direction], p, wind, frame in clip.hits)
    bloom = front.image.filter(ImageFilter.GaussianBlur(4.2 * SCALE))
    bloom.putalpha(bloom.getchannel('A').point(lambda alpha: round(alpha * .58)))
    behind.image.alpha_composite(body.image)
    behind.image.alpha_composite(bloom)
    behind.image.alpha_composite(front.image)
    return behind.finish(direction == 'left')


def render_assets():
    OUT.mkdir(parents=True, exist_ok=True)
    heads = load_heads()
    data = {
        'fps': FPS, 'cell': [WIDTH, HEIGHT], 'columns': COLUMNS,
        'origin': {'right': list(ORIGIN), 'left': [WIDTH - 1 - ORIGIN[0], ORIGIN[1]]},
        'coordinateSystem': 'Pixels. Origin at initial ground contact. Motion is baked into the PNGs. '
                            'Each root sample is [dx, dy] relative to that origin, with +Y down.',
        'clips': [],
    }
    for clip in CLIPS:
        entry = {'id': clip.key, 'name': clip.name, 'type': clip.kind, 'description': clip.description,
                 'frames': clip.frames, 'hits': list(clip.hits), 'atlases': {}, 'root': {}}
        for direction, sign in (('right', 1), ('left', -1)):
            atlas = Image.new('RGBA', (WIDTH * COLUMNS, HEIGHT * math.ceil(clip.frames / COLUMNS)))
            filename = f'{clip.key}-{direction}.png'
            entry['atlases'][direction] = filename
            entry['root'][direction] = []
            for frame in range(clip.frames):
                p = pose_at(clip, frame)
                entry['root'][direction].append([round(p.x * sign, 2), round(-p.lift, 2)])
                cel = draw_frame(clip, frame, direction, heads)
                x0, y0, x1, y1 = cel.getbbox()
                if not (0 < x0 < x1 < WIDTH and 0 < y0 < y1 < HEIGHT):
                    raise ValueError(f'Clipped cel: {clip.key} {direction} F{frame}: {cel.getbbox()}')
                atlas.paste(cel, (frame % COLUMNS * WIDTH, frame // COLUMNS * HEIGHT))
            atlas.save(OUT / filename, compress_level=7)
        data['clips'].append(entry)
        print(f'{clip.key}: {clip.frames} frames x 2', flush=True)

    metadata = json.dumps(data, ensure_ascii=False, indent=2)
    (OUT / 'manifest.json').write_text(metadata + '\n', encoding='utf-8')
    (OUT / 'manifest.js').write_text('globalThis.HeyunSideview = ' + metadata + ';\n', encoding='utf-8')
    return data


def cut(atlas, i):
    x, y = i % COLUMNS * WIDTH, i // COLUMNS * HEIGHT
    return atlas.crop((x, y, x + WIDTH, y + HEIGHT))


def fonts():
    candidates = (Path('C:/Windows/Fonts/msyh.ttc'),
                  Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'))
    path = next((candidate for candidate in candidates if candidate.is_file()), None)
    if path is None:
        raise RuntimeError('Install Microsoft YaHei or Noto Sans CJK to build the Chinese preview.')
    return {size: ImageFont.truetype(str(path), size) for size in (13, 15, 18, 21, 30, 34)}


def studio():
    stage = Image.new('RGBA', (WIDTH, HEIGHT), '#142526')
    draw = ImageDraw.Draw(stage)
    for y in range(HEIGHT):
        t = max(0, 1 - abs(y - 205) / 208)
        draw.line((0, y, WIDTH, y), fill=(round(19 + 14 * t), round(33 + 28 * t), round(34 + 21 * t)))
    for x in range(16, WIDTH, 48):
        draw.line((x, 160, x, ORIGIN[1]), fill='#37524d')
    for y in range(185, ORIGIN[1], 24):
        draw.line((0, y, WIDTH, y), fill='#37524d')
    draw.line((0, ORIGIN[1], WIDTH, ORIGIN[1]), fill='#688175')
    draw.line((0, ORIGIN[1] + 3, WIDTH, ORIGIN[1] + 3), fill='#172221')
    return stage


def panel(stage, clip, data, direction, frame):
    base = stage.copy()
    origin_x, origin_y = data['origin'][direction]
    x, y = clip['root'][direction][frame]
    shadow = Image.new('RGBA', base.size)
    ImageDraw.Draw(shadow).ellipse((origin_x + x - 30, origin_y - 2, origin_x + x + 30, origin_y + 8),
                                   fill=rgba('#091516', .60 + y / 140))
    base.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(3)))
    return base


def render_previews(data, with_video):
    font = fonts()
    stage = studio()
    still = Image.new('RGB', (1104, 906), '#10191b')
    still_draw = ImageDraw.Draw(still)
    still_draw.text((20, 13), '鹤允  枪系攻击动画', font=font[34], fill='#f3eee2')
    still_draw.text((1084, 24), '左右两向  /  24 FPS', font=font[18], fill=TEAL, anchor='rt')

    video = None
    if with_video:
        video = subprocess.Popen([
            'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
            '-f', 'rawvideo', '-pixel_format', 'rgb24', '-video_size', '1088x448',
            '-framerate', str(FPS), '-i', '-', '-an', '-c:v', 'libx264',
            '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(OUT / 'preview.mp4'),
        ], stdin=subprocess.PIPE)

    try:
        for index, clip in enumerate(data['clips']):
            with Image.open(OUT / clip['atlases']['left']) as left, Image.open(OUT / clip['atlases']['right']) as right:
                frames = {'left': left, 'right': right}
                x = 20 + (index % 2) * 540
                y = 66 + (index // 2) * 207
                still_draw.rounded_rectangle((x, y, x + 524, y + 195), 6, fill='#192825', outline='#3e574e')
                still_draw.text((x + 12, y + 7), clip['name'], font=font[21], fill='#f3eee2')
                still_draw.text((x + 512, y + 12), f"{clip['type']}  ·  {clip['frames']} 帧",
                                font=font[15], fill='#d2bf9b', anchor='rt')

                def paint(side, frame):
                    view = panel(stage, clip, data, side, frame)
                    view.alpha_composite(cut(frames[side], frame))
                    return view

                highlight = clip['hits'][-1]
                for offset, side in enumerate(frames):
                    tile = paint(side, highlight).resize((252, 157), Image.Resampling.LANCZOS)
                    still.paste(tile, (x + 8 + offset * 256, y + 34))

                if video is not None:
                    frame_count = clip['frames']
                    for sample in range(-6, frame_count + 8):
                        frame = int(clamp(sample, 0, frame_count - 1))
                        canvas = Image.new('RGB', (1088, 448), '#10191b')
                        heading = ImageDraw.Draw(canvas)
                        heading.text((24, 12), f"鹤允  /  {clip['name']}", font=font[30], fill='#f3eee2')
                        heading.text((1064, 22), '2D 横版  /  24 FPS', font=font[18], fill=TEAL, anchor='rt')
                        for offset, side in enumerate(frames):
                            canvas.paste(paint(side, frame), (24 + offset * 528, 60))
                        heading.text((36, 69), '← 朝左', font=font[15], fill='#dee7d9')
                        heading.text((1051, 69), '朝右 →', font=font[15], fill='#dee7d9', anchor='rt')
                        heading.text((24, 393), clip['description'], font=font[18], fill='#d4e0d6')
                        heading.text((1064, 393), f"F{frame:02d} / {frame_count - 1:02d}", font=font[18],
                                     fill=GOLD if frame in clip['hits'] else TEAL, anchor='rt')
                        heading.rectangle((24, 428, 1064, 431), fill='#314a45')
                        position = lambda mark: 24 + round(1040 * mark / (frame_count - 1))
                        heading.rectangle((24, 428, position(frame), 431), fill='#8ecbb2')
                        for hit in clip['hits']:
                            mark = position(hit)
                            heading.rectangle((mark - 2, 426, mark + 2, 433), fill=GOLD)
                        video.stdin.write(canvas.tobytes())
    finally:
        if video is not None:
            video.stdin.close()
            if video.wait() != 0:
                raise RuntimeError('FFmpeg failed to encode the preview.')
    still.save(OUT / 'contact-sheet.png')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--preview-only', action='store_true', help='Reuse the existing atlases.')
    parser.add_argument('--video', action='store_true', help='Also encode a 24 FPS MP4 using FFmpeg.')
    args = parser.parse_args()
    if args.preview_only:
        data = json.loads((OUT / 'manifest.json').read_text(encoding='utf-8'))
    else:
        data = render_assets()
    render_previews(data, args.video)


if __name__ == '__main__':
    main()
