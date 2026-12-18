(()=>{
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],ko=document.documentElement.lang==='ko',stopped=()=>document.documentElement.classList.contains('still');
 const chapters=all('.chapters>.ch'),links=all('.toc a'),read=$('#readline');
 let waiting=false;
 function progress(){
  waiting=false;const total=document.documentElement.scrollHeight-innerHeight;
  read.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,total))+')';
  const here=chapters.filter(c=>c.getBoundingClientRect().top<innerHeight*.37).pop();
  links.forEach(a=>{if(here&&a.hash==='#'+here.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
 }
 function schedule(){if(!waiting){waiting=true;requestAnimationFrame(progress)}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);progress();
 const q=$('#find');
 if(q){
  const list=$('.rSearch ol'),count=$('.rSearch [role=status]');
  const normal=s=>s.normalize('NFC').toLowerCase().replaceAll('♯','#').replace(/[\s·‐‑–—-]+/g,'')
   .replaceAll('레이지','lazy').replaceAll('클래식','classic').replaceAll('원버튼','onekey').replaceAll('onebutton','onekey').replaceAll('미디','midi');
  const index=all('.ch h2,.ch h3,.ch h4,.ch p,.ch li,.ch tr,.ch .rNote:not(:has(p)),.ch summary,.ch dd,.ch dt').map((e,i)=>{
   if(!e.id)e.id='entry-'+i;
   const heading=e.matches('.rNote > p')&&e.previousElementSibling?.matches('b')?e.previousElementSibling.textContent:'';
   const text=((heading?heading+' · ':'')+e.textContent).trim().replace(/\s+/g,' ');
   const group=e.closest('.rNote')?.previousElementSibling?.id==='lazy'?'lazy':'';
   return{e,text,key:normal(text),group,label:e.closest('.ch').querySelector('h2').textContent}
  });
  q.oninput=()=>{
   const key=normal(q.value);list.replaceChildren();count.textContent='';if(!key)return;
   const results=index.filter(x=>x.key.includes(key)||(x.group&&key.length>4&&(x.group+x.key).includes(key))).sort((a,b)=>Number(b.key===key)-Number(a.key===key));count.textContent=ko?'검색 결과 '+results.length+'건':results.length+' matches';
   results.forEach(x=>{
    const a=document.createElement('a'),li=document.createElement('li');a.href='#'+x.e.id;
    const at=Math.max(0,x.key.indexOf(key)-25);a.textContent=x.label+'　·　'+(at?'…':'')+x.text.slice(at,at+116);
    a.onclick=()=>{let p=x.e;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}q.value='';q.oninput();x.e.tabIndex=-1;x.e.focus({preventScroll:true});setTimeout(()=>x.e.scrollIntoView({block:'center'}),10)};
    li.append(a);list.append(li);
   });
  };
  q.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Enter')list.querySelector('a')?.click();if(e.key==='Escape'){q.value='';q.oninput()}};
  const openHash=()=>{let t=document.getElementById(location.hash.slice(1));if(t?.closest('details')){t.closest('details').open=true;t.scrollIntoView()}};
  addEventListener('hashchange',openHash);openHash();
 }
 const c=$('.waveArt canvas');
 if(!c)return;
 const g=c.getContext('2d');let inView=false,af=0;
 function draw(t=0){
  af=0;const phi=stopped()?0:t*.0006;
  g.clearRect(0,0,960,840);
  for(let j=0;j<38;j++){
   g.beginPath();g.strokeStyle=j%8===0?'#fc533b':(document.documentElement.dataset.theme==='dark'?'#aab9ff':'#23158a');
   g.lineWidth=j%8===0?4:2;
   for(let i=0;i<=230;i++){
    const u=i/230,k=j/37,x=14+930*u,amp=Math.pow(Math.sin(u*Math.PI),2)*166;
    const y=214+k*412+Math.cos(phi+u*9+k*4)*amp+Math.sin(u*23+k*2-phi)*amp*.49;
    if(i)g.lineTo(x,y);else g.moveTo(x,y)
   }
   g.stroke()
  }
  if(inView&&!document.hidden&&!stopped())af=requestAnimationFrame(draw)
 }
 function kick(){cancelAnimationFrame(af);draw(performance.now())}
 new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;kick()}).observe(c);
 document.addEventListener('motionchange',kick);document.addEventListener('visibilitychange',()=>{kick();if(document.hidden)window.stopEssayAudio()});
 new MutationObserver(kick).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 window.stopEssayAudio=()=>window.TUT_LISTEN?.stopOthers();
 const pending=new Map();
 window.readClip=async url=>{
  if(location.protocol!=='file:'){const r=await fetch(url);if(r.ok&&!(r.headers.get("content-type")||"").includes("text/html"))return r.arrayBuffer()}
  if(!pending.has(url))pending.set(url,new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src=url+'.js';script.onload=()=>{const data=atob(window.clips[url.split('/').pop()]);resolve(Uint8Array.from(data,x=>x.charCodeAt(0)).buffer);script.remove()};script.onerror=reject;document.head.append(script)
  }));
  return (await pending.get(url)).slice(0)
 };
})();
(()=>{
 const paused=new Set();
 window.studyFrame=fn=>{if(document.documentElement.classList.contains('still')){paused.add(fn);return 0}return requestAnimationFrame(fn)};
 document.addEventListener('motionchange',()=>{if(!document.documentElement.classList.contains('still')){paused.forEach(fn=>requestAnimationFrame(fn));paused.clear()}});
})();

// Chapter 9. Normalised stereo peaks in 300 equal bins per recording.
// n0 is the source. n5, n8 and n9 are four-second renders, including release.
(()=>{
 const box=document.querySelector('[data-listen="grains"]');
 if(!box)return;
 const peaks=['15 32 51 63 78 68 82 70 96 75 92 74 96 76 88 95 91 76 82 94 85 77 64 91 78 77 63 87 73 66 76 82 68 63 74 76 64 57 72 70 61 56 69 64 60 58 65 61 61 56 61 63 60 57 60 64 58 59 59 63 56 58 60 62 54 58 60 61 56 57 60 56 59 56 59 54 57 55 57 52 55 54 55 51 53 54 52 54 52 54 51 53 52 54 49 52 52 53 48 51 52 52 52 51 52 48 51 50 51 47 50 49 50 46 49 49 49 48 48 48 45 48 47 47 44 46 45 46 43 45 44 45 43 44 43 41 43 42 42 39 42 41 41 38 41 40 40 37 40 39 37 39 38 38 34 38 37 37 33 37 37 36 32 36 36 34 36 35 35 30 35 35 34 29 34 34 34 29 34 34 32 33 33 33 28 33 33 33 27 33 33 32 27 32 32 32 32 32 32 26 32 32 31 26 31 31 31 25 31 31 31 31 31 30 24 30 30 30 24 30 30 30 23 29 29 29 28 29 29 21 28 28 27 19 26 26 25 18 24 23 23 21 22 21 16 20 20 19 15 18 18 17 14 16 16 15 13 14 14 12 13 12 12 10 11 11 10 9 9 9 8 8 8 7 7 7 6 6 6 5 5 5 4 4 4 4 3 3 3 2 2 1 1 1 1 0 0 0 0 0',
 '36 49 54 66 67 62 52 37 65 85 88 82 68 58 68 66 63 46 27 35 49 50 45 38 43 58 60 54 41 49 68 84 85 86 82 66 42 20 35 44 43 33 31 49 54 54 60 67 75 76 72 65 65 61 60 56 60 59 54 50 46 45 48 49 46 42 46 47 47 45 49 70 86 90 89 87 80 64 60 74 78 84 89 93 96 94 83 63 72 80 78 66 41 17 35 38 44 45 42 39 41 48 59 67 75 75 70 52 40 37 48 61 67 68 61 47 35 28 42 64 76 73 65 55 45 45 52 54 54 45 38 44 56 58 58 44 21 49 74 83 81 68 34 19 27 38 40 35 34 43 49 55 52 37 25 33 45 56 65 67 65 67 59 54 69 70 60 58 66 68 64 68 68 64 55 41 25 18 37 50 57 56 50 38 49 50 45 34 52 59 56 53 52 50 43 38 42 56 61 66 76 77 66 49 34 61 78 80 74 58 43 42 65 83 90 91 81 68 58 49 54 55 51 36 19 25 45 68 73 70 61 51 44 58 60 55 45 53 58 59 57 50 40 50 79 91 90 83 54 24 31 40 44 42 35 31 31 29 26 24 21 18 13 6 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
 '12 16 12 15 19 21 24 23 18 12 7 9 13 13 13 18 24 30 34 44 50 39 34 37 41 42 41 32 29 26 24 26 26 22 33 36 37 34 44 43 35 35 24 33 35 31 33 31 30 29 33 35 38 34 34 35 41 39 44 41 56 48 47 34 36 55 74 74 52 60 56 56 38 42 38 29 30 35 29 36 38 37 38 33 22 24 33 44 33 35 30 28 29 33 27 39 45 41 47 38 36 39 39 38 52 43 39 46 38 33 30 28 44 43 40 50 37 38 30 31 31 39 50 38 31 36 34 25 34 30 40 49 46 45 45 37 26 24 33 37 34 36 36 34 47 57 60 50 49 44 45 47 57 56 48 57 55 49 43 39 32 46 64 58 47 47 45 31 40 56 56 53 51 50 53 56 59 53 41 39 43 57 56 51 48 64 58 40 50 63 58 66 66 67 60 55 39 38 50 66 44 53 62 51 48 42 50 50 58 68 75 74 68 77 62 71 63 79 84 91 68 68 78 66 57 65 80 67 61 63 56 96 61 61 73 81 70 61 69 71 77 68 65 72 78 79 75 73 67 55 44 50 38 40 37 39 41 26 21 18 17 11 7 6 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
 '12 21 21 23 25 25 23 18 17 19 18 13 16 18 19 16 12 14 15 26 24 23 26 25 24 26 26 24 23 29 33 34 35 36 36 28 30 29 28 27 30 35 38 31 27 35 35 37 26 32 46 42 41 43 39 34 24 45 47 50 37 41 46 44 48 43 36 37 27 36 38 57 42 48 32 44 35 46 36 43 32 29 28 46 49 42 55 40 33 36 30 23 27 33 54 42 48 40 52 45 43 54 53 44 51 49 42 42 47 42 42 37 36 30 35 34 34 38 42 37 42 41 42 36 46 38 36 34 28 31 32 35 28 41 47 43 43 43 45 40 50 53 52 53 41 50 44 36 45 41 37 33 42 62 58 54 43 44 46 42 49 38 55 49 69 64 56 61 64 55 65 51 61 52 76 68 64 61 60 78 63 56 50 50 48 68 39 50 55 60 63 54 76 56 61 53 53 69 51 68 82 67 89 67 58 67 56 57 46 56 48 82 76 64 69 62 54 63 61 59 89 86 80 59 55 54 76 69 75 66 92 67 80 64 62 63 85 82 66 67 59 69 74 81 96 79 95 73 70 55 56 49 53 50 51 48 31 41 38 34 36 36 25 23 26 39 36 34 27 26 29 27 28 26 24 24 25 26 36 25 27 21 21 21 17 20 22 19 21 17 20 11 11 10 9 7 8 7 3 2'];
 const tracks=box.querySelectorAll('[data-wave]'),heads=box.querySelectorAll('.grainHead');
 const area=box.querySelector('.grainWindow'),result=box.querySelector('[data-result]');
 function draw(row,id){
  const bars=peaks[id].split(' ').map((v,i)=>`M${i*2+1} ${50-v/2}v${Math.max(1,+v)}`);
  tracks[row].setAttribute('d',bars.join(''));
 }
 draw(0,0); draw(1,1);
 let frame;
 box.stopGrain=()=>{
  cancelAnimationFrame(frame);
  heads.forEach(el=>el.hidden=true);
  area.style.left='26%';
 };
 box.stopGrain();
 box.showGrain=(id,context,start,duration)=>{
  box.stopGrain();
  const take=id||1;
  draw(1,take);
  result.textContent=box.querySelector('[data-i="'+take+'"]').textContent;
  const head=heads[Number(id!==0)];
  // Only the lowest voice is shown. The two chord takes scan at 0.25 Hz.
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function tick(){
   if(document.documentElement.classList.contains('still') || motion.matches || document.hidden)return box.stopGrain();
   const t=Math.max(0,context.currentTime-start-(context.outputLatency||0));
   if(t>=duration)return box.stopGrain();
   head.hidden=false;head.style.left=(100*t/duration)+'%';
   if(id>=2)area.style.left=(26+23*Math.sin(Math.PI*.5*Math.min(t,158000/48000)))+'%';
   frame=requestAnimationFrame(tick);
  }
  tick();
 };
})();

// Shared glossary terms in both the guide and the manual.
(() => {
  const pop = document.getElementById('kwpop');
  if (!pop) return;
  const rail = document.querySelector('.rail');
  let cur = null, openedAt = 0;
  const place = (el) => {
    const t = pop.querySelector('b');
    t.textContent = el.textContent;
    if (el.dataset.en && el.dataset.en.toLowerCase() !== el.textContent.toLowerCase()) {
      const english = document.createElement('small');
      english.lang = 'en';
      english.textContent = el.dataset.en;
      t.append(' ', english);
    }
    pop.querySelector('span').textContent = el.dataset.def;
    pop.hidden = false;
    const r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const x = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 12));
    // Allow space for the raised term label and for either height of the sticky header.
    const top = (rail?.getBoundingClientRect().bottom || 0) + 20;
    const above = r.top - h - 12, below = r.bottom + 22;
    const useBelow = above < top && (below + h + 8 <= innerHeight || innerHeight - below > r.top - top);
    const y = Math.max(top, Math.min(useBelow ? below : above, innerHeight - h - 8));
    pop.classList.toggle('is-below', useBelow);
    pop.style.left = x + scrollX + 'px';
    pop.style.top = y + scrollY + 'px';
    pop.style.setProperty('--tip', Math.max(14, Math.min(w - 14, r.left + r.width / 2 - x)) + 'px');
    openedAt = scrollY;
    if (cur && cur !== el) cur.setAttribute('aria-expanded', 'false');
    cur = el; el.setAttribute('aria-expanded', 'true');
    pop.classList.remove('is-in'); void pop.offsetWidth; pop.classList.add('is-in');
  };
  const hide = () => { pop.hidden = true; if (cur) cur.setAttribute('aria-expanded', 'false'); cur = null; };
  const hover = matchMedia('(hover: hover)').matches;
  document.querySelectorAll('.kw').forEach((el) => {
    el.setAttribute('aria-describedby', 'kwpop');
    el.setAttribute('aria-expanded', 'false');
    if (hover) {
      el.addEventListener('mouseenter', () => place(el));
      el.addEventListener('mouseleave', hide);
    }
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) place(el); });
    el.addEventListener('blur', () => { if (cur === el) hide(); });
    el.addEventListener('click', (e) => { e.stopPropagation(); cur === el && !hover ? hide() : place(el); });
  });
  document.addEventListener('click', hide);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  // Focusing a term can queue a scroll event that arrives after the popup opens.
  addEventListener('scroll', () => {
    if (cur && !hover && Math.abs(scrollY - openedAt) > 2) hide();
  }, { passive: true });
  addEventListener('resize', () => { if (cur) place(cur); });
})();
