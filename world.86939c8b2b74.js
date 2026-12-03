// World axes are metres above the deck, with racing towards negative Z.
function createRaceWorld(canvas) {
  const T = THREE;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
  } catch { return null; }
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(52, 1, .1, 280);
  const ambient = new T.HemisphereLight(0xfff6e1, 0x74818a, .94);
  const sun = new T.DirectionalLight(0xffdfac, 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-18,right:18,top:22,bottom:-22,near:1,far:90});
  sun.shadow.normalBias=.025;
  scene.add(ambient,sun,sun.target);
  const unit = {box:new T.BoxGeometry(), ball:new T.SphereGeometry(.5,40,28),
    cylinder:new T.CylinderGeometry(.5,.5,1,24), cone:new T.ConeGeometry(.5,1,10),
    rock:new T.IcosahedronGeometry(.65,3)};
  // Tailored cross sections give the jacket a waist, shoulder line and high collar.
  function shell(rings,segments=48,start=0,arc=Math.PI*2){
    const vertices=[],uvs=[],indices=[];
    for(let j=0;j<rings.length;j++){
      const [y,rx,rz,offset=0]=rings[j];
      for(let i=0;i<=segments;i++){
        const angle=start+arc*i/segments;
        vertices.push(rx*Math.sin(angle),y,offset+rz*Math.cos(angle));uvs.push(i/segments,j/(rings.length-1));
        if(i<segments&&j<rings.length-1){
          const a=j*(segments+1)+i,b=a+segments+1;
          indices.push(a,a+1,b,a+1,b+1,b);
        }
      }
    }
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
  }
  unit.jacket=shell([[.87,.18,.14],[.93,.245,.179],[1.03,.229,.176],[1.17,.242,.171],[1.35,.294,.199],[1.46,.32,.193],[1.52,.30,.162],[1.58,.18,.133],[1.62,.133,.124]]);
  unit.helmet=shell([[1.665,.107,.13],[1.69,.185,.197],[1.74,.215,.254,.016],[1.83,.248,.27],[1.96,.256,.257],[2.07,.226,.232],[2.15,.162,.168],[2.19,.074,.082],[2.196,.001,.001]]);
  unit.visor=shell([[1.835,.237,.274,.014],[1.86,.251,.283,.015],[1.96,.267,.276,.013],[2.024,.251,.258,.012]],48,-1.37,2.74);
  unit.rivet=new T.SphereGeometry(.5,12,8);
  const pos=unit.rock.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const erosion=.92+.10*Math.sin(x*11+z*9)*Math.cos(y*13)+.06*Math.sin(24*y+3*z);
    pos.setXYZ(i,x*erosion,y*erosion,z*erosion);
  }
  unit.rock.computeVertexNormals();
  // Repeating woven fabric, pressed rubber and sandblasted metal use separate surface responses.
  function grain(kind){
    const n=128,data=new Uint8Array(n*n*4);
    let seed=371;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=(seed/4294967296-.5)*28;
      const pattern=kind==='fabric'?Math.cos(x*Math.PI/2)*Math.sin(y*Math.PI/3)*42:
        kind==='rubber'?((x+y)%16<2?55:0):Math.sin(y*2.5)*20;
      const v=Math.round(140+noise+pattern),i=(x+n*y)*4;
      data.set([v,v,v,255],i);
    }
    const tex=new T.DataTexture(data,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.repeat.set(3,3);tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.magFilter=T.LinearFilter;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;return tex;
  }
  const fabric=grain('fabric'),rubber=grain('rubber'),metal=grain('metal');
  const materials = new Map();
  function material(color){
    if(materials.has(color))return materials.get(color);
    let settings={color,roughness:.55,metalness:.08};
    if(color==='#172941')settings={color:'#19262e',roughness:.095,metalness:.75,clearcoat:1,clearcoatRoughness:.055};
    if(color==='#67717b')settings={color,roughness:.33,metalness:.86,bumpMap:metal,bumpScale:.016};
    if(color==='#263032')settings={color,roughness:.89,bumpMap:rubber,bumpScale:.018};
    if(color==='#455157')settings={color,roughness:.81,sheen:.32,sheenRoughness:.85,bumpMap:fabric,bumpScale:.013};
    const result=new T.MeshPhysicalMaterial(settings);materials.set(color,result);return result;
  }
  function part(parent,shape,color,x,y,z,w,h,d) {
    const mesh=new T.Mesh(unit[shape],material(color));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
    mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  const box=(p,c,...a)=>part(p,'box',c,...a);
  const ball=(p,c,...a)=>part(p,'ball',c,...a);
  const tube=(p,c,...a)=>part(p,'cylinder',c,...a);
  const solid=['#fe4c93','#16cfdf','#ff913a','#a0d742'];
  const trim=['#9f2264','#08799f','#ba4e29','#54903a'];
  const navy='#233751',ivory='#fff6dc',gold='#ffcb38';
  function racer(id) {
    const group=new T.Group(), suit=solid[id], shade=trim[id];
    const body=new T.Group();group.add(body);
    const cloth='#455157',alloy='#67717b',boot='#263032';
    // A fitted racing suit with a separate helmet shell, tinted visor, harness and articulated legs.
    part(body,'jacket',suit,0,0,0,1,1,1);
    ball(body,cloth,0,.86,0,.52,.30,.36);
    tube(body,boot,0,.976,0,.50,.067,.366);
    box(body,alloy,0,.978,.185,.107,.057,.026);
    tube(body,boot,0,1.64,0,.274,.16,.29);
    for(let i=0;i<4;i++)tube(body,cloth,0,1.597+i*.022,0,.29,.011,.307);
    part(body,'helmet',suit,0,0,0,1,1,1);
    part(body,'visor','#172941',0,0,0,1,1,1);
    for(let n=-2;n<=2;n++)box(body,boot,n*.035,1.78,.269-Math.abs(n)*.012,.017,.035,.012);
    for(const side of [-1,1]){
      ball(body,alloy,side*.246,1.93,.069,.028,.082,.078);
      part(body,'rivet',boot,side*.26,1.93,.069,.011,.033,.033);
      const seam=box(body,cloth,side*.159,1.35,.167,.059,.39,.019);seam.rotation.z=side*-.14;
      box(body,alloy,side*.163,1.328,.18,.068,.052,.019);
      box(body,ivory,side*.166,1.439,.177,.046,.019,.016);
      box(body,shade,side*.153,1.107,.133,.12,.132,.027).rotation.z=side*.08;
      box(body,alloy,side*.157,1.159,.153,.099,.012,.014);
    }
    ball(body,shade,0,1.32,-.16,.39,.51,.22);
    for(let i=0;i<4;i++)box(body,boot,0,1.24+i*.046,-.264,.237,.014,.011);
    box(body,ivory,0,1.455,-.252,.19,.031,.015);
    const limbs=[];
    for(const side of [-1,1]){
      const leg=new T.Group();leg.position.set(side*.15,.86,0);body.add(leg);
      ball(leg,cloth,0,-.18,0,.255,.48,.27);
      ball(leg,suit,side*.057,-.16,-.018,.17,.30,.244);
      const shin=new T.Group();shin.position.set(0,-.397,.013);leg.add(shin);
      ball(shin,boot,0,-.015,.04,.223,.20,.24);
      ball(shin,cloth,0,-.18,-.015,.189,.39,.20);
      ball(shin,boot,0,-.35,.06,.216,.22,.36);
      box(shin,'#343c41',0,-.42,.065,.208,.045,.31);
      const arm=new T.Group();arm.position.set(side*.29,1.52,0);body.add(arm);
      ball(arm,suit,side*.043,-.068,0,.238,.25,.245);
      ball(arm,cloth,side*.064,-.204,0,.184,.31,.19);
      ball(arm,shade,side*.079,-.35,.046,.17,.25,.18);
      ball(arm,boot,side*.087,-.49,.10,.14,.16,.13);
      for(let k=0;k<4;k++)ball(arm,boot,side*(.047+k*.026),-.56,.135,.033,.097-k*.006,.054);
      ball(arm,cloth,side*.036,-.49,.158,.05,.099,.055).rotation.x=-.45;
      box(arm,ivory,side*.128,-.178,.047,.057,.037,.095);
      limbs.push({leg,arm,shin,side});
    }
    for(const limb of limbs){batchBody(limb.arm);batchBody(limb.leg)}
    batchBody(body);
    return {group,body,limbs};
  }
  const themes=[
    {sky:0x83d7ff,haze:0xc7efff,deck:'#37c5db',edge:'#1879ba',accent:'#ff6364',sea:'#44bde1',land:'#81d589'},
    {sky:0x8bc9ff,haze:0xd7f1ff,deck:'#538ce7',edge:'#4659b8',accent:'#f982bd',sea:'#42abcd',land:'#4fbfba'},
    {sky:0x3975c2,haze:0xdbeeff,deck:'#9bd5f7',edge:'#5094c4',accent:'#805adb',sea:'#427fae',land:'#e3f4ff'},
    {sky:0x242451,haze:0x856ca4,deck:'#605598',edge:'#33305c',accent:'#fd486f',sea:'#39345a',land:'#584e73'},
    {sky:0xffc688,haze:0xffe7c2,deck:'#ffa641',edge:'#bc643d',accent:'#ac75f7',sea:'#e1966d',land:'#d28759'}
  ];
  let landscape, actors, themeIndex, activeGame, hero, moving=[], puppets=new Map();
  let aerial=[], exhaust=[], ocean;
  const skyUniforms = {
    zenith:{value:new T.Color()}, horizon:{value:new T.Color()},
    solar:{value:new T.Color(0xffedb8)}
  };
  const dome=new T.Mesh(new T.SphereGeometry(240,40,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:skyUniforms,
    vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec3 ray;uniform vec3 zenith,horizon,solar;
    float hash(vec2 p){return fract(sin(dot(p,vec2(27.17,73.55)))*43758.5);}
    float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
    float clouds(vec2 p){return .56*noise2(p)+.28*noise2(p*2.06)+.13*noise2(p*4.19)+.06*noise2(p*8.37);}
    void main(){vec3 d=normalize(ray);float a=max(dot(d,normalize(vec3(-.45,.32,-1.))),0.);
    vec3 c=mix(horizon,zenith,smoothstep(-.07,.7,d.y));
    vec2 cp=d.xz/(max(d.y,0.)+.10)*1.9;
    float cloud=smoothstep(.48,.72,clouds(cp))*smoothstep(.012,.18,d.y);
    c=mix(c,mix(horizon,vec3(.98,.96,.91),smoothstep(.52,.77,clouds(cp+.06))),cloud*.85);
    c+=solar*(.27*pow(a,17.)+.65*pow(a,220.)+smoothstep(.998,.9995,a));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`
  }));
  dome.renderOrder=-2;scene.add(dome);
  // A studio reflection map keeps helmet highlights visible from the chase camera.
  const mapCanvas=document.createElement('canvas');mapCanvas.width=256;mapCanvas.height=128;
  const paint=mapCanvas.getContext('2d'),gradient=paint.createLinearGradient(0,0,0,128);
  for(const [stop,col] of [[0,'#83bdf6'],[.42,'#d3ecff'],[.52,'#fff2ca'],[.64,'#698893'],[1,'#425577']])gradient.addColorStop(stop,col);
  paint.fillStyle=gradient;paint.fillRect(0,0,256,128);paint.fillStyle='#ffffff';paint.fillRect(25,20,42,11);
  const env=new T.CanvasTexture(mapCanvas);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;scene.environment=env;
  const waterMaterial=new T.ShaderMaterial({
    uniforms:{clock:{value:0},tint:{value:new T.Color()},mist:{value:new T.Color()}},
    vertexShader:'varying vec3 world; void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}',
    fragmentShader:`varying vec3 world;uniform float clock;uniform vec3 tint,mist;
    void main(){vec2 p=world.xz;float ripple=sin(p.x*1.5+p.y*.6+clock*1.4)+sin(p.y*2.8+sin(p.x*.8-clock*.5));
    vec3 col=tint*(.85+.09*ripple)+vec3(.36,.45,.46)*smoothstep(1.64,1.96,ripple);
    col=mix(col,mist,smoothstep(35.,145.,distance(world,cameraPosition)));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    }`
  });
  function releaseInstances(group){group.traverse(node=>{if(node.isInstancedMesh)node.dispose()})}
  const lightMaterial=new T.MeshStandardMaterial({color:0xffffff,roughness:.44,metalness:.08});
  function batchBody(group){
    const buckets=new Map();
    for(const part of [...group.children]){
      if(!part.isMesh||part.material.bumpMap||part.material===material('#172941'))continue;
      if(!buckets.has(part.geometry))buckets.set(part.geometry,[]);
      buckets.get(part.geometry).push(part);
    }
    for(const [geometry,parts] of buckets){
      if(parts.length<2)continue;
      const packed=new T.InstancedMesh(geometry,lightMaterial,parts.length);
      parts.forEach((mesh,i)=>{
        mesh.updateMatrix();packed.setMatrixAt(i,mesh.matrix);packed.setColorAt(i,mesh.material.color);group.remove(mesh);
      });
      packed.castShadow=packed.receiveShadow=true;group.add(packed);
    }
  }
  // Batch immobile scenery by geometry and material to keep split-screen affordable.
  function batch(group) {
    group.updateMatrixWorld(true);
    const buckets=new Map();
    group.traverse(node=>{
      if(!node.isMesh)return;
      const key=node.geometry.uuid+node.material.uuid;
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(node);
    });
    group.clear();
    for(const meshes of buckets.values()){
      const first=meshes[0], batch=new T.InstancedMesh(first.geometry,first.material,meshes.length);
      meshes.forEach((mesh,i)=>batch.setMatrixAt(i,mesh.matrixWorld));
      batch.receiveShadow=true;batch.castShadow=true;group.add(batch);
    }
  }
  let tourSet=null;
  function stage(round,lobby,event){
    tourSet?.dispose();tourSet=null;
    if(landscape){
      releaseInstances(landscape);releaseInstances(actors);
      scene.remove(landscape,actors);
    }
    landscape=new T.Group();actors=new T.Group();scene.add(landscape,actors);
    puppets=new Map();moving=[];aerial=[];exhaust=[];themeIndex=round;
    const theme=themes[round],course=courses[round],obs=obstacles(round);
    scene.background=new T.Color(theme.sky);scene.fog=new T.FogExp2(theme.haze,.010);
    skyUniforms.zenith.value.set(theme.sky);skyUniforms.horizon.value.set(theme.haze);
    waterMaterial.uniforms.tint.value.set(theme.sea);waterMaterial.uniforms.mist.value.set(theme.haze);
    sun.color.set(round===3?0xffa4bf:round===2?0xe9f6ff:0xffe7ab);
    ambient.color.set(round===3?0xc2c3ff:0xfff5e4);
    const deckSurface=material(theme.deck);
    deckSurface.bumpMap=rubber;deckSurface.bumpScale=.027;deckSurface.roughness=.74;
    function platform(from,to) {
      const length=to-from,z=-(from+to)/2;
      box(landscape,theme.edge,0,-.69,z,12,1.28,length);
      box(landscape,theme.deck,0,-.11,z,12.1,.22,length);
      for(const side of [-1,1]){
        box(landscape,ivory,side*5.82,.012,z,.16,.024,length);
        for(let y=from+.9;y<to-.8;y+=3.6){
          box(landscape,gold,side*6.02,-.38,-y,.08,.30,1.4);
        }
      }
      // Expansion joints, inset fasteners and structural crossmembers follow each deck segment.
      for(let station=from+3.2;station<to-.4;station+=4.8){
        box(landscape,'#55676b',0,.003,-station,11.98,.018,.025);
        for(const side of [-1,1])tube(landscape,'#67717b',side*5.57,.015,-station,.094,.035,.094);
        box(landscape,'#67717b',0,-1.18,-station,12.18,.23,.25);
      }
      for(let y=from+2;y<to-.7;y+=5){
        for(const side of [-1,1]){
          const stripe=box(landscape,'#e5faf4',side*.32,.018,-y,.16,.026,.95);
          stripe.rotation.y=side*.63;
        }
      }
    }
    let from=-8;
    if(!event){
    for(const o of obs){
      if(o.type==='gap'){platform(from,o.y);from=o.y+1.15;continue}
      const group=new T.Group();actors.add(group);
      if(o.type==='pendulum'||o.type==='crusher'){
        for(const side of [-1,1]){
          box(landscape,navy,side*5.6,2.6,-o.y-.55,.29,5.2,.48);
          box(landscape,gold,side*5.6,1.2,-o.y-.55,.32,.62,.52);
        }
        box(landscape,theme.edge,0,5.1,-o.y-.55,11.6,.42,.55);
        group.position.z=-o.y-.55;
        if(o.type==='pendulum'){
          group.position.y=4.95;
          tube(group,ivory,0,-2.23,0,.12,4.45,.12);
          ball(group,theme.accent,0,-4.45,0,1.35,1,1.3);
          tube(group,gold,0,-4.45,0,1.37,.18,1.32);
        }else{
          box(group,theme.accent,0,.62,0,5.4,1.25,1.3);
          for(let i=-2;i<=2;i++)box(group,gold,i,.53,.659,.32,.85,.04).rotation.z=-.28;
          for(const x of [-1.85,1.85])tube(group,ivory,x,2.9,0,.27,4.2,.27);
        }
        moving.push({o,group});continue;
      }
      const radius=o.type==='sweep'?1.48:1.26;
      tube(group,theme.accent,0,.38,0,radius*2,.76,1.42);
      tube(group,ivory,0,.52,0,radius*2.015,.12,1.44);
      ball(group,gold,0,.79,0,radius*1.82,.30,1.22);
      for(let n=0;n<3;n++)box(group,theme.accent,(n-1)*.46,.916,0,.15,.032,.4);
      group.position.set(o.x*6,0,-o.y-.55);
      if(o.type==='sweep'){
        box(landscape,navy,0,.025,group.position.z,10.1,.05,.14);
        for(const side of [-1,1])tube(landscape,gold,side*5.1,.15,group.position.z,.42,.3,.42);
      }
      moving.push({o,group});
    }
    platform(from,course.len+8);
    function arch(y,finish) {
      for(const side of [-1,1]){
        tube(landscape,navy,side*5.45,.22,-y,1.1,.44,1.1);
        tube(landscape,theme.accent,side*5.45,2.25,-y,.57,4.5,.57);
        for(let k=0;k<3;k++)tube(landscape,ivory,side*5.45,1+k,-y,.59,.15,.59);
      }
      box(landscape,finish?gold:theme.accent,0,4.65,-y,11.55,.88,.66);
      for(let k=0;k<20;k++)for(let j=0;j<2;j++){
        const c=(k+j)%2?navy:ivory;
        box(landscape,c,(k-9.5)*.51,4.47+j*.35,-y+.34,.51,.35,.06);
        box(landscape,c,(k-9.5)*.6,.024,-y+j*.49,.6,.03,.49);
      }
    }
    arch(0,false);arch(course.len,true);
    }else tourSet=buildTourSet(event,{T,land:landscape,actors,unit,material,part,box,tube,ball,batchBody,racer,theme});
    ocean=new T.Mesh(unit.box,waterMaterial);ocean.scale.set(520,.4,490);
    ocean.position.set(0,-10,-60);actors.add(ocean);
    for(let i=0;i<38;i++){
      const side=i%2?1:-1,x=side*(17+(i*19%55))+(event?(side>0?Math.max(...event.route.map(p=>p.x)):Math.min(...event.route.map(p=>p.x))):0),z=20-i*4.3;
      const height=3+(i*7%10);
      part(landscape,'rock',round===4?'#ba7058':'#c5a181',x,-6,z,10+(i%4)*3,height,14);
      ball(landscape,theme.land,x,-6+height*.36,z,10,2.5,12);
      if(i%4===0&&round<2){
        const treeY=-5+height*.36;
        tube(landscape,'#bd865b',x,treeY+1.8,z,.42,4,.42).rotation.z=.09;
        for(let k=0;k<6;k++){
          const a=k*Math.PI/3;
          const leaf=ball(landscape,'#4aba80',x+Math.sin(a)*.98,treeY+3.6,z+Math.cos(a)*.98,1,.48,3.1);
          leaf.rotation.y=a;
        }
      }
      const peak=-5+height*.36;
      if(round===2){
        const mountain=part(landscape,'cone','#709ab9',x,peak+2,z,10,12,11);
        mountain.rotation.y=i*.7;
        part(landscape,'cone','#f2fbff',x,peak+5.8,z,3.8,4.6,4.2).rotation.y=i*.7;
      }else if(round===3&&i%2===0){
        const tower=3+i%7;
        box(landscape,navy,x,peak+tower/2,z,3.5,tower,3);
        for(let j=1;j<tower;j+=1.45)box(landscape,'#71fff4',x,peak+j,z+1.51,2.7,.22,.06);
        tube(landscape,theme.accent,x,peak+tower+1,z,.45,2.2,.45);
      }else if(round===4){
        for(let j=0;j<3;j++)tube(landscape,j%2?'#e98b53':'#ca6f49',x,peak+j*1.6,z,7-j*1.5,1.7,6-j);
      }

    }
    for(let y=8;!event&&y<course.len;y+=18){
      for(const side of [-1,1]){
        const x=side*6.17;
        tube(landscape,ivory,x,1.25,-y,.12,2.5,.12);
        box(landscape,theme.accent,x+side*.49,2.23,-y,.98,.56,.06);
      }
    }
    // Spectator balloons and turbines animate independently of collision geometry.
    for(let i=0;i<6;i++){
      const side=i%2?1:-1,z=-12-i*29,balloon=new T.Group();
      actors.add(balloon);balloon.position.set(side*(11+i%3*4),6+i%3*2,z);
      ball(balloon,i%2?theme.accent:gold,0,1.3,0,3,3.65,3);
      tube(balloon,ivory,0,1.4,0,3.02,.29,3.02);
      tube(balloon,navy,0,-1.4,0,1.02,.53,1.02);
      for(const x of [-.4,.4])tube(balloon,ivory,x,-.85,0,.055,1.1,.055);
      batchBody(balloon);aerial.push({mesh:balloon,x:balloon.position.x,y:balloon.position.y,phase:i});
      const x=-side*12;
      tube(landscape,theme.edge,x,-1,z,.44,9,.44);
      const blades=new T.Group();actors.add(blades);blades.position.set(x,3.4,z);
      ball(blades,gold,0,0,0,.7,.7,.7);
      for(let k=0;k<3;k++){
        const angle=k*Math.PI*2/3;
        box(blades,ivory,-Math.sin(angle)*1.18,Math.cos(angle)*1.18,0,.38,2.4,.17).rotation.z=angle;
      }
      batchBody(blades);exhaust.push(blades);
    }
    if(lobby){
      tube(landscape,theme.edge,1.6,.22,4.35,4.15,.44,4.15);
      tube(landscape,gold,1.6,.47,4.35,4.18,.15,4.18);
      tube(landscape,theme.deck,1.6,.60,4.35,4.04,.16,4.04);
    }
    batch(landscape);
  }
  function animate(p,r,time,motion){
    const stride=time*12+r.id*1.8;
    const lift=r.z>0,lean=r.dash?-.84:0;
    p.group.position.set(r.x*6,r.z,-r.y);
    p.group.rotation.z=r.stun?Math.sin(time*23)*.28:0;
    p.body.rotation.x=lean;
    const lateral=p.lastX===undefined?0:r.x-p.lastX;p.lastX=r.x;
    p.body.rotation.z=T.MathUtils.lerp(p.body.rotation.z,Math.max(-.25,Math.min(.25,lateral*8)),.22);
    const squash=r.stun?.84:lift?1.04:1;
    p.body.scale.set(1/Math.sqrt(squash),squash,1/Math.sqrt(squash));
    p.body.position.y=motion&&!lift?Math.abs(Math.sin(stride))*.09:0;
    for(const l of p.limbs){
      l.shin.rotation.x=lift?-.85:motion?-.2-.68*Math.max(0,-Math.sin(stride)*l.side):-.05;
      l.leg.rotation.x=lift?l.side*.34:motion?Math.sin(stride)*l.side*.65:0;
      l.arm.rotation.x=lift?-.5:motion?-Math.sin(stride)*l.side*.55:0;
      l.arm.rotation.z=lift?l.side*.7:l.side*.12;
    }
  }
  function viewport(x,width,height){
    renderer.setViewport(x,0,width,height);renderer.setScissor(x,0,width,height);
    camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  const focus=new T.Vector3();
  function positionCamera(view,x,y,z,lobby){
    const rad=Math.PI/180,az=(view.yaw+(lobby?19:0))*rad,el=view.pitch*rad;
    const distance=view.distance*(lobby?.91:1),flat=Math.cos(el)*distance;
    focus.set(x+view.shoulder*Math.cos(az),y+view.height*(lobby?1.47:1),z-view.shoulder*Math.sin(az));
    camera.fov=view.fov;camera.updateProjectionMatrix();
    camera.up.set(0,1,0);
    camera.position.set(focus.x+Math.sin(az)*flat,focus.y+Math.sin(el)*distance,focus.z+Math.cos(az)*flat);
    camera.lookAt(focus);camera.rotateZ(view.roll*rad);
  }
  let cinema=null;
  function drawScene(width,height){
    if(cockpit.quality==='Cinematic'){cinema??=cinematicOutput(T,renderer);cinema.draw(scene,camera,width,height)}
    else{cinema?.release();renderer.render(scene,camera)}
  }
  let shadowSize=2048;
  let size='',lost=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;size=''});
  return function render(game,variant,time,w,h){
    if(lost||!w||!h)return false;
    const [scale,shadow]=cockpit.levels[cockpit.quality];
    const ratio=Math.min(2.5,(devicePixelRatio||1)*(scale/1.5)),key=[w,h,ratio].join('/');
    const shadowTarget=Math.min(shadow,renderer.capabilities.maxTextureSize);
    if(shadowSize!==shadowTarget){
      shadowSize=shadowTarget;sun.shadow.mapSize.set(shadowSize,shadowSize);
      sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.needsUpdate=true;
    }
    if(key!==size){size=key;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)}
    const round=game?.round??0,changed=activeGame!==game||themeIndex!==round;
    if(changed){stage(round,!game,game?.event?game:null);activeGame=game;hero=null}
    const t=game&&!game.preview?game.time:time;
    tourSet?.update(t);
    for(const {o,group} of moving){
      if(o.type==='pendulum')group.rotation.z=swingAngle(o,t);
      else if(o.type==='crusher')group.position.y=hazardBottom(o,t);
      else group.position.x=6*hazardX(o,t);
    }
    waterMaterial.uniforms.clock.value=t;
    for(const a of aerial){a.mesh.position.y=a.y+Math.sin(t*.8+a.phase)*.65;a.mesh.position.x=a.x+Math.sin(t*.31+a.phase)*1.3;a.mesh.rotation.z=Math.sin(t*.68+a.phase)*.05}
    for(const blades of exhaust)blades.rotation.z=t*.78;

    renderer.setScissorTest(true);
    if(!game){
      if(!hero||hero.id!==variant){
        if(hero){releaseInstances(hero.group);actors.remove(hero.group)}
        hero=racer(variant);hero.id=variant;actors.add(hero.group);
      }
      hero.group.position.set(1.6,.68+Math.sin(time*2)*.035,4.35);
      hero.group.scale.setScalar(1.55);hero.group.rotation.y=.40+Math.sin(time*.5)*.08;
      for(const limb of hero.limbs){
        limb.arm.rotation.z=limb.side===1?1+.36*Math.sin(time*3.4):-.16;
        limb.arm.rotation.x=-.18+.14*Math.sin(time*2);
      }
      viewport(0,w,h);
      positionCamera(cockpit.views[0],1.6,.68,4.35,true);
      // Shift the product view right to leave room for the lobby controls.
      camera.setViewOffset(w,h,-w*.225,0,w,h);
      sun.position.set(-5,16,10);sun.target.position.set(0,0,0);
      dome.position.copy(camera.position);drawScene(w,h);camera.clearViewOffset();
    }else{
      for(const r of game.runners){
        let p=puppets.get(r.id);
        if(!p){p=racer(r.variant);puppets.set(r.id,p);actors.add(p.group);p.group.rotation.y=Math.PI}
        const movingNow=p.lastY!==undefined&&Math.abs(p.lastY-r.y)>.001;
        const pose=game.event?{...r,x:r.x/6,z:r.ground||r.id>0?0:Math.max(0,r.z-(game.checkpoint?.z||0))}:r;
        animate(p,pose,t,game.event?r.moving||r.id>0:movingNow);p.lastY=r.y;
        if(game.event){p.group.position.set(r.x,r.z,-r.y);p.group.rotation.y=Math.PI-(r.heading||0)}
      }
      const players=game.players;
      players.forEach((r,i)=>{
        const left=Math.floor(w*i/players.length),right=Math.floor(w*(i+1)/players.length);
        viewport(left,right-left,h);
        const x=game.event?r.x:r.x*6,z=-r.y;
        if(game.preview){
          const aim=game.rooms[0]||game.route[Math.min(3,game.route.length-1)],az=.42+Math.sin(time*.13)*.16;
          camera.position.set(aim.x+Math.sin(az)*16,aim.z+(game.rooms.length?10:14),-aim.y+Math.cos(az)*(game.rooms.length?22:28));
          camera.up.set(0,1,0);camera.fov=48;camera.lookAt(aim.x,aim.z+1,-aim.y-5);camera.updateProjectionMatrix();
        }else{
          const userView=cockpit.views[r.id];
          const view=game.event?{...userView,yaw:userView.yaw-(game.bearing||0)*180/Math.PI}:userView;
          positionCamera(view,x,r.z,z,false);
        }
        sun.position.set(x-9,18,z+8);sun.target.position.set(x,0,z-7);
        dome.position.copy(camera.position);drawScene(right-left,h);
      });
    }
    return true;
  };
}
