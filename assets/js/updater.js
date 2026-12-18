// The localized download links and instructions also work without this gallery.
(() => {
  const gallery = document.querySelector('.upGallery')
  const link = gallery.querySelector('.upZoom')
  const image = link.querySelector('img')
  const chooser = gallery.querySelector('.upChooser')
  const buttons = Array.from(chooser.querySelectorAll('button'))
  const viewer = document.getElementById('upViewer')
  const zoom = viewer.querySelector('img')
  const pane = viewer.querySelector('.upPan')
  const root = document.documentElement
  let current = buttons[0]

  function render() {
    const dark = ['night', 'dark'].includes(root.dataset.theme)
    const theme = dark ? 'dark' : 'light'
    const file = '../../assets/updater/' + current.dataset.scene + '-' + root.lang + '-' + theme + '.webp'
    link.href = file
    image.src = file
    image.alt = current.dataset.alt
    if (viewer.open) zoom.src = file
    gallery.querySelector('.upTip').textContent = current.dataset.tip
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button === current)))
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    current = button
    render()
  }))
  new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  render()
  // Match the early theme-specific preload even on a direct section link.
  image.loading = 'eager'
  chooser.hidden = false

  if (!viewer.showModal) return
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    zoom.src = image.src
    zoom.alt = image.alt
    viewer.showModal()
    pane.scrollTop = 0
    pane.scrollLeft = current === buttons[0] ? 0 : (pane.scrollWidth - pane.clientWidth) / 2
  })
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close()
  })
})()
