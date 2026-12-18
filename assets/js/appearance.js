// Apply before first paint. Local previews can have a different storage area for each file.
(()=>{
 const root=document.documentElement,query=new URLSearchParams(location.search);
 function pref(key){try{return localStorage.getItem(key)}catch{return null}}
 const preview=location.protocol==='file:';
 const restoring=performance.getEntriesByType('navigation')[0]?.type!=='navigate';
 function setting(name,key){
  const passed=preview&&query.get(name);
  return restoring?(pref(key)||passed):(passed||pref(key));
 }
 const theme=setting('look','theme')||pref('tripper-look');
 const dark=theme?['night','dark'].includes(theme):matchMedia('(prefers-color-scheme: dark)').matches;
 const motion=setting('motion','tripper-motion');
 root.dataset.theme=dark?document.currentScript.dataset.night:'light';
 root.classList.toggle('still',motion?motion==='off':matchMedia('(prefers-reduced-motion: reduce)').matches);
})();
