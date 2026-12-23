"use strict";
const stages=['屋上','教室','商店街','夕暮れの河川敷','嵐の応援練習場','黄金の大舞台'];
const hints=['開門','黒板','日の丸弁当','集合','太鼓','団旗','挑戦状','眼光','冷や汗','暗転','逆風','無音','遅れ','硬直'];
const colors=['#fff','#70caff','#ffed41','#79ff45','#ff3821','#e383ff','#ffbe19','#fff'];
const sin=Math.sin;
class EffectManager{
 constructor(){
  this.c=$('#lcd').getContext('2d');this.sky=$('#embers').getContext('2d');
  this.sky.canvas.width=1600;this.sky.canvas.height=1100;
  this.mark=performance.now();this.step=0;this.startTime=this.mark;
 }
 choose(p,s){
  const e=p.event,hit=e.prize||e.add||p.next.win||p.next.real||p.next.state==='ready';
  const hot=s.state==='omen'||s.state==='battle',rare=p.role>=3;
  const show=rare||e.prize||e.add||roll(hot?.57+(s.age||0)*.01:s.heat?.38:.14);
  p.cue=show?hints[int(rare||hot?14:9)]:'';
  if(s.state==='omen'&&show)p.cue=['逆風','集合','太鼓','団旗','眼光','挑戦状'][Math.min(5,Math.floor(s.age/5))];
  // Higher colors have progressively higher likelihood ratios.
  const weights=hit?[.025,.07,.14,.26,.47,.69,.9,1]:[.42,.68,.84,.933,.982,.998,1,1];
  let r=Math.random();p.color=show?weights.findIndex(q=>r<q):0;
  if(!hit&&p.color===7)p.color=4;
 }
 text(str,x,y,size,color='#fff',align='center',w=1370,tilt=0){
  const c=this.c;c.save();c.translate(x,y);c.rotate(tilt);c.transform(1,0,-.13,1,0,0);
  c.font='1000 '+size+'px "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif';
  c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
  c.strokeStyle='#150707';c.lineWidth=size*.16;c.strokeText(str,0,4,w);
  c.fillStyle=color;c.strokeStyle=color;c.lineWidth=size*.038;c.strokeText(str,0,0,w);c.fillText(str,0,0,w);c.restore();
 }
 brush(x,y,w,h,color){
  let c=this.c;c.fillStyle=color;c.beginPath();
  for(let i=0;i<22;i++){
   let dx=i%2?0:24;
   c.lineTo(x+dx+sin(i*28)*28-i*1.1,y+h*i/22);
  }
  for(let i=22;i>=0;i--)c.lineTo(x+w+sin(i*34)*30-i*1.4,y+h*i/22);
  c.fill();
 }
 img(name,x,y,w,h){
  if(art[name]?.naturalWidth)this.c.drawImage(art[name],x,y,w,h);
 }
 person(i,x,y,w,group='cast'){
  let im=art[group],cols=group==='cast'?3:2;
  if(!im?.naturalWidth)return;
  let z=im.width/cols,h=im.height/2;
  this.c.drawImage(im,i%cols*z+6,Math.floor(i/cols)*h+6,z-12,h-12,x,y,w,w*h/z);
 }
 outdoor(t){
  let c=this.sky;c.clearRect(0,0,1600,1100);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<250;i++){
   let x=(i*3497%1600)+sin(t*.7+i)*80,y=1150-(i*673+t*(18+i%44))%1200;
   let r=(i%6+1)*.52*(1+.5*sin(i+t*2));
   c.fillStyle=i%3?'#ff3a084f':'#ff922999';
   c.beginPath();c.ellipse(x,y,r,r*2,.55,0,7);c.fill();
   if(i%4===0){
    let g=c.createRadialGradient(x,y,0,x,y,r*6);g.addColorStop(0,'#ff390074');g.addColorStop(1,'#ff360000');
    c.fillStyle=g;c.fillRect(x-6*r,y-6*r,12*r,12*r);
   }
  }
 }
 lines(t){
  let c=this.c;c.save();c.translate(750,300);
  for(let i=0;i<96;i++){
   c.rotate(Math.PI/48);let r=280+sin(i*578)*90+(t*780+i*88)%130;
   c.fillStyle=i%2?'#fff9':'#26080366';c.beginPath();c.moveTo(r,0);c.lineTo(920,0);c.lineTo(920,8+i%14);c.fill();
  }c.restore();
 }
 weather(t,stage,hot){
  let c=this.c;
  for(let i=1;i<=(hot?116:36);i++){
   let v=i*314.17,x=(i*703+t*(53+i%43))%1550-55,y=(v+t*(hot?127:40))%640;
   if(stage===4&&!hot){c.fillStyle='#d2ebff99';c.fillRect(x,(y+t*800)%640,3,41);continue}
   c.save();c.translate(x+sin(i+t)*48,hot?640-y:y);c.rotate(i+t);
   c.fillStyle=hot?(i%2?'#ffb200':'#fff395'):(i%2?'#fff6e8df':'#ffb8c4');
   c.scale(sin(t*2+i),1);c.beginPath();c.ellipse(0,0,4+i%4,10+i%5,0,0,7);c.fill();c.restore();
  }
 }
 normal(s,p,t,a,stage){
  let c=this.c,step=this.step,kind=p?.cue,col=colors[p?.color||0];
  const entry=Math.min(1,a*4),x=355+sin(t*1.5)*10+step*14;
  let zoom=kind==='眼光'?1.33:1;
  if(kind==='集合'||s.state==='omen'){
   let n=s.state==='omen'?Math.min(5,1+Math.floor(s.age/7)+(s.real?1:0)):2;
   for(let i=0;i<n;i++)this.person(i%2+2,25+i*105-390*(1-entry),150+32*(i%2)+sin(t*9+i)*12,405,'team');
  }
  if(['冷や汗','日の丸弁当'].includes(kind))this.person(1,590,4,760,'team');
  else if((s.active||s.state==='bonus'||s.state==='omen')&&step===2)this.person(0,550,5,765,'team');
  else this.img('hero',x-(zoom-1)*590,19+sin(t*2.4)*8,1195*zoom,673*zoom);
  if(kind==='眼光'||kind==='冷や汗'){
   c.fillStyle=kind==='眼光'?'#fffb98':'#88dcff';c.shadowColor='#ff3600';c.shadowBlur=19;
   c.beginPath();c.ellipse(kind==='眼光'?854:1090,kind==='眼光'?177:118+(t*130)%110,kind==='眼光'?140:14,9+sin(t*8)*4,kind==='眼光'?-.24:1,0,7);c.fill();c.shadowBlur=0;
  }
  if(kind==='開門'){
   for(let j of [-1,1]){
    let u=360+j*(350+entry*715);
    c.fillStyle='#87533a';c.fillRect(u,0,732,600);c.fillStyle='#95cedf';c.fillRect(u+30,40,670,330);
   }
  }
  if(kind==='黒板'){c.fillStyle='#ab7340';c.fillRect(34,158,570,300);c.fillStyle='#0c483b';c.fillRect(47,171,544,274);this.text('好機到来',320,300,106,col)}
  if(kind==='日の丸弁当'){
   c.fillStyle='#8d1408';c.fillRect(93,318,429,171);c.fillStyle='#fffbe4';c.fillRect(106,326,402,79);
   this.img(p.role>=3&&p.role<=7?+C.lines[p.role][0]:4,184,292-entry*161+sin(t*6)*12,250,170);
  }
  if(['太鼓','団旗'].includes(kind))this.img(kind==='太鼓'?7:8,60,113+30*sin(t*9),441+step*24,327);
  if(kind==='挑戦状'){
   c.save();c.translate(315,300);c.rotate(-.16);c.scale(entry,entry);
   c.fillStyle='#ffedb7';c.fillRect(-230,-132,460,264);c.strokeStyle='#aa1c05';c.lineWidth=8;c.strokeRect(-215,-118,430,236);
   this.text('挑戦状',0,0,108,'#fb3623');c.restore();
  }
  if(kind==='暗転'&&a<.65){c.fillStyle='#000e';c.fillRect(0,0,1440,600)}
  if(s.state==='normal'&&!['太鼓','団旗','黒板','挑戦状','日の丸弁当'].includes(kind)){
   let words=kind?['気合を','入れろ!!']:[['今日も','全力だ!!'],['授業も','真剣だ!!'],['焼きそば','大盛りだ!!'],['夕陽に','叫べ!!'],['嵐を','超えろ!!']][stage]||['行くぞ','全国へ!!'];
   c.save();c.translate(30,337+sin(t*2)*5);c.rotate(-.14);
   this.brush(20,-84,401,131,'#100907c9');this.brush(14,26,610,167,'#0c0506ec');
   this.brush(10,180,548,14,'#f32200');
   this.text(words[0],55,-21,103,col,'left',337);
   this.text(words[1],25,103,157,'#ffdf47','left',561);c.restore();
  }
 }
 draw(d,now){
  let t=now/1000,a=(now-this.mark)/1000,p=d.pending,s=d.s,c=this.c;
  if(!this.lastSky||now-this.lastSky>50){this.outdoor(t);this.lastSky=now}
  let stage=s.stage,hot=s.active||s.state==='bonus'||s.state==='battle'||s.state==='ready';
  c.save();c.fillStyle='#100710';c.fillRect(0,0,1440,600);
  if(art.bg.naturalWidth)c.drawImage(art.bg,stage%2*768+6,Math.floor(stage/2)*341+5,756,330,-43+sin(t*.34)*33,-15,1525,645);
  if(hot){c.fillStyle='#c21e005c';c.fillRect(0,0,1440,600)}
  if(p?.color>=3){
   let g=c.createRadialGradient(720,300,110,720,300,735);
   g.addColorStop(0,'#0000');g.addColorStop(1,colors[p.color]+'80');c.fillStyle=g;c.fillRect(0,0,1440,600)
  }
  if(hot||p?.color>=4)this.lines(t);
  if(s.state==='battle')this.battle(s,p,t,a);
  else {
   this.normal(s,p,t,a,stage);
   this.special(s,p,t,a);
  }
  this.weather(p?.cue==='逆風'?5000-t:t,stage,hot);
  if(p&&p.cue&&s.state==='normal'&&!['無音','遅れ','硬直','逆風'].includes(p.cue)){
   let speech=['行くぞ！','声を出せ！','燃えろ!!','ここだ!!'][this.step];
   if(p.cue==='冷や汗')speech='宿題が…！';
   if(p.cue==='日の丸弁当')speech='米はどこだ!?';
   if(p.cue==='集合')speech='烈、走れ！';
   this.brush(813,485,640,101,'#1c0506de');this.text(speech,1118,538,67+p.color*3,colors[p.color],'center',531,-.05);
  }
  if(p?.event.push&&p.order.length===3){
   this.brush(443,373,558,144,'#ac0000e0');this.text('PUSH !!',720,448,117+sin(t*12)*8,p.color>4?'#ffe644':'#fff');
  }
  if(this.result&&now<this.until)this.reveal(d,t,(now-this.resultAt)/1000);
  if(this.frozen)this.freeze(a);
  c.restore();
 }
 special(s,p,t,a){
  const c=this.c,st=s.state,col=colors[p?.color||0];
  let title=st==='normal'?stages[s.stage]+'ステージ':st==='omen'?(s.age<5?stages[s.stage]+'ステージ':'魂の猛練習'):
    st==='rush'?'爆熱応援RUSH':st==='festival'?'魂の連打祭':st==='return'?'残り火の河川敷':C.roles[s.kind+8];
  if(st==='omen'&&s.age>=5){
   this.fire(t,Math.min(1,.15+s.age*.023+(s.real?.15:0)));
   this.text(['声を出せ！','腹からだ！','もっと熱く！','限界突破!!'][Math.min(3,Math.floor(s.age/8))],715,480,104,col,'center',1110,-.065);
  }
  if(st==='bonus'&&s.allies>0){
   this.person(2,396,203,350,'team');
   if(s.allies>=2)this.person(3,1071,175,379,'team')
  }
  if(st==='return')this.text('もう一度…！',429,407,105,'#fff','center',827,-.08);
  if(st==='ready'){
   this.img(s.kind,66,118,463,305);this.text('７を狙え!!',350,462,107,'#ffdf43','center',653,-.13)
  }
  if(st==='rush'||st==='festival'||st==='bonus'){
   this.fire(t,.44);
   this.brush(14,147,534,272,'#210403d9');
   this.text('残り',143,193,62);
   this.text((st==='rush'?s.remain:s.left)+'G',276,322,164,'#ffdc3a','center',461);
   this.brush(4,486,1450,116,'#1a0405df');
   this.text(st==='bonus'?'仲間 '+s.allies+'人  ／  '+(s.kind===2?'伝説開幕':'全国へ、一直線！'):
    st==='festival'?'連打で燃やせ！   合計 +'+s.festTotal+'G':
    'SET '+s.set+'　／　上乗せ +'+s.added+'G　／　仲間 '+s.allies+'人',715,543,62,'#fff2a9');
   if(s.kind===1&&st==='bonus'&&p?.role>=3)this.cut('蒼天一閃!!','#70cfff',t);
  }
  let amount=st==='bonus'?s.bNet:s.active?s.aNet:0;
  this.brush(8,13,486,73,'#150b0cea');this.brush(15,86,437,6,'#f62704');
  this.text('◆ '+title,230,50,46,st==='normal'?'#fff':'#ffd44d','center',410);
  this.brush(945,10,519,80,'#140909e8');
  this.text(s.g+' G',1033,51,46,'#fff','center',150);
  this.text((s.active&&st!=='bonus'?'TOTAL ':'獲得 ')+amount+' 枚',1281,51,46,'#ffe06c','center',290);
 }
 fire(t,power){
  let c=this.c;c.save();c.globalCompositeOperation='lighter';
  let g=c.createLinearGradient(0,610,0,596-305*power);g.addColorStop(0,'#ffac38');g.addColorStop(.3,'#ff3900ab');g.addColorStop(1,'#c4140000');c.fillStyle=g;
  for(let i=-1;i<32;i++){
   let x=i*50,y=600-(137+100*sin(i+t*7)+82*sin(i*5+t*12))*power;
   c.beginPath();c.moveTo(x-80,610);c.quadraticCurveTo(x+15,530,x+35*sin(t*6+i),y);c.quadraticCurveTo(x+36,529,x+60,610);c.fill();
  }c.restore();
 }
 cut(word,col,t){
  let c=this.c;c.save();c.translate(0,83);c.rotate(-.075);
  this.brush(0,121,1500,283,'#2d0204');this.brush(0,385,1460,16,col);
  c.beginPath();c.rect(0,126,1440,251);c.clip();
  this.img('hero',-682,-273+sin(t*20)*6,3782,2129);
  this.text(word,1032,259,123,col,'center',778);
  c.restore();
 }
 battle(s,p,t,a){
  const i=s.rival,j=p?this.step:0,m=s.match,v=sin(t*(6+i)),attack=j===1?1:0;
  const move=[v*19,47*attack,Math.abs(v)*65,v*12,v*40,22*v][i];
  const dx=[32*v,-80*attack,90*v,-55*v,v*26,80*attack][i];
  this.person(i,-20+dx+attack*145,60+move,700);
  this.person(0,751-(j===2?132:0),32+sin(t*7)*19,713,'team');
  this.fire(t,.68);
  this.brush(2,0,1459,94,'#150605ef');
  this.text(C.events[m],355,50,65,colors[p?.color||2],'center',655);
  this.text('★'.repeat(s.stars)+'☆'.repeat(5-s.stars),958,52,60,'#ffce16');
  this.text((s.round+1)+' / '+s.rounds+' G',1270,51,47);
  this.text('VS',707,260,145,'#ffbd16','center',310,-.12);
  this.brush(0,470,1448,137,'#1a0304e8');
  let verbs=['百杯おかわり！','岩砕き！','風を切れ！','大波返し！','乱れ打ち！','王者の咆哮！','天まで掲げろ！','伝説の一撃！'];
  this.text([C.rivals[i]+'　対　火野 烈',verbs[m],'負けてたまるか！','決めろ！'][j],709,530,75,'#fff5d2');
  if(p&&j===2&&s.round===s.rounds-1)this.cut('爆熱・天翔拳!!','#ffd236',t);
 }
 reveal(d,t,a){
  let e=this.result,c=this.c;
  let word=e.title||'',col='#ffdb38';
  if(e.add){
   let amount=e.festEnd||e.add;
   word=(e.festEnd?'合計 ':'')+'+'+((amount>=30&&a<.48)?10:amount)+'G';
   if(amount>=100){
    this.bolt(t);
    if(a<.42){this.cut('天を衝け!!','#ffdf63',t);return}
   }
   if(e.more)word='継続！ '+word;
  }
  if(e.victory===false||e.reversal&&a<1.12){
   c.fillStyle='#050e21aa';c.fillRect(0,0,1440,600);word='惜敗…';col='#b7cbd6';
  }else{
   if(e.reversal)word='大逆転!!';
   if(e.help||e.reversal){this.person(2,0,19,610,'team');this.person(3,800,18,610,'team')}
   this.fire(t,e.add>=100?1.9:1);
   if(e.add||e.prize||e.victory){
    let age=e.reversal?a-1.12:a;
    for(let i=0;i<55;i++){
     let d=age*(450+(i*1761)%870),angle=i*2.4;
     c.save();c.translate(720+d*sin(angle),303+d*Math.cos(angle));c.rotate(-angle);
     c.fillStyle=i%2?'#ffde55':'#fff6bc';c.fillRect(-3,-8,7,38);c.restore()
    }
   }
   if(e.prize||e.victory||e.add>=50)this.lines(t*2);
  }
  if(word){
   let y=337-Math.max(0,1-a*5)**2*510;
   this.brush(38,y-109,1390,220,'#130405cd');
   this.text(word,707,y,e.add?192:141,col,'center',1318,-.075);
  }
  if(e.add&&e.victory)this.text('大勝利!!',745,530,97);
  if(e.bonusEnd||e.rushEnd)this.text('獲得 '+(e.bonusEnd?d.s.bNet:d.s.aNet)+' 枚',711,519,79);
 }
 bolt(t){
  let c=this.c;c.save();c.shadowBlur=27;c.shadowColor='#7ab7ff';c.strokeStyle='white';c.lineWidth=10;
  for(let i=0;i<4;i++){c.beginPath();for(let j=0;j<13;j++)c.lineTo(134+i*399+sin(Math.floor(t*18)+j*37+i)*74,j*55);c.stroke()}
  c.restore();
 }
 freeze(a){
  let c=this.c;c.fillStyle='#000';c.fillRect(0,0,1440,600);
  if(a<2)return;
  if(a<4.4){c.save();c.filter='sepia(1)';c.globalAlpha=Math.min(1,a-2);
   this.img('hero',415-a*30,18,1200,678);c.restore();
   this.text('あの日、ひとりだった。',459,436,68);return}
  for(let i=0;i<2;i++)if(a>4.4+i*.74)this.person(i+2,124+i*587,110-(a-4)*19,614,'team');
  if(a<6.3){this.text('今は、仲間がいる。',707,472,81);return}
  this.fire(a,2);this.img(8,307,15,814,557);this.weather(a,5,true);
  if(a>7.6){
   c.fillStyle='rgba(255,218,80,'+Math.max(.22,1-(a-7.6))+')';c.fillRect(0,0,1440,600);
   this.text('伝説BONUS',716,334,186,'#ffdb24','center',1364,-.1);
  }
 }
 burst(level=1){
  $('#machine').animate([{translate:'0'},{translate:level*4+'px 2px'},{translate:-level*5+'px -3px'},{translate:'0'}],{duration:124,iterations:level});
  $('#flash').animate([{background:'#fff8'},{background:'transparent'}],{duration:260*level});
 }
}
