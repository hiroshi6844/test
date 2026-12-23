"use strict";
const C=Config;
const roll=p=>Math.random()<p, int=n=>Math.floor(Math.random()*n);
const orders=['012','021','102','120','201','210'];
class LotteryEngine{
 static table(type,k){
  let row=C[type].slice();
  if(type==='normal'){row[2]+=k*.0008;row[3]+=k*.00015}
  return row;
 }
 static draw(table){
  let r=Math.random();
  for(let i=1;i<table.length;i++){r-=table[i];if(r<0)return i}
  return 0;
 }
}
class DataManager{
 static fresh(setting=1){
  return {version:2,s:StateManager.fresh(setting),medals:1000,input:0,out:0,total:0,
   counts:C.roles.map(()=>0),history:[],graph:[0],sample:1,collection:[],best:0,streak:0,
   replay:false,pos:[19,19,19],paid:0,pending:null,bet:false,cost:0,last:{}};
 }
 static save(d,key='bakunetsu'){
  try{localStorage.setItem(key,JSON.stringify(d));return true}catch{return false}
 }
 static load(key='bakunetsu'){
  try{
   let d=JSON.parse(localStorage.getItem(key));
   if(d?.version!==2||!Array.isArray(d.graph)||!Array.isArray(d.collection)||!Array.isArray(d.history)||d.counts.length!==C.roles.length)return null;
   const validState=s=>Number.isInteger(s.setting)&&s.setting>=1&&s.setting<=6&&
    ['normal','omen','ready','battle','bonus','rush','festival','return'].includes(s.state);
   const pos=n=>Number.isInteger(n)&&n>=0&&n<21;
   if(!validState(d.s)||d.medals!==1000+d.out-d.input||d.pos.length!==3||!d.pos.every(pos))return null;
   const p=d.pending;
   if(p){
    if(!d.bet||!validState(p.next)||!p.event||!C.roles[p.role]||p.stops.length!==3)return null;
    if(!orders.some(v=>v.startsWith(p.order))||p.nav&&!orders.includes(p.nav))return null;
    if(!p.stops.every((n,i)=>p.order.includes(i)?pos(n):n===null))return null;
    if(p.stops.some((n,i)=>n!==null&&!p.wrong&&p.role&&C.strips[i][n]!==+C.lines[p.role][i]))return null;
    if(p.order.length===3&&(p.wrong||p.role===0)&&C.lines.includes(p.stops.map((n,i)=>C.strips[i][n]).join('')))return null;
   }
   return d;
  }catch{}
  return null;
 }
 static record(d,p,role){
  const s=d.s,e=p.event,net=d.paid-d.cost;
  d.total++;d.counts[role]++;
  if(p.was==='bonus')s.bNet+=net;
  if(p.inRush){s.aNet+=net;s.aGames++}
  d.best=Math.max(d.best,s.aNet,s.bNet);d.streak=Math.max(d.streak,s.set);
  if(e.prize){
   d.history.unshift([d.total,e.prize,e.interval]);d.history.length=Math.min(d.history.length,20);
  }
  for(let a of [p.cue,e.prize,e.title,e.add&&'上乗せ +'+e.add+'G',e.reversal&&'逆転復活',p.freeze&&'ロングフリーズ'])
   if(a&&!d.collection.includes(a))d.collection.push(a);
  if(d.total%d.sample===0)d.graph.push(d.out-d.input);
  if(d.graph.length>600){d.graph=d.graph.filter((_,i)=>!(i%2));d.sample*=2}
  d.last=e;
 }
}
class GameEngine{
 constructor(data,debug=false){this.d=data;this.debug=debug}
 save(){return this.debug||DataManager.save(this.d)}
 bet(){
  const d=this.d;
  if(d.bet||d.pending||(!d.replay&&d.medals<3))return false;
  d.cost=d.replay?0:3;d.medals-=d.cost;d.input+=d.cost;
  d.replay=false;d.bet=true;this.save();return true;
 }
 start(force={}){
  const d=this.d;
  if(!d.bet||d.pending)return false;
  const next={...d.s},event={};
  const p=GameEngine.plan(next,event,this.debug?force:{});
  d.paid=0;d.pending={...p,next,event,stops:[null,null,null],order:'',wrong:false};
  this.save();return true;
 }
 static plan(s,event,force={}){
  const was=s.state,inRush=s.active,k=s.setting-1;
  const freeze=force.freeze||(!inRush&&was!=='bonus'&&was!=='ready'&&force.role==null&&roll(C.freeze));
  const type=was==='bonus'?'bonus':inRush?'rush':'normal';
  const role=freeze?10:force.role??(was==='ready'?8+s.kind:LotteryEngine.draw(tables[type][k]));
  const nav=role===2&&type!=='normal'?orders[int(6)]:'';
  StateManager.step(s,role,event,freeze);
  return {role,nav,was,inRush,freeze};
 }
 stop(i,reels){
  const p=this.d.pending;
  if(!p||p.stops[i]!=null||![0,1,2].includes(i))return false;
  if(p.nav&&+p.nav[p.order.length]!==i)p.wrong=true;
  p.order+=i;
  p.stops[i]=reels.stop(i,C.lines[p.wrong?0:p.role],p.stops);
  this.save();return true;
 }
 finish(){
  const d=this.d,p=d.pending;
  if(!p||p.order.length!==3)return false;
  const row=p.stops.map((v,i)=>C.strips[i][v]).join('');
  const role=Math.max(0,C.lines.indexOf(row));
  if(role!==(p.wrong?0:p.role))throw Error('停止テーブル不一致');
  d.pos=p.stops;d.paid=C.payout[role];d.out+=d.paid;d.medals+=d.paid;d.replay=role===1;
  d.bet=false;d.pending=null;d.s=p.next;
  DataManager.record(d,p,role);this.save();return p;
 }
}
const tables=Object.fromEntries(['normal','rush','bonus'].map(t=>[t,C.settings.map((_,k)=>LotteryEngine.table(t,k))]));
class StateManager{
 static fresh(setting){
  return {setting,heat:0,heatLeft:0,state:'normal',g:0,mode:0,limit:999,stage:0,active:false,bonuses:0,ats:0,hits:0,base:0,aNet:0,bNet:0,aGames:0,set:0,allies:0};
 }
 static mode(s){
  let f=Math.random(),k=s.setting-1;
  s.mode=f<.025+k*.002?4:f<.124+k*.012?3:f<.30+k*.016?2:f<.57?1:0;
  s.limit=C.limit[s.mode];s.g=0;s.heat=0;s.heatLeft=0;
 }
 static omen(s,guaranteed=false){
  s.state='omen';s.length=4+int(29);s.age=0;
  BattleManager.prepare(s,guaranteed);s.real=s.win;
  s.stage=s.real&&roll(.07)?5:(s.heat?3:0);
 }
 static step(s,r,e,freeze){
  let k=s.setting-1;
  if(!s.active&&s.state!=='bonus'&&s.state!=='ready'){s.g++;s.base++}
  if(freeze||r>=8){BonusManager.enter(s,e,r-8);return}
  if(s.state==='bonus'){BonusManager.step(s,e,r);return}
  if(!s.active&&s.g>=s.limit){BonusManager.ready(s,e);return}
  if(s.state==='battle'){BattleManager.step(s,r,e);return}
  if(s.state==='festival'||s.active){ATManager.step(s,e,r);return}
  if(s.state==='return'){
   if(roll(.006+k*.001+(r>=3?.10:0))){ATManager.enter(s,e,true);return}
   if(!--s.left){s.state='normal';s.stage=1;e.title='また明日！'}
   return;
  }
  if(s.state==='omen'){
   s.age++;
   if(s.age>=s.length||r>=3&&roll(.26)){
    BattleManager.open(s,e);return;
   }
   if(s.real&&s.age===s.length-1&&roll(.2))s.stage=5;
   else if(s.stage!==5)s.stage=s.age>=16?4:s.age>=10?3:s.age>=5?0:s.stage;
   return;
  }
  if(--s.heatLeft<=0){s.heat=0;if(s.stage>=3)s.stage=int(3)}
  if(!s.heat&&s.g%14===0)s.stage=int(3);
  const zone=C.zones.findIndex(([a,b])=>a<=s.g&&s.g<=b);
  const rare=r>=3,h=s.heat||0;
  if(rare&&roll((.003+.0008*k)*(r===4?3:1))){ATManager.enter(s,e);return}
  if(r===7||rare&&roll(.006+.002*k)){BonusManager.ready(s,e,r===7?1:undefined);return}
  let rate=C.omenRate[r]*(1+h*.66)+.00068;
  if(zone>=0)rate+=C.zoneRate[s.mode]/(C.zones[zone][1]-C.zones[zone][0]+1);
  if(s.limit-s.g<20)rate+=.013;
  if(roll(rate*C.factor[k])){
   this.omen(s);if(roll(.22))BattleManager.open(s,e);
  }else if(rare&&roll(.38+.032*k)){
   s.heat=roll(.19+h*.35)?2:1;s.heatLeft=13+int(18);s.stage=2+s.heat;
  }
 }
}
class BattleManager{
 static prepare(s,sure=false,id=int(8),stars){
  s.match=id;s.rival=[0,1,2,3,4,5,1,5][id];s.rounds=2+int(4);s.round=0;
  let x=Math.random()-.008*(s.setting-1);
  s.stars=stars||(sure?5:x<.31?1:x<.62?2:x<.85?3:x<.977?4:5);
  // Discount the chance of subsequent upgrades for this many rounds.
  let table=tables[s.active?'rush':'normal'][s.setting-1];
  let rewrite=table[2]*.009+table.slice(3).reduce((a,b)=>a+b)*.31;
  let chance=C.stars[s.stars-1]+.002*(s.setting-3);
  s.win=s.stars===5||roll(1-(1-chance)/(1-rewrite)**s.rounds);
 }
 static open(s,e){s.state='battle';s.stage=s.match===7?5:4;e.title=C.events[s.match]}
 static step(s,r,e){
  s.round++;
  if(!s.win&&roll(r===2?.009:r>=3?.31:0)){s.win=true;e.help=true}
  if(s.round<s.rounds){e.title=e.help?'助太刀参上！':roll(.5)?'一歩前へ！':'まだまだ！';return}
  e.push=true;e.victory=s.win;e.reversal=s.win&&roll(.24);
  s.win=s.real=false;
  if(s.active){
   s.state='rush';s.stage=5;
   if(e.victory)ATManager.add(s,e,ATManager.amount(20));
  }else if(e.victory)BonusManager.ready(s,e);
  else {s.state='normal';s.stage=int(3);s.heat=s.heatLeft=0}
  e.title=e.victory?'大勝利!!':'惜敗…';
 }
}
function hit(s,e){
 e.interval=s.g;
 if(!s.active)s.hits++;
 s.real=s.win=false;s.heat=s.heatLeft=0;
}
class BonusManager{
 static ready(s,e,kind){
  s.kind=kind??(roll(.009)?2:roll(.17)?1:0);s.state='ready';s.stage=5;
  s.real=s.win=false;e.title=['赤','青','金'][s.kind]+'７を狙え！';
 }
 static enter(s,e,kind){
  hit(s,e);s.state='bonus';s.kind=kind;s.left=C.bonusLength[kind];s.bNet=0;
  s.bonuses++;s.stage=kind===0?3:kind===1?4:5;
  s.ticket=kind===2||s.active;s.allies=s.active?s.allies:0;
  e.prize=e.title=C.roles[8+kind];
 }
 static step(s,e,r){
  if(roll((s.kind===0?.003:.012)+(r>=3?.045:0)))s.ticket=true;
  if(s.allies<6&&roll(r>=3?.6:.043)){s.allies++;e.title='仲間が合流！'}
  if(--s.left)return;
  StateManager.mode(s);e.bonusEnd=true;
  if(s.ticket){
   if(!s.active)ATManager.enter(s,e);
   else {s.state='rush';s.stage=5}
   if(s.kind===2)ATManager.festival(s,e);
   e.title='RUSH '+(e.prize?'突入!!':'復帰!!');
  }else {s.state='normal';s.stage=0;e.title='青春は続く！'}
 }
}
class ATManager{
 static enter(s,e,back=false){
  if(!back&&s.state!=='bonus'){hit(s,e);s.allies=0;StateManager.mode(s)}
  if(!back){s.aNet=0;s.aGames=0;s.set=0}
  s.set++;s.ats++;s.state='rush';s.active=true;s.remain=50;s.stage=5;s.added=0;
  e.prize='爆熱応援RUSH';e.title=back?'再点火!!':e.prize;
 }
 static step(s,e,r){
  if(s.state==='festival'){this.strike(s,e,r);return}
  s.remain--;
  if(s.remain===0){
   if(roll(.117)){s.set++;s.remain=50;e.title='継続！ +50G'}
   else {s.state='return';s.active=false;s.left=16;s.stage=3;e.title='応援終了';e.rushEnd=true}
   return;
  }
  let rare=r>=3;
  if(roll(rare?.034:.00065)){BonusManager.ready(s,e);return}
  if(r===7||roll(rare?.019:.00038)){this.festival(s,e);return}
  if(roll(rare?.14:.002)){
   BattleManager.prepare(s);BattleManager.open(s,e);return;
  }
  if(roll(rare?.33:.0018))this.add(s,e,this.amount(r===4?30:10));
 }
 static amount(min){
  let x=Math.random();
  return Math.max(min,C.extension[C.extensionOdds.findIndex(p=>p>x)]);
 }
 static add(s,e,n){
  s.added+=n;s.remain+=n;e.add=n;e.title='+'+n+'G';
 }
 static festival(s,e){
  s.state='festival';s.left=10;s.festTotal=0;s.stage=5;e.title='魂の連打祭';
 }
 static strike(s,e,r){
  let n=r>=3?this.amount(30):r===2?(roll(.1)?20:10):5;
  this.add(s,e,n);s.festTotal+=n;e.mash=true;
  if(!--s.left){
   if(roll(.1)){s.left=10;e.more=true}
   else{s.state='rush';e.festEnd=s.festTotal}
  }
 }
}
class Simulator{
 constructor(setting){
  this.s=StateManager.fresh(setting);this.input=this.out=this.n=this.atIn=this.atOut=this.atN=this.free=0;
 }
 run(n){
  for(let j=0;j<n;j++){
   const cost=this.free?0:3;
   const p=GameEngine.plan(this.s,{});
   const pay=C.payout[p.role];
   this.free=p.role===1;this.input+=cost;this.out+=pay;this.n++;
   if(p.inRush&&p.was!=='bonus'&&p.was!=='ready'){this.atN++;this.atIn+=cost;this.atOut+=pay}
  }
  return {setting:this.s.setting,n:this.n,input:this.input,out:this.out,rate:this.out*100/this.input,
    bonus:this.s.bonuses,at:this.s.ats,first:this.s.base/this.s.hits,net:(this.atOut-this.atIn)/this.atN};
 }
}
