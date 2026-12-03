const $=s=>document.querySelector(s),scene=$('#scene'),ctx=scene.getContext('2d');
let variant=0,mode=1,game=null,paused=false,sound=true,audioCtx,clock=0,last=0,shown=false;
const keys=new Set(),names=['Nova','Ripple','Ember','Sprig'];
function tone(freq,dur=.1){if(!sound||!audioCtx)return;const o=audioCtx.createOscillator(),v=audioCtx.createGain();o.type='triangle';o.frequency.value=freq;o.connect(v);v.connect(audioCtx.destination);v.gain.setValueAtTime(.09,audioCtx.currentTime);v.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+dur);o.start();o.stop(audioCtx.currentTime+dur)}
function wake(){
 try{
  if(!audioCtx&&window.AudioContext)audioCtx=new AudioContext();
  if(audioCtx?.state==='suspended')audioCtx.resume().catch(()=>{});
 }catch{audioCtx=null}
}
function poly(c,pts,color,edge='#30352b',width=2){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}}
function oval(c,x,y,rx,ry,color,line){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();if(line){c.strokeStyle=line;c.lineWidth=2;c.stroke()}}
function cardArt(canvas,i){
 const c=canvas.getContext('2d');canvas.width=480;canvas.height=190;c.scale(2,2);const colors=['#ffe0a4','#b5e5ed','#c9eaff','#9184c0','#ffcc9e'];c.fillStyle=colors[i];c.fillRect(0,0,240,95);
 for(let k=0;k<4;k++){const x=12+k*70;oval(c,x,22+k%2*6,18,6,'#fff3d3');oval(c,x+4,18+k%2*6,10,8,'#fff3d3')}
 const co=courses[i];poly(c,[[-15,76],[165,24],[267,55],[69,114]],co.edge);poly(c,[[-15,66],[165,14],[267,45],[69,104]],co.road);
 for(let j=0;j<6;j++){const x=12+29*j;poly(c,[[x,59-j*8],[x+14,55-j*8],[x+21,58-j*8],[x+7,62-j*8]],j%2?'#fff5cc':'#383c32',null)}
 if(i===0){for(const [x,y,a] of [[78,64,-.22],[160,41,.24]]){c.save();c.translate(x,y);oval(c,0,4,15,5,'#337d72');c.rotate(a);poly(c,[[-39,-5],[37,-5],[39,2],[-37,3]],'#ff795f');oval(c,0,-5,8,6,'#ffd156','#38372a');c.restore()}}
 if(i===1){for(const [x,y] of [[65,70],[113,56],[165,41]]){poly(c,[[x-14,y-25],[x,y-30],[x+15,y-24],[x+15,y],[x,y+5],[x-14,y]],'#db628c');poly(c,[[x-14,y-25],[x,y-30],[x+15,y-24],[x,y-19]],'#ffabbb');}}
 if(i===2||i===3){
  for(const [x,y] of [[76,65],[155,44]]){
   poly(c,[[x-22,y],[x-22,y-31],[x+22,y-43],[x+22,y-13],[x+18,y-12],[x+18,y-37],[x-18,y-27],[x-18,y-1]],i===2?'#8fa8bf':'#443457');
   if(i===2){c.fillStyle='#395775';c.fillRect(x,y-33,2,18);oval(c,x,y-14,7,7,'#b4edff','#45688c')}
   else poly(c,[[x-12,y-25],[x+12,y-32],[x+12,y-17],[x-12,y-10]],'#ffad37');
  }
 }
 if(i===4){for(const x of [81,153]){const y=x===81?64:45;poly(c,[[x,y],[x,y-32],[x+6,y-33],[x+6,y]],'#f5794d');}poly(c,[[80,36],[160,14],[160,25],[80,48]],'#faf3c7');for(let j=0;j<8;j++){const x=81+j*10,y=36-j*2.75;poly(c,[[x,y+(j%2)*5],[x+9,y-2+(j%2)*5],[x+9,y+3+(j%2)*5],[x,y+5+(j%2)*5]],'#30332c',null)}}
}
courses.forEach((co,i)=>{
 const card=document.createElement('button');
 card.className='card';card.title='Practice '+co.name;card.setAttribute('aria-label',card.title);
 card.innerHTML='<canvas></canvas><div><small>ROUND 0'+(i+1)+'</small><h3>'+co.name+'</h3></div>';
 $('#cards').append(card);cardArt(card.firstChild,i);
 card.onclick=()=>start(i);
});
names.forEach((n,i)=>{const b=document.createElement('button');b.title=n;b.setAttribute('aria-label','Choose '+n);b.innerHTML='<canvas width="80" height="80"></canvas>';$('#racers').append(b);drawRacer(b.firstChild.getContext('2d'),40,79,77,i,0);b.onclick=()=>{variant=i;select();tone(420+i*60)}});
function select(){document.querySelectorAll('.racers button').forEach((b,i)=>{b.classList.toggle('active',variant===i);b.setAttribute('aria-pressed',variant===i)});document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',+b.dataset.mode===mode);b.setAttribute('aria-pressed',+b.dataset.mode===mode)})}select();
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=+b.dataset.mode;select()});
$('#audio').onclick=()=>{wake();sound=!sound;$('#audio').textContent='♫　Sound '+(sound?'on':'off');$('#audio').setAttribute('aria-pressed',String(sound));tone(580)};
function modal(title,body,actions){
 const dialog=$('#dialog');
 dialog.innerHTML='<div class="modal"><h2 id="dialog-title"></h2><p></p></div>';
 dialog.querySelector('h2').textContent=title;
 dialog.querySelector('p').innerHTML=body;
 for(const [index,[label,action]] of actions.entries()){
  const button=document.createElement('button');
  button.textContent=label;
  if(index===0)button.className='primary';
  button.onclick=()=>{dialog.close();action()};
  dialog.firstChild.append(button);
 }
 dialog.showModal();
}
$('#dialog').addEventListener('cancel',event=>{
 if(game&&!paused){event.preventDefault();return}
 paused=false;
 keys.clear();
});
function inRace(on){$('.lobby').hidden=on;$('#hud').hidden=!on;$('#pause').hidden=!on;$('.touch').hidden=!on;$('.below').hidden=on;$('#hero').style.height=on?'min(76vh,760px)':'';$('#controls').disabled=on}
function start(practiceRound){cockpit.show(false);wake();tone(440);keys.clear();game=new Tournament(mode,variant);game.practice=Number.isInteger(practiceRound);if(game.practice){game.round=practiceRound;game.startRound()}paused=shown=false;simulationDebt=0;inRace(true);$('#start').blur()}
function lobby(){const wasEvent=game?.event;cockpit.show(false);game=null;paused=false;keys.clear();inRace(false);if(wasEvent){tourMenu.open();return}$('#start').focus()}
$('#start').onclick=start;
$('#controls').onclick=()=>modal('How to play','Qualify in the top 12, 8, 5 and 3, then win the final. Choose a course card to practice.<br>Jump over gaps and dodge the moving bumpers.<br><strong>P1</strong> · WASD, Space to jump, F to dive<br><strong>P2</strong> · Arrow keys, Enter to jump, / to dive',[['Got it',()=>{}]]);
function pause(){if(!game||game.phase==='result')return;if(paused){$('#dialog').close();paused=false;return}paused=true;keys.clear();modal('Race paused','Your tournament is on hold.',[['Resume',()=>{paused=false}],['Leave race',lobby]])}
$('#pause').onclick=pause;window.addEventListener('blur',()=>{keys.clear();if(game&&!paused&&game.phase!=='result')pause()});
window.addEventListener('keydown',e=>{if(cockpit.editing){if(e.code==='Escape')cockpit.show(false);return}if(!game)return;if(e.code==='Escape'&&!e.repeat&&!$('#dialog').open){e.preventDefault();pause();return}if(!paused&&game.phase!=='result'&&['Space','Enter','Slash','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyW','KeyA','KeyS','KeyD','KeyF','KeyE'].includes(e.code)){e.preventDefault();keys.add(e.code)}});window.addEventListener('keyup',e=>keys.delete(e.code));
document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onlostpointercapture=()=>keys.delete(b.dataset.key)});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){keys.clear();if(game&&!paused&&game.phase!=='result')pause()}
 last=0;
});
function input(up,down,left,right,jump,dive){return {forward:+keys.has(up)-.55*keys.has(down),side:+keys.has(right)-keys.has(left),jump:keys.has(jump),dive:keys.has(dive)}}
function result(){shown=true;
 if(game.practice){
  const order=[...game.finished,...game.runners.filter(r=>!r.done).sort((a,b)=>b.y-a.y)];
  const summary=game.players.map(r=>'P'+(r.id+1)+' placed '+(order.indexOf(r)+1)+' of '+order.length).join(' · ');
  const round=game.round;modal('Practice complete',summary,[['Race again',()=>start(round)],['Lobby',lobby]]);return;
 }
const survivors=game.qualified.filter(r=>r.human),final=game.round===courses.length-1;const a=survivors.map(r=>'P'+(r.id+1)).join(' & ');const winner=game.qualified[0];tone(survivors.length?740:240,.35);modal(final?(winner?.human?'Crown secured!':'Final results'):(survivors.length?'Qualified!':'Knocked out!'),final?(winner?(winner.human?'P'+(winner.id+1):names[winner.variant]+' (bot)')+' wins the tournament.':'Time expired before anyone finished.'):survivors.length?a+' advance to '+courses[game.round+1].name+'.':(game.time>=90?'Time expired before you finished.':'The qualifying spots are full.'),[...(!final&&survivors.length?[['Next round',()=>{game.next();shown=false;keys.clear()}]]:[['Race again',start]]),['Lobby',lobby]])}
function raceView(c,w,h,r){
 const co=game.course,cam=r.y-4;
 c.fillStyle=co.sky;c.fillRect(0,0,w,h);
 for(let j=0;j<8;j++){const x=(j*.171%1)*w,y=(.09+j%3*.04)*h;oval(c,x,y,w*.04,h*.014,'#fff4d5');oval(c,x,y-h*.012,w*.022,h*.018,'#fff4d5')}
 for(let i=0;i<12;i++){const x=i*w/10;poly(c,[[x-w*.17,h*.42],[x-w*.05,h*(.22+.035*(i%4))],[x+w*.045,h*(.225+.035*(i%4))],[x+w*.15,h*.42]],'#d79e80',null)}
 function pt(x,y,z=0){const scale=1/(1+(y-cam)*.077);return [w*(.5+x*.53*scale),h*(.255+.76*scale-z*.077*scale),scale]}
 function strip(x1,x2,y1,y2,col){poly(c,[pt(x1,y1),pt(x1,y2),pt(x2,y2),pt(x2,y1)],col,null)}
 const far=Math.min(co.len+6,cam+120),near=cam-1;
 strip(-1.075,1.075,near,far,co.edge);strip(-1,1,near,far,co.road);
 for(let y=Math.ceil(near/2)*2;y<far;y+=2){const end=Math.min(far,y+2);strip(-1.02,-.95,y,end,(y%4)?'#fff4cd':'#384139');strip(.95,1.02,y,end,(y%4)?'#fff4cd':'#384139');if(y%8===0){strip(-.012,.012,y,end,'#ffffff70');strip(-.94,.94,y,y+.055,'#344d442b')}}
 if(co.len<far){for(let i=0;i<12;i++)for(let j=0;j<2;j++)strip(-1+i/6,-1+(i+1)/6,co.len+j*.6,co.len+(j+1)*.6,(i+j)%2?'#343b32':'#fff5cb')}
 const items=[...game.hazards.map(o=>({h:o,y:o.y})),...game.runners.map(o=>({r:o,y:o.y}))].filter(v=>v.y>cam-2&&v.y<far).sort((a,b)=>b.y-a.y);
 for(const item of items){
  if(item.h){const o=item.h;if(o.type==='gap'){strip(-1,1,o.y,o.y+1.15,co.sky);strip(-1,1,o.y-.18,o.y,'#a25544');continue}
   const [x,y,s]=pt(hazardX(o,game.time),o.y),a=w*s*(o.type==='sweep'?.14:.12),b=h*s*.075;
   if(o.type==='crusher'||o.type==='pendulum'){const bottom=hazardBottom(o,game.time);const [hx,hy]=pt(hazardX(o,game.time),o.y,bottom);const width=w*s*(o.type==='crusher'?.25:.052);c.fillStyle='#ffaf48';c.fillRect(hx-width,hy-b,width*2,b);continue}
   if(o.type==='sweep'){const [lx,ly]=pt(-.86,o.y);const [rx]=pt(.86,o.y);c.fillStyle='#36695c';c.fillRect(lx,ly-2,rx-lx,4)}
   oval(c,x,y,a*1.1,b*.32,'#354c434d');c.fillStyle=o.type==='sweep'?'#e26249':'#b9497e';c.strokeStyle='#3c3931';c.lineWidth=Math.max(1,2*s);c.beginPath();c.roundRect(x-a,y-b,a*2,b,a*.1);c.fill();c.stroke();oval(c,x,y-b,a,b*.3,o.type==='sweep'?'#ffa07b':'#ff9bbc','#42382e');c.fillStyle='#ffdfab';c.fillRect(x-a*.65,y-b*.7,a*.22,b*.55);continue}
  const o=item.r,[x,y,s]=pt(o.x,o.y,o.z),floor=pt(o.x,o.y)[1],size=Math.min(w*.19,h*.265)*s;
  oval(c,x,floor,size*.34,size*.09,'#224e4544');drawRacer(c,x,y,size,o.variant,game.time*(o.stun?0:2));if(o.human){c.fillStyle='#283329';c.font='bold '+Math.max(10,size*.14)+'px system-ui';c.textAlign='center';c.fillText('P'+(o.id+1),x,y-size-5)}
 }
 if(game.phase==='countdown'){c.textAlign='center';c.font='1000 '+Math.min(w*.19,h*.2)+'px system-ui';c.lineWidth=5;c.strokeStyle='#262b24';c.strokeText(Math.ceil(game.count),w/2,h*.5);c.fillStyle='#fff4b4';c.fillText(Math.ceil(game.count),w/2,h*.5)}
}
const renderWorld = typeof THREE === 'undefined' ? null : createRaceWorld($('#world'));
$('#camera-toggle').hidden=!renderWorld;
let simulationDebt=0;
function frame(now){

 const dt=last?Math.max(0,Math.min(.2,(now-last)/1000)):0;last=now;clock+=dt;
 const w=scene.clientWidth,h=scene.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(scene.width!==Math.round(w*dpr)||scene.height!==Math.round(h*dpr)){scene.width=Math.round(w*dpr);scene.height=Math.round(h*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.save();
 ctx.clearRect(0,0,w,h);
 if(game?.event||!$("#arcade-room").hidden){tourMenu.frame(dt,w,h);ctx.restore();requestAnimationFrame(frame);return}
 if(!game){if(!renderWorld?.(null,variant,clock,w,h))drawLobbyArena(ctx,w,h,variant,clock)}
 else{
  const human=game.players;
  if(!paused&&!cockpit.editing){const old=game.phase,hit=human.reduce((s,r)=>s+r.hits,0);const controls=[input('KeyW','KeyS','KeyA','KeyD','Space','KeyF'),input('ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Slash')];simulationDebt+=dt;while(simulationDebt>=1/120){game.tick(1/120,controls);simulationDebt-=1/120}if(old==='countdown'&&game.phase==='race')tone(650);if(human.reduce((s,r)=>s+r.hits,0)>hit)tone(120,.16)}
  const ranks=[...game.finished,...game.runners.filter(r=>!r.done).sort((a,b)=>b.y-a.y)];
  const hud=(game.practice?'Practice · R':'R')+(game.round+1)+' · '+game.course.name+'　|　'+human.map(r=>'P'+(r.id+1)+' #'+(ranks.indexOf(r)+1)).join('　')+(game.practice?'':'　·　Top '+game.course.limit)+'　·　'+Math.max(0,Math.ceil(90-game.time))+'s';
  if($('#hud').textContent!==hud)$('#hud').textContent=hud;
  const rendered=renderWorld?.(game,variant,clock,w,h);
  if(rendered && game.phase==="countdown"){ctx.textAlign="center";ctx.font="900 "+Math.min(112,h*.2)+"px system-ui";ctx.lineWidth=6;ctx.strokeStyle="#263447";ctx.fillStyle="#fff1a1";human.forEach((_,i)=>{const x=w*(i+.5)/human.length;ctx.strokeText(Math.ceil(game.count),x,h*.48);ctx.fillText(Math.ceil(game.count),x,h*.48)})}
  if(!rendered)human.forEach((r,i)=>{const width=w/human.length;ctx.save();ctx.translate(width*i,0);ctx.beginPath();ctx.rect(0,0,width,h);ctx.clip();raceView(ctx,width,h,r);ctx.restore()});
  if(human.length===2){ctx.fillStyle='#35382d';ctx.fillRect(w/2-2,0,4,h)}
  if(game.phase==='result'&&!shown)result();
 }
 ctx.restore();requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
