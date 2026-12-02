(()=>{
const q=(s,r=document)=>r.querySelector(s);
const qa=(s,r=document)=>[...r.querySelectorAll(s)];
document.documentElement.classList.add('js');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  document.body.style.overflow='';
}
menu?.addEventListener('click',()=>{
  if(menu.getAttribute('aria-expanded')==='true')return closeMenu();
  menu.setAttribute('aria-expanded','true');
  nav.hidden=false;
  head.classList.add('menu-open');
  document.body.style.overflow='hidden';
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav&&!nav.hidden){closeMenu();menu.focus()}
});
matchMedia('(min-width:801px)').addEventListener('change',e=>{if(e.matches)closeMenu()});

if('IntersectionObserver'in window){
  const io=new IntersectionObserver(entries=>entries.forEach(x=>{
    if(x.isIntersecting){x.target.classList.add('visible');io.unobserve(x.target)}
  }),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  qa('.reveal').forEach(x=>io.observe(x));
}else qa('.reveal').forEach(x=>x.classList.add('visible'));

// A single entrance sequence gives the homepage a deliberate opening rhythm.
if(!reduce&&window.gsap&&q('.hero')){
  const opening=gsap.timeline({defaults:{ease:'power3.out'}});
  opening.from('.hero-image.active img',{scale:1.13,duration:1.5},0)
    .from('.hero-shade',{opacity:0,duration:1.1},0)
    .from('.header.over .brand, .header.over .desktop-nav, .header.over .header-tools',{
      y:-18,opacity:0,duration:.8,stagger:.08
    },.15)
    .from('.hero-center > *, .hero-bottom > *',{
      y:36,opacity:0,duration:1,stagger:.12
    },.3);
}

const hero=q('.hero');
if(hero){
  const slides=qa('[data-slide]',hero),captions=qa('[data-caption]',hero),progress=q('.hero-progress i');
  let index=0,timer,playing=!reduce&&slides.length>1;
  function schedule(){
    clearTimeout(timer);
    progress?.classList.remove('running');
    if(playing&&!document.hidden){
      void progress.offsetWidth;
      progress.classList.add('running');
      timer=setTimeout(()=>go(index+1),7000);
    }
  }
  function go(n){
    index=(n+slides.length)%slides.length;
    slides.forEach((s,i)=>{
      s.classList.toggle('active',i===index);
      s.setAttribute('aria-hidden',String(i!==index));
    });
    captions.forEach((s,i)=>s.hidden=i!==index);
    schedule();
  }
  document.addEventListener('visibilitychange',schedule);
  go(0);
  let start;
  hero.addEventListener('touchstart',e=>start=e.touches[0].clientX,{passive:true});
  hero.addEventListener('touchend',e=>{
    if(start!==undefined){
      const dx=e.changedTouches[0].clientX-start;
      if(Math.abs(dx)>60)go(index+(dx<0?1:-1));
      start=undefined;
    }
  },{passive:true});
  if(!reduce){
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
    if(show){card.classList.add('visible');n++}
  });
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
    target.src=source.src;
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
    document.startViewTransition(()=>leave());
  }else leave();
}

qa('[data-wipe]').forEach(a=>{
  a.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank')return;
    e.preventDefault();
    goTo(a.href,{wipeNav:true});
  });
});

/* —— Project cinematic —— */
const project=q('[data-project]');
if(project&&window.gsap&&window.ScrollTrigger&&!reduce){
  gsap.registerPlugin(ScrollTrigger);

  const coverImg=q('.project-cover-img',project);
  const words=qa('.project-title .word>span',project);
  const cue=q('.project-scroll-cue',project);
  const info=q('.detail-info',project);
  const shots=qa('.gallery-button',project);

  gsap.set(info,{opacity:0,y:48});
  gsap.set(words,{y:'110%'});

  // Opening beat when landing on project
  gsap.fromTo(coverImg,
    {scale:1.28,filter:'brightness(0.35)'},
    {scale:1.16,filter:'brightness(0.55)',duration:1.45,ease:'power3.out'}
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
    .fromTo(coverImg,{scale:1.16,filter:'brightness(0.55)'},{scale:1,filter:'brightness(0.82)',ease:'none',duration:1},0)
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
