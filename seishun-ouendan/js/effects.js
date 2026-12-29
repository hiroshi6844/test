const asset=name=>window.included?.[name]||'assets/'+name
const $=id=>document.getElementById(id)
const put=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v}
const reelCanvas=$('reels'),ctx=reelCanvas.getContext('2d',{alpha:false})
const icons=new Image()
const parts={7:[0,75,416,304,338],8:[419,75,416,304,338],A:[836,120,418,225,338],B:[8,467,385,335,224],R:[416,475,418,325,270],C:[842,463,401,345,212],W:[4,894,400,332,246],T:[405,860,435,385,240]}
icons.src=asset('icons.webp')
function drawSymbol(c,a,x,y,k=1){
 const [u,v,w,h,width]=parts[a]
 if(icons.naturalWidth)c.drawImage(icons,u,v,w,h,x-width*k/2,y-88*k,width*k,176*k)
}
function paintReels(){
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1200,576)
 for(let i=0;i<3;i++){
  let p=motion[i],j=Math.floor(p)
  for(let n=j-1;n<=j+2;n++)drawSymbol(ctx,symbol(i,n),200+400*i,288+(p-n)*192)
  const grad=ctx.createLinearGradient(i*400,0,400*i+400,0)
  for(let [x,c] of [[0,'#08041455'],[.06,'#8492aa15'],[.5,'#ffffff00'],[.94,'#8b93a911'],[1,'#08041455']])grad.addColorStop(x,c)
  ctx.fillStyle=grad;ctx.fillRect(400*i,0,400,576)
 }
 ctx.fillStyle='#100b10';for(let x of [400,800])ctx.fillRect(x-6,0,12,576)
 ctx.fillStyle=machine.g.pay&&!machine.spin?'#ffac00':'#d8122244'
 for(let y of [192,384])ctx.fillRect(0,y,1200,3)
}
const palette=['white','#4bc6ff','#ffed24','#53ff64','#ff432c','#ffd566','#fff']
const flashes=['足音が近づく…','挑戦状が届いた！','校内放送が響く','団員が集結！','空が燃えている！','ライバル乱入！','虹の団旗！']
const finale=['静寂','時を巻き戻せ','あの日、廃部が決まった。','ひとりでも、声を枯らした。','その声に、仲間が応えた。','今こそ、魂を解き放て！','全員、覚醒！','７ ７ ７']
const scenes=['day0','day1','day2','day3','hero','day4']
let currentScene,heat=0,burstAt=-10000
function artwork(name){
 if(currentScene===name)return
 currentScene=name
 $('scene').classList.toggle("face",name==="hero")
 $('scene').style.backgroundImage='url("'+asset(name+'.webp')+'")'
 $('scene').animate([{opacity:.4,transform:'scale(1.18)'},{opacity:1,transform:'scale(1)'}],{duration:300})
}
function impact(large=false){
 burstAt=performance.now()
 if(options.skip)return
 $('screen').animate([{filter:'brightness(2.7)'},{filter:'none'}],230)
 $('shout').animate([{scale:'2.3',opacity:.3},{scale:'.92',opacity:1},{scale:'1'}],{duration:large?550:280})
 if(large)$('cab').animate([0,-1,1,-.7,.7,-.3,0].map(i=>({transform:'translate('+i+'%, '+i*.5+'%)'})),350)
}
function render(){
 const g=machine.g,t=g.stats,p=g.phase,s=machine.spin,spin=!!s,ready=machine.paid!=null
 let art=scenes[g.stage],stage=stages[g.stage],title=g.last,sub='',extra='',color='#ffe17c'
 const f=p==='fight',hint=p==='hint',camp=p==='camp'
 heat=g.at?2:hint||camp?g.level:f?4:0
 if(hint){
  art=g.level>=5?'at5':g.level>=3?'day4':art
  sub=flashes[g.level-1];color=palette[g.level-1]
  extra='気配 '+ '◆'.repeat(g.level)
 }
 if(camp){art='camp'+g.exercise;stage='地獄の応援合宿';extra='気合 Lv.'+g.level+'　残り '+g.remain+'G';sub=camps[g.exercise];color=palette[g.level-1]}
 if(g.at){
  stage=courses[g.course]
  art=g.upper?'at1':'at0'
  extra='獲得 '+g.earned+'枚　STOCK '+g.stock
  if(p==='bonus'){art=g.kind===2?'at1':'at2';stage=bonusNames[g.kind];sub='残り '+g.remain+'G'}
  if(p==='fest'){art='at3';stage='限界突破応援祭';sub='×'+[1,2,3,5,10][g.mult]+'　残り '+g.remain+'G　計 +'+g.sum+'G'}
 }
 if(f){
  art='duel'+g.rival;stage=events[g.event];extra=['弱','中','強','最強'][g.rank]+'対決　残り '+g.remain+'G'
  sub='天晴 旭　VS　'+rivals[g.rival]
  if(spin&&g.remain===1)title='決めろ！'
 }
 if(!g.at&&!heat&&t.games&&!g.last)sub=spin&&s.role>=4?'風向きが変わったぞ…':['廃部まで、あと一人…','放課後は部員探しだ！','届け、俺たちの声！','今日も全力でいくぜ！'][Math.floor(t.games/6)%4]
 if(!spin&&g.sound==='lose')art='at4'
 if(!spin&&g.sound==='revive')art='duel5'
 if(g.endHint){sub=g.endHint;art=g.endHint.includes('杯')?'at2':'duel5'}
 if(spin&&rare(s.role)){
  const label={R:'再',B:'鈴',C:'桜桃',T:'気',W:'瓜'}
  extra=[...patterns[s.role]].map(a=>label[a]||names[a]).join('・')+' 狙え！';heat=4
 }
 if(!spin&&g.phase==='fest'&&g.remain===10&&g.sum)sub+='　継続中'
 if(g.add&&((spin&&(g.timing<=1||g.timing===2&&s.seq.length))||(!spin&&g.timing===7&&ready)))title='+'+g.add+'G'
 if(!spin&&g.add&&!title.includes('+'+g.add)&&g.timing!==7)extra='+'+g.add+'G　'+extra
 if(!spin&&g.add&&g.timing===7&&!ready&&g.sound==='add')title='まだだ…'
 if(spin&&g.add&&g.timing===9&&lockUntil>performance.now())title='時よ、止まれ…'
 if(promptType)title=promptType+'！'
 if(freezeStep>=0){
  art=['hero','hero','at4','at4','duel5','at5','at1','at1'][freezeStep];stage='記憶の断片';extra='PUSH でスキップ';title=finale[freezeStep];sub=''
 }
 $('scene').style.filter=freezeStep>=0&&freezeStep<3?'brightness(.22)':hint?'saturate('+(1+g.level*.17)+')':''
 artwork(art)
 $('logo').hidden=!!(t.games||spin||heat||title||g.at)
 $('shout').style.color=color
 $('shout').style.fontSize=title.length>10?'5cqw':title.startsWith('+')?'13cqw':'7cqw'
 $('shout').className=g.level===7?'colorful':title.startsWith('+')?'gilded':''
 $('extra').style.color=camp||hint?color:'#ffe599'
 put('stage',stage);put('sub',sub);put('extra',extra);put('shout',title)
 $('nav').replaceChildren()
 if(spin&&g.at&&s.role===3){
  put('sub','')
  for(let i=0;i<3;i++){
   let b=document.createElement('b')
   b.textContent=s.order.indexOf(i)+1
   if(s.seq.includes(i))b.style.opacity='.25'
   else if(![...s.order].filter(j=>!s.seq.includes(j)).indexOf(String(i)))b.className='next'
   $('nav').append(b)
  }
 }
 put('game',String(g.at?g.left:g.age).padStart(3,'0'))
 put('phase',p==='rush'?(g.upper?'天下無双RUSH':'青春爆走RUSH'):phases[p])
 put('atLabel',g.at?'GET':'AT');put('hits',String(g.at?g.earned:t.hits).padStart(2,'0'));put('unit',g.at?'枚':'回')
 put('credit',g.credit);put('pay',String(ready?0:g.pay).padStart(2,'0'))
 put('guide',freezeStep>=0?'魂の覚醒':promptType?'PUSH！':spin?(s.seq.length===3?'判定中':s.role>=4?roles[s.role]:'リールを止めろ！'):ready?'レバーオン！':g.result||'MAX BET を押せ！')
 $('bet').classList.toggle('on',!ready)
 $('lever').classList.toggle('on',ready&&!spin)
 $('push').classList.toggle('on',!!promptType||freezeStep>=0)
 document.querySelectorAll('.stop').forEach((b,i)=>b.classList.toggle('on',spin&&s.pos[i]<0&&freezeStep<0))
 $('cab').className=(heat||g.last?'hot ':'')+(g.upper||g.rainbow||g.level===7||freezeStep>=6?'upper':'')
 $('auto').classList.toggle('on',!!auto)
 put('auto',['AUTO','停止','×速'][auto])
 $('waves').setAttribute('d',options.mute?'M16 9L22 15M16 15L22 9':'M16 8Q20 12 16 16M19 4Q27 12 19 20')
 music(f?'fight':g.upper?'upper':p==='fest'?'bonus':p)
}
const fx=$('fx').getContext('2d')
function animateFX(time){
 fx.clearRect(0,0,1000,400)
 const pop=time-burstAt<450,fire=heat>=3||pop
 if(currentScene==='day2'||currentScene==='camp3'||(machine.g.phase==='fight'&&machine.g.event===2))running(time)
 fx.save()
 if(fire){
  if(pop){
   for(let i=0;i<14;i++){
    let u=(time-burstAt)/450
    fx.fillStyle='rgba(249,231,203,'+(1-u)*.18+')';fx.beginPath();fx.arc(80*i,400-120*u*(i%4),17+43*u,0,7);fx.fill()
   }
  }
  fx.fillStyle='#ff430077'
  for(let j=0;j<30;j++){
   let x=j*35,y=45+35*Math.sin(j*55+time*.013)
   fx.beginPath();fx.moveTo(x-36,400);fx.quadraticCurveTo(x+4,390,x+20,400-y*1.9);fx.lineTo(x+34,400);fx.fill()
  }
  fx.translate(500,200)
  fx.fillStyle='#fff7bf70'
  for(let i=0;i<96;i++){
   let x=245+100*Math.cos(i*67+time*.021)
   fx.rotate(Math.PI/48);fx.beginPath();fx.moveTo(x,0);fx.lineTo(590,-4);fx.lineTo(590,4);fx.fill()
  }
  fx.translate(-500,-200)
  if(pop||heat>4){
   fx.strokeStyle='#fff7cb';fx.lineWidth=4;fx.beginPath()
   for(let j=0;j<14;j++)fx.lineTo(70+j*10+Math.random()*60,j*32)
   fx.stroke()
  }
 }
 for(let i=0;i<(fire?82:24);i++){
  let x=(i*237+time*.047)%1010,y=405-((i*i*2.9+time*(fire?.26:.046)*(1+i%5*.2))%408)
  fx.fillStyle=i%3?'#ffdd68bd':'#fffdb5';fx.beginPath();fx.ellipse(x,y,i%4+2,1.5,-.75,0,7);fx.fill()
 }
 fx.restore()
}
// Independent visual cue. No changes to lottery state.
function cutIn(art,duration=820){
 if(options.skip||auto===2)return
 const c=$('cut')
 c.style.backgroundImage='url('+asset(art+'.webp')+')'
 c.animate([
  {opacity:0,transform:'translateX(75%)'},
  {opacity:1,transform:'translateX(0)',offset:.14},
  {opacity:1,transform:'scale(1.1)',offset:.78},
  {opacity:0,transform:'translateX(45%)'}
 ],duration)
}
function punch(){
 if(options.skip||auto===2)return
 let el=$('scene')
 el.classList.remove('clash')
 void el.offsetWidth
 el.classList.add('clash')
 if(currentScene?.startsWith('duel'))cutIn(currentScene,340)
}
function running(t){
 // Articulated runner in the foreground of sprint sequences.
 fx.save()
 fx.translate(154+50*Math.sin(t*.001),288-6*Math.abs(Math.cos(t*.013)))
 fx.rotate(.23)
 fx.strokeStyle='#161022';fx.lineCap='round';fx.lineJoin='round'
 const limb=(x,y,a,len,width,color)=>{
  let u=x+len*Math.sin(a),v=y+len*Math.cos(a)
  fx.beginPath();fx.moveTo(x,y);fx.lineTo(u,v)
  fx.lineWidth=width+4;fx.strokeStyle='#ffbd55';fx.stroke()
  fx.lineWidth=width;fx.strokeStyle=color;fx.stroke()
  return [u,v]
 }
 for(let j of [1,-1]){
  let phi=t*.013+(j===1?0:Math.PI),f=Math.cos(phi)
  const knee=limb(0,0,f*1.03+.29,33,17,'#191422')
  const foot=limb(...knee,f*.94-.55-1.15*Math.sin(phi),32,13,'#251f31')
  limb(...foot,1.45,12,8,'white')
  const elbow=limb(0,-39,-f*1.14-.37,23,13,'#151222')
  limb(...elbow,-f+1.05,24,10,'#fce2b0')
 }
 limb(0,0,Math.PI,44,29,'#110e1b')
 fx.fillStyle='#1c121d';fx.beginPath();fx.arc(1,-62,20,0,7);fx.fill()
 fx.fillStyle='#ffc078';fx.beginPath();fx.ellipse(10,-59,11,14,.2,0,7);fx.fill()
 fx.fillStyle='#181220';fx.beginPath();fx.moveTo(-14,-53);fx.lineTo(-24,-86);fx.lineTo(-10,-80);fx.lineTo(1,-91);fx.lineTo(26,-77);fx.lineTo(17,-65);fx.fill()
 limb(-16,-67,1.51,37,5,'#dc1315')
 limb(-16,-67,-1.43+.12*Math.sin(t*.023),57,6,'#dc1315')
 fx.restore()
}
