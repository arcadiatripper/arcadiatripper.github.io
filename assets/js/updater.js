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
  let displayed = current

  function render() {
    const dark = ['night', 'dark'].includes(root.dataset.theme)
    const theme = dark ? 'dark' : 'light'
    const scene = current
    const file = '../../assets/updater/' + scene.dataset.scene + '-' + root.lang + '-' + theme + '.webp'
    show(file, scene.dataset.alt, () => {
      displayed = scene
      gallery.querySelector('.upTip').textContent = scene.dataset.tip
      if (viewer.open) {
        zoom.alt = scene.dataset.alt
        zoom.src = file
      }
    })
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button === current)))
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    current = button
    render()
  }))
  new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  render()
  // Match the early theme-specific preload even on a direct section link.
  link.querySelector('img').loading = 'eager'
  chooser.hidden = false

  if (!viewer.showModal) return
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    zoom.src = link.href
    zoom.alt = displayed.dataset.alt
    viewer.showModal()
    pane.scrollTop = 0
    pane.scrollLeft = displayed === buttons[0] ? 0 : (pane.scrollWidth - pane.clientWidth) / 2
  })
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close()
  })
})()
