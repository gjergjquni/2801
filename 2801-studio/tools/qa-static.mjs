// Static QA over dist/: every internal link, image, srcset entry, script and
// stylesheet referenced by any page must exist. Run: node tools/qa-static.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) pages.push(p); } })(dist);
const problems = [];
let refs = 0;
for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  if (/http-equiv="refresh"/.test(html)) continue; // legacy /sq/ redirects
  const urls = new Set();
  for (const m of html.matchAll(/\s(?:href|src|data-src|data-cover|data-full|data-helmet)="([^"]+)"/g)) urls.add(m[1]);
  for (const m of html.matchAll(/\s(?:srcset|data-srcset)="([^"]+)"/g)) m[1].split(',').forEach(x => urls.add(x.trim().split(/\s+/)[0]));
  for (const m of html.matchAll(/"three":"([^"]+)"/g)) urls.add(m[1]);
  for (const m of html.matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!m[1].startsWith('data:')) urls.add(m[1]);
  for (const u of urls) {
    if (/^(https?:|mailto:|tel:|#|data:)/.test(u)) continue;
    refs++;
    const clean = u.split('#')[0].split('?')[0];
    if (!clean) continue;
    const target = path.resolve(path.dirname(page), clean);
    if (!target.startsWith(dist)) { problems.push(`${path.relative(dist, page)} → ${u} (outside site)`); continue; }
    if (!fs.existsSync(target)) problems.push(`${path.relative(dist, page)} → ${u} (missing)`);
  }
  if (!/<title>2801 Studio<\/title>/.test(html)) problems.push(`${path.relative(dist, page)}: title`);
  if (/noindex/.test(html)) problems.push(`${path.relative(dist, page)}: noindex present`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) problems.push(`${path.relative(dist, page)}: duplicate ids ${[...new Set(dup)].join(',')}`);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) problems.push(`${path.relative(dist, page)}: img without alt`);
}
// CSS url() references
const css = fs.readFileSync(path.join(dist, 'assets/style.css'), 'utf8');
for (const m of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
  if (/^(data:|#|%23)/.test(m[1])) continue; // fragments inside inline SVG data URIs
  refs++;
  if (!fs.existsSync(path.join(dist, 'assets', m[1]))) problems.push(`style.css → ${m[1]} (missing)`);
}
console.log(`${pages.length} pages, ${refs} references checked`);
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('static QA: all good');
