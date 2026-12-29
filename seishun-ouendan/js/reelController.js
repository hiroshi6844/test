// index increases in the direction of rotation. The previous index appears below the line.
const strips=['7BRCWBRATBRC8BRWCBRAT','RBW7BRACWBR8TBRACBRWT','BRATCBRW7BRCABR8WBRCT']
const names={7:'赤7',8:'青7',A:'BAR',B:'ベル',R:'リプレイ',C:'チェリー',W:'スイカ',T:'気合'}
const roles=['ハズレ','リプレイ','共通ベル','押し順ベル','弱チェリー','強チェリー','弱スイカ','強スイカ','チャンス目A','チャンス目B','確定役','赤7揃い','青7揃い']
const patterns=['','RRR','BBB','BBB','CBR','CBC','WBR','WWW','TBR','TRB','AAA','777','888']
const pays=[0,0,13,13,3,10,5,12,2,3,15,7,7]
const orders=['012','021','102','120','201','210']
const wrap=n=>((n%21)+21)%21
const symbol=(i,n)=>strips[i][wrap(n)]
function makeSpin(role,order){
 return {role,order,seq:'',pos:[-1,-1,-1],line:['','',''],slips:[],miss:false}
}
function stopReel(s,i,p){
 if(s.pos[i]>=0)return
 p=wrap(p)
 s.seq+=i
 if(s.role===3&&!s.order.startsWith(s.seq))s.miss=true
 const target=patterns[s.role][i],last=s.seq.length===3
 let best=-Infinity,slip=-1
 for(let d=0;d<=4;d++){
  const a=symbol(i,p+d)
  s.line[i]=a
  if(last){
   const match=patterns.indexOf(s.line.join(''))
   if(match>0&&(s.miss||patterns[match]!==patterns[s.role]))continue
  }
  let score=(!s.miss&&a===target?10:0)-d
  if(score>best){slip=d;best=score}
 }
 if(slip<0)throw Error('no legal stop')
 s.pos[i]=wrap(p+slip)
 s.slips[i]=slip
 s.line[i]=symbol(i,s.pos[i])
 return slip
}
function payout(s){
 const code=patterns.indexOf(s.line.join(''))
 return code>0?pays[code]:0
}
function autoOrder(s,at){return at&&s.role===3?s.order:'012'}
function aim(s,i,p){
 const a=patterns[s.role][i]
 if(!a||a==='B'||a==='R')return p
 for(let d=0;d<21;d++)if(symbol(i,p+d)===a)return wrap(p+d)
}
function autoStop(s,at,rng){
 for(const j of autoOrder(s,at)){
  const i=+j
  stopReel(s,i,aim(s,i,Math.floor(rng()*21)))
 }
}
if(typeof module!=='undefined')module.exports={strips,names,roles,patterns,pays,orders,wrap,symbol,makeSpin,stopReel,payout,autoOrder,aim,autoStop}
