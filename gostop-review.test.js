// node gostop-review.test.js
// 정산 규칙이 코드와 맞는지, 음성으로 채운 칸이 손으로 누른 것과 같은 금액을 내는지 확인한다.
var fs = require('fs');
var V = require('./gostop-voice.js');
var html = fs.readFileSync(__dirname + '/index.html', 'utf8');
var a = html.indexOf('<script id="logic">'), b = html.indexOf('</script>', a);
var L = new Function(html.slice(a + '<script id="logic">'.length, b) + '\nreturn L;')();
function assert(c, m) { if (!c) throw new Error(m || 'fail'); }

function game(cap, n) {
  var names = ['세훈', '준석', '수현', '민수'].slice(0, n || 3);
  var g = L.newGame(names, 100000, 2000);
  g.tierOn = false;
  names.forEach(function (_, i) { L.charge(g, i, i + 1, cap); });
  return g;
}
function payOf(r, i) { return r.lines.filter(function (x) { return x.idx === i; })[0]; }

var g = game(100000);
var plain = L.calcRound(g, 0, { score: 5, go: 2, losers: [{ idx: 1 }, { idx: 2 }] });
assert(plain.lines[0].raw === 14000 && plain.lines[1].raw === 14000, '5점 2고는 7점x2000 ' + plain.lines[0].formula);
assert(L.goScore(5, 2).mul === 1 && L.goScore(5, 3).mul === 2 && L.goScore(3, 4).score === 7 && L.goScore(3, 4).mul === 4, '고 배수');

var pi = L.calcRound(g, 0, { score: 5, go: 2, losers: [{ idx: 1, pi: true }, { idx: 2, pi: true, gwang: true }] });
assert(payOf(pi, 1).raw === 28000 && payOf(pi, 2).raw === 56000, '피박 x2, 피박광박 x4 ' + payOf(pi, 2).formula);
var shake = L.calcRound(g, 0, { score: 5, go: 0, shake: 1, losers: [{ idx: 1 }] });
assert(payOf(shake, 1).raw === 20000, '흔들기 x2 ' + payOf(shake, 1).raw);
var meong = L.calcRound(g, 0, { score: 5, go: 0, losers: [{ idx: 1, meong: true }, { idx: 2 }] });
assert(payOf(meong, 1).raw === 20000 && payOf(meong, 2).raw === 20000, '멍박은 진 사람 전원');
var gb = L.calcRound(g, 0, { score: 5, go: 2, losers: [{ idx: 1, pi: true, gobak: true }, { idx: 2 }] });
assert(payOf(gb, 1).gobakSum === 28000 + 14000 && payOf(gb, 1).raw === 42000 && payOf(gb, 2).raw === 0, '고박 합산');

var cap = game(50000);
cap.players[1].bal = 80000;
var over = L.calcRound(cap, 0, { score: 28, go: 0, losers: [{ idx: 1 }] });
assert(payOf(over, 1).maximCap === 50000 && payOf(over, 1).pay === 50000, '시드 5만이면 56000도 5만 ' + payOf(over, 1).pay);
cap.players[1].bal = 40000;
var low = L.calcRound(cap, 0, { score: 28, go: 0, losers: [{ idx: 1 }] });
assert(payOf(low, 1).pay === 40000 && payOf(low, 1).capped, '잔액이 더 적으면 잔액');
var before = cap.players.map(function (p) { return p.bal; });
var copy = JSON.parse(JSON.stringify(cap));
L.applyRound(copy, low);
assert(copy.players[1].bal === before[1] - 40000, '반영 후 잔액');
assert(copy.players.reduce(function (s, p) { return s + p.bal; }, 0) === before.reduce(function (s, n) { return s + n; }, 0), '칩 합계 유지');

var side = game(50000);
side.players[1].bal = 56500;
var pk = L.pkMark(side, 0, 1);
assert(pk.ok && pk.rec.each === 6000 && side.players[1].bal === 50500, '첫뻑 3점x2000은 바로 6000');
var afterPk = L.calcRound(side, 0, { score: 28, go: 0, losers: [{ idx: 1 }, { idx: 2 }] });
L.applyRound(side, afterPk);
assert(side.players[1].bal === 500, '56500에서 첫뻑 6000과 맥심 50000이면 500 ' + side.players[1].bal);

var four = game(50000, 4);
assert(!L.roundPlayers(four, {}, {}).ok, '4명은 죽음이나 광팔이 없이 3명을 넘김');
L.setDead(four, 3, true);
var seated = L.simpleSeat(four, 0, false, four.deadPick, undefined);
assert(seated.dead[3] && L.roundPlayers(four, seated.rest, seated.dead).play.length === 3, '죽음 한 명이면 3명');

var ch = game(50000);
var rec = ch.chg.filter(function (c) { return c.i === 1; })[0];
assert(L.undoCharge(ch, rec.id).ok !== false && ch.players[1].bal === 0, '충전 되돌리기');

var saved = JSON.parse(JSON.stringify(game(50000)));
saved.players[1].bal = 80000;
var again = L.calcRound(saved, 0, { score: 28, go: 0, losers: [{ idx: 1 }] });
assert(payOf(again, 1).pay === 50000, '저장했다 불러도 첫 충전 한도');

var names = ['세훈', '준석', '수현'];
var said = V.parseVoiceScore('세훈 5점 2가자 준석 피박 수현 피박광박', names);
var voiced = L.calcRound(game(100000), said.winnerIndex, {
  score: said.score, go: said.go,
  losers: [1, 2].map(function (i) {
    var b = (said.baks || []).filter(function (x) { return x.idx === i; })[0] || {};
    return { idx: i, pi: !!b.pi, gwang: !!b.gwang, meong: !!b.meong, gobak: !!b.gobak };
  })
});
var manual = L.calcRound(game(100000), 0, { score: 5, go: 2, losers: [{ idx: 1, pi: true }, { idx: 2, pi: true, gwang: true }] });
assert(payOf(voiced, 1).pay === payOf(manual, 1).pay && payOf(voiced, 2).pay === payOf(manual, 2).pay, '음성과 손 입력이 같은 금액');

var jb = L.newGame(['수현', '준석', '세훈'], 100000, 2000);
[0, 1, 2].forEach(function (i) { L.charge(jb, i, i + 1, 100000); });
var jbr = L.calcRound(jb, 0, { score: 3, go: 0, losers: [{ idx: 1, gwang: true }, { idx: 2 }] });
assert(payOf(jbr, 1).pay === 12000 && payOf(jbr, 2).pay === 6000 && jbr.total === 18000, '수현 3점 광박 정산 ' + jbr.total);
var jbSay = V.suhyeonSay({
  played: true, won: true, score: 3, go: 0, ppp: jb.ppp, total: jbr.total,
  lines: jbr.lines.map(function (x) {
    return { name: jb.players[x.idx].name, score: x.score, mult: x.mult, pay: x.pay, raw: x.raw, parts: x.parts, maxim: !!x.maxim, maximCap: x.maximCap || 0, capped: !!x.capped };
  })
});
assert(jbSay === '수현 3점 났어요. 점당 2천 원. 준석은 광박이라 3점 곱하기 2배, 1만 2천 원. 세훈은 3점, 6천 원. 합쳐서 1만 8천 원 땄어요.', '발표 ' + jbSay);

var fee = L.newGame(['수현', '준석', '세훈', '미경'], 100000, 2000);
[0, 1, 2, 3].forEach(function (i) { L.charge(fee, i, i + 1, 100000); });
L.finishHand(fee, {});
fee.seonPick = 2;
assert(L.gwStep(fee, 1, 1).ok && L.gwStep(fee, 1, 1).ok, '준석 광팔이 2개');
var feeRound = L.calcRound(fee, 0, { score: 3, go: 0, losers: [{ idx: 2 }, { idx: 3 }] });
L.applyRound(fee, feeRound, 'note');
var feeHand = L.finishHand(fee, {});
assert(feeHand.nets[0].name === '수현' && feeHand.nets[0].amt === 8000, '수현 잔액 변화 8000 ' + feeHand.nets[0].amt);
var feeSides = V.suhyeonSides({ idx: 0, round: feeHand.n, names: fee.players.map(function (p) { return p.name; }), gws: fee.gws, pks: fee.pks, fines: fee.fines, fools: fee.fools });
assert(feeSides.length === 1 && feeSides[0].name === '준석' && feeSides[0].count === 2 && feeSides[0].amount === 4000 && feeSides[0].out, '광값 기록 ' + JSON.stringify(feeSides));
var feeSaid = V.suhyeonSay({
  played: true, won: true, score: 3, go: 0, ppp: fee.ppp, total: feeRound.total, net: feeHand.nets[0].amt,
  lines: feeRound.lines.map(function (x) { return { name: fee.players[x.idx].name, score: x.score, mult: x.mult, pay: x.pay, raw: x.raw, parts: x.parts }; }),
  sides: feeSides
});
assert(feeSaid.indexOf('점수로 두 명에게 1만 2천 원.') >= 0 && feeSaid.indexOf('준석 광팔이 2개로 4천 원 냈어요.') >= 0 && feeSaid.indexOf('그래서 최종 8천 원 땄어요.') >= 0, '발표 합계=잔액 ' + feeSaid);

console.log('ok gostop-review', '피박', payOf(pi, 1).pay, '피박광박', payOf(pi, 2).pay, '잔액500', side.players[1].bal);
