"use strict";
const byId=id=>document.getElementById(id),fmt=n=>n.toLocaleString('ja-JP');
const buttons=[...document.querySelectorAll('#stops button')];
const dialog=$('dialog'),now=()=>performance.now();
const icons={
 auto:['オート','M4 4v16l12-8z M20 4v16'],
 fast:['高速','M2 5v14l10-7z M12 5v14l10-7z'],
 skip:['スキップ','M3 5l10 7-10 7 M18 5v14'],
 data:['データ','M3 3v18h18 M6 16l5-7 4 4 6-9'],
 mute:['音量','M3 9h4l6-5v16l-6-5H3z M16 9q3 3 0 6 M19 5q6 7 0 14'],
 help:['遊び方','M10 10a3 3 0 1 1 3 3v1m0 3h.01 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0'],
 menu:['設定','M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4v4h4V4zM14 10v4h4v-4zM6 16v4h4v-4z']
};
class UIManager{
 constructor(){
  this.fx=new EffectManager();this.snd=new SoundManager();this.reels=new ReelController();
  this.pref={mute:false,fast:false,wait:false,autoBet:false,volume:32};
  try{Object.assign(this.pref,JSON.parse(localStorage.getItem('bakPref')))}catch{}
  this.auto=false;this.next=0;this.force={};this.debugger=new DebugManager(this);
  $('footer').innerHTML=Object.entries(icons).map(([id,[name,path]])=>'<button id="'+id+'"><svg viewBox="0 0 24 24"><path d="'+path+'"/></svg><span>'+name+'</span></button>').join('');
  for(let id of [...Object.keys(icons),'bet','lever','push'])byId(id).onclick=()=>this.action(id);
  buttons.forEach((el,i)=>el.onclick=()=>this.action(i));
  $('#push').onpointerdown=()=>{this.held=true};
  for(let e of ['pointerup','pointercancel','blur'])window.addEventListener(e,()=>this.held=false);
  document.addEventListener('keydown',e=>{
   if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
   let id={Space:'space',KeyZ:0,KeyX:1,KeyC:2,Enter:'push',KeyA:'auto',KeyS:'skip',KeyM:'mute'}[e.code];
   if(id!=null){e.preventDefault();if(!e.repeat)this.action(id)}
  });
  $('#close').onclick=()=>dialog.close();
  dialog.onclose=()=>{this.sync();this.next=now()+260};
  this.use(new GameEngine(DataManager.load()||DataManager.fresh()));
  // Assets load asynchronously on first visit, including when opened from disk.
  Promise.all(Object.values(art).map(im=>im.decode().catch(()=>null))).then(()=>{
   if(this.phase==='idle'||this.phase==='freeze')this.reels.draw()
  });
  requestAnimationFrame(t=>this.frame(t));
 }
 get d(){return this.game.d}
 use(g){
  this.game=g;this.auto=false;this.phase='idle';this.fx.frozen=false;this.fx.result=null;this.fx.step=0;
  this.reels.pos=this.d.pos.slice();this.reels.highlight=false;this.reels.draw();
  this.force={};this.cool=0;this.waitUntil=0;this.lockedUntil=0;this.notice='';this.fx.mark=now();this.next=now()+450;
  if(this.d.pending)this.spin(true);
  this.sync();
 }
 sound(){
  this.snd.init();this.snd.volume(this.pref.mute?0:this.pref.volume/100);
 }
 prefs(){
  try{localStorage.setItem('bakPref',JSON.stringify(this.pref))}catch{}
  this.sound();this.sync()
 }
 action(id){
  this.sound();
  if(id==='space')id=this.d.bet?'lever':'bet';
  if(['menu','help','data'].includes(id)){if(id!=='data')this.auto=false;this.sync();this.panel(id);return}
  if(id==='auto'){if(this.d.medals<3&&!this.d.bet&&!this.d.replay)return;this.auto=!this.auto;this.next=0;this.sync();return}
  if(id==='fast'||id==='mute'){this.pref[id]=!this.pref[id];this.prefs();return}
  if(id==='skip'){this.skip();return}
  if(id==='push'){
   if(this.phase==='push')this.finish();
   else if(this.phase==='mash'){this.taps++;this.snd.drum();this.fx.burst();if(this.taps>=4)this.finish()}
   return;
  }
  if(typeof id==='number'){this.stop(id);return}
  if(this.phase!=='idle'||now()<this.cool)return;
  if(id==='bet'&&this.game.bet()){
   this.notice='';this.fx.result=null;this.snd.play('coin');this.snd.play('bet',.08);
   this.reels.highlight=false;this.reels.draw();this.next=now()+this.delay(310);this.sync()
  }else if(id==='lever'&&now()>=this.waitUntil&&this.game.start(this.force)){
   this.force={};this.spin(false)
  }
 }
 delay(n){return this.pref.fast?Math.min(85,n/5):n}
 spin(resume){
  let p=this.d.pending,t=now(),fx=this.fx;
  this.waitUntil=t+(this.pref.wait?4100:0);
  if(!resume){fx.choose(p,this.d.s);this.game.save()}
  fx.mark=fx.startTime=t;fx.step=p.order.length;fx.result=null;
  fx.frozen=!!p.freeze&&!p.order.length;this.phase=fx.frozen?'freeze':'spin';
  this.reels.spin(this.d.pos,this.pref.fast);
  if(resume)p.stops.forEach((n,i)=>{if(n!=null)this.reels.lock[i]={target:n,start:t-700,slide:0,duration:50}});
  this.next=t+this.delay(590);this.lockedUntil=t+(p.cue==='硬直'?this.delay(1250):0);
  $('#lever').classList.add('pull');setTimeout(()=>$('#lever').classList.remove('pull'),155);
  if(fx.frozen||p.cue==='無音')this.snd.silence();
  else{
   this.snd.play('start',p.cue==='遅れ'?.42:0);
   if(p.cue==='太鼓')this.snd.drum(.55,.22);
   if(this.d.s.state==='omen'&&this.d.s.age>=8)this.snd.drum(Math.min(.7,this.d.s.age*.024),.16);
   if(p.role>=3)this.snd.play('rare',.1);
   if(p.color>=4)this.snd.play('up',.25);
  }
  this.sync()
 }
 stop(i){
  if(this.phase!=='spin'||now()<this.lockedUntil||!this.game.stop(i,this.reels))return;
  let p=this.d.pending;
  this.fx.step=p.order.length;this.next=now()+this.delay(324);
  if(p.cue!=='無音')this.snd.play('stop');
  if(p.color>=4||p.was==='battle')this.fx.burst();
  this.sync()
 }
 landed(skip=false){
  let p=this.d.pending;
  if(!skip&&(p.event.push||p.event.mash)){
   this.phase=p.event.push?'push':'mash';this.taps=0;
   this.next=now()+this.delay(930);this.deadline=now()+3500;this.lastTap=0;
   this.snd.play('up');this.sync()
  }else this.finish(skip)
 }
 finish(skip=false){
  let p=this.game.finish();if(!p)return;
  const e=p.event,fx=this.fx;
  this.phase='idle';fx.step=0;fx.result=e.title&&!skip?e:null;fx.resultAt=now();
  let duration=e.reversal?2630:e.bonusEnd||e.prize||e.add>=100||e.festEnd?2310:e.title?1330:300;
  fx.until=fx.resultAt+(skip?0:this.delay(duration));this.next=fx.until;
  this.notice=!p.wrong&&p.role>=2&&p.role<=7?C.roles[p.role]+'　+'+this.d.paid+' 枚':'';
  this.cool=now()+(skip?0:this.delay(e.title?420:110));
  this.reels.pos=this.d.pos.slice();this.reels.highlight=!p.wrong&&p.role>0;this.reels.draw();
  if(!skip){
   if(e.add>=100)this.snd.shout();
   if(e.prize||e.victory||e.add)fx.burst(e.add>=100||e.prize?3:1);
   let tune=e.reversal?'lose':e.victory?'win':e.victory===false?'lose':e.prize?(this.d.s.state==='bonus'?'bonus':'rush'):e.add?'add':this.d.s.state==='battle'?'battle':this.d.paid?'pay':'';
   if(tune)this.snd.play(tune);
   if(e.reversal)this.snd.play('back',1.1);
  }
  if(this.d.medals<3&&!this.d.replay)this.auto=false;
  this.sync();
  if(dialog.open&&$('#liveAuto'))this.liveData();
 }
 skip(){
  let p=this.d.pending;
  if(!p){this.fx.result=null;this.cool=0;this.next=now();this.sync();return}
  this.fx.frozen=false;
  for(let i of (p.nav||'012'))if(p.stops[i]==null)this.game.stop(+i,this.reels);
  this.landed(true);
 }
 sync(){
  let checkTime=now(),d=this.d,s=d.s,p=d.pending,fx=this.fx,idle=this.phase==='idle',can=idle&&now()>=this.cool;
  let lack=d.medals<3&&!d.replay&&!d.bet;
  $('#credit').textContent=d.medals;$('#credit').style.fontSize=d.medals>99999?'2.65cqw':d.medals>9999?'3.35cqw':'';
  $('#paid').textContent=d.paid;$('#coins').textContent=this.game.debug?'開発モード':'持ちメダル '+fmt(d.medals)+' 枚';
  $('#diff').textContent='差枚 '+(d.out>=d.input?'+':'')+fmt(d.out-d.input)+' 枚';
  $('#bet').disabled=!can||d.bet||lack;$('#lever').disabled=!can||!d.bet||now()<this.waitUntil;
  $('#push').disabled=!['push','mash'].includes(this.phase);
  buttons.forEach((b,i)=>b.disabled=this.phase!=='spin'||p.stops[i]!=null||now()<this.lockedUntil);
  $('#nav').innerHTML=p?.nav&&!p.wrong?[0,1,2].map(i=>'<b class="'+(+p.nav[p.order.length]===i?'next':'')+'">'+(p.stops[i]==null?p.nav.indexOf(i)+1:'')+'</b>').join(''):'';
  $('#msg').textContent=({push:'PUSHで決着！',mash:'連打・長押し！',freeze:'…',spin:p?.wrong?'押し順ミス':p?.nav?'数字の順に停止！':'リールを止めろ！'})[this.phase]||
   (lack?'メダル切れ・設定からリセット':d.bet?(now()<this.waitUntil?'ウェイト中':'レバーを叩け！'):d.replay?'REPLAY ・ 次回無料':s.state==='ready'?'７を狙え！':this.notice||'MAX BET でスタート');
  for(let id of ['auto','fast','mute'])byId(id).classList.toggle('on',id==='auto'?this.auto:this.pref[id]);
  $('#mute span').textContent=this.pref.mute?'消音中':'音量';
  $('#bonusLamp').classList.toggle('lit',['ready','bonus'].includes(s.state));$('#rushLamp').classList.toggle('lit',s.active);
  $('#machine').classList.toggle('hot',s.active||s.state==='bonus');
  $('#machine').style.setProperty('--light',p?.color?colors[p.color]:s.active?'#ffad00':'#ff2600');
  $('#push').classList.toggle('gold',p?.color>=4||this.phase==='mash');
  $('#window').classList.toggle('chance',p?.color>=3);
  $('#machine').classList.toggle('rainbow',p?.color===7);
  this.refresh=Math.min(...[this.waitUntil,this.cool,this.lockedUntil].filter(v=>v>checkTime));
 }
 frame(t){
  requestAnimationFrame(v=>this.frame(v));
  if((dialog.open&&!$('#liveAuto'))||document.hidden)return;
  let d=this.d,p=d.pending,fx=this.fx;
  if(t>=this.refresh)this.sync();
  if(this.phase==='freeze'&&t-fx.mark>=10200){fx.frozen=false;this.phase='spin';this.reels.spin(d.pos,this.pref.fast);this.next=t+565;this.sync()}
  if(this.phase==='spin'&&this.reels.tick(t))this.landed();
  if(this.phase==='mash'&&(t>this.deadline||this.held&&t>this.lastTap+145)){
   if(t>this.deadline)this.finish();else {this.lastTap=t;this.action('push')}
  }
  if(t>this.next){
   if(this.phase==='idle'){
    if(!d.bet&&(this.auto||this.pref.autoBet)&&(d.replay||d.medals>=3))this.action('bet');
    else if(this.auto&&d.bet&&t>=this.waitUntil)this.action('lever');
   }else if(this.auto){
    if(this.phase==='spin'){
     let i=[...(p.nav||'012')].find(i=>p.stops[i]==null);
     if(i!=null)this.stop(+i)
    }else if(this.phase==='push'||this.phase==='mash')this.finish()
   }
  }
  if(!dialog.open&&(!this.lastDraw||t-this.lastDraw>30)){fx.draw(this.d,t);this.lastDraw=t}
  this.snd.update(d.s,d.pending,fx.frozen,(t-fx.mark)/1000);
 }
}
const btn=(id,title)=>'<button id="'+id+'">'+title+'</button>';
const select=(id,arr,idx=0)=>'<select id="'+id+'">'+arr.map((a,i)=>'<option value="'+i+'" '+(i===idx?'selected':'')+'>'+a+'</option>').join('')+'</select>';
const table=(head,rows)=>'<table><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</table>';
const ratio=(n,hit)=>hit?'1 / '+(n/hit).toFixed(1):'―';
function chart(d){
 const c=$('#chart').getContext('2d'),v=d.graph.concat(d.out-d.input);
 const lo=Math.min(-1,...v),hi=Math.max(1,...v);
 const y=n=>15+(hi-n)*284/(hi-lo);
 c.lineWidth=2;c.strokeStyle='#5c4039';c.beginPath();c.moveTo(0,y(0));c.lineTo(1100,y(0));c.stroke();
 c.lineWidth=4;c.strokeStyle='#ffb329';c.beginPath();v.forEach((n,i)=>c.lineTo(117+i*966/(v.length-1),y(n)));c.stroke();
 c.font='bold 26px sans-serif';c.fillStyle='#ffe1b4';c.fillText(hi,10,33);c.fillText(lo,10,306);
}
function stats(d){
 let s=d.s;
 let items=[['総ゲーム',d.total,'現在',s.g+' G'],['総投入',d.input,'払い出し',d.out],['差枚',d.out-d.input,'最大獲得',d.best],
 ['BONUS',s.bonuses,'AT',s.ats],['初当たり',ratio(s.base,s.hits),'最高継続',s.set>d.streak?s.set:d.streak],
 ['実測機械割',d.input?(d.out*100/d.input).toFixed(2)+'%':'―','設定',s.setting],['AT差枚※',s.aNet,'区間純増',s.aGames?(s.aNet/s.aGames).toFixed(2):'―']];
 let achievements=['初回転','初ボーナス','初RUSH','千枚突破','連打の魂','伝説の団長'].map((x,i)=>([d.total,s.bonuses,s.ats,d.best>=1000,d.collection.includes('魂の連打祭'),d.counts[10]][i]?'★ ':'☆ ')+x);
 return table(['項目','実績','項目','実績'],items)+'<div style="font-size:12px">※ 直近のAT区間は途中のBONUSを含みます。</div><h3>差枚の推移</h3><canvas id="chart" width="1100" height="320"></canvas>'+
 '<details><summary>小役の出現率</summary>'+table(['成立役','回数','実測'],C.roles.slice(0,8).map((v,i)=>[v,d.counts[i],ratio(d.total,d.counts[i])]))+'</details>'+
 '<details><summary>当選履歴　直近20件</summary>'+table(['総G','当選','通常G'],d.history.map(([g,v,n])=>[g,v,n??'―']))+'</details>'+
 '<details open><summary>実績</summary>'+achievements.join('　')+'</details><details><summary>演出コレクション　'+d.collection.length+' 種</summary>'+(d.collection.join(' ／ ')||'まだ記録がありません')+'</details>';
}
function help(){
 let names=['赤７','青７','金７','ベル','チェリー','スイカ','リプレイ','太鼓','団旗'];
 return '<h3>旭鉄工業高校の夏</h3>団長・火野 烈と全国の頂点へ！　仮想メダル専用。換金・購入機能はありません。<p>① MAX BETで3枚投入 → 左の黒いレバーで始動。<br>② 赤い停止ボタンを好きな順に押す。中段のみ有効。数字が出たら「1→2→3」の順で停止。ナビを外すとベルは入賞しません。<br>③ 対決の最後はPUSHで決着！ 連打祭では長押しも可能。連打数で抽選は変化しません。</p>'+
 '各リール21コマ。通常の滑りは4コマ以内。遠い図柄は自動目押しで定速回転を延長してから減速します。リプレイ後もBET操作が必要です。'+
 '<details open><summary>キーボード</summary>Space　BET → レバー<br>Z・X・C　左・中・右停止<br>Enter　PUSH ／ A　オート ／ S　スキップ ／ M　消音<br>スキップは残るリールをナビ順に自動停止し、結果まで進めます。</details>'+
 '<details><summary>中段の図柄と配当</summary>'+table(['役','左・中・右','枚数'],C.lines.slice(1).map((v,i)=>[C.roles[i+1],[...v].map(n=>'<img src="art/'+n+'.webp" alt="'+names[n]+'">').join(''),i===0?'再遊技':i>6?C.bonusLength[i-7]+'G':C.payout[i+1]]))+'上記以外は0枚。黒いブランクは非入賞図柄です。</details>'+
 '<details><summary>演出一覧と期待度</summary>'+hints.join(' ／ ')+'<p>白 → 青 → 黄 → 緑 → 赤 → 紫 → 金 → 虹。虹は当選確定。夕暮れや嵐はチャンス。魂の猛練習で仲間を集めろ！</p>'+C.events.join(' ／ ')+'<p>対決は2〜5G。星1から順に約10・25・45・75・100%。ベル・レア役による逆転を含む目安です。</p></details>'+
 '<details><summary>BONUSと爆熱応援RUSH</summary>赤7は40G、青7は60G、金7は100G＋RUSH＋魂の連打祭。RUSHは50Gスタート。上乗せや継続を狙え！ 終了後16Gは引き戻しのチャンス。連打祭は10Gごとに継続抽選、毎G最低5G上乗せ。<p>通常時の天井はモード別に999・699・399・99・32G。到達で次回7揃い確定。初当たりは通常区間のゲーム数÷通常からのBONUS・AT直撃回数。純増は払い出しから実投入を引いた値です。</p></details>';
}
UIManager.prototype.liveData=function(){
 const list=Array.from(document.querySelectorAll('#counter details'),v=>v.open);
 $('#counter').innerHTML=stats(this.d);
 document.querySelectorAll('#counter details').forEach((v,i)=>{if(i<list.length)v.open=list[i]});
 $('#liveAuto').textContent=this.auto?'オート停止':'オート開始';
 chart(this.d);
};
UIManager.prototype.panel=function(id){
 $('h2').textContent=(this.game.debug?'【開発】':'')+({menu:'遊技設定',data:'データカウンター',help:'遊び方',dev:'開発・試行'}[id]);
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;const box=$('#content');
 if(id==='help'){box.innerHTML=help();return}
 if(id==='data'){
  box.innerHTML=btn('liveAuto','')+'<div id="counter"></div>';
  $('#liveAuto').onclick=()=>{this.action('auto');this.liveData()};
  this.liveData();return
 }
 if(id==='dev'){this.debugger.panel(box);return}
 box.innerHTML='<label>設定 '+select('level',[1,2,3,4,5,6],this.d.s.setting-1)+'</label>（抽選前に変更可能）<br>'+
 Object.entries({autoBet:'自動BET',wait:'ウェイト 4.1秒',fast:'高速消化',mute:'ミュート'}).map(([k,v])=>'<label><input type="checkbox" data-k="'+k+'" '+(this.pref[k]?'checked':'')+'>'+v+'</label>').join('')+
 '<p><label>音量<input id="volume" type="range" value="'+this.pref.volume+'"></label></p>'+
 btn('full','全画面切替')+btn('dev','開発・高速試行')+
 (this.game.debug?btn('exit','通常プレイに戻る'):'<h3>セーブ管理</h3>各操作後に自動保存。別枠にも1件保存できます。<br>'+btn('save','別枠に保存')+btn('load','読み込み'))+
 btn('reset','リセット')+'<div id="notice"></div>';
 $('#level').disabled=!!this.d.pending;
 $('#level').onchange=e=>{this.d.s.setting=+e.target.value+1;this.game.save()};
 box.querySelectorAll('[data-k]').forEach(el=>el.onchange=()=>{this.pref[el.dataset.k]=el.checked;this.prefs()});
 $('#volume').oninput=e=>{this.pref.volume=+e.target.value;this.prefs();this.snd.play('coin')};
 $('#full').onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
   dialog.close();
  }catch{$('#notice').textContent='この端末では全画面表示を利用できません'}
 };
 const ask=(msg,action)=>{$('#notice').innerHTML=msg+btn('yes','実行する')+btn('no','戻る');$('#yes').onclick=action;$('#no').onclick=()=>this.panel('menu')};
 $('#dev').onclick=()=>this.panel('dev');
 if(this.game.debug)$('#exit').onclick=()=>this.debugger.exit();
 else{
  $('#save').onclick=()=>{$('#notice').textContent=DataManager.save(this.d,'bakSlot')?'保存しました':'保存できませんでした'};
  $('#load').onclick=()=>{
   const d=DataManager.load('bakSlot');
   if(!d){$('#notice').textContent='読み込めるデータがありません';return}
   ask('現在の遊技を上書きしますか？',()=>{this.use(new GameEngine(d));this.game.save();dialog.close()})
  };
 }
 $('#reset').onclick=()=>ask('現在の遊技を初期化しますか？',()=>{
  this.use(new GameEngine(DataManager.fresh(this.d.s.setting),this.game.debug));this.game.save();dialog.close();
 });
};
class DebugManager{
 constructor(ui){this.ui=ui}
 exit(){this.ui.use(this.normal);this.normal=null;dialog.close()}
 panel(box){
  let u=this.ui,s=u.d.s;
  const options=['小役','ボーナス','対決','上乗せ','前兆'];
  box.innerHTML=(u.game.debug?
   '<div id="devInfo">状態 '+s.state+' ／ 高確段階 '+s.heat+' ／ '+C.modes[s.mode]+' ／ 天井 '+s.limit+'G ／ 本前兆 '+!!s.real+' ／ 勝利 '+!!s.win+' ／ 内部役 '+(C.roles[u.d.pending?.role]||'未抽選')+'</div>'+
   btn('exit','通常プレイに戻る')+'<br><label>天井 <input id="ceiling" type="number" min="1" max="9999" value="'+s.limit+'"></label>'+btn('apply','変更')+
   '<p>演出指定は開発用の遊技を新しく開始します。</p>'+
   [C.roles.slice(0,8),C.roles.slice(8),C.events,C.extension.map(n=>'+'+n+'G'),['本前兆','ガセ前兆']].map((arr,i)=>select('pick'+i,arr)+btn('go'+i,options[i]+'再生')+'<br>').join('')+
   btn('at','AT突入')+btn('fest','連打祭')+btn('freeze','ロングフリーズ'):
   '通常プレイは退避され、開発用の履歴は保存されません。<br>'+btn('begin','開発モード開始'))+
   '<details><summary>設定別確率（通常時）</summary>'+table(['設定','ベル','弱チェリー','前兆倍率','AT直撃※'],C.settings.map((v,i)=>[i+1,ratio(1,tables.normal[i][2]),ratio(1,tables.normal[i][3]),C.factor[i],((.003+.0008*i)*100).toFixed(2)+'%']))+'※ 弱チェリー成立時。通常の他の役は設定共通。<br>'+C.normal.map((v,i)=>i!==2&&i!==3&&i?C.roles[i]+' '+ratio(1,v):'').filter(Boolean).join(' ／ ')+'</details>'+
   '<h3>高速シミュレーション</h3>全設定・ナビ正解・メダル制限なし。初期状態から独立して試行。<br>'+select('size',['10万G','100万G','1000万G'],1)+btn('run','全設定を試行')+'<div id="results"></div>';
  $('#run').onclick=()=>this.run(100000*10**+$('#size').value);
  if(!u.game.debug){
   $('#begin').onclick=()=>{this.normal=u.game;this.reset();u.panel('dev')};return;
  }
  $('#exit').onclick=()=>this.exit();
  $('#apply').disabled=!!u.d.pending;
  $('#apply').onclick=()=>{s.limit=Math.min(9999,Math.max(1,Math.floor(+$('#ceiling').value)));u.panel('dev')};
  for(let i=0;i<options.length;i++)byId('go'+i).onclick=()=>this.play(i,+byId('pick'+i).value);
  for(let id of ['at','fest','freeze'])byId(id).onclick=()=>this.play(id)
 }
 reset(){this.ui.use(new GameEngine(DataManager.fresh(this.ui.d.s.setting),true))}
 play(type,n){
  this.reset();const u=this.ui,s=u.d.s,e={};
  dialog.close();
  if(type===0||type===1||type==='freeze'){
   u.force=type==='freeze'?{freeze:true}:{role:type===0?n:8+n};
   u.action('bet');u.action('lever');return;
  }
  if(type===2){BattleManager.prepare(s,false,n);BattleManager.open(s,e)}
  else if(type===4){StateManager.omen(s);s.win=s.real=!n;s.stage=0;if(n&&s.stars===5)s.stars=3}
  else{
   ATManager.enter(s,e);
   if(type==='fest')ATManager.festival(s,e);
   if(type===3){if(C.extension[n]>=100)u.snd.shout();delete e.prize;ATManager.add(s,e,C.extension[n]);u.fx.burst(2);u.snd.play('add')}
  }
  if(e.title){u.fx.result=e;u.fx.resultAt=now();u.fx.until=now()+1900;u.next=u.fx.until}
  u.sync()
 }
 run(n){
  let box=$('#results'),rows=[],k=1,sim=new Simulator(1);
  $('#run').disabled=true;
  const tick=()=>{
   if(!box.isConnected||!dialog.open)return;
   let r=sim.run(Math.min(50000,n-sim.n));
   if(r.n===n){
    rows.push([k,C.settings[k-1]+'%',r.rate.toFixed(2)+'%',fmt(r.input),fmt(r.out),!Number.isFinite(r.net)?'―':r.net.toFixed(2)]);
    k++;sim=new Simulator(k);
   }
   box.innerHTML=(k>6?'完了':'設定'+k+'　'+Math.floor(sim.n/n*100)+'%')+'<div style="overflow:auto">'+table(['設定','目標','実測','投入','払出','AT純増'],rows)+'</div>';
   if(k<=6)setTimeout(tick,0);else $('#run').disabled=false;
  };tick()
 }
}
const ui=new UIManager();
