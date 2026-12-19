import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, 'dist');
const read = async f => JSON.parse(await fs.readFile(path.join(root, f), 'utf8'));
const studio = await read('studio.json');
const projects = await read('projects.json');
const media = {};
try {
  const m = await read('assets/images/projects/manifest.json');
  for (const list of Object.values(m)) for (const it of list) media['assets/images/projects/' + it.src] = it;
} catch {}
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const num = i => String(i + 1).padStart(2, '0');
const rel = (base, p) => String(p).startsWith('https://') ? p : base + p;
// Project photos ship as AVIF in three widths with a 1200px WebP fallback.
// `defer` leaves the URLs in data-* attributes so the script loads them on demand.
const img = (base, src, alt, cls = '', eager = false, attrs = '', defer = false) => {
  const m = media[src];
  if (!m) return `<img src="${e(rel(base, src))}" alt="${e(alt)}" class="${cls}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${attrs ? ' ' + attrs : ''}>`;
  const b = src.replace(/\.webp$/, '');
  const u = f => e(rel(base, f));
  let style = `object-position:${m.fx}% ${m.fy}%;`;
  let extra = attrs;
  if (/style="/.test(extra)) { extra = extra.replace('style="', `style="${style}`); style = ''; }
  const srcset = `${u(b + '-m.avif')} 1200w, ${u(b + '-l.avif')} 1600w, ${u(b + '.avif')} ${m.w}w`;
  // Full-screen heroes on a portrait phone show a tall slice of a wide photo: ask for the largest file so it stays sharp.
  const sizes = eager || defer ? '(orientation: portrait) 220vh, 100vw' : '(max-width: 800px) 100vw, 60vw';
  const s = defer ? `data-srcset="${srcset}"` : `srcset="${srcset}"`;
  const fallback = defer ? `data-src="${u(b + '-m.webp')}"` : `src="${u(b + '-m.webp')}"`;
  const h = Math.round(m.h * 1200 / m.w);
  return `<picture><source type="image/avif" ${s} sizes="${sizes}"><img ${fallback} width="1200" height="${h}" alt="${e(alt)}" class="${cls}" ${eager ? 'fetchpriority="high"' : defer ? '' : 'loading="lazy"'} decoding="async" data-full="${u(b + '.avif')}"${style ? ` style="${style}"` : ''}${extra ? ' ' + extra : ''}></picture>`;
};
const ratio = src => media[src] ? media[src].w / media[src].h : null;
// Frames take each photo's own proportions, so nothing is ever cropped.
const arStyle = (src, fallback = 1.5) => `aspect-ratio:${(ratio(src) || fallback).toFixed(4)}`;
const vtName = slug => `project-${String(slug).replace(/[^a-z0-9-]/gi, '')}`;

function tx(value, lang) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value[lang] ?? value.en ?? value.sq ?? '';
  return value ?? '';
}

for (const p of projects) {
  if (!/^[a-z0-9-]+$/.test(p.slug) || !tx(p.title, 'en') || !p.cover) throw Error('Invalid project: ' + p.slug);
}
if (new Set(projects.map(p => p.slug)).size !== projects.length) throw Error('Duplicate slugs');

const ui = {
  en: {
    skip: 'Skip to content',
    navLabel: 'Main navigation',
    mobileNav: 'Mobile navigation',
    langLabel: 'Language',
    homeLabel: '2801 Studio home',
    home: 'Home',
    work: 'Work',
    studio: 'Studio',
    contact: 'Contact',
    menu: 'Menu',
    dayMode: 'Day',
    nightMode: 'Night',
    getInTouch: '/ Get in touch',
    footerCta: `Let's talk about space.`,
    backToTop: 'Back to top ↑',
    featuredLabel: 'Featured work',
    heroEyebrow: 'Independent architecture & design / Kosovo',
    visualStudy: 'Visual study',
    featuredProject: 'Featured project',
    scroll: 'Scroll to explore ↓',
    prevSlide: 'Previous featured image',
    nextSlide: 'Next featured image',
    pause: 'Pause slideshow',
    play: 'Play slideshow',
    selectedKicker: '02 / Selected work',
    statement: `<span class="line">Architecture is more than what we see.</span><em>It is what we feel.</em>`,
    selectedStudies: 'Selected studies',
    selected: 'Selected work',
    viewAll: 'View all work',
    studioKicker: '03 / The studio',
    considered: 'Considered by design.',
    aboutStudio: 'About the studio',
    markKicker: '01 / Identity',
    markTitle: 'From Skanderbeg’s helmet to the mark.',
    markLead: 'Inspired by Gjergj Kastrioti and the symbolism of Albanian strength, resilience and pride.',
    markWords: 'Strength · Resilience · Pride ·',
    markStage1: 'Stage 1: Reference',
    markStage2: 'Stage 2: Abstraction',
    markStage3: 'Stage 3: Final mark',
    markHelmetAlt: 'Skanderbeg’s helmet, front view',
    markWordSub: 'Architecture Studio',
    illustrativeStudy: 'Illustrative architectural study',
    illustrativeAbout: 'Illustrative architecture study',
    illustrativeComposition: 'Illustrative architectural composition',
    architectureProject: 'Architecture studio project',
    illustrativePrefix: 'Illustrative study: ',
    portfolioKicker: '01 / Portfolio',
    collection: 'A collection of spaces, forms and ideas.',
    samplePreview: ' Sample content for the design preview.',
    filterLabel: 'Filter projects',
    all: 'All',
    viewLabel: 'Layout',
    viewGrid: 'Grid',
    viewIndex: 'Index',
    workOne: 'work',
    workMany: 'works',
    sampleStudy: 'Sample study',
    aboutKicker: '02 / Studio',
    designIntention: 'Design with intention',
    aboutSlash: '/ About',
    archDesign: 'Architecture & design.',
    getInTouchLink: 'Get in touch',
    areas: '/ Areas of practice',
    serviceArch: 'Architecture',
    serviceInterior: 'Interior design',
    serviceConcepts: 'Design concepts',
    serviceNote: 'Proposed service labels. Confirm with the studio before launch.',
    contactKicker: '03 / Contact',
    letsMake: 'From a glorious heritage, towards a magnificent future',
    contactLead: 'New projects, collaborations and enquiries.',
    enquiries: '/ Enquiries',
    instagramNote: 'Connect with the studio on Instagram.',
    basedIn: '/ Based in',
    contactPractice: 'Architecture & design',
    allWork: 'All work',
    category: 'Category',
    program: 'Program',
    principlesKicker: '/ How we think',
    principlesTitle: 'Six principles we build by.',
    servicesKicker: '/ Services',
    servicesLead: 'Complete solutions for every stage of a project. A clear approach, a structured process, a professional result.',
    statProjects: 'Projects',
    statServices: 'Services',
    statPlaces: 'Places',
    emailLabel: 'Email',
    phoneLabel: 'Phone',
    addressLabel: 'Studio',
    founderLabel: 'Founder',
    dragHint: 'Scroll',
    focus: 'Focus',
    location: 'Location',
    year: 'Year',
    area: 'Area',
    status: 'Status',
    content: 'Content',
    sampleNote: 'Illustrative sample, not a studio project',
    concept: '/ The concept',
    openImage: 'Open image',
    view: 'view',
    nextWorkKicker: '/ Next work',
    galleryLabel: 'Project gallery',
    viewerLabel: 'Project image viewer',
    closeGallery: 'Close gallery',
    prevImage: 'Previous image',
    nextImage: 'Next image',
    expanded: 'Expanded project image',
    notFoundTitle: 'Not found',
    notFound: 'Page not found.',
    notFoundDesc: 'Page not found',
    returnHome: 'Return home',
    demoNote: 'DESIGN PREVIEW / Illustrative imagery, not studio projects.',
    homeTitle: 'Architecture & Design',
    workTitle: 'Work',
    studioTitle: 'Studio',
    contactTitle: 'Contact',
    workDesc: 'Explore the project collection.',
    contactDesc: 'Connect with 2801 Studio.'
  },
  sq: {
    skip: 'Kalo te përmbajtja',
    navLabel: 'Navigimi kryesor',
    mobileNav: 'Navigimi në celular',
    langLabel: 'Gjuha',
    homeLabel: '2801 Studio, faqja kryesore',
    home: 'Kreu',
    work: 'Projektet',
    studio: 'Studio',
    contact: 'Kontakt',
    menu: 'Menu',
    dayMode: 'Ditë',
    nightMode: 'Natë',
    getInTouch: '/ Na kontaktoni',
    footerCta: 'Le të flasim për hapësirën.',
    backToTop: 'Lart ↑',
    featuredLabel: 'Projekte të zgjedhura',
    heroEyebrow: 'Arkitekturë dhe dizajn i pavarur / Kosovë',
    visualStudy: 'Studim vizual',
    featuredProject: 'Projekt i zgjedhur',
    scroll: 'Shfleto poshtë ↓',
    prevSlide: 'Imazhi i mëparshëm',
    nextSlide: 'Imazhi tjetër',
    pause: 'Ndalo prezantimin',
    play: 'Nis prezantimin',
    selectedKicker: '02 / Projekte të zgjedhura',
    statement: `<span class="line">Arkitektura është më shumë se ajo që shohim.</span><em>Është ajo që ndiejmë.</em>`,
    selectedStudies: 'Studime të zgjedhura',
    selected: 'Projekte të zgjedhura',
    viewAll: 'Të gjitha projektet',
    studioKicker: '03 / Studioja',
    considered: 'E menduar me kujdes.',
    aboutStudio: 'Rreth studios',
    markKicker: '01 / Identiteti',
    markTitle: 'Nga përkrenarja e Skënderbeut te shenja.',
    markLead: 'Frymëzuar nga Gjergj Kastrioti dhe nga simbolika e forcës, qëndresës dhe krenarisë shqiptare.',
    markWords: 'Forcë · Qëndresë · Krenari ·',
    markStage1: 'Faza 1: Referenca',
    markStage2: 'Faza 2: Abstraksioni',
    markStage3: 'Faza 3: Shenja finale',
    markHelmetAlt: 'Përkrenarja e Skënderbeut, pamje frontale',
    markWordSub: 'Architecture Studio',
    illustrativeStudy: 'Studim ilustrues arkitektonik',
    illustrativeAbout: 'Studim ilustrues i arkitekturës',
    illustrativeComposition: 'Kompozim ilustrues arkitektonik',
    architectureProject: 'Projekt i studios së arkitekturës',
    illustrativePrefix: 'Studim ilustrues: ',
    portfolioKicker: '01 / Portofol',
    collection: 'Një koleksion hapësirash, formash dhe idesh.',
    samplePreview: ' Përmbajtje shembull për pamjen paraprake.',
    filterLabel: 'Filtro projektet',
    all: 'Të gjitha',
    viewLabel: 'Pamja',
    viewGrid: 'Rrjetë',
    viewIndex: 'Listë',
    workOne: 'projekt',
    workMany: 'projekte',
    sampleStudy: 'Studim shembull',
    aboutKicker: '02 / Studio',
    designIntention: 'Dizajn me qëllim',
    aboutSlash: '/ Rreth',
    archDesign: 'Arkitekturë dhe dizajn.',
    getInTouchLink: 'Na kontaktoni',
    areas: '/ Fushat e praktikës',
    serviceArch: 'Arkitekturë',
    serviceInterior: 'Dizajn i brendshëm',
    serviceConcepts: 'Koncepte dizajni',
    serviceNote: 'Emërtime të propozuara të shërbimeve. Konfirmojini me studion para publikimit.',
    contactKicker: '03 / Kontakt',
    letsMake: 'Nga një trashëgimi e lavdishme, drejt një të ardhmeje madhështore',
    contactLead: 'Projekte të reja, bashkëpunime dhe kërkesa.',
    enquiries: '/ Kërkesa',
    instagramNote: 'Lidhuni me studion në Instagram.',
    basedIn: '/ Me seli në',
    contactPractice: 'Arkitekturë dhe dizajn',
    allWork: 'Të gjitha projektet',
    category: 'Kategoria',
    program: 'Programi',
    principlesKicker: '/ Si mendojmë',
    principlesTitle: 'Gjashtë parime me të cilat ndërtojmë.',
    servicesKicker: '/ Shërbimet',
    servicesLead: 'Zgjidhje të plota për çdo fazë të projektit. Qasje e qartë, proces i strukturuar, rezultat profesional.',
    statProjects: 'Projekte',
    statServices: 'Shërbime',
    statPlaces: 'Vende',
    emailLabel: 'Email',
    phoneLabel: 'Telefon',
    addressLabel: 'Studio',
    founderLabel: 'Themelues',
    dragHint: 'Shfleto',
    focus: 'Fokusi',
    location: 'Vendndodhja',
    year: 'Viti',
    area: 'Sipërfaqja',
    status: 'Statusi',
    content: 'Përmbajtja',
    sampleNote: 'Shembull ilustrues, nuk është projekt i studios',
    concept: '/ Koncepti',
    openImage: 'Hap imazhin',
    view: 'pamje',
    nextWorkKicker: '/ Projekti tjetër',
    galleryLabel: 'Galeria e projektit',
    viewerLabel: 'Shikuesi i imazheve të projektit',
    closeGallery: 'Mbyll galerinë',
    prevImage: 'Imazhi i mëparshëm',
    nextImage: 'Imazhi tjetër',
    expanded: 'Imazhi i zmadhuar i projektit',
    notFoundTitle: 'Nuk u gjet',
    notFound: 'Faqja nuk u gjet.',
    notFoundDesc: 'Faqja nuk u gjet',
    returnHome: 'Kthehu në faqen kryesore',
    demoNote: 'PARASHIKIM I DIZAJNIT / Imazhe ilustruese, jo projekte të studios.',
    homeTitle: 'Arkitekturë dhe dizajn',
    workTitle: 'Projektet',
    studioTitle: 'Studio',
    contactTitle: 'Kontakt',
    workDesc: 'Eksploroni koleksionin e projekteve.',
    contactDesc: 'Lidhuni me 2801 Studio.'
  }
};

const logo = `<span class="logo-mark" aria-hidden="true"></span>`;
const lockup = `<span class="logo-lockup" aria-hidden="true"></span><span class="logo-mark logo-mark-sm" aria-hidden="true"></span>`;
const ico = (body) => `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true">${body}</svg>`;
const arrow = ico('<path d="M4 12 L12 4 M6.2 4 H12 V9.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>');
const arrowLeft = ico('<path d="M10 3.2 L4.5 8 L10 12.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>');
const arrowRight = ico('<path d="M6 3.2 L11.5 8 L6 12.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>');
const arrowUp = ico('<path d="M3.2 10 L8 4.5 L12.8 10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>');
const arrowDown = ico('<path d="M3.2 6 L8 11.5 L12.8 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>');
const pauseIcon = ico('<path d="M5.2 3.2 V12.8 M10.8 3.2 V12.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>');
const sunIcon = ico('<circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.7 V3.2 M8 12.8 V14.3 M1.7 8 H3.2 M12.8 8 H14.3 M3.7 3.7 L4.8 4.8 M11.2 11.2 L12.3 12.3 M12.3 3.7 L11.2 4.8 M4.8 11.2 L3.7 12.3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>');
const moonIcon = ico('<path d="M9.4 2.3 A5.3 5.3 0 1 0 13.5 9.6 A3.7 3.7 0 0 1 9.4 2.3 Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>');
const instagramIcon = ico('<rect x="2.3" y="2.3" width="11.4" height="11.4" rx="3" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2.45" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="11.25" cy="4.75" r="0.7" fill="currentColor"/>');
function textIcons(html) {
  return html.replaceAll('↗', arrow).replaceAll('←', arrowLeft).replaceAll('→', arrowRight).replaceAll('↑', arrowUp).replaceAll('↓', arrowDown).replaceAll('Ⅱ', pauseIcon);
}

function context(lang, depth, pagePath) {
  const langDepth = depth + (lang === 'en' ? 1 : 0);
  const up = n => '../'.repeat(n);
  return {
    lang,
    t: ui[lang],
    pageBase: up(depth),
    assetBase: up(langDepth),
    alt(target) {
      return up(langDepth) + (target === 'en' ? 'en/' : '') + pagePath;
    },
    copy: {
      headline: tx(studio.headline, lang),
      intro: tx(studio.intro, lang),
      about: tx(studio.about, lang),
      location: tx(studio.location, lang),
      address: tx(studio.address, lang)
    },
    list: projects.map(p => ({
      ...p,
      title: tx(p.title, lang),
      category: tx(p.category, lang),
      description: tx(p.description, lang),
      location: tx(p.location, lang),
      status: tx(p.status, lang),
      area: tx(p.area, lang),
      program: tx(p.program, lang)
    }))
  };
}

function langSwitch(c) {
  const link = (code, label, name) => `<a href="${e(c.alt(code))}" hreflang="${code}" lang="${code}" title="${e(name)}" ${c.lang === code ? 'aria-current="true"' : ''}>${label}</a>`;
  return `<nav class="lang-switch" aria-label="${e(c.t.langLabel)}">${link('en', 'EN', 'English')}<span aria-hidden="true">/</span>${link('sq', 'SHQ', 'Shqip')}</nav>`;
}

function themeButton(t) {
  return `<button class="theme-toggle" type="button" aria-pressed="false" aria-label="${e(t.dayMode)}"><span class="theme-ico sun">${sunIcon}</span><span class="theme-ico moon">${moonIcon}</span><span class="theme-label day">${e(t.dayMode)}</span><span class="theme-label night">${e(t.nightMode)}</span></button>`;
}

function header(c, active, hero = false) {
  const {t, pageBase} = c;
  const items = [['work', t.work, 'projects/index.html'], ['studio', t.studio, 'studio/index.html'], ['contact', t.contact, 'contact/index.html']];
  return `<header class="header ${hero ? 'over' : ''}" id="header"><a class="brand" href="${pageBase}index.html" aria-label="${e(t.homeLabel)}">${lockup}</a><p class="architect">Margon Matiqi</p><nav aria-label="${e(t.navLabel)}" class="desktop-nav">${items.map(([k, n, u]) => `<a ${active === k ? 'aria-current="page"' : ''} href="${pageBase + u}">${e(n)}</a>`).join('')}</nav><div class="header-tools">${themeButton(t)}${langSwitch(c)}<a class="nav-social" href="${e(studio.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${instagramIcon}</a><button class="menu-toggle" aria-expanded="false" aria-controls="mobile-menu"><span>${e(t.menu)}</span><i></i><i></i></button></div></header><nav id="mobile-menu" class="mobile-menu" hidden aria-label="${e(t.mobileNav)}"><p class="menu-name">Margon Matiqi</p><a href="${pageBase}index.html">${e(t.home)} <small>01</small></a><a href="${pageBase}projects/index.html">${e(t.work)} <small>02</small></a><a href="${pageBase}studio/index.html">${e(t.studio)} <small>03</small></a><a href="${pageBase}contact/index.html">${e(t.contact)} <small>04</small></a><a class="small" href="${e(studio.instagram)}">Instagram ↗</a></nav>`;
}

function footer(c) {
  const {t, pageBase, copy} = c;
  return `<footer class="footer"><div class="footer-top"><div><p class="eyebrow">${e(t.getInTouch)}</p><a class="footer-cta" data-split data-fit href="${pageBase}contact/index.html">${t.footerCta} <span>↗</span></a></div><div class="footer-links"><a href="${pageBase}projects/index.html">${e(t.work)}</a><a href="${pageBase}studio/index.html">${e(t.studio)}</a><a href="${e(studio.instagram)}" target="_blank" rel="noopener noreferrer">Instagram ↗</a>${studio.email ? `<a href="mailto:${e(studio.email)}">${e(studio.email)}</a>` : ''}${studio.phone ? `<a href="tel:${e(studio.phone.replace(/\s/g, ''))}">${e(studio.phone)}</a>` : ''}<p>${e(copy.address || copy.location)}</p></div></div><div class="footer-bottom"><a href="${pageBase}index.html" class="brand" aria-label="${e(t.homeLabel)}">${logo}</a><p class="credits"><span>© 2801 Studio. All rights reserved.</span><span class="credits-by">Crafted by <a href="https://gjergj.online/" target="_blank" rel="noopener">Gjergj Çuni</a></span></p><a href="#top">${e(t.backToTop)}</a></div></footer>`;
}

// Cache-busting token that changes whenever the shipped CSS or JS changes.
const assetVersion = createHash('sha1').update(await Promise.all(['assets/style.css', 'assets/app.js', 'assets/helmet.js'].map(f => fs.readFile(path.join(root, f))).flat()).then(b => Buffer.concat(b))).digest('hex').slice(0, 10);

// First-visit intro: the mark draws itself while the first view's images load.
function preloader() {
  return `<div class="preloader" aria-hidden="true"><div class="pl-stage"><span class="pl-logo pl-ghost"></span><span class="pl-logo pl-fill"></span></div><div class="pl-foot"><span>2801 Architecture Studio</span><span class="pl-count">000</span></div></div>`;
}

function shell(c, {title, desc, active, hero = false, body, page = '', three = false}) {
  const {t, lang, assetBase} = c;
  const pageAttr = page ? ` class="page-${e(page)}" data-page="${e(page)}"` : '';
  const v = assetVersion;
  const motion = `<script defer src="${assetBase}assets/vendor/lenis.min.js?v=${v}"></script><script defer src="${assetBase}assets/vendor/gsap.min.js?v=${v}"></script><script defer src="${assetBase}assets/vendor/ScrollTrigger.min.js?v=${v}"></script>`;
  return `<!DOCTYPE html><html lang="${lang}" class="lang-${lang}" data-theme="dark"><head><script>document.documentElement.classList.add('js');(function(){var q=function(e){var v=e.viewTransition;if(!v)return;['ready','finished','updateCallbackDone'].forEach(function(k){v[k]&&v[k].catch(function(){})})};addEventListener('pageswap',q);addEventListener('pagereveal',q)})();try{if(sessionStorage.getItem('2801-seen'))document.documentElement.classList.add('pl-skip')}catch(e){}try{var theme=localStorage.getItem('2801-theme');if(theme==='light'||theme==='dark')document.documentElement.dataset.theme=theme}catch(e){}</script><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>2801 Studio</title><meta name="description" content="${e(desc)}"><meta name="theme-color" content="#121311"><meta property="og:title" content="${e(title)} | 2801 Studio"><meta property="og:description" content="${e(desc)}"><meta property="og:image" content="${assetBase}assets/og.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="alternate" hreflang="en" href="${e(c.alt('en'))}"><link rel="alternate" hreflang="sq" href="${e(c.alt('sq'))}"><link rel="alternate" hreflang="x-default" href="${e(c.alt('sq'))}"><link rel="icon" href="${assetBase}assets/favicon.png" type="image/png"><link rel="apple-touch-icon" href="${assetBase}assets/apple-touch-icon.png"><meta name="apple-mobile-web-app-title" content="2801 Studio"><meta name="format-detection" content="telephone=no"><link rel="stylesheet" href="${assetBase}assets/style.css?v=${v}">${motion}<script defer src="${assetBase}assets/app.js?v=${v}"></script>${three ? `<script type="importmap">{"imports":{"three":"${assetBase || './'}assets/vendor/three/build/three.module.min.js"}}</script>` : ''}${studio.demo ? '<meta name="robots" content="noindex,nofollow">' : ''}<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}</script><script defer src="/_vercel/insights/script.js"></script></head><body id="top"${pageAttr}>${preloader()}<a class="skip" href="#main">${e(t.skip)}</a>${header(c, active, hero)}<main id="main">${body}</main>${footer(c)}<div class="page-wipe" aria-hidden="true"></div></body></html>`;
}

function card(c, p, i) {
  const {t, pageBase, assetBase} = c;
  const alt = p.demo ? `${t.illustrativeStudy}: ${p.title}` : p.title;
  const cat = `${p.category}${p.demo ? ' / ' + t.sampleStudy : ''}`;
  const src = p.thumb || p.cover;
  return `<article class="project-card reveal" data-category="${e(p.category)}" style="--r:${(ratio(src) || .8).toFixed(4)}"><a href="${pageBase}projects/${e(p.slug)}/index.html" data-project-link="${e(p.slug)}"><div class="card-image${p.thumb ? ' is-thumb' : ''}" style="${arStyle(src)}">${img(assetBase, p.thumb || p.cover, alt, '', false, `style="view-transition-name:${vtName(p.slug)}"`)}<span class="card-open">↗</span></div><div class="card-meta"><div><h3>${e(p.title)}</h3><p>${e(cat)}</p></div><span>(${num(i)})</span></div></a></article>`;
}

function projectIndex(c) {
  const {pageBase, assetBase, list} = c;
  const rows = list.map((p, i) => {
    const meta = [p.location, p.year].filter(Boolean).join(', ');
    return `<li class="pi-row" data-category="${e(p.category)}"><a href="${pageBase}projects/${e(p.slug)}/index.html" data-project-link="${e(p.slug)}" data-cover="${e(rel(assetBase, media[p.cover] ? p.cover.replace(/\.webp$/, '-m.webp') : p.cover))}" data-ratio="${(ratio(p.cover) || 1.3).toFixed(4)}"><span class="pi-thumb" style="${arStyle(p.cover)}">${img(assetBase, p.cover, '', '')}</span><span class="pi-num">(${num(i)})</span><span class="pi-title"><span>${e(p.title)}</span></span><span class="pi-cat">${e(p.category)}</span><span class="pi-meta">${e(meta)}</span><span class="pi-arrow">↗</span></a></li>`;
  }).join('');
  return `<ol class="project-index" hidden>${rows}</ol><div class="pi-preview" aria-hidden="true"><div class="pi-preview-in"><img alt="" decoding="async"></div></div>`;
}

// Stills rendered from the 3D model: shown while the 3D loads, and as a scroll-driven fallback without WebGL.
const helmetStill = (base, name, cls, alt = '') => `<picture><source type="image/avif" srcset="${base}assets/images/helmet-${name}.avif"><img src="${base}assets/images/helmet-${name}.webp" width="1400" height="1600" alt="${e(alt)}" class="${cls}" decoding="async"></picture>`;
const abstractionSvg = `<svg class="mk-svg" viewBox="0 0 400 400" aria-hidden="true"><g class="mk-guides" fill="none" stroke="#f3f1eb" stroke-width=".6"><path d="M200 8 V392 M8 31 H392 M8 45 H392 M24 199 H376 M24 367 H376 M38 8 V392 M362 8 V392 M14 18 L66 58 M386 18 L334 58 M54 222 L176 292 M346 222 L224 292 M188 347 L212 363 M212 347 L188 363"/><circle cx="200" cy="215" r="67" stroke-opacity=".7"/></g><g class="mk-lines" fill="none" stroke="#f3f1eb" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path class="mk-draw" pathLength="1" d="M200 355 L159 223 C146 143 110 91 57 59 Q47 53 54 45 C118 71 174 119 194 181 Q200 193 206 181 C226 119 282 71 346 45 Q353 53 343 59 C290 91 254 143 241 223 Z"/><path class="mk-draw" pathLength="1" d="M138 240 A67 67 0 0 1 262 240"/><path class="mk-draw" pathLength="1" d="M102 261 L200 199 L298 261 L200 355 Z"/></g></svg>`;

function markStory(c) {
  const {t, assetBase} = c;
  const reference = helmetStill(assetBase, 'solid', 'mk-photo', t.markHelmetAlt);
  const stage = (n, art, label) => `<figure class="mk-stage mk-s${n}"><div class="mk-art">${art}</div><figcaption>${e(label)}</figcaption></figure>`;
  const finalMark = `<div class="mk-final"><span class="mk-stacked" role="img" aria-label="2801 Architecture Studio"></span></div>`;
  const words = `<div class="mk-words" aria-hidden="true"><span>${e(t.markWords)} ${e(t.markWords)} ${e(t.markWords)}</span></div>`;
  return `<section class="mark-story" id="identity" aria-labelledby="mark-title" data-helmet="${assetBase}assets/helmet.js?v=${assetVersion}"><div class="mark-sticky">${words}<canvas class="mk-canvas" role="img" aria-label="${e(t.markHelmetAlt)}"></canvas><div class="mk-poster" aria-hidden="true">${helmetStill(assetBase, 'solid', 'mk-still mk-still-solid')}${helmetStill(assetBase, 'wire', 'mk-still mk-still-wire')}</div><div class="mark-head"><p class="eyebrow">${e(t.markKicker)}</p><h2 id="mark-title" data-fit>${t.markTitle}</h2><p class="mark-lead">${e(t.markLead)}</p></div><div class="mark-stages">${stage(1, reference, t.markStage1)}${stage(2, abstractionSvg, t.markStage2)}${stage(3, finalMark, t.markStage3)}</div><div class="mark-progress" aria-hidden="true"><i></i></div></div></section>`;
}

function principles(c) {
  const {t, lang, assetBase} = c;
  const items = studio.principles || [];
  if (!items.length) return '';
  const cards = items.map((p, i) => `<li class="pr-card"><div class="pr-img${media[p.image]?.thumb ? ' is-thumb' : ''}">${img(assetBase, p.image, p[lang] || p.sq)}</div><div class="pr-copy"><span class="pr-num">${num(i)}</span><p>${e(p[lang] || p.sq)}</p></div></li>`).join('');
  return `<section class="principles" aria-labelledby="pr-title"><div class="pr-pin"><div class="pr-head section"><p class="eyebrow">${e(t.principlesKicker)}</p><h2 id="pr-title" data-split data-fit>${t.principlesTitle}</h2><div class="pr-progress" aria-hidden="true"><i></i></div></div><ol class="pr-track">${cards}</ol></div></section>`;
}

function homePage(c) {
  const {t, copy, list, pageBase, assetBase} = c;
  const slides = list.filter(p => p.featured);
  const shown = slides.length ? slides : list;
  // Hero carousel: an explicit, ordered pick of projects and the photo that reads best full-screen.
  const heroSlides = (studio.hero || []).map(h => { const p = list.find(x => x.slug === h.slug); return p && {...p, cover: h.image || p.cover, heroPosition: h.position}; }).filter(Boolean);
  const heroList = heroSlides.length ? heroSlides : shown;
  const stripCover = studio.stripImage || list[1]?.cover || list[0]?.cover;
  const stripAlt = studio.demo ? t.illustrativeComposition : t.architectureProject;
  const heroHtml = heroList.length
    ? `<section class="hero-cine"><div class="hero" aria-roledescription="carousel" aria-label="${e(t.featuredLabel)}"><div class="hero-images">${heroList.map((p, i) => `<div class="hero-image ${i === 0 ? 'active' : ''}" data-slide="${i}">${img(assetBase, p.cover, p.demo ? t.illustrativePrefix + p.title : p.title, '', i === 0, p.heroPosition ? `style="object-position:${e(p.heroPosition)}"` : '', i > 0)}</div>`).join('')}</div><div class="hero-shade"></div><div class="hero-center"><p class="eyebrow">${e(t.heroEyebrow)}</p><h1 data-split data-fit>${e(copy.headline)}</h1></div><div class="hero-bottom"><div class="hero-caption" aria-live="polite">${heroList.map((p, i) => `<a data-caption="${i}" ${i === 0 ? '' : 'hidden'} href="${pageBase}projects/${e(p.slug)}/index.html"><span class="eyebrow">${e(p.demo ? t.visualStudy : t.featuredProject)} / ${num(i)}</span><strong>${e(p.title)} ↗</strong></a>`).join('')}</div><a href="#identity" class="scroll-hint">${e(t.scroll)}</a></div><div class="project-scroll-cue" aria-hidden="true"><span></span></div><div class="hero-progress"><i></i></div></div></section>`
    : `<section class="page-head"><h1>${e(copy.headline)}</h1></section>`;
  const body = `${heroHtml}${markStory(c)}<section class="intro section" id="selected"><div class="intro-side"><p class="eyebrow">${e(t.selectedKicker)}</p><dl class="intro-meta reveal">${[[t.studio, studio.legalName || studio.name], [t.location, copy.location], [t.focus, `${t.serviceArch} · ${t.serviceInterior}`]].map(([k, v]) => `<div class="meta-row"><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></div><div><h2 class="statement" data-split data-fit>${t.statement}</h2><p class="intro-text reveal">${e(copy.intro)}</p></div></section><section class="section work-section"><div class="section-bar"><h2 data-split>${e(studio.demo ? t.selectedStudies : t.selected)}<span class="period">.</span></h2><a class="text-link" href="${pageBase}projects/index.html">${e(t.viewAll)} ${arrow}</a></div><div class="project-grid editorial">${shown.slice(0, 4).map((p, i) => card(c, p, i)).join('')}</div></section>${principles(c)}<section class="studio-strip section"><div class="studio-image reveal" style="${arStyle(stripCover, 1)}">${img(assetBase, stripCover, stripAlt)}</div><div class="studio-copy reveal"><p class="eyebrow">${e(t.studioKicker)}</p><h2 data-split data-fit>${t.considered}</h2><p>${e(copy.about)}</p><a class="text-link" href="${pageBase}studio/index.html">${e(t.aboutStudio)} ${arrow}</a></div></section>`;
  return shell(c, {hero: shown.length > 0, title: t.homeTitle, desc: copy.intro, body, three: true});
}

function workPage(c) {
  const {t, list} = c;
  const categories = [...new Set(list.map(p => p.category))];
  const body = `<section class="page-head section"><p class="eyebrow">${e(t.portfolioKicker)}</p><h1 data-split data-fit>${e(t.selected)}<span class="period">.</span></h1><div class="head-foot"><p>${e(t.collection)}${studio.demo ? e(t.samplePreview) : ''}</p><span>(${String(list.length).padStart(2, '0')})</span></div></section><section class="section archive"><div class="filters" aria-label="${e(t.filterLabel)}"><button aria-pressed="true" data-filter="*">${e(t.all)} <sup>${list.length}</sup></button>${categories.map(cat => `<button aria-pressed="false" data-filter="${e(cat)}">${e(cat)} <sup>${list.filter(p => p.category === cat).length}</sup></button>`).join('')}<span class="filter-count" data-one="${e(t.workOne)}" data-many="${e(t.workMany)}" aria-live="polite">${list.length} ${e(list.length === 1 ? t.workOne : t.workMany)}</span><div class="view-toggle" role="group" aria-label="${e(t.viewLabel)}"><button type="button" data-view="grid" aria-pressed="true">${e(t.viewGrid)}</button><button type="button" data-view="index" aria-pressed="false">${e(t.viewIndex)}</button></div></div><div class="project-grid">${list.map((p, i) => card(c, p, i)).join('')}</div>${projectIndex(c)}</section>`;
  return shell(c, {active: 'work', title: t.workTitle, desc: t.workDesc, body});
}

function aboutPage(c) {
  const {t, lang, copy, list, pageBase, assetBase} = c;
  const cover = studio.aboutImage || list[0]?.cover;
  const services = (studio.services || []).map(x => tx(x, lang));
  const places = new Set(list.map(p => (p.location || '').split(',')[0].trim()).filter(Boolean)).size;
  const stats = [[list.length, t.statProjects], [services.length, t.statServices], [places, t.statPlaces]];
  const body = `<section class="page-head section"><p class="eyebrow">${e(t.aboutKicker)}</p><h1 data-split data-fit>${t.designIntention}<span class="period">.</span></h1><div class="head-foot"><p>${e(studio.legalName || studio.name)}</p><span>${e(copy.location)}</span></div></section><section class="section about-layout"><div class="about-image reveal" style="${arStyle(cover, 1.1)}">${img(assetBase, cover, t.architectureProject)}</div><div><p class="eyebrow">${e(t.aboutSlash)}</p><h2 data-split data-fit>${e(t.archDesign)}</h2><p>${e(copy.about)}</p><p>${e(copy.intro)}</p>${studio.founder ? `<p class="founder"><span>${e(t.founderLabel)}</span> ${e(studio.founder)}</p>` : ''}<a class="text-link" href="${pageBase}contact/index.html">${e(t.getInTouchLink)} ${arrow}</a></div></section><section class="section stats">${stats.map(([n, l]) => `<div class="stat reveal"><strong data-count="${n}">${n}</strong><span>${e(l)}</span></div>`).join('')}</section><section class="section services"><div><p class="eyebrow">${e(t.servicesKicker)}</p><p class="services-lead">${e(t.servicesLead)}</p></div><div>${services.map((x, i) => `<h2 class="reveal">${e(x)}<span>${num(i)}</span></h2>`).join('')}</div></section>`;
  return shell(c, {active: 'studio', title: t.studioTitle, desc: copy.about, body});
}

function contactPage(c) {
  const {t, copy} = c;
  const tel = n => n.replace(/\s/g, '');
  const rows = [
    studio.email && [t.emailLabel, `<a class="contact-link" href="mailto:${e(studio.email)}">${e(studio.email)} ↗</a>`],
    studio.phone && [t.phoneLabel, `<a class="contact-link" href="tel:${e(tel(studio.phone))}">${e(studio.phone)}</a>${studio.phone2 ? `<a class="contact-link" href="tel:${e(tel(studio.phone2))}">${e(studio.phone2)}</a>` : ''}`],
    ['Instagram', `<a class="contact-link" href="${e(studio.instagram)}" target="_blank" rel="noopener noreferrer">@2801.studio ↗</a>`]
  ].filter(Boolean);
  const body = `<section class="page-head section contact-head"><p class="eyebrow">${e(t.contactKicker)}</p><h1 data-split data-fit>${t.letsMake}<span class="period">.</span></h1><div class="head-foot"><p>${e(t.contactLead)}</p></div></section><section class="section contact-layout"><div class="contact-rows">${rows.map(([k, v]) => `<div class="contact-row reveal"><p class="eyebrow">${e(k)}</p><div>${v}</div></div>`).join('')}</div><div><p class="eyebrow">${e(t.basedIn)}</p><h2 data-split data-fit>${e(copy.location)}</h2><p>${e(copy.address)}</p><p>${e(t.contactPractice)}</p></div></section>`;
  return shell(c, {active: 'contact', title: t.contactTitle, desc: t.contactDesc, body});
}

function detailPage(c, p, i) {
  const {t, list, pageBase, assetBase} = c;
  const gallery = p.gallery?.length ? p.gallery : [p.cover];
  const next = list[(i + 1) % list.length];
  const fields = [[t.category, p.category], [t.location, p.location], [t.program, p.program], [t.year, p.year], [t.area, p.area], [t.status, p.status]].filter(([, v]) => v);
  const titleParts = e(p.title).split(/\s+/);
  const titleWords = titleParts.map((w, i) => `<span class="word"><span>${w}${i === titleParts.length - 1 && !w.endsWith('.') ? '.' : ''}</span></span>`).join(' ');
  const body = `<article class="project-cinematic${p.heroFit === 'contain' ? ' hero-contain' : ''}" data-project="${e(p.slug)}"><section class="project-hero"><div class="project-hero-pin"><div class="project-cover"${p.heroFit === 'contain' && media[p.cover] ? ` style="--bg:url('${e(rel(assetBase, p.cover.replace(/\.webp$/, '-m.webp')))}')"` : ''}>${img(assetBase, p.cover, p.demo ? t.illustrativePrefix + p.title : p.title, 'project-cover-img', true, `style="view-transition-name:${vtName(p.slug)}"`)}</div><div class="project-hero-shade"></div><div class="project-hero-copy"><a class="text-link" href="${pageBase}projects/index.html">← ${e(t.allWork)}</a><p class="eyebrow">${num(i)} / ${e(p.category)}${p.demo ? ' / ' + e(t.sampleStudy) : ''}</p><h1 class="project-title" data-fit>${titleWords}</h1></div><div class="project-scroll-cue" aria-hidden="true"><span></span></div></div></section><section class="section detail-info"><dl>${fields.map(([k, v]) => `<div class="meta-row"><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}${p.demo ? `<div class="meta-row"><dt>${e(t.content)}</dt><dd>${e(t.sampleNote)}</dd></div>` : ''}</dl><div class="detail-copy"><p class="eyebrow">${e(t.concept)}</p><p class="detail-description">${e(p.description)}</p></div></section><section class="section detail-gallery" aria-label="${e(t.galleryLabel)}">${gallery.map((src, j) => `<button class="gallery-button${j === 0 && (ratio(src) || 1.5) >= 1.3 ? ' is-wide' : ''}" data-gallery="${j}"${ratio(src) ? ` style="aspect-ratio:${ratio(src).toFixed(4)}"` : ''} aria-label="${e(t.openImage)} ${j + 1}">${img(assetBase, src, `${p.title}, ${t.view} ${j + 1}`)}<span>↗</span></button>`).join('')}</section><section class="section next-project"><p class="eyebrow">${e(t.nextWorkKicker)}</p><a class="next-link" href="${pageBase}projects/${e(next.slug)}/index.html" data-wipe data-project-link="${e(next.slug)}"><div class="next-copy"><h2>${e(next.title)} <span>↗</span></h2></div><div class="next-thumb" style="${arStyle(next.cover, 1.35)}">${img(assetBase, next.cover, next.title, '', false, `style="view-transition-name:${vtName(next.slug)}"`)}</div></a></section></article><dialog class="lightbox" aria-label="${e(t.viewerLabel)}"><button data-close aria-label="${e(t.closeGallery)}">×</button><button data-light-prev aria-label="${e(t.prevImage)}">←</button><img alt="${e(t.expanded)}"><button data-light-next aria-label="${e(t.nextImage)}">→</button><span data-light-count></span></dialog>`;
  return shell(c, {active: 'work', title: p.title, desc: p.description, body, page: 'project', hero: true});
}

function notFoundPage(c) {
  const {t, pageBase} = c;
  return shell(c, {title: t.notFoundTitle, desc: t.notFoundDesc, body: `<section class="page-head section"><h1 data-split data-fit>${e(t.notFound)}</h1><a class="text-link" href="${pageBase}index.html">${e(t.returnHome)} ↗</a></section>`});
}

await fs.rm(out, {recursive: true, force: true});
await fs.mkdir(out, {recursive: true});
await fs.cp(path.join(root, 'assets'), path.join(out, 'assets'), {recursive: true});

async function write(file, html) {
  const dest = path.join(out, file);
  await fs.mkdir(path.dirname(dest), {recursive: true});
  await fs.writeFile(dest, textIcons(html));
}

let count = 0;
for (const lang of ['sq', 'en']) {
  const prefix = lang === 'en' ? 'en/' : '';
  const home = context(lang, 0, 'index.html');
  const section = pagePath => context(lang, 1, pagePath);
  await write(prefix + 'index.html', homePage(home));
  await write(prefix + 'projects/index.html', workPage(section('projects/index.html')));
  await write(prefix + 'studio/index.html', aboutPage(section('studio/index.html')));
  await write(prefix + 'contact/index.html', contactPage(section('contact/index.html')));
  await write(prefix + '404.html', notFoundPage(context(lang, 0, '404.html')));
  for (let i = 0; i < home.list.length; i++) {
    const pagePath = `projects/${home.list[i].slug}/index.html`;
    await write(prefix + pagePath, detailPage(context(lang, 2, pagePath), home.list[i], i));
  }
  count += home.list.length + 5;
}
const redirect = to => `<!DOCTYPE html><html lang="sq"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${to}"><link rel="canonical" href="${to}"><script>location.replace(${JSON.stringify(to)})</script></head><body></body></html>`;
const oldSq = [['sq/index.html', '../index.html'], ['sq/projects/index.html', '../../projects/index.html'], ['sq/studio/index.html', '../../studio/index.html'], ['sq/contact/index.html', '../../contact/index.html'], ['sq/404.html', '../404.html'], ...projects.map(p => [`sq/projects/${p.slug}/index.html`, `../../../projects/${p.slug}/index.html`])];
for (const [file, to] of oldSq) await write(file, redirect(to));
console.log(`Built ${count} pages in dist/ (sq default, en at /en/)`);
