/* Run after the shared header. Move its existing links and controls so their
   destinations and listeners survive changes between mobile and desktop. */
(() => {
  const rail=document.querySelector('header.rail'),row=rail?.querySelector(':scope > div');
  if(!row) return;
  const nav=row.querySelector('nav'), tools=row.querySelector('.utils');
  const pause=tools?.querySelector('[data-pause]'), plugins=nav?.querySelector('.pluginMenu');
  const language=tools?.querySelector('[data-lang]');
  if(!nav || !tools || !pause || !plugins || !language)return;
  const ko=document.documentElement.lang==='ko';
  const m=window.matchMedia('(max-width:760px)');
  const list=plugins.querySelector('.pluginList');
  if(!list) return;
  const group=document.createElement('div'),title=document.createElement('span');
  group.className='panelPlugins'; group.setAttribute('role','group');
  title.id='panelPluginTitle'; title.className='panelLabel';
  title.textContent=plugins.querySelector('summary').textContent;
  group.setAttribute('aria-labelledby',title.id);group.append(title);
  const shade=document.createElement('button');
  shade.type='button';shade.className='menuShade';shade.tabIndex=-1;
  shade.setAttribute('aria-label',ko?'메뉴 닫기':'Close menu');
  shade.hidden=true;
  const panelActions=document.createElement('div');
  panelActions.className='utils panelActions';
  const toggle=document.createElement('button');
  toggle.className='menuToggle'; toggle.type='button';
  const originalID=nav.id, id=originalID||'tripperNavigation';
  toggle.setAttribute('aria-controls',id);
  toggle.innerHTML='<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path class="barIcon" d="M3 5.5H17M3 10H17M3 14.5H17"/><path class="closeIcon" d="M4.5 4.5l11 11m0-11l-11 11"/></svg>';
  const isOpen=()=>rail.hasAttribute('data-menu-open');
  function setOpen(open,focus=false){
    if(!rail.hasAttribute('data-compact'))return;
    if(!open){plugins.open=false;nav.scrollTop=0}
    rail.toggleAttribute('data-menu-open',open);
    nav.hidden=!open;shade.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',ko?(open?'메뉴 닫기':'메뉴 열기'):(open?'Close menu':'Open menu'));
    if(focus)(open?list.querySelector('a'):toggle).focus({preventScroll:true});
  }
  function adapt(){
    if(m.matches===rail.hasAttribute('data-compact'))return;
    const moveFocus=nav.contains(document.activeElement)||document.activeElement===pause||document.activeElement===language||document.activeElement===toggle;
    plugins.open=false;
    if(m.matches){
      rail.setAttribute('data-compact','');
      document.documentElement.setAttribute('data-mobile-panel','');
      nav.id=id;
      plugins.hidden=true;group.append(list);nav.prepend(group);rail.append(shade);
      tools.append(toggle);row.append(nav);nav.append(panelActions);panelActions.append(pause,language);
      setOpen(false,moveFocus);
    }else{
      setOpen(false);
      plugins.append(list);plugins.hidden=false;group.remove();shade.remove();
      toggle.remove();row.insertBefore(nav,tools);tools.prepend(language);tools.append(pause);panelActions.remove();
      nav.hidden=false;if(!originalID)nav.removeAttribute('id');
      rail.removeAttribute('data-compact');
      document.documentElement.removeAttribute('data-mobile-panel');
      if(moveFocus)plugins.querySelector('summary').focus({preventScroll:true});
    }
  }
  shade.addEventListener('click',()=>setOpen(false));
  toggle.addEventListener('click',event=>setOpen(!isOpen(),event.detail===0));
  document.addEventListener('click',e=>{
    if(!isOpen()||toggle.contains(e.target))return;
    const link=e.target.closest('a');
    if(!nav.contains(e.target)||link)setOpen(false);
  });
  document.addEventListener('focusin',e=>{
    if(isOpen()&&!nav.contains(e.target)&&!toggle.contains(e.target))setOpen(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||!isOpen())return;
    e.preventDefault();
    setOpen(false,true)
  },true);
  window.addEventListener('pageshow',()=>setOpen(false));
  if(m.addEventListener)m.addEventListener('change',adapt);else m.addListener(adapt);
  adapt();
})();
