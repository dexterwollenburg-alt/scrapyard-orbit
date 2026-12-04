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
    # sky: navy to deep purple, dithered steps, a nebula wash top-left
    sky = [hexc('#0b0619'), hexc('#160b30'), hexc('#24114a'), hexc('#36195f')]
    for y in range(n):
        for x in range(n):
            ax, ay = at(x, y)
            v = 0.55 * (1 - ay / N) + 0.35 * math.exp(-((ax - 14) ** 2 + (ay - 16) ** 2) / 260) - 0.1
            v = max(0, min(.999, v)) * (len(sky) - 1)
            i = int(v); P[x, y] = sky[i + 1] if dith(x, y, v - i) and i + 1 < len(sky) else sky[i]
    rnd = random.Random(7)
    for _ in range(int(95 * n * n / (N * N))):
        x, y = rnd.randrange(n), rnd.randrange(n)
        r = rnd.random()
        P[x, y] = hexc('#ffffff') if r < .25 else hexc('#c9b8ff') if r < .45 else hexc('#7b84b8') if r < .8 else hexc('#4a4f88')
    for (sx, sy) in ((6, 24), (58, 8), (50, 24), (12, 60), (3, 9), (60, 52)):  # a few four-point twinkles
        x, y = sx + off, sy + off
        P[x, y] = hexc('#ffffff')
        for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)): P[x + ox, y + oy] = hexc('#b9a8ff')

    def put(ax, ay, col):
        x, y = ax + off, ay + off
        if 0 <= x < n and 0 <= y < n: P[x, y] = col

    # planet: big banded rust giant, lower right, lit from the top left
    px, py, R = 32, 45, 15
    bands = [hexc(h) for h in ('#7a3418', '#b8572a', '#e0803a', '#f0a95a', '#c96a2e', '#8c3e1c', '#d77a35', '#f3b66a')]
    shade = hexc('#1b0d1c')
    ring_back, ring_front = [], []
    for k in range(260):  # orbit ring, tilted; the back half hides behind the planet
        a = k / 260 * math.tau
        rx, ry = px + math.cos(a) * 26, py + math.sin(a) * 6 - math.cos(a) * 5
        (ring_back if math.sin(a) < 0 else ring_front).append((round(rx), round(ry), k))
    for (x, y, k) in ring_back:
        if k % 3: put(x, y, hexc('#2b8fb0'))
    for ay in range(-off, N + off):
        for ax in range(-off, N + off):
            dx, dy = ax - px, ay - py; d = math.hypot(dx, dy)
            if d > R: continue
            z = math.sqrt(max(0, R * R - d * d)) / R
            lat = dy / R + 0.18 * math.sin(dx / R * 3 + dy / R * 2)
            b = bands[int((lat * 3.2 + 4) * 1.3) % len(bands)]
            light = 0.25 + 0.75 * max(0, (-dx * .55 - dy * .6) / R + z * .55)
            col = mix(shade, b, min(1, light))
            if d > R - 1.2: col = mix(col, hexc('#ffd9a0'), .35) if dx + dy < 0 else col
            if not dith(ax, ay, min(1, light * 1.4)): col = mix(col, shade, .45)
            put(ax, ay, col)
    for (x, y, k) in ring_front:
        if k % 3: put(x, y, hexc('#7ee8ff') if k % 6 else hexc('#ffffff'))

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
    for (x, y, col) in ((9, 34, '#9aa3bd'), (10, 34, '#d6dcec'), (9, 35, '#5a6078'), (55, 30, '#9aa3bd'), (56, 31, '#5a6078'),
                        (13, 52, '#f08a4a'), (52, 57, '#9aa3bd'), (6, 44, '#d6dcec')):
        put(x, y, hexc(col))
    dx0, dy0 = 57, 39
    rect(dx0 - 2, dy0 - 1, 5, 3, hexc('#22263a')); rect(dx0 - 1, dy0, 3, 1, hexc('#d6dcec')); put(dx0, dy0 + 1, hexc('#ff7ab0'))
    put(dx0 - 3, dy0 - 1, hexc('#a6f06a')); put(dx0 + 3, dy0 - 1, hexc('#a6f06a'))
    return img

a = draw()
a.resize((512, 512), Image.NEAREST).save('icons/icon-512.png')
a.resize((192, 192), Image.NEAREST).save('icons/icon-192.png')
# Android may crop the icon to a circle: the same art with a band of sky round it, so nothing important is cut
draw(96).resize((768, 768), Image.NEAREST).save('icons/icon-maskable-768.png')
