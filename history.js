/* Hand History: единый формат записи раздачи, безопасное хранилище, Replay (повтор через Poker Engine), экспорт/импорт JSON. */
(function(root){'use strict';var E=root.PT.Engine,KEY='pt_hands',CAP=300;
function vc(c){return Number.isInteger(c)&&c>=0&&c<52}
function validate(r){
  try{
    if(!r||typeof r.id!=='number'||!Number.isInteger(r.n)||r.n<2||r.n>10||!(r.bb>0)||!(r.sb>0)||!(r.ante>=0)||!Number.isInteger(r.button)||r.button<0||r.button>=r.n)return false;
    if(!Array.isArray(r.players)||r.players.length!==r.n||!Array.isArray(r.board)||r.board.length>5||!r.board.every(vc)||!Array.isArray(r.actions))return false;
    if(!r.players.every(function(p){return p&&Number.isInteger(p.start)&&p.start>0&&Array.isArray(p.hole)&&p.hole.length===2&&p.hole.every(vc)}))return false;
    if(!r.actions.every(function(a){return a&&Number.isInteger(a.seat)&&a.seat>=0&&a.seat<r.n&&typeof a.type==='string'}))return false;
    var R=r.result;if(!R||!Array.isArray(R.net)||R.net.length!==r.n||!Array.isArray(R.pots))return false;
    return R.net.reduce(function(a,b){return a+b},0)===0;
  }catch(e){return false}
}
function record(s,m){m=m||{};return{version:1,id:Date.now()*1000+Math.floor(Math.random()*1000),ts:new Date().toISOString(),mode:m.mode||'vsBots',n:s.n,sb:s.sb,bb:s.bb,ante:s.ante,button:s.button,diff:m.diff||null,hero:0,
  players:s.players.map(function(p,i){return{seat:i,name:(m.names&&m.names[i])||p.name,style:(m.styles&&m.styles[i])||null,pos:(m.pos&&m.pos[i])||'',start:p.start,hole:p.hole.slice()}}),
  board:s.board.slice(),actions:s.log.map(function(a){return{seat:a.seat,type:a.type,to:a.to,paid:a.paid,street:a.street,pot:a.pot}}),result:JSON.parse(JSON.stringify(s.result))}}
function replay(r){
  try{
    var ps=r.players.slice().sort(function(a,b){return a.seat-b.seat}),deck=[],used={},c;
    ps.forEach(function(p){p.hole.forEach(function(x){deck.push(x);used[x]=1})});r.board.forEach(function(x){deck.push(x);used[x]=1});
    for(c=0;c<52;c++)if(!used[c])deck.push(c);
    var s=E.createHand({players:ps.map(function(p){return{stack:p.start,name:p.name}}),sb:r.sb,bb:r.bb,ante:r.ante,button:r.button,deck:deck});
    var snap=function(a){return{street:s.street,board:s.board.slice(),pot:E.pot(s),stacks:s.players.map(function(p){return p.stack}),bets:s.players.map(function(p){return p.bet}),folded:s.players.map(function(p){return p.folded}),action:a?{seat:a.seat,type:a.type,paid:a.paid,to:a.to}:null}},snaps=[snap(null)];
    r.actions.forEach(function(a){E.act(s,a.type==='bet'||a.type==='raise'?{type:'raise',amount:a.to}:{type:a.type});snaps.push(snap(a))});
    var ok=s.done&&JSON.stringify(s.result.net)===JSON.stringify(r.result.net)&&s.board.length===r.board.length;
    return{ok:ok,error:ok?null:'итог повтора отличается от сохранённого',snaps:snaps,state:s};
  }catch(e){return{ok:false,error:String(e.message||e),snaps:[],state:null}}
}
function st(x){return x||root.localStorage}
function load(store){try{var a=JSON.parse(st(store).getItem(KEY)||'[]');return Array.isArray(a)?a.filter(validate):[]}catch(e){return[]}}
function write(a,store){
  for(var k=0;k<4;k++){try{st(store).setItem(KEY,JSON.stringify(a));return true}catch(e){a=a.slice(Math.ceil(a.length*.25))}}return false;
}
function add(r,store){if(!validate(r))return false;var a=load(store);if(a.some(function(x){return x.id===r.id}))return true;a.push(r);return write(a.slice(-CAP),store)}
function exportJSON(store){return JSON.stringify({app:'poker-trainer',version:1,hands:load(store)})}
function importJSON(text,store){
  var j;try{j=JSON.parse(text)}catch(e){return{added:0,skipped:0,error:'некорректный JSON'}}
  var list=Array.isArray(j)?j:(j&&Array.isArray(j.hands)?j.hands:null);if(!list)return{added:0,skipped:0,error:'нет списка раздач'};
  var a=load(store),have={},added=0,skipped=0;a.forEach(function(x){have[x.id]=1});
  list.forEach(function(r){if(validate(r)&&!have[r.id]){a.push(r);have[r.id]=1;added++}else skipped++});
  a.sort(function(x,y){return x.id-y.id});write(a.slice(-CAP),store);return{added:added,skipped:skipped};
}
root.PT.History={KEY:KEY,CAP:CAP,validate:validate,record:record,replay:replay,load:load,add:add,exportJSON:exportJSON,importJSON:importJSON};if(typeof module!=='undefined')module.exports=root.PT.History;
})(typeof window!=='undefined'?window:globalThis);
