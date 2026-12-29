const R=typeof module!=='undefined'?require('./reelController.js'):{makeSpin,payout,orders,roles}
const modes=['通常A','通常B','チャンス','天国','超天国'],ceilings=[999,699,399,99,32]
const states=['低確','通常','高確','超高確']
const stages=['教室','部室','商店街','河川敷','夕暮れの校庭','夜の体育館']
const rivals=['米俵 丸太','風切 銀','理知院 カイ','一文字 凛','皇 金獅郎']
const events=['大食い対決','腕相撲','短距離走','ドッジボール','料理対決','カラオケ対決','綱引き','応援合戦']
const camps=['タイヤ引き','滝行','団旗上げ','山道ダッシュ','瓦割り','大声応援']
const courses=['校内制圧','商店街パレード','全国遠征','全国大会','伝説の決勝戦']
const bonusNames=['赤7ボーナス','青7ボーナス','プレミアムボーナス']
const phases={normal:'通常時',hint:'前兆',camp:'応援合宿',fight:'対決',rush:'青春爆走',bonus:'ボーナス',fest:'応援祭'}
const limits=[80,400,100,500,200,300,16384,8192,16384]
const common=[.0693,.0695,.071,.073,.0756,.0784]
const orderBell=common.map(c=>.401-c)
const triggers=[.023,.020,.021,.0255,.035,.051]
const zones=[50,100,200,300,400,600,800]
const addList=[5,10,20,30,50,100,200,300]
const pick=(rng,arr)=>arr[Math.floor(rng()*arr.length)]
const rare=a=>a>=4
const strongRole=a=>[5,7,9,10,11,12].includes(a)
const transitions={normal:['hint','camp','fight','rush'],hint:['camp','fight','rush'],camp:['fight','rush'],fight:['normal','rush'],rush:['bonus','fest','fight','normal'],bonus:['rush','fest','bonus'],fest:['rush','bonus']}
class Engine{
 constructor(setting=1,rng=Math.random,fast=false){
  this.rng=rng;this.fast=fast
  this.g={s:setting-1,credit:1000,phase:'normal',replay:false,stage:4,state:1,age:0,mode:0,at:false,upper:false,left:0,stock:0,add:0,hidden:0,earned:0,atAge:0,level:1,revive:false,remain:0,history:[],modes:[],graph:[[0,0]],seen:[],pos:[0,7,15],pay:0,last:'',stats:{games:0,normal:0,input:0,out:0,hits:0,ends:0,battles:0,wins:0,bonus:0,max:0,totalAT:0,atGames:0,ceiling:0,upper:0,counts:Array(13).fill(0)}}
  this.mode(true)
 }
 go(p){
  let g=this.g
  if(p!==g.phase&&!transitions[g.phase].includes(p))throw Error(g.phase+' → '+p)
  if(!this.fast&&p!==g.phase)this.log(phases[g.phase]+' → '+phases[p])
  g.phase=p
 }
 log(txt){
  if(this.fast)return
  let g=this.g
  g.history.unshift(g.stats.games+'G　'+txt)
  g.history.length=Math.min(g.history.length,60)
 }
 show(msg,type='hit'){this.g.last=msg;this.g.sound=type}
 mode(first=false){
  const g=this.g,r=this.rng(),k=g.s
  let boost=!first&&g.mode===4?.21:!first&&g.mode===1?.045:0
  g.mode=r<.012+.003*k+boost*.3?4:r<.10+.014*k+boost?3:r<.22+.025*k+boost?2:r<.48+.028*k+boost?1:0
  if(!this.fast){g.modes.unshift([g.stats.games,g.mode]);g.modes=g.modes.slice(0,40)}
  g.state=1;g.age=0;g.stage=first?4:0;g.revive=false;g.level=1
 }
 // Charge is reserved by BET. A spin may only be settled once.
 bet(){
  if(this.spin||this.paid!=null)return false
  let g=this.g
  if(!g.replay&&g.credit<3){g.credit+=1000;this.log('仮想メダル 1000枚補給')}
  this.paid=g.replay?0:3;g.credit-=this.paid
  return true
 }
 draw(){
  let r=this.rng()
  for(let i=0;i<limits.length;i++){
   r-=1/limits[i]
   if(r<0)return i+4
  }
  if((r-=.137)<0)return 1
  if((r-=common[this.g.s])<0)return 2
  return r<orderBell[this.g.s]?3:0
 }
 start(forced=null,freeze=false,add=0){
  if(this.paid==null||this.spin)return
  let g=this.g
  g.last=g.sound=g.endHint='';g.add=0;g.burst=false;g.rainbow=false
  g.freeze=freeze||(!g.at&&forced==null&&this.rng()<1/65536)
  const a=g.freeze?11:forced??this.draw()
  this.spin=R.makeSpin(a,pick(this.rng,R.orders))
  if(g.at){
   let f=1+.13*g.course+(g.upper?.5:0),r=this.rng
   if(g.phase==='fest'){
    if(r()<.09)g.mult=Math.min(4,g.mult+1)
    if(rare(a)||r()<(a===2||a===3?.45:.10))g.add=(strongRole(a)?20:rare(a)?10:5)*[1,2,3,5,10][g.mult]
   }else if(g.phase==='bonus'){
    if(rare(a)||r()<[.026,.064,.105][g.kind])g.add=this.amount(a)
   }else if(g.phase==='rush'&&(r()<(strongRole(a)?1:rare(a)?.28*f:.002*f)))g.add=this.amount(a)
   if(add)g.add=add
   g.timing=Math.floor(r()*10)
  }
  return this.spin
 }
 amount(a){
  let r=this.rng()+(strongRole(a)?.071:rare(a)?.019:0)
  return addList[r<.58?0:r<.85?1:r<.95?2:r<.99?3:r<1.066?4:r<1.070?5:r<1.0708?6:7]
 }
 settle(){
  const s=this.spin
  if(!s||s.seq.length!==3)return false
  const g=this.g,t=g.stats,a=s.role,p=R.payout(s),cost=this.paid
  this.paid=null;this.spin=null
  g.pos=s.pos;g.replay=a===1;g.pay=p;g.credit+=p
  t.games++;t.counts[a]++;t.input+=cost;t.out+=p
  g.result=a===1?'リプレイ':p?R.roles[a]:rare(a)?'取りこぼし':s.miss?'押し順ミス':''
  if(g.at){
   g.earned+=p-cost;g.atAge++
   this.atTurn(a)
  }else{
   t.normal++;g.age++
   this.normalTurn(a)
  }
  if(!this.fast){
   if(t.games%10===0){
    g.graph.push([t.games,t.out-t.input])
    if(g.graph.length>700)g.graph=g.graph.filter((_,i)=>i%2===0)
   }
   for(const v of [g.phase,g.upper?'upper':'',g.freeze?'freeze':'',g.add?'add':''])if(v&&!g.seen.includes(v))g.seen.push(v)
   if(g.last)this.log(g.last.replaceAll('\n',' '))
  }
  return true
 }
 hint(real){
  const g=this.g
  this.go('hint');g.real=real;g.remain=g.duration=pick(this.rng,[8,16,24,32]);g.level=1
  this.show(pick(this.rng,['廊下に足音…','校内放送…','挑戦状だ！']),'hint')
 }
 camp(real){
  const g=this.g
  this.go('camp');g.real=real;g.remain=g.duration=10+Math.floor(this.rng()*11);g.level=1;g.exercise=0
  this.show('地獄の\n応援合宿','fight')
 }
 fight(real=false){
  const g=this.g,r=this.rng
  this.go('fight');g.remain=g.duration=2+Math.floor(r()*4)
  g.rival=Math.floor(r()*5);g.event=Math.floor(r()*8)
  let z=r()+.034*(g.level-1)
  g.rank=z<.63?0:z<.89?1:z<.98?2:3
  g.won=real||r()<[.025,.16,.48,.92][g.rank]+g.s*.009
  g.changed=false;g.real=real;this.show(events[g.event],'fight')
 }
 battle(a){
  let g=this.g,r=this.rng
  let fav=[2,3,1,2,1,3,2,1][g.event]
  let rate=[.005,.03,.1,.1,.35,.8,.35,.8,.35,.8,1,1,1][a]
  if(!g.won&&r()<rate*(a===fav?2:1)){g.won=true;g.changed=true}
  if(--g.remain>0)return
  g.stats.battles++
  if(g.won){
   g.stats.wins++
   const msg=g.changed?pick(r,['逆転勝利！','仲間参戦！','薄氷の勝利']):pick(r,['勝利！','圧勝！','大勝利！'])
   if(g.at){
    this.go('rush');g.add=pick(r,[10,20,30,50]);g.left+=g.add
    this.show(msg+'\n+'+g.add+'G','add')
   }else if(!g.real&&r()<.1){
    this.go('normal');g.revive=true;this.show('敗北…','lose')
   }else this.rush(msg)
  }else{
   this.go(g.at?'rush':'normal')
   if(r()<.018+.004*g.s){
    if(g.at){g.left+=20;this.show('復活！ +20G','revive')}
    else this.rush('復活勝利！')
   }else this.show('敗北…','lose')
  }
  g.level=1
 }
 normalTurn(a){
  let g=this.g,r=this.rng,k=g.s
  if(g.freeze||a>=10||g.age>=ceilings[g.mode]||g.revive){
   if(g.phase==='fight'){g.stats.battles++;g.stats.wins++}
   if(g.age>=ceilings[g.mode])g.stats.ceiling++
   this.rush(g.freeze?'魂の覚醒！':g.revive?'復活勝利！':a>=10?'一撃必勝！':'天井到達！')
   if(g.freeze){g.left+=100;this.bonus(2)}
   else if(a>=11)this.bonus(a-11)
   return
  }
  if(g.phase==='fight')return this.battle(a)
  if(g.phase==='camp'){
   if(rare(a)&&r()<(strongRole(a)?.8:.35))g.real=true
   if(rare(a)||r()<(a?.34:.065))g.level=Math.min(g.real?7:6,g.level+(strongRole(a)?2:1))
   g.exercise=(g.duration-g.remain+1)%6
   if(!--g.remain)this.fight(g.real)
   return
  }
  if(g.phase==='hint'){
   if(rare(a)&&r()<(strongRole(a)?.55:.12))g.real=true
   let step=1-g.remain/g.duration
   g.level=Math.min(6,1+Math.floor(step*4+r()*1.5+(g.real?.65:0)))
   if(g.real&&r()<.018){g.rainbow=true;g.level=7}
   if(!--g.remain){
    if(r()<.45)this.camp(g.real)
    else this.fight(g.real)
   }
   return
  }
  if(rare(a)){
   if(r()<(.006+.0016*k)*(strongRole(a)?3:1)*(1+g.state*.5))return this.rush('直撃！')
   if(r()<triggers[k]*(strongRole(a)?2.9:1)*[.72,1,1.65,2.4][g.state]){
    let real=r()<(strongRole(a)?.24:.07)
    if(r()<.18)this.fight(real)
    else if(r()<.25)this.camp(real)
    else this.hint(real)
    return
   }
   if(r()<.42+.04*k)g.state=Math.min(3,g.state+1)
  }else if(r()<.043)g.state=Math.max(0,g.state-1)
  else if(r()<.024+.002*k)g.state=Math.min(3,g.state+1)
  if(g.age%12===0||rare(a))g.stage=pick(r,[[0,1],[0,1,2,3],[2,3,4,4],[4,5,5]][g.state])
  const zone=zones.indexOf(g.age+8)
  if(zone>=0&&r()<[.021,.043,.10,.22,1][g.mode]*(zone%2===g.mode%2?1.6:.8)){
   this.hint(r()<.58);g.remain=g.duration=8
  }else if(r()<.00052+.00005*k)this.hint(false)
 }
 rush(msg='青春爆走RUSH'){
  const g=this.g,r=this.rng()
  this.go('rush');g.stats.hits++
  this.log('AT初当たり '+g.age+'G')
  g.at=true;g.upper=false;g.earned=g.atAge=g.course=g.hidden=g.stock=0
  g.left=50+(r<.03?30:r<.13?10:r<.32?5:0)
  g.level=1;g.revive=false
  this.show(msg+'\n青春爆走 '+g.left+'G',msg.includes('復活')?'revive':'win')
 }
 promote(){
  let g=this.g
  if(g.upper)return
  g.upper=true;g.stats.upper++;g.course=4
  this.show('天下無双RUSH','big')
 }
 bonus(kind){
  let g=this.g
  this.go('bonus');g.stats.bonus++;g.kind=kind;g.remain=[30,50,100][kind]
  this.show(bonusNames[kind],'seven')
 }
 fest(){
  let g=this.g
  this.go('fest');g.remain=10;g.mult=g.sum=0
  this.show('限界突破\n応援祭','big')
 }
 ending(){
  const g=this.g,r=this.rng()
  g.endHint=r<.004*g.s?['','銅杯・二年目','銀杯・三年目','金杯・四年目','白金杯・五年目','虹杯・六年目'][g.s]:r<.05+.033*g.s?'全員集合':r<.28+.03*g.s?'まだ上を目指せる！':'明日も声を枯らそうぜ！'
 }
 atTurn(a){
  const g=this.g,r=this.rng
  if(g.phase==='fight')return this.battle(a)
  if(g.add){
   if(g.timing===8&&g.phase==='rush'){g.hidden+=g.add;g.add=0}
   else{
    g.left+=g.add
    this.show('+'+g.add+'G',g.add>=50?'big':'add')
   }
  }
  if(g.phase==='bonus'){
   if(a>=11||r()<1/240){g.stock++;this.show('液晶７揃い！\nストック獲得','seven')}
   if(g.kind>0&&r()<(rare(a)?.14:.002))g.pendingFest=true
   if(!--g.remain){
    this.go('rush');this.ending()
    this.show('祝宴終了','win')
    if(g.kind===2)this.promote()
    if(g.pendingFest){g.pendingFest=false;this.fest()}
   }
   return
  }
  if(g.phase==='fest'){
   g.sum+=g.add
   if(!--g.remain){
    if(r()<.18){g.remain=10;this.show('継続！','win')}
    else if(r()<.06){g.remain=10;this.show('復活！','revive')}
    else{this.go('rush');this.show('合計 +'+g.sum+'G','big');if(g.sum>=150)this.promote()}
   }
   return
  }
  g.left--
  if(g.add>=100||a===10)this.promote()
  const bias=(1+.16*g.course)*(g.upper?1.5:1)
  if(r()<.028)g.course=Math.min(4,g.course+1)
  if(g.left===0&&a>=10)g.left++
  if(g.left&&(a>=10||r()<bias*(rare(a)?.019:.00025)))this.bonus(a===10?2:a>=11?a-11:pick(r,[0,0,0,1]))
  else if(g.left&&r()<bias*(rare(a)?.009:.00013))this.fest()
  else if(g.left&&r()<(rare(a)?.042:.001))this.fight()
  else if(!g.left){
   if(g.hidden){g.left=g.hidden;g.hidden=0;this.show('秘蔵 +'+g.left+'G','big')}
   else if(g.stock){g.stock--;g.left=20;this.show('継続 +20G','revive')}
   else if(r()<.035+.007*g.s){g.left=15;this.show('引き戻し！ +15G','revive')}
   else{
    const t=g.stats
    t.ends++;t.totalAT+=g.earned;t.atGames+=g.atAge;t.max=Math.max(t.max,g.earned)
    this.ending();this.show('獲得 '+g.earned+'枚','win')
    this.go('normal');g.at=g.upper=false;this.mode()
   }
  }
 }
}
if(typeof module!=='undefined')module.exports={Engine,common,orderBell,triggers,ceilings,modes,limits}
