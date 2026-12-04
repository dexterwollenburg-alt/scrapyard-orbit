# Draws the app icon as 64x64 pixel art and scales it up with hard pixels.
# python tools/make_icon.py  ->  icons/icon-192.png, icon-512.png, icon-maskable-640.png
import math, random
from PIL import Image

N = 64
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mix(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def dith(x, y, t): return t * 16 > BAYER[y % 4][x % 4] + .5

def draw(n=N):
    img = Image.new('RGB', (n, n)); P = img.load()
    off = (n - N) // 2  # the art sits in the middle; a bigger canvas only adds sky round it
    def at(x, y): return (x - off, y - off)
    # sky: a smooth deep-purple gradient (no dithering, so it stays clean when small), a soft glow behind the title
    top, bot, glow = hexc('#2a1452'), hexc('#0c0720'), hexc('#3d1d6e')
    for y in range(n):
        for x in range(n):
            ax, ay = at(x, y)
            c = mix(top, bot, max(0, min(1, (ay + 6) / (N + 6))))
            g = math.exp(-((ax - 32) ** 2 / 500 + (ay - 14) ** 2 / 160))
            P[x, y] = mix(c, glow, .6 * g)
    rnd = random.Random(11)
    for _ in range(int(38 * n * n / (N * N))):  # fewer, brighter stars
        x, y = rnd.randrange(n), rnd.randrange(n)
        P[x, y] = hexc('#ffffff') if rnd.random() < .5 else hexc('#c9b8ff')
    for (sx, sy) in ((6, 26), (58, 6), (54, 26), (10, 58), (4, 8), (58, 56)):  # a few four-point twinkles
        x, y = sx + off, sy + off
        P[x, y] = hexc('#ffffff')
        for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)): P[x + ox, y + oy] = hexc('#b9a8ff')

    def put(ax, ay, col):
        x, y = ax + off, ay + off
        if 0 <= x < n and 0 <= y < n: P[x, y] = col

    # planet: big banded rust giant, lower right, lit from the top left
    px, py, R = 32, 45, 15
    # three broad bands, each in three flat tones: lit, mid, shadow
    bands = [('#f6c07a', '#e0803a', '#9a4422'), ('#e89a52', '#c4602c', '#7e3519'), ('#f8d39a', '#eb9a4c', '#a8532a')]
    bands = [tuple(hexc(h) for h in t) for t in bands]
    ring_back, ring_front = [], []
    for k in range(260):  # orbit ring, tilted; the back half hides behind the planet
        a = k / 260 * math.tau
        rx, ry = px + math.cos(a) * 26, py + math.sin(a) * 6 - math.cos(a) * 5
        (ring_back if math.sin(a) < 0 else ring_front).append((round(rx), round(ry), k))
    for (x, y, k) in ring_back: put(x, y, hexc('#2f7fa8'))
    for ay in range(-off, N + off):
        for ax in range(-off, N + off):
            dx, dy = ax - px, ay - py; d = math.hypot(dx + .5, dy + .5)
            if d > R: continue
            lat = (dy + 2.2 * math.sin(dx / R * 2.4)) / R
            b = bands[0 if lat < -.35 else 1 if lat < .05 else 2 if lat < .45 else 1]
            z = math.sqrt(max(0, R * R - d * d)) / R
            light = (-dx * .5 - dy * .6) / R + z * .6
            col = b[0] if light > .62 else b[1] if light > .05 else b[2]
            if light < -.45: col = hexc('#4a2030')
            put(ax, ay, col)
    for (x, y, k) in ring_front: put(x, y, hexc('#7ee8ff'))

    def rect(x0, y0, w, h, col):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w): put(x, y, col)
    # the name across the top in the game's own 3x5 pixel font: SCRAPYARD in steel, ORBIT big in fire
    FONT = {'S': '011100010001110', 'C': '011100100100011', 'R': '110101110101101', 'A': '010101111101101', 'P': '110101110100100',
            'Y': '101101010010010', 'D': '110101101101110', 'O': '111101101101111', 'B': '110101110101110', 'I': '111010010010111', 'T': '111010010010010'}
    def word(s, y0, sc, rows):
        w = len(s) * 4 * sc - sc; x0 = (N - w) // 2
        cells = set()
        for k, ch in enumerate(s):
            g = FONT[ch]
            for gy in range(5):
                for gx in range(3):
                    if g[gy * 3 + gx] == '1':
                        for yy in range(sc):
                            for xx in range(sc): cells.add((x0 + k * 4 * sc + gx * sc + xx, y0 + gy * sc + yy))
        out = hexc('#0b0716')
        for (x, y) in cells:  # dark outline and a drop shadow so it reads on the stars
            for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1), (1, 1), (0, 2), (1, 2)):
                if (x + ox, y + oy) not in cells: put(x + ox, y + oy, out)
        h = 5 * sc
        for (x, y) in cells: put(x, y, hexc(rows[min(len(rows) - 1, (y - y0) * len(rows) // h)]))
    word('SCRAPYARD', 4, 1, ['#ffffff', '#dfe6f2', '#c3cbe0', '#a9b4c8', '#8b96b0'])
    word('ORBIT', 12, 2, ['#fff3b0', '#ffd34d', '#f5a13a', '#f5a13a', '#e2662c', '#c4502a'])
    # a shine on the O
    put(17, 13, hexc('#ffffff'))
    # salvage drifting round the planet, and a little cutting drone on the ring
    dx0, dy0 = 57, 39
    rect(dx0 - 2, dy0 - 1, 5, 3, hexc('#22263a')); rect(dx0 - 1, dy0, 3, 1, hexc('#d6dcec')); put(dx0, dy0 + 1, hexc('#ff7ab0'))
    put(dx0 - 3, dy0 - 1, hexc('#a6f06a')); put(dx0 + 3, dy0 - 1, hexc('#a6f06a'))
    return img

a = draw()
a.resize((512, 512), Image.NEAREST).save('icons/icon-512.png')
a.resize((192, 192), Image.NEAREST).save('icons/icon-192.png')
# Android may crop the icon to a circle: the same art with a band of sky round it, so nothing important is cut
draw(96).resize((768, 768), Image.NEAREST).save('icons/icon-maskable-768.png')
