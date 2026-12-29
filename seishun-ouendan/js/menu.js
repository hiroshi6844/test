const panel=$('panel'),body=panel.querySelector('article')
const pages={menu:'遊技メニュー',stats:'データカウンター',setup:'遊技設定',keys:'キー割り当て',help:'遊び方',rules:'役構成表',strips:'リール配列表',gallery:'演出図鑑',dev:'開発者モード',reset:'新しく始める',history:'履歴・設定推測'}
const links=list=>'<div class="grid">'+list.map(a=>'<button data-page="'+a+'">'+pages[a]+'</button>').join('')+'</div>'
const button=(cmd,name)=>'<button data-action="'+cmd+'">'+name+'</button>'
const row=(a,b)=>'<div class="row"><span>'+a+'</span><span>'+b+'</span></div>'
const table=rows=>'<table>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table>'
const select=(key,list,v)=>'<select id="'+key+'">'+list.map((a,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+a+'</option>').join('')+'</select>'
const checkbox=(k,title)=>'<label>'+title+'<input data-opt="'+k+'" type="checkbox" '+(options[k]?'checked':'')+'></label>'
const odds=(n,x)=>x?'1 / '+(n/x).toFixed(1):'—'
const keyNames=['MAX BET','レバー','左停止','中停止','右停止','PUSH','オート']
const sceneList=[
 ['normal','hero','夕暮れの校庭','応援団長・天晴 旭。廃部寸前の団を救うため勝負を挑む。'],
 ['hint','day4','挑戦状','白 → 青 → 黄 → 緑 → 赤 → 金 → 虹。夜の体育館は高確の期待大。虹なら勝利確定。'],
 ['camp','day5','地獄の応援合宿','10〜20Gの猛特訓。気合を高めて勝利をつかめ！'],
 ...rivals.map((v,i)=>['fight','duel'+i,v,['満腹柔道王','銀の短距離エース','理科室の奇才','空手部の鉄拳主将','他校の伝説の団長'][i]]),
 ['rush','at0','青春爆走RUSH','50G＋α。押し順ナビを守れ！'],
 ['add','at5','気合上乗せ','最大300G。連打は4回、長押しは約0.6秒。'],
 ['bonus','at2','祝宴','赤7は30G、青7は50G、プレミアムは100G。'],
 ['fest','at3','限界突破応援祭','10Gごとに継続と復活の抽選。最大10倍！'],
 ['upper','at1','天下無双RUSH','大量上乗せ、確定役やプレミアム後に突入。'],
 ['freeze','at4','記憶の断片','孤独だった幼少期。皆の声で奇跡が起こる。']
]
function graph(g){
 const points=[...g.graph,[g.stats.games,g.stats.out-g.stats.input]]
 const ys=points.map(p=>p[1]),low=Math.min(-1,...ys),high=Math.max(1,...ys),y=v=>10+140*(high-v)/(high-low)
 const x=v=>10+460*v/Math.max(1,g.stats.games)
 return '<svg style="width:100%;background:#080713" viewBox="0 0 480 164"><path d="M10 '+y(0)+'H470" stroke="#987"/><polyline fill="none" stroke="#ffce57" stroke-width="2" points="'+points.map(p=>[x(p[0]),y(p[1])].join(',')).join(' ')+'"/></svg>'+row('最低 '+low+'枚','最高 '+high+'枚')
}
function openPage(id){
 const g=machine.g,t=g.stats,idle=machine.paid==null
 let html='',mode=options.blind?'非公開':'設定 '+(g.s+1)
 keyTarget=-1
 put('heading',(debug?'TEST ｜ ':'')+pages[id])
 if(id==='menu')html=links(['help','stats','history','setup','keys','rules','strips','gallery','dev','reset'])+'<p>仮想メダル専用 ・ 課金／換金なし</p>'+row(mode,saveError?'保存できません':'第3停止後に自動保存')+button('continue','遊技に戻る')
 if(id==='stats')html=graph(g)+[
 ['総ゲーム数',t.games],['通常時累計',t.normal],['現在のゲーム数',g.age],['投入 / 払い出し',t.input+' / '+t.out],['差枚数',t.out-t.input],['機械割',t.input?(100*t.out/t.input).toFixed(2)+'%':'—'],['AT初当たり',t.hits+' 回　'+odds(t.normal,t.hits)],['ボーナス',t.bonus],['最大獲得',t.max+' 枚'],['対決 / 勝利',t.battles+' / '+t.wins+'　'+(t.battles?(100*t.wins/t.battles).toFixed(1)+'%':'—')]].map(v=>row(...v)).join('')+table([['成立役','回数','確率'],...roles.map((a,i)=>[a,t.counts[i],odds(t.games,t.counts[i])])])+links(['history'])
 if(id==='history')html='<h3>直近の当選・演出</h3>'+(g.history.join('<br>')||'記録なし')+'<h3>終了済みモード</h3>'+(g.modes.slice(1).map(a=>a[0]+'G〜　'+modes[a[1]]).join('<br>')||'記録なし')+'<p>全員集合や「まだ上を目指せる！」は高設定に期待。杯の学年は設定の下限を示す。</p>'
 if(id==='setup')html=row('現在',mode)+checkbox('blind','設定非公開')+checkbox('wait','ウェイト 4.1秒')+checkbox('skip','演出スキップ')+checkbox('mute','ミュート')+'<label>音量<input type="range" data-opt="volume" value="'+options.volume+'"></label>'+links(['keys','reset'])
 if(id==='reset')html=!idle||debug?'通常遊技のゲーム終了後に変更できます。':'<p>現在の遊技データを消去し、仮想メダル1000枚で開始します。</p>'+row('設定',select('setting',['ランダム','1','2','3','4','5','6'],options.blind?0:g.s+1))+checkbox('blind','設定非公開')+button('reset','データをリセットして開始')
 if(id==='keys')html=keyNames.map((v,i)=>row(v,button('key'+i,options.keys[i]))).join('')+button('default','初期配置に戻す')
 if(id==='help')html='<h3>応援団を復活させろ！</h3>左下の MAX BET で3枚投入。その下の黒いレバーを押し、青く点灯した3つのボタンで停止。中段の1ラインが有効。リプレイ後は次のBETが無料。残り3枚未満なら自動補給。<h3>目押し</h3>図柄は上から下へ移動。狙う図柄が中段に届く少し前に押そう。最大4コマ引き込み。取りこぼしても内部役でチャンスを抽選。'+links(['rules','strips'])+'<h3>対決とAT</h3>前兆・合宿からライバルを撃破！ 最後の小役まで逆転のチャンス。ATは液晶の番号を1→2→3の順で押そう。演出はPUSH、フリーズはPUSHでスキップ。<h3>オートと保存</h3>AUTOを押すたび通常オート → 高速 → 手動。メニューを開くと停止。再読込時は途中の成立役・停止済みリールも復元。'+links(['keys','gallery'])
 if(id==='rules')html='中段のみ有効。下表は左・中・右の順。押し順ベルの不正解時は0枚。'+table([['役','中段図柄','枚数'],...roles.slice(1).map((v,i)=>[v,[...patterns[i+1]].map(c=>({R:'再',B:'鈴',C:'桜桃',T:'気',W:'瓜'})[c]||names[c]).join('・'),i?pays[i+1]:'再遊技'])])+'<p>桜桃＝チェリー、瓜＝スイカ、鈴＝ベル、再＝リプレイ、気＝気合。</p>'+links(['strips'])
 if(id==='strips')html='<p>番号順に中段を通過（下から上へ）</p><canvas width="780" height="2520" id="list" style="width:100%;background:white"></canvas>'
 if(id==='gallery')html=sceneList.map(([k,img,v,d])=>'<h3>'+(g.seen.includes(k)?'◆ ':'◇ ')+v+'</h3><img loading="lazy" src="'+asset(img+'.webp')+'"><p>'+d+'</p>').join('')
 if(id==='dev')html=!idle?'第3停止後に開いてください。':!debug?'<p>現在の遊技を複製してテストします。テスト中は記録を保存しません。</p>'+button('test','テスト開始'):button('exit','テスト終了・通常データへ')+row('次回成立役',select('role',['抽選',...roles],forced==null?0:forced+1))+row('内部モード',select('mode',modes,g.mode))+row('内部状態',select('state',states,g.state))+row('次回AT上乗せ',select('addition',['抽選',...addList],addList.indexOf(forceAdd)+1))+button('apply','反映して戻る')+'<h3>状態を強制開始</h3><div class="grid">'+['通常','本前兆','ガセ前兆','合宿','対決','AT','赤7','青7','プレミアム','応援祭','上位AT','次回フリーズ'].map((v,i)=>button('go'+i,v)).join('')+'</div><h3>内部抽選</h3>'+[lastRole,'モード '+modes[g.mode],states[g.state],g.phase,'勝利予約 '+!!g.won,'上乗せ '+g.add,'隠し '+g.hidden].join(' ／ ')+'<h3>遷移ログ</h3>'+g.history.join('<br>')
 body.innerHTML=html
 if(id==='strips'){
  const c=$('list').getContext('2d')
  c.font='26px Arial'
  for(let j=0;j<21;j++){
   c.fillText(21-j,8,j*120+70)
   for(let i=0;i<3;i++)drawSymbol(c,symbol(i,20-j),170+i*236,j*120+60,.64)
  }
 }
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
function restoreView(){
 motion.splice(0,3,...machine.g.pos);promptType='';forceFreeze=false;forceAdd=0;forced=null
 put('debug','');paintReels();render()
}
$('back').onclick=()=>openPage('menu')
$('close').onclick=()=>panel.close()
panel.onclose=()=>{keyTarget=-1;save();render()}
body.oninput=e=>{
 const b=e.target,k=b.dataset.opt
 if(!k)return
 options[k]=k==='volume'?+b.value:b.checked;volume();save()
 if(k==='blind'&&!$('setting'))openPage('setup')
}
body.onclick=e=>{
 let {action:a,page}=e.target.dataset
 if(page)return openPage(page)
 if(!a)return
 if(a==='continue')return panel.close()
 if(a.startsWith('key')){keyTarget=+a.slice(3);e.target.textContent='キーを押す';return}
 if(a==='default'){options.keys=['KeyB','Space','KeyZ','KeyX','KeyC','Enter','KeyA'];return openPage('keys')}
 if(machine.paid!=null)return
 if(a==='reset')machine.g=new Engine(+$('setting').value||1+Math.floor(Math.random()*6)).g
 if(a==='test'){backup=machine.g;machine.g=JSON.parse(JSON.stringify(backup));debug=true;return openPage('dev')}
 if(a==='exit'){machine.g=backup;debug=false}
 restoreView()
 if(debug){
  const g=machine.g
  g.mode=+$('mode').value;g.state=+$('state').value
  forced=+$('role').value-1;if(forced<0)forced=null
  forceAdd=addList[+$('addition').value-1]||0
  if(a.startsWith('go')){
   let j=+a.slice(2)
   Object.assign(g,{at:false,phase:'normal',upper:false,age:0,last:'',level:1,revive:false,real:false,endHint:'',pendingFest:false})
   if(j===1||j===2)machine.hint(j===1)
   if(j===3)machine.camp(false)
   if(j===4)machine.fight()
   if(j>=5&&j<=10)machine.rush('テスト')
   if(j>=6&&j<=8)machine.bonus(j-6)
   if(j===9)machine.fest()
   if(j===10)machine.promote()
   forceFreeze=j===11
  }
 }
 panel.close()
}
