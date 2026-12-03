// Production scenery and collision decks are built from the same World Tour layout.
function buildTourSet(s,kit){
 const {T,land,actors,unit,material,part,box,tube,ball,batchBody,racer,theme}=kit;
 const steel='#495967',dark='#253547',silver='#67717b',white='#eae8dc',cyan='#33eddd',amber='#ffac45',red='#fb596c';
 const dynamics=[],owned=[];
 unit.tourRing ||= new T.TorusGeometry(.5,.032,10,56);
 unit.tourGem ||= new T.OctahedronGeometry(.5,1);
 unit.tourCable ||= new T.CylinderGeometry(.5,.5,1,8);
 for(const col of [cyan,amber,red]){
  const m=material(col);m.emissive.set(col);m.emissiveIntensity=.52;m.roughness=.27;m.metalness=.32;
 }
 const girder=(p,a,b,r,col=steel)=>{
  const v=new T.Vector3().subVectors(b,a),mid=new T.Vector3().addVectors(a,b).multiplyScalar(.5);
  const m=part(p,'tourCable',col,mid.x,mid.y,mid.z,r,v.length(),r);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
 };
 const v=(x,y,z)=>new T.Vector3(x,y,z);
 function makeGroup(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 function sign(parent,text,x,y,z,w,h){
  const board=document.createElement('canvas');board.width=384;board.height=96;
  const c=board.getContext('2d');c.fillStyle='#14252d';c.fillRect(0,0,384,96);c.fillStyle='#7cfff1';c.fillRect(0,0,384,5);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f4f1d9';c.font='bold '+(text.length>13?29:45)+'px system-ui';c.fillText(text,192,50,366);
  const tex=new T.CanvasTexture(board);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const geo=new T.PlaneGeometry(w,h);
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);owned.push(tex,mat,geo);
 }
 function ring(parent,color,x,y,z,diam){return part(parent,'tourRing',color,x,y,z,diam,diam,diam)}
 function buildDeck(d,i){
  const animated=['ferry','fragile'].includes(d.kind);
  const group=makeGroup(animated?actors:land,d.x,d.z,-d.y);
  group.rotation.order='YXZ';group.rotation.y=-d.a;group.rotation.x=Math.atan(d.slope);
  const length=d.d*Math.hypot(1,d.slope),bridge=d.kind==='bridge',hall=d.kind==='hall';
  const col=hall?'#687984':d.kind==='fragile'?'#c66740':bridge?'#66757b':theme.deck;
  box(group,dark,0,-.59,0,d.w,.98,length);
  box(group,col,0,-.11,0,d.w,.22,length);
  for(const side of [-1,1]){
   box(group,silver,side*(d.w/2-.12),-.09,0,.24,.31,length);
   box(group,bridge?amber:cyan,side*(d.w/2-.35),.015,0,.083,.025,length);
  }
  for(let z=-length/2+1.1;z<length/2;z+=3.8){
   box(group,'#40535c',0,.015,z,d.w-.5,.018,.035);
   if(!bridge&&!hall){
    for(const side of [-1,1]){
     const m=box(group,white,side*.27,.022,z,.11,.02,.8);m.rotation.y=side*.68;
    }
   }
   if(bridge){
    box(group,steel,0,-1.04,z,d.w+.42,.24,.30);
    for(const side of [-1,1])box(group,amber,side*(d.w/2-.12),.018,z,.21,.033,.95);
   }
  }
  if(!animated&&i%3===0){
   for(const side of [-1,1])tube(group,steel,side*d.w*.32,-4.85,0,.63,8.6,.63);
   girder(group,v(-d.w*.32,-7.5,0),v(d.w*.32,-1.2,0),.17,silver);
  }
  if(animated){batchBody(group);dynamics.push(()=>{group.position.x=d.x;group.visible=!d.gone;group.position.y=d.z+(d.trigger>=0&&!d.gone?.045*Math.sin(s.time*42):0)})}
 }
 s.decks.forEach(buildDeck);
 if(s.def.group==='Racing'){
  // Tiered spectator stands and suspended lamps mark the major corners.
  const colors=[theme.accent,white,'#4a91bf',amber];
  for(let i=1;i<s.route.length-1;i+=3){
   const p=s.route[i],a=s.route[i-1],heading=Math.atan2(p.x-a.x,p.y-a.y),side=i%2?1:-1;
   const g=makeGroup(land,p.x+Math.cos(heading)*side*12,p.z,-p.y+Math.sin(heading)*side*12);
   g.rotation.y=-heading;
   for(let row=0;row<4;row++){
    const x=side*row*.84,y=.3+row*.58;
    box(g,steel,x,y-.26,0,1.05,.48,12);
    for(let seat=0;seat<10;seat++){
     const z=seat*1.1-5;
     box(g,colors[(row+seat+i)%4],x,y+.08,z,.61,.17,.76);
     box(g,colors[(row+seat+i)%4],x+side*.3,y+.39,z,.10,.55,.75);
     if((seat+row)%3!==0){
      ball(g,colors[(seat*3+row)%4],x,y+.51,z,.42,.66,.42);
      ball(g,'#ca977a',x,y+1,z,.30,.34,.30);
     }
    }
   }
   for(const z of [-5.8,5.8]){tube(g,silver,side*3.45,2.6,z,.26,5.2,.26);girder(g,v(side*3.45,5.2,z),v(-side*1.8,5.55,z),.24)}
   const roof=box(g,theme.edge,side*.8,5.52,0,5.9,.18,13);roof.rotation.z=-side*.067;
   box(g,cyan,-side*2.04,5.7,0,.08,.12,12.7);
  }
  const start=makeGroup(land,s.route[0].x,s.route[0].z,-s.route[0].y);
  for(let j=0;j<2;j++)for(let k=0;k<16;k++)box(start,(j+k)%2?dark:white,(k-7.5)*.76,.028,-j*.46,.76,.027,.46);
 }
 // Gantries double as sight lines through long curves and around cliff edges.
 s.goals.forEach((goal,i)=>{
  const group=makeGroup(land,goal.x,goal.z,-goal.y);group.rotation.y=-(goal.a||0);
  const span=goal.kind==='door'?9:goal.kind==='checkpoint'?5:7.4;
  for(const side of [-1,1]){
   box(group,steel,side*span/2,1.9,0,.3,3.8,.55);
   box(group,amber,side*span/2,.46,0,.55,.92,.73);
   box(group,cyan,side*(span/2-.17),2.1,.23,.07,2.8,.11);
  }
  box(group,steel,0,3.96,0,span+.58,.41,.72);
  sign(group,goal.kind==='finish'?'EXTRACTION':goal.kind==='door'?'AIRLOCK '+(i+1):String(i+1).padStart(2,'0'),0,4.28,.4,3.05,.78);
  if(goal.kind==='door'){
   const room=s.rooms[i],shutter=makeGroup(actors,goal.x,goal.z,-(room.y+11.6));
   for(let n=0;n<7;n++)box(shutter,n%2?dark:theme.edge,0,n*.47+.25,0,21.7,.45,.34);
   box(shutter,red,0,.48,.19,21.7,.08,.05);
   batchBody(shutter);dynamics.push(()=>{shutter.position.y=goal.z+(room.solved?4.2:0)});
  }
 });
 for(const room of s.rooms){
  const g=makeGroup(land,room.x,room.z,-room.y);
  // Exposed trusses, clerestory light bars and ribbed walls form walk-in puzzle halls.
  for(const side of [-1,1]){
   box(g,theme.edge,side*11,1.48,0,.5,3,28);
   for(let z=-12;z<=12;z+=6){
    box(g,steel,side*10.75,2.8,z,.48,5.6,.65);
    girder(g,v(side*10.75,5.4,z),v(side*7.6,6.8,z),.28);
    box(g,cyan,side*10.68,2.4,z+2,.09,.09,3.6);
   }
  }
  box(g,steel,0,6.8,0,16,.35,.54);box(g,cyan,0,6.56,.02,14,.08,.24);
  sign(g,s.rule==='balance'?'LOAD  '+room.mass+'  t':s.def.name.toUpperCase(),0,5.7,-11,7.6,1.55);
 }
 for(const o of s.devices){
  let g=makeGroup(actors,o.x,o.z,-o.y);const room=s.rooms[o.room];let indicator,arrow;
  if(o.type==='crate'){
   box(g,'#c88a42',0,.7,0,1.58,1.4,1.58);
   for(const side of [-1,1]){box(g,dark,side*.54,.71,0,.11,1.44,1.62);box(g,silver,0,.17,side*.79,1.65,.18,.1)}
  }else if(o.type==='socket'||o.type==='replay'){
   tube(g,dark,0,.07,0,2.85,.14,2.85);tube(g,cyan,0,.16,0,2.65,.04,2.65);tube(g,steel,0,.19,0,2.15,.05,2.15);
   sign(g,o.type==='replay'?'REPLAY':'DOCK',0,.63,-1.18,1.7,.48);
  }else if(o.type==='console'){
   tube(g,dark,0,.44,0,1.85,.87,1.85);tube(g,silver,0,.92,0,1.96,.14,1.96);
   indicator=ball(g,amber,0,1.12,0,.95,.36,.95);
   const number=s.rule==='order'?1+room.sequence.indexOf(o.i):o.mass||o.i+1;
   sign(g,String(number),0,.57,.92,.74,.44);
   if(s.rule==='mirror'){
    arrow=makeGroup(g,0,1.34,0);box(arrow,amber,0,.04,-.72,.14,.11,1.44);
    const fixed=makeGroup(g,0,.1,0);fixed.rotation.y=o.target*Math.PI/2;box(fixed,cyan,0,0,-1.44,.18,.12,.92);
   }
  }else if(o.type==='crew'){
   const model=racer(2);g.add(model.group);model.group.rotation.y=.5;model.group.scale.setScalar(.93);
  }else{
   tube(g,steel,0,.16,0,1.5,.32,1.5);indicator=part(g,'tourGem',o.type==='core'?cyan:'#af79fe',0,1.35,0,1.02,1.62,1.02);
   ring(g,amber,0,1.4,0,1.9);
  }
  dynamics.push(t=>{
   if(o.type==='crate'){g.position.set(o.x,o.z,-o.y)}
   if(o.type==='console'){
    const pulse=s.rule==='echo'&&room===s.rooms[s.index]&&t-room.replay>=0&&Math.floor((t-room.replay)/.95)<room.sequence.length&&room.sequence[Math.floor((t-room.replay)/.95)]===o.i&&(t-room.replay)%.95<.65;
    indicator.material=material(pulse?white:o.active?cyan:amber);if(arrow)arrow.rotation.y=o.setting*Math.PI/2;
   }
   if(['core','crystal'].includes(o.type))g.visible=!o.active;
   if(o.follow){g.position.set(o.follow.x,o.follow.z+.035*Math.abs(Math.sin(t*8)),-o.follow.y);g.rotation.y=Math.PI-o.heading}
   if(indicator&&o.type!=='console'){indicator.rotation.y=t;indicator.position.y=1.38+.14*Math.sin(t*2)}
  });
 }
 for(const h of s.arms){
  const g=makeGroup(actors,h.x,h.z,-h.y);tube(g,steel,0,.28,0,.96,.56,.96);
  box(g,red,0,.65,0,.36,.4,9.6);for(const z of [-3.6,-2.4,2.4,3.6])box(g,white,0,.65,z,.37,.41,.36);
  batchBody(g);dynamics.push(t=>g.rotation.y=-(t*(1+s.level*.18)+h.phase));
 }
 // Large course-side landmarks have actual depth when the player orbits the camera.
 s.route.filter((_,i)=>i%3===0).forEach((p,i)=>{
  const side=i%2?-1:1,g=makeGroup(land,p.x+side*(21+3*(i%3)),p.z-3,-p.y);
  if(s.round===0||s.round===1){
   for(const x of [-3,3])for(const z of [-2,2])box(g,steel,x,4,z,.56,12,.56);
   box(g,'#d58e49',0,10,0,8.5,1.35,5.8);box(g,'#293d50',0,11,0,4.1,1.65,3.4);
   girder(g,v(0,10,0),v(-side*9,16,-1),.61,amber);girder(g,v(0,12,0),v(-side*9,16,-1),.36);
   girder(g,v(-side*9,16,-1),v(-side*9,6,-1),.07);box(g,'#bd674e',-side*9,5.3,-1,3.2,1.55,1.9);
  }else if(s.round===2){
   tube(g,steel,0,3,0,3.5,8,3.5);
   const dish=ball(g,'#d7e2e9',0,7.1,0,8.5,1.75,8.5);dish.rotation.z=side*.55;
   girder(g,v(0,7,0),v(-side*1.6,10,0),.15);ball(g,amber,-side*1.6,10,0,.6,.6,.6);
  }else{
   for(let j=0;j<3;j++){const h=5+j*3;tube(g,steel,j*3.5,h/2,0,2.5,h,2.5);
    for(let k=1;k<h;k+=2)tube(g,j%2?amber:cyan,j*3.5,k,0,2.55,.16,2.55)}
   girder(g,v(0,2,0),v(7,2,0),1,steel);
  }
 });
 return {update(t){for(const f of dynamics)f(t)},dispose(){for(const o of owned)o.dispose()}};
}
