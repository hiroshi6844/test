const defaults={keys:['KeyB','Space','KeyZ','KeyX','KeyC','Enter','KeyA'],volume:40,mute:false,wait:false,skip:false,blind:false}
const read=k=>{try{return JSON.parse(localStorage.getItem('cheer3.'+k))}catch{return null}}
const options={...defaults,...read('options')}
const machine=new Engine()
if(read('game'))machine.g=read('game')
const motion=[...machine.g.pos],brakes=[null,null,null]
let debug=false,backup,forced=null,forceFreeze=false,forceAdd=0,lastRole='',saveError=false
let sleepAt,lockUntil=0
let auto=0,due=0,waiting=false,startTime=-5000,freezeStep=-1,promptType='',pushCount=0,holdStart=0,frame=0,fps=60,tick=0,last=performance.now(),lastFx=0,keyTarget=-1
function save(){
 try{
  localStorage.setItem('cheer3.options',JSON.stringify(options))
  if(!debug){
   if(machine.paid==null){
    localStorage.setItem('cheer3.game',JSON.stringify(machine.g))
    localStorage.removeItem('cheer3.pending')
   }else localStorage.setItem('cheer3.pending',JSON.stringify({g:machine.g,spin:machine.spin,paid:machine.paid}))
  }
 }catch{saveError=true}
}
function resize(){
 const b=getComputedStyle(document.body)
 const w=innerWidth-parseFloat(b.paddingLeft)-parseFloat(b.paddingRight)
 const h=innerHeight-parseFloat(b.paddingTop)-parseFloat(b.paddingBottom)
 let split=h<=540&&w>h*1.32
 document.body.classList.toggle("split",split)
 let width=split?Math.min(w,h*2.1):Math.min(w,h*.85),height=split?h:Math.min(h,width*1.67)
 $('cab').style.width=width+'px';$('cab').style.height=height+'px'
}
addEventListener('resize',resize);resize()
const cmds=['bet','lever','0','1','2','push','auto']
function flashButton(cmd){
 const b=document.querySelector('[data-cmd="'+cmd+'"]')
 if(b){b.classList.add('down');setTimeout(()=>b.classList.remove('down'),115)}
}
function skipFreeze(now){
 freezeStep=-1;startTime=now;motion.forEach((p,i)=>motion[i]=wrap(p))
 if(bgm)bgm.gain.value=.32
 motorOn(true);sound('seven',3);impact(true)
}
function launch(now){
 const s=machine.start(forced,forceFreeze,forceAdd)
 if(!s)return
 forced=null;forceFreeze=false;forceAdd=0
 lastRole=roles[s.role]+(s.role===3?' '+s.order:'')
 waiting=false;startTime=now;brakes.fill(null)
 if(machine.g.freeze&&!options.skip){
  freezeStep=0;music('');if(bgm)bgm.gain.value=0
 }else{
  motorOn(true);sound(rare(s.role)?'rare':'lever');callNav()
  if(rare(s.role)){impact();cutIn('at5',600)}
  else if(machine.g.phase==='normal'&&Math.random()<(machine.g.state+1)*.066){
   cutIn('duel'+Math.floor(Math.random()*5));sound('hint')
  }
  if(machine.g.add&&machine.g.timing===9&&!options.skip){
   lockUntil=now+950;sound('freeze');impact(true)
  }
 }
 render()
 save();due=now+(auto===2?90:430)
}
function stop(i,now){
 const s=machine.spin
 if(!s||now<lockUntil||freezeStep>=0||s.pos[i]>=0)return
 const p=motion[i],base=Math.floor(p+.5),slip=stopReel(s,i,base)
 brakes[i]={t:now,from:p,to:base+slip,dur:auto===2?34:55+slip*28}
 sound('stop');callNav()
 if(s.seq.length===3)motorOn(false)
 if(machine.g.phase==="fight"){punch();impact(s.seq.length===3)}
 save()
 render();due=now+(auto===2?32:197)
}
function finish(now){
 const g=machine.g
 if(!machine.settle())return
 if(g.add&&g.timing>=4&&g.timing<=6&&g.sound==='add'&&!options.skip){
  promptType=['押せ','連打','長押し'][g.timing-4];pushCount=0
 }
 if(g.sound==='big'&&!options.skip)cutIn(g.upper?'at1':'at5',1050)
 if(g.pay)sound('pay',Math.min(g.pay,5))
 if(g.sound&&!promptType){
  sound(g.sound,g.sound==='big'?4:2);impact(['big','win','seven'].includes(g.sound))
 }
 save();render()
 due=now+(auto===2?60:options.skip?240:g.last?1300:530)
}
function reveal(){
 promptType='';holdStart=0;impact(true);sound('add',3);render()
}
function input(cmd,manual=true){
 if($('panel').open)return
 let now=performance.now()
 if(manual)unlock()
 if(cmd==='menu'||cmd==='stats'){auto=0;render();openPage(cmd);return}
 if(cmd==='sound'){options.mute=!options.mute;volume();save();render();return}
 if(cmd==='auto'){auto=(auto+1)%3;due=now+90;render();return}
 flashButton(cmd)
 if(cmd==='push'&&lockUntil>now){lockUntil=0;render();return}
 if(freezeStep>=0){if(cmd==='push'){skipFreeze(now);render()}return}
 if(promptType){
  if(cmd==='bet'||!manual)reveal()
  else if(cmd==='push'){
   if(promptType==='長押し')holdStart=now
   else if(promptType!=='連打'||++pushCount>=4)reveal()
   else sound('hit')
   return
  }else return
 }
 if(cmd==='bet'&&machine.bet()){
  save();sound('coin',machine.paid?3:1);sound('bet');render();due=now+(auto===2?30:160)
 }else if(cmd==='lever'&&!machine.spin&&machine.paid!=null&&!waiting){
  if(options.wait&&now-startTime<4100){waiting=true;put('guide','WAIT')}
  else launch(now)
 }else if(['0','1','2'].includes(cmd))stop(+cmd,now)
 else if(cmd==='push'){
  for(let id of ['scene','cab','screen','shout'])for(let a of $(id).getAnimations())if(a.effect.getTiming().iterations!==Infinity)a.finish()
  if(!machine.spin&&machine.g.last){machine.g.last='';render()}
 }
}
window.controllerInput=cmd=>input(cmd)
function runAuto(now){
 const s=machine.spin
 if(promptType)return reveal()
 if(!s){input(machine.paid==null?'bet':'lever',false);return}
 let i=+[...autoOrder(s,machine.g.at)].find(k=>s.pos[k]<0)
 if(!Number.isFinite(i))return
 const base=Math.round(motion[i])
 if(aim(s,i,wrap(base))===wrap(base)||wrap(aim(s,i,wrap(base))-base)<=4)stop(i,now)
}
function loop(now){
 requestAnimationFrame(loop)
 let dt=Math.min(45,now-last);last=now
 if(document.hidden)return
 if($('panel').open){startTime+=dt;return}
 if(lockUntil&&now>=lockUntil){lockUntil=0;impact(true);render()}
 if(holdStart&&now-holdStart>530)reveal()
 if(waiting&&(!options.wait||now-startTime>=4100))launch(now)
 const s=machine.spin
 if(s){
  if(freezeStep>=0){
   let step=Math.max(0,Math.floor((now-startTime)/1050))
   if(step!==freezeStep){
    if(step>=8)skipFreeze(now)
    else{freezeStep=step;if(step===2)sound('freeze');if(step>=5)impact(true)}
    render()
   }
  }
  for(let i=0;i<3;i++){
   const b=brakes[i]
   if(!b)motion[i]=wrap(motion[i]+dt*(freezeStep>=0?-.003:now<lockUntil?0:.028))
   else{
    const f=Math.min(1,(now-b.t)/b.dur)
    motion[i]=f===1?s.pos[i]:b.from+(b.to-b.from)*(1-(1-f)**1.6)+.05*Math.sin(f*3*Math.PI)
   }
  }
  if(s.seq.length===3&&brakes.every(b=>now-b.t>=b.dur))finish(now)
  paintReels()
 }
 if(auto&&freezeStep<0&&now>=due)runAuto(now)
 if(now-lastFx>=(heat?14:32)){animateFX(now);lastFx=now}
 frame++
 if(now-tick>500){
  fps=Math.round(frame*1000/(now-tick));frame=0;tick=now
  let g=machine.g
  put('debug',debug?'TEST '+fps+'fps '+modes[g.mode]+' '+states[g.state]+' '+lastRole+(g.real&&['camp','hint'].includes(g.phase)?' 本':''):'')
 }
}
document.querySelectorAll('[data-cmd]').forEach(b=>{
 b.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();input(b.dataset.cmd)}})
 b.addEventListener('click',e=>{if(e.detail===0)input(b.dataset.cmd)})
})
for(let ev of ['pointerup','pointercancel','keyup','blur'])addEventListener(ev,()=>holdStart=0)
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(keyTarget>=0){
  e.preventDefault()
  if(e.code!=='Escape'){
   const j=options.keys.indexOf(e.code)
   if(j!==-1)options.keys[j]=options.keys[keyTarget]
   options.keys[keyTarget]=e.code
  }
  keyTarget=-1;save();openPage('keys');return
 }
 if($('panel').open)return
 const cmd=cmds[options.keys.indexOf(e.code)]
 if(cmd){e.preventDefault();input(cmd)}
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){sleepAt=performance.now();auto=0;holdStart=0;save();volume();ac?.suspend()}
 else{last=performance.now();if(sleepAt)startTime+=last-sleepAt;sleepAt=0;volume();ac?.resume();render()}
})
addEventListener('pagehide',save)
const pending=read('pending')
if(pending&&pending.g.stats.games>=machine.g.stats.games){
 Object.assign(machine,pending)
 const s=machine.spin
 for(let i=0;i<3;i++){
  motion[i]=pending.g.pos[i]
  if(s&&s.pos[i]>=0){
   motion[i]=s.pos[i]
   brakes[i]={t:-1,dur:1,from:s.pos[i],to:s.pos[i]}
  }
 }
 startTime=performance.now()
 if(s&&machine.g.freeze&&!s.seq&&!options.skip)freezeStep=0
}
icons.onload=paintReels
render();paintReels();requestAnimationFrame(loop)
