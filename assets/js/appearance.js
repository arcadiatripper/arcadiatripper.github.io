// Apply before first paint. Local previews can have a different storage area for each file.
(()=>{
 const root=document.documentElement,query=new URLSearchParams(location.search);
 function pref(key){try{return localStorage.getItem(key)}catch{return null}}
 // Suppress transient alternative text before the image arrives. Keep the failure state legible.
 root.classList.add('waitImages');
 document.addEventListener('error',event=>{
  if(event.target instanceof HTMLImageElement)event.target.setAttribute('data-image-error','');
  if(event.target instanceof HTMLScriptElement&&event.target.hasAttribute('data-cat')){
   document.getElementById('stage')?.classList.add('static-stage');
  }
 },true);
 document.addEventListener('load',event=>{
  if(event.target instanceof HTMLImageElement)event.target.removeAttribute('data-image-error');
 },true);
 const preview=location.protocol==='file:';
 const restoring=performance.getEntriesByType('navigation')[0]?.type!=='navigate';
 function setting(name,key){
  const passed=preview&&query.get(name);
  return restoring?(pref(key)||passed):(passed||pref(key));
 }
 const theme=setting('look','theme')||pref('tripper-look');
 const dark=theme?['night','dark'].includes(theme):matchMedia('(prefers-color-scheme: dark)').matches;
 // Start the selected theme's first screenshot while the rest of the document parses.
 const page=document.currentScript.dataset.poster;
 if(page){
  let platform=/Mac|iPhone|iPad|iPod/.test(navigator.platform || '')?'mac':'windows';
  const valid=value=>value==='windows'||value==='mac';
  try{
   const last=sessionStorage.getItem('tripper-download-os');
   if(valid(last))platform=last;
  }catch{}
  if(valid(query.get('os')))platform=query.get('os');
  root.dataset.downloadPlatform=platform;
  const file=page==='flipper'
    ? 'grain09/skin0-'+(dark?'night':'day')+'_'+root.lang+'.webp'
    : 'updater/'+(platform==='windows'?'win-':'')+'catalog-'+root.lang+'-'+(dark?'dark':'light')+'.webp?v=27';
  const preload=document.createElement('link');
  preload.rel='preload';preload.as='image';preload.fetchPriority='high';
  preload.href=new URL('../'+file,document.currentScript.src);
  document.head.append(preload);
 }
 // The fallback catalog is the light one. Keep it out of the lazy queue
 // during initial dark-theme selection, including when the gallery is slow.
 if(page==='updater'&&(dark||root.dataset.downloadPlatform==='windows')){
  root.classList.add('selectCatalog');
  document.addEventListener('DOMContentLoaded',()=>root.classList.remove('selectCatalog'),{once:true});
 }
 // Native lazy loading can start several horizontal slides a screen away.
 // Reserve their dimensions, then let the browser load nearby cards as usual.
 if(page==='flipper'&&'IntersectionObserver' in window){
  root.classList.add('waitingForSlides');
  document.addEventListener('DOMContentLoaded',()=>{
   const slides=document.querySelector('[data-slides]');
   const ready=()=>{
    root.classList.remove('waitingForSlides');
    observer.disconnect();
    slides.removeEventListener('focusin',ready);
    window.removeEventListener('beforeprint',ready);
   };
   const observer=new IntersectionObserver(entries=>{
    if(entries.some(item=>item.isIntersecting))ready();
   },{rootMargin:'560px 0px'});
   if(slides){
    observer.observe(slides);
    slides.addEventListener('focusin',ready);
    window.addEventListener('beforeprint',ready);
   }
  },{once:true});
 }
 const motion=setting('motion','tripper-motion');
 root.dataset.theme=dark?document.currentScript.dataset.night:'light';
 root.classList.toggle('still',motion?motion==='off':matchMedia('(prefers-reduced-motion: reduce)').matches);
})();
