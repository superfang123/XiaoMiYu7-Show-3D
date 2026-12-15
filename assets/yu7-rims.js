// YU7 rim configurator. Load once, keep the factory hubs and axle transforms.
const key = 'yu7.rim-choice.v1';
const styles = [['Fork','分叉 Y 辐'],['Blade','五辐风刃'],['Aero','八辐彩环']];
const palette = [
  ['钻切银','#e3e7ee'],['钛灰','#858c99'],['曜石黑','#31343e'],['香槟金','#dbb77b'],['落日橙','#ff793c'],['珊瑚粉','#fa8780'],
  ['柠檬黄','#ffd23b'],['青柠绿','#b0e847'],['翡翠绿','#16bd73'],['孔雀青','#088f87'],['冰川蓝','#36c9ff'],['海湾蓝','#1179d2'],
  ['雾霾蓝','#85aaee'],['丁香紫','#bd9bdd'],['电光紫','#a34bd4'],['玫瑰粉','#e7338d'],['赤焰红','#ff3433'],['酒红','#a03148']
];
let choice={style:'Fork',color:palette[0][1]};
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(styles.some(([s])=>s===saved?.style)&&/^#[0-9a-f]{6}$/i.test(saved.color)) choice=saved;
} catch {}
function rimIcon(style) {
  const count=style==='Aero'?8:5;
  const forms={
    Fork:'M-3 -6 L-5 -24 L-11 -32 L-8 -34 L0 -25 L8 -34 L11 -32 L5 -24 L3 -6 Z M-1 -10 L-2 -22 L2 -22 L1 -10 Z',
    Blade:'M-2 -6 L-5 -13 L-9 -33 L-1 -35 L4 -12 L2 -6Z',
    Aero:'M4 -24 A25 25 0 0 1 14 -20 L21 -27 A34 34 0 0 0 4 -34Z'
  };
  return `<svg viewBox="-45 -45 90 90" aria-hidden="true">
    <circle r="41" fill="#090a0c" stroke="#363940" stroke-width="6"/>
    <circle r="36" fill="#101218" stroke="#aaaeb7" stroke-width="1.5"/>
    <circle r="23" fill="#383c43" stroke="#5f6268"/><path d="M17 -10L22 -9Q26 0 22 9L17 10Z" fill="#e6a731"/>
    ${Array.from({length:count},(_,i)=>`<g transform="rotate(${i*360/count})"><path d="${forms[style]}" fill="currentColor" fill-rule="evenodd" stroke="#090a0d" stroke-width=".55"/>
    ${style==='Aero'?'<path d="M-2 -5L-3 -35H3L2 -5Z" fill="#16191e" stroke="#777e89" stroke-width=".8"/><path d="M6 -31L17 -27" stroke="#16191e" stroke-width="1.2"/>':''}</g>`).join('')}
    <circle r="7" fill="#0d1015" stroke="#838793"/><circle r="3" fill="#e1e4ea"/>
  </svg>`;
}

function mount(S) {
  const wheels=S.carSpeedUpdate._wheels.children;
  const opener=document.createElement('button');
  opener.id='yu7-rims';
  opener.type='button';
  opener.setAttribute('aria-haspopup','dialog');
  opener.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2"/><path d="M12 10V5M14 11.5l5-1.7M13.2 13.6l3 4.2M10.8 13.6l-3 4.2M10 11.5L5 9.8"/></svg>轮毂';
  const dialog=document.createElement('dialog');
  dialog.id='rim-dialog';
  dialog.setAttribute('aria-labelledby','rim-heading');
  dialog.innerHTML=`<div class="rim-head"><h2 id="rim-heading">轮毂选装</h2><button class="rim-close" aria-label="返回整车" autofocus>×</button></div>
    <div class="rim-styles" role="group" aria-label="轮毂款式">${styles.map(([id,label])=>`<button data-design="${id}">${rimIcon(id)}${label}</button>`).join('')}</div>
    <div class="rim-label"><span>饰面颜色</span><output></output></div>
    <div class="rim-colors" role="group" aria-label="饰面颜色">${palette.map(([label,hex])=>`<button aria-label="${label}" title="${label}" data-color="${hex}" style="--swatch:${hex}"></button>`).join('')}</div>
    <div class="rim-foot"><label><input type="color" aria-label="自定义轮毂颜色">自定义</label><button class="rim-reset">恢复默认</button><button class="rim-done">查看整车</button></div>
    <div class="rim-status" role="status"></div>`;
  document.body.append(opener,dialog);
  const $=sel=>dialog.querySelector(sel);
  const status=$('.rim-status'), input=$('input');
  let kit,loading;
  const originals=wheels.map(w=>w.children.filter(o=>['Piano black','Diamond cut','Graphite'].includes(o.material?.name)));
  function update(save=true) {
    dialog.style.setProperty('--metal',choice.color);
    input.value=choice.color;
    $('output').textContent=palette.find(([,c])=>c===choice.color)?.[0]||choice.color.toUpperCase();
    dialog.querySelectorAll('[data-design]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.design===choice.style));
    dialog.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.color===choice.color));
    if(!kit)return;
    const stock=choice.style===styles[0][0]&&choice.color===palette[0][1];
    for(const batch of originals)for(const o of batch)o.visible=stock;
    for(const {style,obj} of kit) {
      obj.visible=!stock && (style==='Base'||choice.style===style);
      if(obj.material.name==='WheelFinishAccent') {
        obj.material.color.set(choice.color);
        obj.material.emissive.copy(obj.material.color).multiplyScalar(.32);
      }
    }
    if(save)try {localStorage.setItem(key, JSON.stringify(choice));}catch{}
  }
  function loadKit(){
    if(loading)return;
    loading=true;
    status.textContent='正在加载轮毂…';
    S.viewer.loadAsset({url:'./1.0.1/mesh/YU7_Rims.glb'}).then(asset=>{
      const parts=[];
      asset.traverse(o=>{
        if(!o.isMesh)return;
        const match=/^Rim(Base|Fork|Blade|Aero)(Black|Edge|Inset|Accent)/.exec(o.name);
        if(!match)return;
        const [,style,finish]=match;
        const mat=o.material;
        mat.name='WheelFinish'+finish;
        mat.metalness=finish==='Accent' ? .58 : .66;
        mat.roughness=finish==='Accent' ? .24 : .28;
        // The optional meshes have the same axle-projected UVs as the factory wheels.
        // Share the stock maps so a rim change never downloads the machined finish twice.
        const alloy=originals[0].find(o=>o.material.name==='Diamond cut')?.material;
        if ((finish==='Accent'||finish==='Edge') && alloy?.normalMap && o.geometry.attributes.uv) {
          mat.normalMap=alloy.normalMap;
          mat.normalScale.copy(alloy.normalScale);
          mat.roughnessMap=alloy.roughnessMap;
          mat.metalnessMap=alloy.metalnessMap;
          mat.roughness=1;
          mat.metalness=finish==='Accent' ? .82 : .96;
          mat.needsUpdate=true;
        }
        // Softbox reflection moves across the face as the viewing angle changes.
        mat.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>', `
            vec3 rv=reflect(-normalize(vViewPosition),normal);
            float lightLine=rv.y+rv.x*.32;
            float box=exp(-pow(abs(lightLine-.06)*10.,2.));
            float edge=exp(-pow(abs(lightLine+.18)*18.,2.));
            float gloss=.4+.6*clamp(dot(diffuseColor.rgb,vec3(.7)),0.,1.);
            outgoingLight=outgoingLight*(.73+.41*smoothstep(-.28,.18,lightLine)+.65*box+.27*edge)
              +gloss*(.046*box+.017*edge+.007*max(0.,rv.y));
            #include <output_fragment>
          `);
        };
        mat.emissive.copy(mat.color).multiplyScalar(finish==='Black'?1.15:.25);
        parts.push({style,obj:o});
      });
      if(parts.length!==14||wheels.length!==4||originals.some(set=>set.length!==3))throw Error('Unexpected rim parts');
      kit=[];
      wheels.forEach((wheel,i)=>{
        for(const {style,obj} of parts){
          const copy=obj.clone();
          if(wheel.position.x<0)copy.rotateY(Math.PI);
          copy.layers.mask=originals[i][0].layers.mask;
          wheel.add(copy);
          kit.push({style,obj:copy});
        }

      });
      status.textContent='';
      update();
    }).catch(err=>{
      loading=false;
      console.error('YU7 wheel set',err);
      status.innerHTML='加载失败，<button>点击重试</button>';
      status.querySelector('button').onclick=loadKit;
    });
  }

  // Frame the real front wheel in the free space beside or above the panel.
  const orbit=S.carSpeedUpdate._springCameraOB, cam=S.viewer.camera;
  const pos=cam.position.clone(), quat=cam.quaternion.clone(), target=pos.clone();
  let saved, start, transition=0;
  const original=orbit.update;
  orbit.update=function(dt){
    if(saved){
      cam.position.copy(saved.p);cam.quaternion.copy(saved.q);
      cam.fov=saved.f;cam.updateProjectionMatrix();
      saved=null;
    }
    original.call(this,dt);
    if(!dialog.open && !transition)return;
    const t=Math.min(1,(performance.now()-start)/480);
    const ratio=matchMedia('(prefers-reduced-motion: reduce)').matches?1:t*t*(3-2*t);
    const mix=dialog.open?transition+(1-transition)*ratio:transition*(1-ratio);
    if(!dialog.open&&mix<=.0001){transition=0;return;}
    saved={p:pos.copy(cam.position),q:quat.copy(cam.quaternion),f:cam.fov};
    const rect=dialog.getBoundingClientRect(),bottom=matchMedia('(max-width:720px) and (orientation:portrait)').matches;
    const width=bottom?innerWidth:rect.left,height=bottom?rect.top:innerHeight;
    const scale=.78/(Math.max(80,Math.min(width,height))*.78);
    const rotated=cam.aspect>1 && innerWidth<innerHeight;
    const fov=32, dist=scale*(rotated?innerWidth:innerHeight)/(2*Math.tan(fov*Math.PI/360));
    const shift=(innerWidth-width)*scale*.5;
    target.set(1.50-shift*.963,.39-(innerHeight-height)*scale*.5,-.977-shift*.27);
    cam.position.set(target.x+dist*.27,target.y+dist*.075,target.z-dist*.96);
    cam.lookAt(target);
    if(rotated)cam.rotateZ(-Math.PI/2);
    cam.position.lerp(pos,1-mix);cam.quaternion.slerp(quat,1-mix);
    cam.fov=saved.f+(fov-saved.f)*mix;
    cam.updateProjectionMatrix();
  };
  let control;
  opener.onclick=()=>{
    loadKit();control=orbit.enableControlCamera;orbit.enableControlCamera=false;
    start=performance.now();transition=0;
    document.body.classList.add('rim-open');dialog.showModal();
  };
  dialog.onclose=()=>{
    const t=Math.min(1,(performance.now()-start)/480);
    transition=t*t*(3-2*t);start=performance.now();
    orbit.enableControlCamera=control;
    document.body.classList.remove('rim-open');
  };
  dialog.onclick=e=>{
    const b=e.target.closest('button');
    if(!b){
      const r=dialog.getBoundingClientRect();
      if(e.target===dialog && (e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom))dialog.close();
      return;
    }
    if(b.matches('.rim-done,.rim-close'))return dialog.close();
    if(b.dataset.design)choice.style=b.dataset.design;
    if(b.dataset.color)choice.color=b.dataset.color;
    if(b.matches('.rim-reset'))choice={style:'Fork',color:palette[0][1]};
    update();
  };
  input.oninput=()=>{choice.color=input.value;update();};
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  for(const evt of ['pointerdown','mousedown','touchstart','wheel'])dialog.addEventListener(evt,e=>e.stopPropagation());
  let animating=!!S.Ct.isInClickEffect;
  S.Ct.on(S.Ct.CLICKEFFECT,active=>{animating=!!active;sync();});
  function sync(){
    const menu=document.getElementById('su7-menu-btn');
    if(menu){
      const r=menu.getBoundingClientRect();
      opener.style.cssText='left:'+(r.right+10)+'px;top:'+r.top+'px;height:'+r.height+'px';
    }
    opener.hidden=animating||window.__SU7_UI.getActiveModel()!=='su7'||![2,3].includes(S.Ct.currentShowingState)
      ||document.body.matches('.su7-fpv-mode,.su7-photo-mode,.su7-we-hideui,.su7-we-timemode')||!!document.querySelector('#su7-sidebar.open');
    if(opener.hidden&&dialog.open)dialog.close();
  }
  update(false);sync();
  S.Ct.on('SWITCH_CAR_MODEL',()=>queueMicrotask(sync));
  S.Ct.on(S.Ct.UPDATESHOWINGSTATE,()=>queueMicrotask(sync));
  const observer=new MutationObserver(sync);
  for(const el of [document.body,document.getElementById('su7-sidebar')])if(el)observer.observe(el,{attributeFilter:['class']});
  window.addEventListener('resize',()=>requestAnimationFrame(()=>{
    // A 390x844 -> 844x390 flip leaves the landscape buffer dimensions unchanged.
    // The viewer can skip its CSS rotation in that case.
    const v=S.viewer, root=v._root;
    if(root && v._width===Math.max(innerWidth,innerHeight) && v._height===Math.min(innerWidth,innerHeight)){
      const rotated=innerWidth<innerHeight;
      if(rotated!==(root.style.transform==='rotate(90deg)')){
        root.style.transform=rotated?'rotate(90deg)':'rotate(0deg)';
        root.style.transformOrigin='0 0';
        root.style.margin=rotated?'0 0 0 '+innerWidth+'px':'0 auto';
      }
    }
    sync();
  }));
  if(choice.style!=='Fork'||choice.color!==palette[0][1])loadKit();
}
const wait=setInterval(()=>{
  const S=window.__SU7_POLICE;
  if(!S?.carSpeedUpdate?._wheels || !window.__SU7_UI || !S.viewer?.camera || !document.getElementById('su7-menu-btn'))return;
  clearInterval(wait);
  mount(S);
},200);

