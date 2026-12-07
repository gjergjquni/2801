import sys, os, json
from PIL import Image, ImageStat
SRC = sys.argv[1]; OUT = sys.argv[2]; SHEET = sys.argv[3]
P = lambda n: next(d for d in os.listdir(SRC) if d.startswith(n + ' '))


from PIL import ImageFilter, ImageEnhance

def enhance(im):
    """Upscale small renders (at most 2x) to 2400px wide, then sharpen and lift micro-contrast."""
    target = 2400
    if im.width < target:
        scale = min(2.0, target / im.width)
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    elif im.width > target:
        im.thumbnail((target, target), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2.2, percent=60, threshold=2))
    im = im.filter(ImageFilter.UnsharpMask(radius=0.8, percent=35, threshold=1))
    return ImageEnhance.Contrast(im).enhance(1.03)

def focal(im):
    """Centre of visual detail (edge energy), as percentages for CSS object-position."""
    g = im.convert('L').resize((160, max(1, round(160 * im.height / im.width))))
    e = g.filter(ImageFilter.FIND_EDGES)
    w, h = e.size; px = e.load()
    tot = sx = sy = 0
    for y in range(2, h - 2):
        for x in range(2, w - 2):
            v = px[x, y] ** 2
            tot += v; sx += v * x; sy += v * y
    if not tot: return 50, 50
    fx, fy = 100 * sx / tot / w, 100 * sy / tot / h
    # Pull halfway back to the centre: keep the subject in frame without hard off-centre crops.
    return round(min(80, max(20, 50 + (fx - 50) * .7))), round(min(78, max(22, 50 + (fy - 50) * .7)))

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
 'objekt-rezidencial-kline': [('19', '04', TOPLOGO), ('19', '02', TOPLOGO), ('19', '03', TOPLOGO), ('19', '05', TOPLOGO), ('19', '06', frac(.03, .27, .97, .78))],
 'kisha-dugajeve': [('29', '06', band), ('29', '01', COVER), ('29', '02', band), ('29', '03', band), ('29', '04', band), ('29', '05', band), ('31', '02', band), ('31', '03', band)],
 'shtepi-banimi-er': [('28', '02', band), ('28', '03', band), ('28', '04', band), ('26', '01', COVER), ('27', '01', COVER)],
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
# Hand-tuned focal points that the automatic detection gets wrong (slug, image number) -> (fx, fy).
FOCAL_OVERRIDES = {('vila-druri', 1): (51, 82)}  # gjergjquni/2801#27: keep the house in the hero
manifest = {}
thumbs = []
for slug, items in projects.items():
    os.makedirs(os.path.join(OUT, slug), exist_ok=True)
    manifest[slug] = []
    for i, (post, img, crop) in enumerate(items, 1):
        im = Image.open(os.path.join(SRC, P(post), img + '.jpg')).convert('RGB')
        im = im.crop(crop(im))
        im = enhance(im)
        fx, fy = focal(im)
        fx, fy = FOCAL_OVERRIDES.get((slug, i), (fx, fy))
        rel = f'{slug}/{i:02d}.webp'
        base = os.path.join(OUT, rel[:-5])
        # AVIF in three widths for modern browsers; WebP at two widths as the fallback.
        for suffix, width in (('', 2400), ('-l', 1600), ('-m', 1200)):
            v = im if im.width <= width else im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            v.save(base + suffix + '.avif', 'AVIF', quality=60, speed=6)
            if suffix == '-m':
                v.save(base + suffix + '.webp', 'WEBP', quality=82, method=6)
        manifest[slug].append({'src': rel, 'w': im.width, 'h': im.height, 'fx': fx, 'fy': fy})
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
