/* Play vs Bots: UI поверх PT.Engine / PT.Bots. UI не меняет стеки, банк и очередность — только вызывает E.act. */
(function(){'use strict';
var E=PT.Engine,B=PT.Bots,Q=function(s){return document.querySelector(s)},K='pt_play',HK='pt_hands';
var C={n:6,stack:100,sb:50,bb:100,ante:0,style:'mix',diff:'med',speed:700};
try{Object.assign(C,JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){}
var MID={3:[],4:['UTG'],5:['UTG','CO'],6:['UTG','MP','CO'],7:['UTG','MP','HJ','CO'],8:['UTG','UTG+1','MP','HJ','CO'],9:['UTG','UTG+1','MP','LJ','HJ','CO']},SYM=['♠','♥','♦','♣'],G=null,tm=0;
var css=document.createElement('style');css.textContent='.mc{display:inline-block;background:#eef1f7;border-radius:5px;padding:1px 4px;font-weight:800;font-size:12px;color:var(--sc);margin:0 1px}.bcs{position:absolute;left:50%;top:36%;transform:translate(-50%,-50%);display:flex;gap:3px}.bcs .mc{font-size:15px;padding:4px 5px}.rz{display:none;margin:6px 10px 0;gap:6px;align-items:center;flex-wrap:wrap}.rz.on{display:flex}.rz input[type=range]{flex:1;min-width:120px}.rz input[type=number]{width:70px;height:34px;border-radius:8px;background:var(--panel2);border:1px solid var(--line);color:var(--txt);padding:0 6px}.rz button{height:32px;padding:0 9px;border-radius:9px;background:var(--panel2);border:1px solid var(--line);font-size:12px;font-weight:700;color:var(--acc)}.seat .cs{font-size:10px;line-height:1.5}.seat .sty{font-size:9px;color:var(--mut)}.seat.act{border-color:#fff;box-shadow:0 0 0 2px var(--acc)}#pSitu{flex-direction:column;gap:2px}.next:disabled{opacity:.35;border-color:var(--line);color:var(--mut);background:var(--panel2)}.pin{width:100%;height:38px;border-radius:10px;background:var(--panel2);border:1px solid var(--line);color:var(--txt);padding:0 8px;font-size:13px;font-weight:600}';document.head.appendChild(css);
function bb(x){return Math.round(x/C.bb*10)/10}
function rk(c){var r=E.RK[c>>2];return r==='T'?'10':r}
function mc(c){return'<span class="mc s'+(c&3)+'">'+rk(c)+SYM[c&3]+'</span>'}
function pos(i){var n=G.s.n,d=(i-G.s.button+n)%n;return n===2?(d?'BB':'BTN'):d===0?'BTN':d===1?'SB':d===2?'BB':MID[n][d-3]}
function newGame(){
  var ST=B.STYLES,n=C.n,i;G={stacks:[],names:['Вы'],styles:['hero'],button:Math.floor(Math.random()*n),txt:[],n:n};
  for(i=0;i<n;i++){G.stacks.push(C.stack*C.bb);if(i){G.names.push('Бот '+i);G.styles.push(C.style==='mix'?ST[(i*3+Math.floor(Math.random()*7))%7]:C.style)}}
  next();
}
function next(){
  clearTimeout(tm);var n=G.n,i;G.button=(G.button+1)%n;
  for(i=0;i<n;i++)if(G.stacks[i]<=0)G.stacks[i]=C.stack*C.bb; /* cash: докуп до стартового стека */
  G.s=E.createHand({players:G.stacks.map(function(x,i){return{stack:x,name:G.names[i]}}),sb:C.sb,bb:C.bb,ante:C.ante,button:G.button});
  G.txt=[];G.saved=false;render();loop();
}
function active(){return Q('#v-play').classList.contains('on')}
function loop(){
  clearTimeout(tm);if(!active())return;var s=G.s;
  if(s.done){finish();return}
  if(s.toAct===0){render();return}
  tm=setTimeout(botMove,s.players[0].folded?40:C.speed);
}
function log(seat,a,s){var p=s.players[seat];G.txt.push(G.names[seat]+': '+({fold:'fold',check:'check',call:'call '+bb(a.paid),raise:'raise до '+bb(p.bet),bet:'bet '+bb(p.bet),allin:'ALL-IN '+bb(p.bet)})[a.type])}
function doAct(a){var s=G.s,seat=s.toAct;E.act(s,a);log(seat,s.log[s.log.length-1],s)}
function botMove(){
  var s=G.s;if(s.done||s.toAct===0)return loop();
  var seat=s.toAct,a;
  try{a=B.decide(s,G.styles[seat],C.diff);doAct(a)}catch(e){try{var L=E.legal(s);doAct(L.canCheck?{type:'check'}:{type:'fold'})}catch(e2){console.error(e2);Q('#pSitu').className='situ bad';Q('#pSitu').innerHTML='<span>Внутренняя ошибка бота. Нажмите «Следующая раздача».</span>';Q('#pNext').disabled=false;return}}
  render();loop();
}
var H=PT.History;
function save(){
  if(G.saved)return;G.saved=true;var s=G.s;G.stacks=s.players.map(function(x){return x.stack});
  H.add(H.record(s,{mode:'vsBots',diff:C.diff,names:G.names,styles:G.styles,pos:s.players.map(function(x,i){return pos(i)})}));
}
function finish(){
  save();render();var s=G.s,r=s.result,t=r.pots.map(function(q){return q.winners.map(function(i){return G.names[i]}).join(' + ')+' +'+bb(q.share)+(r.uncontested?'':' ('+(r.scores[q.winners[0]].cat)+')')}).join(' · '),net=r.net[0];
  Q('#pSitu').className='situ '+(net>0?'ok':net<0?'bad':'');Q('#pSitu').innerHTML='<span><b>Вы: '+(net>0?'+':'')+bb(net)+'bb</b> · '+t+'</span>';
  Q('#pActs').innerHTML='';Q('#pRz').className='rz';
}
function render(){
  var s=G.s,n=s.n,h='<div class="felt"></div>',pot=E.pot(s),i;
  h+='<div class="bcs">'+s.board.map(mc).join('')+'</div><div class="pot" style="top:54%"><b>Пот</b><span>'+bb(pot)+'bb</span><small>'+s.street+'</small></div>';
  for(i=0;i<n;i++){
    var p=s.players[i],th=2*Math.PI*i/n,x=50+40*Math.sin(th)*-1,y=48+38*Math.cos(th),cls='seat'+(i===0?' hero':'')+(p.folded?' out':'')+(i===s.toAct?' act':''),cs='';
    if(i>0&&s.done&&!p.folded&&!s.result.uncontested)cs='<div class="cs">'+p.hole.map(mc).join('')+'</div>';
    h+='<div class="'+cls+'" style="left:'+x+'%;top:'+y+'%"><div class="nm">'+pos(i)+'</div><div class="st">'+bb(p.stack)+'</div>'+(i?'<div class="sty">'+G.styles[i]+'</div>':'')+cs+(i===s.button?'<div class="dlr">D</div>':'')+'</div>';
    if(p.bet>0)h+='<div class="bet" style="left:'+(x+(50-x)*.42)+'%;top:'+(y+(48-y)*.45)+'%">'+bb(p.bet)+'</div>';
  }
  Q('#pTbl').innerHTML=h;Q('#pNext').disabled=!s.done;
  Q('#pCards').innerHTML=s.players[0].hole.map(function(c){return'<div class="card s'+(c&3)+'"><b>'+rk(c)+'</b><i>'+SYM[c&3]+'</i></div>'}).join('');
  Q('#pSum').innerHTML='<div class="chip"><i>Режим</i><b>vs Bots · '+C.n+' чел.</b></div><div class="chip hl"><i>Позиция</i><b>'+pos(0)+'</b></div><div class="chip"><i>Блайнды</i><b>'+bb(C.sb)+'/1'+(C.ante?'+'+bb(C.ante):'')+'</b></div>';
  if(!s.done){
    var L=E.legal(s),mine=s.toAct===0;
    Q('#pSitu').className='situ';Q('#pSitu').innerHTML=mine?'<span>Ваш ход · до колла <b>'+bb(L.toCall)+'bb</b></span>':'<span>Ходит '+G.names[s.toAct]+'…</span>';
    if(G.txt.length)Q('#pSitu').innerHTML+='<span style="font-size:11px">'+G.txt.slice(-3).join(' · ')+'</span>';
    if(mine){
      Q('#pActs').innerHTML='<button class="act fold" data-a="fold">Fold</button><button class="act call" data-a="'+(L.toCall>0?'call':'check')+'">'+(L.toCall>0?'Call<small>'+bb(L.toCall)+'bb</small>':'Check')+'</button>'+(L.raise?'<button class="act raise" data-a="raise">'+(L.kind==='bet'?'Bet':'Raise')+'<small id="pAmt"></small></button>':'');
      var z=Q('#pRz');if(L.raise){z.className='rz on';z.innerHTML='<input type="range" id="pRng" min="'+L.raise.min+'" max="'+L.raise.max+'" step="1" value="'+L.raise.min+'"><input type="number" id="pNum" step="0.1"><button data-f="min">Min</button><button data-f=".5">½</button><button data-f=".75">¾</button><button data-f="1">Пот</button><button data-f="max">All-in</button>';setAmt(L.raise.min)}else z.className='rz';
    }else{Q('#pActs').innerHTML='';Q('#pRz').className='rz'}
  }
}
function setAmt(v){var L=E.legal(G.s);if(!L||!L.raise)return;v=Math.round(Math.max(L.raise.min,Math.min(L.raise.max,v)));G.amt=v;Q('#pRng').value=v;Q('#pNum').value=bb(v);var a=Q('#pAmt');if(a)a.textContent=(v>=L.raise.max?'All-in ':'до ')+bb(v)+'bb'}
Q('#pRz').addEventListener('input',function(e){if(e.target.id==='pRng')setAmt(+e.target.value);else if(e.target.id==='pNum')G.amt=Math.round(+e.target.value*C.bb)});
Q('#pRz').addEventListener('change',function(e){if(e.target.id==='pNum')setAmt(+e.target.value*C.bb)});
Q('#pRz').addEventListener('click',function(e){var f=e.target.dataset.f;if(!f)return;var s=G.s,L=E.legal(s),p=s.players[0],pot=E.pot(s);
  setAmt(f==='min'?L.raise.min:f==='max'?L.raise.max:p.bet+L.toCall+(+f)*(pot+L.toCall))});
Q('#pActs').addEventListener('click',function(e){
  var b=e.target.closest('.act');if(!b||G.s.done||G.s.toAct!==0)return;var a=b.dataset.a,L=E.legal(G.s);if(a==='raise'&&L.raise)setAmt(G.amt||L.raise.min);
  try{doAct(a==='raise'?(G.amt>=L.raise.max?{type:'allin'}:{type:'raise',amount:G.amt}):{type:a})}catch(err){Q('#pSitu').className='situ bad';Q('#pSitu').innerHTML='<span>'+err.message+'</span>';return}
  render();loop();
});
Q('#pNext').onclick=next;
/* настройки */
function sel(id,vals,cur){return'<select class="pin" id="'+id+'">'+vals.map(function(v){return'<option value="'+v[0]+'"'+(String(v[0])===String(cur)?' selected':'')+'>'+v[1]+'</option>'}).join('')+'</select>'}
var md=document.createElement('div');md.className='modal';md.id='pmodal';document.body.appendChild(md);
Q('#pGear').onclick=function(){
  var R=function(a,b){var o=[];for(var i=a;i<=b;i++)o.push([i,i]);return o};
  md.innerHTML='<div class="sheet"><div class="mh"><div><b>Игра против ботов</b><small>Новая игра сбрасывает стеки</small></div><button id="pX">✕</button></div>'+
  '<div class="fset"><div><label>Игроков</label>'+sel('pcN',R(2,9),C.n)+'</div><div><label>Стек, bb</label>'+sel('pcS',[5,10,15,20,30,40,50,75,100,150,200].map(function(x){return[x,x]}),C.stack)+'</div><div><label>Скорость</label>'+sel('pcV',[[250,'Быстро'],[700,'Обычно'],[1300,'Медленно']],C.speed)+'</div></div>'+
  '<div class="fset" style="margin-top:8px"><div><label>SB</label><input class="pin" id="pcSB" type="number" min="1" value="'+C.sb+'"></div><div><label>BB</label><input class="pin" id="pcBB" type="number" min="1" value="'+C.bb+'"></div><div><label>Анте</label><input class="pin" id="pcAn" type="number" min="0" value="'+C.ante+'"></div></div>'+
  '<div class="fset two" style="margin-top:8px"><div><label>Стиль ботов</label>'+sel('pcSt',[['mix','Микс']].concat(B.STYLES.map(function(x){return[x,x]})),C.style)+'</div><div><label>Сложность</label>'+sel('pcD',[['easy','Лёгкая'],['med','Средняя'],['hard','Сложная']],C.diff)+'</div></div>'+
  '<p class="fnote">Фишки считаются как есть (BB=100 → стек 100bb = 10000). Режим — cash с автодокупом. Боты — эвристики, не solver.</p><button class="done-btn" id="pGo">Начать игру</button></div>';
  md.classList.add('on');
};
md.addEventListener('click',function(e){
  if(e.target===md||e.target.id==='pX'){md.classList.remove('on');return}
  if(e.target.id!=='pGo')return;var g=function(i){return Q(i).value};
  var bbv=Math.max(2,Math.round(+g('#pcBB')||100)),sbv=Math.max(1,Math.min(bbv,Math.round(+g('#pcSB')||bbv/2)));
  C={n:+g('#pcN'),stack:+g('#pcS'),speed:+g('#pcV'),sb:sbv,bb:bbv,ante:Math.max(0,Math.round(+g('#pcAn')||0)),style:g('#pcSt'),diff:g('#pcD')};
  try{localStorage.setItem(K,JSON.stringify(C))}catch(x){}
  md.classList.remove('on');newGame();
});

/* история раздач + Replay */
var hm=document.createElement('div');hm.className='modal';hm.id='hmodal';document.body.appendChild(hm);var HS=null;
function b2(x,bbv){return Math.round(x/bbv*10)/10}
function hOpen(note){
  HS=null;var L=H.load(),h='<div class="sheet"><div class="mh"><div><b>История раздач</b><small id="hSub">Сохранено: '+L.length+(note?' · '+note:'')+'</small></div><button id="hX">✕</button></div>';
  h+=L.slice(-30).reverse().map(function(r){var net=r.result.net[0],d=new Date(r.ts);
    return'<button class="opt" data-id="'+r.id+'">'+(isNaN(d)?'':d.toLocaleString('ru',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' · ')+r.players[0].hole.map(mc).join('')+' · <b style="color:'+(net>0?'#36d27a':net<0?'#ff8a82':'inherit')+'">'+(net>0?'+':'')+b2(net,r.bb)+'bb</b></button>'}).join('')||'<p class="fnote">Пока пусто — сыграйте раздачу.</p>';
  h+='<div class="fset two" style="margin-top:10px"><button class="pin" id="hExp">Экспорт JSON</button><button class="pin" id="hImp">Импорт JSON</button></div><input type="file" id="hFile" accept="application/json,.json" style="display:none"></div>';
  hm.innerHTML=h;hm.classList.add('on');
}
function hDraw(){
  var r=HS.r,R=HS.R,sn=R.snaps[HS.i]||{board:[],pot:0,stacks:[],bets:[],folded:[],street:''},a=sn.action,last=HS.i===R.snaps.length-1;
  var h='<div class="sheet"><div class="mh"><div><b>Replay</b><small>Шаг '+HS.i+' / '+Math.max(0,R.snaps.length-1)+' · '+(R.ok?'совпало с сохранённым результатом':'⚠ '+R.error)+'</small></div><button id="hB">✕</button></div>';
  h+='<div style="text-align:center;margin:6px 0">'+(sn.board.length?sn.board.map(mc).join(''):'<span class="fnote">борд пуст</span>')+' &nbsp;<b>Пот '+b2(sn.pot,r.bb)+'bb</b> · '+sn.street+'</div>';
  h+=r.players.map(function(p,i){return'<div class="bar" style="margin:4px 0"><em style="width:64px">'+p.pos+'</em><span style="width:auto;flex:1;text-align:left;color:'+(sn.folded[i]?'#667086':'var(--txt)')+'">'+p.name+' '+p.hole.map(mc).join('')+'</span><span style="width:auto">'+b2(sn.stacks[i]||0,r.bb)+(sn.bets[i]?' ('+b2(sn.bets[i],r.bb)+')':'')+'</span></div>'}).join('');
  h+='<div class="situ" style="margin:8px 0"><span>'+(a?r.players[a.seat].name+': '+a.type+(a.paid?' '+b2(a.paid,r.bb)+'bb':''):'Блайнды и анте внесены')+'</span></div>';
  if(last&&r.result)h+='<div class="fnote" style="margin-bottom:8px">'+r.result.pots.map(function(q){return q.winners.map(function(i){return r.players[i].name}).join(' + ')+' +'+b2(q.share,r.bb)+'bb'+(r.result.uncontested?'':' ('+r.result.scores[q.winners[0]].cat+')')}).join(' · ')+'</div>';
  h+='<div class="fset two"><button class="pin" id="hPrev">◀ Назад</button><button class="pin" id="hNext">Вперёд ▶</button></div></div>';hm.innerHTML=h;
}
Q('#pHist').onclick=function(){hOpen()};
hm.addEventListener('click',function(e){
  var t=e.target,o=t.closest('.opt');
  if(t===hm||t.id==='hX'){hm.classList.remove('on');return}
  if(t.id==='hB'){hOpen();return}
  if(o){var r=H.load().filter(function(x){return String(x.id)===o.dataset.id})[0];if(r){HS={r:r,R:H.replay(r),i:0};hDraw()}return}
  if(t.id==='hPrev'&&HS&&HS.i>0){HS.i--;hDraw()}
  if(t.id==='hNext'&&HS&&HS.i<HS.R.snaps.length-1){HS.i++;hDraw()}
  if(t.id==='hExp'){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([H.exportJSON()],{type:'application/json'}));a.download='poker-trainer-hands.json';document.body.appendChild(a);a.click();setTimeout(function(){a.remove()},500)}
  if(t.id==='hImp')Q('#hFile').click();
});
hm.addEventListener('change',function(e){if(e.target.id!=='hFile'||!e.target.files[0])return;var fr=new FileReader();fr.onload=function(){var r=H.importJSON(String(fr.result),null);hOpen(r.error?'ошибка: '+r.error:'импорт: +'+r.added+', пропущено '+r.skipped)};fr.readAsText(e.target.files[0])});
Q('#nav').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.v==='play'){if(!G)newGame();else loop()}else clearTimeout(tm)});
})();
