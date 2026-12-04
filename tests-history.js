/* node tests-history.js */
var E=require('./engine.js'),B=require('./bots.js'),H=require('./history.js'),assert=require('assert'),ok=0,bad=0;
function T(n,f){try{f();ok++;console.log('ok   '+n)}catch(e){bad++;console.log('FAIL '+n+' - '+e.message)}}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mem(){var m={};return{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},raw:m}}
var R=rng(99),STY=B.STYLES;
function hand(){var n=2+Math.floor(R()*8),st=[],i;for(i=0;i<n;i++)st.push((3+Math.floor(R()*R()*200))*10);
  var s=E.createHand({players:st.map(function(x){return{stack:x}}),sb:5,bb:10,ante:R()<.3?1:0,button:Math.floor(R()*n),rng:R}),g=0;
  while(!s.done){E.act(s,B.decide(s,STY[Math.floor(R()*7)],'med',R));if(++g>400)throw new Error('hang')}return s}
T('запись → JSON → восстановление → Replay даёт тот же результат (3000 раздач)',function(){
  for(var h=0;h<3000;h++){var s=hand(),r=H.record(s,{names:s.players.map(function(p,i){return'P'+i})}),r2=JSON.parse(JSON.stringify(r));
    assert(H.validate(r2),'validate #'+h);var p=H.replay(r2);assert(p.ok,'replay #'+h+' '+p.error);assert.equal(p.snaps.length,r2.actions.length+1);
    assert.deepEqual(p.state.players.map(function(q){return q.stack}),s.players.map(function(q){return q.stack}))}});
T('хранилище: add/load/дубликаты/лимит 300',function(){var m=mem();for(var i=0;i<320;i++){var r=H.record(hand());r.id=i+1;assert(H.add(r,m))}assert.equal(H.load(m).length,300);assert.equal(H.load(m)[0].id,21);
  var last=H.load(m)[299];H.add(last,m);assert.equal(H.load(m).length,300)});
T('повреждённое хранилище не ломает загрузку',function(){var m=mem();m.setItem('pt_hands','{bad json');assert.deepEqual(H.load(m),[]);m.setItem('pt_hands','{"a":1}');assert.deepEqual(H.load(m),[]);
  var good=H.record(hand()),bad1=JSON.parse(JSON.stringify(good));bad1.id=1;bad1.players[0].hole=[99,1];m.setItem('pt_hands',JSON.stringify([good,bad1,null,5]));assert.equal(H.load(m).length,1)});
T('переполнение хранилища: сохраняет, обрезая старое',function(){var m=mem(),lim=60000,orig=m.setItem;m.setItem=function(k,v){if(String(v).length>lim)throw new Error('QuotaExceeded');orig(k,v)};
  for(var i=0;i<200;i++){var r=H.record(hand());r.id=i+1;H.add(r,m)}var a=H.load(m);assert(a.length>5&&a.length<=200);assert.equal(a[a.length-1].id,200)});
T('валидация отвергает испорченные записи',function(){var g=H.record(hand()),c=function(f){var x=JSON.parse(JSON.stringify(g));f(x);return H.validate(x)};
  assert(H.validate(g));assert(!c(function(x){x.result.net[0]+=1}));assert(!c(function(x){x.board=[1,2,3,4,5,6]}));assert(!c(function(x){x.n=1}));assert(!c(function(x){delete x.id}));assert(!c(function(x){x.players[0].start=0}))});
T('Replay ловит подделанный итог и обрезанные действия',function(){var s=hand();while(s.log.length<2)s=hand();var r=JSON.parse(JSON.stringify(H.record(s)));assert(H.replay(r).ok);
  var f=JSON.parse(JSON.stringify(r));f.result.net[0]+=10;f.result.net[1]-=10;assert(H.validate(f));assert(!H.replay(f).ok);
  var c=JSON.parse(JSON.stringify(r));c.actions.pop();assert(!H.replay(c).ok)});
T('экспорт/импорт: слияние без дублей, мусор отклоняется',function(){var a=mem(),b=mem(),i;for(i=0;i<10;i++){var r=H.record(hand());r.id=1000+i;H.add(r,a)}
  var ex=H.exportJSON(a),res=H.importJSON(ex,b);assert.equal(res.added,10);assert.equal(H.importJSON(ex,b).added,0);assert.equal(H.load(b).length,10);
  assert(H.importJSON('xxx',b).error);assert(H.importJSON('{"hands":5}',b).error);assert.equal(H.importJSON(JSON.stringify([{id:1},H.load(a)[0]]),mem()).added,1)});
console.log('\n'+ok+' passed, '+bad+' failed');process.exit(bad?1:0);
