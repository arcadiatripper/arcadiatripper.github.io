// Both product pages have a zoomable preview. Decode a replacement off
// screen, then commit the visible image, its description and its link together.
function makeTripperPreview(link) {
 let request=0;
 return async (file,alt,shown)=>{
  const id=++request,src=new URL(file,document.baseURI).href;
  const current=link.querySelector('img');
  if(current.src!==src&&current.naturalWidth){
   link.setAttribute('aria-busy','true');
   const next=current.cloneNode(false);
   next.loading='eager';
   next.alt=alt;
   next.src=src;
   try{await next.decode()}catch{next.setAttribute('data-image-error','')}
   if(id!==request)return;
   current.replaceWith(next);
  }else{
   // Preserve lazy loading for offscreen previews on the first visit.
   current.alt=alt;
   if(current.src!==src||current.hasAttribute('data-image-error'))current.src=src;
  }
  link.href=src;
  link.removeAttribute('aria-busy');
  shown?.();
 };
}

(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement,ko=root.lang==='ko',body=document.body;
const pref=(key,fallback='')=>{try{return localStorage.getItem(key)||fallback}catch{return fallback}};
const save=(key,v)=>{try{localStorage.setItem(key,v)}catch{}};
const menu=$('.pluginMenu');
function dismiss(){menu.open=false}
all('[data-copy-link]').forEach(btn=>{
 const baseLabel=btn.textContent;
 let timer;
 btn.onclick=async()=>{
  const url=btn.dataset.copyLink||document.querySelector('link[rel="canonical"]')?.href||location.href;
  const title=document.title;
  if(navigator.share&&matchMedia('(pointer: coarse)').matches){
   try{await navigator.share({title,url});return}catch(e){if(e?.name==='AbortError')return}
  }
  let ok=false;
  try{await navigator.clipboard.writeText(url);ok=true}catch{}
  if(!ok){
   const ta=document.createElement('textarea');ta.value=url;ta.setAttribute('readonly','');
   ta.style.cssText='position:fixed;opacity:0';document.body.append(ta);ta.select();
   try{ok=document.execCommand('copy')}catch{}ta.remove();
  }
  clearTimeout(timer);
  btn.textContent=ok?(btn.dataset.copied||(ko?'주소 복사됨 ✓':'Link copied ✓')):(ko?'주소창에서 복사해 주세요':'Copy from address bar');
  timer=setTimeout(()=>{btn.textContent=baseLabel},2600);
 };
});
document.addEventListener('click',ev=>{if(!menu.contains(ev.target)||ev.target.closest('a'))dismiss()});
document.addEventListener('focusin',ev=>{if(!menu.contains(ev.target))dismiss()});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&menu.open){dismiss();menu.querySelector('summary').focus()}
});
addEventListener('pageshow',dismiss);
const pause=$('[data-pause]'),look=$('.utils [data-look]'),lang=$('[data-lang]');
save('lang',root.lang);
let stopped=root.classList.contains('still'),night=['night','dark'].includes(root.dataset.theme),skin=0;
const local=location.protocol==='file:';
const destinations=all('a[href]').filter(a=>/^(\.\.\/)+.*index\.html/.test(a.getAttribute('href')));
function syncLinks(){
 if(!local)return;
 for(const a of destinations){
  const url=new URL(a.href);
  url.searchParams.set('look',night?'night':'day');
  url.searchParams.set('motion',stopped?'off':'on');
  a.href=url.href;
 }
}
function motion(){
 root.classList.toggle('still',stopped);
 pause.setAttribute('aria-pressed',String(!stopped));
 pause.title=ko?(stopped?'화면 애니메이션 켜기':'화면 애니메이션 끄기'):(stopped?'Enable animation':'Disable animation');
 pause.textContent=(ko?'모션 ':'Motion ')+(stopped?'Off':'On');
 document.dispatchEvent(new Event('motionchange'));
 syncLinks();
}
motion();pause.onclick=()=>{stopped=!stopped;persist();motion()};
// Match the section being read, including a chapter reached by scrolling instead of a link.
function route(){
 const url=new URL(lang.href);
 url.hash='';url.searchParams.delete('scene');
 if(scrollY>120){
  const sections=all('main section[id],main .ch[id],main h3[id]:not([id^=entry-]),main p#lazy,main #manager,main #root-key,main .rFirst[id],main .rIndex[id]');
  const target=sections.filter(s=>s.offsetHeight&&s.getBoundingClientRect().top<innerHeight*.36).pop();
  const downloadPanel=body.matches('.product')&&['updater','direct','download'].find(id=>{
    const section=document.getElementById(id==='download'?'install':id);
    if(!section)return false;
    const r=section.getBoundingClientRect();
    if(id!=='download'&&innerWidth>820&&location.hash!=='#'+id)return false;
    return r.top<innerHeight*.43&&r.bottom>innerHeight*.30;
  });
  if(downloadPanel)url.hash=downloadPanel;
  else if(target)url.hash=target.querySelector('.slide[aria-current="true"]')?.id || target.id;
  else if(body.matches('.homeStage'))url.searchParams.set('scene',(scrollY/document.querySelector('.sticky').offsetHeight).toFixed(3));
 }
 lang.href=url.href;
}
lang.addEventListener('click',route);
const scene=performance.getEntriesByType('navigation')[0]?.type==='navigate'?Number(new URLSearchParams(location.search).get('scene')):0;
if(body.matches('.homeStage')&&scene>0&&!location.hash)window.addEventListener('load',()=>{
 const stage=$('#stage');
 if(!stage.classList.contains('static-stage'))scrollTo({top:Math.min(3,scene)*$('.sticky').offsetHeight,behavior:'instant'});
},{once:true});
const skinLink=$('.openShot'),showSkin=skinLink&&makeTripperPreview(skinLink);
function update(){
 const theme=night?(body.matches('.guide,.manual')?'dark':'night'):'light';
 if(root.dataset.theme!==theme)root.dataset.theme=theme;
 look.setAttribute('aria-pressed',String(night));
 const lookLabel=ko?(night?'밝은 화면으로 전환':'어두운 화면으로 전환'):(night?'Switch to light theme':'Switch to dark theme');
 look.title=lookLabel;
 look.setAttribute('aria-label',lookLabel);
 syncLinks();
 // The static homepage still has working controls if the 3D script failed to load.
 if(body.matches('.homeStage'))window.applyTheme?.(night);
 if(!skinLink)return;
 const path=new URL('skin'+skin+'-'+(night?'night':'day')+'_'+root.lang+'.webp',skinLink.href);
 all('[data-skin-id]').forEach(b=>{
  const selected=Number(b.dataset.skinId)===skin;
  b.setAttribute('aria-pressed',String(selected));
  if(selected)showSkin(path,'flipper · '+b.textContent.trim());
 });
}
function persist(){
 save('theme',night?'night':'day');save('tripper-look',night?'dark':'light');
 save('tripper-motion',stopped?'off':'on');
 if(local){
  const url=new URL(location.href);
  url.searchParams.set('look',night?'night':'day');
  url.searchParams.set('motion',stopped?'off':'on');
  if(url.href!==location.href)try{history.replaceState(history.state,'',url)}catch{}
 }
}
if(local&&location.search.includes('look='))persist();
function restore(){
 night=pref('theme',night?'night':'day')==='night';stopped=pref('tripper-motion',stopped?'off':'on')==='off';update();motion()
}
window.addEventListener('storage',e=>{if(e.key==='theme'||e.key==='tripper-motion')restore()});
window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
update();look.onclick=()=>{night=!night;persist();update()};
all('[data-skin-id]').forEach(b=>b.onclick=()=>{skin=Number(b.dataset.skinId);update()});
// Only prepare the two featured albums as the listener approaches Music.
// The archive and videos remain click-to-load.
function featuredPlayer(b){
 const player=document.getElementById(b.getAttribute('aria-controls'));
 const status=player.querySelector('.playerStatus'),label=b.textContent;
 let frame,delay;
 function bandcampThemed(url){
  if(!url||!url.includes('bandcamp.com/EmbeddedPlayer/'))return url;
  return night
   ? url.replace(/bgcol=[0-9a-fA-F]+/,'bgcol=111024').replace(/linkcol=[0-9a-fA-F]+/,'linkcol=a7b5ff')
   : url.replace(/bgcol=[0-9a-fA-F]+/,'bgcol=ffffff').replace(/linkcol=[0-9a-fA-F]+/,'linkcol=1f5fd6');
 }
 function prepare(){
  if(frame)return;
  const next=player.querySelector('template').content.firstElementChild.cloneNode();
  next.src=bandcampThemed(next.getAttribute('src'));
  frame=next;
  next.setAttribute('aria-busy','true');
  next.onload=()=>{
   if(frame!==next)return;
   clearTimeout(delay);
   status.textContent='';
   next.removeAttribute('aria-busy');
  };
  player.append(next);
 }
 function warm(){
  const connection=navigator.connection;
  if(!local&&!document.hidden&&navigator.onLine!==false&&!connection?.saveData&&
     !/2g/.test(connection?.effectiveType))prepare();
 }
 b.hidden=false;
 b.addEventListener('pointerenter',warm);
 b.addEventListener('focus',warm);
 b.onclick=()=>{
  const open=b.getAttribute('aria-expanded')!=='true';
  b.setAttribute('aria-expanded',String(open));
  b.textContent=open?(ko?'플레이어 닫기':'Close player'):label;
  player.toggleAttribute('inert',!open);
  player.setAttribute('aria-hidden',String(!open));
  clearTimeout(delay);
  if(!open){
   // Removing the frame also stops any audio, including on a rapid reopen.
   frame?.remove();frame=null;
   status.textContent='';
   return;
  }
  prepare();
  if(frame.hasAttribute('aria-busy')){
   status.textContent=ko?'Bandcamp에서 곡 목록을 불러오고 있어요.':'Loading tracks from Bandcamp…';
   delay=setTimeout(()=>{
    status.textContent=ko?'조금 늦어지고 있어요. 위의 Bandcamp 링크에서도 들을 수 있어요.':'Taking a while? Listen using the Bandcamp link above.';
   },8000);
  }
 };
 return warm;
}
const releases=$('.featured-release-list');
if(releases){
 const prepare=all('.releaseLinks .loadMusic').map(featuredPlayer);
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){
    observer.disconnect();
    prepare.forEach(warm=>warm());
   }
  },{rootMargin:'200px 0px'});
  // A slow embedded site must not hold up the artist page's own load event.
  const watch=()=>observer.observe(releases);
  if(document.readyState==='complete')watch();
  else window.addEventListener('load',watch,{once:true});
 }
}
all('.loadMusic:not([aria-controls])').forEach(b=>{
 const frame=b.nextElementSibling,label=b.textContent;
 function close(){
  frame.removeAttribute('src');frame.hidden=true;b.textContent=label;
  b.setAttribute('aria-expanded','false');
 }
 const group=b.closest('details');
 group?.addEventListener('toggle',()=>{if(!group.open&&!frame.hidden)close()});
 b.onclick=()=>{
  if(frame.hidden){
   const src=frame.dataset.external;
   frame.hidden=false;
   frame.src=(src&&src.includes('bandcamp.com/EmbeddedPlayer/')&&night)
    ? src.replace(/bgcol=[0-9a-fA-F]+/,'bgcol=111024').replace(/linkcol=[0-9a-fA-F]+/,'linkcol=a7b5ff')
    : src;
   b.textContent=ko?'■　닫기':'■　Close';
   b.setAttribute('aria-expanded','true');
  }else close();
 };
});
// Preserve word boundaries in the widest reference tables and make panning discoverable.
if(body.matches('.guide,.manual')&&window.ResizeObserver){
 const measure=entries=>entries.forEach(({target})=>{
  const wrap=target.closest('.tbl');
  if(!wrap)return;
  const wide=wrap.scrollWidth>wrap.clientWidth+1;
  if(wide===wrap.hasAttribute('data-pan'))return;
  if(wide){
   wrap.setAttribute('data-pan','');
   wrap.setAttribute('role','region');
   wrap.setAttribute('aria-label',ko?'표를 좌우로 스크롤하세요 ↔':'Scroll sideways to see the full table ↔');
   wrap.tabIndex=0;
  }else for(const key of ['data-pan','role','aria-label','tabindex'])wrap.removeAttribute(key);
 });
 const bounds=new ResizeObserver(measure);
 all('.reader .tbl,.reader .tbl table').forEach(el=>bounds.observe(el));
}
if(window.HTMLDialogElement)all('.manual .rPhoto img,.manual .fig.shot img').forEach(photo=>{
 if(photo.closest('a,button'))return;
 photo.tabIndex=0;
 photo.setAttribute('role','button');
 photo.setAttribute('aria-label',photo.alt+(ko?' 크게 보기':' · Enlarge image'));
 photo.setAttribute('aria-haspopup','dialog');
 photo.addEventListener('keydown',event=>{
  if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)photo.click()}
 });
});
document.addEventListener('click',ev=>{
 const a=ev.target.closest('.heroShot,.openShot,.manual .fig.shot img,.manual .rPhoto img');
 if(!a||!window.HTMLDialogElement||ev.metaKey||ev.ctrlKey)return;
 ev.preventDefault();const d=document.createElement('dialog');d.className='zoomer';d.innerHTML='<button>×</button><img>';
 const img=d.lastElementChild;img.src=a.href||a.src;img.alt=a.alt||a.firstElementChild?.alt||'';
 d.setAttribute('aria-label',img.alt||(ko?'확대 이미지':'Enlarged image'));
 d.firstElementChild.setAttribute('aria-label',ko?'닫기':'Close');
 d.onclick=()=>d.close();d.onclose=()=>d.remove();body.append(d);d.showModal();});
})();
