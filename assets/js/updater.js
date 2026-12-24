// The localized download links and instructions also work without this gallery.
(() => {
  const gallery = document.querySelector('.upGallery')
  const link = gallery.querySelector('.upZoom')
  const show = makeTripperPreview(link)
  const chooser = gallery.querySelector('.upChooser')
  const buttons = Array.from(chooser.querySelectorAll('button'))
  const viewer = document.getElementById('upViewer')
  const zoom = viewer.querySelector('img')
  const pane = viewer.querySelector('.upPan')
  const root = document.documentElement
  let current = buttons[0]
  const picker = gallery.querySelector('.osPicker')
  let os = 'mac'

  function render() {
    const dark = ['night', 'dark'].includes(root.dataset.theme)
    const theme = dark ? 'dark' : 'light'
    const scene = current
    const platform = os === 'windows' ? 'Windows' : 'Mac'
    const prefix = os === 'windows' ? 'win-' : ''
    const macList = os === 'mac' && !!scene.dataset.macAlt
    const revision = macList ? '27c' : '27'
    const file = '../../assets/updater/' + prefix + scene.dataset.scene + '-' + root.lang + '-' + theme + '.webp?v=' + revision
    const alt = platform + ' · ' + (macList ? scene.dataset.macAlt : scene.dataset.alt)
    const tip = macList ? scene.dataset.macTip : scene.dataset.tip
    show(file, alt, () => {
      gallery.querySelector('.upTip').textContent = tip
      if (viewer.open) {
        zoom.alt = alt
        zoom.src = link.href
      }
    })
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button === current)))
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    current = button
    render()
  }))
  picker.addEventListener('platformchange', event => {
    os = event.detail
    render()
    link.querySelector('img').loading = 'eager'
  })
  document.querySelectorAll('[data-preview-scene]').forEach(a => {
    a.addEventListener('click', () => {
      const target = buttons.find(button => button.dataset.scene === a.dataset.previewScene)
      if (target) target.click()
    })
  })
  new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  // The platform picker synchronizes its initial value after the gallery loads.
  // Match the early theme-specific preload even on a direct section link.
  chooser.hidden = false

  if (!viewer.showModal) return
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    zoom.src = link.href
    zoom.alt = link.querySelector('img').alt
    viewer.showModal()
    pane.scrollTop = 0
    pane.scrollLeft = link.href.includes('catalog-') ? 0 : (pane.scrollWidth - pane.clientWidth) / 2
  })
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close()
  })
})()
