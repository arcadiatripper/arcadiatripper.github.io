// Chapter 2. Sample a sine wave on a fixed 44.1 kHz clock. This diagram is silent.
(() => {
  const box = document.getElementById('nyq');
  if (!box) return;

  const ko = document.documentElement.lang === 'ko';
  const strings = ko ? [
    '① 마이크가 소리를 전기 신호로 바꿨어요. 파형이 끊김 없이 이어져요.',
    '② 1초에 44,100번, 같은 간격으로 높이를 재요. 점 하나가 샘플 하나예요.',
    '③ 컴퓨터에 저장되는 건 점의 높이를 나타내는 숫자들이에요.',
    '④ 재생할 때는 그 숫자로 다시 연속적인 파형을 만들어요.',
    '한 번 떨릴 때 두 번보다 더 자주 재요. 경계 아래의 소리만 담았다면 원래 파형을 되살릴 수 있어요.',
    '한 번 떨릴 때 정확히 두 번 재요. 이 그림에서는 매번 0이 찍혀서 아무 소리도 없을 때와 구분할 수 없어요.',
    '경계를 넘었어요. 점들은 더 느린 파형에도 꼭 맞아요. 주황색 선이 잘못 복원된 파형이에요.',
    '한 번 떨릴 때 평균 2.2번 정도 재요. 점이 드문드문 찍혀도 원래 파형을 되살릴 수 있어요.',
    '더 빠른 파형인데도 점은 20 kHz와 같은 자리에 찍혀요. 필터가 없으면 주황색 선처럼 20 kHz로 기록돼요.'
  ] : [
    '① The microphone turns sound into a continuous electrical signal.',
    '② Take 44,100 readings a second at equal intervals. Each dot is one sample.',
    '③ The computer stores a series of numbers, one for the height of each dot.',
    '④ On playback, those numbers become a continuous waveform again.',
    'We get more than two samples per cycle. If all frequencies are below the boundary, we can recover the original wave.',
    'Exactly two samples per cycle. Here every reading lands on zero, so the samples look just like silence.',
    'Above the boundary, a slower wave also fits the dots. The orange line shows the frequency we get back.',
    'We get about 2.2 samples per cycle. Even with so few dots, we can recover the original wave.',
    'This 24.1 kHz wave gives exactly the same samples as the 20 kHz wave. Without a filter we get 20 kHz back, shown in orange.'
  ];
  const find = selector => box.querySelector(selector);
  const svg = find('svg'), read = find('.nyq__read'), state = find('[data-state]');
  const input = find('[data-real]'), output = find('[data-heard]'), range = find('input');
  const prev = find('[data-prev]'), next = find('[data-next]'), count = find('[data-step]');
  const play = find('[data-play]'), restart = find('[data-again]');
  const presets = [...box.querySelectorAll('[data-khz]')];
  const rate = 44.1, limit = rate / 2, initial = 1.75;
  const x0 = 40, x1 = 660, y0 = 122, amplitude = 62, intervals = 24;
  const step = (x1 - x0) / intervals;
  function add(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key, value);
    svg.append(node);
    return node;
  }
  add('line', {class:'ax', x1:x0, y1:y0, x2:x1, y2:y0});
  const original = add('path', {class:'ln-soft'});
  const stems = [], dots = [];
  for (let i = 0; i <= intervals; i++) {
    const x = x0 + i * step;
    stems.push(add('line', {class:'stem', x1:x, x2:x, y1:y0}));
  }
  const restored = add('path', {class:'ln thick'});
  for (let i = 0; i <= intervals; i++) dots.push(add('circle', {cx:x0 + i * step, r:4.5}));
  const bracket = add('path', {class:'ln-pick',d:'M40 14v8 M40 18h'+step+' M'+(x0+step)+' 14v8'});
  const caption = add('text', {class:'tx sm pick', x:x0+step+10, y:23});
  caption.textContent = ko ? '측정 간격 1/44,100초' : 'One sample every 1/44,100 s';

  // Above Nyquist, start the example half a cycle later. The 20 and
  // 24.1 kHz waves then coincide at every sample, including the first.
  const y = (k, khz) => y0 - amplitude * Math.sin(2 * Math.PI * k * khz / rate) * (khz > limit ? -1 : 1);
  function trace(khz) {
    const coords = [];
    for (let i = 0; i <= 576; i++) {
      const k = i / 24;
      coords.push((x0 + step * k).toFixed(2) + ',' + y(k, khz).toFixed(2));
    }
    return 'M' + coords.join('L');
  }
  const format = khz => Number(khz.toFixed(2)) + '\u00a0kHz';
  const still = () => document.documentElement.classList.contains('still');
  // Start on the example from the paragraph, with playback by request.
  let stage = 4, frequency = 20, elapsed = 0;
  let running = false, visible = false, raf = 0, then = 0;
  const durations = [2.8, 4.5, 3, 3.2];
  function draw() {
    const f = frequency, atLimit = f === limit, alias = f > limit;
    const result = alias ? rate - f : f;
    const n = stage === 0 ? 0 : stage === 1 && (running || elapsed > 0) ?
      Math.min(dots.length, 1 + Math.floor(elapsed * 8)) : dots.length;
    const cue = stage !== 4 ? stage : atLimit ? 5 : f === 20 ? 7 : f === 24.1 ? 8 : alias ? 6 : 4;
    const message = strings[cue].replace(/(\d) kHz/g, '$1\u00a0kHz');
    if (state.textContent !== message) state.textContent = message;
    state.dataset.bad = String(alias || atLimit);
    bracket.style.opacity = caption.style.opacity = n > 1 ? 1 : 0;
    original.setAttribute('d', trace(f));
    original.style.opacity = stage === 2 ? 0 : 1;
    restored.setAttribute('d', atLimit ? 'M40 122H660' : trace(result));
    restored.setAttribute('class', alias ? 'ln-pick thick' : 'ln thick');
    restored.style.opacity = stage >= 3 ? 1 : 0;
    for (let i = 0; i < dots.length; i++) {
      const value = y(i, f).toFixed(2);
      stems[i].setAttribute('y2', value);
      dots[i].setAttribute('cy', value);
      dots[i].setAttribute('class', alias ? 'dot-pick' : 'dot');
      dots[i].style.opacity = stems[i].style.opacity = i < n ? 1 : 0;
    }
    read.style.visibility = stage === 4 ? 'visible' : 'hidden';
    input.textContent = format(f);
    output.textContent = atLimit ? (ko ? '모든 값이 0' : 'All zeros') : format(result);
    range.value = f;
    range.setAttribute('aria-valuetext', format(f));
    for (const b of presets) b.setAttribute('aria-pressed', stage === 4 && +b.dataset.khz === f);
    count.textContent = (stage + 1) + ' / 5';
    prev.disabled = stage === 0;
    next.disabled = stage === 4;
    const label = running ? (ko ? '멈춤' : 'Pause') : (ko ? '그림 재생' : 'Play');
    if (play.textContent !== label) play.textContent = label;
  }

  // The five steps work independently of motion. Hold the three key
  // frequencies long enough to compare them without rounding the boundary.
  function frame(now) {
    raf = 0;
    if (!visible || !running || still()) return;
    elapsed += then ? Math.min(0.1, (now - then) / 1000) : 0;
    then = now;
    if (stage < 4 && elapsed >= durations[stage]) {
      stage++;
      elapsed = 0;
    }
    if (stage === 4) {
      const sweep = elapsed < 5 ? initial + (20 - initial) * elapsed / 5 :
        elapsed < 8 ? 20 : elapsed < 10 ? 20 + (limit - 20) * (elapsed - 8) / 2 :
        elapsed < 14 ? limit : elapsed < 16 ? limit + (24.1 - limit) * (elapsed - 14) / 2 : 24.1;
      frequency = Math.round(sweep * 20) / 20;
      if (elapsed >= 16) running = false;
    }
    draw();
    schedule();
  }
  function schedule() {
    if (running && visible && !still() && !raf) raf = requestAnimationFrame(frame);
  }
  function select(s, f = s === 4 ? 20 : initial, start = false) {
    stage = s;
    frequency = f;
    elapsed = then = 0;
    running = start && !still();
    draw();
    schedule();
  }
  range.addEventListener('input', () => select(4, range.valueAsNumber));
  presets.forEach(b => b.addEventListener('click', () => select(4, +b.dataset.khz)));
  prev.addEventListener('click', () => select(Math.max(0, stage - 1)));
  next.addEventListener('click', () => select(Math.min(4, stage + 1)));
  play.addEventListener('click', () => {
    if (stage === 4 && !running && (!elapsed || elapsed >= 16)) return select(0, initial, true);
    running = !running;
    then = 0;
    draw();
    schedule();
  });
  restart.addEventListener('click', () => select(0, initial, true));
  function syncMotion() {
    play.hidden = still();
    if (still()) running = false;
    then = 0;
    draw();
    schedule();
  }
  document.addEventListener('motionchange', syncMotion);
  box.hidden = false;
  // Keep the buttons still when the explanation changes and give each
  // sample more room on small screens by showing half the time window.
  function fit() {
    const width = state.getBoundingClientRect().width;
    if (!width) return;
    svg.setAttribute('viewBox', width < 480 ? '20 0 350 196' : '0 0 700 196');
    caption.setAttribute('style', width < 480 ? 'font-size:18px' : '');
    const probe = state.cloneNode(false);
    probe.removeAttribute('aria-live');
    probe.removeAttribute('data-state');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;visibility:hidden;min-height:0;width:' + width + 'px';
    state.after(probe);
    const heights = strings.map(message => {
      probe.textContent = message.replace(/(\d) kHz/g, '$1\u00a0kHz');
      return Math.ceil(probe.getBoundingClientRect().height);
    });
    probe.remove();
    state.style.minHeight = Math.max(...heights) + 'px';
  }
  if (typeof ResizeObserver === 'function') {
    let width = 0;
    new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === width) return;
      width = entry.contentRect.width;
      fit();
    }).observe(box);
  } else {
    window.addEventListener('resize', fit);
    box.closest('details')?.addEventListener('toggle', fit);
  }
  document.fonts?.ready.then(fit);
  syncMotion();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    then = 0;
    schedule();
  }).observe(box);
})();
