// A magnified view of the seam between the end and start of a loop.
// The SVG is purely visual, so it also works without an audio device.
(() => {
  const figure = document.getElementById('cutdemo')
  if (!figure) return
  const range = figure.querySelector('[data-len]')
  const fade = figure.querySelector('[data-fade]')
  const snap = figure.querySelector('[data-snap]')
  const path = figure.querySelector('[data-seam]')
  const result = figure.querySelector('[data-lv]')
  const ko = document.documentElement.lang === 'ko'
  const cyclesPerMs = 110 / 1000
  const wave = ms => Math.sin(2 * Math.PI * cyclesPerMs * ms)
  function draw() {
    const ms = Number(range.value)
    // Match the direction of the crossing at the start of this example.
    const end = snap.checked ? Math.round(ms * cyclesPerMs) / cyclesPerMs : ms
    const jump = !fade.checked && Math.abs(wave(end)) > .05
    let d = ''
    // Draw both endpoints at x=350. A vertical step reveals a discontinuity.
    for (let side = 0; side <= 1; side++) {
      for (let x = 350 * side; x <= 350 * (side + 1); x += 2) {
        const offset = (x - 350) * 12 / 350
        const envelope = fade.checked ? Math.min(1, Math.abs(offset) / 5) : 1
        const y = 70 - 47 * envelope * wave(side ? offset : end + offset)
        d += (d ? 'L' : 'M') + x + ' ' + y.toFixed(1)
      }
    }
    path.setAttribute('d', d)
    range.setAttribute('aria-valuetext', end.toFixed(1) + ' ms')
    const message = jump
      ? (ko ? '이음매에서 선이 갑자기 꺾여요. ‘틱’ 소리가 날 수 있어요.' : 'The waveform jumps at the seam. You may hear a click.')
      : (ko ? '파형의 끝과 처음이 가운데 선 근처에서 만나요.' : 'The end and the start meet near the centre line.')
    if (result.textContent !== message) result.textContent = message
    result.dataset.bad = String(jump)
  }
  for (const input of [range, fade, snap]) input.addEventListener('input', draw)
  draw()
})()
