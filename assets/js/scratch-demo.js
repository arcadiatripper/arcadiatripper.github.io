// Chapter 10 uses the original guide recordings and flipper's stored gesture data.
// Local files stay in memory. No network, storage or uploads for a reader's audio.
(() => {
  const el = document.getElementById('sdeck')
  const data = window.TUT_SCRATCH
  const listen = window.TUT_LISTEN
  if (!el || !data || !listen) return
  const ko = document.documentElement.lang === 'ko'
  const q = selector => el.querySelector(selector)
  const sources = [...el.querySelectorAll('[data-voice]')]
  const patterns = [...el.querySelectorAll('[data-p]')]
  const original = q('[data-orig]')
  const stopKey = q('.sdeck__stop')
  const echoKey = q('[data-echo]')
  const state = q('.sdeck__state')
  const cursor = q('[data-cursor]')
  const head = q('[data-head]')
  const zone = q('[data-zone]')
  const file = q('#scratch-file')
  const message = q('.ownSound__status')
  const clear = q('[data-clear]')
  const local = q('[data-voice="local"]')
  const live = window.AudioContext || window.webkitAudioContext
  const native = !live || location.protocol === 'file:'
  if (native) echoKey.hidden = true
  if (!live) {
    q('.ownSound').hidden = true
    const p = document.createElement('p')
    p.textContent = ko ? '내 파일과 파형 드래그는 Web Audio를 지원하는 브라우저에서 사용할 수 있어요.' :
      'To drag the waveform or try your own file, use a browser with Web Audio support.'
    q('.ownSound').after(p)
  }
  const beat = 0.8
  const cycles = 4
  let selected = sources[0]
  let clip = null
  let choice = 0
  let echo = false
  let playing = null
  let request = 0
  let reading = 0
  let raf = 0
  const label = (button, value) => button.setAttribute('aria-pressed', String(value))
  const motion = () => !document.documentElement.classList.contains('still')

  function selectSource(button) {
    selected = button
    for (const source of sources) label(source, source === button)
    const peaks = button.dataset.peaks.split(',').map(Number)
    const path = peaks.map((h, i) => 'M' + (4*i + 2) + ' ' + (30-h) + 'v' + 2*h).join('')
    q('[data-peaks-path]').setAttribute('d', path)
    describe(choice)
    allowScrub()
  }
  function describe(i) {
    choice = i
    const duration = Number(selected.dataset.duration)
    const gesture = data.items[i]
    zone.style.width = ((gesture ? Math.min(gesture.stroke, duration) / duration : 1) * 100) + '%'
    q('[data-pattern]').textContent = gesture ? patterns[i].textContent : (ko ? '원본' : 'Original')
    q('[data-explain]').textContent = gesture ? patterns[i].dataset.hint :
      (ko ? '소리를 처음부터 끝까지 순서대로 읽어요.' : 'Listen to the sound in its original order.')
    let previous = false, line = '', audible = ''
    const points = gesture ? gesture.hand : [0, 1]
    points.forEach((v, k) => {
      const xy = (4 + 232*k/(points.length-1)).toFixed(1) + ' ' + (80 - 72*v).toFixed(1)
      line += (k ? 'L' : 'M') + xy
      const open = !gesture || gesture.fader[k] > 0.5
      if (open) audible += (previous ? 'L' : 'M') + xy
      previous = open
    })
    q('[data-hand]').setAttribute('d', line)
    q('[data-open]').setAttribute('d', audible)
    moveCursor(0)
    head.setAttribute('transform', 'translate(0 0)')
  }
  function follow(player) {
    if (player !== playing || !motion()) return
    const time = Math.max(0, player.ctx.currentTime - player.start - player.latency)
    const gesture = data.items[player.index]
    const progress = gesture ? (time / beat) % 1 : Math.min(1, time / player.duration)
    const k = gesture ? Math.floor(progress * gesture.hand.length) : 0
    const pos = gesture ? Math.min(gesture.stroke / player.duration, 1) * gesture.hand[k] : progress
    moveCursor(pos)
    head.setAttribute('transform', 'translate(' + (232 * progress).toFixed(1) + ' 0)')
    raf = requestAnimationFrame(() => follow(player))
  }
  function status(text = '') {
    state.textContent = text
    stopKey.disabled = !text
  }
  function idle() {
    cancelAnimationFrame(raf)
    label(original, false)
    patterns.forEach(b => label(b, false))
    moveCursor(0)
    head.setAttribute('transform', 'translate(0 0)')
  }
  function stop() {
    request++
    idle()
    status()
    const old = playing
    playing = null
    if (!old) return
    if (old.media) {
      old.media.onended = null
      old.media.pause()
      old.media.removeAttribute('src')
      old.media.load()
      return
    }
    clearTimeout(old.rest)
    clearTimeout(old.tail)
    old.out.gain.setTargetAtTime(0, old.ctx.currentTime, .009)
    setTimeout(() => {
      if (old.src) {
        try { old.src.stop() } catch {}
        old.src.disconnect()
      }
      old.out.disconnect()
      old.send.disconnect()
      old.feedback.disconnect()
    }, 70)
  }
  // Delay settings from the original listening exercise. Start dry so the cuts are audible.
  function route(ctx, destination) {
    const out = ctx.createGain(), dry = ctx.createGain(), send = ctx.createGain()
    const delay = ctx.createDelay(1), feedback = ctx.createGain(), wet = ctx.createGain()
    const lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 3500
    hp.type = 'highpass'
    hp.frequency.value = 250
    delay.delayTime.value = beat / 2
    feedback.gain.value = 0.4
    wet.gain.value = 0.45
    send.gain.value = echo ? 1 : 0
    dry.connect(out)
    dry.connect(send).connect(delay).connect(lp).connect(hp).connect(feedback).connect(delay)
    hp.connect(wet).connect(out)
    out.connect(destination)
    return {out, dry, send, feedback}
  }

  // Read only the selected recording at the editor's existing hand positions. The
  // fader curve controls what gets through. One retimed pass is reused for playback.
  function retime(ctx, audio, gesture) {
    const frames = Math.round(beat * audio.sampleRate)
    const result = ctx.createBuffer(audio.numberOfChannels, frames, audio.sampleRate)
    const range = Math.min(audio.length - 1, Math.floor(gesture.stroke * audio.sampleRate))
    const n = gesture.hand.length
    const mix = (a, b, t) => a + (b-a)*t
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const from = audio.getChannelData(c), into = result.getChannelData(c)
      for (let f = 0; f < frames; f++) {
        const pos = f / frames * n, k = Math.floor(pos), next = (k+1) % n
        const at = mix(gesture.hand[k], gesture.hand[next], pos-k) * range
        const level = mix(gesture.fader[k], gesture.fader[next], pos-k)
        const i = Math.floor(at)
        const edge = Math.min(1, f / 100, (frames-1-f) / 100)
        into[f] = mix(from[i], from[Math.min(i+1, range)], at-i) * level * edge
      }
    }
    return result
  }
  async function playNative(i, key, ticket) {
    const media = new Audio()
    const player = {media, ctx:media, start:0, latency:0, index:i, source:selected, duration:Number(selected.dataset.duration)}
    playing = player
    media.volume = Math.min(1, .32 * data.gain[key])
    media.src = window.TUT_AUDIO[key]
    media.onended = () => { if (playing === player) stop() }
    await media.play()
    if (ticket !== request) return
    label(i < 0 ? original : patterns[i], true)
    status(ko ? '재생 중' : 'Playing')
    follow(player)
  }
  async function play(i) {
    if (playing && !playing.manual && !playing.tail && choice === i && playing.source === selected) { stop(); return }
    listen.stopOthers()
    stop()
    const ticket = request
    describe(i)
    status(ko ? '불러오는 중…' : 'Loading…')
    try {
      const own = selected === local
      const key = i < 0 ? (selected.dataset.voice === 'a' ? 'vx_orig' : 'he_orig') : 'vx' + selected.dataset.voice + i
      if (native && !own) {
        await playNative(i, key, ticket)
        return
      }
      const ctx = listen.audio()
      await ctx.resume()
      if (ticket !== request) return
      const buffer = own ? (i < 0 ? clip : retime(ctx, clip, data.items[i])) : await listen.source(key)
      if (ticket !== request) return
      const chain = route(ctx, listen.out())
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = own && i >= 0
      chain.dry.gain.value = own ? .55 : data.gain[key]
      src.connect(chain.dry)
      const start = ctx.currentTime + 0.035
      const player = { ...chain, src, ctx, start, index:i, source:selected, duration:Number(selected.dataset.duration),
        latency:(ctx.outputLatency || 0) + (ctx.baseLatency || 0) }
      playing = player
      const button = i < 0 ? original : patterns[i]
      label(button, true)
      status(ko ? '재생 중' : 'Playing')
      src.onended = () => {
        if (player !== playing) return
        if (!echo) { stop(); return }
        idle()
        status(ko ? '딜레이' : 'Delay')
        player.tail = setTimeout(() => { if (player === playing) stop() }, 3000)
      }
      src.start(start)
      if (src.loop) src.stop(start + beat * cycles)
      follow(player)
    } catch {
      if (ticket !== request) return
      stop()
      state.textContent = ko ? '다시 시도해 주세요.' : 'Please try again.'
    }
  }

  // Moving along the waveform reads only the corresponding part of the recording.
  // An input range gives touch, keyboard and screen reader users the same control.
  const scrub = q('.sdeck__wave input')
  const reverse = new WeakMap()
  function backwards(ctx, buffer) {
    if (!reverse.has(buffer)) {
      const b = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate)
      for (let c = 0; c < b.numberOfChannels; c++) {
        b.copyToChannel(buffer.getChannelData(c), c)
        b.getChannelData(c).reverse()
      }
      reverse.set(buffer, b)
    }
    return reverse.get(buffer)
  }
  function moveCursor(position) {
    cursor.style.left = 100 * position + '%'
    scrub.dataset.at = position
    scrub.value = Math.round(position * 1000)
    scrub.setAttribute('aria-valuetext', Math.round(position * 100) + '%')
  }
  function scrubTo(position, initial = false) {
    const last = Number(scrub.dataset.at || 0)
    if (!playing?.manual) {
      listen.stopOthers()
      stop()
      const ctx = listen.audio()
      const own = selected === local
      const key = selected.dataset.voice === 'a' ? 'vx_orig' : 'he_orig'
      const player = { ...route(ctx, listen.out()), manual:true, ctx, source:selected, points:[] }
      playing = player
      player.dry.gain.value = own ? .55 : data.gain[key]
      player.at = initial ? position : last
      player.time = performance.now() - 40
      zone.style.width = '100%'
      q('[data-pattern]').textContent = ko ? '직접 긁기' : 'Your movement'
      q('[data-explain]').textContent = ko ? '빠르게 끌수록 음이 높아져요. 천천히 되돌려 보세요.' :
        'Move faster to raise the pitch. Try moving back slowly.'
      status(ko ? '직접 긁기' : 'Scratching')
      Promise.all([ctx.resume(), own ? clip : listen.source(key)]).then(([, buffer]) => {
        if (player !== playing) return
        player.buffer = buffer
        if (player.pending) player.pending()
      }).catch(() => {
        if (player !== playing) return
        stop()
        state.textContent = ko ? '다시 시도해 주세요.' : 'Please try again.'
      })
    }
    const player = playing
    moveCursor(position)
    const prev = player.at, delta = position - prev
    const now = performance.now()
    const dt = Math.min(.09, Math.max(.012, (now - player.time) / 1000))
    player.time = now
    player.at = position
    player.points.push(position)
    if (player.points.length > 150) player.points.shift()
    const path = player.points.map((v,i) => (i ? 'L' : 'M') +
      (4 + i * 232 / Math.max(16, player.points.length-1)).toFixed(1) + ' ' + (80 - 72*v).toFixed(1)).join('')
    q('[data-open]').setAttribute('d',path)
    q('[data-hand]').setAttribute('d','')
    head.setAttribute('transform','translate(' + (232 * Math.min(1,(player.points.length-1)/16)).toFixed(1) + ' 0)')
    clearTimeout(player.rest)
    player.rest = setTimeout(() => {
      if (player !== playing) return
      const end = head.getAttribute('transform')
      stop()
      moveCursor(position)
      head.setAttribute('transform',end)
    }, echo ? 2200 : 620)
    if (Math.abs(delta) < .0001) return
    // Short, overlapping reads keep up with changes of direction between input events.
    const render = () => {
      const {ctx,buffer} = player
      const when = ctx.currentTime + .004
      const speed = Math.min(4, Math.max(.18, Math.abs(delta) * buffer.duration / dt))
      const offset = (delta > 0 ? prev : 1 - prev) * buffer.duration
      const span = Math.min(dt + .016, (buffer.duration - offset) / speed)
      if (span < .003) return
      const src = ctx.createBufferSource(), level = ctx.createGain()
      src.buffer = delta > 0 ? buffer : backwards(ctx,buffer)
      src.playbackRate.value = speed
      const edge = Math.min(.008, span / 2)
      level.gain.setValueAtTime(0, when)
      level.gain.linearRampToValueAtTime(.7, when + edge)
      level.gain.setValueAtTime(.7, when + span - edge)
      level.gain.linearRampToValueAtTime(0, when + span)
      src.connect(level).connect(player.dry)
      src.onended = () => { src.disconnect(); level.disconnect() }
      src.start(when, offset)
      src.stop(when + span)
    }
    if (player.buffer) render()
    else player.pending = render
  }
  function allowScrub() {
    scrub.hidden = native && selected !== local
    q('#scratch-tip').hidden = scrub.hidden
    scrub.dataset.at = 0
    moveCursor(0)
  }
  scrub.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return
    const rect = scrub.getBoundingClientRect()
    scrubTo(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), true)
  })
  scrub.addEventListener('input', () => scrubTo(scrub.valueAsNumber / 1000))
  scrub.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const step = (e.shiftKey ? 100 : 35) * (['ArrowRight','ArrowUp'].includes(e.key) ? 1 : -1)
    scrubTo(Math.max(0, Math.min(1000, scrub.valueAsNumber + step)) / 1000)
  })
  scrub.addEventListener('pointercancel', () => { if (playing?.manual) stop() })

  function releaseFile() {
    reading++
    if (selected === local) {
      stop()
      selectSource(sources[0])
    }
    local.hidden = true
    clear.hidden = true
    file.value = ''
    message.textContent = ''
    delete local.dataset.peaks
    delete local.dataset.duration
    clip = null
  }

  async function readFile() {
    const input = file.files[0]
    if (!input) return
    const ticket = ++reading
    stop()
    listen.stopOthers()
    message.textContent = ko ? '이 기기에서 읽는 중…' : 'Reading on this device…'
    clear.hidden = false
    try {
      // Bound decode work on mobile. Only keep the preview, even for a longer input.
      if (input.size > 12*1024*1024) throw new RangeError()
      const ctx = listen.audio()
      const decoded = await ctx.decodeAudioData(await input.arrayBuffer())
      if (ticket !== reading) return
      const size = Math.min(decoded.length, Math.round(3 * decoded.sampleRate))
      if (size < 2) throw new Error()
      const buffer = ctx.createBuffer(Math.min(2, decoded.numberOfChannels), size, decoded.sampleRate)
      const bins = new Float32Array(164)
      for (let c=0; c<buffer.numberOfChannels; c++) {
        const samples = buffer.getChannelData(c)
        samples.set(decoded.getChannelData(c).subarray(0, size))
        for (let k=0; k<size; k++) {
          if (decoded.length > size) samples[k] *= Math.min(1, (size - 1 - k) / 220)
          const bin = Math.floor(k / size * bins.length)
          bins[bin] = Math.max(bins[bin], Math.abs(samples[k]))
        }
      }
      const max = Math.max(.00001, ...bins)
      local.dataset.peaks = Array.from(bins, n=>Math.max(1, Math.round(26 * n / max))).join(',')
      local.dataset.duration = buffer.duration
      clip = buffer
      stop()
      local.hidden = false
      selectSource(local)
      message.textContent = ko ? '내 소리가 선택됐어요. 원본이나 패턴을 눌러 보세요.' : 'Your sound is selected. Play the original or try a pattern.'
    } catch (error) {
      if (ticket !== reading) return
      releaseFile()
      message.textContent = error instanceof RangeError
        ? (ko ? '12 MB 이하의 짧은 파일을 골라 주세요.' : 'Choose a short file up to 12 MB.')
        : (ko ? '열 수 없는 파일이에요. 짧은 WAV로 다시 해 보세요.' : 'Could not read this file. Try a short WAV recording.')
    }
  }

  patterns.forEach((button,i) => button.onclick = () => play(i))
  original.onclick = () => play(-1)
  stopKey.onclick = stop
  echoKey.onclick = () => {
    echo = !echo
    label(echoKey, echo)
    echoKey.textContent = echoKey.dataset[echo ? 'on' : 'off']
    if (playing?.tail && !echo) stop()
    if (playing) playing.send.gain.setTargetAtTime(echo ? 1 : 0, playing.ctx.currentTime, .02)
  }
  sources.forEach(button => button.onclick = () => {
    if (selected === button) return
    const resume = playing && !playing.manual && !playing.tail
    stop()
    selectSource(button)
    if (resume) play(choice)
  })
  file.addEventListener('change', readFile)
  clear.onclick = () => { releaseFile(); file.focus() }
  document.addEventListener('tut-stop', stop)
  document.addEventListener('motionchange', () => {
    cancelAnimationFrame(raf)
    if (playing && !playing.manual && !playing.tail) follow(playing)
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  window.addEventListener('pagehide', () => { stop(); releaseFile() })
  selectSource(selected)
  q('.sdeck__interactive').hidden = false
})()
