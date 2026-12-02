# 2801 Studio — architecture portfolio

Static, responsive portfolio site for 2801 Architecture Studio (Klinë, Kosovo). No backend, database, runtime API or tracking. Project photos come from the studio's own posts in `../Website Images/`: they are cropped free of overlays and converted to WebP by `tools/process_images.py` (Pillow; run `python3 tools/process_images.py "../Website Images/2801_Facebook_Posts/2801_Facebook_Posts/Posts" assets/images/projects /tmp/sheet.jpg`), and the result lives in `assets/images/projects/`. The official logo masks (`assets/logo.png`, `assets/logo-lockup.png`) are generated from the original logo files in the same folder.

## Run locally (Node.js 18+)

```sh
npm run dev
```
Open http://localhost:4173. No `npm install` required. You can also open `dist/index.html` directly. `npm run build` regenerates `dist/`. Node is needed only for local authoring/build, not hosting.

## Contents
- `studio.json`: studio identity, contact information, homepage intro, design preview flag.
- `projects.json`: project catalogue, categories, descriptions, cover images and galleries.
- `assets/images/`: all local media, including explicitly illustrative sample artwork.
- `assets/style.css`: responsive layout, visual tokens, type, transitions.
- `assets/app.js`: hero carousel, mobile menu, filtering, reveals and keyboard-accessible gallery.
- `build.mjs`: static page generator, creates individual HTML files with metadata.
- `import-instagram.mjs`: optional local import from an owner-authorized Instagram JSON export.
- `dist/`: ready-to-host static build (includes ten HTML pages in this demo).

## Add a real project
Place authorized, preferably optimized WebP/JPEG files in `assets/images/projects/your-project/`. Add an object to `projects.json`:

```json
{"slug":"your-project","title":"Project name","category":"Architecture","location":"Kosovo","year":2026,"area":"250 m²","status":"Completed","cover":"assets/images/projects/your-project/cover.webp","gallery":["assets/images/projects/your-project/cover.webp","assets/images/projects/your-project/02.webp"],"featured":true,"demo":false,"description":"Approved description."}
```
All paths are relative to the project root (not `dist`). `location`, `year`, `area`, `status` are optional. Use unique lowercase URL-safe slugs. Choose 3–5 featured projects. Categories are generated from the content. Run `npm run build` after edits. Keep actual project image descriptions and titles accurate.

## Instagram photos (owner-authorized workflow)
Instagram refused public automated access in this environment; no Instagram media were retrieved. Ask the owner for original high-resolution project photos (preferred) or an export of their Instagram account. In Accounts Center, find **Your information and permissions → Export your information** (wording may vary), select the studio account and export posts/media to device in JSON format, all time, high media quality. Do not send passwords, sessions, or the entire private account archive. Select only the studio's authorized public post content; messages and private information are unnecessary.

Extract the export ZIP locally and run:

```sh
node import-instagram.mjs "C:/path/to/extracted-export"
```

It reads common `posts.json` / `posts_1.json` layouts, copies supported still images into local assets, groups carousel images by post where the export supplies this metadata, and produces `projects.imported.json` and `instagram-import-report.json`. If no recognized post JSON is available, it tries image files inside `media/posts/`. This is not a live scraper, does not log in, and skips videos and missing media. Export layouts vary. Review the report, group multiple posts belonging to the same architectural project, correct captions and categories, choose featured images and remove unintended images. Copy reviewed entries into `projects.json` (replace demo entries). The importer never overwrites the current catalogue. It does not automatically assert that one post equals one real project.

## Launch checklist
- Confirm the official logo, identity, service list, language, descriptions, Instagram, email and phone. Replace the provisional wordmark and favicon as needed. English was chosen as a provisional presentation language.
- Confirm rights to all photos/renderings and any third-party architectural photography; use studio-owned originals when available.
- Remove all five sample studies and placeholder art. Use actual project titles and galleries. After review, set `studio.json` `demo` to `false` to remove the notice and noindex. Review the provisional site copy in `build.mjs` as well.
- Optimize images, check mobile/desktop and keyboard navigation with the final media, and add a real domain/canonical URLs/sitemap if desired.
- Publish the `dist/` directory to static hosting (Cloudflare Pages, Netlify, Vercel, GitHub Pages). Build command `npm run build`, output `dist`. No server required in production. `serve.mjs` is for local preview only.
- For owner-managed publishing without editing files, an optional Git-backed CMS can be added later. No admin panel or CMS is included.

## Verification
Build and JavaScript syntax checked locally. Browser tests with inlined local assets exercised hero controls, category filter, keyboard gallery, mobile menu and mobile viewport width. Local HTTP and file navigation were blocked by the execution environment, so full navigation over a live server and production deployment were not verified. The Instagram importer is tested against synthetic export data, not the actual studio archive.
