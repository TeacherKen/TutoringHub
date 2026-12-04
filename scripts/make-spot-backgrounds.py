# Spot the Difference: draws the backgrounds for the newer scenes (Kenney backgrounds, CC0, plus simple
# shapes drawn here). Writes public/games/art/spot/bg-*.jpg.  Run:  python3 scripts/make-spot-backgrounds.py
# Bands (800 x 225) sit at the top of the picture with the theme's ground colour below;
# "full" backgrounds (800 x 800) fill the whole picture.
from PIL import Image, ImageDraw, ImageFilter
import colorsys, math, os, random

ART = os.path.join(os.path.dirname(__file__), '..', 'public', 'games', 'art')
OUT = os.path.join(ART, 'spot')


def band(src):
  im = Image.open(os.path.join(ART, 'bg', src)).convert('RGB')
  return im.crop((0, 512, 1024, 800)).resize((800, 225), Image.LANCZOS)


def hue_shift(im, deg, sat=1.0):
  px = im.load()
  for y in range(im.height):
    for x in range(im.width):
      r, g, b = px[x, y]
      h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
      r, g, b = colorsys.hsv_to_rgb((h + deg / 360) % 1, min(1, s * sat), v)
      px[x, y] = (round(r * 255), round(g * 255), round(b * 255))
  return im


def mix(a, b, t):
  return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def save(im, name):
  im.convert('RGB').save(os.path.join(OUT, f'bg-{name}.jpg'), quality=84, optimize=True)
  print('wrote', name)


# Christmas village: snowy pines band.
save(band('pines.png'), 'pines')

# Candy land: the empty hills band, turned pink.
save(hue_shift(band('empty.png'), 120, 1.3), 'candy')

# Underwater reef (full): water getting darker with depth, light rays, bubbles, a sandy floor.
R = random.Random(7)
W = 800
FLOOR = 0.6
im = Image.new('RGB', (W, W))
d = ImageDraw.Draw(im)
for y in range(W):
  d.line([(0, y), (W, y)], fill=mix((120, 220, 245), (24, 110, 180), min(1, y / (W * FLOOR))))
rays = Image.new('L', (W, W), 0)
rd = ImageDraw.Draw(rays)
for i in range(5):
  x = 80 + i * 170 + R.randint(-30, 30)
  rd.polygon([(x, 0), (x + 60, 0), (x + 160, W * FLOOR), (x + 60, W * FLOOR)], fill=34)
im.paste(Image.new('RGB', (W, W), (255, 255, 255)), (0, 0), rays.filter(ImageFilter.GaussianBlur(14)))
d = ImageDraw.Draw(im)
for _ in range(40):
  x, y, r = R.randint(10, W - 10), R.randint(10, int(W * FLOOR) - 20), R.randint(3, 9)
  d.ellipse([x - r, y - r, x + r, y + r], outline=(225, 245, 255), width=2)
top = [(x, W * FLOOR + 10 * math.sin(x / 70) + 6 * math.sin(x / 23)) for x in range(0, W + 1, 8)]
d.polygon(top + [(W, W), (0, W)], fill=(240, 214, 150))
d.line(top, fill=(222, 190, 120), width=5)
for _ in range(260):
  x, y = R.randint(0, W), R.randint(int(W * FLOOR) + 18, W)
  d.ellipse([x - 2, y - 1, x + 2, y + 1], fill=(220, 188, 122))
save(im, 'reef')

# Messy room (full): wallpaper, a window, a skirting board, a wooden floor and a rug.
WALL = 0.3
im = Image.new('RGB', (W, W), (250, 228, 190))
d = ImageDraw.Draw(im)
for x in range(0, W, 40):
  d.rectangle([x, 0, x + 18, W * WALL], fill=(246, 219, 176))
d.rectangle([520, 30, 720, 190], fill=(255, 255, 255))
d.rectangle([530, 40, 710, 180], fill=(150, 214, 245))
d.ellipse([560, 110, 640, 150], fill=(255, 255, 255))
d.ellipse([600, 95, 690, 145], fill=(255, 255, 255))
d.rectangle([616, 40, 624, 180], fill=(255, 255, 255))
d.rectangle([530, 106, 710, 114], fill=(255, 255, 255))
d.rectangle([70, 50, 190, 140], fill=(120, 90, 60))
d.rectangle([80, 60, 180, 130], fill=(255, 236, 160))
d.polygon([(90, 125), (125, 80), (150, 110), (165, 95), (175, 125)], fill=(90, 180, 110))
d.ellipse([140, 66, 162, 88], fill=(255, 160, 60))
y0 = int(W * WALL)
d.rectangle([0, y0 - 14, W, y0], fill=(255, 255, 255))
for i, y in enumerate(range(y0, W, 46)):
  d.rectangle([0, y, W, y + 46], fill=(214, 160, 104) if i % 2 else (204, 150, 96))
  d.line([(0, y), (W, y)], fill=(176, 122, 72), width=2)
  for x in range((i * 137) % 260, W, 260):
    d.line([(x, y), (x, y + 46)], fill=(176, 122, 72), width=2)
d.ellipse([150, 470, 650, 720], fill=(110, 170, 220))
d.ellipse([180, 490, 620, 700], outline=(250, 250, 250), width=6)
save(im, 'room')

# Picnic (full): the park band, grass, and checked picnic blankets.
im = Image.new("RGB", (W, W), (35, 191, 118))
im.paste(Image.open(os.path.join(OUT, 'bg-park.jpg')), (0, 0))
d = ImageDraw.Draw(im)


def blanket(x0, y0, w, h, colour):
  cells = 6
  for i in range(cells):
    for j in range(cells):
      c = colour if (i + j) % 2 else (255, 255, 255)
      d.rectangle([x0 + i * w / cells, y0 + j * h / cells, x0 + (i + 1) * w / cells, y0 + (j + 1) * h / cells], fill=c)


blanket(70, 330, 260, 150, (230, 80, 80))
blanket(440, 520, 300, 180, (70, 140, 230))
blanket(120, 620, 200, 120, (240, 180, 50))
save(im, 'picnic')
