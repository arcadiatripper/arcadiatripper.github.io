// Each clip starts at the attack. Only the selected WAV is requested.
(() => {
  const ko = document.documentElement.lang === 'ko';
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const player = new Audio();
  player.preload = 'none';
  let current, frame, last = 0;
  const tr = (a,b) => ko ? a : b;
  function stop(message = '') {
    player.pause();
    cancelAnimationFrame(frame);
    if (!current) return;
    current.button.setAttribute('aria-pressed','false');
    current.box.querySelector('[role=status]').textContent = message;
    current.box.querySelector('progress').value = 0;
    current = null;
  }
  function fail() { stop(tr('재생할 수 없습니다. WAV 파일을 확인하세요.','Unable to play this WAV. Check the file.')); }
  player.addEventListener('ended', () => stop());
  player.addEventListener('error', fail);
  document.addEventListener('tut-stop', () => stop());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', () => stop());
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) {
      if(e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
    }
    resume();
  });
  function resume(){
    cancelAnimationFrame(frame);
    if (current && visible.has(current.box) && !motion.matches && !root.classList.contains('still'))
      frame = requestAnimationFrame(tick);
  }
  document.addEventListener('motionchange',resume);
  motion.addEventListener('change',resume);
  function tick(t) {
    if(!current) return;
    if(t-last > 40) { last=t; current.draw(player.currentTime); }
    frame=requestAnimationFrame(tick);
  }
  for (const box of document.querySelectorAll('.gListen')) {
    const canvas=box.querySelector('canvas'), ctx=canvas.getContext('2d');
    const source=canvas.dataset.wave.split(' ').map(Number);
    const keys=box.dataset.keys?.split(' ').map(Number);
    const state=box.querySelector('[role=status]'), meter=box.querySelector('progress');
    let mode=box.dataset.initial;
    function draw(t=0) {
      const wave=mode.startsWith('keys') && keys ? keys : source;
      const grain = Number(mode.slice(1)), model=mode[0]!=='n';
      const n=model?2:1, W=960, H=180;
      ctx.clearRect(0,0,W,H);
      ctx.fillStyle='#749ada';
      for(let i=0;i<240;i++){
        const h=Math.max(1,wave[i]*.69);
        ctx.fillRect(i*4,90-h,3,2*h);
      }
      if (model || grain>=4) {
        const size=model ? .06 : grain===6 ? .028 : .12;
        const depth=model ? .06 : grain>=7 ? .23 : 0;
        const pos=(model ? .085 : .32)+depth*Math.sin(t*Math.PI/2);
        const width=size*W*(grain===4 ? .5 : 1);
        const count=grain===6?3:6;
        ctx.fillStyle='rgba(80,255,221,.13)';
        ctx.fillRect(W*pos-width/2,0,width,H);
        if(depth) {
          ctx.fillStyle='#ff9968';
          ctx.fillRect((pos-depth*Math.sin(t*Math.PI/2)-depth)*W,10,depth*2*W,3);
        }
        for(let j=0;j<count;j++){
          const x=pos*W+width*.29*Math.sin(2.4*j+t*5);
          ctx.strokeStyle=j%2?'#83ffed':'#ffe294';ctx.lineWidth=2.6;
          ctx.beginPath();
          ctx.ellipse(x,90,width*.5,24+8*j,0,0,Math.PI*2);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle='#ffab77';
        ctx.fillRect(W*(grain===1?t%1:Math.min(.996,t/(grain===2?2:1))),0,5,H);
      }
      if(model) {ctx.fillStyle='#ecf4ff';ctx.fillRect(W/n,0,2,H)}
    }
    draw();observer.observe(box);
    box.querySelector('[data-stop]').onclick=()=>stop();
    for (const button of box.querySelectorAll('[data-clip]')) {
      button.addEventListener('click', async () => {
        if (button===current?.button) {stop();return;}
        window.TUT_LISTEN?.stopOthers();
        stop();
        mode=button.dataset.clip;
        draw();
        box.querySelector('.gHint').textContent=button.dataset.hint;
        const session = current={box,button,draw};
        state.textContent=tr('준비 중…','Loading…');
        button.setAttribute('aria-pressed','true');
        player.src=box.dataset.path+mode+'.wav';
        try {
          await player.play();
          if (session!==current) return;
          state.textContent='▶ '+button.textContent;
          resume();
        } catch(e) { if(session===current) fail(); }
      });
    }
    player.addEventListener('timeupdate',()=>{
      if (current?.box===box && player.duration) meter.value=player.currentTime/player.duration;
    });
  }
})();
