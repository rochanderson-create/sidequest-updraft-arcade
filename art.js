"use strict";
const ArcadeArt = (() => {
  const maps = [
    {name:"Night Relay", label:"ROOFTOPS", short:"Relay", sky:["#131524","#28283a","#755047","#d28a62"], far:"#514453", mid:"#363448", near:"#202332", edge:"#8c6269", glow:"#ffc086", seed:11},
    {name:"Lunar Drift", label:"OBSERVATORY", short:"Lunar", sky:["#101622","#1c3248","#395c72","#63818c"], far:"#35495f", mid:"#23374b", near:"#172532", edge:"#719aab", glow:"#c8e4dc", seed:27},
    {name:"Moss Circuit", label:"CANOPY", short:"Moss", sky:["#11161f","#253a40","#4e6861","#8b9071"], far:"#435d58", mid:"#304846", near:"#1d3334", edge:"#7c9178", glow:"#f2d3a0", seed:49}
  ];
  const pilots = [
    {name:"Fern",colors:["#312832","#c65436","#fa8952","#fff0bc","#2f4148","#93ada6","#ae7859"],pixels:[
      "  11       11   ","  121     121   ","  12311111221   ","   2233333221   ","  122333333321  ","  133311333111  ","   1344133441   ","    344414441   ","     4444441    ","  55122222221   ","  16533333211   ","  15533332321   ","  15532222331  4","   512222211 443","    122222111332","   155111551221 ","   1661 1661    ","  11111 11111   "]},
    {name:"Miso",colors:["#292337","#856caa","#c6a4e0","#efe3cd","#534266","#ddb4a2","#9f89d3"],pixels:[
      "   41     14    ","    41   14     ","    1444441     "," 22 1666661 22  ","233216116612332 ","237316116613732 ","233316666613332 "," 2331444441332  ","  22133333122   "," 2331233321332  ","237712333217732 "," 2321222221232  ","   114444411    ","     15551      ","     11 11      ","    441 144     "]},
    {name:"Pippin",colors:["#242433","#8a9c9c","#f3ead4","#99d8d6","#354d62","#f3834e","#547385"],pixels:[
      "     122221     ","   1233333321   ","  123344455321  ","  133445555331  ","  133455555331  ","  123555577321  ","  122377773221  ","   1222222221   "," 661133333311   "," 1612336633231  "," 1612335573231  "," 1612333333231  ","  11122222211   ","    13311331    ","    12211221    ","   11111 1111   "]},
    {name:"Berry",colors:["#292335","#504367","#8984b4","#f8d882","#e3ae93","#b7a4c9","#f7ebcc"],pixels:[
      "        11      ","       1311     ","      13331     ","     1334331    ","    13333331    ","   1223333331   ","  122222222221  ","     155551   4 ","     115151  444","     155551   4 ","    12366321  2 ","   123333332112 ","  1233433333152 ","  1222232221  2 "," 122333333221   "," 111111111111   ","   1221 1221    "]}
  ];
  function sprite(c,id,x,feet,scale=1,face=1){
    const p=pilots[id];c.save();c.translate(Math.round(x),Math.round(feet));c.scale(scale*face,scale);
    p.pixels.forEach((row,y)=>{for(let i=0;i<row.length;i++){const a=Number(row[i]);if(a){c.fillStyle=p.colors[a-1];c.fillRect(i-8,y-p.pixels.length,1,1)}}});
    c.restore();
  }
  function hash(n){const a=Math.sin(n*12.9898+78.233)*43758.5453;return a-Math.floor(a)}
  function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  function line(c,x,y,endX,endY,color){
    const length=Math.max(1,Math.abs(endX-x),Math.abs(endY-y));c.fillStyle=color;
    for(let t=0;t<=length;t++)c.fillRect(Math.floor(x+(endX-x)*t/length),Math.floor(y+(endY-y)*t/length),1,1);
  }
  function disc(c,x,y,r,color){for(let dy=-r;dy<=r;dy+=2){const span=Math.floor(Math.sqrt(Math.max(0,r*r-dy*dy))/2)*2;box(c,x-span,y+dy,Math.max(2,2*span),2,color)}}
  function skyline(c,w,h,base,p,layer){
    let x=-21,index=0;const scale=0.69+layer*.24;
    while(x<w+3){
      const n=p.seed+index*7+layer*103;const width=Math.floor((12+hash(n)*34)*scale);
      const roof=base-(13+hash(n+1)*60)*scale;const color=layer===0?p.far:layer===1?p.mid:p.near;
      box(c,x,roof,width,h-roof,color);
      if(index%3===0){box(c,x+3,roof-4,width*.53,5,color);box(c,x+6,roof-11,1,9,color)}
      if(layer===2 && index%4===1){
        box(c,x+4,roof-8,9,8,color);box(c,x+5,roof-9,7,1,p.edge);
        box(c,x+width-5,roof-22,1,22,color);box(c,x+width-7,roof-23,4,1,p.edge);
      }
      for(let row=0;row<8;row++)for(let col=0;col<(width-5)/5;col++){
        if(hash(n+row*41+col*19)>.73)box(c,x+3+col*5,roof+4+row*6,2,1,layer===2?"#b48271":"#846b6d")
      }
      if(layer===2){box(c,x,roof,width,1,p.edge);if(index%4===0)box(c,x+width-4,roof+9,2,9,"#d78160")}
      x+=width+2;index++;
    }
  }
  function landscape(c,w,h,base,p,id,layer){
    if(id===0){skyline(c,w,h,base,p,layer);return}
    const color=[p.far,p.mid,p.near][layer];
    for(let x=0;x<w;x+=3){
      const ridge=base-18+Math.sin(x*.024+layer*2)*10+Math.cos(x*.065)*4;
      box(c,x,ridge,3,h-ridge,color);
      if(id===2 && x%15===0){
        const height=12+hash(x+p.seed+layer)*37;
        box(c,x+2,ridge-height,3,height+2,color);
        for(let y=0;y<height*.8;y+=2){const s=Math.floor((y%8)*.42+y*.19);box(c,x+3-s,ridge-height-2+y,s*2+1,2,color)}
      }
    }
    if(id===1 && layer===1){
      for(let i=0;i<3;i++){const x=w*(.15+i*.34);disc(c,x,base-30,13,color);box(c,x-14,base-30,29,24,color);line(c,x,base-30,x+14,base-48,p.edge);box(c,x+13,base-50,3,3,p.glow)}
    }
  }
  function background(c,w,h,id,climb,t){
    const p=maps[id], g=c.createLinearGradient(0,0,0,h);p.sky.forEach((color,i)=>g.addColorStop([0,.39,.76,1][i],color));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<Math.ceil(w*.32);i++){
      const x=hash(i+1.32)*w,y=(hash(i+4.41)*h*.8+climb*.028)%(h*.86);
      c.globalAlpha=.28+.4*hash(i)+.11*Math.sin(t*.8+i);
      box(c,x,y,1,1,"#fff0d4");
      if(i%37===0){box(c,x-1,y,3,1,"#dec7ac");box(c,x,y-1,1,3,"#dec7ac")}
    }
    c.globalAlpha=1;
    const moonX=w*.77, moonY=h*.31+Math.min(h*.09,climb*.013), radius=Math.max(18,Math.min(40,Math.round(w*.065)));
    disc(c,moonX,moonY,radius,p.glow);
    c.save();for(let y=0;y<radius;y+=4){const span=Math.sqrt(radius*radius-y*y);c.globalAlpha=.08+.25*y/radius;box(c,moonX-span,moonY+y,span*2,1,p.sky[2])}c.restore();
    if(id===1){line(c,moonX-radius-10,moonY+radius*.5,moonX+radius+12,moonY-radius*.45,"#bcc6c4");disc(c,w*.62,h*.23,4,"#b3a794")}
    for(let i=0;i<13;i++){
      const x=(hash(i+p.seed)*w+t*(.35+i%3)*.3)%(w+65)-32, y=h*(.32+hash(i+63)*.31);
      c.globalAlpha=.22;box(c,x,y,12+hash(i+1)*38,1,p.edge);box(c,x+7,y-1,10+hash(i+6)*14,2,p.edge);c.globalAlpha=1;
    }
    for(let layer=0;layer<3;layer++)landscape(c,w,h,h*(.73+layer*.12)+Math.min(h*.29,climb*(.08+layer*.07)),p,id,layer);
  }
  function platform(c,x,y,width,type,t,id,hit=0){
    const p=maps[id], spring=type==="spring", gate=type==="gate", moving=type==="drift";
    box(c,x+3,y+4,width-6,5,"#141722");box(c,x+6,y+9,4,2,p.edge);box(c,x+width-10,y+9,4,2,p.edge);
    box(c,x,y+1,width,4,moving?"#54767b":"#464652");
    box(c,x+1,y,width-2,2,spring?"#ffa572":gate?"#ffe8a2":moving?"#a0d1cc":"#b0a3a5");
    if(spring){
      for(let i=5;i<width-5;i+=6)box(c,x+i,y+2,3,2,"#fb6736");
      const height=hit>0?1:3;
      for(let i=-1;i<=1;i++){line(c,x+width/2+i*7-2,y-2,x+width/2+i*7,y-2-height,"#ff9a61");line(c,x+width/2+i*7,y-2-height,x+width/2+i*7+2,y-2,"#ff9a61")}
    }else if(gate){
      box(c,x+5,y-23,2,23,"#e6cf9b");box(c,x+7,y-22,11,6,"#ffe5ad");
    }else{for(let i=6;i<width-5;i+=9)box(c,x+i,y+4,3,1,p.edge)}
  }
  function shard(c,x,y,t){
    const sway=Math.round(Math.sin(t*3+x)*1.5);y+=sway;
    box(c,x-1,y-4,3,8,"#ffc786");box(c,x-3,y-2,7,4,"#ff8a4c");box(c,x,y-2,1,4,"#ffe4ad");
  }
  return {maps,pilots,sprite,background,platform,shard,box,line,hash};
})();
