/* Bot Engine: решения на основе силы руки, позиции, банка/цены колла, стека, действий до бота, стиля. Случайность только для смешивания и ошибок уровня сложности. */
(function(root){'use strict';var E=root.PT.Engine;
var STY={tight:{sh:1.8,ag:.5,bl:.03,limp:0,call:0},loose:{sh:-2,ag:.45,bl:.08,limp:.3,call:.3},aggressive:{sh:-.5,ag:.85,bl:.2,limp:0,call:.1},
  passive:{sh:0,ag:.15,bl:.02,limp:.5,call:.3},balanced:{sh:0,ag:.6,bl:.12,limp:0,call:.1},beginner:{sh:-1.5,ag:.25,bl:.04,limp:.6,call:.6},advanced:{sh:-.3,ag:.65,bl:.15,limp:0,call:0}};
var ERR={easy:.2,med:.08,hard:0};
function chen(h){var r=[h[0]>>2,h[1]>>2].sort(function(a,b){return b-a}),su=(h[0]&3)===(h[1]&3),pt=function(x){return x===12?10:x===11?8:x===10?7:x===9?6:(x+2)/2},sc=pt(r[0]);
  if(r[0]===r[1])return Math.max(5,sc*2);if(su)sc+=2;var g=r[0]-r[1]-1;sc-=[0,1,2,4,5][Math.min(g,4)];if(g<=1&&r[0]<10)sc+=1;return Math.ceil(sc)}
function post(h,b){
  var sc=E.evalBest(h.concat(b)),cat=Math.floor(sc/371293),hr=h.map(function(x){return x>>2}),br=b.map(function(x){return x>>2}),bmax=Math.max.apply(null,br),cnt={},str,i;
  h.concat(b).forEach(function(x){cnt[x>>2]=(cnt[x>>2]||0)+1});
  var pr=Object.keys(cnt).filter(function(k){return cnt[k]>=2}).map(Number),used=hr.filter(function(x){return pr.indexOf(x)>=0}).length;
  var boardOnly=b.length===5&&E.evalBest(b)>=sc;
  if(boardOnly)str=.2;
  else if(cat===0)str=.12+(hr[0]===12||hr[1]===12?.08:0);
  else if(cat===1)str=!used?.18:hr[0]===hr[1]?(hr[0]>bmax?.72:.42):(pr[0]===bmax?.62:.4);
  else if(cat===2)str=used>=2?.78:used===1?.64:.2;
  else if(cat===3)str=used?.85:.25;
  else str=Math.min(.99,.9+(cat-4)*.02);
  var dr=false,ranks={},suits=[0,0,0,0];
  h.concat(b).forEach(function(x){ranks[x>>2]=1;suits[x&3]++});ranks[-1]=ranks[12];
  if(b.length<5){
    for(i=0;i<4;i++)if(suits[i]>=4&&h.some(function(x){return(x&3)===i}))dr=true;
    for(i=-1;i<=8;i++){var k=0;for(var j=0;j<5;j++)if(ranks[i+j])k++;if(k>=4&&cat<4)dr=true}
  }
  return{str:str,draw:dr&&str<.7,cat:cat};
}
function decide(s,style,diff,rng){
  rng=rng||Math.random;var L=E.legal(s),P=STY[style]||STY.balanced,p=s.players[L.seat],bb=s.bb,pot=E.pot(s),n=s.n,d=(p.seat-s.button+n)%n,
    live=s.players.filter(function(q){return!q.folded&&q!==p}).length,tc=L.toCall,act;
  function rt(to){if(!L.raise)return tc>0?{type:'call'}:{type:'check'};to=Math.round(Math.max(L.raise.min,Math.min(L.raise.max,to)));return to>=p.bet+p.stack*.7||to>=L.raise.max?{type:'allin'}:{type:'raise',amount:to}}
  function cc(){return tc>0?{type:'call'}:{type:'check'}}
  function fc(){return L.canCheck?{type:'check'}:{type:'fold'}}
  function jam(){return L.raise?{type:'allin'}:cc()}
  var stackBB=(p.stack+p.bet)/bb;
  if(s.street==='preflop'){
    var pf=s.log.filter(function(a){return a.street==='preflop'}),rs=pf.filter(function(a){return a.type==='raise'||a.type==='allin'||a.type==='bet'}).length,lim=pf.filter(function(a){return a.type==='call'}).length,
      late=n===2?1:d===0?1:d===n-1?.8:(d===n-2&&n>3)?.5:(d===1||d===2)?.4:0,c=chen(p.hole),thr=8-3*late+P.sh;
    if(stackBB<=12){
      if(rs===0)act=c>=thr-2?jam():fc();
      else act=c>=11?jam():(c>=9&&tc<=p.stack*.4)||(P.call&&c>=7&&rng()<P.call)?{type:'call'}:fc();
    }else if(rs===0){
      var big=(2.5+lim)*bb;
      if(c>=thr||(c>=thr-3&&rng()<P.bl*late*3))act=rng()<.25+.75*Math.max(P.ag,.3)||lim===0&&P.limp===0?rt(big):cc();
      else if(L.canCheck)act=cc();
      else if(tc<=bb*.5&&c>=thr-1.5)act=cc();
      else if(lim>0&&c>=thr-3&&rng()<P.limp)act=cc();
      else act=fc();
    }else if(rs===1){
      var X=s.currentBet,oop=d===1||d===2;
      if(c>=12||(c>=10&&rng()<P.ag)||(c>=6&&c<=9&&rng()<P.bl*.4*(1+late)))act=rt(X*(oop?4:3.2));
      else if(tc>=p.stack*.5)act=c>=12||(P.call&&c>=9&&rng()<P.call)?cc():fc();
      else if(c>=thr+1&&tc<=p.stack*.15)act=cc();
      else if(d===2&&tc<=bb*2.5&&c>=thr-3)act=cc();
      else if(P.call&&c>=thr-1&&tc<=p.stack*.2&&rng()<P.call+.3)act=cc();
      else act=fc();
    }else{
      if(c>=14)act=rt(s.currentBet*2.3);
      else if(c>=12&&tc<=p.stack*.35)act=cc();
      else if(P.call>=.6&&c>=9&&tc<=p.stack*.3)act=cc();
      else act=fc();
    }
  }else{
    var h=post(p.hole,s.board),pr=tc/(pot+tc||1),mw=live>1?.5:1,ip=d===0||d>=n-1;
    if(tc>0){
      if(h.str>=.78)act=rng()<P.ag*.7?rt(s.currentBet*2.7):cc();
      else if(h.str>=.55)act=(pr<.4||P.call>=.6||(style==='advanced'&&pr<.5))?cc():fc();
      else if(h.draw)act=pr<.3?(rng()<P.bl*2*mw?rt(s.currentBet*2.5):cc()):fc();
      else if(h.str>=.4&&(pr<.25||P.call>=.6))act=cc();
      else act=rng()<P.bl*.25*mw&&ip&&s.street!=='river'&&pr<.4?rt(s.currentBet*3):fc();
    }else{
      var f=style==='advanced'?(s.street==='flop'&&s.board.every(function(x){return(x>>2)<8})?.4:.7):.66;
      if(h.str>=.62)act=rng()<.35+.65*P.ag?rt(pot*f):cc();
      else if(h.draw)act=rng()<P.ag*.7*mw?rt(pot*.6):cc();
      else if(h.str<.45&&rng()<P.bl*mw*(ip?1.3:.8)&&s.street!=='river'||h.str<.3&&rng()<P.bl*.5*mw)act=rt(pot*.5);
      else if(h.str>=.4&&rng()<P.ag*.3)act=rt(pot*.33);
      else act=cc();
    }
  }
  if(rng()<(ERR[diff]||0)){if(act.type==='fold'&&tc<=pot*.4)act=cc();else if(act.type!=='fold'&&act.type!=='check'&&act.type!=='call'&&rng()<.5)act=cc()}
  return legalize(act);
  function legalize(a){
    if(a.type==='raise'||a.type==='allin'){
      if(!L.raise)return cc();
      if(a.type==='allin')return a;
      var to=Math.round(a.amount);if(!(to>=L.raise.min))to=L.raise.min;
      return to>=L.raise.max?{type:'allin'}:{type:'raise',amount:to};
    }
    if(a.type==='call')return tc>0?a:{type:'check'};
    if(a.type==='check')return L.canCheck?a:cc();
    if(a.type==='fold')return L.canCheck?{type:'check'}:a;
    return cc();
  }
}
root.PT.Bots={decide:decide,chen:chen,post:post,STYLES:Object.keys(STY)};if(typeof module!=='undefined')module.exports=root.PT.Bots;
})(typeof window!=='undefined'?window:globalThis);
