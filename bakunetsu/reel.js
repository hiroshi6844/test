"use strict";
const $=s=>document.querySelector(s);
const art={};
for(const file of [0,1,2,3,4,5,6,7,8,'hero','bg','cast','tiger','team']){
 const im=art[file]=new Image();
 im.src='art/'+file+'.webp';
}
const mod=n=>(n%21+21)%21;
class ReelController{
 constructor(){
  this.c=$('#reels').getContext('2d');
  this.pos=[19,19,19];this.draw();
 }
 spin(positions,fast){
  this.pos=positions.slice();this.t0=performance.now();this.speed=fast? .068:.027;
  this.lock=[null,null,null];this.highlight=false;
 }
 free(i,t){
  const d=Math.max(0,t-this.t0),a=this.speed>.03?35:145;
  return this.pos[i]+this.speed*(d<a?d*d/(2*a):d-a/2);
 }
 stop(i,line,previous){
  const t=performance.now(),p=this.free(i,t),base=Math.ceil(p);
  const symbols=Config.strips[i];
  // On a miss choose the first reachable position that cannot complete a paying line.
  let target=base;
  if(line){
   while(symbols[mod(target)]!==+line[i])target++;
  }else if(previous.filter(x=>x!=null).length===2){
   while(Config.lines.includes(previous.map((x,k)=>k===i?symbols[mod(target)]:Config.strips[k][x]).join('')))target++;
  }
  const slide=Math.min(4,target-p),wait=(target-p-slide)/this.speed;
  this.lock[i]={target,start:t+wait,slide,duration:Math.max(55,slide*1.65/this.speed)};
  return mod(target);
 }
 tick(t){
  let done=true;
  this.draw(this.pos.map((_,i)=>{
   let l=this.lock[i];
   if(!l||t<l.start){done=false;return this.free(i,t)}
   let a=(t-l.start)/l.duration;
   if(a<1){done=false;return l.target-l.slide*(1-a)**2}
   let b=t-l.start-l.duration;
   if(b<68){done=false;return l.target+.048*Math.sin(b*.09)*(1-b/68)}
   return l.target;
  }),t);
  return done;
 }
 draw(values=this.pos,t=0){
  let c=this.c;c.fillStyle='#fffefa';c.fillRect(0,0,1080,540);
  values.forEach((v,i)=>{
   c.save();c.translate(360*i,0);c.beginPath();c.rect(0,0,360,540);c.clip();
   let blur=t&&this.lock&&(!this.lock[i]||t<this.lock[i].start);
   for(let n=Math.floor(v)-2;n<=Math.floor(v)+2;n++){
    let y=270+(v-n)*180,s=Config.strips[i][mod(n)];
    let h=178-Math.abs(y-270)*.08,w=[312,312,310,252,254,270,284,254,265,200][s];
    if(s===9){
     let grad=c.createLinearGradient(0,y-33,0,y+33);['#111','#8c8798','#14111a','#000','#666'].forEach((k,j)=>grad.addColorStop(j/4,k));
     c.fillStyle=grad;c.strokeStyle='#c58639';c.lineWidth=6;c.beginPath();c.roundRect(75,y-35,210,70,30);c.fill();c.stroke();
    }else if(art[s].naturalWidth){
     for(let b=blur?-2:0;b<=(blur?2:0);b++){
      c.globalAlpha=blur?.32:1;
      c.drawImage(art[s],180-w/2,y-h/2+b*14,w,h);
     }
     c.globalAlpha=1;
    }
   }
   let g=c.createLinearGradient(0,0,0,540);
   ['#191327aa','#43334130','#fff1','#fff0','#fff0','#fff0','#fff0','#47343938','#130e1da0'].forEach((v,i)=>g.addColorStop(i/8,v));
   c.fillStyle=g;c.fillRect(0,0,360,540);
   g=c.createLinearGradient(0,0,360,0);
   for(let [x,col] of [[0,'#130a06'],[.014,'#0c0704'],[.018,'#0004'],[.09,'#0000'],[.91,'#0000'],[.982,'#0003'],[.986,'#100502'],[1,'#100502']])g.addColorStop(x,col);
   c.fillStyle=g;c.fillRect(0,0,360,540);c.restore();
  });
  c.fillStyle=this.highlight?'#ff9900':'#ce240550';
  for(let y of [180,360])c.fillRect(0,y-2,1080,this.highlight?6:3);
 }
}
