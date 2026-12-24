// Audition one bar of the manual's drums.wav or a single user-selected slice.
// The boundaries are source frames. Web Audio may decode the WAV at a different rate.
(() => {
  const figure = document.querySelector('#drum-chop')
  const player = window.TUT_LISTEN
  if (!figure || !player) return
  const original = figure.querySelector('audio')
  const controls = figure.querySelector('[data-drum-controls]')
  const hint = figure.querySelector('[data-drum-hint]')
  const description = figure.querySelector('[data-drum-static]')
  const bar = figure.querySelector('.drumOriginal')
  const pads = [...figure.querySelectorAll('.drumPad')]
  const status = figure.querySelector('.drumStatus')
  const ko = document.documentElement.lang === 'ko'
  const webAudio = (window.AudioContext || window.webkitAudioContext) && location.protocol !== 'file:'
  const frames = [...pads.map(p => p.dataset.frame), figure.querySelector('.drumPads').dataset.endFrame]
  const cuts = frames.map(frame => Number(frame) / 44100)
  let voice, pending, request = 0, clock, loading
  const label = bar.lastChild
  const listen = label.textContent

  function highlight(index) {
    pads.forEach((pad, i) => pad.classList.toggle('isPlaying', index === i))
  }
  function reset() {
    clearTimeout(loading)
    clock?.forEach(clearTimeout)
    bar.setAttribute('aria-pressed', 'false')
    label.textContent = listen
    status.textContent = ''
    highlight(-1)
  }
  function stop() {
    request++
    reset()
    if (voice) {
      const {ctx, src, gain} = voice
      voice = null
      src.onended = null
      const now = ctx.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0, now, .002)
      src.stop(now + .012)
    }
    if (!original.paused) original.pause()
  }
  function fallback() {
    controls.hidden = true
    original.hidden = false
    hint.hidden = true
    description.hidden = false
  }
  document.addEventListener('tut-stop', stop)
  window.addEventListener('pagehide', stop)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  original.addEventListener('play', () => {
    if (original.hidden) return
    document.removeEventListener('tut-stop', stop)
    player.stopOthers()
    document.addEventListener('tut-stop', stop)
  })
  original.hidden = true
  hint.hidden = false
  description.hidden = true
  controls.hidden = false

  // Browsers without Web Audio can seek and play the same WAV natively.
  // Use the media position so buffering does not advance the pad indicators.
  async function playNative(index, start, duration, id) {
    original.volume = .32
    original.currentTime = start
    await original.play()
    if (id !== request) return
    clearTimeout(loading)
    status.textContent = ''
    const end = start + duration
    function update() {
      if (id !== request) return
      const time = original.currentTime
      if (original.ended || original.paused || time >= end - .002) {
        stop()
        return
      }
      const slice = index >= 0 ? index : cuts.findIndex(t => t > time) - 1
      highlight(slice)
      const untilNext = Math.min(end, cuts[slice + 1] || end) - time
      clock = [setTimeout(update, Math.max(4, Math.min(70, untilNext * 1000)))]
    }
    update()
  }

  async function play(index) {
    const whole = index < 0
    const wasPlaying = bar.getAttribute('aria-pressed') === 'true'
    player.stopOthers()
    if (whole && wasPlaying) return
    const id = ++request
    const start = whole ? 0 : cuts[index]
    const duration = (whole ? cuts[pads.length] : cuts[index + 1]) - start
    highlight(whole ? 0 : index)
    if (whole) {
      bar.setAttribute('aria-pressed', 'true')
      label.textContent = ko ? '멈추기' : 'Stop'
    }
    loading = setTimeout(() => {
      status.textContent = ko ? '드럼 소리를 불러오는 중입니다.' : 'Loading the drum loop…'
    }, 350)
    try {
      if (!webAudio) {
        await playNative(index, start, duration, id)
        return
      }
      const ctx = player.audio()
      const resume = ctx.resume()
      pending ??= player.source('drums')
      const [buffer] = await Promise.all([pending, resume])
      if (id !== request) return
      clearTimeout(loading)
      status.textContent = ''
      const src = ctx.createBufferSource()
      const gain = ctx.createGain()
      src.buffer = buffer
      src.connect(gain).connect(player.out())
      const now = ctx.currentTime
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(1, now + .001)
      gain.gain.setValueAtTime(1, now + duration - .005)
      gain.gain.linearRampToValueAtTime(0, now + duration)
      voice = {src, gain, ctx}
      src.onended = () => {
        if (id !== request) return
        voice = null
        reset()
      }
      src.start(now, start, duration)
      // The whole bar plays from the recording in one pass. Timers only indicate position.
      clock = whole ? cuts.slice(1, -1).map((offset, i) =>
        setTimeout(() => highlight(i + 1), offset * 1000)) : []
    } catch {
      if (id !== request) return
      stop()
      fallback()
    }
  }
  bar.addEventListener('click', () => play(-1))
  pads.forEach((pad, i) => pad.addEventListener('click', () => play(i)))
  controls.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if (e.key === 'Escape') stop()
    if (!/^[1-4]$/.test(e.key)) return
    e.preventDefault()
    const pad = pads[Number(e.key) - 1]
    pad.focus({preventScroll: true})
    pad.click()
  })
})()
