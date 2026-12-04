// node gostop-voice.test.js
var V = require('./gostop-voice.js');
function assert(c, m) { if (!c) throw new Error(m || 'fail'); }
var names = ['철수', '영희', '민수'];

var a = V.parseVoiceScore('철수 승리 5점 2고 피박', names);
assert(a.winner === '철수' && a.winnerIndex === 0, '철수 승 ' + a.winner);
assert(a.score === 5 && a.go === 2 && a.pi, '5점 2고 피박 ' + JSON.stringify(a));

var b = V.parseVoiceScore('영희 7점 피박 광박', names);
assert(b.winner === '영희' && b.score === 7 && b.pi && b.gwang, '영희 7점 ' + JSON.stringify(b));

var c = V.parseVoiceScore('다섯 점 이고', names);
assert(c.score === 5 && c.go === 2, '다섯 점 이고 ' + c.score + ' ' + c.go);

var d = V.parseVoiceScore('민수 승리 쓰리고 칠점', names);
assert(d.winner === '민수' && d.go === 3 && d.score === 7, '쓰리고 칠점 ' + JSON.stringify(d));

var e = V.parseVoiceScore('철슈 승리 3점', names);
assert(e.winner === '철수', '비슷한 이름 ' + e.winner);

var f = V.parseVoiceScore('철수 흔들기 두 번 폭탄 한 번 고박', names);
assert(f.shake === 2 && f.bomb === 1 && f.gobak && f.winner === '철수', '흔들기 폭탄 ' + JSON.stringify(f));

var g = V.parseVoiceScore('영희 4점 총통 포기', names);
assert(g.giveup && g.score === 4 && g.winner === '영희', '총통 포기');

var h = V.parseVoiceScore('홍길동 승리 9점 우주박', names);
assert(h.winnerIndex < 0 && h.missed.length && h.score === 9, '모르는 이름과 말 ' + h.missed.join('|'));

var i = V.parseVoiceScore('열한 점 세고', names);
assert(i.score === 11 && i.go === 3, '열한 점 세고 ' + i.score + ' ' + i.go);

assert(V.koNumber('이십오') === 25 && V.koNumber('백이') === 102, '큰 수');

var seat = V.parseVoiceScore('1번 승리 다섯 점', ['철수', '영희']);
assert(seat.winner === '철수' && seat.winnerIndex === 0 && seat.score === 5, '1번 자리 ' + JSON.stringify(seat));
var seat2 = V.parseVoiceScore('2번 승리 7점', ['철수', '영희']);
assert(seat2.winner === '영희' && seat2.winnerIndex === 1 && seat2.score === 7, '2번 자리 ' + JSON.stringify(seat2));
var seat3 = V.parseVoiceScore('일번이 이겼어 3점', ['철수', '영희']);
assert(seat3.winnerIndex === 0 && seat3.score === 3, '일번 ' + JSON.stringify(seat3));
assert(V.matchPlayer('첫번째', ['철수', '영희']).index === 0, '첫번째');
assert(V.matchPlayer('이번', ['철수', '영희']).index === 1, '이번은 2번');
assert(V.parseVoiceScore('다섯 점 이고', names).winnerIndex < 0, '이고는 자리가 아님');

console.log('ok gostop-voice');
