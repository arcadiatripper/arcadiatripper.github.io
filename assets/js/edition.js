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

// Images and teaching diagrams share a keyboard-accessible, pannable detail view.
function openTripperDetail(trigger, content, host = document.body, restore, focus = [0,0]) {
 const ko=document.documentElement.lang==='ko',picture=content instanceof HTMLImageElement;
 const modal=document.createElement('dialog'),area=document.createElement('div');
 const tools=document.createElement('div'),hint=document.createElement('span');
 modal.className=picture?'diagramView zoomer':'diagramView';
 const name=content.alt||content.getAttribute('aria-label')||(ko?'그림 크게 보기':'Enlarged diagram');
 modal.setAttribute('aria-label',name);
 tools.className='diagramTools';
 hint.textContent=ko?'밀어서 이동':'Scroll to pan';
 tools.append(hint);
 area.className='diagramPane';
 area.tabIndex=0;
 area.setAttribute('role','region');
 area.setAttribute('aria-label',ko?'확대한 그림':'Image detail');
 const control=(text,label,fn)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=text;
  button.setAttribute('aria-label',label);
  button.onclick=fn;
  tools.append(button);
  return button;
 };
 const less=control('−',ko?'축소':'Zoom out',()=>scale(-1));
 const more=control('+',ko?'확대':'Zoom in',()=>scale(1));
 const close=control(ko?'닫기':'Close',ko?'닫기':'Close',()=>modal.close());
 close.autofocus=true;
 modal.append(tools,area);
 host.append(modal);
 // Bounds in the 1440 × 958 start and chop screenshots are identical in both languages.
 const spot={chop:[250,354,455,291],auto:[39,146,393,57],pads:[23,778,345,140]}[trigger.dataset.spot];
 if(spot){
  const frame=document.createElement('div'),mark=document.createElement('i'),note=document.createElement('p');
  frame.className='controlPhoto';
  mark.setAttribute('aria-hidden','true');
  mark.style.left=100*spot[0]/1440+'%';
  mark.style.top=100*spot[1]/958+'%';
  mark.style.width=100*spot[2]/1440+'%';
  mark.style.height=100*spot[3]/958+'%';
  frame.append(content,mark);
  area.append(frame);
  note.className='controlHint';
  note.textContent=trigger.dataset.hint;
  modal.append(note);
 }else area.append(content);
 let step=picture&&innerWidth>=1100?0:1;
 function scale(delta=0,initial=false){
  const cx=(area.scrollLeft+area.clientWidth/2)/Math.max(area.scrollWidth,1);
  const cy=(area.scrollTop+area.clientHeight/2)/Math.max(area.scrollHeight,1);
  step=Math.max(0,Math.min(3,step+delta));
  const base=spot?Math.min(960,area.clientWidth*2.6):picture?Math.min(content.naturalWidth||1100,Math.max(960,area.clientWidth*1.2)):760;
  let min=Math.max(base,area.clientWidth*1.18);
  if(spot){
   const height=innerHeight*.94-tools.offsetHeight-modal.lastElementChild.offsetHeight-20;
   min=Math.max(area.clientWidth,Math.min(min,height*1440/spot[3]));
  }
  area.style.setProperty('--diagram-width',step===0?'100%':Math.round(min*1.35**(step-1))+'px');
  area.classList.toggle('fit',step===0);
  more.disabled=step===3;
  less.disabled=step===0;
  area.scrollLeft=initial?(area.scrollWidth-area.clientWidth)*focus[0]:area.scrollWidth*cx-area.clientWidth/2;
  area.scrollTop=initial?(area.scrollHeight-area.clientHeight)*focus[1]:area.scrollHeight*cy-area.clientHeight/2;
  if(spot&&initial){
   area.scrollLeft=area.scrollWidth*(spot[0]+spot[2]/2)/1440-area.clientWidth/2;
   area.scrollTop=area.scrollHeight*(spot[1]+spot[3]/2)/958-area.clientHeight/2;
  }
  hint.hidden=area.scrollWidth<=area.clientWidth&&area.scrollHeight<=area.clientHeight;
  content.dispatchEvent(new Event('detailresize'));
 }
 const resize=()=>scale();
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
 modal.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||!['-','+','='].includes(e.key))return;
  e.preventDefault();scale(e.key==='-'?-1:1);
 });
 modal.addEventListener('close',()=>{
  window.removeEventListener('resize',resize);
  restore?.();
  modal.remove();
  trigger.focus({preventScroll:true});
 });
 window.addEventListener('resize',resize);
 modal.showModal();
 scale(0,true);
 if(picture&&!content.complete)content.onload=()=>{if(modal.open)scale(0,true)};
 return modal;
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
 btn.setAttribute('aria-live','polite');
 let timer;
 btn.onclick=async()=>{
  const url=btn.dataset.copyLink||document.querySelector('link[rel="canonical"]')?.href||location.href;
  let ok=false;
  try{await navigator.clipboard.writeText(url);ok=true}catch{}
  if(!ok){
   const ta=document.createElement('textarea');ta.value=url;ta.setAttribute('readonly','');
   ta.style.cssText='position:fixed;opacity:0';document.body.append(ta);ta.select();
   try{ok=document.execCommand('copy')}catch{}ta.remove();
  }
  clearTimeout(timer);
  btn.textContent=ok?(btn.dataset.copied||(ko?'주소 복사됨 ✓':'Link copied ✓')):baseLabel;
  if(!ok)window.prompt(ko?'아래 주소를 복사해 주세요.':'Copy this address.',url);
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
// file: has no directory index. Only expand local translated page links.
const siteRoot=local?new URL('../../',document.currentScript.src).href:'';
const destinations=local?all('a[href]').filter(a=>{
 const path=a.getAttribute('href').split(/[?#]/,1)[0];
 if(!path||a.hasAttribute('download')||!a.href.startsWith(siteRoot))return false;
 const relative=a.href.slice(siteRoot.length).split(/[?#]/,1)[0];
 return /^(ko|en)\/(?:[\w-]+\/)*(?:index\.html)?$/.test(relative);
}):[];
function syncLinks(){
 if(!local)return;
 for(const a of destinations){
  const url=new URL(a.href);
  if(url.pathname.endsWith('/'))url.pathname+='index.html';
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
 if(root.dataset.downloadPlatform&&new URLSearchParams(location.search).has('os')){
  url.searchParams.set('os',root.dataset.downloadPlatform);
 }
 if(scrollY>120){
  // Generated entry numbers belong to one translation. Only carry shared, named destinations.
  const sections=all('main section[id],main h3[id]:not([id^=entry-]),.ch p[id]:not([id^=entry-]),.ch figure[id],main #pgrid,main details[id][open]');
  const anchor=document.getElementById(location.hash.slice(1));
  const current=anchor?.matches('main article[id],main details[id][open],.ch p[id]:not([id^=entry-]),.ch figure[id],main #pgrid')&&anchor.getBoundingClientRect();
  const onTopic=current&&current.top<innerHeight*.4&&current.bottom>$('.rail').getBoundingClientRect().bottom;

  const target=sections.filter(s=>{
    const r=s.getBoundingClientRect();
    return s.offsetHeight&&r.top<innerHeight*.36&&(!s.matches('details,p,figure,#pgrid')||r.bottom>innerHeight*.24);
  }).pop();
  const downloadPanel=body.matches('.product')&&['updater','direct','download'].find(id=>{
    const section=document.getElementById(id==='download'?'install':id);
    if(!section)return false;
    const r=section.getBoundingClientRect();
    if(id!=='download'&&innerWidth>820&&location.hash!=='#'+id)return false;
    return r.top<innerHeight*.43&&r.bottom>innerHeight*.30;
  });
  if(onTopic)url.hash=anchor.id;
  else if(downloadPanel)url.hash=downloadPanel;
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
// Deep links to help topics open the answer as well as scrolling to it.
function revealTopic(){
 const target=document.getElementById(location.hash.slice(1));
 if(!target?.matches('details')||target.open)return;
 target.open=true;
 target.scrollIntoView({block:'start',behavior:'instant'});
}
addEventListener('hashchange',revealTopic);
revealTopic();
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href^="#"]');
 if(link?.hash&&link.hash===location.hash)revealTopic();
});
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
  if(frame&&frame.src===bandcampThemed(frame.src))return;
  if(frame){frame.remove();frame=null}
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
  if(b.getAttribute('aria-expanded')==='true')return;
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
 const pending=new Set();
 let measurementFrame=0;
 const measure=wrap=>{
  const wide=wrap.clientWidth>0&&wrap.scrollWidth>wrap.clientWidth;
  if(wide===wrap.hasAttribute('data-pan'))return;
  if(wide){
   wrap.setAttribute('data-pan','');
   wrap.setAttribute('role','region');
   wrap.setAttribute('aria-label',ko?'표를 좌우로 스크롤하세요 ↔':'Scroll sideways to see the full table ↔');
   wrap.tabIndex=0;
  }else for(const key of ['data-pan','role','aria-label','tabindex'])wrap.removeAttribute(key);
 };
 // Adding the pan hint changes the observed height. Batch writes after delivery.
 const bounds=new ResizeObserver(entries=>{
  for(const {target} of entries)pending.add(target.closest('.tbl'));
  if(measurementFrame)return;
  measurementFrame=requestAnimationFrame(()=>{
   measurementFrame=0;
   pending.forEach(measure);
   pending.clear();
  });
 });
 const tables=all('.reader .tbl');
 for(const wrap of tables){
  measure(wrap);
  bounds.observe(wrap);
  const table=wrap.querySelector('table');
  if(table)bounds.observe(table);
 }
 document.fonts?.ready.then(()=>tables.forEach(measure));
 document.addEventListener('toggle',e=>{
  if(e.target.matches('details[open]'))e.target.querySelectorAll('.reader .tbl').forEach(measure);
 },true);
}
if(window.HTMLDialogElement?.prototype.showModal){
 const photos='.manual .rPhoto img,.manual .fig.shot img,.product .screen__shot,.product .slide__shot,.product .slide__panels img';
 const frameImage=trigger=>{
  if(trigger.tagName==='IMG')return trigger;
  return trigger.querySelector('.shot--'+trigger.dataset.shown)||trigger.querySelector('img');
 };
 for(const trigger of all(photos)){
  if(trigger.closest('a,button'))continue;
  const img=frameImage(trigger);
  if(!img)continue;
  trigger.tabIndex=0;
  trigger.setAttribute('role','button');
  trigger.setAttribute('aria-label',img.alt+(ko?' 크게 보기':' · Enlarge image'));
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.classList.add('canInspect');
  trigger.addEventListener('keydown',event=>{
   if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)trigger.click()}
  });
 }
 // The carousel is horizontally scrollable. Keep off-screen pictures out of tab order.
 const track=$('.slides__track');
 if(track){
  const sync=()=>{
   for(const slide of track.querySelectorAll('.slide')){
    const active=slide.getAttribute('aria-current')==='true';
    for(const el of slide.querySelectorAll('.canInspect,a'))el.tabIndex=active?0:-1;
   }
  };
  new MutationObserver(sync).observe(track,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  sync();
 }
 document.addEventListener('click',ev=>{
  const trigger=ev.target.closest('.heroShot,.openShot,.canInspect,.locate[data-spot]');
  if(!trigger||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
  const source=frameImage(trigger);
  if(!source&&!trigger.dataset.spot)return;
  ev.preventDefault();
  const img=new Image();
  img.alt=source?.alt||trigger.getAttribute('aria-label');
  img.src=trigger.href||source.currentSrc||source.src;
  if(trigger.dataset.spot){
   img.width=1440;
   img.height=958;
  }
  const origin=getComputedStyle(trigger).getPropertyValue('--focus').trim().split(/\s+/);
  const focus=[0,1].map(i=>Math.max(0,Math.min(1,(parseFloat(origin[i])||0)/100)));
  openTripperDetail(trigger,img,document.body,null,focus);
 });
}
})();
