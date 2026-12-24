// Existing rendered examples still work when a browser cannot run Web Audio
// or when the guide is opened directly from disk without a local web server.
(() => {
  const live = window.AudioContext || window.webkitAudioContext
  if (live && location.protocol !== 'file:') return
  const ko = document.documentElement.lang === 'ko'
  const first = document.querySelector('#ch0')
  if (!first || !window.TUT_AUDIO) return
  const note = document.createElement('p')
  note.className = 'rNote'
  note.textContent = live
    ? (ko ? '파일을 직접 열면 일부 실시간 효과를 쓸 수 없어요. 웹에서 열면 모두 사용할 수 있습니다.' :
      'Some live effects require a web connection. Open the site to use them instead of a local file.')
    : (ko ? '이 브라우저에서는 실시간 효과가 제한돼요. 아래 녹음 예제는 그대로 들을 수 있습니다.' :
      'Live effects are limited in this browser. You can still listen to the recorded comparisons.')
  const links = document.createElement('span')
  links.className = 'practiceLinks'
  const presets = {old:['old0','old1','old2','old3','old4'], grains:['grain0','grain5','grain8','grain9']}
  for (const [id,title] of [['pgrid',ko?'피치와 속도':'Pitch and speed'],['ch7',ko?'옛 샘플러':'Vintage samplers'],['ch9',ko?'그레인':'Grains'],['sdeck',ko?'스크래치':'Scratching']]) {
    const a = document.createElement('a')
    a.href = '#' + id
    a.textContent = title
    links.append(a)
  }
  note.append(links)
  first.append(note)
  for (const box of document.querySelectorAll('.listen[data-listen]')) {
    if (presets[box.dataset.listen]) continue
    box.hidden = true
  }
  document.querySelector('#meters').hidden = true
  if (!live) document.querySelector('#tone .tone__play').hidden = true
  let current
  function stop() {
    if (!current) return
    current.media.pause()
    current.button.setAttribute('aria-pressed','false')
    current = null
  }
  async function listen(button,key) {
    if (current?.button === button) { stop(); return }
    window.TUT_LISTEN.stopOthers()
    const media = new Audio(window.TUT_AUDIO[key])
    current = {button,media}
    media.volume = .32
    button.setAttribute('aria-pressed','true')
    media.onended = () => { if (current?.media === media) stop() }
    try { await media.play() } catch {
      if (current?.media !== media) return
      stop()
      const status = button.closest('.listen').querySelector('.listen__state')
      if (status) status.textContent = ko ? '이 파일을 열 수 없습니다.' : 'Could not open this file.'
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('.listen button')
    if (!button) return
    if (button.hasAttribute('data-s')) { stop(); return }
    const box = button.closest('.listen')
    if (!box || box.hidden) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (button.matches('.listen__stop')) { stop(); return }
    if (box.id === 'pgrid') {
      const i = Array.from(box.querySelectorAll('.pgrid__row')).indexOf(button)
      const semis = box.querySelector('[data-s][aria-pressed="true"]').dataset.s
      const suffix = semis === '7' ? '7' : 'm7'
      if (i >= 0) listen(button, i === 0 ? 'sl_orig' : ['','sl_rp','sl_pt','sl_sp'][i] + suffix)
    } else if (button.dataset.i) listen(button,presets[box.dataset.listen][Number(button.dataset.i)])
  },true)
  document.addEventListener('tut-stop',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  window.addEventListener('pagehide',stop)
})()
