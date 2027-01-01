"use strict";
const $=s=>document.querySelector(s), board=$("canvas"), slider=$("input"), modal=$("aside");
const yt=window.ytgame?.IN_PLAYABLES_ENV?window.ytgame:null;
const base=document.createElement("canvas");
base.width=base.height=1440;
let c=base.getContext("2d");
c.scale(2,2);
const tau=2*Math.PI, ink="#51261c", gold="#ffcf72", red="#bd3021";
function circle(x,y,r,color,w=0){
 c.beginPath();c.arc(x,y,r,0,tau);
 if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
function gradient(y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 return g;
}
function box(x,s,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,x,s,s,r);c.fill();
}
function line(path,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path));
}
const holes=[[61,61],[659,61],[659,659],[61,659]];
function paint(){
 box(0,720,36,gradient(0,720,"#d28a4d","#602516","#280e0b"));
 box(5,710,32,gradient(0,710,"#8e4025","#532015","#893c20"));
 box(14,692,25,gold);box(16,688,23,"#602518");
 box(30,660,18,"#36150f");
 box(38,644,14,gradient(38,644,"#c7894c","#ffda96","#ffe5b0","#ffda96","#daa05b"));
 for(let i=0;i<1600;i++){
  let x=40+Math.random()*510,y=43+Math.random()*634;
  c.fillStyle=i%2?"#a35d1910":"#fffbea25";c.fillRect(x,y,Math.random()*(675-x),Math.random()*1.6);
 }
 c.save();c.translate(360,360);
 for(let i=0;i<4;i++){
  c.rotate(tau/4);
  line("M-198 -243H198 M-198 -211H198",ink,3);
  line("M-198 -237H198",ink,1);
  for(let x of [-198,198]){
   circle(x,-227,17,ink);circle(x,-227,14,"#ffda94");circle(x,-227,11,red);
   circle(x,-227,6,"#ef5a30");
  }
  line("M-265 -265L-116 -116 M-258 -242L-265 -265L-242 -258",ink,3);
  line("M-140 -107A24 24 0 1 0 -107 -140",ink,2);
  for(let x of [-325,325]){circle(x,-325,10,"#36140e");circle(x,-325,7,gold);circle(x,-327,4,"#fff7bb")}
  line("M-48 -340L0 -351L48 -340L0 -329Z",gold,2);
  circle(0,-340,5,gold);
 }
 for(let r of [101,96,86,29])circle(0,0,r,r===96?red:ink,r===96?4:2);
 for(let i=0;i<16;i++){
  c.rotate(tau/16);
  c.fillStyle=i%2?red:ink;c.fill(new Path2D("M0 -84L14 -41L0 -29L-14 -41Z"));
  c.fillStyle="#ffd890";c.fill(new Path2D("M0 -76L9 -43L0 -34Z"));
  circle(0,-91,2,ink);
 }
 circle(0,0,20,red);c.restore();
 for(let [x,y] of holes){
  circle(x,y,28,"#ffdf99");circle(x,y,26,gradient(y-26,52,"#2c1009","#ae6032"));circle(x,y,23,"#150e0b");
 }
}
paint();
c=board.getContext("2d");c.scale(2,2);
function drawPiece({x,y,r,k}){
 const [light,dark,edge]=[
 ["#fffefa","#e6b779","#936033"],["#53505b","#16151b","#09090a"],
 ["#ff7962","#c50627","#80051c"],["#62ffff","#0091ac","#004760"]
 ][k];
 circle(x,y+4,r+1,"#38150555");circle(x,y+2,r,edge);
 circle(x,y,r,gradient(y-r,2*r,light,dark));
 circle(x,y,r*.78,light,1.6);circle(x,y,r*.61,edge,1.2);
 circle(x,y,r*.46,gradient(y-r/2,r,dark,light));
 if(k===3){
  circle(x,y,8,"#ffda70");
  for(let i=0;i<8;i++)circle(x+16*Math.cos(i*tau/8),y+16*Math.sin(i*tau/8),2,"white");
 }
}
let audio,bus,enabled=yt?yt.system.isAudioEnabled():true,muted=false,blocked=false;
function sync(){
 const on=enabled&&!muted&&!blocked&&!document.hidden;
 if(bus)bus.gain.value=on?.2:0;
 $("#waves").setAttribute("d",on?"M15 8q4 4 0 8M18 5q7 7 0 14":"M15 9l7 7m0-7-7 7");
}
function unlock(){
 if(!window.AudioContext)return;
 if(!audio){audio=new AudioContext();bus=audio.createGain();bus.connect(audio.destination);sync()}
 if(audio.state==="suspended")audio.resume().catch(()=>{});
}
function ping(f,d=.06,v=.4){
 if(!bus||!bus.gain.value)return;
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.type="triangle";o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.55,t+d);
 g.gain.value=v;g.gain.exponentialRampToValueAtTime(.001,t+d);
 o.connect(g);g.connect(bus);o.start();o.stop(t+d);
}
$("#sound").onclick=()=>{muted=!muted;unlock();sync();ping(700)};
let level=1,score,turn,coins,striker,phase,aim,points,foul,delay,paused=false,dirty=true;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function piece(x,y,k){return {x,y,k,r:k===3?23:15,vx:0,vy:0}}
function rack(){
 coins=[piece(360,360,2)];
 for(let n of [1,2])for(let i=0;i<6*n;i++){
  let a=i*tau/(6*n),r=n===2&&i%2?54:31*n;
  coins.push(piece(360+r*Math.cos(a),360+r*Math.sin(a),i%2));
 }
 score=[0,0];turn=0;startTurn();
}
function place(x){
 const y=turn?133:587;
 for(let d=0;d<=396;d++)for(let p of [x+d,x-d]){
  if(p<162||p>558)continue;
  const s=piece(p,y,3);
  if(coins.every(o=>distance(o,s)>38))return s;
 }
}
function startTurn(){
 phase="ready";points=0;foul=false;delay=.85;
 striker=place(360);
 if(!striker){turn=1-turn;striker=place(360)}
 slider.value=striker.x;update();
}
function update(){
 dirty=true;
 $("#level").textContent="LV "+level;
 document.querySelectorAll("article").forEach((el,i)=>{
  el.classList.toggle("active",i===turn);el.querySelector("b").textContent=score[i];
 });
 slider.disabled=!!turn||phase!=="ready";
 $("#hint").textContent=phase==="moving"?(foul?"Foul · Turn lost":points?"+"+points+" points":"Shot in play"):turn?"CPU is aiming…":"Slide to position · Drag toward a coin";
}
function fire(a,speed){
 striker.vx=Math.cos(a)*speed;striker.vy=Math.sin(a)*speed;
 coins.push(striker);aim=null;phase="moving";ping(420,.12,.8);update();
}
function plan(){
 let best=-Infinity,choice;
 const skill=1-1/(1+.28*(level-1));
 for(let x=162;x<=558;x+=33){
  const s=place(x);
  if(!s)continue;
  for(let o of coins)for(let [hx,hy] of holes){
   const d=Math.hypot(hx-o.x,hy-o.y),ux=(hx-o.x)/d,uy=(hy-o.y)/d;
   const target={x:o.x-38*ux,y:o.y-38*uy},l=distance(s,target);
   const a=Math.atan2(target.y-s.y,target.x-s.x);
   let alignment=Math.cos(a)*ux+Math.sin(a)*uy;
   if(alignment<.35||l<5)continue;
   function obstruction(p,dx,dy,len,r){
    return coins.some(b=>{
     let i=b.x-p.x,j=b.y-p.y,t=i*dx+j*dy;
     return b!==o&&t>0&&t<len&&Math.abs(i*dy-j*dx)<r;
    });
   }
   let value=alignment-(d+l)/1500+(o.k===2?.22:0)+Math.random()*(1-skill);
   if(obstruction(s,Math.cos(a),Math.sin(a),l,38))value-=4;
   if(obstruction(o,ux,uy,d,30))value-=2;
   if(value>best){
    best=value;choice={s,a,speed:Math.min(1500,Math.sqrt(600*(l+(d+110)/(alignment**2))))};
   }
  }
 }
 if(!choice||best< -1){
  let o=coins[Math.floor(Math.random()*coins.length)];
  choice={s:striker,a:Math.atan2(o.y-striker.y,o.x-striker.x),speed:1450};
 }
 striker=choice.s;
 aim={angle:choice.a+(Math.random()-.5)*(.19*(1-skill)**2+.003),speed:choice.speed};
 dirty=true;
}
function physics(dt){
 let impact=0;
 for(let i=coins.length-1;i>=0;i--){
  const o=coins[i];
  o.x+=o.vx*dt;o.y+=o.vy*dt;
  if(holes.some(([x,y])=>Math.hypot(o.x-x,o.y-y)<25)){
   coins.splice(i,1);
   if(o===striker)foul=true;
   else points+=o.k===2?3:1;
   ping(o===striker?115:o.k===2?1250:830,.24,.9);update();continue;
  }
  for(let key of ["x","y"]){
   const v="v"+key,min=38+o.r,max=720-min;
   if(o[key]<min||o[key]>max){
    o[key]=Math.max(min,Math.min(max,o[key]));
    impact=Math.max(impact,Math.abs(o[v]));
    o[v]=(o[key]===min?1:-1)*Math.abs(o[v])*.8;
   }
  }
  const speed=Math.hypot(o.vx,o.vy),scale=speed?Math.max(0,1-300*dt/speed):0;
  o.vx*=scale;o.vy*=scale;
 }
 for(let i=0;i<coins.length;i++)for(let j=0;j<i;j++){
  const a=coins[i],b=coins[j],x=b.x-a.x,y=b.y-a.y,r=a.r+b.r;
  if(x*x+y*y>=r*r)continue;
  const d=Math.hypot(x,y)||.001,nx=x/d,ny=y/d,h=(r-d)/2;
  a.x-=nx*h;a.y-=ny*h;b.x+=nx*h;b.y+=ny*h;
  const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  if(v<=0)continue;
  impact=Math.max(v,impact);
  a.vx-=nx*v*.95;a.vy-=ny*v*.95;b.vx+=nx*v*.95;b.vy+=ny*v*.95;
 }
 if(impact>70)ping(250+Math.random()*170,.055,Math.min(.7,impact/850));
 if(!coins.some(o=>o.vx||o.vy)){
  coins=coins.filter(o=>o!==striker);score[turn]+=points;
  if(score[turn]>=11){
   phase="done";update();
   if(!turn){
    level++;save();ping(1050,.5,.8);
   }else ping(180,.5,.8);
   show(turn?"CPU wins":"You win!",score.join("  –  ")+(turn?"\nTry level "+level+" again.":"\nA tougher opponent awaits."),turn?"Rematch":"Play level "+level);
  }else{
   if(!points||foul)turn=1-turn;
   startTurn();
  }
 }
}
function draw(){
 c.drawImage(base,0,0,720,720);
 coins.forEach(drawPiece);
 if(phase==="ready"){
  if(aim){
   c.save();c.translate(striker.x,striker.y);c.rotate(aim.angle);
   for(let x=36;x<Math.min(aim.speed*.32,420);x+=15){
    const p={x:striker.x+x*Math.cos(aim.angle),y:striker.y+x*Math.sin(aim.angle)};
    if(p.x<40||p.x>680||p.y<40||p.y>680)break;
    circle(x,0,4,"#004e5e");circle(x,0,2,"white");
   }
   circle(0,0,30,"#004758",6);
   c.beginPath();c.arc(0,0,30,0,tau*aim.speed/1700);c.strokeStyle="#19ffe5";c.lineWidth=5;c.stroke();c.restore();
  }
  drawPiece(striker);
 }
 dirty=false;
}
slider.oninput=()=>{if(!aim&&!turn&&phase==="ready"){striker=place(+slider.value);dirty=true}};
slider.onchange=()=>slider.value=striker.x;
function target(e){
 if(!aim||aim.id!==e.pointerId)return;
 let rect=board.getBoundingClientRect(),x=(e.clientX-rect.left)*720/rect.width-striker.x,y=(e.clientY-rect.top)*720/rect.height-striker.y;
 aim.angle=Math.atan2(y,x);aim.speed=Math.min(1700,Math.hypot(x,y)*5);dirty=true;
}
board.onpointerdown=e=>{
 if(paused||blocked||turn||phase!=="ready"||aim)return;
 unlock();board.setPointerCapture(e.pointerId);aim={id:e.pointerId};target(e);
};
board.onpointermove=target;
board.onpointerup=e=>{
 if(aim?.id!==e.pointerId)return;
 target(e);
 if(aim.speed>150)fire(aim.angle,aim.speed);
 else{aim=null;dirty=true}
};
board.onlostpointercapture=e=>{if(aim?.id===e.pointerId){aim=null;dirty=true}};
function show(title,body,button){
 $("h2").textContent=title;$("p").textContent=body;$("#go").textContent=button;modal.hidden=false;
}
$("#pause").onclick=()=>{
 paused=true;if(!turn)aim=null;
 show("Paused","Move the slider to place your striker. Drag toward your target and release to shoot. Drag farther for more power.\n\nPocket any coin to shoot again. Sinking the striker ends your turn. First to 11 wins.","Resume");
};
$("#go").onclick=()=>{
 unlock();modal.hidden=true;paused=false;dirty=true;
 if(phase==="done")rack();
};
function save(){
 if(yt){
  yt.game.saveData(String(level)).catch(()=>{});
  yt.engagement.sendScore({value:level-1}).catch(()=>{});
 }else try{localStorage.setItem("carromLevel",level)}catch{}
}
let last=0,acc=0;
function frame(t){
 let dt=Math.min(.08,(t-last)/1000);last=t;
 if(!paused&&!blocked&&!document.hidden){
  if(phase==="ready"&&turn){
   delay-=dt;
   if(!aim&&delay<.55)plan();
   if(delay<=0)fire(aim.angle,aim.speed);
  }
  if(phase==="moving"){
   acc+=dt;
   while(acc>=1/240&&phase==="moving"){physics(1/240);acc-=1/240}
   if(phase!=="moving")acc=0;
   dirty=true;
  }
  if(dirty)draw();
 }
 requestAnimationFrame(frame);
}
function suspend(){
 if(!turn)aim=null;
 dirty=true;sync();
}
document.onvisibilitychange=suspend;
async function boot(){
 rack();draw();sync();
 if(yt){
  yt.game.firstFrameReady();
  yt.system.onAudioEnabledChange(v=>{enabled=v;sync()});
  yt.system.onPause(()=>{blocked=true;suspend()});
  yt.system.onResume(()=>{blocked=false;sync()});
 }
 try{
  const saved=Number(yt?await yt.game.loadData():localStorage.getItem("carromLevel"));
  if(Number.isSafeInteger(saved)&&saved>0)level=saved;
 }catch{}
 update();yt?.game.gameReady();requestAnimationFrame(frame);
}
boot();
