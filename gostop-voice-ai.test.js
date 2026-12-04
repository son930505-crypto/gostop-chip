// node gostop-voice-ai.test.js
var V = require('./gostop-voice.js');
function assert(c, m) { if (!c) throw new Error(m || 'fail'); }
var names = ['철수', '영희'];

// '철수가 이고하고 피박 씌워서 다섯 점 났어' 를 Gemini가 이렇게 돌려줬다고 가정
var mock = {
  winner: '철수',
  score: 5,
  go: 2,
  shake: -1,
  bomb: -1,
  giveup: false,
  pi: true,
  gwang: false,
  meong: false,
  gobak: false,
  piWho: '영희',
  gwangWho: '',
  meongWho: '',
  gobakWho: '',
  unknown: []
};
var a = V.aiJsonToVoice(mock, names);
assert(a.winner === '철수' && a.winnerIndex === 0, '승자');
assert(a.score === 5 && a.go === 2 && a.shake === null && a.bomb === null, '점수 고 ' + a.score + ' ' + a.go);
assert(a.pi && a.bakWho.pi === 1 && !a.gwang && !a.gobak && !a.giveup, '피박 대상');
assert(a.applied.indexOf('점수 5') >= 0 && a.applied.indexOf('고 2') >= 0, '반영 문구');

var miss = V.aiJsonToVoice({ winner: '없는사람', score: 7, go: -1, pi: false, gwang: true, meong: false, gobak: false, unknown: ['우주박'] }, names);
assert(miss.winnerIndex < 0 && miss.score === 7 && miss.gwang && miss.missed.length >= 2, '빈 항목 ' + miss.missed.join('|'));

var num = V.aiJsonToVoice({ winner: '1번', score: 5, go: 2, pi: true, piWho: '2번', shake: -1, bomb: -1, unknown: [] }, ['철수', '영희']);
assert(num.winner === '철수' && num.winnerIndex === 0 && num.score === 5 && num.go === 2 && num.bakWho.pi === 1, '번호 호칭 ' + JSON.stringify(num));
var il = V.aiJsonToVoice({ winner: '일번', score: 4, go: -1, pi: false }, ['철수', '영희', '민수']);
assert(il.winnerIndex === 0 && il.score === 4, '일번 JSON');

var ui = V.aiJsonToVoice({ uiLabel: '점수', uiValue: 5, command: '', winner: '', score: -1, go: -1 }, names);
assert(ui.uiLabel === '점수' && ui.uiValue === 5 && !ui.itemKind, '화면 칸 JSON');
var mockYes = V.confirmDecision('그렇게 해 주세요', { ok: true, json: { intent: 'YES' } });
var mockNo = V.confirmDecision('그건 빼자', { ok: true, json: { intent: 'NO' } });
var mockAsk = V.confirmDecision('음', { ok: true, json: { intent: 'UNCLEAR' } });
assert(mockYes === 'yes' && mockNo === 'no' && mockAsk === 'unclear', '모의 Gemini 확인');

console.log('ok gostop-voice-ai');
