// The stock viewer uses +X for forward. YU7_Max.glb uses +Z and local X wheel axles.
export function installYU7(root) {
  const model = new root.constructor();
  model.name = "YU7_Max";
  model.rotation.y = Math.PI / 2;
  const wheels = new root.constructor();
  wheels.name = "Wheel";
  for (const obj of [...root.children]) {
    if (/^Wheel_(FL|FR|RL|RR)$/.test(obj.name)) wheels.add(obj);
    else model.add(obj);
  }
  if (wheels.children.length !== 4) throw Error("YU7 wheel hierarchy mismatch");
  model.add(wheels);
  root.add(model);
  root.updateMatrixWorld(true);
  const materials = root.meshData.materials;
  const get = name => Object.values(materials).find(m => m.name === name);
  const paint = get("BodyPaint");
  const light = get("Ice LED");
  if (!paint || !light) throw Error("YU7 materials unavailable: " + Object.keys(materials));
  Object.defineProperties(materials, {
    Car_body: {value:paint}, Car_ight: {value:light}
  });
  // Preserve screen UVs. Provide continuous side projections for the livery rasterizer.
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    // Repeatable data maps use linear sampling. The GLTF loader decodes the color maps.
    const material = mesh.material;
    if (material.normalMap || material.name === 'Saddle seam') {
      for (const tex of [material.map, material.normalMap, material.roughnessMap, material.metalnessMap]) {
        if (tex && tex.anisotropy < 4) {
          tex.anisotropy = 4;
          tex.needsUpdate = true;
        }
      }
    }
    const geo = mesh.geometry, p = geo.attributes.position;
    if (mesh.material === paint && !geo.attributes.uv) {
      const a = new Float32Array(p.count*2), v = root.position.clone();
      for (let i=0;i<p.count;i++) {
        v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
        a[2*i] = .5 + v.x/5.18;
        a[2*i+1] = .5 + Math.atan2(v.z, .92-v.y)/(2*Math.PI);
      }
      geo.setAttribute('uv',new p.constructor(a,2));
    }
    if (mesh.material.transparent) mesh.material.depthWrite = false;
  });
  return root;
}

export function dimensionsYU7(size) {
  const m = size.meshData.materials.size;
  if (!m?.map?.image) return;
  const tex=m.map.clone(), canvas=document.createElement("canvas");
  canvas.width=2048;canvas.height=168;
  const ctx=canvas.getContext("2d");
  ctx.scale(2,2);
  ctx.drawImage(m.map.image,0,0,1024,84);
  ctx.clearRect(0,54,380,30);
  ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold 20px Arial";
  ["1603","3000","4997","2000"].forEach((value,i)=>ctx.fillText(value+"mm",44+i*96,77,86));
  tex.image=canvas;tex.needsUpdate=true;m.map=tex;
}

// Bind the showroom's reflection shader first, then add soft studio fill for dark paint.
export function finishYU7(ne) {
  const paint = ne.sm_car.meshData.materials.Car_body;
  paint.roughness=.215;
  paint.metalness=.47;
  const compile=paint.onBeforeCompile;
  const skin={value:0};
  paint.onBeforeCompile=function(shader,renderer) {
    compile.call(this,shader,renderer);
    shader.uniforms.yu7Livery=skin;
    shader.fragmentShader='uniform float yu7Livery;\n'+shader.fragmentShader
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec2 paintUv=vUv;
          if(yu7Livery>.5){
            // Original wraps have independent left/right mirrored islands for each door.
            float x=vWorldPosition.x;
            float h=clamp(vWorldPosition.y*.88,.34,1.05);
            float align=(1.-smoothstep(.17,.59,-x))*(1.-step(1.5,yu7Livery));
            vec2 aft=vec2(.30*h-.074+.016*align, .30-.277*x+.008*align);
            vec2 front=vec2(.30*h+.533, .918-.293*x);
            if(x>1.) front.x-=.046*smoothstep(1.,1.25,x);
            paintUv=clamp(x<-.17?aft:front,vec2(.01),vec2(.99));
          }
          vec4 wrap=texture2D(map,paintUv);
          if(yu7Livery>.5){
            float side=smoothstep(.70,.934,abs(vWorldPosition.z));
            float shoulder=1.-smoothstep(.94,1.095,vWorldPosition.y);
            float doors=1.-smoothstep(1.05,1.90,abs(vWorldPosition.x));
            vec3 base=yu7Livery>1.5?vec3(.036,.032,.09):vec3(.092,.245,.40);
            wrap=vec4(mix(base,wrap.rgb,side*shoulder*doors),1.);
          }
          diffuseColor*=wrap;
        #endif
      `)
      .replace('#include <output_fragment>', `
        vec3 Nw=inverseTransformDirection(normal,viewMatrix);
        vec3 Vw=normalize(cameraPosition-vWorldPosition);
        vec3 refl=reflect(-Vw,Nw);
        float edge=pow(1.-max(0.,dot(Nw,Vw)),3.);
        float upper=exp(-pow(abs(refl.y-.36)*6.0,2.));
        float lower=exp(-pow(abs(refl.y+.33)*8.0,2.));
        float fill=.24+.16*max(Nw.y,0.)+.12*abs(Nw.x);
        outgoingLight+=diffuseColor.rgb*(fill+upper*.48+lower*.16)
          + vec3(.77,.87,1.)*(upper*.031+lower*.014+edge*.045);
        #include <output_fragment>
      `);
  };
  paint.customProgramCacheKey=()=>"yu7-paint-2";
  ne.sm_car.traverse(obj=>{
    if(obj.material!==paint)return;
    obj.onBeforeRender=()=>{
      skin.value=paint.map===ne.ut_car_body_t_gm.value?1:(paint.map===ne.ut_car_body_t_cat.value?2:0);
    };
  });
}

