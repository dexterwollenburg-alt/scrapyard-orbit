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
    sky = [hexc('#070816'), hexc('#0d1030'), hexc('#1a1446'), hexc('#2a1a55')]
    for y in range(n):
        for x in range(n):
            ax, ay = at(x, y)
            v = 0.55 * (1 - ay / N) + 0.35 * math.exp(-((ax - 14) ** 2 + (ay - 16) ** 2) / 260) - 0.1
            v = max(0, min(.999, v)) * (len(sky) - 1)
            i = int(v); P[x, y] = sky[i + 1] if dith(x, y, v - i) and i + 1 < len(sky) else sky[i]
    rnd = random.Random(7)
    for _ in range(30):
        x, y = rnd.randrange(n), rnd.randrange(n)
        P[x, y] = hexc('#ffffff') if rnd.random() < .3 else hexc('#7b84b8')

    def put(ax, ay, col):
        x, y = ax + off, ay + off
        if 0 <= x < n and 0 <= y < n: P[x, y] = col

    # planet: big banded rust giant, lower right, lit from the top left
    px, py, R = 43, 45, 19
    bands = [hexc(h) for h in ('#7a3418', '#b8572a', '#e0803a', '#f0a95a', '#c96a2e', '#8c3e1c', '#d77a35', '#f3b66a')]
    shade = hexc('#1b0d1c')
    ring_back, ring_front = [], []
    for k in range(260):  # orbit ring, tilted; the back half hides behind the planet
        a = k / 260 * math.tau
        rx, ry = px + math.cos(a) * 29, py + math.sin(a) * 7 - math.cos(a) * 7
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

    # salvage freighter, upper left, half cut up: hull, cockpit, engine glow
    hull = hexc('#9aa3bd'); hullL = hexc('#d6dcec'); hullD = hexc('#5a6078'); edge = hexc('#22263a')
    def rect(x0, y0, w, h, col):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w): put(x, y, col)
    # tapered hull: rows of (x start, x end) from the top, nose on the right
    rows = [(10, 27), (9, 30), (8, 32), (8, 33), (8, 33), (8, 33), (8, 33), (8, 32), (9, 31), (10, 29), (12, 26)]
    for i, (x0, x1) in enumerate(rows):
        y = 17 + i
        for x in range(x0 - 1, x1 + 2): put(x, y, edge)
    for i, (x0, x1) in enumerate(rows):
        y = 17 + i
        for x in range(x0, x1 + 1):
            col = hullL if i < 2 else hullD if i > 7 else hull
            if x in (15, 21) and 2 <= i <= 8: col = hullD
            put(x, y, col)
    rect(8, 16, 1, 1, edge)
    rect(28, 19, 4, 2, hexc('#4fd6e8')); put(28, 19, hexc('#ffffff'))  # cockpit glass
    for x, col in ((11, '#ffd34d'), (17, '#ffd34d'), (23, '#f08a4a')): rect(x, 21, 2, 2, hexc(col))  # windows
    rect(10, 12, 2, 5, edge); rect(11, 13, 1, 4, hullD)                # tail fin
    rect(10, 28, 2, 4, edge); rect(11, 28, 1, 3, hullD)
    rect(5, 19, 3, 7, edge); rect(6, 20, 2, 5, hexc('#3a3f58'))        # engine block
    for y in range(20, 25): put(4, y, hexc('#4f8cff')); put(3, y, hexc('#2a4aa8') if y % 2 else hexc('#4f8cff'))
    put(2, 22, hexc('#2a4aa8'))
    rect(18, 18, 6, 1, hexc('#ffffff'))                                 # glint
    # torn section drifting off the front, with a jagged edge
    for (x, y) in ((34, 18), (34, 19), (35, 21), (34, 23), (35, 25), (34, 27)): put(x, y, edge)
    rect(38, 15, 8, 7, edge); rect(39, 16, 6, 5, hull); rect(39, 16, 6, 1, hullL); put(41, 18, hexc('#ffd34d'))

    # cutting beam from a little drone, sparks where it bites
    dx0, dy0 = 30, 6
    rect(dx0 - 2, dy0 - 1, 5, 3, edge); rect(dx0 - 1, dy0, 3, 1, hexc('#d6dcec')); put(dx0, dy0 + 1, hexc('#ff7ab0'))
    put(dx0 - 3, dy0 - 1, hexc('#a6f06a')); put(dx0 + 3, dy0 - 1, hexc('#a6f06a'))
    for i in range(1, 11):
        bx, by = dx0 + i * 0.35, dy0 + 1 + i
        put(round(bx), round(by), hexc('#fff3a0') if i % 2 else hexc('#ffd34d'))
    for (x, y, col) in ((35, 15, '#ffffff'), (36, 14, '#ffd34d'), (33, 15, '#ffd34d'), (37, 16, '#f08a4a'),
                        (34, 13, '#f08a4a'), (38, 13, '#ffd34d'), (32, 13, '#f08a4a'), (36, 11, '#ffd34d'), (39, 15, '#ffffff')):
        put(x, y, hexc(col))
    # scrap bits drifting toward the planet
    for (x, y, col) in ((40, 26, '#9aa3bd'), (44, 24, '#d6dcec'), (38, 30, '#5a6078'), (47, 21, '#9aa3bd'), (42, 28, '#f08a4a')):
        put(x, y, hexc(col))
    return img

a = draw()
a.resize((512, 512), Image.NEAREST).save('icons/icon-512.png')
a.resize((192, 192), Image.NEAREST).save('icons/icon-192.png')
# Android may crop the icon to a circle: the same art with a band of sky round it, so nothing important is cut
draw(80).resize((640, 640), Image.NEAREST).save('icons/icon-maskable-640.png')
