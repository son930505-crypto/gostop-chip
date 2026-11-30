// node seotda.test.js
var fs = require('fs');
var html = fs.readFileSync(__dirname + '/seotda.html', 'utf8');
var a = html.indexOf('<script>'), b = html.lastIndexOf('</script>');
var js = html.slice(a + 8, b).replace(/var CARDIMG=\{[\s\S]*?\};/, 'var CARDIMG={};');
js = js.replace(/\nload\(\);\nif\(S&&S\.players\)\{ showDash\(\); \} else \{ showStart\(false\); \}\n$/, '\n');
function box(){
  return {style:{}, className:'hide', innerHTML:'', textContent:'', value:'winner', checked:true,
    classList:{toggle:function(){}, add:function(){}, remove:function(){}, contains:function(){ return this._c; }, _c:true}};
}
var els = {};
global.alert = function(){};
global.confirm = function(){ return true; };
global.localStorage = { s:{}, getItem:function(k){ return this.s[k]||null; }, setItem:function(k,v){ this.s[k]=String(v); }, removeItem:function(k){ delete this.s[k]; } };
global.document = {
  getElementById:function(id){ if(!els[id]) els[id]=box(); return els[id]; },
  querySelectorAll:function(){ return []; },
  documentElement:{classList:{add:function(){}}, requestFullscreen:function(){}},
  addEventListener:function(){}
};
global.window = { scrollTo:function(){} };
eval(js);
function assert(c, m){ if(!c) throw new Error(m||'fail'); }
function chipSum(){
  var s=0; S.players.forEach(function(n){ s+=S.chips[n]||0; });
  if(S.bet) s+=S.bet.pot||0;
  return s;
}

// 족보·재경기
assert(evalHand(['3g','8g'],{tt:true,mid:true,sp:true}).name==='38광땡', '38광땡');
assert(evalHand(['1g','2y'],{tt:true,mid:true,sp:true}).name==='알리', '알리');
var tie=resolve([{id:'가',cards:['1g','2y']},{id:'나',cards:['1d','2d']}],{mid:true,sp:true,tt:true});
assert(tie.type==='tie' && tie.winners.length===2, '같은 알리 동점');
var gusa=resolve([{id:'가',cards:['4d','9d']},{id:'나',cards:['2y','7d']}],{mid:true,sp:true,tt:true});
assert(gusa.type==='replay', '구사 재경기 '+gusa.type);
var noGusa=resolve([{id:'가',cards:['4d','9d']},{id:'나',cards:['1y','1d']}],{mid:true,sp:true,tt:true});
assert(noGusa.type==='win' && noGusa.winners[0]==='나', '1땡이면 구사 무효');
var mung=resolve([{id:'가',cards:['4y','9y']},{id:'나',cards:['9y','9d']}],{mid:true,sp:true,tt:true,mungJang:false});
assert(mung.type==='replay', '9땡 이하 멍구사');
var jang=resolve([{id:'가',cards:['4y','9y']},{id:'나',cards:['10y','10d']}],{mid:true,sp:true,tt:true,mungJang:false});
assert(jang.type==='win' && jang.winners[0]==='나', '장땡은 멍구사 통과');

// 충전 한도: 자투리가 마지막 사람 몫보다 커도 손익 합은 그대로
function sumN(rows,key){return rows.reduce(function(s,r){return s+r[key];},0);}
var cap=capNets(['진','가','나','다'], {'진':-6,'가':14,'나':14,'다':11}, 10, 1);
assert(cap.rows[0].net===-10 && cap.rows[0].short===6, '시작 칩까지만 '+cap.rows[0].net);
assert(sumN(cap.rows,'net')===sumN(cap.rows,'raw'), '자투리도 합 유지 '+sumN(cap.rows,'net'));
var fair=capNets(['진','가'], {'진':0,'가':100}, 50, 1000);
assert(fair.rows[0].net===-50000 && fair.rows[1].net===50000, '둘이 정산');

// 정산 이체 합
var nets={}; fair.rows.forEach(function(r){nets[r.n]=r.net;});
var tr=settleTransfers(['진','가'], nets);
var moved=tr.reduce(function(s,t){return s+t.amt;},0);
assert(moved===50000 && tr[0].from==='진' && tr[0].to==='가', '이체 합 '+moved);

// 연타: 다이를 두 번 눌러도 한 판만 기록되고 칩 합은 그대로
draft.names=['가','나']; draft.type='t2all';
document.getElementById('o_tt').checked=true;
document.getElementById('o_mid').checked=true;
document.getElementById('o_sp').checked=true;
document.getElementById('o_mj').checked=false;
document.getElementById('seonRule').value='winner';
document.getElementById('firstSeon').value='가';
startGame();
assert(chipSum()===100, '시작 칩 합 '+chipSum());
var rounds0=S.rounds.length;
betDie();
assert(S.rounds.length===rounds0+1 && S.rounds[0].winner==='나', '한 번 다이로 한 판');
var after=chipSum();
betDie();
assert(S.rounds.length===rounds0+1 && chipSum()===after, '연타 다이는 다음 판을 안 접음 '+S.rounds.length+' '+chipSum());

// 승 기록 연타
tapUntil=0;
while(S.bet.phase!=='showdown'){ if(S.bet.current) betCheck(); else break; if(S.rounds.length>3) break; }
tapUntil=0;
var nBefore=S.rounds.length;
if(S.bet&&S.bet.phase==='showdown'){
  confirmWin(0);
  confirmWin(0);
  assert(S.rounds.length===nBefore+1, '승 기록 연타 '+S.rounds.length);
}

// 예전 저장: 필드가 없어도 대시보드가 열림
localStorage.setItem('seotda_v1', JSON.stringify({players:['가','나'], type:'nope'}));
load();
assert(S && S.type==='t3all' && Array.isArray(S.rounds) && S.opt && S.bet && S.seon==='가', '빠진 저장 복구 '+ (S&&S.type));
assert(chipSum()===100, '복구 후 칩 합 '+chipSum());

// 이름만 바꾼 참가자는 칩을 유지
S.bet=null; S.rounds=[{no:1,winner:'가',seonBefore:'가'}];
S.chips['가']=40; S.chips['나']=60;
draft.names=['가2','나']; draft.editing=true; draft.type=S.type;
document.getElementById('firstSeon').value='가2';
startGame();
assert(S.chips['가2']===39 && S.chips['나']===59, '이름 변경 칩 '+S.chips['가2']+'/'+S.chips['나']);

// 칩 스냅샷이 없는 옛 판 기록도 판돈을 승자에게서 되돌림
S.bet=null;
S.rounds.push({no:S.rounds.length+1, winner:'가2', pot:4, seonBefore:'나', t:1});
S.chips['가2']=44;
undo();
assert(S.chips['가2']===39, '옛 기록 되돌리기 '+S.chips['가2']);

// 사이드 판돈: 올인한 사람은 맞춘 금액만, 나머지는 남은 사람
var sideBet={pot:70,contrib:{'가':10,'나':30,'다':30},inPlay:{'가':true,'나':true,'다':true},allIn:{'가':true}};
var pots=sidePots(sideBet);
assert(pots.length===2 && pots[0].amount===30 && pots[1].amount===40, '메인 30 사이드 40 '+pots.map(function(p){return p.amount;}).join(','));
assert(pots[1].eligible.indexOf('가')<0 && pots[1].eligible.indexOf('나')>=0, '사이드는 맞춘 사람만');
S.players=['가','나','다']; S.seon='가'; S.rounds=[]; S.chips={'가':0,'나':20,'다':20}; S.opt={tt:true,mid:true,sp:true};
S.bet={pot:70,contrib:{'가':10,'나':30,'다':30},street:{'가':10,'나':30,'다':30},inPlay:{'가':true,'나':true,'다':true},allIn:{'가':true,'나':false,'다':false},acted:{},maxStreet:30,current:null,phase:'showdown',history:[],settled:false};
tapUntil=0;
record('가',null,'장땡',null,true);
assert(S.sideAsk && S.sideAsk.pending[0].amount===40, '사이드 선택');
pickSide(S.players.indexOf('나'));
assert(!S.sideAsk && S.rounds[0] && S.rounds[0].winner==='가' && S.rounds[0].payouts && S.rounds[0].payouts['가']===30 && S.rounds[0].payouts['나']===40, '가 30 나 40 '+JSON.stringify(S.rounds[0]&&S.rounds[0].payouts)+' ask '+!!S.sideAsk);
assert(chipSum()===110, '사이드 후 칩 합 '+chipSum());

// 칩 0: 다음 판에 못 들어오고, 혼자만 남으면 판을 열지 않음
S.chips={'가':0,'나':0,'다':8}; S.bet=null;
startHand();
assert(S.bet.phase==='wait' && S.bet.pot===0 && S.chips['다']===8, '혼자면 판을 안 염 '+S.bet.phase);
S.chips={'가':0,'나':12,'다':12};
startHand();
assert(S.bet.inPlay['가']===false && S.bet.inPlay['나']===true && S.bet.inPlay['다']===true && S.bet.phase==='betting', '0개는 불참');

console.log('ok seotda', chipSum());
