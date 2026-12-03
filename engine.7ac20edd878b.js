const courses=[
 {name:'Spinner Springs',sky:'#ffdda1',road:'#65d5c6',edge:'#268e88',limit:12,len:112},
 {name:'Tumble Tides',sky:'#c6e7ed',road:'#6dc9e7',edge:'#378bb6',limit:8,len:132},
 {name:'Glacier Run',sky:'#bbddff',road:'#9adaa9',edge:'#5495ca',limit:5,len:151},
 {name:'Neon Foundry',sky:'#706aaf',road:'#908ace',edge:'#443171',limit:3,len:165},
 {name:'Crown Canyon',sky:'#f5c3a9',road:'#ffc663',edge:'#d77d42',limit:1,len:182}
];
const coursePatterns=[
 ['sweep','bumper','gap','pendulum'],
 ['gap','sweep','pendulum','bumper','gap'],
 ['pendulum','gap','crusher','sweep'],
 ['crusher','sweep','crusher','gap','pendulum'],
 ['sweep','pendulum','gap','crusher','bumper']
];
function obstacles(round){
 const list=[];
 for(let y=14,i=0;y<courses[round].len-7;y+=13,i++){
  const pattern=coursePatterns[round];
  const type=pattern[i%pattern.length];
  list.push({type,y,x:i%2?-.37:.37,phase:i*1.7});
 }
 return list;
}
function swingAngle(h,t){return Math.sin(t*1.6+h.phase)*1.04}
function hazardX(h,t){
 if(h.type==='sweep')return Math.sin(t*1.9+h.phase)*.68;
 if(h.type==='pendulum')return Math.sin(swingAngle(h,t))*4.45/6;
 return h.type==='crusher'?0:h.x;
}
function hazardBottom(h,t){
 if(h.type==='pendulum')return 4.95-Math.cos(swingAngle(h,t))*4.45-.5;
 if(h.type==='crusher')return Math.max(0,Math.min(1,(Math.sin(t*1.8+h.phase)+.2)*1.6))*3.7;
 return 0;
}
function hitsHazard(h,r,t){
 const dx=Math.abs(r.x-hazardX(h,t));
 if(h.type==='crusher'||h.type==='pendulum'){
  const bottom=hazardBottom(h,t), tall=h.type==='crusher'?1.25:1;
  return dx<(h.type==='crusher'?.49:.15)&&r.z+1.95>bottom&&r.z<bottom+tall;
 }
 return r.z<=.46&&(h.type==='gap'||dx<(h.type==='sweep'?.28:.24));
}
class Tournament{
 constructor(humans=1,variant=0){
  this.round=0;this.roster=Array.from({length:16},(_,i)=>({id:i,human:i<humans,variant:(variant+i)%4}));this.startRound();
 }
 startRound(){
  this.course=courses[this.round];this.hazards=obstacles(this.round);this.time=0;this.phase='countdown';this.count=3;this.finished=[];this.qualified=[];
  this.runners=this.roster.map((entry,i)=>({...entry,x:(i%5-2)*.31,y:-Math.floor(i/5)*1.5,z:0,vz:0,stun:0,contact:null,dash:0,cool:0,done:false,hits:0,jumpHeld:false,finishTime:Infinity}));
 }
 get players(){return this.runners.filter(r=>r.human).sort((a,b)=>a.id-b.id)}
 next(){if(this.phase!=='result'||this.round===courses.length-1||!this.qualified.some(r=>r.human))return false;this.roster=this.qualified;this.round++;this.startRound();return true}
 tick(dt,input={}){
  if(this.phase==='countdown'){this.count-=dt;if(this.count<=0)this.phase='race';return}
  if(this.phase!=='race')return;
  this.time+=dt;
  for(const r of this.runners){
   if(r.done)continue;
   let c=input[r.id]||{};
   if(!r.human){
    const h=this.hazards.find(o=>o.y>r.y-.1);let target=Math.sin(r.id*4)*.62;
    if(h&&h.y-r.y<7&&h.type!=='gap')target=hazardX(h,this.time+.3)>0?-.7:.7;
    c={forward:1,side:Math.max(-1,Math.min(1,(target-r.x)*4)),jump:h&&h.y-r.y<2.5&&h.y-r.y>1.4&&((r.id+Math.floor(h.y))%5!==0||r.hits>0),dive:false};
   }
   r.stun=Math.max(0,r.stun-dt);r.cool=Math.max(0,r.cool-dt);r.dash=Math.max(0,r.dash-dt);
   if(r.stun===0){
    if(c.jump&&r.z===0&&!r.jumpHeld)r.vz=7.5;
    if(c.dive&&r.cool===0){r.dash=.37;r.cool=1.55}
   }
   r.jumpHeld=!!c.jump;
   r.vz-=18*dt;r.z=Math.max(0,r.z+r.vz*dt);if(!r.z)r.vz=0;
   const previousY=r.y;
   r.x=Math.max(-.89,Math.min(.89,r.x+(c.side||0)*1.5*dt));
   const speed=r.human?7.8:5.5+(r.id%5)*.28;
   const recoveryFactor=r.stun?0.35:1;
   const velocity=(c.forward||0)*speed*recoveryFactor+(r.dash?8:0);
   // Keep each starting row in place even if the player hasn't moved yet.
   r.y=Math.max(-6,r.y+velocity*dt);
   const low=Math.min(previousY,r.y),high=Math.max(previousY,r.y);
   for(const h of this.hazards){
    if(h===r.contact||high<h.y||low>h.y+1.15)continue;
    if(!hitsHazard(h,r,this.time))continue;
    r.contact=h;
    r.stun=.55;r.dash=0;r.hits++;
    // A missed jump costs speed. A small recovery hop carries the runner
    // over the opening without relocating the runner or chase camera.
    if(h.type==='gap')r.vz=4.8;
    break;
   }
   if(r.contact&&(r.y<r.contact.y-.05||r.y>r.contact.y+1.2))r.contact=null;
   if(r.y>=this.course.len){
    const fraction=(this.course.len-previousY)/(r.y-previousY);
    r.finishTime=this.time-dt+dt*fraction;
    r.y=this.course.len;
    r.done=true;
    this.finished.push(r);
   }
  }
  this.finished.sort((a,b)=>a.finishTime-b.finishTime||a.id-b.id);
  const complete=this.practice?this.players.every(r=>r.done):this.finished.length>=this.course.limit;
  if(complete||this.time>=90){
   this.qualified=this.finished.slice(0,this.course.limit);this.phase='result';
  }
 }
}
