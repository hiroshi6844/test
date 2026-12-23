"use strict";
const jingles={
 coin:[1480,2300],bet:[440,660,880],start:[138,392,587],stop:[202,92],
 pay:[1319,1661,1976,2637],rare:[880,1175,1568,2349],up:[659,784,988,1319],
 battle:[110,165,220,311,330,440],win:[523,659,784,1046,1319,1568],
 lose:[349,330,294,220],back:[523,784,1046,1568,2093],bonus:[440,554,659,880,659,880,1109,1319],
 rush:[110,220,330,440,554,659,880,1109],add:[554,830,1109,1661,2217],
 legend:[262,392,523,659,784,1046,1175,1319,1568,2093,2637],
};
const scores={
 normal:[136,'triangle',[0,4,7,9,7,null,4,null,2,5,9,12,11,7,4,2]],
 return:[101,'sine',[0,null,7,9,7,null,4,null,2,null,4,2,0,null,null,null]],
 omen:[112,'sine',[0,null,null,-2,null,null,0,null,3,null,null,5,3,null,-2,null]],
 battle:[165,'sawtooth',[0,0,7,0,10,0,7,0,12,10,7,5,3,5,7,10]],
 bonus:[177,'square',[0,4,7,12,9,7,4,7,2,5,9,14,12,9,7,4]],
 blue:[186,'sawtooth',[12,11,7,9,5,7,2,4,0,7,12,14,16,14,12,7]],
 legend:[149,'triangle',[0,7,12,16,19,16,12,7,2,9,14,17,21,17,14,9]],
 rush:[171,'sawtooth',[0,1,5,7,8,7,5,1,0,7,12,13,12,8,7,5]],
 festival:[216,'square',[0,4,7,9,12,9,7,4,5,9,12,14,17,14,12,9]]
};
class SoundManager{
 init(){
  if(!window.AudioContext)return;
  if(!this.ctx){
   this.ctx=new AudioContext();this.master=this.ctx.createGain();this.master.connect(this.ctx.destination);
   this.index=0;this.next=0;this.bus=this.ctx.createGain();this.bus.connect(this.master);
  }
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
 }
 volume(v){if(this.ctx)this.master.gain.setTargetAtTime(v,this.ctx.currentTime,.015)}
 silence(){
  if(!this.ctx)return;
  this.bus.disconnect();this.bus=this.ctx.createGain();this.bus.connect(this.master);
 }
 note(f,d,w='triangle',v=.14,dt=0,end=f){
  if(!this.ctx)return;
  let a=this.ctx,o=a.createOscillator(),g=a.createGain(),t=a.currentTime+dt;
  o.type=w;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(this.bus);o.start(t);o.stop(t+d+.01);
 }
 drum(v=.42,delay=0){this.note(171,.32,'sine',v,delay,39);this.note(532,.052,'triangle',v*.28,delay,66)}
 // A short formant-filtered yell, synthesized locally.
 shout(){
  if(!this.ctx)return;
  const a=this.ctx,t=a.currentTime,o=a.createOscillator();
  o.type='sawtooth';o.frequency.setValueAtTime(122,t);
  o.frequency.exponentialRampToValueAtTime(258,t+.14);o.frequency.linearRampToValueAtTime(184,t+.63);
  for(let hz of [720,1140,2460]){
   let f=a.createBiquadFilter(),g=a.createGain();f.type='bandpass';f.frequency.value=hz;f.Q.value=5;
   g.gain.setValueAtTime(.01,t);g.gain.linearRampToValueAtTime(.21,t+.1);g.gain.exponentialRampToValueAtTime(.001,t+.68);
   o.connect(f);f.connect(g);g.connect(this.bus)
  }
  o.start(t);o.stop(t+.7);
 }
 play(id,delay=0){
  if(id==='drum'){this.drum(.47,delay);return}
  let notes=jingles[id]||[];
  notes.forEach((n,i)=>{
   let t=delay+i*(id==='lose'?.18:notes.length>4?.077:.045);
   this.note(n,notes.length>4?.43:.21,id==='stop'?'square':'triangle',.31,t);
   if(notes.length>4)this.note(n/2,.28,'sawtooth',.065,t);
  });
 }
 update(s,p,frozen,seconds){
  if(!this.ctx)return;
  const now=this.ctx.currentTime;
  if(frozen){
   if(seconds<7.6&&now>this.next){this.drum(.64);this.drum(.32,.17);this.next=now+.83}
   if(seconds>=7.6&&!this.gold){this.gold=true;this.play('legend')}
   return;
  }
  this.gold=false;
  if(p?.cue==='無音')return;
  if(p&&now>=(this.spinTime||0)){this.note(78,.1,'triangle',.065,0,55);this.spinTime=now+.052}
  let key=s.state==='bonus'?['bonus','blue','legend'][s.kind]:s.state==='ready'?'legend':s.state;
  if(this.music!==key){this.music=key;this.index=0;this.next=now}
  if(now<this.next)return;
  let [bpm,w,melody]=scores[key]||scores.normal,i=this.index++%16,beat=30/bpm;
  let root=key==='normal'?329.63:220;
  let f=root*2**(melody[i]/12);
  if(melody[i]!=null)this.note(f,beat*1.65,w,w==='triangle'?.125:.055);
  if(i%2===0)this.note(root/2*(i<8?1:1.123),beat*2,'triangle',.16);
  if(i%4===0||key==='omen'&&i%3===0)this.drum(key==='normal'?.12:.27);
  if(i%4===2)this.note(1330,.075,'square',.043,0,155);
  if(key==='rush'||key==='battle')this.note(f*.75,.118,'sawtooth',.053);
  this.next=now+beat;
 }
}
