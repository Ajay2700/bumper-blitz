// The lobby scene is composed in a 1100 by 430 postcard coordinate system.
function drawLobbyArena(ctx, w, h, variant, time = 0) {
  ctx.save();
  ctx.scale(w / 1100, h / 430);
  const ink = '#263746';
  const paper = '#fff5d1';
  const t = Number(time) || 0;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  function poly(points, fill, stroke, weight = 2) {
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke(); }
  }
  function ellipse(x, y, rx, ry, color, stroke, weight = 2) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle = color; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke(); }
  }
  function line(ax,ay,bx,by,color,weight) {
    ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by);
    ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.stroke();
  }
  const sky = ctx.createLinearGradient(0,0,0,430);
  sky.addColorStop(0,'#ffe5aa'); sky.addColorStop(.64,'#fff1cd'); sky.addColorStop(1,'#ffc08e');
  ctx.fillStyle = sky; ctx.fillRect(0,0,1100,430);
  ellipse(825,94,86,86,'#ffdb85');

  function cloud(x,y,s) {
    ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
    ctx.beginPath(); ctx.moveTo(-65,0);
    ctx.bezierCurveTo(-64,-11,-55,-16,-44,-14);
    ctx.bezierCurveTo(-42,-34,-15,-38,-3,-24);
    ctx.bezierCurveTo(10,-41,40,-34,42,-15);
    ctx.bezierCurveTo(57,-19,70,-9,69,0);
    ctx.closePath(); ctx.fillStyle='#fff9e2'; ctx.fill(); ctx.restore();
  }
  cloud(477,79,.65); cloud(964,59,.72); cloud(640,120,.44);
  cloud(272,42,.50); cloud(1080,128,.79); cloud(50,184,.59);
  // Distant mesas have flattened tops and eroded faceted sides.
  function mesa(x,y,s,front,side,top) {
    const p = a => a.map(([u,v])=>[x+u*s,y+v*s]);
    poly(p([[-55,5],[-38,-6],[33,-7],[52,2],[42,40],[29,46],[19,88],[-26,87],[-41,32]]),front);
    poly(p([[52,2],[35,9],[24,48],[13,55],[6,88],[19,88],[29,46],[42,40]]),side);
    poly(p([[-55,5],[-38,-6],[33,-7],[52,2],[29,11],[-30,12]]),top);
  }
  mesa(490,253,.55,'#edb99a','#e1a788','#f8d1a8');
  mesa(658,211,1.04,'#efbd9c','#e5ae90','#f8d7af');
  mesa(985,203,1.2,'#ecaf8d','#e1a182','#f5c69d');
  mesa(1084,192,1.03,'#edb99a','#e5a987','#f8d1a8');
  mesa(418,333,.72,'#edac88','#dc977c','#f8c29a');
  mesa(527,347,.99,'#e9a280','#d89179','#ffc89b');
  mesa(1010,326,1.42,'#eda07d','#dc8c76','#ffbd91');
  // Course segments are quadrilateral slabs with candy-striped outside bumpers.
  function slab(a,b,c,d,depth,face,side,top) {
    const low = ([x,y])=>[x,y+depth];
    poly([d,c,low(c),low(d)],face,ink,2);
    poly([b,c,low(c),low(b)],side,ink,2);
    poly([a,b,c,d],top,ink,2);
  }
  const mix = (a,b,n)=>[a[0]+(b[0]-a[0])*n,a[1]+(b[1]-a[1])*n];
  function curb(a,b,c,d,count,color) {
    for (let i=0; i<count; i++) {
      poly([mix(a,b,i/count),mix(a,b,(i+1)/count),mix(d,c,(i+1)/count),mix(d,c,i/count)],i%2?paper:color);
    }
  }
  function ballPost(x,y,s) {
    ellipse(x+2*s,y+2*s,11*s,3*s,'#188e97');
    line(x,y,x,y-24*s,ink,8*s); line(x,y-2*s,x,y-23*s,'#f6b237',4*s);
    ellipse(x,y-25*s,7*s,7*s,'#ff6365',ink,1.6*s);
    ellipse(x-2*s,y-27*s,2*s,2*s,'#ffb49a');
  }
  function flag(x,y,s) {
    line(x,y,x,y-42*s,ink,3*s);
    poly([[x,y-42*s],[x+22*s,y-40*s],[x+14*s,y-32*s],[x+22*s,y-27*s],[x,y-29*s]],'#fa715d',ink,1.6*s);
  }
  // Far finish arch.
  slab([947,110],[1104,76],[1152,101],[997,141],12,'#167c8b','#136b81','#6ed8c7');
  curb([951,110],[1104,77],[1111,80],[958,114],12,'#ed7769');
  ctx.save();
  ctx.transform(1,-.225,0,1,1010,104);
  ctx.fillStyle=ink; ctx.fillRect(-3,-45,6,46); ctx.fillRect(62,-45,6,47);
  ctx.fillStyle='#ffcd54'; ctx.fillRect(-1,-45,2,43); ctx.fillRect(64,-45,2,45);
  ctx.fillStyle=ink;ctx.fillRect(-5,-55,74,15);
  for(let i=0;i<10;i++) for(let j=0;j<2;j++){
    ctx.fillStyle=(i+j)%2?ink:paper;ctx.fillRect(-3+i*7,-53+j*5.5,7.2,5.7);
  }
  ctx.restore();
  slab([843,157],[937,116],[987,143],[898,190],13,'#208598','#145f76','#45c8bd');
  curb([846,157],[937,117],[944,120],[853,161],10,'#fd8f6e');
  ballPost(911,145,.58); ballPost(941,146,.58);
  flag(866,155,.58);
  slab([678,180],[828,150],[905,193],[749,232],17,'#18969d','#166c84','#5bdbcd');
  curb([682,181],[829,151],[836,155],[689,186],12,'#f48771');
  curb([745,225],[897,188],[904,192],[750,231],12,'#ff9274');

  function spinner(x,y,s,angle) {
    ctx.save(); ctx.translate(x,y);ctx.scale(s,s);
    ellipse(4,1,30,10,'#28a8a7');
    ellipse(0,-1,16,6,'#237e8c',ink);
    poly([[-13,-4],[-13,-18],[13,-18],[13,-4],[8,0],[-8,0]],'#e58f2e',ink);
    ellipse(0,-18,13,5,'#ffcf56',ink);
    const dx=Math.cos(angle)*49, dy=Math.sin(angle)*14;
    line(-dx,-19-dy,dx,-19+dy,ink,12);
    line(-dx,-19-dy,dx,-19+dy,'#fc786b',8);
    for (const frac of [-.82,-.37,.37,.82]) {
      line(dx*frac,-19+dy*frac,dx*(frac+.08),-19+dy*(frac+.08),paper,8);
    }
    ellipse(0,-21,8,4,'#ffcf56',ink,1.4);
    ctx.restore();
  }
  spinner(809,186,.86,.52+Math.sin(t*.22)*.22);
  // A staggered bridge connects the middle course to the main floating pad.
  slab([545,233],[667,187],[740,232],[617,284],21,'#2a9ca4','#166d81','#71e0ce');
  curb([548,233],[666,189],[673,193],[555,238],12,'#f77668');
  curb([610,277],[731,226],[739,231],[617,283],12,'#f77668');
  for (let i=0;i<3;i++){
    const x=602+i*25, y=230-i*9.8;
    poly([[x,y],[x+6,y-3],[x+16,y+3],[x+15,y+11],[x+9,y+13],[x+10,y+6]],'#e8f8db');
  }
  flag(563,229,.7);
  ballPost(705,240,.82);
  // Foreground launch island.
  const rim=[[502,326],[712,269],[900,307],[945,329],[939,354],[707,422],[513,370],[492,351]];
  const band=rim.map(([x,y])=>[x,y+15]);
  poly(band,'#175a6b',ink,3.5);
  poly([[492,351],[513,370],[707,422],[707,438],[513,386],[492,365]],'#187983',ink,2.2);
  poly([[707,422],[939,354],[939,368],[707,438]],'#176174',ink,2.2);
  poly(rim,'#46c7bb',ink,3.5);
  poly([[502,326],[712,269],[900,307],[945,329],[712,395]],'#72e3cd',ink,2.5);
  curb([502,326],[712,269],[725,272],[516,330],14,'#ff9b74');
  curb([712,395],[945,329],[941,341],[712,407],16,ink);
  curb([502,326],[712,395],[712,407],[496,337],14,ink);
  poly([[521,324],[712,274],[886,309],[926,327],[712,387]],null,'#b8f2dc',2);
  ellipse(762,343,66,14,'#38b7a9');

  // Sparse print flecks and sparks keep the large floating scene playful.
  function spark(x,y,r) {
    poly([[x,y-r],[x+r*.23,y-r*.25],[x+r*.74,y],[x+r*.23,y+r*.22],[x,y+r],[x-r*.23,y+r*.22],[x-r*.74,y],[x-r*.23,y-r*.25]],paper,ink,1.5);
  }
  spark(704,126,11); spark(856,240,9); spark(685,151,5);
  if(typeof drawRacer==='function') {
    drawRacer(ctx,880,158,35,1,t);
    drawRacer(ctx,665,214,47,2,t+.3);
    drawRacer(ctx,768,343,195,variant,t);
  }
  ctx.restore();
}
