(()=>{
const q=(s,r=document)=>r.querySelector(s);
const qa=(s,r=document)=>[...r.querySelectorAll(s)];
document.documentElement.classList.add('js');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const imgReady=im=>(im.complete&&im.naturalWidth?Promise.resolve():new Promise(r=>{im.addEventListener('load',r,{once:true});im.addEventListener('error',r,{once:true})})).then(()=>im.decode?im.decode().catch(()=>{}):0);

/* —— Preloader: first visit per session. Holds at least 1.5s, at most 4s,
   and lifts once the first view's images are decoded and fonts are ready. —— */
const pl=q('.preloader');
window.__plDone=Promise.resolve();
if(pl&&!document.documentElement.classList.contains('pl-skip')){
  document.documentElement.classList.add('pl-active');
  window.gsap?.globalTimeline.pause();
  const t0=performance.now(),MIN=reduce?600:1500,MAX=4000;
  const critical=qa('.hero-image.active img, .project-cover-img, main img[fetchpriority="high"]').filter((x,i,a)=>a.indexOf(x)===i);
  const count=q('.pl-count',pl);
  const total=critical.length+1;let loaded=0,target=0,shown=0,running=true;
  const bump=()=>{loaded++;target=loaded/total*100};
  const tick=()=>{
    const tmin=Math.min(1,(performance.now()-t0)/MIN)*100;
    const goal=Math.min(target,tmin);
    shown+=(goal-shown)*.14;if(goal-shown<.4)shown=goal;
    if(count)count.textContent=String(Math.round(shown)).padStart(3,'0');
    pl.style.setProperty('--pl',(shown/100).toFixed(4));
    if(running)requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const assets=Promise.all([...critical.map(im=>imgReady(im).then(bump)),(document.fonts?.ready||Promise.resolve()).then(bump)]);
  window.__plDone=Promise.race([assets,sleep(MAX)])
    .then(()=>{target=100;return sleep(Math.max(0,MIN-(performance.now()-t0)))})
    .then(()=>sleep(260))
    .then(()=>{
      running=false;if(count)count.textContent='100';pl.style.setProperty('--pl','1');
      pl.classList.add('pl-leave');
      return sleep(reduce?0:520);
    })
    .then(()=>{
      pl.classList.add('pl-out');
      document.documentElement.classList.remove('pl-active');
      window.gsap?.globalTimeline.resume();
      window.__lenis?.start();
      try{sessionStorage.setItem('2801-seen','1')}catch(e){}
      setTimeout(()=>pl.classList.add('pl-gone'),1400);
    });
}

const themeBtn=q('.theme-toggle');
function syncTheme(){
  if(!themeBtn)return;
  const light=document.documentElement.dataset.theme==='light';
  themeBtn.setAttribute('aria-pressed',String(light));
  themeBtn.setAttribute('aria-label',light?themeBtn.querySelector('.theme-label.night').textContent:themeBtn.querySelector('.theme-label.day').textContent);
  const meta=q('meta[name="theme-color"]');
  if(meta)meta.setAttribute('content',light?'#f4f1ea':'#121311');
}
syncTheme();
themeBtn?.addEventListener('click',()=>{
  const next=document.documentElement.dataset.theme==='light'?'dark':'light';
  document.documentElement.dataset.theme=next;
  try{localStorage.setItem('2801-theme',next)}catch(e){}
  syncTheme();
});

const menu=q('.menu-toggle'),nav=q('#mobile-menu'),head=q('#header');
function closeMenu(){
  if(!menu)return;
  menu.setAttribute('aria-expanded','false');
  nav.hidden=true;
  head.classList.remove('menu-open');
  document.body.style.overflow='';document.documentElement.style.overflow='';
  window.__lenis?.start();
}
menu?.addEventListener('click',()=>{
  if(menu.getAttribute('aria-expanded')==='true')return closeMenu();
  menu.setAttribute('aria-expanded','true');
  nav.hidden=false;
  head.classList.add('menu-open');
  document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden';
  window.__lenis?.stop();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav&&!nav.hidden){closeMenu();menu.focus()}
});
matchMedia('(min-width:801px)').addEventListener('change',e=>{if(e.matches)closeMenu()});

// Clipped images (waiting for their reveal) never count as visible for native
// lazy loading, so start them about one screen ahead of time.
if('IntersectionObserver'in window){
  const ahead=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){ahead.unobserve(x.target);qa('img[loading="lazy"]',x.target).forEach(im=>im.loading='eager')}}),{rootMargin:'120% 0px'});
  qa('.reveal, .gallery-button, .project-card, .principles, .next-thumb, .studio-strip, .about-layout').forEach(x=>ahead.observe(x));
}
if('IntersectionObserver'in window){
  const io=new IntersectionObserver(entries=>entries.forEach(x=>{
    if(x.isIntersecting){
      io.unobserve(x.target);
      const im=q('img',x.target);
      (im?Promise.race([imgReady(im),sleep(1200)]):Promise.resolve()).then(()=>x.target.classList.add('visible'));
    }
  }),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  qa('.reveal').forEach(x=>io.observe(x));
}else qa('.reveal').forEach(x=>x.classList.add('visible'));

// A single entrance sequence gives the homepage a deliberate opening rhythm.
if(!reduce&&window.gsap&&q('.hero')){
  const opening=gsap.timeline({defaults:{ease:'power3.out'}});
  opening.from('.hero-image.active img',{scale:1.08,duration:1.5},0)
    .from('.hero-shade',{opacity:0,duration:1.1},0)
    .from('.header.over .brand, .header.over .desktop-nav, .header.over .header-tools',{
      y:-18,opacity:0,duration:.8,stagger:.08
    },.15)
    .from('.hero-center > :not(h1), .hero-bottom > *',{
      y:36,opacity:0,duration:1,stagger:.12
    },.3);
}

const hero=q('.hero');
if(hero){
  const slides=qa('[data-slide]',hero),captions=qa('[data-caption]',hero),progress=q('.hero-progress i');
  let index=0,timer,playing=!reduce&&slides.length>1;
  const portrait=matchMedia('(orientation: portrait) and (max-width: 900px)');
  function schedule(){
    clearTimeout(timer);
    progress?.classList.remove('running');
    if(playing&&!document.hidden){
      void progress.offsetWidth;
      progress.classList.add('running');
      // Portrait phones pan across each wide photo, so give every slide the length of its pan.
      timer=setTimeout(()=>go(index+1),portrait.matches?6000:3500);
    }
  }
  const loadSlide=s=>{
    const im=s&&q('img',s);if(!im)return Promise.resolve();
    const so=q('source',s);
    if(im.dataset.src){
      if(so?.dataset.srcset){so.srcset=so.dataset.srcset;so.removeAttribute('data-srcset')}
      im.src=im.dataset.src;im.removeAttribute('data-src');
    }
    return imgReady(im);
  };
  async function go(n){
    const next=(n+slides.length)%slides.length;
    await Promise.race([loadSlide(slides[next]),sleep(2500)]);
    index=next;
    loadSlide(slides[(index+1)%slides.length]);
    slides.forEach((s,i)=>{
      s.classList.toggle('active',i===index);
      s.setAttribute('aria-hidden',String(i!==index));
    });
    captions.forEach((s,i)=>s.hidden=i!==index);
    schedule();
  }
  document.addEventListener('visibilitychange',schedule);
  slides.forEach((s,i)=>s.setAttribute('aria-hidden',String(i!==0)));
  captions.forEach((s,i)=>s.hidden=i!==0);
  window.__plDone.then(()=>{loadSlide(slides[1]);schedule()});
  let start;
  hero.addEventListener('touchstart',e=>start=e.touches[0].clientX,{passive:true});
  hero.addEventListener('touchend',e=>{
    if(start!==undefined){
      const dx=e.changedTouches[0].clientX-start;
      if(Math.abs(dx)>60)go(index+(dx<0?1:-1));
      start=undefined;
    }
  },{passive:true});
  if(!reduce&&!(window.gsap&&window.ScrollTrigger&&q('.hero-cine'))){
    let ticking=false;
    const fade=()=>{
      const p=Math.max(0,Math.min(1,scrollY/(hero.offsetHeight*.7)));
      hero.style.setProperty('--scroll',p.toFixed(3));
      ticking=false;
    };
    addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(fade)}},{passive:true});
    fade();
  }
}

const filters=qa('[data-filter]');
filters.forEach(b=>b.addEventListener('click',()=>{
  const cat=b.dataset.filter;
  filters.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  let n=0;
  qa('.archive [data-category]').forEach(card=>{
    const show=cat==='*'||cat==='All'||card.dataset.category===cat;
    card.hidden=!show;
    if(show){card.classList.add('visible');if(card.classList.contains('project-card'))n++}
  });
  window.ScrollTrigger?.refresh();
  const count=q('.filter-count');
  const label=n===1?(count?.dataset.one||'work'):(count?.dataset.many||'works');
  if(count)count.textContent=`${n} ${label}`;
}));

const dialog=q('.lightbox'),gallery=qa('[data-gallery]');
if(dialog&&gallery.length){
  let idx=0,last;
  function show(n){
    idx=(n+gallery.length)%gallery.length;
    const source=q('img',gallery[idx]);
    const target=q('img',dialog);
    target.src=source.dataset.full||source.currentSrc||source.src;
    target.alt=source.alt;
    q('[data-light-count]',dialog).textContent=`${idx+1} / ${gallery.length}`;
  }
  gallery.forEach((b,i)=>b.onclick=()=>{
    last=b;show(i);dialog.showModal();document.body.style.overflow='hidden';
  });
  q('[data-close]')?.addEventListener('click',()=>dialog.close());
  q('[data-light-prev]')?.addEventListener('click',()=>show(idx-1));
  q('[data-light-next]')?.addEventListener('click',()=>show(idx+1));
  dialog.addEventListener('close',()=>{document.body.style.overflow='';last?.focus()});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')show(idx-1);
    if(e.key==='ArrowRight')show(idx+1);
  });
}

/* —— Smooth scroll (Lenis) —— */
let lenis=null;
if(!reduce&&window.Lenis){
  lenis=new Lenis({
    duration:1.15,
    easing:t=>Math.min(1,1.001-Math.pow(2,-10*t)),
    smoothWheel:true,
    touchMultiplier:1.1
  });
  document.documentElement.classList.add('lenis','lenis-smooth');
  window.__lenis=lenis;
  if(document.documentElement.classList.contains('pl-active'))lenis.stop();
  const raf=time=>{lenis.raf(time);requestAnimationFrame(raf)};
  requestAnimationFrame(raf);
  if(window.gsap&&window.ScrollTrigger){
    lenis.on('scroll',ScrollTrigger.update);
    gsap.ticker.lagSmoothing(0);
  }
}

/* —— Helmet → mark identity scroll —— */
const story=q('.mark-story');
if(story){
  if(reduce)story.style.setProperty('--p','1');
  else{
    let storyTick=false;
    const storyUpdate=()=>{
      const r=story.getBoundingClientRect();
      const span=r.height-innerHeight;
      const p=span>0?Math.max(0,Math.min(1,-r.top/span)):1;
      story.style.setProperty('--p',p.toFixed(4));
      storyTick=false;
    };
    const onStoryScroll=()=>{if(!storyTick){storyTick=true;requestAnimationFrame(storyUpdate)}};
    addEventListener('scroll',onStoryScroll,{passive:true});
    addEventListener('resize',storyUpdate);
    if(lenis)lenis.on('scroll',onStoryScroll);
    storyUpdate();
  }
}

/* —— 3D helmet: fetched in the background after the first view is ready —— */
const helmetHost=q('.mark-story[data-helmet]');
if(helmetHost&&!reduce){
  const start=()=>import(new URL(helmetHost.dataset.helmet,document.baseURI).href).catch(()=>helmetHost.classList.add('no-3d'));
  window.__plDone.then(()=>('requestIdleCallback' in window?requestIdleCallback(start,{timeout:1500}):setTimeout(start,400)));
}

/* —— Prefetch internal pages on hover or touch, so they open instantly —— */
const prefetched=new Set();
const prefetch=a=>{
  const u=a.href;if(!u||prefetched.has(u)||a.origin!==location.origin||a.hash&&a.pathname===location.pathname)return;
  prefetched.add(u);const l=document.createElement('link');l.rel='prefetch';l.href=u;document.head.append(l);
};
addEventListener('pointerover',e=>{const a=e.target.closest?.('a[href]');if(a)prefetch(a)},{passive:true});
addEventListener('touchstart',e=>{const a=e.target.closest?.('a[href]');if(a)prefetch(a)},{passive:true});

/* —— In-page links (#identity, #top): smooth through Lenis, instant without it —— */
qa('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href');if(id.length<2&&id!=='#')return;
  const target=id==='#top'||id==='#'?document.body:document.querySelector(id);if(!target)return;
  e.preventDefault();
  if(window.__lenis)window.__lenis.scrollTo(target===document.body?0:target,{duration:1.6});
  else target.scrollIntoView();
}));

/* —— Keep every ScrollTrigger position honest after anything that moves the layout —— */
if(window.ScrollTrigger){
  ScrollTrigger.config({ignoreMobileResize:true});
  addEventListener('load',()=>ScrollTrigger.refresh());
  document.fonts?.ready.then(()=>ScrollTrigger.refresh());
  addEventListener('pageshow',e=>{if(e.persisted)ScrollTrigger.refresh()});
}

/* —— Page wipe —— */
const wipe=q('.page-wipe');
async function playWipe(direction='in'){
  if(!wipe||reduce)return;
  wipe.classList.toggle('is-in',direction==='in');
  wipe.classList.toggle('is-out',direction==='out');
  const from=direction==='in'?0:1;
  const to=direction==='in'?1:0;
  wipe.style.transform=`scaleY(${from})`;
  await wipe.animate(
    [{transform:`scaleY(${from})`},{transform:`scaleY(${to})`}],
    {duration:720,easing:'cubic-bezier(.76,0,.24,1)',fill:'forwards'}
  ).finished;
}
(async()=>{
  try{
    if(sessionStorage.getItem('2801-wipe')==='1'){
      sessionStorage.removeItem('2801-wipe');
      wipe.style.transform='scaleY(1)';
      wipe.classList.add('is-out');
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      await playWipe('out');
    }
  }catch(e){}
})();

function goTo(href,{wipeNav=false}={}){
  const leave=async()=>{
    document.documentElement.classList.add('is-leaving');
    if(wipeNav){
      try{sessionStorage.setItem('2801-wipe','1')}catch(e){}
      await playWipe('in');
    }
    location.href=href;
  };
  if(document.startViewTransition&&!wipeNav&&!reduce){
    const vt=document.startViewTransition(()=>leave());
    ['ready','finished','updateCallbackDone'].forEach(k=>vt?.[k]?.catch(()=>{}));
  }else leave();
}

qa('[data-wipe]').forEach(a=>{
  a.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank')return;
    e.preventDefault();
    goTo(a.href,{wipeNav:true});
  });
});

/* —— One-line headings: shrink each to fit its column (wraps normally on phones) —— */
function fitHeadings(){
  qa('[data-fit]').forEach(el=>{
    el.style.fontSize='';
    if(innerWidth<700)return;
    const avail=el.clientWidth;if(!avail)return;
    // Repeat a few times: parts that do not scale with the font (icons) need a second pass.
    // The column can narrow as the text shrinks (flex reflow), so re-measure each pass.
    for(let i=0;i<6&&el.scrollWidth>el.clientWidth+1;i++)el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*el.clientWidth/el.scrollWidth*.985)+'px';
  });
  window.ScrollTrigger?.refresh();
}
fitHeadings();
document.fonts?.ready.then(fitHeadings);
let fitT;addEventListener('resize',()=>{clearTimeout(fitT);fitT=setTimeout(fitHeadings,150)});

/* —— Editorial motion system —— */
const G=window.gsap,ST=window.ScrollTrigger;
const animate=!reduce&&G&&ST;
if(animate)G.registerPlugin(ST);
const EXPO='expo.out';

// Split a heading into masked words without touching inline markup (br, em, svg).
function splitWords(el){
  const words=[];
  const walk=node=>[...node.childNodes].forEach(n=>{
    if(n.nodeType===3){
      if(!n.textContent.trim())return;
      const frag=document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part=>{
        if(!part)return;
        if(/^\s+$/.test(part)){frag.append(part);return}
        const w=document.createElement('span'),i=document.createElement('span');
        w.className='sw';i.className='sw-i';i.textContent=part;
        w.append(i);frag.append(w);words.push(i);
      });
      n.replaceWith(frag);
    }else if(n.nodeType===1&&!n.matches('svg,br,.ico'))walk(n);
  });
  walk(el);
  qa('.ico',el).forEach(icon=>words.push(icon));
  return words;
}
qa('[data-split]').forEach(el=>{
  if(!animate){el.classList.add('split-on');return}
  const words=splitWords(el);
  G.set(words,{yPercent:118});
  el.classList.add('split-on');
  const inHero=el.closest('.hero');
  G.to(words,{
    yPercent:0,duration:inHero?1.8:1.6,ease:'power4.out',
    stagger:words.length>5?{amount:.4}:.09,
    delay:inHero?.45:.05,
    scrollTrigger:inHero?null:{trigger:el,start:'top 88%',once:true}
  });
});

// Splitting into masked words changes widths slightly: fit the headings again.
fitHeadings();
addEventListener('load',fitHeadings);

// Images sit slightly oversized and drift against the scroll.
if(animate){
  qa('.px').forEach(box=>{
    const im=q('img',box);if(!im)return;
    box.classList.add('px-on');
    G.fromTo(im,{'--py':'-7%'},{'--py':'7%',ease:'none',scrollTrigger:{trigger:box,start:'top bottom',end:'bottom top',scrub:1.2}});
  });
}

// Text links: the label rolls up and an identical copy follows it in.
qa('.text-link, .desktop-nav a, .footer-links a, .footer-bottom > a, .view-toggle button').forEach(a=>{
  const text=[...a.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());
  if(!text.length)return;
  const label=text.map(n=>n.textContent).join(' ').trim();
  const roll=document.createElement('span');
  roll.className='roll';
  roll.innerHTML='<span class="roll-a"></span><span class="roll-b" aria-hidden="true"></span>';
  roll.firstChild.textContent=label;roll.lastChild.textContent=label;
  text[0].replaceWith(roll);
  text.slice(1).forEach(n=>n.remove());
  if(a.lastChild&&a.lastChild.nodeType===1&&a.lastChild.matches('svg'))roll.after(' ');
});

/* —— Home hero: pinned cinematic beat borrowed from the project pages —— */
const cine=q('.hero-cine');
if(cine&&animate){
  const imgs=q('.hero-images',cine);
  G.timeline({scrollTrigger:{trigger:cine,start:'top top',end:'bottom bottom',scrub:true}})
    .fromTo(imgs,{scale:1.06,filter:'brightness(.62)'},{scale:1,filter:'brightness(.9)',ease:'none',duration:1},0)
    .to(q('.project-scroll-cue',cine),{opacity:0,ease:'none',duration:.2},.1)
    .to(q('.hero-bottom',cine),{opacity:0,y:-30,ease:'none',duration:.35},.3)
    .to(q('.hero-center',cine),{opacity:0,y:-80,ease:'none',duration:.4},.6);
}

/* —— Principles: vertical scroll drives a horizontal track —— */
const pr=q('.principles');
if(pr){
  const track=q('.pr-track',pr),bar=q('.pr-progress i',pr);
  // Same behaviour on every screen: vertical scroll drives the sideways track while the section is pinned.
  if(animate&&track){
    const dist=()=>Math.max(0,track.scrollWidth-innerWidth);
    G.to(track,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:pr,start:'top top',end:()=>'+='+dist(),pin:q('.pr-pin',pr),scrub:1,invalidateOnRefresh:true,onUpdate:st=>{if(bar)bar.style.transform=`scaleX(${st.progress})`}}});
    qa('.pr-img:not(.is-thumb) img',pr).forEach(im=>G.fromTo(im,{xPercent:6},{xPercent:-6,ease:'none',scrollTrigger:{trigger:pr,start:'top top',end:()=>'+='+dist(),scrub:1}}));
  }else pr.classList.add('is-native');
}

/* —— Counters —— */
qa('[data-count]').forEach(el=>{
  const n=+el.dataset.count;if(!animate||!n)return;
  const o={v:0};el.textContent='0';
  G.to(o,{v:n,duration:1.6,ease:n<10?'power2.inOut':'expo.out',onUpdate:()=>el.textContent=Math.round(o.v),scrollTrigger:{trigger:el,start:'top 88%',once:true}});
});

/* —— Project index: grid / list toggle with a cursor-following preview —— */
const archive=q('.archive'),index=q('.project-index'),grid=q('.archive .project-grid');
if(archive&&index&&grid){
  const buttons=qa('[data-view]',archive);
  const setView=(view,save=true)=>{
    archive.dataset.view=view;
    grid.hidden=view!=='grid';
    index.hidden=view!=='index';
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
    if(save)try{localStorage.setItem('2801-view',view)}catch(e){}
    if(view==='index'&&animate){
      G.fromTo(qa('.pi-row:not([hidden])',index),{y:40,opacity:0},{y:0,opacity:1,duration:1.2,stagger:.06,ease:EXPO,overwrite:true});
    }
    ST?.refresh();
  };
  buttons.forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
  let saved=null;try{saved=localStorage.getItem('2801-view')}catch(e){}
  setView(saved==='index'?'index':'grid',false);

  const preview=q('.pi-preview'),pimg=q('img',preview);
  const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(preview&&fine){
    let mx=innerWidth/2,my=innerHeight/2;
    const xTo=animate?G.quickTo(preview,'x',{duration:.7,ease:'power3'}):v=>preview.style.left=v+'px';
    const yTo=animate?G.quickTo(preview,'y',{duration:.7,ease:'power3'}):v=>preview.style.top=v+'px';
    const rTo=animate?G.quickTo(preview,'rotation',{duration:.9,ease:'power3'}):()=>{};
    let lastX=mx;
    addEventListener('pointermove',e=>{
      mx=e.clientX;my=e.clientY;
      xTo(mx);yTo(my);
      rTo(Math.max(-8,Math.min(8,(mx-lastX)*.35)));lastX=mx;
    },{passive:true});
    qa('.pi-row a',index).forEach(a=>{
      a.addEventListener('pointerenter',()=>{
        const src=a.dataset.cover;
        const box=q('.pi-preview-in',preview);if(box&&a.dataset.ratio)box.style.aspectRatio=a.dataset.ratio;
        if(pimg.getAttribute('src')!==src)pimg.src=src;
        index.classList.add('is-hovering');
        preview.classList.add('on');
      });
      a.addEventListener('pointerleave',()=>{
        index.classList.remove('is-hovering');
        preview.classList.remove('on');
      });
    });
  }
}

/* —— Project cinematic —— */
const project=q('[data-project]');
if(project&&window.gsap&&window.ScrollTrigger&&!reduce){
  gsap.registerPlugin(ScrollTrigger);

  const coverImg=q('.project-cover-img',project);
  // Projects marked heroFit: contain show their whole photo, so no zoom.
  const contain=project.classList.contains('hero-contain');
  const words=qa('.project-title .word>span',project);
  const cue=q('.project-scroll-cue',project);
  const info=q('.detail-info',project);
  const shots=qa('.gallery-button',project);

  gsap.set(info,{opacity:0,y:48});
  gsap.set(words,{y:'110%'});

  // Opening beat when landing on project
  gsap.fromTo(coverImg,
    contain?{filter:'brightness(0.35)'}:{scale:1.28,filter:'brightness(0.35)'},
    contain?{filter:'brightness(0.55)',duration:1.45,ease:'power3.out'}:{scale:1.16,filter:'brightness(0.55)',duration:1.45,ease:'power3.out'}
  );
  gsap.to(words,{y:'0%',stagger:.08,duration:1.1,ease:'power4.out',delay:.2});

  const heroTl=gsap.timeline({
    scrollTrigger:{
      trigger:'.project-hero',
      start:'top top',
      end:'bottom bottom',
      scrub:true
    }
  });
  heroTl
    .fromTo(coverImg,contain?{filter:'brightness(0.55)'}:{scale:1.16,filter:'brightness(0.55)'},contain?{filter:'brightness(0.82)',ease:'none',duration:1}:{scale:1,filter:'brightness(0.82)',ease:'none',duration:1},0)
    .to(cue,{opacity:0,ease:'none',duration:.25},0.5);

  gsap.to(info,{
    opacity:1,y:0,duration:1.15,ease:'power3.out',
    scrollTrigger:{trigger:info,start:'top 84%'}
  });

  shots.forEach(shot=>{
    ScrollTrigger.create({
      trigger:shot,
      start:'top 90%',
      onEnter:()=>shot.classList.add('is-in'),
      once:true
    });
  });
}

if(project&&reduce){
  qa('.gallery-button',project).forEach(b=>b.classList.add('is-in'));
  qa('.project-title .word>span',project).forEach(s=>s.style.transform='none');
  const info=q('.detail-info',project);
  if(info){info.style.opacity='1';info.style.transform='none'}
}
})();
