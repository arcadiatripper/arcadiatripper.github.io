// Without JavaScript both downloads and both sets of instructions stay visible.
(() => {
  // Existing bookmarks for the first exercise should still reach the lesson.
  if (document.body.classList.contains('product') && location.hash === '#first-beat') {
    const manual = location.protocol === 'file:' ? 'manual/index.html' : 'manual/'
    location.replace(manual + location.search + '#first')
    return
  }
  const picker = document.querySelector('.osPicker')
  if (!picker) return
  const buttons = Array.from(picker.querySelectorAll('[data-select-os]'))
  const card = picker.closest('#install')
  const root = document.documentElement
  const initial = root.dataset.downloadPlatform || 'windows'
  const switches = card ? Array.from(card.querySelectorAll('.osSwap')) : []
  const choose = os => {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.selectOs === os)))
    if (card) {
      card.querySelectorAll('[data-os],[data-show-for]').forEach(el => { el.hidden = (el.dataset.os || el.dataset.showFor) !== os })
    }
    const next = os === 'windows' ? 'Mac' : 'Windows'
    switches.forEach(button => {
      button.textContent = root.lang === 'ko' ? next + '용 보기' : 'Switch to ' + next
    })
    root.dataset.downloadPlatform = os
    picker.dispatchEvent(new CustomEvent('platformchange', {detail: os}))
  }
  function select(os) {
    try {
      sessionStorage.setItem('tripper-download-os', os)
      const url = new URL(location.href)
      if (url.searchParams.has('os')) {
        url.searchParams.set('os', os)
        history.replaceState(history.state, '', url)
      }
    } catch {}
    choose(os)
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.selectOs)))
  switches.forEach(button => button.addEventListener('click', () => {
    select(root.dataset.downloadPlatform === 'mac' ? 'windows' : 'mac')
  }))
  picker.hidden = false
  choose(initial)
})()
