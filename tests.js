/* node tests.js */
var E=require('./engine.js'),assert=require('assert'),n=0,f=0;
function T(name,fn){try{fn();n++}catch(e){f++;console.log('FAIL',name,'-',e.message)}}
var ev=function(s){return E.evalBest(E.parse(s))};
T('категории по возрастанию',function(){
  var h=['2c 5d 7h 9s Jc','2c 2d 7h 9s Jc','2c 2d 7h 7s Jc','2c 2d 2h 9s Jc','5c 6d 7h 8s 9c','2c 5c 7c 9c Jc','2c 2d 2h 9s 9c','2c 2d 2h 2s Jc','5c 6c 7c 8c 9c'];
  for(var i=1;i<h.length;i++)assert(ev(h[i])>ev(h[i-1]),h[i]);
  assert.equal(E.catOf(ev(h[8])),'Straight Flush')});
T('колесо < 6-high straight',function(){assert(ev('Ac 2d 3h 4s 5c')<ev('2c 3d 4h 5s 6c'));assert(ev('Ac Kd Qh Js Tc')>ev('9c Kd Qh Js Tc'))});
T('кикеры',function(){assert(ev('Ac Ad Kh Qs Jc')>ev('Ac Ad Kh Qs Tc'));assert(ev('Ac Ad Kh Kc 2d')>ev('Qc Qd Kh Kc Ad'))});
T('лучшая из 7 и ничья',function(){
  assert.equal(E.catOf(ev('2c 7c 9c Jc 3c Ad Ah')),'Flush');
  assert.equal(ev('Ac Kd 2h 2s 9c 4d 7h'),ev('Ah Ks 2c 2d 9d 4c 7s'))});
function mk(stacks,deck,o){o=o||{};return E.createHand({players:stacks.map(function(x){return{stack:x}}),sb:1,bb:2,button:o.button||0,deck:E.parse(deck)})}
var PAD=' 2d 3d 4d 5d 6d 7d 8d 9d Td Jd Qd Kd';
T('HU: блайнды и очередность',function(){
  var s=mk([100,100],'As Ah Ks Kh 2c 7d 9h Jc 3d'+PAD.slice(0,0));
  assert.equal(s.sbSeat,0);assert.equal(s.bbSeat,1);assert.equal(s.toAct,0);assert.equal(E.pot(s),3);
  var L=E.legal(s);assert.equal(L.toCall,1);assert.equal(L.raise.min,4);
  E.act(s,{type:'call'});assert.equal(s.toAct,1);E.act(s,{type:'check'});
  assert.equal(s.street,'flop');assert.equal(s.board.length,3);assert.equal(s.toAct,1)});
T('3 игрока: порядок',function(){
  var s=mk([100,100,100],'As Ah Ks Kh Qs Qh 2c 7d 9h Jc 3d');
  assert.equal(s.toAct,0);E.act(s,{type:'call'});E.act(s,{type:'call'});E.act(s,{type:'check'});
  assert.equal(s.street,'flop');assert.equal(s.toAct,1)});
T('нелегальные действия',function(){
  var s=mk([100,100,100],'As Ah Ks Kh Qs Qh 2c 7d 9h Jc 3d');
  assert.throws(function(){E.act(s,{type:'check'})});
  assert.throws(function(){E.act(s,{type:'raise',amount:3})});
  assert.throws(function(){E.act(s,{type:'raise',amount:101})});
  E.act(s,{type:'fold'});E.act(s,{type:'fold'});assert(s.done);assert.throws(function(){E.act(s,{type:'check'})})});
T('все фолд → BB забирает SB',function(){
  var s=mk([100,100,100],'As Ah Ks Kh Qs Qh 2c 7d 9h Jc 3d');E.act(s,{type:'fold'});E.act(s,{type:'fold'});
  assert.deepEqual(s.result.net,[0,-1,1]);assert(s.result.uncontested)});
function side(deck){var s=mk([100,200,300],deck);E.act(s,{type:'allin'});E.act(s,{type:'allin'});E.act(s,{type:'call'});return s}
T('side pots + возврат',function(){
  var s=side('As Ah Kd Kc Qs Qh 2c 7d 9h Jc 3d');assert(s.done);
  assert.deepEqual(s.players.map(function(p){return p.stack}),[300,200,100]);assert.equal(s.result.pots.length,2)});
T('side pots: большой стек выигрывает всё',function(){
  var s=side('Qs Qh Kd Kc As Ah 2c 7d 9h Jc 3d');assert.deepEqual(s.players.map(function(p){return p.stack}),[0,0,600])});
T('side pots: средний выигрывает побочный',function(){
  var s=side('Qs Qh As Ah Kd Kc 2c 7d 9h Jc 3d');assert.deepEqual(s.players.map(function(p){return p.stack}),[0,500,100])});
T('ничья делит банк',function(){
  var s=mk([100,100],'2c 3d 2d 3c As Ks Qs Js Ts');E.act(s,{type:'allin'});E.act(s,{type:'call'});
  assert.deepEqual(s.players.map(function(p){return p.stack}),[100,100])});
T('короткий all-in не открывает рейз',function(){
  var s=mk([100,100,7],'As Ah Ks Kh Qs Qh 2c 7d 9h Jc 3d'); /* seat2=BB(2), стек 7 */
  E.act(s,{type:'raise',amount:6});E.act(s,{type:'call'}); /* seat0 raise 6, seat1(SB) call */
  var L=E.legal(s);assert.equal(L.seat,2);assert(L.raise===null||L.raise.max===7)});
T('случайные раздачи: сохранение фишек, нет отрицательных стеков',function(){
  for(var h=0;h<1500;h++){
    var np=2+Math.floor(Math.random()*8),st=[],tot=0,i;for(i=0;i<np;i++){var x=1+Math.floor(Math.random()*200);st.push(x);tot+=x}
    var s=E.createHand({players:st.map(function(x){return{stack:x}}),sb:1,bb:2,ante:Math.floor(Math.random()*2),button:Math.floor(Math.random()*np)}),g=0;
    while(!s.done){var L=E.legal(s),r=Math.random(),a;
      if(L.raise&&r<.25)a={type:'raise',amount:L.raise.min+Math.floor(Math.random()*(L.raise.max-L.raise.min+1))};
      else if(L.raise&&r<.3)a={type:'allin'};
      else if(L.toCall>0)a=r<.7?{type:'call'}:{type:'fold'};else a={type:'check'};
      E.act(s,a);if(++g>500)throw new Error('loop')}
    assert.equal(s.players.reduce(function(a,p){return a+p.stack},0),tot);
    s.players.forEach(function(p){assert(p.stack>=0)});
    assert.equal(s.result.net.reduce(function(a,b){return a+b},0),0)}});
console.log(n+' passed, '+f+' failed');process.exit(f?1:0);
