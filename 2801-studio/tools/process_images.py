import sys, os, json
from PIL import Image, ImageStat
SRC = sys.argv[1]; OUT = sys.argv[2]; SHEET = sys.argv[3]
P = lambda n: next(d for d in os.listdir(SRC) if d.startswith(n + ' '))

def band(im):
    """Photo band inside dark letterbox frames: longest run of textured rows."""
    g = im.convert('L').resize((200, im.height // 4))
    rows = [ImageStat.Stat(g.crop((0, y, 200, y + 1))).stddev[0] for y in range(g.height)]
    best, cur, start = (0, 0), 0, 0
    for y, s in enumerate(rows + [0]):
        if s > 14:
            if cur == 0: start = y
            cur += 1
        else:
            if cur > best[1] - best[0]: best = (start, start + cur)
            cur = 0
    t, b = best[0] * 4, best[1] * 4
    pad = int((b - t) * .012)
    return (0, t + pad, im.width, b - pad)

def frac(l, t, r, b):
    return lambda im: (int(im.width * l), int(im.height * t), int(im.width * r), int(im.height * b))

WM = frac(0, 0, 1, .9)          # early renders: drop the bottom watermark strip
SQ_WM = frac(0, 0, 1, .9)
COVER = frac(.018, .13, .982, .6)     # designed covers: photo between logo and text block
TOPLOGO = frac(0, .2, 1, 1)     # full-bleed photo with a centred logo near the top
MOOD = frac(.014, .27, .986, .72)
CAT_COVER = frac(.24, .1, 1, .93)
CAT_PAGE = frac(.24, .42, 1, .95)

projects = {
 'objekt-rezidencial-kline': [('19', '04', TOPLOGO), ('19', '02', TOPLOGO), ('19', '03', TOPLOGO), ('19', '05', TOPLOGO), ('17', '01', frac(.018, .12, .982, .62)), ('19', '06', frac(.03, .27, .97, .78))],
 'kisha-dugajeve': [('29', '06', band), ('29', '01', COVER), ('29', '02', band), ('29', '03', band), ('29', '04', band), ('29', '05', band), ('31', '02', band), ('31', '03', band)],
 'shtepi-banimi-er': [('09', '01', WM), ('28', '02', band), ('28', '03', band), ('28', '04', band), ('26', '01', COVER), ('27', '01', COVER)],
 'shtepi-banimi-rr': [('25', '03', band), ('25', '02', band), ('25', '04', band), ('25', '05', band), ('25', '06', band), ('24', '01', COVER), ('23', '02', band), ('23', '03', band), ('23', '04', band), ('23', '06', band)],
 'shtepi-banimi-lk': [('20', '01', COVER), ('22', '01', COVER), ('21', '01', COVER)],
 'gh-villa': [('07', n, WM) for n in ['01', '02', '03', '04', '05']],
 'vg-house': [('08', n, WM) for n in ['01', '02', '03', '04']],
 'sgb-house': [('06', n, WM) for n in ['01', '02', '03']],
 'id-penthouse': [('04', n, SQ_WM) for n in ['01', '02', '03', '04', '05', '06', '07', '08']],
 'md-interior': [('03', n, SQ_WM) for n in ['01', '02', '03', '04', '05', '06', '07']],
 'zyre-shitjeje': [('05', n, SQ_WM) for n in ['01', '02', '03', '04']],
 'vila-druri': [('02', '05', CAT_PAGE), ('02', '06', CAT_PAGE), ('02', '07', CAT_PAGE), ('02', '08', CAT_PAGE)],
 'parimet': [(n, '01', MOOD) for n in ['36', '35', '33', '34', '32', '37']],
}
manifest = {}
thumbs = []
for slug, items in projects.items():
    os.makedirs(os.path.join(OUT, slug), exist_ok=True)
    manifest[slug] = []
    for i, (post, img, crop) in enumerate(items, 1):
        im = Image.open(os.path.join(SRC, P(post), img + '.jpg')).convert('RGB')
        im = im.crop(crop(im))
        im.thumbnail((2000, 2000), Image.LANCZOS)
        rel = f'{slug}/{i:02d}.webp'
        im.save(os.path.join(OUT, rel), 'WEBP', quality=80, method=6)
        manifest[slug].append({'src': rel, 'w': im.width, 'h': im.height})
        t = im.copy(); t.thumbnail((240, 180)); thumbs.append((slug, i, t))
json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
cols = 10; cw, ch = 244, 200
sheet = Image.new('RGB', (cols * cw, ch * ((len(thumbs) + cols - 1) // cols)), (255, 0, 255))
from PIL import ImageDraw
d = ImageDraw.Draw(sheet)
for k, (slug, i, t) in enumerate(thumbs):
    x, y = (k % cols) * cw, (k // cols) * ch
    sheet.paste(t, (x + 2, y + 2)); d.text((x + 4, y + 184), f'{slug[:22]} {i}', fill=(255, 255, 0))
sheet.save(SHEET, quality=80)
print(sum(len(v) for v in manifest.values()), 'images')
