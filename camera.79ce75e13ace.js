// Angles are degrees; distance, target height and shoulder offset are metres.
const cockpit = (() => {
  const presets = {
    Chase: {yaw:0,pitch:18,distance:7.3,fov:54,height:1.35,shoulder:0,roll:0},
    Shoulder: {yaw:8,pitch:9,distance:3.6,fov:64,height:1.6,shoulder:.75,roll:0},
    Overhead: {yaw:0,pitch:72,distance:13,fov:48,height:.65,shoulder:0,roll:0},
    Portrait: {yaw:160,pitch:6,distance:4.8,fov:41,height:1.2,shoulder:0,roll:0}
  };
  const fields = {
    yaw:['Orbit',-180,180,1,'°'],pitch:['Elevation',3,85,1,'°'],
    distance:['Distance',2.4,22,.1,' m'],fov:['Field of view',30,92,1,'°'],
    height:['Aim height',.35,3,.05,' m'],shoulder:['Shoulder offset',-2,2,.05,' m'],
    roll:['Roll',-30,30,1,'°']
  };
  const levels = {Balanced:[1,1024],High:[1.5,2048],Ultra:[2,4096],Cinematic:[2,4096]};
  function sanitize(source={}){
    const view={...presets.Chase};
    for(const [key,[,min,max]] of Object.entries(fields)){
      const v=source?.[key];
      if(Number.isFinite(v))view[key]=Math.max(min,Math.min(max,v));
    }
    return view;
  }
  let stored;
  try{stored=JSON.parse(localStorage.getItem('bumper-camera-v1'))}catch{}
  let quality=Object.hasOwn(levels,stored?.quality)?stored.quality:'High';
  const views=[sanitize(stored?.views?.[0]),sanitize(stored?.views?.[1])];
  let selected=0, drag=null;
  const panel=document.querySelector('#camera-panel'), toggle=document.querySelector('#camera-toggle');
  const player=document.querySelector('#camera-player'), preset=document.querySelector('#camera-preset');
  const tier=document.querySelector('#graphics-tier'), surface=document.querySelector('#scene');
  const sliders=new Map();
  function save(){try{localStorage.setItem('bumper-camera-v1',JSON.stringify({quality,views}))}catch{}}
  for(const name of Object.keys(presets))preset.add(new Option(name,name));
  for(const name of Object.keys(levels))tier.add(new Option(name,name));
  for(const [key,[label,min,max,step]] of Object.entries(fields)){
    const row=document.createElement('label'),title=document.createElement('span'),out=document.createElement('output'),input=document.createElement('input');
    title.textContent=label;input.type='range';Object.assign(input,{min,max,step,id:'lens-'+key});
    input.setAttribute('aria-label',label);
    row.append(title,out,input);document.querySelector('#lens-sliders').append(row);
    sliders.set(key,{input,out});
    input.oninput=()=>{views[selected][key]=Number(input.value);sync();save()};
  }
  function sync(){
    const view=views[selected];player.value=String(selected);tier.value=quality;
    preset.value=Object.keys(presets).find(name=>Object.keys(fields).every(k=>presets[name][k]===view[k]))||'custom';
    for(const [key,{input,out}] of sliders){
      input.value=view[key];out.value=Number(view[key].toFixed(2))+fields[key][4];
    }
  }
  player.onchange=()=>{selected=Number(player.value);sync()};
  preset.onchange=()=>{if(presets[preset.value]){views[selected]={...presets[preset.value]};sync();save()}};
  tier.onchange=()=>{quality=tier.value;save()};
  document.querySelector('#lens-reset').onclick=()=>{views[selected]={...presets.Chase};sync();save()};
  function show(open){
    panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    if(open){keys.clear();const ids=game?game.players.map(r=>r.id):[0,1];for(const opt of player.options)opt.disabled=!ids.includes(Number(opt.value));if(!ids.includes(selected))selected=ids[0];sync()}
  }
  toggle.onclick=()=>show(panel.hidden);
  document.querySelector('#lens-close').onclick=()=>{show(false);toggle.focus()};
  function playerAt(x){
    if(!game)return 0;
    const rect=surface.getBoundingClientRect(),players=game.players;
    return players[Math.min(players.length-1,Math.max(0,Math.floor((x-rect.left)/rect.width*players.length)))].id;
  }
  surface.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    selected=playerAt(e.clientX);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    surface.setPointerCapture(e.pointerId);surface.classList.add('orbiting');sync();
  });
  surface.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const view=views[selected];
    view.yaw=((view.yaw-(e.clientX-drag.x)*.4+540)%360)-180;
    view.pitch=Math.max(3,Math.min(85,view.pitch+(e.clientY-drag.y)*.32));
    drag.x=e.clientX;drag.y=e.clientY;sync();
  });
  surface.onlostpointercapture=()=>{drag=null;surface.classList.remove('orbiting');save()};
  surface.addEventListener('wheel',e=>{
    if(toggle.hidden)return;
    e.preventDefault();selected=playerAt(e.clientX);
    const v=views[selected];v.distance=Math.min(22,Math.max(2.4,v.distance*Math.exp(Math.sign(e.deltaY)*.08)));
    sync();save();
  },{passive:false});
  sync();
  return {views,levels,get quality(){return quality},get editing(){return !panel.hidden},show};
})();
