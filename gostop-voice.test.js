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

var wake = V.takeWake('점수반영, 1번이 이고 피박 다섯 점');
assert(wake.wake && !wake.wakeOnly, '호출어와 문장 ' + JSON.stringify(wake));
var wakeHand = V.parseVoiceScore(wake.command, ['철수', '영희']);
assert(wakeHand.winnerIndex === 0 && wakeHand.go === 2 && wakeHand.pi && wakeHand.score === 5, '호출어 뒤 판 ' + JSON.stringify(wakeHand));
var wakeSp = V.takeWake('점수 반영');
assert(wakeSp.wake && wakeSp.wakeOnly && wakeSp.command === '', '띄어쓴 호출어만 ' + JSON.stringify(wakeSp));
var wakeOnly = V.takeWake('점수반영');
assert(wakeOnly.wake && wakeOnly.wakeOnly, '붙여쓴 호출어만');
assert(!V.takeWake('1번 승리 다섯 점').wake, '호출어 없는 문장');
var wakeName = V.takeWake('점수 반영 철수 승리 5점');
assert(wakeName.wake && wakeName.command.indexOf('철수') === 0, '호출어 뒤 이름 ' + wakeName.command);
assert(V.parseVoiceScore(wakeName.command, names).winner === '철수' && V.parseVoiceScore(wakeName.command, names).score === 5, '호출어 뒤 점수');

['어 반영해', '반영해', '적용해', '응', '네', '네 반영해'].forEach(function (s) {
  assert(V.judgeVoiceConfirm(s) === 'yes', '긍정 ' + s + ' ' + V.judgeVoiceConfirm(s));
});
['아니', '아니요', '취소', '다시', '취소해줘'].forEach(function (s) {
  assert(V.judgeVoiceConfirm(s) === 'no', '부정 ' + s + ' ' + V.judgeVoiceConfirm(s));
});
assert(V.judgeVoiceConfirm('점수반영') === null, '호출어는 답이 아님');
assert(V.judgeVoiceConfirm('1번 다섯 점') === null, '점수 말은 답이 아님');
assert(V.judgeVoiceConfirm('어떻게') === null, '어 로 시작하는 다른 말');
assert(V.judgeVoiceConfirm('어') === 'yes' && V.judgeVoiceConfirm('응') === 'yes' && V.judgeVoiceConfirm('해') === 'yes', '짧은 긍정');
['그래', '적용해', '네', '예', '좋아', '오케이', '어 응 그래 반영해', '심판 응', '점수반영 해'].forEach(function (s) {
  assert(V.judgeVoiceConfirm(s) === 'yes', '긍정2 ' + s + ' ' + V.judgeVoiceConfirm(s));
});
['하지마', '취소해', '잠깐', '대기', '싫어', '아니 하지마 취소해 잠깐대기'].forEach(function (s) {
  assert(V.judgeVoiceConfirm(s) === 'no', '부정2 ' + s + ' ' + V.judgeVoiceConfirm(s));
});
assert(V.judgeVoiceConfirm('어 아니') === 'no' && V.judgeVoiceConfirm('응 취소') === 'no', '부정 우선');
['넨', '내', '예스', '웅', '엉', '그러자', '오케', '동', 'ok', '맞아', '맞아요', '반영', '고', '고고', 'ㄱㄱ', '가', '가자', '당연', '확인', '내에', '네네', '네에', '에', '예에', '대', '때', '심판 네', '음 네', '어 좋아'].forEach(function (s) {
  assert(V.judgeVoiceConfirm(s) === 'yes', '긍정 확장 ' + s + ' ' + V.judgeVoiceConfirm(s));
});
['노', '틀렸어', '아냐'].forEach(function (s) {
  assert(V.judgeVoiceConfirm(s) === 'no', '부정 확장 ' + s);
});
assert(V.judgeVoiceConfirm('미경 5점') === null && V.judgeVoiceConfirm('1번 다섯 점') === null, '이름과 점수는 수정');
assert(V.judgeVoiceConfirm('두가자') === null && V.judgeVoiceConfirm('2고') === null, '고 횟수는 긍정이 아님');
assert(V.judgeVoiceConfirm('어떻게') === null && V.judgeVoiceConfirm('하고') === null && V.judgeVoiceConfirm('미경에') === null, '붙은 한 글자는 긍정이 아님');
assert(V.confirmFromAlts(['글쎄', '네']) === 'yes', '후보 중 하나라도 긍정');
assert(V.confirmFromAlts(['아니', '취소']) === 'no', '후보가 부정이면 부정');
assert(V.confirmFromAlts(['미경 5점', '다섯 점']) === null, '후보가 수정 발화면 답이 아님');
assert(V.confirmDecision('미경 5점', { ok: true, json: { intent: 'YES' } }) === null, '이름과 점수는 긍정으로 바꾸지 않음');
var cf = V.voiceErrPayload({ kind: 'confirm', heard: '내에', alts: ['내에', '네'], judge: 'yes', screen: 's3', t: 9, version: '20261205f' });
assert(cf.kind === 'confirm' && cf.heard === '내에' && cf.alts.join('|') === '내에|네' && cf.judge === 'yes' && cf.screen === 's3' && cf.version === '20261205f' && cf.bal === undefined, '확인 기록 전송 본문');
var cfU = V.voiceErrPayload({ kind: 'confirm', heard: '흠', alts: ['흠'], screen: 's3', t: 10, version: '20261205f' });
assert(cfU.judge === 'unknown', '판정 없으면 unknown');
var cfTxt = V.voiceErrText([{ kind: 'confirm', heard: '흠', alts: ['흠', '에'], judge: 'unknown', screen: 's3', t: 10 }]);
assert(cfTxt.indexOf('확인 대답') >= 0 && cfTxt.indexOf('unknown') >= 0 && cfTxt.indexOf('흠') >= 0, '확인 기록 문구');
assert(V.isConfirmEcho('준석 광팔이 3개 반영할까요?', '준석 광팔이 3개 반영할까요?'), '질문 메아리');
assert(!V.isConfirmEcho('응', '준석 광팔이 3개 반영할까요?'), '응은 메아리 아님');
assert(!V.isConfirmEcho('반영해', '계산하기를 누를까요?'), '반영해는 메아리 아님');
assert(V.confirmEarPlan(true) === 'resume-wake' && V.confirmEarPlan(false) === 'start-confirm', '질문 후 듣기');
assert(V.parseVoiceButton('계산하기 눌러').kind === 'calc', '계산하기 눌러');
assert(V.parseVoiceButton('계산하기 해줘').kind === 'calc' && V.parseVoiceButton('계산해').kind === 'calc' && V.parseVoiceButton('정산해').kind === 'calc', '계산 말');
assert(V.parseVoiceButton('다음').kind === 'next', '다음');
assert(V.parseVoiceButton('되돌리기').kind === 'undo', '되돌리기');
assert(V.parseVoiceButton('판 시작').kind === 'start' && V.parseVoiceButton('다음 판').kind === 'start', '판 시작');
assert(V.parseVoiceButton('준석 죽음') === null, '죽음은 버튼 아님');
assert(V.parseVoiceCommand('계산하기 눌러', ['준석']) === null, '계산하기는 판 명령 아님');
var ui = [
  { label: '⛶ 전체화면', kind: 'button' },
  { label: '기록보기', kind: 'button' },
  { label: '새게임', kind: 'button' },
  { label: '계산하기', kind: 'button' },
  { label: '점수 (고 보너스 빼고)', kind: 'field' },
  { label: '고 몇 번?', kind: 'field' },
  { label: '피박', kind: 'check' },
  { label: '준석', kind: 'chip' }
];
assert(V.matchVoiceUi('전체화면', ui).index === 0, '전체화면');
assert(V.matchVoiceUi('기록 보기', ui).index === 1, '기록보기');
var sc = V.matchVoiceUi('점수 5점', ui);
assert(sc.index === 4 && sc.value === 5, '점수 칸 ' + JSON.stringify(sc));
var gof = V.matchVoiceUi('고 두 번', ui);
assert(gof.index === 5 && gof.value === 2, '고 칸 ' + JSON.stringify(gof));
assert(V.matchVoiceUi('피박 체크', ui).index === 6, '피박');
assert(V.matchVoiceUi('준석 선택', ui).index === 7, '준석');
assert(V.matchVoiceUi('없는버튼', ui).index === -1, '없음');
var amb = V.matchVoiceUi('보기', [{ label: '기록보기', kind: 'button' }, { label: '충전내역보기', kind: 'button' }]);
assert(amb.index === -1 && amb.ambiguous.length === 2, '애매 ' + JSON.stringify(amb));
assert(V.judgeVoiceConfirm('') === null, '빈 말');

var gaja3 = V.parseVoiceScore('철수 삼가자 다섯 점', names);
assert(gaja3.winner === '철수' && gaja3.go === 3 && gaja3.score === 5 && !gaja3.gobak, '삼가자 ' + JSON.stringify(gaja3));
var gaja2 = V.parseVoiceScore('영희 두가자 가자박 7점', names);
assert(gaja2.winner === '영희' && gaja2.go === 2 && gaja2.gobak && gaja2.score === 7, '두가자 가자박 ' + JSON.stringify(gaja2));
assert(V.parseVoiceScore('1번 네가자 다섯점', ['철수', '영희']).go === 4, '네가자');
assert(V.parseVoiceScore('한가자', names).go === 1 && V.parseVoiceScore('일가자', names).go === 1, '한가자 일가자');
assert(V.parseVoiceScore('이가자', names).go === 2 && V.parseVoiceScore('사가자', names).go === 4, '이가자 사가자');
assert(V.parseVoiceScore('다섯가자', names).go === 5 && V.parseVoiceScore('오가자', names).go === 5, '다섯가자 오가자');
assert(V.parseVoiceScore('3가자', names).go === 3, '숫자 가자');
var onlyBak = V.parseVoiceScore('가자박', names);
assert(onlyBak.gobak && onlyBak.go === null, '가자박은 고 횟수 아님 ' + JSON.stringify(onlyBak));
var mat = V.parseVoiceScore('맞가자 다섯 점', names);
assert(mat.score === 5 && mat.go === null && mat.gobak === false && mat.missed.join(' ').indexOf('맞가자') < 0, '맞가자 ' + mat.missed.join('|'));
assert(V.parseVoiceScore('다섯 점 이고', names).go === 2, '이고는 그대로');

var mis = V.parseVoiceScore('1번 2가자 3점 승리', ['1번', '2번', '3번', '4번']);
assert(mis.winnerIndex === 0 && mis.score === 3 && mis.go === 2, '1번이 승자 ' + JSON.stringify(mis));
assert(mis.winner === '1번' && mis.seatWinner, '앞자리 승자');
var mis2 = V.parseVoiceScore('1번 2가자 3점 승리', ['철수', '영희', '민수', '지영']);
assert(mis2.winnerIndex === 0 && mis2.score === 3 && mis2.go === 2, '이름과 번호 ' + JSON.stringify(mis2));
var mis3 = V.parseVoiceScore('1번 2고 3점 승리', ['1번', '2번', '3번', '4번']);
assert(mis3.winnerIndex === 0 && mis3.go === 2 && mis3.score === 3, '2고도 3번이 아님');
var deadOnly = V.parseVoiceScore('2번 죽음', ['철수', '영희', '민수', '지영']);
assert(deadOnly.deadIndexes.length === 1 && deadOnly.deadIndexes[0] === 1 && deadOnly.winnerIndex < 0, '2번 죽음 ' + JSON.stringify(deadOnly));
var deadWin = V.parseVoiceScore('1번 승리 2번 죽음 5점', ['1번', '2번', '3번', '4번']);
assert(deadWin.winnerIndex === 0 && deadWin.deadIndexes[0] === 1 && deadWin.score === 5, '승자와 죽음 ' + JSON.stringify(deadWin));

var names4 = ['1번', '2번', '3번', '4번'];
function cmd(s, names) {
  var c = V.parseVoiceCommand(s, names || names4);
  assert(c, '명령 없음 ' + s);
  return c;
}
var c1 = cmd('1번 첫뻑');
assert(c1.kind === 'cheot' && c1.whoIndex === 0, '첫뻑 앞 ' + JSON.stringify(c1));
var c2 = cmd('첫뻑 1번');
assert(c2.kind === 'cheot' && c2.whoIndex === 0, '첫뻑 뒤');
var c3 = cmd('2번 2연뻑');
assert(c3.kind === 'yeon2' && c3.whoIndex === 1, '2연뻑 ' + JSON.stringify(c3));
var c4 = cmd('최종3뻑 3번');
assert(c4.kind === 'final3' && c4.whoIndex === 2, '최종3뻑');
var c5 = cmd('벌금 2번 세번');
assert(c5.kind === 'fine' && c5.whoIndex === 1 && c5.count === 3, '벌금 세번 ' + JSON.stringify(c5));
var c6 = cmd('1번 벌금 두번');
assert(c6.kind === 'fine' && c6.whoIndex === 0 && c6.count === 2, '벌금 두번');
var c7 = cmd('멍청이 3번 두번');
assert(c7.kind === 'fool' && c7.whoIndex === 2 && c7.count === 2, '멍청이 ' + JSON.stringify(c7));
var c8 = cmd('광팔이죽음 4번');
assert(c8.kind === 'gpdead' && c8.whoIndex === 3, '광팔이죽음');
var gw = cmd('준석 광팔이 3개', ['영희', '준석']);
assert(gw.kind === 'gwang' && gw.whoIndex === 1 && gw.count === 3, '광팔이 3개 ' + JSON.stringify(gw));
var gw2 = cmd('광팔이 준석 두개', ['영희', '준석']);
assert(gw2.kind === 'gwang' && gw2.whoIndex === 1 && gw2.count === 2, '두개 ' + JSON.stringify(gw2));
var gw3 = cmd('1번 광 세개 팔아', names4);
assert(gw3.kind === 'gwang' && gw3.whoIndex === 0 && gw3.count === 3, '광 세개 팔아 ' + JSON.stringify(gw3));
var gw4 = cmd('준석 광 2개', ['영희', '준석']);
assert(gw4.kind === 'gwang' && gw4.whoIndex === 1 && gw4.count === 2, '광 2개');
assert(cmd('준석 광팔이 네개', ['준석']).count === 4, '네개');
assert(cmd('준석 광팔이 하나개', ['준석']).count === 1 || cmd('준석 광 한개', ['준석']).count === 1, '한개');
assert(cmd('준석 광팔이죽음', ['준석']).kind === 'gpdead', '죽음은 0개');
assert(cmd('준석 광팔이', ['준석']).kind === 'gwang' && cmd('준석 광팔이', ['준석']).count === 0, '개수 없음');
var aiGw = V.aiJsonToVoice({ command: 'gwang', commandWho: '준석', commandCount: 3, winner: '', score: -1, go: -1 }, ['영희', '준석']);
assert(aiGw.itemKind === 'gwang' && aiGw.itemWho === 1 && aiGw.itemCount === 3, 'AI 광 ' + JSON.stringify(aiGw));
var c9 = cmd('2번 죽음');
assert(c9.kind === 'dead' && c9.whoIndex === 1, '죽음');
var c10 = cmd('벌금 철수 세번', ['철수', '영희']);
assert(c10.kind === 'fine' && c10.whoIndex === 0 && c10.count === 3, '이름 벌금');
assert(V.parseVoiceCommand('1번 2가자 3점 승리', names4) === null, '점수 문장은 명령 아님');
var jun = ['준석', '영희'];
var j1 = cmd('준석 죽음', jun);
assert(j1.kind === 'dead' && j1.whoIndex === 0, '준석 죽음 ' + JSON.stringify(j1));
assert(cmd('준석이 죽음', jun).whoIndex === 0, '준석이');
assert(cmd('준석님 죽음', jun).whoIndex === 0, '준석님');
assert(cmd('준 석 죽음', jun).whoIndex === 0, '띄어쓴 이름');
assert(cmd('연뻑 준석', jun).kind === 'yeon2' && cmd('연뻑 준석', jun).whoIndex === 0, '연뻑');
assert(cmd('3뻑 1번', names4).kind === 'yeon3', '3뻑');
var sim = V.takeWake('심판');
assert(sim.wake && sim.wakeOnly, '심판만 ' + JSON.stringify(sim));
assert(V.takeWake('심판아').wakeOnly && V.takeWake('심판님').wakeOnly && V.takeWake('심 판').wake, '심판 변형');
var simCmd = V.takeWake('심판아 준석이 죽음');
assert(simCmd.wake && simCmd.command.indexOf('준석') >= 0, '심판 뒤 문장 ' + simCmd.command);
assert(V.parseVoiceCommand(simCmd.command, jun).kind === 'dead' && V.parseVoiceCommand(simCmd.command, jun).whoIndex === 0, '심판 뒤 죽음');
assert(V.takeWake('점수반영 1번 승리').wake && V.takeWake('점수반영 1번 승리').command.indexOf('1번') >= 0, '점수반영 유지');
assert(V.wakeGate('준석 죽음').act === 'silent', '호출어 없으면 침묵');
assert(V.wakeGate('환영해').act === 'arm', '환영해만이면 호출 대기');
var banYe = V.wakeGate('점수 반여 2번 3점 점 1번 4번 비박');
assert(banYe.act === 'speak' && banYe.text.indexOf('2번') === 0, '점수 반여 뒤 명령 ' + JSON.stringify(banYe));
var bareScore = V.wakeGate('1번 3점 승 3번 4번 피박');
assert(bareScore.act === 'speak' && bareScore.text.indexOf('1번 3점') === 0, '호출어 없는 점수 명령 ' + JSON.stringify(bareScore));
assert(V.wakeGate('1번 3점').act === 'silent', '점수만 있으면 명령 아님');
assert(V.wakeGate('준석 죽음', { deadStage: true, names: ['준석', '미경'] }).act === 'speak', '죽음 단계에서는 호출어 없이');
assert(V.wakeGate('준석 죽음', { names: ['준석'] }).act === 'silent', '점수 화면의 죽음은 호출어 필요');
['점수반형', '점수반연', '점수변영', '점수반엉', '점수 넣어', '반영해'].forEach(function (w) {
  var hw = V.takeWake(w + ' 1번 3점승');
  assert(hw.wake && hw.command.indexOf('1번') >= 0, '호출어 변형 ' + w + ' ' + JSON.stringify(hw));
});
var nearMiss = V.wakeGate('그냥 날씨 이야기');
assert(nearMiss.act === 'silent' && nearMiss.why && nearMiss.why.indexOf('거리') >= 0, '가까운 호출어 ' + nearMiss.why);
assert(V.wakeGate('계산하기 눌러').act === 'silent', '버튼도 호출어 없으면 침묵');
var g1 = V.wakeGate('심판 준석 죽음');
assert(g1.act === 'speak' && g1.text.indexOf('준석') >= 0 && g1.text.indexOf('죽음') >= 0, '같은 문장 ' + JSON.stringify(g1));
assert(V.wakeGate('점수반영 1번 벌금 두번').act === 'speak', '점수반영도 같은 길');
assert(V.wakeGate('심판').act === 'arm' && V.wakeGate('심판아').act === 'arm', '호출어만');
assert(V.wakeGate('준석 죽음', { hot: true }).act === 'speak', '호출어 다음 말');
assert(V.wakeGate('응', { confirming: true }).act === 'confirm', '확인창 대답은 호출어 없이');
['신판', '심반', '심팔', '시판', '심편', '심평', '심파나', '심 판'].forEach(function (w) {
  var hit = V.takeWake(w + ' 준석 죽음');
  assert(hit.wake && hit.command.indexOf('준석') >= 0, '호출어 비슷 ' + w + ' ' + JSON.stringify(hit));
});
var lateWake = V.takeWake('죽음 선택을 한 시간 끝나 심판 미경 첫');
assert(lateWake.wake && lateWake.command === '미경 첫', '가운데 심판 뒤만 명령 ' + JSON.stringify(lateWake));
assert(V.takeWake('끝나 심판').wakeOnly, '호출어로 끝나면 이어서 들음');
assert(!V.takeWake('준석 신판 죽음').wake, '비슷한 발음은 문장 가운데에서 호출 아님');
var altWake = V.wakeFromAlts(['오늘 날씨 좋다', '심팔 세훈 5점'], {});
assert(altWake.act === 'speak' && altWake.text.indexOf('세훈') >= 0, '다른 후보의 호출어 ' + JSON.stringify(altWake));
var miss1 = V.wakeMissAllow(0, 1000, '그냥 말');
var miss2 = V.wakeMissAllow(miss1.t, 2000, '또 말');
var miss3 = V.wakeMissAllow(miss1.t, 17000, '나중 말');
var missName = V.wakeMissAllow(miss1.t, 2000, '수현 왔다', { names: ['수현', '미경'] });
assert(miss1.ok && !miss2.ok && miss3.ok && missName.ok, '호출어 실패는 15초, 이름은 바로');
assert(!V.wakeMissAllow(0, 1000, '아').ok && !V.wakeMissAllow(0, 1000, '  ').ok, '두 글자 미만은 기록 안 함');
var piHear = V.parseVoiceScore('세훈 5점 준석 비박', ['세훈', '준석', '수현']);
assert(piHear.winner === '세훈' && piHear.score === 5 && piHear.baks.some(function (b) { return b.idx === 1 && b.pi; }), '비박 ' + JSON.stringify(piHear));
var goHear = V.parseVoiceScore('세훈 승일 가자', ['세훈', '준석']);
assert(goHear.winner === '세훈' && goHear.go === 1, '승일 가자 ' + JSON.stringify(goHear));
var cheon = V.parseVoiceCommand('체온 죽음', ['수현', '준석', '세훈', '미경']);
assert(cheon && cheon.kind === 'dead' && cheon.whoIndex === 2, '체온은 세훈 ' + JSON.stringify(cheon));
var midWake = V.parseVoiceScore('수연 칠점승 점수 반영 수현 7점승', ['수현', '준석', '세훈', '미경']);
assert(midWake.winner === '수현' && midWake.score === 7 && midWake.missed.join('|').indexOf('반영') < 0, '가운데 점수 반영 ' + JSON.stringify(midWake));
var wakeRow = V.addVoiceError([], { kind: 'wake-miss', heard: '그냥 떠든 말', alts: ['그냥 떠든 말', '그냥 떠듬'], screen: '메인', t: 9 });
assert(wakeRow.length === 1 && wakeRow[0].kind === 'wake-miss' && V.addVoiceError([], { kind: 'wake-miss', heard: ' ' }).length === 0, '호출어 실패 기록');
var wakeBody = V.voiceErrPayload(wakeRow[0], '20261205d');
assert(wakeBody.kind === 'wake-miss' && wakeBody.heard === '그냥 떠든 말' && wakeBody.alts.length === 2 && wakeBody.bal === undefined, '호출어 실패 본문');
assert(V.geminiModelMissing(503, '서버 오류') && V.geminiModelMissing(429, '') && V.geminiModelMissing(400, 'Request contains an invalid argument.') && V.geminiModelMissing(0, '시간 초과') && !V.geminiModelMissing(401, 'API key not valid'), '400·503은 다음 모델');
assert(V.geminiThinking('gemini-2.5-flash-lite').thinkingBudget === 0 && !V.geminiThinking('gemini-2.5-flash-lite').thinkingLevel, '2.5는 budget');
assert(V.geminiThinking('gemini-flash-latest').thinkingLevel === 'LOW' && V.geminiThinking('gemini-flash-latest').thinkingBudget === undefined, '최신 Flash는 LOW');
assert(V.geminiThinking('gemini-flash-lite-latest').thinkingLevel === 'MINIMAL', '라이트는 MINIMAL');
var names4 = ['수현', '준석', '세훈', '미경'];
['미경 첵보', '미경 척박', '미경 첫뻑', '미경 첫'].forEach(function (s) {
  var d = V.commandDecision(s, names4, [], { ok: true, json: { winner: '미경', score: 3, command: '' } });
  assert(d.source === 'rule' && d.action.type === 'item' && d.action.kind === 'cheot' && d.action.whoIndex === 3, '첫뻑 동작 ' + s + ' ' + JSON.stringify(d));
});
assert(V.parseVoiceCommand('세훈 연벅', names4).kind === 'yeon2' && V.parseVoiceCommand('준석 삼벅', names4).kind === 'yeon3', '연뻑 별칭');
var deadAi = V.commandDecision('미경 죽음', names4, [], { ok: true, json: { winner: '미경', score: 3, command: '' } });
assert(deadAi.source === 'rule' && deadAi.action.type === 'item' && deadAi.action.kind === 'dead' && deadAi.action.whoIndex === 3, '죽음은 승자가 아님 ' + JSON.stringify(deadAi));
['미경 죽었어', '미경 죽어', '미경 다이', '미경 빠짐'].forEach(function (s) {
  var d = V.commandDecision(s, names4, [], { ok: false });
  assert(d.action && d.action.kind === 'dead' && d.action.whoIndex === 3, '죽음 말 ' + s + ' ' + JSON.stringify(d));
});
var cheonDead = V.commandDecision('체온 죽음', names4, [], { ok: true, json: { winner: '미경', score: 1, command: '' } });
assert(cheonDead.action.kind === 'dead' && cheonDead.action.whoIndex === 2, '메인 체온 죽음 ' + JSON.stringify(cheonDead));
var mixed = V.commandDecision('미경 6점승 세훈 죽음', names4, [], { ok: true, json: { winner: '세훈', score: 6, command: '' } });
assert(mixed.action.type === 'hand' && mixed.action.parsed.winner === '미경' && mixed.action.parsed.score === 6 && mixed.action.parsed.deadIndexes.indexOf(2) >= 0, '승자와 죽음 구분 ' + JSON.stringify(mixed.action.parsed));
var onlyWin = V.aiJsonToVoice({ winner: '미경', score: -1, command: '' }, names4);
assert(onlyWin.winner === '미경' && onlyWin.missed.join('|').indexOf('승자 이름을 참가자와 맞추지 못했어요') < 0, '있는 이름은 승자 실패가 아님');
var wakeCmd = V.takeWake('죽음 선택을 한 시간 끝나 심판 미경 첫');
assert(wakeCmd.wake && wakeCmd.command === '미경 첫', '중간 심판 ' + JSON.stringify(wakeCmd));
var wakeCheot = V.commandDecision(wakeCmd.command, names4, [], { ok: false });
assert(wakeCheot.action.kind === 'cheot' && wakeCheot.action.whoIndex === 3, '미경 첫은 첫뻑 ' + JSON.stringify(wakeCheot));
var frontCheot = V.parseVoiceCommand('첫 미경', names4);
assert(!frontCheot || frontCheot.kind !== 'cheot', '앞의 첫은 첫뻑 아님 ' + JSON.stringify(frontCheot));
var dupA = V.addVoiceError([], { id: 'd1', t: 100, applied: false, screen: '메인', failed: true, heard: '같은말', summary: 'a' });
var dupB = V.addVoiceError(dupA, { id: 'd2', t: 100, applied: false, screen: '메인', failed: true, heard: '같은말', summary: 'a' });
assert(dupB.length === 1, '같은 시각·화면 기록은 한 번');
var handN = ['세훈', '준석', '수현', '민수'];
function bakOf(p, name) {
  var i = handN.indexOf(name);
  return (p.baks || []).filter(function (b) { return b.idx === i; })[0] || null;
}
var one = V.parseVoiceScore('세훈 5점 2가자 준석 피박 수현 피박광박', handN);
assert(one.winner === '세훈' && one.winnerIndex === 0 && one.score === 5 && one.go === 2, '한 문장 승자 점수 고 ' + JSON.stringify(one));
var jun = bakOf(one, '준석'), suh = bakOf(one, '수현');
assert(jun && jun.pi && !jun.gwang && suh && suh.pi && suh.gwang, '패자별 박 ' + JSON.stringify(one.baks));
var rev = V.parseVoiceScore('수현 피박광박 준석 피박 세훈 두가자 다섯 점', handN);
assert(rev.winner === '세훈' && rev.score === 5 && rev.go === 2 && bakOf(rev, '준석').pi && bakOf(rev, '수현').gwang, '어순 ' + JSON.stringify(rev.baks));
var part = V.parseVoiceScore('세훈 다섯 점', handN);
assert(part.winner === '세훈' && part.score === 5 && part.go === null && !(part.baks || []).length, '일부만');
var onlyGo = V.parseVoiceScore('한가자 세훈', handN);
assert(onlyGo.winner === '세훈' && onlyGo.go === 1 && onlyGo.score === null, '한가자만');
var unk = V.parseVoiceScore('세훈 5점 2가자 없는사람 피박', handN);
assert(unk.winner === '세훈' && unk.score === 5 && unk.missed.join('|').indexOf('없는 이름: 없는사람') >= 0, '없는 이름 ' + unk.missed.join('|'));
var meong = V.parseVoiceScore('세훈 5점 준석 멍텔 수현 고박', handN);
assert(bakOf(meong, '준석').meong && bakOf(meong, '수현').gobak && meong.winner === '세훈', '멍텔 고박');
var live = ['미경', '준석', '세훈', '수현'];
function liveBak(p, name) {
  var i = live.indexOf(name);
  return (p.baks || []).filter(function (b) { return b.idx === i; })[0] || null;
}
['미경4점 준석 세훈 피박', '미경사점 준석 세훈 피박', '미경 4점 준석이랑 세훈 피박', '미경4점 준석 세훈 둘다 피박'].forEach(function (s) {
  var p = V.parseVoiceScore(s, live);
  assert(p.winner === '미경' && p.winnerIndex === 0 && p.score === 4, '미경 4점 ' + s + ' ' + JSON.stringify(p));
  assert(liveBak(p, '준석') && liveBak(p, '준석').pi && !liveBak(p, '준석').gwang, '준석 피박 ' + s);
  assert(liveBak(p, '세훈') && liveBak(p, '세훈').pi && !liveBak(p, '세훈').gwang, '세훈 피박 ' + s);
  assert(p.missed.join('|').indexOf('없는 이름') < 0, '없는 이름 아님 ' + s + ' ' + p.missed.join('|'));
});
assert(V.matchPlayer('미경', live).index === 0 && V.parseVoiceScore('미경4점', live).winner === '미경', '미경 매칭');
var mix = V.parseVoiceScore('세훈6점 미경 피박 준석 피박광박', ['세훈', '미경', '준석']);
function mixBak(name) { var i = ['세훈', '미경', '준석'].indexOf(name); return (mix.baks || []).filter(function (b) { return b.idx === i; })[0]; }
assert(mix.winner === '세훈' && mix.score === 6 && mixBak('미경').pi && !mixBak('미경').gwang && mixBak('준석').pi && mixBak('준석').gwang, '세훈6점 미경 피박 준석 피박광박 ' + JSON.stringify(mix.baks));
var winSay = V.suhyeonSay({
  played: true, won: true, score: 3, go: 0, ppp: 2000, total: 18000,
  lines: [
    { name: '준석', score: 3, mult: 2, pay: 12000, raw: 12000, parts: ['광박 x2'] },
    { name: '세훈', score: 3, mult: 1, pay: 6000, raw: 6000, parts: [] }
  ]
});
assert(winSay === '수현 총3점으로 준석 광박으로. 총 +18,000원입니다.', '수현 3점 광박 ' + winSay);
assert(winSay.indexOf('6,000원') < 0 && winSay.indexOf('12,000원') < 0, '사람별 금액 없음');
var plain = V.suhyeonSay({
  played: true, won: true, score: 5, total: 20000, net: 20000,
  lines: [
    { name: '준석', score: 5, mult: 1, pay: 10000, raw: 10000, parts: [] },
    { name: '세훈', score: 5, mult: 1, pay: 10000, raw: 10000, parts: [] }
  ]
});
assert(plain === '수현 총5점으로. 총 +20,000원입니다.', '박 없으면 이름 생략 ' + plain);
var lossSay = V.suhyeonSay({
  played: true, won: false, winnerName: '세훈', score: 5, total: 20000, net: -20000,
  lines: [{ name: '수현', score: 5, mult: 2, pay: 20000, raw: 20000, parts: ['피박 x2'] }]
});
assert(lossSay === '수현 세훈 5점에 피박으로. 총 -20,000원입니다.', '수현 패 ' + lossSay);
var go1 = V.suhyeonSay({
  played: true, won: true, score: 9, go: 1, total: 60000, net: 60000,
  lines: [
    { name: '준석', score: 10, mult: 1, pay: 20000, raw: 20000, parts: [] },
    { name: '세훈', score: 10, mult: 1, pay: 20000, raw: 20000, parts: [] },
    { name: '미경', score: 10, mult: 1, pay: 20000, raw: 20000, parts: [] }
  ]
});
assert(go1 === '수현 총10점으로. 총 +60,000원입니다.', '9점 1가자 ' + go1);
var jb7 = V.suhyeonSay({
  played: true, won: true, score: 7, total: 42000, net: 38000,
  lines: [
    { name: '세훈', score: 7, mult: 1, pay: 14000, raw: 14000, parts: [] },
    { name: '미경', score: 7, mult: 2, pay: 28000, raw: 28000, parts: ['피박 x2'] }
  ],
  sides: [{ kind: 'gwang', name: '준석', count: 2, amount: 4000, out: true }]
});
assert(jb7 === '수현 총7점으로 미경 피박으로. 준석 광팔이 2개. 총 +38,000원입니다.', '7점 피박 광팔이 ' + jb7);
var bothBak = V.suhyeonSay({
  played: true, won: true, score: 5, total: 40000, net: 40000,
  lines: [
    { name: '준석', score: 5, mult: 2, pay: 20000, raw: 20000, parts: ['광박 x2'] },
    { name: '세훈', score: 5, mult: 2, pay: 20000, raw: 20000, parts: ['광박 x2'] }
  ]
});
assert(bothBak === '수현 총5점으로 준석 광박, 세훈 광박으로. 총 +40,000원입니다.', '광박 둘 ' + bothBak);
var members = ['수현', '준석', '세훈', '미경'];
assert(V.parseVoiceScore('수연 3점 세운 피박', members).winner === '수현', '수연→수현');
function memberBak(p, name) {
  var i = members.indexOf(name);
  var row = null;
  (p.baks || []).forEach(function (b) { if (b.idx === i) row = b; });
  return row;
}
['미경 3점승 세훈 피박', '미경 삼점승 세훈 피박', '미경 3점 승리 세훈 피박', '미경 3점으로 승 세훈 피박', '미경 3점승세훈 피박', '미경 3점승세운 피박', '미경 3점 승세훈 피박'].forEach(function (s) {
  var p = V.parseVoiceScore(s, members);
  var b = memberBak(p, '세훈');
  assert(p.winner === '미경' && p.score === 3 && b && b.pi && !b.gwang && !p.missed.length, '점승 ' + s + ' ' + JSON.stringify({ w: p.winner, score: p.score, b: b, missed: p.missed }));
});
['피바', '피빡', '피 박', '피박이'].forEach(function (w) {
  var p = V.parseVoiceScore('미경 3점승 세훈 ' + w, members);
  var b = memberBak(p, '세훈');
  assert(p.winner === '미경' && p.score === 3 && b && b.pi && !b.gwang && !p.missed.length, '피박 발음 ' + w + ' ' + JSON.stringify({ b: b, missed: p.missed }));
});
['광바', '광빡'].forEach(function (w) {
  var p = V.parseVoiceScore('미경 3점승 세훈 ' + w, members);
  var b = memberBak(p, '세훈');
  assert(p.winner === '미경' && p.score === 3 && b && b.gwang && !b.pi && !p.missed.length, '광박 발음 ' + w + ' ' + JSON.stringify({ b: b, missed: p.missed }));
});
var page = require('fs').readFileSync(require('path').join(__dirname, 'index.html'), 'utf8');
assert(page.indexOf('gostop-voice.js?v=20261205g') >= 0 && page.indexOf('name="gostop-build" content="20261205g"') >= 0 && page.indexOf("var APP_BUILD='20261205g'") >= 0, '음성 스크립트 버전');
assert(page.indexOf('화면을 한 번 눌러 마이크 켜기') >= 0 && page.indexOf('wakeQueryMic') >= 0 && page.indexOf('voiceErrSentOnce') >= 0, '마이크 배너와 중복 전송 방지');
assert(page.indexOf('maxAlternatives=5') >= 0 && page.indexOf("kind:'wake-miss'") >= 0 && page.indexOf('wakeScheduleRestart') >= 0 && page.indexOf('wakeRetryOnTap') >= 0, '호출어 후보·재시작');
assert(page.indexOf("GEMINI_MODEL='gemini-2.5-flash'") < 0 && page.indexOf('geminiRunModels') >= 0 && page.indexOf('gostop_gemini_model') >= 0, '모델은 후보를 순서대로');
assert(V.GEMINI_MODELS.join(',') === 'gemini-2.5-flash,gemini-2.5-flash-lite,gemini-flash-latest,gemini-flash-lite-latest', '모델 후보');
assert(V.geminiModelOrder('').join(',') === V.GEMINI_MODELS.join(','), '기억 없으면 기본 순서');
assert(V.geminiModelOrder('gemini-2.5-flash-lite').join(',') === 'gemini-2.5-flash-lite,gemini-2.5-flash,gemini-flash-latest,gemini-flash-lite-latest', '기억한 모델이 먼저');
assert(V.geminiModelMissing(404, '') && V.geminiModelMissing(400, 'This model models/gemini-2.5-flash is no longer available'), '없는 모델');
assert(!V.geminiModelMissing(401, 'API key not valid') && V.geminiModelMissing(429, 'quota') && V.geminiModelMissing(503, 'unavailable'), '키 오류만 멈추고 429·503은 다음 모델');
assert(page.indexOf('no-cache, no-store, must-revalidate') >= 0 && page.indexOf('function checkAppBuild') >= 0, '캐시 확인');
assert(page.indexOf("view==='s1'||view==='s2'||view==='s3'") >= 0 && page.indexOf("localStorage.setItem(KEY") >= 0, '점수 입력 중 새로고침 금지, 게임은 저장');
assert(V.matchPlayer('세운', members).index === 2 && V.matchPlayer('세후', members).index === 2, '세운·세후→세훈');
assert(V.matchPlayer('수헌', members).index === 0 && V.matchPlayer('준섭', members).index === 1 && V.matchPlayer('미경이', members).index === 3, '비슷한 발음');
assert(V.commandPrompt('수연 3점', members, []).indexOf('수연·수헌·수현이=수현') >= 0, '프롬프트 별칭');
var feeSay = V.suhyeonSay({
  played: true, won: true, score: 3, go: 0, ppp: 2000, total: 12000, net: 8000,
  lines: [
    { name: '세훈', score: 3, mult: 1, pay: 6000, raw: 6000, parts: [] },
    { name: '미경', score: 3, mult: 1, pay: 6000, raw: 6000, parts: [] }
  ],
  sides: [{ kind: 'gwang', name: '준석', count: 2, amount: 4000, out: true }]
});
assert(feeSay === '수현 총3점으로. 준석 광팔이 2개. 총 +8,000원입니다.', '광팔이 수수료 ' + feeSay);
var capSay = V.suhyeonSay({
  played: true, won: true, score: 28, total: 50000, net: 50000,
  lines: [{ name: '준석', score: 28, mult: 1, pay: 50000, raw: 50000, maxim: true, maximCap: 50000, parts: [] }]
});
assert(capSay === '수현 총28점으로. 총 +50,000원입니다.', '맥심은 이름 없이 합계만 ' + capSay);
assert(V.suhyeonSay({ played: false }) === '', '수현 없으면 침묵');
var bomb1 = V.parseVoiceScore('세훈 3점 폭탄', ['세훈', '준석', '미경']);
assert(bomb1.winner === '세훈' && bomb1.score === 3 && bomb1.bomb === 1 && bomb1.shake === null, '폭탄 한 번 ' + JSON.stringify(bomb1));
['세훈 3점 폭탄 2번', '세훈 3점 폭탄 두번', '세훈 3점 폭탄 두 번'].forEach(function (s) {
  var p = V.parseVoiceScore(s, ['세훈', '준석', '미경']);
  assert(p.winner === '세훈' && p.score === 3 && p.bomb === 2 && p.shake === null, '폭탄 횟수 ' + s + ' ' + JSON.stringify(p));
});
var aiBomb = V.commandDecision('세훈 3점 폭탄', ['세훈', '준석', '미경'], [], { ok: true, json: { winner: '세훈', score: 3, go: -1, shake: -1, bomb: -1 } });
assert(aiBomb.source === 'ai' && aiBomb.action.parsed.bomb === 1 && aiBomb.action.parsed.winner === '세훈', 'AI가 폭탄을 비우면 규칙');
assert(V.commandPrompt('미경4점 준석 세훈 피박', live, []).indexOf('미경4점') >= 0, '프롬프트에 붙은 점수');
var aiLos = V.aiJsonToVoice({ winner: '세훈', score: 5, go: 2, losers: [{ who: '준석', pi: true }, { who: '수현', pi: true, gwang: true }] }, handN);
assert(aiLos.winnerIndex === 0 && aiLos.score === 5 && aiLos.go === 2 && aiLos.baks.length === 2 && aiLos.baks[1].gwang, 'AI 패자 배열');
var aiMiss = V.aiJsonToVoice({ winner: '세훈', score: 5, go: 2, losers: [{ who: '없는사람', pi: true }] }, handN);
assert(aiMiss.missed.join('|').indexOf('없는 이름: 없는사람') >= 0 && !aiMiss.baks.length, 'AI 없는 이름');
var aiAmb = V.commandDecision('마음대로 말해', handN, [], { ok: true, json: { winner: '세훈', score: 5, go: 2, command: '' } });
assert(aiAmb.source === 'ai' && aiAmb.action.type === 'hand', 'AI 판');
var ruleHand = V.commandDecision('세훈 5점 2가자 준석 피박 수현 피박광박', handN, [], { ok: false });
assert(ruleHand.source === 'rule' && ruleHand.action.parsed.go === 2 && ruleHand.action.parsed.baks.length === 2, '규칙 폴백');
var aiItem = V.aiJsonToVoice({ command: 'fine', commandWho: '2번', commandCount: 3, winner: '', score: -1, go: -1 }, names4);
assert(aiItem.itemKind === 'fine' && aiItem.itemWho === 1 && aiItem.itemCount === 3, 'AI 벌금 ' + JSON.stringify(aiItem));

assert(V.judgeConfirmIntent({ intent: 'YES' }) === 'yes' && V.judgeConfirmIntent({ intent: 'no' }) === 'no' && V.judgeConfirmIntent({ intent: 'Unclear' }) === 'unclear', 'intent 대소문자');
assert(V.judgeConfirmIntent({ intent: 'MAYBE' }) === null && V.judgeConfirmIntent({}) === null, 'intent 없음');
assert(V.confirmDecision('그렇게 하자', { ok: true, json: { intent: 'YES' } }) === 'yes', '뜻으로 긍정');
assert(V.confirmDecision('글쎄요', { ok: true, json: { intent: 'UNCLEAR' } }) === 'unclear', '모르면 다시 물음');
assert(V.confirmDecision('응', { ok: true, json: { intent: 'UNCLEAR' } }) === 'yes', '응은 불명확보다 우선');
assert(V.confirmDecision('좋아', { ok: true, json: { intent: 'NO' } }) === 'yes', '분명한 긍정 단어가 우선');
assert(V.confirmDecision('글쎄', { ok: true, json: { intent: 'NO' } }) === 'no', '단어가 없으면 뜻');
assert(V.confirmDecision('어 응 그래 반영해', { ok: false }) === 'yes', '실패하면 긍정 단어');
assert(V.confirmDecision('아니 하지마 취소해 잠깐대기', { ok: false }) === 'no', '실패하면 부정 단어');
assert(V.confirmDecision('응 취소', { ok: false }) === 'no' && V.confirmDecision('어 아니', null) === 'no', '단어는 부정 우선');
assert(V.confirmDecision('글쎄', { ok: false }) === null, '단어도 없으면 보류');
var q = '준석 벌금 1회 반영할까요?';
var cq = V.confirmIntentPrompt(q, '그래 그렇게 해');
assert(cq.indexOf(q) >= 0 && cq.indexOf('그래 그렇게 해') >= 0 && cq.indexOf('UNCLEAR') >= 0, '확인 질문 전달');
assert(cq.indexOf('AIza') < 0, '확인 프롬프트에 키 없음');

var jun2 = ['준석', '영희'];
assert(V.parseVoiceCommand('준석이 이번 판은 쉬게 해줘', jun2) === null, '자유 문장은 규칙이 못 읽음');
var aiDead = V.commandDecision('준석이 이번 판은 쉬게 해줘', jun2, [], { ok: true, json: { command: 'dead', commandWho: '준석', commandCount: 1, winner: '', score: -1, go: -1 } });
assert(aiDead.source === 'ai' && aiDead.action.type === 'item' && aiDead.action.kind === 'dead' && aiDead.action.whoIndex === 0, 'Gemini 죽음 ' + JSON.stringify(aiDead));
var aiGw = V.commandDecision('광 좀 세 장 팔아 준석이', jun2, [], { ok: true, json: { command: 'gwang', commandWho: '준석', commandCount: 3, score: -1, go: -1 } });
assert(aiGw.source === 'ai' && aiGw.action.kind === 'gwang' && aiGw.action.count === 3, 'Gemini 광 ' + JSON.stringify(aiGw));
var aiPk = V.commandDecision('첫 뻑 먹어', jun2, [], { ok: true, json: { command: 'cheot', commandWho: '영희', score: -1, go: -1 } });
assert(aiPk.source === 'ai' && aiPk.action.kind === 'cheot' && aiPk.action.whoIndex === 1, 'Gemini 뻑');
var aiFool = V.commandDecision('멍청이 물려', jun2, [], { ok: true, json: { command: 'fool', commandWho: '준석', commandCount: 2, score: -1, go: -1 } });
assert(aiFool.source === 'ai' && aiFool.action.kind === 'fool' && aiFool.action.count === 2, 'Gemini 멍청이');
var prefer = V.commandDecision('준석 죽음', jun2, [], { ok: true, json: { command: 'fine', commandWho: '준석', commandCount: 2, score: -1, go: -1 } });
assert(prefer.source === 'rule' && prefer.action.kind === 'dead' && prefer.action.whoIndex === 0, '죽음 문장은 벌금으로 안 바뀜 ' + JSON.stringify(prefer));
var fell = V.commandDecision('준석 죽음', jun2, [], { ok: false });
assert(fell.source === 'rule' && fell.action.kind === 'dead' && fell.action.whoIndex === 0, '실패하면 규칙');
var emptyAi = V.commandDecision('준석 죽음', jun2, [], { ok: true, json: { command: '', winner: '', score: -1, go: -1 } });
assert(emptyAi.source === 'rule' && emptyAi.action.kind === 'dead', '빈 응답은 규칙');
var aiUi = V.commandDecision('점수 올려', jun2, [{ label: '점수', kind: 'field' }], { ok: true, json: { uiLabel: '점수', uiValue: 5, command: '', winner: '', score: -1, go: -1 } });
assert(aiUi.source === 'ai' && aiUi.action.type === 'ui' && aiUi.action.value === 5 && aiUi.action.label === '점수', '화면 칸 ' + JSON.stringify(aiUi));
var aiHand = V.commandDecision('철수가 이겼어', ['철수', '영희'], [], { ok: true, json: { winner: '철수', score: 5, go: 2, command: '' } });
assert(aiHand.source === 'ai' && aiHand.action.type === 'hand' && aiHand.action.parsed.winnerIndex === 0 && aiHand.action.parsed.score === 5 && aiHand.action.parsed.go === 2, '판 문장');
var prompt = V.commandPrompt('준석이 쉬게 해줘', jun2, ['점수', '계산하기']);
assert(prompt.indexOf('준석이 쉬게 해줘') >= 0 && prompt.indexOf('점수') >= 0 && prompt.indexOf('계산하기') >= 0 && prompt.indexOf('uiLabel') >= 0, '화면에 보이는 글자를 프롬프트에');
assert(prompt.indexOf('AIza') < 0, '명령 프롬프트에 키 없음');

assert(V.VOICE_ERR_KEY === 'gostop_voice_err_v1' && V.VOICE_ERR_KEY !== 'gostop_chip_v2' && V.VOICE_ERR_MAX === 300, '오류 기록 키');
assert(String(V.addVoiceError).indexOf('fetch') < 0 && String(V.addVoiceError).indexOf('http') < 0, '오류 기록은 보내지 않음');
assert(V.addVoiceError([], { id: 'ok', heard: '세훈 5점', summary: '점수', applied: true }).length === 0, '정상 반영은 안 남김');
var verrMiss = V.addVoiceError([], {
  id: 'm', t: 1000, heard: '미경 3점', alts: ['미경 3점', '미경 삼점'],
  summary: '점수 · 승자 미경 · 3점', missed: ['없는 이름: 세훈'], unknown: ['세훈'],
  screen: '점수 입력', command: '점수', applied: false
});
assert(verrMiss.length === 1 && verrMiss[0].unknown[0] === '세훈' && verrMiss[0].alts.join('|') === '미경 3점|미경 삼점', '못 알아들은 말 ' + JSON.stringify(verrMiss));
var verrAmb = V.addVoiceError(verrMiss, { id: 'a', t: 2000, heard: '계산', ambiguous: ['계산하기', '계산 취소'], failed: true, screen: '메인', command: '버튼', applied: false });
assert(verrAmb.length === 2 && verrAmb[0].id === 'a' && verrAmb[0].ambiguous.length === 2, '애매하면 최신순');
var verrCancel = V.addVoiceError([], { id: 'k', t: 3000, heard: '세훈 5점', alts: ['세훈 5점', '세훈 오점'], cancel: true, applied: false, screen: '결과 확인', command: '점수' });
assert(verrCancel.length === 1 && verrCancel[0].cancel && !verrCancel[0].applied, '확인 취소');
var verrEdit = V.addVoiceError(verrCancel, { id: 'k', t: 9000, heard: '세훈 5점', alts: ['세훈 5점', '세훈 오점'], cancel: true, edited: true, applied: true, summary: '점수 · 7점', screen: '결과 확인', command: '점수' });
assert(verrEdit.length === 1 && verrEdit[0].applied && verrEdit[0].edited && verrEdit[0].cancel && verrEdit[0].t === 3000, '수정 후 반영은 같은 기록');
var verrCap = [], vi;
for (vi = 0; vi < 305; vi++) verrCap = V.addVoiceError(verrCap, { id: 'n' + vi, t: vi, failed: true, heard: '말' + vi, summary: '실패' });
assert(verrCap.length === 300 && verrCap[0].heard === '말304' && verrCap[299].heard === '말5', '최대 300');
var verrText = V.voiceErrText(verrMiss);
assert(verrText.indexOf('미경 3점') >= 0 && verrText.indexOf('미경 삼점') >= 0 && verrText.indexOf('없는 이름: 세훈') >= 0 && verrText.indexOf('반영 안 됨') >= 0 && verrText.indexOf('점수 입력') >= 0, '복사 텍스트 ' + verrText);
var verrUnk = V.parseVoiceScore('세훈 5점 없는사람 피박', ['세훈', '준석']);
assert(verrUnk.unknown && verrUnk.unknown.indexOf('없는사람') >= 0, 'unknown ' + JSON.stringify(verrUnk.unknown));
var verrPage = require('fs').readFileSync(require('path').join(__dirname, 'index.html'), 'utf8');
assert(verrPage.indexOf('id="verrbtn"') >= 0 && verrPage.indexOf('음성인식 오류기록') >= 0, '탭');
assert(verrPage.indexOf("kind:'confirm'") >= 0 && verrPage.indexOf('voiceConfirmListen()') >= 0, '확인 대답 기록과 재시작');
assert(verrPage.indexOf('전체 복사') >= 0 && verrPage.indexOf('navigator.share') >= 0 && verrPage.indexOf('기록 지우기') >= 0 && verrPage.indexOf("confirm('음성인식 오류기록을 모두 지울까요?')") >= 0, '복사·지우기');
assert(verrPage.indexOf('gostop_voice_err_v1') >= 0 && verrPage.indexOf('GostopVoice.addVoiceError') >= 0, '저장은 추가 함수만');
var verrBody = V.voiceErrPayload({
  id: 'x', heard: '미경 3점', alts: ['미경 3점', '미경 삼점'], summary: '점수 · 승자 미경',
  missed: ['없는 이름'], unknown: ['세훈'], ambiguous: ['계산하기'], screen: '점수 입력', t: 1000, applied: false,
  command: '점수', cancel: true, bal: 56000, pay: 12000, amount: 4000, money: '12,000원'
}, '20261204a');
assert(Object.keys(verrBody).sort().join(',') === 'alts,ambiguous,applied,heard,missed,screen,summary,t,unknown,version', Object.keys(verrBody).join(','));
assert(verrBody.version === '20261204a' && verrBody.applied === false && verrBody.heard === '미경 3점', '전송 본문');
assert(JSON.stringify(verrBody).indexOf('56000') < 0 && JSON.stringify(verrBody).indexOf('12000') < 0 && JSON.stringify(verrBody).indexOf('원') < 0 && verrBody.bal === undefined, '금액 없음');
var verrSent = V.addVoiceError([], { id: 's', t: 1, failed: true, heard: 'a', summary: '실패', screen: '메인' });
assert(verrSent[0].sent === false, '새 기록은 미전송');
verrSent[0].sent = true;
var verrSame = V.addVoiceError(verrSent, { id: 's', t: 1, failed: true, heard: 'a', summary: '실패', screen: '메인' });
assert(verrSame[0].sent === true, '같은 내용이면 전송 표시 유지');
var verrAgain = V.addVoiceError(verrSame, { id: 's', t: 1, failed: true, heard: 'a', summary: '실패', screen: '메인', applied: true, edited: true });
assert(verrAgain[0].sent === false && verrAgain[0].applied === true, '바뀌면 다시 미전송');
assert(V.VOICE_ERR_URL === 'https://ntfy.sh/gostop-voicelog-d2190cb839099977', '전송 주소');
assert(verrPage.indexOf("fetch('https://ntfy.sh/gostop-voicelog-d2190cb839099977', {method:'POST', body:body})") >= 0, '헤더 없이 POST');
assert(verrPage.indexOf('자동 전송') >= 0 && verrPage.indexOf('미전송') >= 0 && verrPage.indexOf("!=='0'") >= 0, '전송 토글 기본 켜짐');

var annSay = '수현 총5점으로. 총 +20,000원입니다.';
var ann = V.addVoiceError([], { kind: 'announce', text: annSay, heard: '미경 3점승 세훈 피박', screen: '결과 확인', t: 50, version: '20261205b' });
assert(ann.length === 1 && ann[0].kind === 'announce' && ann[0].text === annSay && ann[0].heard === '미경 3점승 세훈 피박' && ann[0].sent === false, '결과알림 저장');
assert(V.addVoiceError([], { kind: 'announce', text: '  ' }).length === 0, '빈 결과알림은 안 남김');
var annBody = V.voiceErrPayload(ann[0], '20261205b');
assert(annBody.kind === 'announce' && annBody.text === annSay && annBody.heard === ann[0].heard && annBody.screen === '결과 확인' && annBody.t === 50 && annBody.version === '20261205b' && annBody.voice === '', '결과알림 전송 본문');
assert(annBody.bal === undefined && annBody.pay === undefined && annBody.amount === undefined && Object.keys(annBody).sort().join(',') === 'heard,kind,screen,t,text,version,voice', '결과알림에 잔액 필드 없음');
var annVoice = V.voiceErrPayload({ kind: 'announce', text: annSay, heard: '네', screen: '결과 확인', t: 51, version: '20261205f', voice: 'Google 한국의' });
assert(annVoice.voice === 'Google 한국의' && annVoice.version === '20261205f', '결과알림에 고른 음성');
assert(V.voiceErrText([{ kind: 'announce', text: annSay, heard: '네', voice: 'Google 한국의', screen: '결과 확인', t: 51 }]).indexOf('Google 한국의') >= 0, '복사문에 음성 이름');
assert(V.TTS_RATE === 1.25 && V.TTS_PITCH === 0.95, '말하기 속도 1.25, 피치 0.95');
function ttsVoice(name, uri, lang, local) { return { name: name, voiceURI: uri, lang: lang, localService: local }; }
var ttsVoices = [
  ttsVoice('영어', 'en-US', 'en-US', true),
  ttsVoice('Yuna', 'com.apple.voice.compact.ko-KR.Yuna', 'ko-KR', true),
  ttsVoice('Microsoft SunHi Online (Natural) - Korean (Korea)', 'Microsoft SunHi Online (Natural) - Korean (Korea)', 'ko-KR', false),
  ttsVoice('한국어 남', 'ko-kr-x-ism-local', 'ko-KR', true),
  ttsVoice('한국어 4', 'ko-KR-x-kod-local', 'ko-KR', true),
  ttsVoice('한국어 3', 'ko-kr-x-koc-local', 'ko-KR', true),
  ttsVoice('한국어 2', 'ko-kr-x-kob-local', 'ko-KR', true),
  ttsVoice('Google 한국의', 'Google 한국의', 'ko-KR', false)
];
var ttsPlan = V.ttsSpeakPlan(ttsVoices);
assert(ttsPlan.rate === 1.25 && ttsPlan.pitch === 0.95 && ttsPlan.lang === 'ko-KR' && ttsPlan.voiceName === 'Google 한국의', '네트워크 한국어가 우선 ' + ttsPlan.voiceName);
assert(V.pickTtsVoice(ttsVoices.slice(0, 7)).voiceURI === 'ko-kr-x-kob-local', 'kob가 koc·kod·SunHi·Yuna보다 앞');
assert(V.pickTtsVoice([ttsVoices[5], ttsVoices[4], ttsVoices[3]]).voiceURI === 'ko-kr-x-koc-local', 'koc가 kod보다 앞');
assert(V.pickTtsVoice([ttsVoices[4], ttsVoices[2]]).voiceURI === 'ko-KR-x-kod-local', 'kod가 SunHi보다 앞');
assert(V.pickTtsVoice([ttsVoices[1], ttsVoices[2]]).name.indexOf('SunHi') >= 0, 'SunHi가 Yuna보다 앞');
assert(V.pickTtsVoice([ttsVoices[1]]) && V.pickTtsVoice([ttsVoices[1]]).name === 'Yuna', 'Yuna');
assert(V.pickTtsVoice([ttsVoices[3], ttsVoices[0]]) === null && V.ttsSpeakPlan([ttsVoices[3]]).voice === null && V.ttsSpeakPlan([]).voiceName === '' && V.ttsSpeakPlan([]).rate === 1.25, '목록에 없으면 기본 목소리');
var kobNet = ttsVoice('한국어 2 네트워크', 'ko-kr-x-kob-network', 'ko-KR', false);
assert(V.pickTtsVoice([ttsVoice('한국어 2', 'ko-kr-x-kob-local', 'ko-KR', true), kobNet]) === kobNet, '같은 계열이면 네트워크');
assert(verrPage.indexOf("speechSynthesis.addEventListener('voiceschanged', voiceTtsRefresh)") >= 0 && verrPage.indexOf('u.rate=plan.rate') >= 0 && verrPage.indexOf('u.pitch=plan.pitch') >= 0, '목소리 갱신과 재생 속도');
assert(V.handHasDeadStep(4) && V.handHasDeadStep(5) && !V.handHasDeadStep(3) && !V.handHasDeadStep(2), '4명 이상만 죽음 단계');
var ear = { manual: false, active: false };
ear = V.wakeWindow(ear, 'hand-open', 4);
assert(!ear.active && !ear.manual && ear.idle && ear.deadStep, '4명 새 판은 듣기 꺼짐');
ear = V.wakeWindow(ear, 'dead-open', 4);
assert(ear.active && !ear.idle, '죽음 선택이 열리면 듣기');
ear = V.wakeWindow({ manual: true, active: true }, 'hand-done', 4);
assert(!ear.active && !ear.manual && ear.idle, '점수 반영이 끝나면 수동도 꺼짐');
ear = V.wakeWindow({ manual: false, active: false }, 'score-open', 4);
assert(ear.active, '판 끝 화면에서도 듣기');
ear = V.wakeWindow({ manual: false, active: true }, 'hand-done', 3);
assert(ear.active && !ear.deadStep, '3명은 그 판 첫 화면에서 듣기');
ear = V.wakeWindow({ manual: false, active: false }, 'hand-open', 2);
assert(ear.active, '2명도 첫 화면에서 듣기');
ear = V.wakeWindow({ manual: false, active: false }, 'manual-on', 4);
assert(ear.manual && ear.active, '수동으로 켜면 대기 중에도 듣기');
ear = V.wakeWindow(ear, 'manual-off', 4);
assert(!ear.manual && !ear.active, '수동으로 끄면 바로 멈춤');
ear = V.wakeWindow({ manual: false, active: false, scoring: false, deadChosen: false }, 'boot', 4);
assert(!ear.active, '새로고침 후 4명 메인은 대기');
ear = V.wakeWindow({ scoring: true }, 'boot', 4);
assert(ear.active && !ear.manual, '점수 화면으로 열리면 듣기');
ear = V.wakeWindow({ deadChosen: true }, 'boot', 4);
assert(ear.active, '죽음을 이미 골랐으면 듣기 유지');
ear = V.wakeWindow({}, 'boot', 3);
assert(ear.active, '3명으로 열리면 첫 화면에서 듣기');
assert(verrPage.indexOf('대기 중 · 죽음 선택부터 듣기') >= 0 && verrPage.indexOf("wakeEngage('dead-open', true)") >= 0 && verrPage.indexOf("wakeEngage('score-open', true)") >= 0 && verrPage.indexOf("wakeEngage('hand-done', false)") >= 0 && verrPage.indexOf('if(!wakeActive && !wakeManual) return;') >= 0 && verrPage.indexOf('if(wakeRec||!wakeWant()) return;') >= 0, '대기 표시와 재시작 차단');
assert(V.voiceErrText(ann).indexOf('결과알림') >= 0 && V.voiceErrText(ann).indexOf(annSay) >= 0, '복사문에 결과알림');
assert(verrPage.indexOf('voiceLogAnnounce') >= 0 && verrPage.indexOf('verrannlab') >= 0 && verrPage.indexOf('결과알림') >= 0, '탭에 결과알림');
function geminiMiss(){ var e = new Error('gemini'); e.modelMissing = true; return Promise.reject(e); }
var geminiTried = [], geminiRemembered = '';
V.geminiRunModels({
  budgetMs: 12000,
  now: function () { return 0; },
  call: function (model) {
    geminiTried.push(model);
    if (model === 'gemini-flash-latest') return geminiMiss();
    return Promise.resolve({ ok: model });
  },
  remember: function (model) { geminiRemembered = model; }
}).then(function (json) {
  assert(geminiTried[0] === 'gemini-2.5-flash' && geminiRemembered === 'gemini-2.5-flash' && json.ok === geminiRemembered, '첫 Flash가 되면 그것 ' + geminiTried.join(','));
  return V.geminiRunModels({
    saved: 'gemini-flash-lite-latest',
    budgetMs: 12000,
    now: function () { return 0; },
    call: function () { var e = new Error('gemini'); e.reason = '키가 잘못됨'; return Promise.reject(e); }
  });
}).then(function () { throw new Error('키 오류인데 통과'); }, function (e) {
  assert(e.reason === '키가 잘못됨', '키 오류는 중단 ' + (e && e.reason));
  var clock = 0;
  return V.geminiRunModels({
    budgetMs: 3000,
    minLeft: 800,
    now: function () { return clock; },
    call: function () { clock = 2500; return geminiMiss(); }
  });
}).then(function () { throw new Error('시간 초과인데 통과'); }, function (e) {
  assert(String(e.reason || '').indexOf('시간 초과') === 0, '예산이 없으면 다음 모델 안 함 ' + (e && e.reason));
  return V.geminiRunModels({
    models: ['a', 'b'],
    budgetMs: 5000,
    now: function () { return 0; },
    call: function () { return geminiMiss(); }
  });
}).then(function () { throw new Error('전부 실패인데 통과'); }, function (e) {
  assert(String(e.reason || '').indexOf('모델을 쓸 수 없어요') === 0 && e.reason.indexOf('a ') >= 0 && e.reason.indexOf('b ') >= 0 && e.tried && e.tried.length === 2, '후보가 모두 없으면 시도한 모델 ' + (e && e.reason));
  var remembered503 = '';
  var tried503 = [];
  return V.geminiRunModels({
    saved: 'gemini-flash-latest',
    budgetMs: 12000,
    now: function () { return 0; },
    call: function (model) {
      tried503.push(model);
      if (model === 'gemini-flash-latest') { var err = new Error('gemini'); err.reason = '서버 오류 503'; err.retry = true; return Promise.reject(err); }
      return Promise.resolve({ ok: model });
    },
    remember: function (model) { remembered503 = model; }
  }).then(function () {
    var order503 = V.geminiModelOrder('gemini-flash-latest');
    assert(tried503[0] === 'gemini-flash-latest' && remembered503 === order503[1], '503은 기억하지 않고 다음 모델 ' + tried503.join(',') + ' ' + remembered503);
    var listed = V.geminiFlashNames([
      { name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
      { name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-2.5-pro-tts', supportedGenerationMethods: ['generateContent'] }
    ]);
    assert(listed[0] === 'gemini-2.5-flash' && listed.indexOf('gemini-flash-latest') > 0 && listed.indexOf('gemini-2.5-pro-tts') < 0 && listed.indexOf('gemini-embedding-001') < 0 && listed.indexOf('gemini-2.0-flash') === listed.length - 1, '목록에서 Flash만 ' + listed.join(','));
    assert(V.geminiFlashNames([]).join(',') === V.GEMINI_MODELS.join(','), '목록이 없으면 기본 순서');
    var whyBody = V.voiceErrPayload({ kind: 'wake-miss', heard: '그냥 날씨', alts: ['그냥 날씨'], why: '점수반영과 거리 4 (그냥날씨)', screen: '메인', t: 3 }, '20261205g');
    assert(whyBody.why.indexOf('거리') >= 0 && whyBody.kind === 'wake-miss', '호출 실패 이유');
    console.log('ok gostop-voice');
  });
}).catch(function (e) {
  console.error(e);
  process.exit(1);
});
