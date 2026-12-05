"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const art=ArcadeArt, canvas=$("world"), c=canvas.getContext("2d");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse=matchMedia("(pointer: coarse)").matches;
  const patterns=[
    [[0,53,99,42,-21,-80,-35,30,89,44,-20,-84],48,27],
    [[0,-58,-101,-43,20,89,48,-17,-81,-44,29,85],55,31],
    [[0,60,15,-51,-95,-21,42,97,34,-29,-89,-45],61,33]
  ];
  const gravity=736, hopPower=392, springPower=552, boostPower=493;
  const held=new Set(),pointers=new Map(), motes=[];
  let width=480,height=260,mode="idle",map=0,pilot=0,platforms=[],rings=[],time=0;
  let px=0,z=0,vx=0,vz=0,face=1,camera=0,peak=0,checkpoint=0,collected=0,chain=0,charge=1;
  let trail=0,noticeTime=0,goal=0,lastPad=-1,runClock=0,stepBank=0,lastFrame=null;
  let previousHUD="",lastBest=0;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const metres=value=>Math.max(0,Math.round(value/6));
  const digits=n=>String(n).padStart(3,"0");
  function read(key,fallback){try{const value=localStorage.getItem("updraft."+key);return value===null?fallback:Number(value)}catch{return fallback}}
  function write(key,value){try{localStorage.setItem("updraft."+key,String(value))}catch{}}
  function storedChoice(key,count){const n=read(key,0);return Number.isInteger(n)&&n>=0&&n<count?n:0}
  map=storedChoice("map",3);pilot=storedChoice("pilot",4);
  function resize(){
    const bounds=canvas.getBoundingClientRect();
    const scale=Math.min(bounds.width/320,Math.max(1.7,bounds.height/280));
    width=Math.max(320,Math.round(bounds.width/scale));height=Math.max(138,Math.round(bounds.height/scale));
    canvas.width=width;canvas.height=height;c.imageSmoothingEnabled=false;
  }
  function generate(){
    const [path,step,count]=patterns[map];let elev=0;
    platforms=Array.from({length:count},(_,i)=>{
      if(i)elev+=step+((i*7+map)%13);
      const terminal=i===count-1,anchor=i>0&&i%8===0;
      const type=terminal?"gate":anchor?"save":i%5===2?"spring":(i%5===4&&map!==0)?"drift":"pad";
      const pad={x:path[i%path.length],z:elev,width:i===0?106:terminal?73:anchor?66:57-(i%4)*3,type,hit:0,i};
      return pad;
    });
    goal=elev;
    rings=platforms.filter(p=>p.i%3===1).map(p=>({x:p.x,z:p.z+28,got:false}));
  }
  function padX(p){return p.type==="drift"?p.x+Math.sin(runClock*1.22+p.i)*16:p.x}
  function toY(v){return height-29+camera-v}
  function particles(x,y,color,count,speed=65){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2;const s=speed*(.25+Math.random()*.75);
      motes.push({x,z:y,vx:Math.cos(a)*s,vz:Math.sin(a)*s+15,life:.26+Math.random()*.3,color})}
  }
  function tell(msg){$("toast").textContent=msg;$("a11y").textContent=msg;noticeTime=1.2}
  function clearInput(){held.clear();pointers.clear()}
  function hud(){
    const alt=metres(peak),info=alt+"-"+charge;if(previousHUD===info)return;previousHUD=info;
    $("altitude").textContent=digits(alt);$("cells").textContent=charge?"BOOST ●":"BOOST ○";
  }
  function ui(){
    const playing=mode==="play",idle=mode==="idle";
    $("hud").hidden=!playing;$("touch").hidden=!playing;$("splash").hidden=!idle;$("result").hidden=playing||idle;
    $("status").textContent=({idle:"STANDBY",play:"IN RUN",paused:"PAUSED",lost:"RUN OVER",won:"SUMMIT"})[mode];
    document.querySelectorAll(".maplist button").forEach(b=>b.disabled=!idle);$("lockerBtn").disabled=!idle;
    if(!playing){clearInput();$("toast").textContent=""}
  }
  function record(){
    const best=Math.max(lastBest,metres(peak));
    if(best>lastBest){lastBest=best;write("best."+map,best)}
    $("best").textContent=digits(lastBest)+" m";
  }
  function selectMap(i){
    map=i;write("map",map);generate();lastBest=Math.max(0,read("best."+map,0)||0);
    $("mapTitle").textContent=art.maps[i].name;$("sceneTag").textContent="0"+(i+1)+" / "+art.maps[i].label;
    $("best").textContent=digits(lastBest)+" m";
    document.querySelectorAll(".maplist button").forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
  }
  function start(fromCheckpoint=false){
    if(!fromCheckpoint){
      generate();checkpoint=0;collected=0;peak=0;runClock=0;
    }else{
      rings.forEach(r=>{if(r.z>platforms[checkpoint].z)r.got=false});
      collected=rings.filter(r=>r.got).length;
    }
    const pad=platforms[checkpoint];px=pad.x;z=pad.z;vx=0;vz=hopPower;camera=Math.max(0,z-height*.23);
    charge=1;chain=0;trail=0;lastPad=checkpoint;face=1;stepBank=0;clearInput();motes.length=0;
    mode="play";ui();hud();$("screen").focus({preventScroll:true});Radio.gameStart();
    if(!fromCheckpoint)tell("Reach the summit · "+metres(goal)+" m");
  }
  function overlay(state,title,body,action){
    mode=state;ui();$("resultTag").textContent=art.maps[map].name.toUpperCase();
    $("resultTitle").textContent=title;$("resultLine").textContent=body;$("resume").textContent=action;$("resume").focus({preventScroll:true});
  }
  function pause(){
    if(mode==="play")overlay("paused","Paused","Your pilot is holding position.","Resume");
    else if(mode==="paused"){mode="play";ui();$("screen").focus({preventScroll:true})}
  }
  function boost(){
    if(mode!=="play"||!charge)return;
    charge=0;vz=Math.max(vz,boostPower);trail=.48;particles(px,z,"#ffa36d",14,78);hud();tell("Air boost");
  }
  function land(p){
    z=p.z;charge=1;p.hit=.22;
    if(p.type==="gate"){
      peak=Math.max(peak,goal);record();
      overlay("won","Summit reached",metres(goal)+" m climbed · "+collected+" cells collected","Next map");return;
    }
    const spring=p.type==="spring",advance=p.i>lastPad;
    vz=spring?springPower:hopPower;
    if(spring){trail=.57;chain=advance?chain+1:1;tell(chain>1?"Spring chain ×"+chain:"Spring boost")}
    if(advance&&!spring)chain=0;
    if(p.type==="save"&&p.i>checkpoint){checkpoint=p.i;tell("Checkpoint · "+metres(p.z)+" m")}
    lastPad=p.i;
    particles(px,z,spring?"#ff9355":"#9eabb3",spring?16:6,spring?90:43);
  }
  function tick(dt){
    runClock+=dt;const oldZ=z;
    const left=held.has("left")||[...pointers.values()].includes("left");
    const right=held.has("right")||[...pointers.values()].includes("right");
    const direction=Number(right)-Number(left);if(direction)face=direction;
    const target=direction*221;vx+=(target-vx)*Math.min(1,dt*(direction?13:16));
    px=clamp(px+vx*dt,-147,147);vz-=gravity*dt;z+=vz*dt;
    if(vz<0){
      for(let i=platforms.length-1;i>=0;i--){
        const p=platforms[i];
        if(oldZ>=p.z&&z<=p.z&&Math.abs(px-padX(p))<p.width/2+5){land(p);break}
      }
    }
    if(mode!=="play")return;
    for(const r of rings){
      if(!r.got&&Math.abs(px-r.x)<14&&Math.abs(z+9-r.z)<17){
        r.got=true;collected++;charge=1;particles(r.x,r.z,"#ffcf8a",9);tell("Cell +1 · boost ready")
      }
    }
    peak=Math.max(peak,z);const wanted=Math.max(0,peak-height*.42);
    camera+=(wanted-camera)*Math.min(1,dt*9);
    if(z<camera-45){
      record();overlay("lost","Missed the pad",metres(peak)+" m high · "+collected+" cells collected",checkpoint?"From checkpoint":"Try again");return;
    }
    if(trail>0){trail-=dt;if(Math.random()<.65)particles(px,z,"#ff713a",1,30)}
    platforms.forEach(p=>{p.hit=Math.max(0,p.hit-dt)});
    for(let i=motes.length-1;i>=0;i--){const m=motes[i];m.life-=dt;if(m.life<=0){motes.splice(i,1);continue}m.x+=m.vx*dt;m.z+=m.vz*dt;m.vz-=145*dt}
    noticeTime-=dt;if(noticeTime<=0&&$("toast").textContent)$("toast").textContent="";
    hud();
  }
  function standby(t){
    art.background(c,width,height,map,0,t);
    const heroX=Math.floor(width*(width<380?.63:.692)),roof=Math.floor(height*.80);
    const p=art.maps[map],deck=width<380?89:115;
    art.box(c,heroX-deck/2,roof,deck,height-roof,"#181c28");
    art.box(c,heroX-deck/2,roof+5,deck,3,"#33323d");
    for(let i=0;i<deck-10;i+=13){art.box(c,heroX-deck/2+6+i,roof+15,6,2,p.edge);art.box(c,heroX-deck/2+6+i,roof+20,4,1,"#534752")}
    art.platform(c,heroX-deck/2-3,roof,deck+6,"spring",t,map);
    const antenna=heroX+deck*.32;
    art.box(c,antenna,roof-30,2,30,"#352f3c");art.line(c,antenna,roof-23,antenna+8,roof-29,p.edge);
    art.box(c,antenna-1,roof-32,4,2,"#ffaf80");
    const phase=(t*.67)%1,jump=reduced?0:4*phase*(1-phase);
    art.box(c,heroX-8+jump*3,roof-1,17-jump*6,2,"#302d32");
    art.sprite(c,pilot,heroX,roof-1-jump*29,width<380?1.7:2);
    art.platform(c,heroX+deck*.64,roof-35,42,"pad",t,map);
    art.shard(c,heroX+deck*.80,roof-48,t);
    if(width>390){art.platform(c,heroX-deck*.91,roof+21,36,"drift",t,map)}
  }
  function render(t){
    if(mode==="idle"){standby(t);return}
    art.background(c,width,height,map,camera,t);const center=width/2;
    for(const p of platforms){
      const y=toY(p.z);if(y< -15||y>height+8)continue;
      const x=center+padX(p);art.platform(c,x-p.width/2,y,p.width,p.type,t,map,p.hit);
      if(p.type==="save"){
        art.box(c,x-p.width/2+4,y-9,1,8,"#acc6bc");art.box(c,x-p.width/2+5,y-10,5,3,"#a4dfb6");
      }
      if(p.i===0){art.box(c,x-p.width/2+4,y+9,p.width-8,26,"#252632")}
    }
    rings.forEach(r=>{const y=toY(r.z);if(!r.got&&y>0&&y<height)art.shard(c,center+r.x,y,t)});
    motes.forEach(m=>{c.globalAlpha=clamp(m.life*3,0,1);art.box(c,center+m.x,toY(m.z),2,2,m.color)});c.globalAlpha=1;
    if(trail>0){const y=toY(z);art.box(c,center+px-3,y-1,6,6,"#ff9c58");art.box(c,center+px-1,y+3,2,4+Math.sin(t*40)*3,"#ffe5ad")}
    art.sprite(c,pilot,center+px,toY(z),1.2,face);
    const edge=width-9,top=height*.24,length=height*.49;
    art.box(c,edge,top,1,length,"#72717a");const fraction=clamp(peak/goal,0,1);
    art.box(c,edge-1,top+length*(1-fraction),3,Math.max(2,length*fraction),"#ff8b56");
  }
  function frame(now){
    let elapsed=lastFrame===null?0:Math.min(.06,(now-lastFrame)/1000);lastFrame=now;
    if(mode==="play"){stepBank+=elapsed;while(stepBank>=1/120&&mode==="play"){tick(1/120);stepBank-=1/120}}
    if(mode==="idle"||mode==="play")time+=elapsed;
    render(time);requestAnimationFrame(frame);
  }
  function drawPortrait(canvas,id,scale){
    const ctx=canvas.getContext("2d");ctx.clearRect(0,0,canvas.width,canvas.height);art.sprite(ctx,id,canvas.width/2,canvas.height*.84,scale);
  }
  function equip(i){
    pilot=i;write("pilot",i);$("pilotName").textContent=art.pilots[i].name;drawPortrait($("portrait"),i,1.3);
    document.querySelectorAll("#pilots button").forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
  }
  art.maps.forEach((m,i)=>{
    const btn=document.createElement("button");btn.textContent=m.name;btn.onclick=()=>{if(mode==="idle")selectMap(i)};
    document.querySelector(".maplist").append(btn);
  });
  art.pilots.forEach((p,i)=>{
    const b=document.createElement("button"),a=document.createElement("canvas");a.width=a.height=40;a.setAttribute("aria-hidden","true");
    b.append(a,p.name);drawPortrait(a,i,1.65);b.onclick=()=>{equip(i);$("locker").close()};$("pilots").append(b);
  });
  $("lockerBtn").onclick=()=>$("locker").showModal();$("closeLocker").onclick=()=>$("locker").close();
  $("play").onclick=()=>start();$("pause").onclick=pause;
  $("resume").onclick=()=>{if(mode==="paused"){pause();return}if(mode==="won"){selectMap((map+1)%3);start();return}start(checkpoint>0)};
  $("exit").onclick=()=>{record();mode="idle";ui();$("play").focus({preventScroll:true})};
  const bindings={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right"};
  window.addEventListener("keydown",e=>{
    if(mode!=="play"&&mode!=="paused")return;
    if(e.code==="Escape"||e.code==="KeyP"){e.preventDefault();if(!e.repeat)pause();return}
    if(mode!=="play")return;
    if(bindings[e.code]){e.preventDefault();held.add(bindings[e.code]);return}
    if(["Space","ArrowUp","KeyW"].includes(e.code)&&!(e.target.closest("button")&&e.code==="Space")){e.preventDefault();if(!e.repeat)boost()}
  });
  window.addEventListener("keyup",e=>held.delete(bindings[e.code]));
  window.addEventListener("blur",()=>{if(mode==="play")pause()});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&mode==="play")pause()});
  document.querySelectorAll("[data-key]").forEach(b=>{
    b.onpointerdown=e=>{e.preventDefault();if(mode!=="play")return;b.setPointerCapture(e.pointerId);
      if(b.dataset.key==="boost")boost();else pointers.set(e.pointerId,b.dataset.key)};
    for(const name of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(name,e=>pointers.delete(e.pointerId));
    b.onclick=e=>{if(e.detail===0&&b.dataset.key==="boost")boost()};
  });
  if(coarse)$("help").textContent="Hold an arrow to steer. Tap Boost in midair. Land to recharge.";
  selectMap(map);equip(pilot);Radio.mount();ui();resize();new ResizeObserver(resize).observe(canvas);requestAnimationFrame(frame);
})();
