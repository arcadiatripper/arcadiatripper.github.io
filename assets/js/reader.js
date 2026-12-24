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
 // A small-screen disclosure keeps the complete outline available without JS.
 const toc=$('.reader .toc'),outline=toc?.querySelector('ol');
 if(outline){
  const compact=matchMedia('(max-width:940px)');
  const heading=toc.querySelector('h2'),toggle=document.createElement('button');
  toggle.type='button';
  toggle.textContent=heading.textContent;
  outline.id='chapter-list';
  toggle.setAttribute('aria-controls',outline.id);
  const open=value=>toggle.setAttribute('aria-expanded',String(value));
  open(location.hash==='#contents');
  toggle.addEventListener('click',()=>open(toggle.getAttribute('aria-expanded')!=='true'));
  heading.after(toggle);
  toc.classList.add('collapsible');
  outline.addEventListener('click',e=>{
   const link=e.target.closest('a');
   if(!compact.matches||!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   open(false);
   const chapter=document.getElementById(link.hash.slice(1));
   if(chapter){chapter.tabIndex=-1;chapter.focus({preventScroll:true})}
  });
  addEventListener('hashchange',()=>{if(location.hash==='#contents')open(true)});
  // The desktop outline stays beside the article. On a phone, give each chapter
  // a way back to the full list or the manual's search without a floating bar.
  const search=$('#find');
  chapters.forEach((chapter,i)=>{
   const bar=document.createElement('div');
   bar.className='chapterLinks';
   const makeLink=(href,label)=>{
    const a=document.createElement('a');
    a.href=href;
    a.textContent=label;
    bar.append(a);
    return a;
   };
   const back=makeLink('#contents',ko?'차례 ↑':'Contents ↑');
   back.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    open(true);
    toggle.focus({preventScroll:true});
   };
   if(search){
    const find=makeLink('#find',ko?'설명서 검색 ↑':'Search the manual ↑');
    find.onclick=e=>{
     if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
     search.focus({preventScroll:true});
    };
   }else if(chapters[i+1]){
    const next=links.find(a=>a.hash==='#'+chapters[i+1].id);
    if(next)makeLink(next.hash,next.querySelector('b').textContent+' ↓');
   }
   chapter.append(bar);
  });

  toc.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&compact.matches){open(false);toggle.focus()}
  });
 }
 const q=$('#find');
 if(q){
  const box=$('.rSearch'),list=$('#matches'),count=box.querySelector('[role=status]');
  const normal=s=>s.normalize('NFC').toLowerCase().replaceAll('♯','#').replace(/[\s·‐‑–—/.,!?~’'()-]+/g,'')
   .replaceAll('레이지','lazy').replaceAll('클래식','classic').replaceAll('원버튼','onekey').replaceAll('onebutton','onekey')
   .replaceAll('미디','midi').replaceAll('윈도우','windows').replaceAll('맥','mac').replaceAll('플리퍼','flipper');
  // Keep the link labels in the article. These shortcuts only describe likely questions.
  const topics=[
   ['report-bug',/버그|제보|문의|bug|report|contact|feedback|crash|튕겨|튕김|강제종료/],
   ['restore-mac',/(mac|애플).*(복원|이전버전|restore|rollback)|restore.*(mac|backup)/],
   ['sidechain',/사이드체인|사이드체|sidechain/],
   ['record-help',/(녹음|입력).*(안|없|않|실패)|noinput|cantrecord|recording.*(no|wont|silent)/],
   ['grain-help',/(grain|그레인).*(안|멈|끊|silent|cut|stop)/],
   ['performance',/cpu|지연|레이턴시|버퍼|끊겨|끊김|latency|buffer|audiocutsout|dropouts/],
   ['ch7',/화면크기|창크기|배율|언어|resize|windowsize|scaleui|language/],
   ['logic-outputs',/(logic|로직).*(출력|아웃|output)|(출력|아웃|output).*(logic|로직)/],
   ['launch',/^(logic(pro)?|로직(프로)?|cubase|ableton(live)?|reaper|flstudio)(실행|열기)?$/],
   ['drum-output',/드럼출력|드럼.*아웃|멀티출력|drumoutputs?|multioutput|out3|별도출력|^출력(16개)?$|^outputs?$/],
   ['import-kits',/킷가져|킷불러|키트가져|import(ing)?(other)?kits?|loadkit/],
   ['save-kit',/킷저장|키트저장|savekit|flipkit/],
   ['scratch-play',/스크래치|scratch/],
   ['automation',/keysslice|자동화|automation/],
   ['launch',/실행방법|^daw$|악기트랙|instrumenttrack/],
   ['zero-crossing',/제로크로싱|제로크로씽|zerocross/],
   ['install-info',/업데이트|updates?|reinstall|다시설치/],
   ['midi-help',/(nosound|noaudio|silent).*(midi|keyboard)/],
   ['midi-help',/(건반|midi|keyboard).*(소리|안|무음|silent|nosound|notworking)/],
   ['silent',/소리(가|는)?(안|나지|없|안들|작|왜)|안들[리려림]|무음|^소리$|소리가?들리지|nosound|noaudio|silent|canthear|cannothear|notmakingsound|sounddoesnt|audionotworking|soundnotworking|doesntmakeasound|notsounding/],
   ['not-showing',/안(보|떠|뜨|나타|잡)|보이지|목록에없|없어졌|못찾|인식|악기가?없어요|스캔|notshow|notfound|notappearing|cannotfind|doesnt(appear|show)|cant(find|see)|missing|rescan/],
   ['cant-load',/(wav|mp3|m4a|flac|aiff|오디오|샘플).*(열|안|없|불러|못|wont|cant|cannot|fail)|불러(오|와|지).*안|파일형식|지원포맷|m4a|cantload|fileformat|wontload|cantimport|cannotimport|wontimport/],
   ['cant-install',/차단|경고|보안|실행(이)?안|설치(가)?안|열리지|안열|오류|block|warning|cantopen|wontopen|cantinstall|security/],
   ['uninstall',/삭제|제거|지우|uninstall|removeflipper/],
   ['install-win',/(windows|윈도|win64).*(zip|직접|수동|manual|폴더|경로|path)|(zip|수동|manual).*windows|^vst3$/],
   ['install-mac',/(mac|애플).*(zip|직접|수동|manual|폴더|경로|path)|(zip|수동|manual).*mac|installcommand/],
   ['launch',/^(au|logic|로직|vst3)$|(mac|windows|윈도|logic|로직).*(실행|여는법|열기|열어|쓰는법|open|launch)/],
   ['launch',/실행|어디서열|열기방법|^daw$|openflipper|launch/],
   ['manual-install',/수동설치|직접설치|installfromzip|installmanually/],
   ['manager',/매니저|설치|install|manager|windows|윈도|^win(64|10|11)?$|mac(os)?|애플|applesilicon/],
   ['first',/처음|연습|루프자르|시작하|사용법|firstloop|getstarted|quickstart|tutorial/],
   ['folders',/폴더변경|위치변경|changefolder/],
   ['save-folder',/저장|폴더|파일위치|파일경로|save|folder|filelocation/],
   ['lazy-help',/^c#3$|c#3.*(안|않|cut)/],
   ['xypad',/xy패드|xypad/],
   ['root-key',/원키|루트키|rootkey|rootnote/],
   ['ch6-s2',/midi지정|midilearn|midimap/],
   ['ch3-s1',/샘플불러|샘플가져|loadsample|importsample/],
   ['lazy',/lazy/],['grain-pad',/패드실습|패드만들|padtutorial/],
   ['ch6',/^midi$|건반배치|notemap/],['knobs',/노브8|8knobs/],
   ['grain',/^그레인$|^grain$/],['bpm',/^bpm$/],['print',/리샘플링|새기기|resample/],
   ['ch3-s3',/^녹음|^recording$/],['ch9',/문제해결|troubleshoot|^help$|^도움말$/]
  ];
  const compactText=s=>s.trim().replace(/\s+/g,' ');
  const label=e=>compactText(e.closest('.ch').querySelector('h2').textContent);
  const index=all('.ch h2,.ch h3,.ch h4,.ch p,.ch li,.ch tr,.ch .rNote:not(:has(p)),.ch summary,.ch dd,.ch dt').map((e,i)=>{
   if(!e.id)e.id='entry-'+i;
   const heading=e.matches('.rNote > p')&&e.previousElementSibling?.matches('b')?e.previousElementSibling.textContent:'';
   const body=e.cells?[...e.cells].map(cell=>cell.textContent).join(' '):e.textContent;
   const text=compactText((heading?heading+' · ':'')+body);
   const group=e.closest('.rNote')?.previousElementSibling?.id==='lazy'?'lazy':'';
   return{e,text,key:normal(text),group,label:label(e),title:e.matches('h2,h3,h4,summary')}
  });
  const topic=id=>{
   const e=document.getElementById(id);
   if(!e)return null;
   const title=e.querySelector('summary,h2,b')||e;
   return {e,text:id==='save-folder'?(ko?'파일 저장과 기본 폴더':'Where your files are saved'):compactText(title.textContent),label:label(e)};
  };
  function reveal(e){
   for(let el=e;el;el=el.parentElement)if(el.matches('details'))el.open=true;
  }
  const reset=()=>{list.replaceChildren();count.textContent='';list.style.removeProperty('max-height')};
  // A phone keyboard can cover the results even when the input itself is visible.
  const viewport=window.visualViewport;
  let layoutFrame=0;
  function fitResults(){
   cancelAnimationFrame(layoutFrame);
   layoutFrame=requestAnimationFrame(()=>{
    list.style.removeProperty('max-height');
    if(document.activeElement!==q||!list.childElementCount)return;
    const height=viewport?.height||innerHeight;
    if(innerWidth>940&&height>540)return;
    const offset=viewport?.offsetTop||0, bottom=offset+height-10;
    const first=list.querySelector('a');
    if(!first)return;
    const rail=$('.rail').getBoundingClientRect().bottom;
    const top=Math.max(rail,offset)+(height>390?50:12);
    const need=Math.min(178,Math.ceil(list.scrollHeight));
    if(bottom-list.getBoundingClientRect().top<need){
     const delta=q.getBoundingClientRect().top-top;
     if(delta>1)window.scrollBy({top:delta,behavior:'instant'});
    }
    const available=bottom-list.getBoundingClientRect().top;
    const minimum=first.offsetHeight+14;
    list.style.maxHeight=Math.max(minimum,Math.min(320,available))+'px';
   });
  }
  viewport?.addEventListener('resize',fitResults);
  window.addEventListener('resize',fitResults);

  function render(){
   const key=normal(q.value);
   reset();
   if(!key)return;
   const shortcut=topics.find(([,pattern])=>pattern.test(key));
   const hit=shortcut&&topic(shortcut[0]);
   let results=index.filter(x=>x.key.includes(key)||(x.group&&key.length>4&&(x.group+x.key).includes(key)));
   const score=x=>(x.key===key?4:0)+(x.title?2:0)+(x.key.startsWith(key)?1:0);
   results.sort((a,b)=>score(b)-score(a));
   if(hit){
    // An OS by itself should offer the first run and the direct ZIP too.
    const extra=[];
    if(hit.e.id==='manager'){
     if(/windows|윈도|^win(64|10|11)?$/.test(key))extra.push('launch','install-win');
     else if(/mac|애플|applesilicon/.test(key))extra.push('launch','install-mac');
    }
    const tips=[hit,...extra.map(topic).filter(Boolean)];
    results=[...tips,...results.filter(x=>!tips.some(t=>t.e===x.e||x.e.matches('summary,h2')&&t.e.contains(x.e)))];
   }
   const found=results.length;
   count.textContent=found?(ko?'검색 결과 '+found+'건':found+(found===1?' result':' results')):
    (ko?'검색 결과 없음':'No matches');
   if(!found){
    const hint=document.createElement('li');
    hint.className='matchHint';
    hint.textContent=ko?'다른 단어로 찾거나 아래 도움말을 확인해 보세요.':'Try another word or use these links for help.';
    list.append(hint);
    results=['ch9','report-bug'].map(topic).filter(Boolean);
   }
   let cursor=0;
   function more(){
    const from=cursor;
    for(const x of results.slice(cursor,cursor+8)){
     const a=document.createElement('a'),li=document.createElement('li');
     a.href='#'+x.e.id;
     const at=x.key?Math.max(0,x.key.indexOf(key)-20):0;
     const line=(at?'…':'')+x.text.slice(at,at+94)+(x.text.length>at+94?'…':'');
     if(x.label!==line){const tag=document.createElement('small');tag.textContent=x.label;a.append(tag)}
     a.append(line);
     a.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      reveal(x.e);
      const focus=x.e.matches('details')?x.e.querySelector('summary'):x.e;
      if(!focus.matches('summary'))focus.tabIndex=-1;
      q.value='';reset();
      focus.focus({preventScroll:true});
      requestAnimationFrame(()=>x.e.scrollIntoView({block:'start'}));
     });
     li.append(a);list.append(li);cursor++;
    }
    if(cursor<results.length){
     const li=document.createElement('li'),button=document.createElement('button');
     button.type='button';button.textContent=ko?'결과 더 보기 ↓':'More results ↓';
     button.onclick=()=>{li.remove();more()};
     li.append(button);list.append(li);
    }
    if(from)list.children[from]?.querySelector('a').focus();
    else list.scrollTop=0;
   }
   more();
   fitResults();
  }
  q.addEventListener('input',render);
  q.addEventListener('focus',render);
  box.addEventListener('keydown',e=>{
   if(e.isComposing||e.keyCode===229)return;
   if(e.key==='Escape'){e.preventDefault();q.value='';q.focus();reset();return}
   if(e.key==='Enter'&&e.target===q){e.preventDefault();list.querySelector('a')?.click();return}
   if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
   const items=[q,...list.querySelectorAll('a,button')];
   if(items.length===1)return;
   e.preventDefault();
   const at=items.indexOf(e.target);
   items[Math.max(0,Math.min(items.length-1,at+(e.key==='ArrowDown'?1:-1)))].focus();
  });
  for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{if(!box.contains(e.target))reset()});
  function restoreResult(){
   if(!location.hash.startsWith('#entry-'))return;
   const el=document.getElementById(location.hash.slice(1));
   if(el){reveal(el);el.scrollIntoView({block:'start'})}
  }
  addEventListener('hashchange',()=>{
   if(location.hash!=='#find')reset();
   restoreResult();
  });
  restoreResult();
 }
 // Match one instant across the signal, the magnetic pattern and the stored samples.
 const chart=$('#recording'),instant=$('#instant');
 if(chart&&instant){
  const marker=chart.querySelector('.recordPath__cursor'),points=chart.querySelectorAll('.recordPath__marks text');
  const output=chart.querySelector('output');
  function indicate(){
   const n=Number(instant.value);
   const mark=points[n],reading=mark.textContent;
   marker.setAttribute('transform','translate('+mark.getAttribute('x')+')');
   output.value=(ko?'측정값 ':'Reading ')+(n+1)+' / '+points.length+'　'+reading;
   instant.setAttribute('aria-valuetext',ko?(n+1)+'번째 측정값 '+reading:'Reading '+(n+1)+' of '+points.length+', '+reading);
  }
  const diagram=chart.querySelector('svg');
  function followReading(){
   const pane=diagram.closest('.diagramPane');
   if(!pane)return;
   const region=pane.getBoundingClientRect(),line=marker.getBoundingClientRect();
   const x=line.left+line.width/2-region.left;
   if(x<44||x>pane.clientWidth-44)pane.scrollLeft+=x-pane.clientWidth/2;
  }
  diagram.addEventListener('detailresize',followReading);
  instant.oninput=()=>{indicate();followReading()};
  indicate();
  marker.removeAttribute('hidden');
  chart.querySelector('.recordPath__control').hidden=false;
 }
 // Keep the original SVG and its IDs, styles and animation when zooming.
 if(typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal){
  for(const diagram of all('.guide :is(.fig,.recordPath) > svg[role="img"]')){
   const figure=diagram.closest('figure');
   if(!figure||!diagram.querySelector('text'))continue;
   const trigger=document.createElement('button');
   trigger.type='button';trigger.className='diagramZoom';
   trigger.setAttribute('aria-haspopup','dialog');
   trigger.textContent=ko?'그림 확대 ↗':'Enlarge diagram ↗';
   figure.insertBefore(trigger,figure.querySelector(':scope > figcaption'));
   const expand=()=>{
    if(!diagram.isConnected||diagram.closest('dialog'))return;
    const space=document.createElement('div');
    space.style.height=diagram.getBoundingClientRect().height+'px';
    diagram.before(space);
    const controls=figure.querySelector('.recordPath__control');
    const slot=controls&&document.createElement('div');
    if(controls){
     slot.style.height=controls.offsetHeight+'px';
     controls.before(slot);
    }
    const dialog=openTripperDetail(trigger,diagram,figure,()=>{
     space.replaceWith(diagram);
     slot?.replaceWith(controls);
    });
    if(controls)dialog.append(controls);
   };
   trigger.addEventListener('click',expand);
   if(!diagram.querySelector('a,[tabindex]')&&!figure.querySelector('input')){
    diagram.classList.add('canZoom');
    diagram.addEventListener('click',expand);
   }
  }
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
