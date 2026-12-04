/* Poker Engine + Hand Evaluator (без UI). Карты: целые 0..51, ранг=c>>2 (0=2..12=A), масть=c&3. Фишки — целые. */
(function(root){'use strict';
var RK='23456789TJQKA',SU='shdc',CAT=['High Card','Pair','Two Pair','Three of a Kind','Straight','Flush','Full House','Four of a Kind','Straight Flush'];
function cardStr(c){return RK[c>>2]+SU[c&3]}
function parse(s){return s.trim().split(/\s+/).map(function(x){var r=RK.indexOf(x[0]),u=SU.indexOf(x[1]);if(r<0||u<0)throw new Error('bad card '+x);return r*4+u})}
function eval5(c){
  var r=c.map(function(x){return x>>2}).sort(function(a,b){return b-a}),fl=c.every(function(x){return(x&3)===(c[0]&3)}),cnt={};
  r.forEach(function(x){cnt[x]=(cnt[x]||0)+1});
  var g=Object.keys(cnt).map(Number).sort(function(a,b){return cnt[b]-cnt[a]||b-a}),shape=g.map(function(x){return cnt[x]}).join(''),str=false,hi=r[0];
  if(g.length===5){if(r[0]-r[4]===4)str=true;else if(r[0]===12&&r[1]===3&&r[4]===0){str=true;hi=3}}
  var cat,t;
  if(str&&fl){cat=8;t=[hi]}else if(shape==='41'){cat=7;t=g}else if(shape==='32'){cat=6;t=g}else if(fl){cat=5;t=r}else if(str){cat=4;t=[hi]}
  else if(shape==='311'){cat=3;t=g}else if(shape==='221'){cat=2;t=g}else if(shape==='2111'){cat=1;t=g}else{cat=0;t=r}
  var s=cat;for(var i=0;i<5;i++)s=s*13+(t[i]||0);return s;
}
function evalBest(cs){ /* лучшая 5-карточная рука из 5..7 карт → число (больше = сильнее) */
  if(cs.length<5)throw new Error('need >=5 cards');
  var best=-1,n=cs.length,a,b,c,d,e;
  for(a=0;a<n-4;a++)for(b=a+1;b<n-3;b++)for(c=b+1;c<n-2;c++)for(d=c+1;d<n-1;d++)for(e=d+1;e<n;e++){var v=eval5([cs[a],cs[b],cs[c],cs[d],cs[e]]);if(v>best)best=v}
  return best;
}
function catOf(score){var c=Math.floor(score/371293);return c===8&&score%371293>=12*28561?'Royal Flush':CAT[c]}
function shuffle(rng){var d=[],i,j,t;for(i=0;i<52;i++)d.push(i);for(i=51;i>0;i--){j=Math.floor(rng()*(i+1));t=d[i];d[i]=d[j];d[j]=t}return d}

function createHand(o){
  var n=o.players.length;if(n<2||n>10)throw new Error('2..10 players');
  var rng=o.rng||Math.random,deck=o.deck?o.deck.slice():shuffle(rng);
  if(deck.length<2*n+5)throw new Error('deck too short');
  var s={n:n,sb:o.sb,bb:o.bb,ante:o.ante||0,button:o.button||0,street:'preflop',board:[],deck:deck,di:0,log:[],done:false,result:null,currentBet:0,minRaise:o.bb,toAct:-1,
    players:o.players.map(function(p,i){
      if(!(p.stack>0)||p.stack%1)throw new Error('stack must be positive integer');
      return{id:p.id!=null?p.id:i,name:p.name||'P'+i,seat:i,start:p.stack,stack:p.stack,bet:0,total:0,folded:false,allIn:false,acted:false,raiseOK:true,hole:[]}})};
  s.players.forEach(function(p){p.hole=[deck[s.di++],deck[s.di++]]});
  s.players.forEach(function(p){var a=Math.min(s.ante,p.stack);p.stack-=a;p.total+=a;if(!p.stack)p.allIn=true});
  var sbS=n===2?s.button:(s.button+1)%n,bbS=(sbS+1)%n;
  s.sbSeat=sbS;s.bbSeat=bbS;
  post(s,sbS,s.sb);post(s,bbS,s.bb);
  s.currentBet=Math.max(s.players[sbS].bet,s.players[bbS].bet);
  var nx=findNext(s,n===2?sbS:(bbS+1)%n);
  if(nx>=0)s.toAct=nx;else endStreet(s);
  return s;
}
function post(s,i,x){var p=s.players[i],a=Math.min(x,p.stack);p.stack-=a;p.bet+=a;p.total+=a;if(!p.stack)p.allIn=true}
function needs(s,p){return!p.folded&&!p.allIn&&(!p.acted||p.bet<s.currentBet)}
function findNext(s,start){for(var k=0;k<s.n;k++){var i=(start+k)%s.n;if(needs(s,s.players[i]))return i}return-1}
function pot(s){return s.players.reduce(function(a,p){return a+p.total},0)}
function legal(s){
  if(s.done||s.toAct<0)return null;
  var p=s.players[s.toAct],toCall=Math.min(s.currentBet-p.bet,p.stack),maxTo=p.bet+p.stack,others=s.players.some(function(q){return q!==p&&!q.folded&&!q.allIn}),r={seat:p.seat,toCall:toCall,canCheck:s.currentBet===p.bet,canFold:true,raise:null,kind:s.currentBet===0?'bet':'raise'};
  if(p.stack>toCall&&p.raiseOK&&others)r.raise={min:Math.min(s.currentBet+s.minRaise,maxTo),max:maxTo};
  return r;
}
function act(s,a){
  var L=legal(s);if(!L)throw new Error('hand is over');
  var p=s.players[s.toAct],t=a.type,paid=0;
  if(t==='fold'){p.folded=true}
  else if(t==='check'){if(!L.canCheck)throw new Error('cannot check')}
  else if(t==='call'){if(L.toCall<=0)throw new Error('nothing to call');paid=L.toCall}
  else if(t==='bet'||t==='raise'||t==='allin'){
    if(!L.raise)throw new Error('raise not allowed');
    var to=t==='allin'?L.raise.max:a.amount;
    if(!(to%1===0)||to>L.raise.max||to<L.raise.min)throw new Error('illegal raise size '+to+' ('+L.raise.min+'..'+L.raise.max+')');
    paid=to-p.bet;var size=to-s.currentBet;
    if(size>=s.minRaise){s.minRaise=size;s.players.forEach(function(q){if(q!==p&&!q.folded&&!q.allIn){q.acted=false;q.raiseOK=true}})}
    s.currentBet=to;
  }else throw new Error('unknown action '+t);
  p.stack-=paid;p.bet+=paid;p.total+=paid;if(!p.stack)p.allIn=true;
  p.acted=true;p.raiseOK=false;
  s.log.push({seat:p.seat,type:t==='allin'?'allin':t,to:p.bet,paid:paid,street:s.street,pot:pot(s)});
  if(s.players.filter(function(q){return!q.folded}).length===1){settle(s);return s}
  var nx=findNext(s,(p.seat+1)%s.n);
  if(nx>=0)s.toAct=nx;else endStreet(s);
  return s;
}
function endStreet(s){
  s.players.forEach(function(p){p.bet=0;p.acted=false;p.raiseOK=true});s.currentBet=0;s.minRaise=s.bb;
  if(s.street==='river'){settle(s);return}
  var k=s.street==='preflop'?3:1;for(var i=0;i<k;i++)s.board.push(s.deck[s.di++]);
  s.street=s.street==='preflop'?'flop':s.street==='flop'?'turn':'river';
  var able=s.players.filter(function(p){return!p.folded&&!p.allIn}).length;
  if(able<2){endStreet(s);return}
  s.toAct=findNext(s,(s.button+1)%s.n);
}
function settle(s){
  var P=s.players,tots=P.map(function(p){return p.total}),mx=Math.max.apply(null,tots),ix=tots.indexOf(mx),
      sec=Math.max.apply(null,tots.filter(function(t,i){return i!==ix})),refund=0;
  if(sec<mx){refund=mx-sec;P[ix].stack+=refund;P[ix].total=sec}
  var cont=P.filter(function(p){return!p.folded}),lv=[],pots=[],prev=0,scores={};
  cont.forEach(function(p){if(p.total>0&&lv.indexOf(p.total)<0)lv.push(p.total)});lv.sort(function(a,b){return a-b});
  lv.forEach(function(L){var amt=0;P.forEach(function(p){amt+=Math.max(0,Math.min(p.total,L)-prev)});
    pots.push({amount:amt,eligible:cont.filter(function(p){return p.total>=L}).map(function(p){return p.seat}),winners:[]});prev=L});
  var sum=P.reduce(function(a,p){return a+p.total},0),ps=pots.reduce(function(a,q){return a+q.amount},0);
  if(sum>ps&&pots.length)pots[pots.length-1].amount+=sum-ps;
  var show=cont.length>1;
  if(show)cont.forEach(function(p){var v=evalBest(p.hole.concat(s.board));scores[p.seat]={score:v,cat:catOf(v)}});
  pots.forEach(function(q){
    var el=q.eligible,best=-1;if(!el.length)throw new Error('pot without eligible players');
    if(show)el.forEach(function(i){if(scores[i].score>best)best=scores[i].score});
    var w=show?el.filter(function(i){return scores[i].score===best}):el.slice();
    w.sort(function(a,b){return((a-s.button-1+s.n)%s.n)-((b-s.button-1+s.n)%s.n)});
    var sh=Math.floor(q.amount/w.length),rem=q.amount-sh*w.length;
    w.forEach(function(i,k){P[i].stack+=sh+(k<rem?1:0)});q.winners=w;q.share=sh;
  });
  if(P.reduce(function(a,p){return a+p.stack},0)!==P.reduce(function(a,p){return a+p.start},0))throw new Error('chip conservation violated');
  s.done=true;s.toAct=-1;
  s.result={pots:pots,scores:scores,uncontested:!show,refund:refund,net:P.map(function(p){return p.stack-p.start})};
}
var E={RK:RK,SU:SU,cardStr:cardStr,parse:parse,eval5:eval5,evalBest:evalBest,catOf:catOf,shuffle:shuffle,createHand:createHand,legal:legal,act:act,pot:pot};
root.PT=root.PT||{};root.PT.Engine=E;if(typeof module!=='undefined')module.exports=E;
})(typeof window!=='undefined'?window:globalThis);
