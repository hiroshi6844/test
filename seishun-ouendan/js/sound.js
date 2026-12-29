let ac,out,bgm,track='',motor,requested='',ticket=0
const buffers={}
function unlock(){
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)()
   out=ac.createGain();out.connect(ac.destination)
   bgm=ac.createGain();bgm.gain.value=.32;bgm.connect(out)
  }
  if(ac.state!=='running')ac.resume()
  volume()
  music(requested)
 }catch{}
}
function volume(){
 if(out)out.gain.value=options.mute||document.hidden?0:options.volume/100
}
async function music(name){
 requested=name
 if(!ac||!name||name===track)return
 const key=++ticket
 track=name
 if(bgm.source){bgm.source.stop();bgm.source=null}
 try{
  if(!buffers[name]){
   let bytes=await (await fetch(asset(name+'.mp3'))).arrayBuffer()
   buffers[name]=await ac.decodeAudioData(bytes)
  }
  if(ticket!==key)return
  let a=ac.createBufferSource();a.buffer=buffers[name];a.loop=true
  a.connect(bgm);bgm.source=a;a.start()
 }catch{if(ticket===key)track=''}
}
const patches={
 coin:[2300,850,.08],bet:[560,1300,.09],lever:[164,51,.18],stop:[455,106,.085],
 pay:[1040,2000,.05],rare:[440,2240,.34],hint:[530,119,.52],fight:[190,44,.4],
 win:[480,1490,.5],lose:[320,52,.6],revive:[130,1540,.66],seven:[770,1790,.48],
 add:[650,1850,.19],big:[200,2650,.78],freeze:[84,33,1.8],hit:[100,40,.24]
}
function sound(key,n=1){
 if(!ac||options.mute||!patches[key])return
 let [from,to,d]=patches[key]
 for(let j=0;j<n;j++){
  let o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+j*.062
  o.type=from<250?'sawtooth':from<700?'triangle':'sine'
  o.frequency.setValueAtTime(from*(1+j*.04),t);o.frequency.exponentialRampToValueAtTime(to,t+d)
  v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(.18,t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(v);v.connect(out);o.start(t);o.stop(t+d+.01)
 }
}
function motorOn(on){
 if(motor){motor.stop();motor=null}
 if(!ac||!on)return
 motor=ac.createOscillator();motor.type='sawtooth';motor.frequency.value=56
 let v=ac.createGain();v.gain.value=.016;motor.connect(v);v.connect(out);motor.start()
}
function callNav(){
 const s=machine.spin,tts=window.speechSynthesis
 if(!tts||auto===2||options.mute||!s||!machine.g.at||s.role!==3)return
 tts.cancel()
 const j=[...s.order].find(i=>!s.seq.includes(i))
 if(j!=null){
  let u=new SpeechSynthesisUtterance(['ひだり','なか','みぎ'][j])
  u.lang='ja-JP';u.rate=1.5;u.volume=options.volume/100;tts.speak(u)
 }
}
