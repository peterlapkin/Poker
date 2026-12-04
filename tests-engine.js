/* node tests-engine.js */
var E=require('./engine.js'),assert=require('assert'),ok=0,bad=0;
function T(n,f){try{f();ok++;console.log('ok   '+n)}catch(e){bad++;console.log('FAIL '+n+' - '+e.message)}}
function mk(st,deck,o){o=o||{};return E.createHand({players:st.map(function(x){return{stack:x}}),sb:o.sb||1,bb:o.bb||2,ante:o.ante||0,button:o.button||0,deck:E.parse(deck)})}
function stk(s){return s.players.map(function(p){return p.stack})}
function sum(a){return a.reduce(function(x,y){return x+y},0)}
function ev(x){return E.evalBest(E.parse(x))}
function gt(a,b){assert(ev(a)>ev(b),a+' должна быть сильнее '+b)}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
T('10 комбинаций по возрастанию + названия',function(){
  var h=['2c 5d 7h 9s Jc','2c 2d 7h 9s Jc','2c 2d 7h 7s Jc','2c 2d 2h 9s Jc','5c 6d 7h 8s 9c','2c 5c 7c 9c Jc','2c 2d 2h 9s 9c','2c 2d 2h 2s Jc','5c 6c 7c 8c 9c','Ac Kc Qc Jc Tc'],
  nm=['High Card','Pair','Two Pair','Three of a Kind','Straight','Flush','Full House','Four of a Kind','Straight Flush','Royal Flush'];
  h.forEach(function(x,i){assert.equal(E.catOf(ev(x)),nm[i]);if(i)gt(x,h[i-1])})});
T('кикеры внутри категории',function(){
  gt('Ac Ad Kh Qs Jc','Ac Ad Kh Qs Tc');gt('Ac Ad Kh 2s 3c','Ac Ad 9h 8s 7c');gt('Kc Kd 2h 2s Ac','Kc Kd 2h 2s Qc');gt('Ac Ad 3h 3s 2c','Kc Kd Qh Qs Jc');
  gt('9c 9d 9h Ks 2c','9c 9d 9h Qs Jc');gt('Ac 9c 7c 5c 3c','Ac 9c 7c 5c 2c');gt('6c 7d 8h 9s Tc','5c 6d 7h 8s 9c');
  gt('Kc Kd Kh 2s 2c','Qc Qd Qh As Ac');gt('Kc Kd Kh 3s 3c','Kc Kd Kh 2s 2c');gt('5c 5d 5h 5s Ac','5c 5d 5h 5s Kc');gt('4c 4d 4h 4s 2c','3c 3d 3h 3s Ac');gt('Ac Kd Qh Js 9c','Ac Kd Qh Js 8c')});
T('wheel A-2-3-4-5',function(){
  assert.equal(E.catOf(ev('Ac 2d 3h 4s 5c')),'Straight');gt('2c 3d 4h 5s 6c','Ac 2d 3h 4s 5c');gt('Ac 2d 3h 4s 5c','Kc Kd Kh 2s 3c');
  assert.equal(E.catOf(ev('2c 3c 4c 5c Ac')),'Straight Flush');gt('3c 4c 5c 6c 7c','2c 3c 4c 5c Ac');gt('Ac Kc Qc Jc Tc','2c 3c 4c 5c Ac');
  gt('Ac 2d 3h 4s 5c 6d 9h','Ac 2d 3h 4s 5c Kd Kh');assert.equal(E.catOf(ev('Ac 2d 3h 4s 5c Kd Kh')),'Straight');assert.notEqual(ev('Ac 2d 3h 4s 5c Kd Kh'),ev('Ac 2d 3h 4s 5c 6d 9h'))});
T('лучшая из 7 карт',function(){
  assert.equal(E.catOf(ev('2c 5c 9c Jc Kc 3d 4h')),'Flush');assert.equal(E.catOf(ev('Ac Kd 2h 2s 9c 4d 7h')),'Pair');
  assert.equal(E.catOf(ev('Ac Ad Ah Kc Kd Ks 2h')),'Full House');assert.equal(ev('Ac Kd 2h 2s 9c 4d 7h'),ev('Ah Ks 2c 2d 9d 4c 7s'))});
T('HU: блайнды, очередность, мин-рейз',function(){
  var s=mk([100,100],'As Ah Ks Kh 2c 7d 9h Jc 3d');assert.equal(s.sbSeat,0);assert.equal(s.toAct,0);assert.equal(E.pot(s),3);
  var L=E.legal(s);assert.equal(L.toCall,1);assert.equal(L.raise.min,4);assert.equal(L.raise.max,100);
  E.act(s,{type:'call'});assert.equal(s.toAct,1);assert(E.legal(s).canCheck);E.act(s,{type:'check'});assert.equal(s.street,'flop');assert.equal(s.toAct,1)});
T('нелегальные действия бросают ошибку',function(){
  var s=mk([100,100,100],'As Ah Ks Kh Qs Qh 2c 7d 9h Jc 3d');
  assert.throws(function(){E.act(s,{type:'check'})});assert.throws(function(){E.act(s,{type:'raise',amount:3})});
  assert.throws(function(){E.act(s,{type:'raise',amount:101})});assert.throws(function(){E.act(s,{type:'raise',amount:5.5})});assert.throws(function(){E.act(s,{type:'xxx'})});
  E.act(s,{type:'call'});E.act(s,{type:'call'});assert.throws(function(){E.act(s,{type:'call'})},/nothing to call/);E.act(s,{type:'check'});
  assert.equal(s.street,'flop');E.act(s,{type:'fold'});E.act(s,{type:'fold'});assert(s.done);assert.throws(function(){E.act(s,{type:'check'})})});
T('все сфолдили: BB берёт SB (+анте), фишки сохранены',function(){
  var s=mk([100,100,100,100],'As Ah Ks Kh Qs Qh Js Jh 2c 7d 9h Tc 3d',{ante:1});E.act(s,{type:'fold'});E.act(s,{type:'fold'});E.act(s,{type:'fold'});
  assert(s.done&&s.result.uncontested);assert.deepEqual(s.result.net,[-1,-2,4,-1]);assert.equal(sum(stk(s)),400)});
T('fold после внесения фишек: сфолдивший с лучшей рукой не выигрывает',function(){
  var s=mk([100,100,100],'As Ah Ks Kh Qs Qh 2c 7d 9h 4s 3d');
  E.act(s,{type:'call'});E.act(s,{type:'call'});E.act(s,{type:'check'});
  E.act(s,{type:'bet',amount:10});E.act(s,{type:'call'});assert.equal(s.toAct,0);E.act(s,{type:'fold'});
  E.act(s,{type:'check'});E.act(s,{type:'check'});E.act(s,{type:'check'});E.act(s,{type:'check'});
  assert(s.done);assert.deepEqual(stk(s),[98,114,88]);assert.deepEqual(s.result.pots[0].winners,[1])});
T('ничья на борде: делится банк, нечётная фишка — первому слева от дилера',function(){
  var s=mk([100,100,100],'2c 3d 2d 3c 9c 9d As Ks Qs Js Ts',{ante:1});E.act(s,{type:'allin'});E.act(s,{type:'call'});E.act(s,{type:'fold'});
  assert(s.done);assert.deepEqual(stk(s),[101,102,97]);assert.equal(sum(stk(s)),300)});
T('HU ничья, поровну',function(){var s=mk([100,100],'2c 3d 2d 3c As Ks Qs Js Ts');E.act(s,{type:'allin'});E.act(s,{type:'call'});assert.deepEqual(stk(s),[100,100])});
T('возврат непокрытой ставки',function(){
  var s=mk([100,30],'7c 2d As Ah Ks 9d 4c 3h Jd');E.act(s,{type:'allin'});E.act(s,{type:'call'});
  assert.equal(s.result.refund,70);assert.deepEqual(stk(s),[70,60]);assert.equal(s.result.pots.length,1)});
function four(deck){var s=mk([50,100,200,400],deck);E.act(s,{type:'allin'});E.act(s,{type:'call'});E.act(s,{type:'call'});E.act(s,{type:'call'});return s}
T('side pots, 4 игрока: каждый банк достаётся только имеющим право',function(){
  var s=four('As Ah Ks Kh Qs Qh Js Jh 2c 7d 9c 4d 3h');assert.deepEqual(stk(s),[200,150,200,200]);
  assert.deepEqual(s.result.pots.map(function(p){return p.amount}),[200,150,200]);assert.equal(s.result.refund,200)});
T('side pots: короткий стек с худшей рукой ничего не выигрывает',function(){
  var s=four('Js Jh Ks Kh Qs Qh As Ah 2c 7d 9c 4d 3h');assert.deepEqual(stk(s),[0,0,0,750])});
T('side pots, 3 игрока: короткий лучший выигрывает только основной',function(){
  var s=mk([100,200,300],'As Ah Kd Kc Qs Qh 2c 7d 9h Jc 3d');E.act(s,{type:'allin'});E.act(s,{type:'allin'});E.act(s,{type:'call'});
  assert.deepEqual(stk(s),[300,200,100]);assert.equal(s.result.pots.length,2)});
T('3 игрока: самый глубокий стек с лучшей рукой берёт всё',function(){
  var s=mk([100,200,300],'Qs Qh Kd Kc As Ah 2c 7d 9h Jc 3d');E.act(s,{type:'allin'});E.act(s,{type:'allin'});E.act(s,{type:'call'});assert.deepEqual(stk(s),[0,0,600])});
T('разные стеки: часть в all-in, остальные торгуются дальше',function(){
  var s=mk([60,150,300,300],'As Ah Js Jh Qs Qh Ks Kh 2c 7d 9h 4s 3d');
  E.act(s,{type:'raise',amount:10});E.act(s,{type:'allin'});E.act(s,{type:'fold'});E.act(s,{type:'call'});E.act(s,{type:'call'});
  assert.equal(s.street,'flop');assert.equal(s.toAct,2);E.act(s,{type:'bet',amount:40});E.act(s,{type:'call'});assert.equal(s.street,'turn');
  E.act(s,{type:'check'});E.act(s,{type:'bet',amount:100});E.act(s,{type:'fold'});
  assert(s.done);assert.equal(s.board.length,5);assert.deepEqual(stk(s),[181,149,200,280]);assert.equal(s.result.refund,100)});
T('короткий all-in без полного рейза не открывает торги',function(){
  var s=mk([100,25,100],'As Ah Ks Kh Qs Qh 2c 7d 9h Jc 3d');E.act(s,{type:'raise',amount:20});
  assert.equal(E.legal(s).raise.min,25);E.act(s,{type:'allin'});assert.equal(s.currentBet,25);assert.equal(s.minRaise,18);
  var L=E.legal(s);assert.equal(L.seat,2);assert.equal(L.raise.min,43);E.act(s,{type:'call'});
  L=E.legal(s);assert.equal(L.seat,0);assert.equal(L.toCall,5);assert.equal(L.raise,null);assert.throws(function(){E.act(s,{type:'raise',amount:60})});
  E.act(s,{type:'call'});assert.equal(s.street,'flop')});
T('полноценный рейз заново открывает торги',function(){
  var s=mk([200,200,200],'As Ah Ks Kh Qs Qh 2c 7d 9h Jc 3d');E.act(s,{type:'raise',amount:6});E.act(s,{type:'call'});E.act(s,{type:'raise',amount:20});
  assert.equal(s.minRaise,14);var L=E.legal(s);assert.equal(L.seat,0);assert.equal(L.toCall,14);assert.equal(L.raise.min,34);
  E.act(s,{type:'call'});L=E.legal(s);assert.equal(L.seat,1);assert(L.raise&&L.raise.min===34);E.act(s,{type:'call'});assert.equal(s.street,'flop');assert.equal(E.pot(s),60)});
T('случайные раздачи (seed): фишки, права на банк, нет отрицательных стеков',function(){
  var R=rng(12345),H=20000,i;
  for(var h=0;h<H;h++){
    var n=2+Math.floor(R()*9),st=[],tot=0;for(i=0;i<n;i++){var x=1+Math.floor(R()*R()*300);st.push(x);tot+=x}
    var s=E.createHand({players:st.map(function(x){return{stack:x}}),sb:1,bb:2,ante:Math.floor(R()*3),button:Math.floor(R()*n),rng:R}),g=0;
    while(!s.done){var L=E.legal(s),r=R(),a,q=s.players[s.toAct];
      assert(q&&!q.folded&&!q.allIn,'ходит игрок, который не может ходить');assert.equal(s.currentBet,Math.max.apply(null,s.players.map(function(p){return p.bet})),'currentBet');
      s.players.forEach(function(p){assert.equal(p.stack+p.total,p.start,'stack+total=start');assert(p.stack>=0&&p.bet<=p.total)});
      if(L.raise&&r<.25)a={type:'raise',amount:L.raise.min+Math.floor(R()*(L.raise.max-L.raise.min+1))};else if(L.raise&&r<.32)a={type:'allin'};
      else if(L.toCall>0)a=r<.7?{type:'call'}:{type:'fold'};else a={type:'check'};
      E.act(s,a);if(++g>600)throw new Error('hang')}
    assert.equal(sum(stk(s)),tot,'chips');var res=s.result,paid=0;
    s.players.forEach(function(p){assert(p.stack>=0)});
    res.pots.forEach(function(q){paid+=q.amount;assert(q.winners.length>0);q.winners.forEach(function(w){assert(!s.players[w].folded,'folded winner');assert(q.eligible.indexOf(w)>=0,'not eligible')})});
    s.players.forEach(function(p,i){assert.equal(p.stack,p.start+res.net[i])});
    assert.equal(paid,sum(s.players.map(function(p){return p.total})),'pots=totals');assert.equal(sum(res.net),0)}});
console.log('\n'+ok+' passed, '+bad+' failed');process.exit(bad?1:0);
