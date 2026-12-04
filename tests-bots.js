/* node tests-bots.js [число_раздач]  — детерминированный (seed), каждое действие проверяется через Engine.legal() до Engine.act() */
var E=require('./engine.js'),B=require('./bots.js');
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function okAct(a,L){
  if(!a||!L)return false;
  if(a.type==='fold')return true;if(a.type==='check')return L.canCheck;if(a.type==='call')return L.toCall>0;
  if(a.type==='allin')return!!L.raise;
  if(a.type==='raise')return!!L.raise&&a.amount%1===0&&a.amount>=L.raise.min&&a.amount<=L.raise.max;return false;
}
function dump(s,a,L){return JSON.stringify({action:a,legal:L,street:s.street,board:s.board.map(E.cardStr),currentBet:s.currentBet,minRaise:s.minRaise,toAct:s.toAct,
  players:s.players.map(function(p){return{seat:p.seat,stack:p.stack,bet:p.bet,total:p.total,folded:p.folded,allIn:p.allIn,acted:p.acted,raiseOK:p.raiseOK,hole:p.hole.map(E.cardStr)}}),log:s.log})}
var N=process.argv[2]?+process.argv[2]:30000,R=rng(2024),STY=B.STYLES,DIF=['easy','med','hard'],combos=[],total=0,stat={};
STY.forEach(function(s){DIF.forEach(function(d){combos.push([s,d])})});
var per=Math.ceil(N/combos.length),t0=Date.now();
function play(styles,diff,hands,key){
  for(var h=0;h<hands;h++){
    var n=styles.length>0?styles.length:6,st=[],tot=0,i;
    for(i=0;i<n;i++){var x=3+Math.floor(R()*R()*250);st.push(x*10);tot+=x*10}
    var s=E.createHand({players:st.map(function(x){return{stack:x}}),sb:5,bb:10,ante:R()<.2?1:0,button:Math.floor(R()*n),rng:R}),g=0;
    while(!s.done){
      var seat=s.toAct,L=E.legal(s),a=B.decide(s,styles[seat],diff,R);
      if(!okAct(a,L))throw new Error('ILLEGAL '+styles[seat]+'/'+diff+' hand#'+h+' '+dump(s,a,L));
      E.act(s,a);if(++g>400)throw new Error('HANG '+dump(s,a,L));
    }
    var sm=s.players.reduce(function(a,p){return a+p.stack},0);
    if(sm!==tot)throw new Error('CHIPS '+sm+' vs '+tot);
    total++;
    if(key){var v=stat[key]=stat[key]||[0,0];s.players.forEach(function(p){v[1]++;if(s.log.some(function(a){return a.seat===p.seat&&a.street==='preflop'&&(a.type==='call'||a.type==='raise'||a.type==='allin')}))v[0]++})}
  }
}
combos.forEach(function(c){var sty=[];for(var i=0;i<6;i++)sty.push(c[0]);play(sty,c[1],per,c[0]+'/'+c[1])});
for(var m=0;m<3;m++)play(STY.concat(STY).slice(m,m+2+(m*2)),DIF[m],2000,null); /* смешанные столы 2..6 мест */
Object.keys(stat).filter(function(k){return/med$/.test(k)}).forEach(function(k){console.log(k,'VPIP',Math.round(stat[k][0]/stat[k][1]*100)+'%')});
var vp=function(k){return stat[k][0]/stat[k][1]};
if(!(vp('tight/med')<vp('balanced/med')&&vp('balanced/med')<vp('loose/med')))throw new Error('стили не различаются по VPIP');
console.log('OK: '+total+' раздач, 0 нелегальных действий, 0 зависаний, фишки сохранены, '+Math.round((Date.now()-t0)/1000)+'s');
