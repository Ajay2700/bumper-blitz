// Simulation uses metres. X is lateral, Y is course distance, Z is altitude.
const WorldTour=(()=>{
 const events=[
  ['Harbor Grand Prix','Racing',0,'circuit','Race four opponents around the harbor circuit. Finish first.'],
  ['Alpine Gate Rally','Racing',2,'slalom','Cut across the mountain road through every numbered gate.'],
  ['Afterburn Express','Racing',3,'boost','Chain the blue boost gates to beat the sprint clock.'],
  ['Canyon Interceptor','Racing',4,'pursuit','Catch the gold pacer before it escapes through the final arch.'],
  ['Switchback Relay','Racing',1,'relay','Take the baton through every exchange. Stop inside each exchange to hand it over.'],
  ['Tideway Time Trial','Racing',1,'clock','Reach the next timing arch before the clock expires. Each split adds time.'],
  ['Twinline Invitational','Racing',0,'fork','Beat the field on a forked course. The narrow inside bridges cut distance.'],
  ['Freight Exchange','Puzzle worlds',0,'cargo','Push the freight container onto its striped loading dock in each hall.'],
  ['Prism Observatory','Puzzle worlds',2,'mirror','Rotate the three reflector drums with E until every beam points down its marked line.'],
  ['Foundry Interlock','Puzzle worlds',3,'toggle','Use E at a console to flip it and its neighbors. Light all three to release the gate.'],
  ['Beacon Archive','Puzzle worlds',4,'order','Read the numbered towers. Activate them with E in ascending order.'],
  ['Tidal Powerworks','Puzzle worlds',1,'carry','Pick up the power core with E, carry it to the matching socket, and install it with E.'],
  ['Resonance Vault','Puzzle worlds',2,'echo','Watch the console lights pulse. Repeat the sequence with E. The entrance pad replays it.'],
  ['Counterweight Keep','Puzzle worlds',4,'balance','Load the numbered weights onto the scale with E until the indicated mass is reached.'],
  ['Skybridge Traverse','Expeditions',0,'islands','Jump the broken skyway, climbing from island to island to reach extraction.'],
  ['Glacier Ferries','Expeditions',2,'ferry','Time your jumps between sideways-moving ferry decks.'],
  ['Storm Spire','Expeditions',1,'wind','Climb the exposed bridges. Wind pushes sideways in the flagged sectors.'],
  ['Molten Causeway','Expeditions',4,'crumble','Cross the hot plates before they collapse. Solid landing pads serve as checkpoints.'],
  ['Foundry Nightshift','Expeditions',3,'sweep','Jump the rotating sweep arms and cross the factory without exhausting your shields.'],
  ['Aurora Salvage','Expeditions',2,'salvage','Recover every violet crystal from the side platforms before extraction.'],
  ['Lighthouse Rescue','Expeditions',0,'rescue','Find the stranded crew on the side piers and escort them to extraction.']
 ].map(([name,group,theme,rule,help],id)=>({name,group,theme,rule,help,id}));
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function create(id,level=1,variant=0){
  const def=events[id],s={event:true,def,round:def.theme,level,time:0,count:3,phase:'countdown',limit:150+level*15,
   decks:[],goals:[],rooms:[],devices:[],arms:[],gates:[],route:[],length:0,index:0,lap:1,trail:[],trailDistance:0,shields:4,stun:0,boost:0,exchange:0,crew:0,
   checkpoint:{x:0,y:0,z:0},runners:[],message:'',flash:0,interactHeld:false,jumpHeld:false};
  s.rule=def.rule;s.p={id:0,human:true,variant,x:0,y:0,z:0,vz:0,heading:0,ground:null,dash:0,stun:0};
  s.runners=[s.p];s.players=[s.p];
  if(def.group==='Racing')road(s);else if(def.group==='Puzzle worlds')puzzles(s);else expedition(s);
  s.p.x=s.route[0].x;s.p.y=s.route[0].y;s.p.z=s.route[0].z;s.checkpoint={...s.route[0]};
  return s;
 }
 function deck(s,x,y,z,w,d,a=0,slope=0,kind='road'){
  const p={x,y,z,w,d,a,slope,kind,origin:x,phase:s.decks.length*.78,trigger:-1};s.decks.push(p);return p;
 }
 function link(s,a,b,w,kind='road',gap=0){
  const len=distance(a,b);return deck(s,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,w,len+1-gap,Math.atan2(b.x-a.x,b.y-a.y),(b.z-a.z)/len,kind);
 }
 function point(x,y,z=0){return{x,y,z}}
 function goal(s,p,kind='gate'){const o={...p,kind,id:s.goals.length};s.goals.push(o);return o}
 function geometry(p,x,y){
  const c=Math.cos(p.a),sn=Math.sin(p.a),dx=x-p.x,dy=y-p.y;
  return {u:dx*c-dy*sn,v:dx*sn+dy*c};
 }
 function floor(s,x,y,ceiling=Infinity){
  let best=null,height=-Infinity;
  for(const p of s.decks){
   if(p.gone)continue;const {u,v}=geometry(p,x,y);
   if(Math.abs(u)>p.w/2+.08||Math.abs(v)>p.d/2+.08)continue;
   const z=p.z+v*p.slope;if(z>height&&z<=ceiling){best=p;height=z}
  }return best?{p:best,z:height}:null;
 }
 function routeLengths(s){
  s.stations=[0];for(let i=1;i<s.route.length;i++)s.stations.push(s.stations[i-1]+distance(s.route[i-1],s.route[i]));
  s.length=s.stations.at(-1);
 }
 function sample(s,dist){
  dist=clamp(dist,0,s.length);let i=1;while(i<s.route.length-1&&s.stations[i]<dist)i++;
  const a=s.route[i-1],b=s.route[i],t=(dist-s.stations[i-1])/(s.stations[i]-s.stations[i-1]);
  return {...point(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t),heading:Math.atan2(b.x-a.x,b.y-a.y)};
 }
 function road(s){
  const l=s.level,r=s.rule;
  const lap=r==='circuit';
  const points=lap?[[0,0],[0,32],[13,56],[47,62],[72,39],[63,6],[43,-18],[15,-20],[0,0]]:
   Array.from({length:10+l*2},(_,i)=>[i?Math.sin(i*(.58+s.def.id*.036))*17+(i%3-1)*2:0,i*(16+l)]);
  s.route=points.map(([x,y],i)=>point(x,y,i===0||i===points.length-1?0:2.3*Math.sin(i*.67)));
  for(let i=1;i<s.route.length;i++){
   const a=s.route[i-1],b=s.route[i],w=r==='fork'?11:13;link(s,a,b,w);
   deck(s,b.x,b.y,b.z,w,w,0,0,'hub');
   if(r==='fork'&&i%3===1&&i+2<s.route.length)link(s,a,s.route[i+2],4,'bridge');
   if(r==='fork'&&i%3!==0&&i!==s.route.length-1)continue;
   const p={...b};if(r==='slalom'){const side=i%2?1:-1;const ang=Math.atan2(b.x-a.x,b.y-a.y);p.x+=Math.cos(ang)*3.7*side;p.y-=Math.sin(ang)*3.7*side}
   if(r==='relay'&&i%2===1&&i!==points.length-1)continue;
   const g=goal(s,p,r==='relay'?'exchange':r==='boost'?'boost':'gate');g.a=Math.atan2(b.x-a.x,b.y-a.y);
  }
  routeLengths(s);s.laps=lap?l+1:1;
  if(r==='clock')s.limit=9;else if(r==='boost')s.limit=s.length/9.7+4;else s.limit=lap?160+l*38:110;
  if(['circuit','fork','pursuit'].includes(r)){
   for(let i=1;i<=(r==='pursuit'?1:4);i++){
    const run={id:i,variant:(s.p.variant+i)%4,speed:r==='pursuit'?7.4+.24*l:6.8+.28*l+i*.16,
      dist:r==='pursuit'?24:i*.7,offset:r==='pursuit'?0:(i-2.5)*1.5,dash:0,stun:0};
    placeRival(s,run);s.runners.push(run);
   }
  }
 }
 function placeRival(s,r){
  const a=sample(s,r.dist>=s.length*s.laps?s.length:r.dist%s.length);Object.assign(r,a);
  r.x+=r.offset*Math.cos(a.heading);r.y-=r.offset*Math.sin(a.heading);
 }
 function device(s,room,type,x,y,extra={}){
  const o={type,x,y,z:room.z,room:room.id,active:false,...extra};room.parts.push(o);s.devices.push(o);return o;
 }
 function puzzles(s){
  const n=2+s.level;let previous=point(0,0);s.route=[previous];s.limit=135+n*45;
  for(let i=0;i<n;i++){
   const x=Math.sin(i*1.8)*11,y=i*42+18,z=i*.85,mid=point(x,y,z),entrance=point(x,y-13,z),exit=point(x,y+14,z);
   link(s,previous,entrance,6,'bridge');deck(s,x,y,z,22,29,0,0,'hall');
   const room={id:i,x,y,z,exit,parts:[],solved:false,progress:0};s.rooms.push(room);
   s.route.push(entrance,mid,exit);previous=exit;goal(s,exit,'door');
   const rule=s.rule;
   if(rule==='cargo'){device(s,room,'crate',x-3,y-5);device(s,room,'socket',x-3,y+6)}
   if(rule==='carry'){device(s,room,'core',x-7,y-5);device(s,room,'socket',x+7,y+6)}
   if(['order','echo','mirror','toggle','balance'].includes(rule)){
    for(let j=0;j<3;j++){
     const o=device(s,room,'console',x+(j-1)*6.6,y+(j===1?4:-1),{i:j,setting:0});
     if(rule==='mirror'){o.target=(j+i+1)%4;o.setting=(o.target+1+j)%4}
     if(rule==='balance')o.mass=[1,2,4][j];
    }
    if(rule==='toggle'){
     // Start from solved and flip a known combination so every interlock is reachable.
     const taps=[[1],[0,2],[0,1],[1,2],[0,1,2]][i];
     for(const o of room.parts)o.active=taps.reduce((on,j)=>Math.abs(j-o.i)<=1?!on:on,true);
    }
    room.sequence=Array.from({length:rule==='echo'?3+(i%2):3},(_,j)=>(j+(i%3))%3);
    room.mass=[3,5,6,7,3][i];room.replay=0;
    if(rule==='echo')device(s,room,'replay',x,y-8);
   }
  }
  const end=point(previous.x,previous.y+16,previous.z);link(s,previous,end,7);s.route.push(end);goal(s,end,'finish');routeLengths(s);
 }
 function expedition(s){
  const l=s.level,r=s.rule,n=11+l*3;s.route=[];
  for(let i=0;i<n;i++){
   const x=i?Math.sin(i*.73+s.def.id)*6:0,y=i*10,z=.65*(i%5);
   const p=point(x,y,z);s.route.push(p);
   const typ=i===0||i===n-1||i%3===0?'rest':r==='ferry'?'ferry':r==='crumble'?'fragile':'island';
   const w=typ==='rest'?10:8;deck(s,x,y,z,w,9.7,0,0,typ);
   if(i){const prev=s.route[i-1];if(['sweep','wind','salvage','rescue'].includes(r))link(s,prev,p,5,'bridge');
    if(i%3===0&&i!==n-1)goal(s,p,'checkpoint');
   }
   if(r==='sweep'&&i%2===1)s.arms.push({...p,phase:i});
   if(['salvage','rescue'].includes(r)&&i%3===2&&i<n-1){
    const side=i%2?1:-1;const pier=point(x+side*9,y,z);
    link(s,p,pier,3.8,'bridge');deck(s,pier.x,y,z,5,5);
    s.devices.push({...pier,type:r==='rescue'?'crew':'crystal',active:false});
   }
  }
  goal(s,s.route.at(-1),'finish');routeLengths(s);s.limit=110+l*24;
 }
 function notify(s,text){s.message=text;s.flash=1.5}
 function target(s){
  const g=s.goals[s.index];if(!g)return s.route.at(-1);
  const room=s.rooms[s.index];
  if(room&&!room.solved){
   const parts=room.parts;
   if(s.rule==='cargo')return parts[0];
   if(s.rule==='carry')return parts[s.carry?1:0];
   if(['order','echo'].includes(s.rule))return parts[room.sequence[room.progress]];
   return parts.find(o=>!o.active)||g;
  }
  if(g.kind==='finish'){const o=s.devices.find(o=>['crew','crystal'].includes(o.type)&&!o.active);if(o)return o}
  return g;
 }
 function solveRoom(s,r){
  r.solved=true;notify(s,'Airlock open');s.checkpoint=point(r.x,r.y+7,r.z);
 }
 function operate(s,r,action){
  const p=s.p,parts=r.parts,rule=s.rule;
  if(rule==='cargo'){
   const box=parts[0],pad=parts[1],dx=box.x-p.x,dy=box.y-p.y,d=Math.hypot(dx,dy);
   if(d<1.22&&d>.001&&Math.abs(p.z-r.z)<1.1){
    if(Math.abs(dx)>Math.abs(dy))box.x=clamp(p.x+Math.sign(dx)*1.22,r.x-9,r.x+9);
    else box.y=clamp(p.y+Math.sign(dy)*1.22,r.y-11,r.y+11);
   }
   if(distance(box,pad)<1.2)solveRoom(s,r);return;
  }
  if(!action)return;
  const o=parts.find(o=>distance(o,p)<2.1);if(!o)return;
  if(rule==='carry'){
   if(o.type==='core'&&!s.carry){o.active=true;s.carry=true;notify(s,'Core secured')}
   if(o.type==='socket'&&s.carry){s.carry=false;o.active=true;solveRoom(s,r)}return;
  }
  if(o.type==='replay'){r.replay=s.time;r.progress=0;notify(s,'Watch the consoles');return}
  if(rule==='mirror'){o.setting=(o.setting+1)%4;o.active=o.setting===o.target;if(parts.every(v=>v.active))solveRoom(s,r)}
  if(rule==='toggle'){for(const v of parts)if(Math.abs(v.i-o.i)<=1)v.active=!v.active;if(parts.every(v=>v.active))solveRoom(s,r)}
  if(rule==='balance'){o.active=!o.active;const sum=parts.reduce((n,v)=>n+(v.active?v.mass:0),0);if(sum===r.mass)solveRoom(s,r);else notify(s,sum+' / '+r.mass+' tonnes')}
  if(rule==='order'||rule==='echo'){
   if(o.i===r.sequence[r.progress]){o.active=true;r.progress++;if(r.progress===r.sequence.length)solveRoom(s,r)}
   else{for(const v of parts)v.active=false;r.progress=0;notify(s,'Sequence reset')}
  }
 }
 function status(s){
  if(s.flash>0)return s.message;
  const r=s.rooms[s.index];if(r&&!r.solved){
   if(s.rule==='balance')return 'Set scale to '+r.mass+' tonnes';
   if(s.rule==='order')return 'Activate tower '+(r.progress+1)+' of 3';
   if(s.rule==='echo')return 'Replay at entrance · signal '+(r.progress+1)+'/'+r.sequence.length;
   if(s.rule==='mirror')return 'Align each amber beam with its cyan marker';
   return s.rule==='toggle'?'Light all three consoles':s.rule==='cargo'?'Push freight onto the cyan dock':s.carry?'Install core at cyan dock [E]':'Pick up core [E]';
  }
  if(s.rule==='sweep')return s.shields+' shields · cross the sweepers';
  if(s.rule==='pursuit')return 'Close on the gold runner · '+Math.round(distance(s.p,s.runners[1]))+' m';
  if(s.rule==='relay')return 'Hold still on the next exchange pad';
  if(s.rule==='salvage'||s.rule==='rescue')return (s.rule==='salvage'?'Crystals ':'Crew ')+s.devices.filter(o=>o.active).length+'/'+s.devices.length;
  return (s.laps>1?'Lap '+s.lap+'/'+s.laps+' · ':'')+'Checkpoint '+Math.min(s.index+1,s.goals.length)+'/'+s.goals.length;
 }
 function step(s,dt,input={}){
  if(s.phase==='countdown'){s.count-=dt;if(s.count<=0)s.phase='play';return}
  if(s.phase!=='play')return;
  s.time+=dt;s.flash=Math.max(0,s.flash-dt);s.stun=Math.max(0,s.stun-dt);s.boost=Math.max(0,s.boost-dt);
  if(s.time>=s.limit){s.phase='lost';s.message='Time expired';return}
  const p=s.p,prev={x:p.x,y:p.y},room=s.rooms[s.index],act=input.act&&!s.interactHeld;s.interactHeld=!!input.act;
  for(const deck of s.decks){
   if(deck.kind==='ferry'){const old=deck.x;deck.x=deck.origin+1.9*Math.sin(s.time*1.1+deck.phase);if(p.ground===deck)p.x+=deck.x-old}
   if(deck.kind==='fragile'&&deck.trigger>=0){const since=s.time-deck.trigger;deck.gone=since>.85&&since<4.5;if(since>=4.5)deck.trigger=-1}
  }
  p.cd=Math.max(0,(p.cd||0)-dt);p.dash=Math.max(0,p.dash-dt);
  if(input.dive&&!p.cd){p.dash=.32;p.cd=1.6}
  if(input.jump&&!s.jumpHeld&&p.ground){p.vz=8.4;p.ground=null}s.jumpHeld=!!input.jump;
  const dx=input.x||0,dy=input.y||0,len=Math.max(1,Math.hypot(dx,dy)),speed=(s.boost?14:9.4)*(s.stun?.42:1);
  if(dx||dy)p.heading=Math.atan2(dx,dy);
  const wind=s.rule==='wind'&&Math.floor(p.y/10)%3!==0?Math.sin(s.time*1.3)*2.7:0;
  p.x+=(dx/len*speed+(p.dash?Math.sin(p.heading)*7:0)+wind)*dt;
  p.y+=(dy/len*speed+(p.dash?Math.cos(p.heading)*7:0))*dt;
  if(room&&!room.solved&&p.y>room.y+11.4)p.y=room.y+11.4;
  const base=floor(s,p.x,p.y,p.z+.40);
  p.vz-=21*dt;p.z+=p.vz*dt;p.ground=null;
  if(base&&p.z<=base.z+.035&&p.vz<=0){p.z=base.z;p.vz=0;p.ground=base.p;if(base.p.kind==='fragile'&&base.p.trigger<0)base.p.trigger=s.time}
  if(p.z<-7){Object.assign(p,s.checkpoint);p.vz=0;p.ground=null;p.dash=0;notify(s,'Recovered at checkpoint');return}
  p.moving=distance(p,prev)>.001;
  if(room&&!room.solved)operate(s,room,act);
  for(const o of s.devices){if((o.type==='crew'||o.type==='crystal')&&!o.active&&distance(o,p)<1.6&&Math.abs(o.z-p.z)<2){o.active=true;s.crew++;notify(s,o.type==='crew'?'Crew secured':'Crystal secured')}}
  for(const h of s.arms){
   const a=s.time*(1+s.level*.18)+h.phase,x=p.x-h.x,y=p.y-h.y;
   if(s.stun===0&&Math.hypot(x,y)<4.8&&Math.abs(x*Math.cos(a)-y*Math.sin(a))<.56&&p.z-h.z<.9){s.stun=1.2;s.shields--;notify(s,s.shields+' shields remaining');if(!s.shields){s.phase='lost';return}}
  }
  for(const r of s.runners.slice(1)){
   r.dist+=r.speed*dt;placeRival(s,r);
   if(s.rule==='pursuit'&&distance(p,r)<1.9){s.phase='won';return}
   if(r.dist>=s.length*s.laps){s.phase='lost';s.message='Rival reached the finish';return}
  }
  if(s.rule==='rescue'&&s.crew){
   const last=s.trail.at(-1);
   if(!last||distance(p,last)>.22){s.trail.push(point(p.x,p.y,p.z));if(s.trail.length>160)s.trail.shift()}
   let n=0;for(const o of s.devices)if(o.type==='crew'&&o.active){
    const mark=s.trail[Math.max(0,s.trail.length-1-(++n)*7)];
    if(mark){o.follow=mark;o.heading=p.heading}
   }
  }
  const g=s.goals[s.index];if(!g||distance(p,g)>(s.rule==='slalom'?2.4:3.2)||Math.abs(p.z-g.z)>2.6)return;
  if(room&&!room.solved)return;
  if(g.kind==='exchange'){if(dx||dy){s.exchange=0;return}s.exchange+=dt;if(s.exchange<.65)return;s.exchange=0}
  if(g.kind==='finish'&&s.devices.some(o=>['crew','crystal'].includes(o.type)&&!o.active))return;
  if(s.rule==='pursuit')return;
  s.checkpoint={...point(g.x,g.y,g.z)};s.index++;
  if(s.rule==='sweep'&&g.kind==='checkpoint'){s.shields=Math.min(4,s.shields+1);notify(s,'Checkpoint · shield recharged')}
  if(s.rule==='clock')s.limit+=4.5;
  if(s.rule==='boost')s.boost=3;
  if(s.rooms[s.index])s.rooms[s.index].replay=s.time;
  if(s.index===s.goals.length){if(s.lap<s.laps){s.lap++;s.index=0}else s.phase='won'}
 }
 return{events,create,step,target,status,floor,geometry,sample};
})();
