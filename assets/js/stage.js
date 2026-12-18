const GLY={"t": [".#...", ".#...", "####.", ".#...", ".#...", ".#..#", "..##.", ".....", "....."], "r": [".....", ".....", "#.##.", "##..#", "#....", "#....", "#....", ".....", "....."], "i": ["..#..", ".....", ".##..", "..#..", "..#..", "..#..", ".###.", ".....", "....."], "p": [".....", ".....", "####.", "#...#", "#...#", "#...#", "####.", "#....", "#...."], "e": [".....", ".....", ".###.", "#...#", "#####", "#....", ".###.", ".....", "....."]};

// ko / en: same page, words swap in place (remembers the choice like the flipper pages)
function setLang(l){window.__lang=l;document.documentElement.lang=l;
  document.querySelectorAll('[data-en]').forEach(e=>{if(e.dataset.ko==null)e.dataset.ko=e.textContent;e.textContent=l==='en'?e.dataset.en:e.dataset.ko;});
  document.querySelectorAll('[data-href-en]').forEach(e=>{if(e.dataset.hrefKo==null)e.dataset.hrefKo=e.getAttribute('href');e.setAttribute('href',l==='en'?e.dataset.hrefEn:e.dataset.hrefKo);});
  document.querySelectorAll('[data-en-label]').forEach(e=>{if(e.dataset.koLabel==null)e.dataset.koLabel=e.getAttribute('aria-label');e.setAttribute('aria-label',l==='en'?e.dataset.enLabel:e.dataset.koLabel);});
  try{localStorage.setItem('lang',l);}catch(e){} }
setLang(document.documentElement.lang);

// colour sets: paper, surface, ink, muted, line, dot, accent
const GLOW={'백라이트':1,'백라이트-밤':1};
const TONES={
  '지금':['#faf6ee','#fffdf8','#16140f','#6b665c','#e7e1d4','#cbc5b8','#ff3b2b'],
  '백라이트':['#eef3f7','#f8fbfd','#0b2a6f','#566785','#d6e0ea','#bccad8','#36b4ff'],
  '백라이트-밤':['#071226','#0e1e3d','#eef5fc','#8aa2c8','#1e355e','#284578','#36b4ff']};
window.__tint=[];
function setTone(name){const v=TONES[name]||TONES['백라이트'],st=document.documentElement.style,isNight=name==='백라이트-밤';
  ['--paper','--surface','--ink','--muted','--line','--dot','--accent'].forEach((k,i)=>st.setProperty(k,v[i]));
  st.setProperty('--link',isNight?'#5ac3ff':'#1f5fd6');
  st.setProperty('--sbg',isNight?'radial-gradient(130% 70% at 50% 100%,#0d2147 0%,#08152e 48%,#040b18 100%)':(GLOW[name]?'radial-gradient(130% 70% at 50% 100%,#f6f9fb 0%,#e9f0f6 45%,#d6e3f2 100%)':'var(--paper)'));
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',v[0]);
  window.__glow=GLOW[name]||0;if(window.__glow){document.documentElement.dataset.glow='';st.setProperty('--lcd-glow','#36b4ff');st.setProperty('--glow-ink',isNight?'#5ac3ff':'#1f5fd6');}else delete document.documentElement.dataset.glow;
  for(const f of window.__tint)f();
}
function applyTheme(night){
  if(night)document.documentElement.dataset.theme='night';else delete document.documentElement.dataset.theme;
  setTone(night?'백라이트-밤':'백라이트');
}


// Some in-app browsers resize even svh and lvh as their toolbars slide.
// Measure both once per phone layout, before the first WebGL allocation.
// Leave native scrolling, the sticky caption and desktop resizing alone.
function keepSceneSizes(){
  const touch=matchMedia('(pointer: coarse)');
  const home=document.body;
  let width=0,height=0;
  function measure(){
    const w=innerWidth,h=innerHeight;
    if(!w||!h)return;
    // A change in width or a large height change indicates a new layout
    // (rotation or split screen). Two toolbars can take over 100 CSS pixels.
    if(w===width&&Math.abs(h-height)<Math.max(160,height*.25))return;
    width=w;height=h;
    home.style.removeProperty('--screen');
    home.style.removeProperty('--short-screen');
    if(!touch.matches)return;
    // Read both CSS lengths in a single layout pass.
    const ruler=document.createElement('div');
    ruler.style.cssText='position:fixed;visibility:hidden;pointer-events:none;width:var(--short-screen);height:var(--screen)';
    home.append(ruler);
    const box=ruler.getBoundingClientRect();
    ruler.remove();
    if(box.width&&box.height){
      home.style.setProperty('--screen',box.height+'px');
      home.style.setProperty('--short-screen',box.width+'px');
    }
  }
  measure();
  addEventListener('resize',measure,{passive:true});
  touch.addEventListener?.('change',()=>{width=0;measure()});
}

function staticStage(){
  document.getElementById('stage').classList.add('static-stage');
  document.getElementById('hint').hidden=false;
  document.getElementById('gl').classList.remove('on');
  document.querySelector('.catsec').hidden=true;
}
addEventListener('DOMContentLoaded',()=>{
  keepSceneSizes();
  if(window.THREE&&typeof makeFlipper==='function')start();
  else staticStage();
});
function start(){
const T=THREE,cv=document.getElementById('gl');
let reduce=document.documentElement.classList.contains('still');
let renderer;try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}catch(e){staticStage();return;}
let PR=1, pixelWidth=0, pixelHeight=0;
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,1,600);

// one flat grid of dots (pitch 1); the tripper logo cells sit on the same grid
const GX=151,GZ=91,N=GX*GZ;
const pos=new Float32Array(N*3),lit=new Float32Array(N),wav=new Float32Array(N),cel=new Float32Array(N);
const word='tripper',wc=word.length*6-1,lx0=-Math.floor(wc/2),lz0=-4-6;
const GF=Object.assign({},GLY,{f:['..##.','.#...','####.','.#...','.#...','.#...','.#...','.....','.....'],l:['.##..','..#..','..#..','..#..','..#..','..#..','.###.','.....','.....']});
const logo=new Set(),cell=new Set(),logo2=new Set();{let gx=lx0;for(let n=0;n<word.length;n++){const g=GLY[word[n]],g2=GF['flipper'[n]];for(let r=0;r<9;r++)for(let c=0;c<5;c++){cell.add((gx+c)+','+(lz0+r));if(g[r][c]==='#')logo.add((gx+c)+','+(lz0+r));if(g2[r][c]==='#')logo2.add((gx+c)+','+(lz0+r));}gx+=6;}}
// a sample waveform drawn across the field (stage 2)
const amp=x=>{const u=(x+90)/180;const env=Math.exp(-((u*6)%1)*2.6)*(.6+.4*Math.sin(u*13+1))+.06*Math.sin(u*97);return Math.max(.4,Math.abs(env)*13);};
let k=0;for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const x=i-(GX-1)/2,z=j-(GZ-1)/2;pos[k*3]=x;pos[k*3+1]=0;pos[k*3+2]=z;
  lit[k]=logo.has(x+','+z)?1:0;cel[k]=cell.has(x+','+z)?1:0;wav[k]=logo2.has(x+','+z)?1:0;k++;}
const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));
geo.setAttribute('aLit',new T.BufferAttribute(lit,1));geo.setAttribute('aWav',new T.BufferAttribute(wav,1));geo.setAttribute('aCell',new T.BufferAttribute(cel,1));
const U={uT:{value:0},uS:{value:0},uC:{value:0},uLz:{value:lz0},uIn:{value:0},uPR:{value:PR},uF:{value:1},uBL:{value:0},uOn:{value:0},uM:{value:new T.Vector2(999,999)},
  cDot:{value:new T.Color()},cInk:{value:new T.Color()},cAcc:{value:new T.Color()},cBg:{value:new T.Color()}};
function colours(){
  const night=document.documentElement.dataset.theme==='night';
  U.cDot.value.set(night?'#eff7ff':css('--dot'));
  U.uFloor.value=night ? .38 : .85;
  U.cInk.value.set(css('--ink'));U.cAcc.value.set(css('--accent'));U.cBg.value.set(css('--paper'));
}
U.uFloor={value:.85};
colours();window.__tint.push(colours);window.__tint.push(()=>{U.uBL.value=window.__glow||0;lightAt=-1;});U.uBL.value=window.__glow||0;let lightAt=-1;
const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
vertexShader:`
uniform float uT,uS,uC,uIn,uPR,uLz,uF,uBL,uOn;uniform vec2 uM;attribute float aLit,aWav,aCell;
varying float vLit,vFog,vHi,vMark,vGhost,vX;
float waves(vec2 p,float t){
  return .95*sin(p.x*.11+t*.55)+.75*sin(p.y*.17-t*.42+p.x*.03)+.5*sin((p.x+p.y)*.065+t*.31)+.25*sin(length(p-vec2(40.,-20.))*.22-t*.9);}
void main(){
  vec3 p=position;
  float calm=smoothstep(10.,26.,length(vec2(p.x*.55,(p.z+6.)*1.6)));     // keep the logo readable
  float h=waves(p.xz,uT)*mix(.18,1.,calm);
  float d=distance(p.xz,uM);h+=1.1*exp(-d*d/40.)*sin(d*.7-uT*5.);          // cursor ripple
  float l=0.;
  p.y=h*uIn+(1.-uIn)*(-6.+sin(p.x*.2)*2.);
  // logo dots peel off the wave and stand up
  float row=p.z-uLz;
  float st=smoothstep(0.,1.,clamp(uIn*1.6-(p.x+30.)/90.,0.,1.));
  float down=smoothstep(0.,1.,clamp(uS*1.6-(p.x+21.)/70.,0.,1.));     // the logo sinks back into the wave, left to right
  float up=aCell*st*(1.-down);
  float lw=aLit;
  vec3 stand=vec3(p.x,(8.-row)*1.1+3.2+.25*sin(uT*1.4+p.x*.25),2.);
  p=mix(p,stand,up);
  vMark=0.;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  float sz=mix(.42,.82,l)+.06*h;sz=mix(sz,2.5,up);sz*=1.+up*lw*uBL*uOn*.9;   // a lit LCD dot gets a soft halo
  gl_PointSize=sz*uPR*(320./-mv.z);
  vX=p.x;vLit=up*lw;vGhost=up*(1.-lw);vHi=clamp(h*.35,0.,1.);vFog=1.-smoothstep(40.*uF,150.*uF,-mv.z);
}`,
fragmentShader:`
uniform vec3 cDot,cInk,cAcc,cBg;uniform float uBL,uOn,uT,uFloor;varying float vLit,vFog,vHi,vMark,vGhost,vX;
// backlight hue drifts slowly within the blues (cyan to deep blue), spread across the logo
vec3 glowCol(float x,float t){float h=mix(.66,.52,.5+.5*sin(t*.16-x*.035));
  vec3 c=clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return mix(vec3(1.),c,.72);}
void main(){
  vec2 q=gl_PointCoord-.5;float r=length(q);if(r>.5)discard;
  float a=1.-smoothstep(.38,.5,r);
  float g=vLit*uBL*uOn;
  if(g>0.){float core=1.-smoothstep(.29,.36,r),halo=pow(1.-r*2.,1.6)*.6;
    vec3 lc=mix(glowCol(vX,uT),vec3(1.),.45*(1.-smoothstep(0.,.26,r)));
    gl_FragColor=vec4(mix(cInk,lc,g),max(core,halo*g)*max(vFog,1.));return;}
  vec3 c=mix(mix(cDot*(1.-vHi*.12),cInk,vLit),cAcc,vMark);
  c=mix(c,mix(cBg,cInk,.13),vGhost);
  gl_FragColor=vec4(c,a*max(vFog,max(vLit,vGhost))*mix(mix(uFloor,.85,vGhost),1.,vLit));
}`});
const field=new T.Points(geo,mat);scene.add(field);


// the one accent: a small red marker that floats over the logo (mixtape sparkle)
const spark=new T.Mesh(new T.OctahedronGeometry(.7,0),new T.MeshBasicMaterial({color:new T.Color(css('--accent'))}));
spark.position.set(lx0+wc+2.5,13,2);
// far background for the backlight tone: frosted towers standing in haze and slow rising light grains (a nod to the console's start screen)
const bg=(()=>{const g=new T.Group();scene.add(g);
  const ac=document.createElement('canvas');ac.width=4;ac.height=64;const ax=ac.getContext('2d'),gr=ax.createLinearGradient(0,0,0,64);
  gr.addColorStop(0,'#000');gr.addColorStop(.35,'#fff');gr.addColorStop(1,'#000');ax.fillStyle=gr;ax.fillRect(0,0,4,64);const am=new T.CanvasTexture(ac);
  const tm=new T.MeshBasicMaterial({color:0x8fb4e8,transparent:true,opacity:.16,alphaMap:am,depthWrite:false});
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const towers=[];
  for(let i=0;i<26;i++){const w=2+rnd()*5,h=24+rnd()*70,m=new T.Mesh(new T.BoxGeometry(w,h,w),tm);
    m.position.set((rnd()-.5)*300,h/2-14,-110-rnd()*120);m.userData={h,ph:rnd()*6.3,sp:.15+rnd()*.25};g.add(m);towers.push(m);}
  const PN=320,pp=new Float32Array(PN*3);for(let i=0;i<PN;i++){pp[i*3]=(rnd()-.5)*260;pp[i*3+1]=rnd()*80-10;pp[i*3+2]=-30-rnd()*170;}
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));
  const pm=new T.PointsMaterial({color:0x6aa8ff,size:.9,transparent:true,opacity:.55,depthWrite:false});g.add(new T.Points(pg,pm));
  return{update(t,h,s){g.visible=U.uBL.value>0;if(!g.visible)return;const on=U.uOn.value;
    tm.color.setHSL(h,.55,.72);pm.color.setHSL(h,.8,.62);tm.opacity=.16*on;pm.opacity=.55*on;
    for(const m of towers){const u=m.userData;m.position.y=u.h/2-14+Math.sin(t*u.sp+u.ph)*3;}
    if(!reduce){const a=pg.attributes.position.array;for(let i=0;i<PN;i++){a[i*3+1]+=.025;if(a[i*3+1]>70)a[i*3+1]=-10;}pg.attributes.position.needsUpdate=true;}}};})();scene.add(spark);window.__tint.push(()=>spark.material.color.set(css('--accent')));

const stage=document.getElementById('stage'),sticky=cv.closest('.sticky');
const cap=document.getElementById('cap'),steps=[...document.querySelectorAll('.steps i')];
let travel=1, stageTop=0;
function size(){
  // The sheet travels by a stable distance even when the address bar changes height.
  travel=Math.max(1,stage.offsetHeight-sticky.offsetHeight);
  stageTop=stage.getBoundingClientRect().top+scrollY;
  const w=cv.clientWidth,h=cv.clientHeight;
  if(!w||!h)return;
  const density=Math.min(devicePixelRatio||1,1.75,Math.max(1,Math.sqrt(2800000/(w*h))));
  if(w===pixelWidth&&h===pixelHeight&&PR===density)return;
  PR=density;pixelWidth=w;pixelHeight=h;
  renderer.setDrawingBufferSize(w,h,PR);
  cam.aspect=w/h;
  cam.fov=cam.aspect<1?32+(1-cam.aspect)*30:32;cam.updateProjectionMatrix();
  U.uPR.value=PR*(h/800)*(.287/Math.tan(cam.fov*Math.PI/360));
}
size();
const CAPS=window.__lang==='ko'?
  [['tripper','스크롤해서 flipper 보기'],['flipper','모두를 위한 샘플러 · 0.9.0 Beta']]:
  [['tripper','Scroll to see flipper'],['flipper','Sampler · 0.9.0 Beta']];
let capIdx=-1,mx=0,my=0,tmx=0,tmy=0;
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3(),nd=new T.Vector2();
cv.addEventListener('pointermove',e=>{if(reduce||e.pointerType==='touch')return;const rect=cv.getBoundingClientRect();
  tmx=(e.clientX-rect.left)/rect.width*2-1;tmy=(e.clientY-rect.top)/rect.height*2-1;
  nd.set(tmx,-tmy);ray.setFromCamera(nd,cam);if(ray.ray.intersectPlane(plane,hit))U.uM.value.set(hit.x,hit.z);});
const sm=x=>x*x*(3-2*x),cl=x=>Math.max(0,Math.min(1,x));
let elapsed=0,shown=false;
// Assemble the physical sampler from the same dot field as the wordmark.
const FL={y:10,z:6},flip=new T.Group();
flip.position.set(0,FL.y,FL.z);scene.add(flip);
const hemi=new T.HemisphereLight(0xe8efff,0x8794af,1.55);
const key=new T.DirectionalLight(0xfffaf0,2.1),rim=new T.DirectionalLight(0xaccaff,1.55);
key.position.set(-23,45,42);rim.position.set(47,20,-12);scene.add(hemi,key,rim);
const parts={ready:false};
function syncLights(){
 const night=document.documentElement.dataset.theme==='night';
 hemi.intensity=night?1.35:1.65;key.intensity=night?1.85:2.24;rim.intensity=night?2.3:1.6;
 if(parts.ready)parts.theme(night);
}
window.__tint.push(syncLights);
const cut=new T.Plane();renderer.localClippingEnabled=true;
makeFlipper(T,flip).then(device=>{
  device.model.traverse(o=>{if(o.material)o.material.clippingPlanes=[cut]});
  const SW=128,SH=82,NN=SW*SH;
  const pp=new Float32Array(NN*3),pf=new Float32Array(NN*3),pc=new Float32Array(NN*3),pd=new Float32Array(NN);
  for(let j=0;j<SH;j++)for(let i=0;i<SW;i++){
    const k=j*SW+i,x=(i/SW-.5)*48,y=(.5-j/SH)*30.72;
    pp[k*3]=x;pp[k*3+1]=y;pp[k*3+2]=.05;
    pf[k*3]=x*1.6+(Math.random()-.5)*8;pf[k*3+1]=-FL.y+(Math.random()-.5)*1.5;pf[k*3+2]=-FL.z+(Math.random()-.5)*30;
    const pad=i>5&&i<59&&j>21&&j<76;
    const color=pad&&j%13===10?[[1,.84,.32],[.2,.95,.99],[.87,.6,1]][(i/13|0)%3]:
      pad&&i%13&&j%13||i>63&&i<122&&j>5&&j<34?[.12,.18,.32]:[.63,.77,.98];
    pc.set(color,k*3);pd[k]=(1-j/SH)*.5+Math.random()*.25;
  }
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(pp,3));dg.setAttribute('aFrom',new T.BufferAttribute(pf,3));
  dg.setAttribute('color',new T.BufferAttribute(pc,3));dg.setAttribute('aDelay',new T.BufferAttribute(pd,1));
  const DU={uA:{value:0},uO:{value:0},uT:U.uT,uPR:U.uPR};
  const dm=new T.ShaderMaterial({uniforms:DU,transparent:true,depthWrite:false,vertexColors:true,
  vertexShader:`uniform float uA,uO,uT,uPR;attribute vec3 aFrom;attribute float aDelay;varying vec3 vC;varying float vO;
  void main(){float a=smoothstep(0.,1.,clamp(uA*1.75-aDelay,0.,1.));
    vec3 p=mix(aFrom,position,a);p.z+=sin(3.14159*a)*6.;p.y+=sin(3.14159*a)*2.;
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    gl_PointSize=mix(.5,.42,a)*uPR*(320./-mv.z);vC=color;vO=uO*smoothstep(0.,.08,a+.02);}`,
  fragmentShader:`varying vec3 vC;varying float vO;void main(){vec2 q=gl_PointCoord-.5;if(length(q)>.5)discard;gl_FragColor=vec4(vC,vO);}`});
  const cloud=new T.Points(dg,dm);flip.add(cloud);
  Object.assign(parts,device,{ready:true,DU,cloud});syncLights();
  // Warm the materials before they enter the field of view.
  if(!reduce&&inView)renderer.compileAsync(flip,cam,scene).catch(()=>{});
  schedule();
}).catch(error=>{
  console.error('flipper model',error);
  staticStage();
  cap.firstElementChild.textContent='tripper';cap.lastElementChild.textContent=CAPS[1][1];
  inView=false;
});
// a 90 BPM eighth-note pattern of pad numbers, like a little flip of the loop
const SEQ=[1,5,3,5,9,5,3,12,1,5,3,5,14,6,2,16];
const press=[];for(let n=0;n<=16;n++)press.push(-9);
function hitPad(n,t){press[n]=t;}
function updateFlipper(t,prog){
  if(!parts.ready)return;
  const a=cl((prog-.18)/.39);           // dots fly up
  const solid=sm(cl((prog-.50)/.20));
  parts.DU.uA.value=a;parts.DU.uO.value=a>0?1-solid:0;
  parts.cloud.visible=solid<1&&a>0;
  parts.model.visible=solid>0;
  const tilt=sm(cl((prog-.55)/.39));
  flip.rotation.set(-.12-.29*tilt+my*.065,-.18+.51*tilt+mx*.095,-.04*tilt);
  cut.normal.set(0,1,0).applyQuaternion(flip.quaternion);
  cut.constant=34*solid-17-cut.normal.dot(flip.position);
  const playing=prog>.74&&!reduce;
  if(playing){
    const step=Math.floor(t*3);
    if(step!==updateFlipper.last){updateFlipper.last=step;hitPad(SEQ[step%16],t)}
  }
  parts.update(t,press,playing);
}
function padAt(e){
 if(!parts.ready||!parts.model.visible)return;
 const r=cv.getBoundingClientRect();
 nd.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
 ray.setFromCamera(nd,cam);
 return ray.intersectObjects(parts.hits,false)[0]?.object.userData.n;
}
cv.addEventListener('pointerdown',e=>{const n=padAt(e);if(n&&!reduce)hitPad(n,elapsed)});
cv.addEventListener('pointermove',e=>{if(!reduce&&e.pointerType!=='touch')cv.style.cursor=padAt(e)?'pointer':''});

// Let the browser own scrolling. The sticky canvas and the transition use
// the same box. No wheel handlers or snapping.
let request=0,lastTime=0,inView=true,progress=0,viewportY=scrollY;
const hiddenForModel=[];
function schedule(){
  if(!request&&inView&&!document.hidden)request=requestAnimationFrame(frame);
}
function frame(now){
  request=0;
  if(!inView||document.hidden)return;
  const dt=lastTime?Math.min(.05,(now-lastTime)/1000):0;
  lastTime=now;
  if(!reduce)elapsed+=dt;
  const t=reduce?0:elapsed;
  // Soften wheel steps on the model only. Never change the document's scroll position.
  const target=reduce?1:cl((viewportY-stageTop)/travel);
  if(!dt||reduce||Math.abs(target-progress)<.0005)progress=target;
  else progress+=(target-progress)*(1-Math.exp(-dt/.045));
  const prog=progress;
  const s=sm(cl((prog-.01)/.26));
  // Leave a small return margin so a finger resting at the transition
  // cannot switch the caption back and forth with each pixel of movement.
  const captionThreshold = capIdx === 1 ? .155 : .17;
  const ci = prog < captionThreshold ? 0 : 1;
  if(ci!==capIdx){
    capIdx=ci;
    cap.firstElementChild.textContent=CAPS[ci][0];
    cap.lastElementChild.textContent=CAPS[ci][1];
    steps.forEach((e,j)=>e.classList.toggle('on',j===ci));
  }
  const damping=1-Math.exp(-2.45*dt);
  mx=reduce?0:mx+(tmx-mx)*damping;my=reduce?0:my+(tmy-my)*damping;
  U.uT.value=reduce?0:t;
  U.uOn.value=U.uBL.value?1:0;   // backlight is simply on (no switch-on flicker)
  U.uS.value=s;U.uIn.value=reduce?1:sm(cl(t/.9));
  // camera: low and slanted like the mixtape, rising to look down on the waveform
  const tf=Math.tan(cam.fov*Math.PI/360),kz=Math.max(1,.43/(tf*cam.aspect)),go=sm(cl((prog-.15)/.59));
  const dF=Math.max(89*.287/tf,30/(tf*cam.aspect)+6);U.uF.value=kz*(1-go)+go*Math.max(1,dF/84);           // distance that fits the whole plug-in with room for the caption
  cam.position.set((mx*6+Math.sin(t*.1)*2)*(1-go)+mx*1.2*go,(15-my*3+(kz-1)*9)*kz*(1-go)+go*(FL.y-2-my*2),70*kz*(1-go)+go*(FL.z+dF));
  cam.lookAt(mx*2*(1-go),(6-(kz-1)*5)*(1-go)+go*FL.y,-6+go*(FL.z+6));
  updateFlipper(t,prog);
  if(U.uBL.value){const h=.66+(.52-.66)*(.5+.5*Math.sin(t*.16-spark.position.x*.035));spark.material.color.setHSL(h,.85,.6);bg.update(t,h,s);}else bg.update(t,0,0);
  spark.rotation.y=t*.8;spark.rotation.x=t*.3;spark.position.y=13+Math.sin(t*1.3)*.6+(1-U.uIn.value)*-14;spark.scale.setScalar(Math.max(0,1-s));
  // the plug-in is drawn in its own pass over the finished scene, so the wave never shows through a corner that dips below it
  const fv=parts.ready&&prog>.18;flip.visible=false;renderer.render(scene,cam);
  if(fv){flip.visible=true;const hide=hiddenForModel;hide.length=0;scene.children.forEach(o=>{if(o!==flip&&o.visible&&!o.isLight){o.visible=false;hide.push(o);}});
    renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true;hide.forEach(o=>o.visible=true);}
  if(!shown&&(!reduce||parts.ready)){shown=true;cv.classList.add('on');document.getElementById('hint').hidden=true;}
  if(!reduce)schedule();
}
new IntersectionObserver(entries=>{
  inView=entries[entries.length-1].isIntersecting&&!stage.classList.contains('static-stage');
  lastTime=0;schedule();
}).observe(cv);
const sizing=new ResizeObserver(()=>{size();schedule()});
sizing.observe(cv);
sizing.observe(stage);
sizing.observe(sticky);
document.addEventListener('visibilitychange',()=>{lastTime=0;schedule()});
// Changing the motion setting collapses the pinned area. Keep the same
// subject in view while toggling, and leave scroll anchoring to the browser below it.
let resumePosition=0;
document.addEventListener('motionchange',()=>{
  const paused=document.documentElement.classList.contains('still');
  if(paused===reduce)return;
  const here=viewportY-stageTop;
  if(paused){
    resumePosition=here>0&&here<=travel ? here/travel : 0;
    if(resumePosition)scrollTo({top:stageTop,behavior:'instant'});
  }else if(resumePosition&&Math.abs(here)<1){
    size();
    scrollTo({top:stageTop+resumePosition*travel,behavior:'instant'});
  }
  reduce=paused;
  if(reduce){cv.style.cursor='';press.fill(-9)}
  if(shown)elapsed=Math.max(elapsed,.9);
  lastTime=0;schedule()
});
window.__tint.push(schedule);
addEventListener('scroll',()=>{viewportY=scrollY;if(!reduce)schedule()},{passive:true});
schedule();
}



const catSource=document.currentScript.dataset.cat;
addEventListener('DOMContentLoaded',()=>{
 const section=document.querySelector('.catsec');
 if(!window.THREE||section.hidden){section.hidden=true;return}
 // Avoid creating two WebGL contexts on the first frame.
 const nearby=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting))return;
   nearby.disconnect();
   const data=document.createElement('script');
   data.src=catSource;
   data.onload=()=>{
     if(window.tripperVoxels&&window.makeTripper)catScene();
     else section.hidden=true;
   };
   data.onerror=()=>{section.hidden=true};
   document.head.append(data);
 },{rootMargin:'360px 0px'});
 nearby.observe(section);
});
function catScene(){
const T=THREE,cv=document.getElementById('catgl');
let reduce=document.documentElement.classList.contains('still');
let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}catch(e){cv.closest(".catsec").hidden=true;return;}
const PRx=Math.min(devicePixelRatio||1,2);R.setPixelRatio(PRx);
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,1,500);
const H=window.tripperVoxels.H;
const {cat,colorize,resize}=makeTripper(T,window.tripperVoxels,PRx);
scene.add(cat);
// soft shadow on the planet
const sc=document.createElement('canvas');sc.width=sc.height=128;const sg=sc.getContext('2d');const gr=sg.createRadialGradient(64,64,0,64,64,64);
gr.addColorStop(0,'rgba(40,30,20,.30)');gr.addColorStop(.6,'rgba(40,30,20,.10)');gr.addColorStop(1,'rgba(40,30,20,0)');sg.fillStyle=gr;sg.fillRect(0,0,128,128);
const shadow=new T.Mesh(new T.PlaneGeometry(46,30),new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.15,0);scene.add(shadow);
// a little planet of dots under the feet
const PR=34,PN=2600,pp=new Float32Array(PN*3);
for(let i=0;i<PN;i++){const y=1-2*(i+.5)/PN,r=Math.sqrt(1-y*y),a=i*2.39996;pp[i*3]=Math.cos(a)*r*PR;pp[i*3+1]=y*PR-PR;pp[i*3+2]=Math.sin(a)*r*PR;}
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));
const planet=new T.Points(pg,new T.PointsMaterial({color:new T.Color(css('--dot')),size:.9,sizeAttenuation:true}));
scene.add(planet);
// around it: a sky of blue grains drifting up, and two tilted rings of lit dots circling the planet
const GL=`vec3 glowCol(float t,float k){float h=mix(.66,.52,.5+.5*sin(t*.16-k*.035));return mix(vec3(1.),clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.),.72);}`;
const BU={uPR:{value:PRx},uT:{value:0}};
const SN=900,sp=new Float32Array(SN*3),sr=new Float32Array(SN);
for(let i=0;i<SN;i++){sp[i*3]=(Math.random()-.5)*520;sp[i*3+1]=Math.random()*260-60;sp[i*3+2]=-60-Math.random()*220;sr[i]=Math.random();}
const sgeo=new T.BufferGeometry();sgeo.setAttribute('position',new T.BufferAttribute(sp,3));sgeo.setAttribute('aR',new T.BufferAttribute(sr,1));
const sky=new T.Points(sgeo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:BU,
  vertexShader:`uniform float uPR,uT;attribute float aR;varying float vA,vX;void main(){vec3 p=position;p.y=mod(p.y+60.+uT*(2.+aR*4.),260.)-60.;
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPR*(1.6+aR*2.4)*(260./-mv.z);
    vA=(.35+.65*(.5+.5*sin(uT*(1.+aR*2.)+aR*40.)))*smoothstep(-60.,-20.,p.y)*smoothstep(200.,140.,p.y);vX=p.x;}`,
  fragmentShader:GL+`uniform float uT;varying float vA,vX;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;
    gl_FragColor=vec4(glowCol(uT,vX),vA*(smoothstep(.5,.15,r)*.55+smoothstep(.2,0.,r)*.45));}`}));
sky.renderOrder=-2;scene.add(sky);
const rings=new T.Group();scene.add(rings);
[[62,.42,.2,260],[78,-.3,-.35,320]].forEach(([rad,tx,tz,cnt],k)=>{const a=new Float32Array(cnt*3);
  for(let i=0;i<cnt;i++){const t=i/cnt*Math.PI*2;a[i*3]=Math.cos(t)*rad;a[i*3+2]=Math.sin(t)*rad;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));
  const ring=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:BU,
    vertexShader:`uniform float uPR;varying float vK;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPR*2.2*(260./-mv.z);vK=position.x+position.z;}`,
    fragmentShader:GL+`uniform float uT;varying float vK;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;
      float run=.35+.65*pow(.5+.5*sin(vK*.06-uT*1.6+${k}.*2.),6.);gl_FragColor=vec4(glowCol(uT,vK),.5*run*smoothstep(.5,.2,r));}`}));
  ring.rotation.set(tx,0,tz);ring.position.y=H*.42;ring.userData.s=k?-.12:.18;rings.add(ring);});
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;resize(h);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  const d=Math.max(215,150/cam.aspect);cam.position.set(0,H*.72,d);cam.lookAt(0,H*.45,0);}
new ResizeObserver(()=>{size();drawCat()}).observe(cv);size();
// turns slowly on its own; drag to turn by hand
function catTheme(){
  const night=document.documentElement.dataset.theme==='night';
  colorize(night);planet.material.color.set(night?'#4a74b8':css('--dot'));
}
window.__tint.push(catTheme);catTheme();
let ang=-.5,vel=0,drag=null,last=performance.now(),visible=false;
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:ang,t:performance.now()};cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(drag){drawCat();const na=drag.a+(e.clientX-drag.x)*.012;vel=reduce?0:(na-ang)*30;ang=na;}});
const end=()=>{drag=null;};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
let catFrame=0;
function drawCat(){
 if(!catFrame&&visible&&!document.hidden)catFrame=requestAnimationFrame(frame)
}
new IntersectionObserver(es=>{
 visible=es[es.length-1].isIntersecting;last=performance.now();drawCat()
}).observe(cv);
document.addEventListener('motionchange',()=>{
 reduce=document.documentElement.classList.contains('still');vel=0;drawCat()
});
document.addEventListener('visibilitychange',drawCat);
window.__tint.push(drawCat);

function frame(now){
  catFrame=0;if(!visible||document.hidden)return;

  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!drag){vel+=((reduce?0:.32)-vel)*Math.min(1,dt*1.5);ang+=vel*dt;}
  cat.rotation.y=ang;planet.rotation.y=ang*.35;BU.uT.value=reduce?0:now/1000;rings.children.forEach(r=>r.rotation.y+=r.userData.s*dt*(reduce?0:1));
  R.render(scene,cam);
  if(!reduce)drawCat();
}
}
