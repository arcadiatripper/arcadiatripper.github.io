// A 1000 x 640 faceplate. Coordinates describe tooling on the front, back at z < 0.
window.makeFlipper = async function(T,parent) {
 const images={};
 await Promise.all(Object.entries(window.stageArt).map(async ([key,src])=>{
  const im=new Image();im.src=src;await im.decode();images[key]=im;
 }));
 await document.fonts.ready;
 const model=new T.Group();parent.add(model);model.scale.setScalar(.048);
 const mat=(color,specular=0x292c34,shininess=36)=>new T.MeshPhongMaterial({color,specular,shininess});
 const flat=color=>new T.MeshBasicMaterial({color});
 const ink=mat(0x1e2230),rubber=mat(0x30343f,0x0e0f13),groove=mat(0x0b0e15,0x030406);
 const alloy=mat(0xa3abba,0x585a65,54),ceramic=mat(0xe4e7ec),casing=mat(0xc4c8d3);
 const chrome=mat(0x818997,0x858b97,65),panel=mat(0xffffff,0x151722),padMat=mat(0x393c49,0x191b21);
 const blue=mat(0x5064e6),scarlet=mat(0xff4b43),white=flat(0xf2f5fa);
 const colors=[0xf4d74d,0x43e1e3,0xdf9bff],leds=colors.map(flat);
 function mesh(p,g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x-500,320-y,z);p.add(o);return o
 }
 const cache=new Map();
 function bevel(w,h,d,r,b){
  const key=[w,h,d,r,b].join('/');
  if(cache.has(key))return cache.get(key);
  const X=w/2-b,Y=h/2-b,R=Math.min(X,Y,Math.max(.3,r-b)),s=new T.Shape();
  s.moveTo(-X+R,-Y);s.lineTo(X-R,-Y);s.absarc(X-R,-Y+R,R,-Math.PI/2,0);
  s.lineTo(X,Y-R);s.absarc(X-R,Y-R,R,0,Math.PI/2);
  s.lineTo(-X+R,Y);s.absarc(-X+R,Y-R,R,Math.PI/2,Math.PI);
  s.lineTo(-X,-Y+R);s.absarc(-X+R,-Y+R,R,Math.PI,Math.PI*1.5);
  const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:5,steps:1});
  g.translate(0,0,b-d);
  const uv=g.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)/w+.5,uv.getY(j)/h+.5);
  cache.set(key,g);return g;
 }
 function slab(x,y,z,w,h,d,r,b,m,p=model){return mesh(p,bevel(w,h,d,r,b),m,x,y,z)}
 function disc(x,y,z,r,h,m,segments=48){
  const g=new T.CylinderGeometry(r,r+.45,h,segments);g.rotateX(Math.PI/2);
  return mesh(model,g,m,x,y,z-h/2)
 }
 function ring(x,y,z,r,w,m,arc=2*Math.PI,start=0){
  const o=mesh(model,new T.TorusGeometry(r,w,6,64,arc),m,x,y,z);o.rotation.z=start;return o;
 }
 function surface(w,h,scale=2){
  const el=document.createElement('canvas');el.width=w*scale;el.height=h*scale;
  const c=el.getContext('2d');c.scale(scale,scale);
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return {c,map};
 }
 function text(c,s,x,y,size,col,align='center',family='Seed,Arial,sans-serif'){
  c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font='700 '+size+'px '+family;c.fillText(s,x,y)
 }
 function rect(c,x,y,w,h,r,col){
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=col;c.fill();
 }
 function sink(c,x,y,w,h,r,blur=8){
  c.save();c.shadowColor='#00061ba0';c.shadowBlur=blur*2;c.shadowOffsetY=blur*1.25;
  rect(c,x,y+1,w,h,r,'#ffffff8a');c.shadowColor='transparent';rect(c,x,y,w,h,r,'#111522');c.restore();
 }
 // Lower pan, gasket, aluminium rim and inset top shell.
 slab(500,320,-36,990,630,49,34,10,ink);
 slab(500,320,-31,998,638,11,31,3,groove);
 slab(500,320,-25,1000,640,9,31,2,chrome);
 slab(500,320,-1,1000,640,27,31,7,casing);
 slab(500,320,1,980,620,5,22,1.5,panel);
 for(const x of [98,902])for(const y of [63,577])disc(x,y,-79,36,17,groove);
 // A pair of recessed headphone sockets and ventilation cuts on the front edge.
 for(const x of [75,117]){
  for(const [r,z,m] of [[14,-5,groove],[11,-6,alloy],[7,-7,groove]]){
   const socket=disc(x,640+z,-51,r,4,m);socket.rotation.x=Math.PI/2;
  }
 }
 for(let i=0;i<20;i++)slab(700+i*10,635,-47,5,5,20,2,1,groove);
 const keys=[['CHOP',93,128,90,blue],['DRUM',198,128,90,ink],['FX',303,128,90,ink],['SHIFT',414,128,83,ceramic],
  ['AUTO',538,443,74,blue],['GRID',624,443,74,ink],['LAZY',710,443,74,ink],
  ['REC',538,546,74,scarlet],['STOP',624,546,74,ink],['PLAY',710,546,74,ceramic]];
 const knobs=['PITCH','SPEED','FILTER','VOLUME'];
 function plate(night){
  const {c,map}=surface(980,620);
  c.translate(-10,-10);
  const grad=c.createLinearGradient(200,0,590,700);
  (night?['#454e6b','#303751','#212638']:['#fcfaf6','#e4e6ed','#c8cdd7']).forEach((v,i)=>grad.addColorStop(i/2,v));
  c.fillStyle=grad;c.fillRect(0,0,1000,640);
  const color=night?'#f5f7ff':'#22273d',muted=night?'#b9c5dc':'#4d556b';
  c.drawImage(images[night?'night':'day'],43,29,173,60);
  text(c,'SAMPLER',243,54,16,color,'left');text(c,'0.9.0 Beta',243,73,12,muted,'left','monospace');
  for(let row=0;row<4;row++)for(let col=0;col<13;col++){
   const X=353+col*8,Y=48+row*8;
   rect(c,X,Y+1.4,4.2,4.2,2,'#ffffff85');rect(c,X,Y,4.2,4.2,2,'#141929');
  }
  for(const x of [30,970])for(const y of [30,610]){
   sink(c,x,y,13,13,7,2);rect(c,x,y,11,11,6,'#828797');
   c.save();c.translate(x,y);c.rotate(x+y);rect(c,0,0,8,2,1,'#2a3043');rect(c,0,0,2,8,1,'#2a3043');c.restore();
  }
  rect(c,473,320,1.4,552,.7,night?'#151828':'#a4a9b6');
  rect(c,474,320,1.3,552,.6,'#ffffff45');
  sink(c,250,384,420,425,17);
  sink(c,725,155,458,225,16,10);
  for(const [,x,y,w] of keys)sink(c,x,y,w+5,y===128?42:y===443?50:63,9);
  knobs.forEach((s,i)=>{
   const x=550+i*116;
   sink(c,x,338,71,71,36,12);
   for(let j=0;j<17;j++){
    const a=(.75+j*1.5/16)*Math.PI;
    const rad=j%4===0?4:2;
    rect(c,x+Math.cos(a)*44,338+Math.sin(a)*44,rad,rad,2,muted);
   }
   text(c,s,x,388,13,color)
  });
  sink(c,866,508,169,169,85,15);
  text(c,'DATA',866,610,12,muted);
  text(c,'SLICE',500,404,11,muted,'left');
  text(c,'TRANSPORT',500,496,11,muted,'left');
  for(let i=0;i<15;i++)rect(c,607+i*9.6,497,6,5,1,i>11?'#ff724e':i>7?'#ffda44':'#2abf9b');
  return map;
 }
 const plates=[plate(false),plate(true)];
 // Real beta 4 waveform, with a live playhead aligned to the slice boundaries.
 slab(725,155,8,452,220,12,15,4,ink);
 slab(725,155,10,440,208,6,11,2,groove);
 const lcd=surface(858,386,1),c=lcd.c;
 c.fillStyle='#080c1c';c.fillRect(0,0,858,386);
 text(c,'CHOP',22,37,29,'#9eafff','left');text(c,'dusty keys',150,37,27,'#f4f7ff','left');
 text(c,'90.0 BPM',835,37,27,'#ffffff','right','monospace');
 c.drawImage(images.screen,24,145,912,171,18,78,822,220);
 rect(c,90,342,141,48,7,'#455af5');
 text(c,'STRETCH',90,343,23,'white');text(c,'−2 st',199,344,24,'#a7dbff','left');
 text(c,'×0.750',345,344,24,'#a7dbff','left');text(c,'16 SLICES',831,343,24,'#ffffff','right','monospace');
 const glare=c.createLinearGradient(0,0,70,324);glare.addColorStop(0,'#90c7ff26');glare.addColorStop(1,'#90c7ff00');
 c.fillStyle=glare;c.fillRect(0,0,858,386);
 const glass=flat(0xffffff);glass.map=lcd.map;slab(725,155,11,429,193,2,7,.5,glass);
 const cursor=slab(520,152,11.6,1.8,109,1,0.8,.2,flat(0xff5564));
 function capText(s,x,y,z,w,h,color){
  const {c,map}=surface(w,h,3);
  if(s==='PLAY'){
   c.fillStyle='#1d2440';c.beginPath();c.moveTo(w/2-7,5);c.lineTo(w/2+9,h/2);c.lineTo(w/2-7,h-5);c.fill()
  }else if(s==='REC'||s==='STOP')rect(c,w/2,h/2,15,15,s==='REC'?8:1,'#fff');
  else text(c,s,w/2,h/2+1,14,color);
  const skin=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  return mesh(model,new T.PlaneGeometry(w,h),skin,x,y,z)
 }
 for(const [label,x,y,w,m] of keys){
  slab(x,y,13,w,y===128?36:y===443?44:57,21,7,3.5,m);
  capText(label,x,y,13.25,w-7,30,m===ceramic?'#222436':'#ffffff');
 }
 // Ribbed encoders, individual position marks and a two-piece weighted data wheel.
 function encoder(x,y,r,h,a,big){
  disc(x,y,5,r+6,7,groove);ring(x,y,6,r+5,1.55,chrome);
  if(!big)ring(x,y,7,r+5,1.9,flat(0x578fff),a+2.34,Math.PI/2-a);
  const steps=big?104:44;
  const g=new T.CylinderGeometry(r-1,r,h,steps*2,1,true);
  const pos=g.attributes.position;
  for(let k=1;k<pos.count;k+=2){const f=1-1.8/r;pos.setXYZ(k,pos.getX(k)*f,pos.getY(k),pos.getZ(k)*f)}
  g.computeVertexNormals();g.rotateX(Math.PI/2);mesh(model,g,rubber,x,y,h/2+6);
  disc(x,y,h+6,r-1,3,ink);ring(x,y,h+6,r-2,1.4,big?alloy:chrome);
  disc(x,y,h+7,r-4,3,big?chrome:rubber);
  if(big){
   ring(x,y,h+7,r-10,1.5,alloy);disc(x,y,h+8,r-13,3,ink);
   disc(x+24,y-22,h+9,18,3,groove);ring(x+24,y-22,h+9,17.5,1.1,chrome);
  }else{
   const m=slab(x+Math.sin(a)*r*.55,y-Math.cos(a)*r*.55,h+8,3.6,r*.67,2,1.8,.65,white);
   m.rotation.z=-a;
  }
 }
 knobs.forEach((_,i)=>encoder(550+i*116,338,29,34,[-.42,-.9,1.95,.74][i],false));
 encoder(866,508,73,27,0,true);
 // Four banks read bottom-left to top-right. Independent pad travel and LED light pipes.
 slab(250,384,2,417,422,6,16,2,groove);
 const pads=[],hits=[];
 for(let i=0;i<16;i++){
  const x=96.5+(i%4)*102.4,y=539-Math.floor(i/4)*103.5;
  const p=new T.Group();model.add(p);
  const top=padMat.clone(),hit=slab(x,y,15,95.5,96.5,22,10,4.5,top,p);
  hit.userData.n=i+1;hits.push(hit);
  const led=leds[i%3];slab(x,y-36,15.6,68,2.9,1.3,1.4,.4,led,p);
  const print=capText(String(i+1).padStart(2,'0'),x-26,y+24,15.25,35,23,'#d4d9e6');p.add(print);
  pads.push({p,top,light:new T.Color(colors[i%3])})
 }
 function theme(night){
  panel.map=plates[Number(night)];panel.needsUpdate=true;
  casing.color.set(night?0x2d3348:0xc7ccd7);
 }
 // Batch repeated stationary details by material to keep driver work bounded.
 const batches=new Map();
 for(const o of model.children)if(o.isMesh&&o!==cursor&&!o.material.map){
  if(!batches.has(o.material))batches.set(o.material,[]);
  batches.get(o.material).push(o);
 }
 for(const [m,objects] of batches){
  if(objects.length<2)continue;
  const attributes={position:[],normal:[]};
  for(const o of objects){
   o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   g.applyMatrix4(o.matrix);
   for(const key in attributes)attributes[key].push(g.attributes[key].array);
   model.remove(o);g.dispose()
  }
  const joined=new T.BufferGeometry();
  for(const key in attributes){
   const list=attributes[key],buffer=new Float32Array(list.reduce((n,a)=>n+a.length,0));
   let offset=0;for(const a of list){buffer.set(a,offset);offset+=a.length}
   joined.setAttribute(key,new T.BufferAttribute(buffer,3));
  }
  model.add(new T.Mesh(joined,m));
 }
 return {model,hits,theme,update(t,press,active){
  let latest=-Infinity,index=0;
  pads.forEach(({p,top,light},i)=>{
   const age=t-press[i+1];
   if(age>=0&&press[i+1]>latest){index=i;latest=press[i+1]}
   const k=age>=0?Math.max(0,1-age/.33):0;
   p.position.z=-6*k*k;
   top.emissive.copy(light).multiplyScalar(k*.61)
  });
  cursor.visible=active&&t-latest<.48;
  cursor.position.x=20+25.64*(index+Math.min(1,(t-latest)*3));
 }};
};
