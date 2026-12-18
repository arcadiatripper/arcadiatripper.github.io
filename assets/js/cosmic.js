// “Cosmic Cat” Tripper by 맛소금 (Deepsalt). Original dot model, no remeshing.
window.makeTripper = function (T, source, pixelRatio) {
  const v=source.v, count=v.length/4;
  const xyz=new Float32Array(3*count), rgb=new Float32Array(3*count);
  const swatches=new Uint8Array(count);
  // Palette-only retouch on the front surface. Keep the asymmetric visor
  // reflection, ear inserts, suit patch, tail and all of the original depths.
  function paint(x,y,z,ink){
    const u=Math.abs(x);
    if(z>=14 && y>=53 && y<=62 && u>=2 && u<=9){
      // Mirror the clean eye contour and fill the breaks along its lower edge.
      const rows=[ [5,6], [3,4,5,6,7], [3,7,8], [2,3,8,9],
        [2,8,9], [2,8,9], [2,8], [3,8], [3,7,8], [4,5,6,7] ];
      return rows[y-53].includes(u)?3:1;
    }
    if(z>=13 && y>=46 && y<=49 && u<=[4,8,10,8][y-46]){
      // The grille has indigo dividers, not gaps in the helmet.
      return u===0||u===5||u===8?1:2;
    }
    if(z===13 && y===40 && x===3)return 2;
    if(z===13 && y===42 && (x===2||x===3))return 2;
    if(z===10 && x===8 && y===27)return 3;
    return ink;
  }
  for(let i=0;i<count;i++){
    const x=v[i*4],y=v[i*4+1],z=v[i*4+2];
    xyz[i*3]=x;xyz[i*3+1]=y;xyz[i*3+2]=z-1;
    swatches[i]=paint(x,y,z,v[i*4+3]);
  }
  const cat=new T.Group(),geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
  const uniforms={ratio:{value:pixelRatio},height:{value:760}};
  // A depth-only pass hides dots on the opposite side of the hollow model.
  // Bias it back half a voxel so adjacent points keep their original spacing.
  const depthMaterial=new T.ShaderMaterial({uniforms,colorWrite:false,
    vertexShader:'uniform float ratio,height;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z-=.55;gl_Position=projectionMatrix*p;gl_PointSize=height*ratio*projectionMatrix[1][1]*.56/-p.z;}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});
  const depth=new T.Points(geometry,depthMaterial);
  depth.renderOrder=-1;
  const dots=new T.Points(geometry,new T.ShaderMaterial({
    uniforms,vertexColors:true,transparent:true,depthWrite:false,
    vertexShader:'uniform float ratio,height; varying vec3 col;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=ratio*max(1.45,clamp(height*.85,360.,650.)/-p.z);col=color;}',
    fragmentShader:'varying vec3 col;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(col,1.-smoothstep(.36,.5,r));}'
  }));
  cat.add(depth,dots);
  function colorize(night){
    // Display-space colours. The visor stays darker than the helmet at night.
    const palette=night?[0,0x697cfa,0xff5964,0xe3efff]:[0,0x172867,0xf6354c,0x95afd2];
    for(let i=0;i<count;i++){
      const c=palette[swatches[i]];
      rgb[i*3]=(c>>16)/255;rgb[i*3+1]=(c>>8&255)/255;rgb[i*3+2]=(c&255)/255;
    }
    geometry.attributes.color.needsUpdate=true;
  }
  return {cat,colorize,resize(h){uniforms.height.value=h}};
};
