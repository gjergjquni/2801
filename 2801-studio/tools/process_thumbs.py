"""Card covers from the studio's Facebook posts (the designed 4:5 thumbnails with text).

Writes <slug>/thumb.avif, thumb-l.avif, thumb-m.avif and thumb-m.webp next to the
project photos and registers them in manifest.json, so build.mjs serves them like
any other photo. Run after process_images.py (which rewrites the manifest):

  python3 tools/process_thumbs.py "../Website Images/2801_Facebook_Posts/2801_Facebook_Posts/Posts" assets/images/projects
"""
import json
import os
import sys

from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
THUMBS = {  # project slug -> Facebook post number whose 01.jpg is the cover
    'shtepi-banimi-rr': '25',
    'objekt-rezidencial-kline': '19',
    'kisha-dugajeve': '31',
    'shtepi-banimi-er': '28',
    'shtepi-banimi-lk': '22',
}

manifest_path = os.path.join(OUT, 'manifest.json')
manifest = json.load(open(manifest_path))
for slug, post in THUMBS.items():
    folder = next(d for d in os.listdir(SRC) if d.startswith(post + ' '))
    im = Image.open(os.path.join(SRC, folder, '01.jpg')).convert('RGB')
    base = os.path.join(OUT, slug, 'thumb')
    for suffix, width in (('', im.width), ('-l', 1600), ('-m', 1200)):
        v = im if im.width <= width else im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        v.save(base + suffix + '.avif', 'AVIF', quality=66, speed=6)
        if suffix == '-m':
            v.save(base + suffix + '.webp', 'WEBP', quality=84, method=6)
    entry = {'src': f'{slug}/thumb.webp', 'w': im.width, 'h': im.height, 'fx': 50, 'fy': 50, 'thumb': True}
    manifest[slug] = [e for e in manifest[slug] if not e.get('thumb')] + [entry]
    print(slug, '←', folder, im.size)
# Principles: the six advice posts, in the order the home page shows them.
PRINCIPLES = ['36', '35', '33', '34', '32', '37']
manifest['parimet'] = [e for e in manifest.get('parimet', []) if not e.get('thumb')]
for i, post in enumerate(PRINCIPLES, 1):
    folder = next(d for d in os.listdir(SRC) if d.startswith(post + ' '))
    im = Image.open(os.path.join(SRC, folder, '01.jpg')).convert('RGB')
    base = os.path.join(OUT, 'parimet', f'thumb{i:02d}')
    for suffix, width in (('', im.width), ('-l', 1600), ('-m', 1200)):
        v = im if im.width <= width else im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        v.save(base + suffix + '.avif', 'AVIF', quality=66, speed=6)
        if suffix == '-m':
            v.save(base + suffix + '.webp', 'WEBP', quality=84, method=6)
    manifest['parimet'].append({'src': f'parimet/thumb{i:02d}.webp', 'w': im.width, 'h': im.height, 'fx': 50, 'fy': 50, 'thumb': True})
    print('parimet', i, '←', folder)
# Residential building: the six original Facebook posts, logo and all, as its gallery.
manifest['objekt-rezidencial-kline'] = [e for e in manifest['objekt-rezidencial-kline'] if not e.get('post')]
folder = next(d for d in os.listdir(SRC) if d.startswith('19 '))
for i in range(1, 7):
    im = Image.open(os.path.join(SRC, folder, f'{i:02d}.jpg')).convert('RGB')
    base = os.path.join(OUT, 'objekt-rezidencial-kline', f'post{i:02d}')
    for suffix, width in (('', im.width), ('-l', 1600), ('-m', 1200)):
        v = im if im.width <= width else im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        v.save(base + suffix + '.avif', 'AVIF', quality=66, speed=6)
        if suffix == '-m':
            v.save(base + suffix + '.webp', 'WEBP', quality=84, method=6)
    manifest['objekt-rezidencial-kline'].append({'src': f'objekt-rezidencial-kline/post{i:02d}.webp', 'w': im.width, 'h': im.height, 'fx': 50, 'fy': 50, 'post': True})
    print('post', i)
# Every other project: its original Facebook posts, unchanged, as the gallery.
POSTS = {
    'shtepi-banimi-rr': [('25', 6), ('24', 1), ('23', 6)],
    'kisha-dugajeve': [('31', 3), ('29', 6), ('30', 1)],
    'shtepi-banimi-er': [('28', 4), ('26', 1), ('27', 1)],
    'shtepi-banimi-lk': [('22', 1), ('21', 1), ('20', 1)],
    'gh-villa': [('07', 5)], 'vg-house': [('08', 4)], 'sgb-house': [('06', 3)],
    'id-penthouse': [('04', 8)], 'md-interior': [('03', 7)], 'zyre-shitjeje': [('05', 4)],
    'vila-druri': [('02', 14)],
}
for slug, posts in POSTS.items():
    manifest[slug] = [e for e in manifest[slug] if not e.get('post')]
    k = 0
    for post, count in posts:
        folder = next(d for d in os.listdir(SRC) if d.startswith(post + ' '))
        for n in range(1, count + 1):
            k += 1
            im = Image.open(os.path.join(SRC, folder, f'{n:02d}.jpg')).convert('RGB')
            base = os.path.join(OUT, slug, f'post{k:02d}')
            for suffix, width in (('', im.width), ('-l', 1600), ('-m', 1200)):
                v = im if im.width <= width else im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
                v.save(base + suffix + '.avif', 'AVIF', quality=66, speed=7)
                if suffix == '-m':
                    v.save(base + suffix + '.webp', 'WEBP', quality=84, method=4)
            manifest[slug].append({'src': f'{slug}/post{k:02d}.webp', 'w': im.width, 'h': im.height, 'fx': 50, 'fy': 50, 'post': True})
    print(slug, k)
json.dump(manifest, open(manifest_path, 'w'), indent=1)
