const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
const W=canvas.width,H=canvas.height;
const startBtn=document.getElementById("startBtn"),pauseBtn=document.getElementById("pauseBtn"),soundBtn=document.getElementById("soundBtn"),fsBtn=document.getElementById("fullscreenBtn"),overlay=document.getElementById("overlay"),overlayStart=document.getElementById("overlayStart");
ctx.imageSmoothingEnabled=false;

let running=false,paused=false,sound=true,last=0,keys={left:false,right:false,jump:false},camera=0;
const player={x:80,y:390,w:30,h:38,vx:0,vy:0,onGround:false,character:0};
const characters=[
  {name:"NOVA",body:"#52d6ff",accent:"#fff"},
  {name:"BOLT",body:"#ff6b6b",accent:"#ffe66d"},
  {name:"MOSS",body:"#7be495",accent:"#5b3"},
  {name:"LUNA",body:"#c59bff",accent:"#fff"}
];
const world={width:4300};
const platforms=[
 [0,475,700,65],[820,475,600,65],[1530,475,700,65],[2350,475,750,65],[3220,475,1080,65],
 [300,390,170,22],[560,330,160,22],[940,380,180,22],[1190,310,180,22],
 [1600,385,170,22],[1850,330,190,22],[2140,275,160,22],[2470,380,180,22],
 [2730,315,180,22],[3300,380,180,22],[3550,310,180,22],[3820,250,180,22]
];
let coins=[],enemies=[],particles=[];
function resetWorld(){
  coins=[]; enemies=[]; particles=[]; camera=0;
  [[360,350],[620,290],[980,340],[1230,270],[1640,345],[1890,290],[2180,235],[2510,340],[2770,275],[3340,340],[3590,270],[3860,210],[4100,430]].forEach(([x,y])=>coins.push({x,y,r:9,t:0}));
  [[670,438,"BOLT"],[1050,343,"MOSS"],[1720,353,"BOLT"],[1980,298,"LUNA"],[2600,343,"MOSS"],[3400,343,"BOLT"],[3700,438,"LUNA"]].forEach(([x,y,n])=>enemies.push({x,y,w:28,h:32,vx:-45,name:n,alive:true}));
  Object.assign(player,{x:80,y:420,vx:0,vy:0,onGround:false,character:0});
}
resetWorld();

function beep(freq=440,dur=.06){
  if(!sound)return;
  try{const a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.frequency.value=freq;o.type="square";g.gain.value=.04;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+dur)}catch{}
}
function start(){resetWorld();running=true;paused=false;overlay.classList.add("hidden");beep(660,.1)}
function togglePause(){if(!running)return;paused=!paused;pauseBtn.textContent=paused?"RESUME":"PAUSE"}
function setSound(){sound=!sound;soundBtn.textContent=`SOUND: ${sound?"ON":"OFF"}`;if(sound)beep()}
startBtn.onclick=start;overlayStart.onclick=start;pauseBtn.onclick=togglePause;soundBtn.onclick=setSound;
fsBtn.onclick=()=>{if(!document.fullscreenElement)document.querySelector(".game-shell").requestFullscreen?.();else document.exitFullscreen?.()};

addEventListener("keydown",e=>{
  if(["ArrowLeft","ArrowRight","ArrowUp"," ","a","d","w","p"].includes(e.key))e.preventDefault();
  if(e.key==="p")togglePause();
  if(e.key==="ArrowLeft"||e.key==="a")keys.left=true;
  if(e.key==="ArrowRight"||e.key==="d")keys.right=true;
  if(e.key==="ArrowUp"||e.key==="w"||e.key===" ")keys.jump=true;
  if(e.key==="1")player.character=0;if(e.key==="2")player.character=1;if(e.key==="3")player.character=2;if(e.key==="4")player.character=3;
});
addEventListener("keyup",e=>{
  if(e.key==="ArrowLeft"||e.key==="a")keys.left=false;
  if(e.key==="ArrowRight"||e.key==="d")keys.right=false;
  if(e.key==="ArrowUp"||e.key==="w"||e.key===" ")keys.jump=false;
});
document.querySelectorAll(".touch button").forEach(b=>{
  const k=b.dataset.key;
  b.addEventListener("pointerdown",e=>{e.preventDefault();keys[k]=true});
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>b.addEventListener(ev,e=>{e.preventDefault();keys[k]=false}));
});

function rectHit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function update(dt){
  if(!running||paused)return;
  const speed=210,acc=1100;
  if(keys.left)player.vx-=acc*dt;if(keys.right)player.vx+=acc*dt;
  if(!keys.left&&!keys.right)player.vx*=Math.pow(.001,dt);
  player.vx=Math.max(-speed,Math.min(speed,player.vx));
  if(keys.jump&&player.onGround){player.vy=-470;player.onGround=false;beep(520,.05)}
  player.vy+=1100*dt;player.x+=player.vx*dt;player.y+=player.vy*dt;player.onGround=false;
  for(const p of platforms){
    const r={x:p[0],y:p[1],w:p[2],h:p[3]};
    if(rectHit(player,r)&&player.vy>=0&&player.y+player.h-player.vy*dt<=r.y+4){player.y=r.y-player.h;player.vy=0;player.onGround=true}
  }
  player.x=Math.max(0,Math.min(world.width-player.w,player.x));
  if(player.y>H+100){player.x=80;player.y=380;player.vy=0;beep(160,.12)}
  for(const c of coins){c.t+=dt;if(Math.hypot(player.x+15-c.x,player.y+18-c.y)<25&&!c.got){c.got=true;beep(880,.06);for(let i=0;i<8;i++)particles.push({x:c.x,y:c.y,vx:(Math.random()-.5)*100,vy:-Math.random()*120,life:.4})}}
  for(const e of enemies)if(e.alive){
    e.x+=e.vx*dt;if(e.x<0||e.x>world.width-e.w)e.vx*=-1;
    if(rectHit(player,e)){
      if(player.vy>80&&player.y+player.h<e.y+18){e.alive=false;player.vy=-300;beep(220,.08)}
      else {player.x=Math.max(20,player.x-80);player.vy=-220;beep(120,.12)}
    }
  }
  particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=400*dt;p.life-=dt});particles=particles.filter(p=>p.life>0);
  camera+=(player.x-280-camera)*Math.min(1,dt*5);camera=Math.max(0,Math.min(world.width-W,camera));
  if(player.x>4140){running=false;overlay.classList.remove("hidden");overlay.querySelector("h2").textContent="YOU WIN!";overlay.querySelector("p").textContent="Great run! Press START to play again."}
}
function draw(){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle="#5cc8ff";ctx.fillRect(0,0,W,H);
  ctx.fillStyle="#9ce7ff";for(let i=0;i<12;i++){let x=(i*170-camera*.18)%1100-50;ctx.fillRect(x,100+(i%3)*35,70,12)}
  ctx.fillStyle="#65a84f";ctx.fillRect(0,430,W,110);
  ctx.save();ctx.translate(-camera,0);
  // mountains
  ctx.fillStyle="#3b7c54";for(let x=-100;x<world.width;x+=260){ctx.beginPath();ctx.moveTo(x,475);ctx.lineTo(x+130,250);ctx.lineTo(x+280,475);ctx.fill()}
  for(const p of platforms){ctx.fillStyle="#8b5a2b";ctx.fillRect(p[0],p[1],p[2],p[3]);ctx.fillStyle="#53c64b";ctx.fillRect(p[0],p[1],p[2],7)}
  for(const c of coins)if(!c.got){ctx.fillStyle="#ffd84d";ctx.fillRect(c.x-7,c.y-10,14,20);ctx.fillStyle="#fff3a3";ctx.fillRect(c.x-3,c.y-7,4,14)}
  for(const e of enemies)if(e.alive){
    const col=characters.find(c=>c.name===e.name)||characters[1];ctx.fillStyle=col.body;ctx.fillRect(e.x,e.y,e.w,e.h);ctx.fillStyle="#111";ctx.fillRect(e.x+5,e.y+8,5,5);ctx.fillRect(e.x+18,e.y+8,5,5);ctx.fillStyle=col.accent;ctx.fillRect(e.x+5,e.y+25,18,4)
  }
  // flag
  ctx.fillStyle="#fff";ctx.fillRect(4180,300,6,175);ctx.fillStyle="#ff4d6d";ctx.fillRect(4186,300,65,42);
  const c=characters[player.character];ctx.fillStyle=c.body;ctx.fillRect(player.x,player.y,player.w,player.h);ctx.fillStyle="#111";ctx.fillRect(player.x+6,player.y+8,5,5);ctx.fillRect(player.x+19,player.y+8,5,5);ctx.fillStyle=c.accent;ctx.fillRect(player.x+7,player.y+25,17,5);
  for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/.4);ctx.fillStyle="#ffd84d";ctx.fillRect(p.x,p.y,5,5)}ctx.globalAlpha=1;
  ctx.restore();
  ctx.fillStyle="#fff";ctx.font="12px 'Press Start 2P'";ctx.fillText(`COINS ${coins.filter(c=>c.got).length}/${coins.length}`,18,28);ctx.fillText(`HERO ${characters[player.character].name}  [1-4]`,18,48);
  if(paused){ctx.fillStyle="#0009";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.font="24px 'Press Start 2P'";ctx.fillText("PAUSED",390,270)}
}
function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
