const tourMenu=(()=>{
 const library=$('#arcade-room'),brief=$('#tour-brief'),division=$('#tour-level');
 let selected=0,category='Racing',preview=null,debt=0,clears={};
 try{clears=JSON.parse(localStorage.getItem('bumper-tour-medals-v2'))||{}}catch{}
 const medals=id=>[1,2,3].filter(n=>clears[id+'-'+n]).length;
 function cards(){
  const out=$('#tour-cards');out.replaceChildren();
  for(const def of WorldTour.events.filter(d=>d.group===category)){
   const b=document.createElement('button');b.className='tour-card';b.setAttribute('aria-pressed',def.id===selected);
   const name=document.createElement('strong'),detail=document.createElement('small');
   name.textContent=def.name;detail.textContent=['Harbor','Tideway','Alpine','Foundry','Canyon'][def.theme]+' · '+medals(def.id)+'/3 medals';
   b.append(name,detail);b.onclick=()=>choose(def.id);out.append(b);
  }
 }
 function choose(id){
  selected=id;preview=WorldTour.create(id,+division.value,variant);preview.preview=true;
  $('#tour-kind').textContent=preview.def.group;$('#tour-title').textContent=preview.def.name;$('#tour-help').textContent=preview.def.help;
  $('#tour-start').disabled=!renderWorld;
  if(!renderWorld)$('#tour-help').textContent='Enable WebGL in your browser to enter this 3D event.';
  cards();
 }
 for(const name of ['Racing','Puzzle worlds','Expeditions']){
  const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',name===category);
  b.onclick=()=>{category=name;for(const el of b.parentElement.children)el.setAttribute('aria-pressed',el===b);choose(WorldTour.events.find(d=>d.group===name).id)};
  $('#tour-filters').append(b);
 }
 function open(){
  keys.clear();cockpit.show(false);game=null;paused=false;inRace(false);
  document.body.classList.add('tour');library.hidden=false;brief.hidden=false;$('.lobby').hidden=true;$('.below').hidden=true;$('#controls').disabled=true;
  choose(selected);window.scrollTo(0,0);
 }
 function close(){
  library.hidden=brief.hidden=true;document.body.classList.remove('tour');game=null;preview=null;inRace(false);$('#arcade-launch').focus();
 }
 function begin(){
  keys.clear();wake();tone(450);cockpit.show(false);game=WorldTour.create(selected,+division.value,variant);
  preview=null;debt=0;library.hidden=brief.hidden=true;paused=shown=false;inRace(true);window.scrollTo(0,0);
 }
 $('#arcade-launch').onclick=open;$('#tour-back').onclick=close;$('#tour-start').onclick=begin;division.onchange=()=>choose(selected);
 function map(s,w,h){
  const width=Math.min(w*.23,148),height=Math.min(h*.31,136),left=w-width-12,top=58;
  const bounds=[...s.route,s.p],xs=bounds.map(p=>p.x),ys=bounds.map(p=>p.y);
  const lo=Math.min(...xs),hi=Math.max(...xs),bot=Math.min(...ys),end=Math.max(...ys);
  const scale=Math.min((width-20)/Math.max(12,hi-lo),(height-16)/Math.max(20,end-bot));
  const xy=p=>[left+width/2+(p.x-(lo+hi)/2)*scale,top+height/2-(p.y-(bot+end)/2)*scale];
  ctx.fillStyle='#14252bd9';ctx.beginPath();ctx.roundRect(left,top,width,height,10);ctx.fill();
  ctx.strokeStyle='#9aaeb5';ctx.lineWidth=3;ctx.beginPath();s.route.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...xy(p)));ctx.stroke();
  for(const [p,color,r] of [[WorldTour.target(s),'#65ffcb',4],[s.p,'#ffcb54',4.5]]){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(...xy(p),r,0,Math.PI*2);ctx.fill();
  }
 }
 function frame(dt,w,h){
  const s=game||preview;if(!s)return;
  if(game&&!paused&&!cockpit.editing&&s.phase!=='result'){
   debt+=dt;
   while(debt>=1/120){
    const g=s.goals[s.index],prev=s.index?s.goals[s.index-1]:s.route[0];
    const tangent=s.def.group==='Racing'&&g?Math.atan2(g.x-prev.x,g.y-prev.y):0;
    const error=Math.atan2(Math.sin(tangent-(s.bearing||0)),Math.cos(tangent-(s.bearing||0)));
    s.bearing=(s.bearing||0)+error*.025;
    const angle=s.bearing-cockpit.views[0].yaw*Math.PI/180;
    const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    const y=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    WorldTour.step(s,1/120,{x:x*Math.cos(angle)+y*Math.sin(angle),y:y*Math.cos(angle)-x*Math.sin(angle),
     jump:keys.has('Space'),dive:keys.has('KeyF'),act:keys.has('KeyE')});debt-=1/120;
   }
  }
  if(!renderWorld?.(s,variant,clock,w,h)){
   ctx.fillStyle='#172d3d';ctx.fillRect(0,0,w,h);if(game)map(s,w,h);return;
  }
  if(!game)return;
  const hud=s.def.name+'  ·  '+Math.max(0,Math.ceil(s.limit-s.time))+'s  ·  '+WorldTour.status(s);
  if($('#hud').textContent!==hud)$('#hud').textContent=hud;
  map(s,w,h);
  if(s.phase==='countdown'){
   ctx.font='900 '+Math.min(104,h*.21)+'px system-ui';ctx.textAlign='center';ctx.lineWidth=6;ctx.strokeStyle='#22313b';ctx.fillStyle='#fff1c8';
   ctx.strokeText(Math.ceil(s.count),w/2,h*.48);ctx.fillText(Math.ceil(s.count),w/2,h*.48);
  }
  if((s.phase==='won'||s.phase==='lost')&&!shown){
   const won=s.phase==='won';shown=true;s.phase='result';keys.clear();
   if(won){clears[s.def.id+'-'+s.level]=true;try{localStorage.setItem('bumper-tour-medals-v2',JSON.stringify(clears))}catch{}}
   tone(won?770:180,.3);
   modal(won?'Event cleared':'Event ended',won?s.def.name+' · '+s.time.toFixed(1)+' seconds':s.message||'Try another route.',
    [['World Tour',open],['Retry event',begin]]);
  }
 }
 return{open,frame};
})();
