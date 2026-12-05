"use strict";
const Radio = (() => {
  const tracks=[
    {name:"Window Seat",bpm:76,wave:"triangle",roots:[50,55,47,52],lead:[12,null,19,null,14,null,null,16,12,null,null,7,11,null,null,null]},
    {name:"Slow Morning",bpm:86,wave:"sine",roots:[53,50,46,48],lead:[null,12,null,16,19,null,16,null,14,null,12,null,null,7,null,null]},
    {name:"Blue Hour",bpm:64,wave:"sine",roots:[45,48,41,43],lead:[19,null,null,12,null,null,14,null,15,null,null,10,null,null,7,null]}
  ];
  let context,bus,noise,active=false,chosen=0,step=0,nextBeat=0,clock,generation=0;
  function init(){
    if(context)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    context=new Audio();bus=context.createGain();bus.gain.value=.55;bus.connect(context.destination);
    noise=context.createBuffer(1,context.sampleRate*.18,context.sampleRate);
    const samples=noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  function sound(midi,at,duration,strength,wave,cutoff=1500){
    const osc=context.createOscillator(),filter=context.createBiquadFilter(),amp=context.createGain();
    osc.type=wave;osc.frequency.value=440*2**((midi-69)/12);filter.frequency.value=cutoff;
    amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(strength,at+.025);
    amp.gain.exponentialRampToValueAtTime(.0001,at+duration);osc.connect(filter).connect(amp).connect(bus);
    osc.start(at);osc.stop(at+duration+.02);
  }
  function brush(at){
    const src=context.createBufferSource(),filter=context.createBiquadFilter(),amp=context.createGain();
    src.buffer=noise;filter.type="highpass";filter.frequency.value=5800;amp.gain.setValueAtTime(.023,at);amp.gain.exponentialRampToValueAtTime(.0001,at+.085);
    src.connect(filter).connect(amp).connect(bus);src.start(at);src.stop(at+.1);
  }
  function tick(){
    if(!active||context.state!=="running")return;
    const s=tracks[chosen],beat=60/s.bpm/2;
    if(nextBeat<context.currentTime-.2)nextBeat=context.currentTime+.03;
    while(nextBeat<context.currentTime+.2){
      const index=step%16,bar=Math.floor(step/8)%4,root=s.roots[bar],when=nextBeat;
      if(step%8===0){
        sound(root-12,when,beat*7,.092,"sine");
        [0,bar%2===0?3:4,7,10].forEach((n,i)=>sound(root+n,when+i*.045,beat*7,.037,"triangle",1050));
      }
      const interval=s.lead[index];if(interval!==null){sound(root+interval,when,beat*2.2,.076,s.wave);sound(root+interval,when+beat*.75,beat*1.7,.019,"sine")}
      if(step%4===2)brush(when);if(chosen===0&&step%4===0)sound(31,when,.18,.075,"sine",280);
      step++;nextBeat+=beat;
    }
  }
  function display(){
    document.getElementById("trackName").textContent=tracks[chosen].name;
    document.getElementById("channel").textContent="0"+(chosen+1)+"/03";
    const btn=document.getElementById("music");btn.setAttribute("aria-label",active?"Pause music":"Play music");
    btn.setAttribute("aria-pressed",String(active));btn.querySelector("use").setAttribute("href",active?"#Pause":"#Play");
  }
  async function start(){
    const attempt=++generation;
    try{
      init();await context.resume();if(attempt!==generation)return;
      active=true;bus.gain.cancelScheduledValues(context.currentTime);bus.gain.setTargetAtTime(.55,context.currentTime,.045);
      nextBeat=context.currentTime+.03;clearInterval(clock);tick();clock=setInterval(tick,100);display();
    }catch{document.getElementById("a11y").textContent="Audio could not start. Press Play music to retry."}
  }
  let autoplay=true;
  function stop(){generation++;active=false;clearInterval(clock);if(context)bus.gain.setTargetAtTime(.0001,context.currentTime,.035);display()}
  function mount(){
    document.getElementById("music").onclick=()=>{autoplay=false;active?stop():start()};
    document.getElementById("next").onclick=()=>{chosen=(chosen+1)%tracks.length;step=0;display();start()};
    display();
  }
  return {mount,gameStart(){if(autoplay&&!active){autoplay=false;start()}}};
})();
