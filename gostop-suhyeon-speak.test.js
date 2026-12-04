// node gostop-suhyeon-speak.test.js
// 수동 반영과 음성 반영이 speechSynthesis에 넘기는 문장 전체를 잡는다.
var http = require('http');
var fs = require('fs');
var path = require('path');
var cp = require('child_process');
var V = require('./gostop-voice.js');
var html = fs.readFileSync(__dirname + '/index.html', 'utf8');
var a = html.indexOf('<script id="logic">'), b = html.indexOf('</script>', a);
var L = new Function(html.slice(a + '<script id="logic">'.length, b) + '\nreturn L;')();
function assert(c, m) { if (!c) throw new Error(m || 'fail'); }

function expectSay(lines, total) {
  return V.suhyeonSay({
    played: true, won: true, score: 9, go: 1, ppp: 2000, total: total,
    lines: lines
  });
}
var g = L.newGame(['수현', '준석', '세훈', '미경'], 100000, 2000);
[0, 1, 2, 3].forEach(function (i) { L.charge(g, i, i + 1, 100000); });
var r = L.calcRound(g, 0, { score: 9, go: 1, losers: [{ idx: 1 }, { idx: 2 }, { idx: 3 }] });
assert(r.lines.every(function (x) { return x.score === 10 && x.pay === 20000; }) && r.total === 60000, '9점 1가자 정산 ' + r.total);
var fromRound = expectSay(r.lines.map(function (x) {
  return { name: g.players[x.idx].name, score: x.score, mult: x.mult, pay: x.pay, raw: x.raw, parts: x.parts };
}), r.total);
assert(fromRound === '수현 총10점으로. 총 +60,000원입니다.', fromRound);
assert(fromRound.indexOf('잃었어요') < 0, '승리는 잃었어요가 아님');

var voiceLastTts = '', voiceEchoUntil = 0, voiceSpeakGen = 0;
global.window = global;
global.GostopVoice = V;
eval(html.slice(html.indexOf('function voiceSpeak(text, done)'), html.indexOf('function voiceAskSpeak(q)')));
eval(html.slice(html.indexOf('function suhyeonRoundSay(score, go, r, handRound)'), html.indexOf('function renderVerr()')));
g = L.newGame(['수현', '준석', '세훈', '미경'], 100000, 3000);
g.tierOn = false;
g.ppp = 3000;
[0, 1, 2, 3].forEach(function (i) { L.charge(g, i, i + 1, 100000); });
var fineRec = L.fine(g, 2, 'fine');
assert(fineRec && fineRec.total === 1500 && fineRec.to.length === 3 && fineRec.r === 1, '판보다 먼저 낸 벌금 ' + JSON.stringify(fineRec));
assert(L.setDead(g, 3, true).ok, '미경 죽음');
var handRoundBefore = (g.round || 0) + 1;
var jbRound = L.calcRound(g, 0, { score: 7, go: 0, losers: [{ idx: 1 }, { idx: 2 }] });
assert(jbRound.total === 42000 && jbRound.lines.length === 2 && jbRound.lines.every(function (x) { return x.pay === 21000 && x.score === 7 && !(x.parts || []).length; }), '7점 박 없음 ' + jbRound.total);
var beforeBal = g.players.map(function (p) { return p.bal; });
L.applyRound(g, jbRound, 'note');
var jbHand = L.finishHand(g, { before: beforeBal });
assert(jbHand.n === handRoundBefore && jbHand.nets[0].amt === 42500, '정산 손익은 벌금 포함 ' + jbHand.nets[0].amt);
global.__voiceSaid = [];
global.__voiceChunks = [];
var jbSaid = suhyeonRoundSay(7, 0, jbRound, jbHand.n);
voiceSpeak(jbSaid);
var jbChunks = String(jbSaid).split(/(?<=\.)\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
assert(jbSaid === '수현 총7점으로. 총 +42,000원입니다.', '결과알림 ' + jbSaid);
assert(jbSaid.indexOf('벌금') < 0 && jbSaid.indexOf('반영') < 0 && jbSaid.indexOf('42,500') < 0, '벌금·반영이 말에 없음');
assert(jbChunks.join('|') === '수현 총7점으로.|총 +42,000원입니다.', 'TTS 조각 ' + jbChunks.join('|'));
assert(global.__voiceSaid.length === 1 && global.__voiceSaid[0] === jbSaid, '한 판에 한 번만 말함');
var gw = L.newGame(['수현', '준석', '세훈', '미경'], 100000, 2000);
[0, 1, 2, 3].forEach(function (i) { L.charge(gw, i, i + 1, 100000); });
L.finishHand(gw, {});
gw.seonPick = 2;
assert(L.gwStep(gw, 1, 1).ok && L.gwStep(gw, 1, 1).ok, '2판 광팔이');
var gwRound = L.calcRound(gw, 0, { score: 3, go: 0, losers: [{ idx: 2 }, { idx: 3 }] });
L.applyRound(gw, gwRound, 'note');
var gwHand = L.finishHand(gw, {});
g = gw;
var gwSaid = suhyeonRoundSay(3, 0, gwRound, gwHand.n);
assert(gwSaid === '수현 총3점으로. 준석 광팔이 2개. 총 +8,000원입니다.', '광팔이는 그대로 ' + gwSaid);

function mime(p) { return p.endsWith('.js') ? 'text/javascript' : 'text/html'; }
var server = http.createServer(function (req, res) {
  var p = path.join(__dirname, decodeURIComponent(req.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(__dirname, 'index.html');
  res.writeHead(200, { 'Content-Type': mime(p) });
  res.end(fs.readFileSync(p));
});
function chrome() {
  return new Promise(function (resolve, reject) {
    var port = 9334;
    var proc = cp.spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=/tmp/chrome-suhyeon-' + Date.now(), '--no-first-run', 'about:blank'], { stdio: 'ignore' });
    var n = 0;
    (function ping() {
      http.get('http://127.0.0.1:' + port + '/json/version', function (res) {
        var buf = ''; res.on('data', function (d) { buf += d; }); res.on('end', function () { resolve({ port: port, proc: proc, ver: JSON.parse(buf) }); });
      }).on('error', function () { if (++n > 40) reject(new Error('chrome')); else setTimeout(ping, 100); });
    })();
  });
}
function cdp(wsUrl) {
  var ws = new WebSocket(wsUrl);
  var id = 0, pending = new Map();
  return new Promise(function (resolve, reject) {
    ws.addEventListener('open', function () { resolve(send); });
    ws.addEventListener('error', reject);
    ws.addEventListener('message', function (ev) {
      var msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        var p = pending.get(msg.id); pending.delete(msg.id);
        if (msg.error) p.reject(new Error(JSON.stringify(msg.error))); else p.resolve(msg.result);
      }
    });
    function send(method, params) {
      var i = ++id;
      return new Promise(function (res, rej) { pending.set(i, { resolve: res, reject: rej }); ws.send(JSON.stringify({ id: i, method: method, params: params || {} })); });
    }
  });
}

server.listen(8771, '127.0.0.1', function () {
  chrome().then(function (ch) {
    return fetch('http://127.0.0.1:' + ch.port + '/json/new?about:blank', { method: 'PUT' }).then(function (res) { return res.json(); }).then(async function (tab) {
        try {
          var send = await cdp(tab.webSocketDebuggerUrl);
          await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
          await send('Network.setCacheDisabled', { cacheDisabled: true });
          await new Promise(function (res) {
            var done = false;
            function on(ev) { var m = JSON.parse(ev.data); if (m.method === 'Page.loadEventFired' && !done) { done = true; res(); } }
            send._ws && send._ws.addEventListener('message', on);
            // send() doesn't expose ws; poll load via evaluate after navigate
            res();
          });
          await send('Page.navigate', { url: 'http://127.0.0.1:8771/index.html?speak=' + Date.now() });
          await new Promise(function (r) { setTimeout(r, 400); });
          var expr = `(async () => {
            window.alert = function(){};
            window.fetch = function(url){ window.__ntfy = window.__ntfy || []; window.__ntfy.push(String(url||'')); return Promise.resolve({ok:true}); };
            localStorage.clear();
            g = L.newGame(['수현','준석','세훈','미경'], 100000, 2000);
            [0,1,2,3].forEach(function(i){ L.charge(g, i, i+1, 100000); });
            g.tierOn = false; g.ppp = 2000; g.t0 = Date.now(); g.pppAsk = {30:true,90:true};
            view = 's3';
            st = { w:0, score:9, go:1, shake:0, bomb:0, giveup:false, ct:false, lo:{
              1:{pi:false,gwang:false,meong:false,gobak:false},
              2:{pi:false,gwang:false,meong:false,gobak:false},
              3:{pi:false,gwang:false,meong:false,gobak:false}
            }, rest:{}, dead:{}, voiceAsk:false };
            window.__voiceSaid = []; window.__voiceChunks = [];
            var manual = applyIt();
            await new Promise(function(r){ setTimeout(r, 250); });
            var manualChunks = (window.__voiceChunks||[]).slice();
            var manualSaid = (window.__voiceSaid||[]).slice();
            g = L.newGame(['수현','준석','세훈','미경'], 100000, 2000);
            [0,1,2,3].forEach(function(i){ L.charge(g, i, i+1, 100000); });
            g.tierOn = false; g.ppp = 2000;
            view = 's3';
            st = { w:0, score:9, go:1, shake:0, bomb:0, giveup:false, ct:false, voiceConfirm:true, voiceAsk:true, lo:{
              1:{pi:false,gwang:false,meong:false,gobak:false},
              2:{pi:false,gwang:false,meong:false,gobak:false},
              3:{pi:false,gwang:false,meong:false,gobak:false}
            }, rest:{}, dead:{} };
            window.__voiceSaid = []; window.__voiceChunks = [];
            voiceConfirmYes();
            await new Promise(function(r){ setTimeout(r, 250); });
            var voiceChunks = (window.__voiceChunks||[]).slice();
            var voiceSaid = (window.__voiceSaid||[]).slice();
            var logs = [];
            try { logs = JSON.parse(localStorage.getItem('gostop_voice_err_v1')||'[]'); } catch(e) {}
            var announces = logs.filter(function(row){ return row.kind==='announce'; });
            return { manual: manual, manualSaid: manualSaid, manualChunks: manualChunks, voiceSaid: voiceSaid, voiceChunks: voiceChunks, ntfy: window.__ntfy||[], announces: announces.length };
          })()`;
          var ev = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: expr });
          if (ev.exceptionDetails) throw new Error(JSON.stringify(ev.exceptionDetails).slice(0, 1500));
          var out = ev.result.value;
          function ok(label, text) {
            assert(text && text.indexOf('수현 총10점으로') >= 0, label + ' 점수 ' + text);
            assert(text.indexOf('20,000원') < 0, label + ' 사람별 금액 ' + text);
            assert(text.indexOf('점당') < 0, label + ' 점당 ' + text);
            assert(text.indexOf('총 +60,000원입니다') >= 0, label + ' 합계 ' + text);
            assert(text.indexOf('반영했어요') < 0, label + ' 요약으로 덮임 ' + text);
          }
          ok('수동', out.manual);
          ok('수동음성', (out.manualSaid || []).join(' '));
          ok('음성', (out.voiceSaid || []).join(' '));
          ok('수동조각', (out.manualChunks || []).join(' '));
          ok('음성조각', (out.voiceChunks || []).join(' '));
          assert((out.manualChunks || []).length >= 2, '문장이 한 줄로만 나감 ' + (out.manualChunks || []).join('|'));
          assert(out.manual === (out.voiceSaid || [])[0], '수동과 음성 반영 문장이 다름');
          assert((out.manualSaid || []).length === 1 && (out.voiceSaid || []).length === 1, '한 판에 결과알림은 한 번 ' + JSON.stringify(out.manualSaid) + ' / ' + JSON.stringify(out.voiceSaid));
          assert(out.announces === 2, '두 판이면 기록도 두 건 ' + out.announces);
          var ntfy = (out.ntfy || []).filter(function (u) { return u.indexOf('ntfy.sh') >= 0; });
          assert(ntfy.length === 2, '판마다 전송 시도는 한 번, 실제 네트워크는 가로챔 ' + JSON.stringify(out.ntfy));
          console.log('ok suhyeon-speak');
          console.log(out.manual);
          ch.proc.kill(); server.close(); process.exit(0);
        } catch (e) { console.error(e); ch.proc.kill(); server.close(); process.exit(1); }
    });
  }).catch(function (e) { console.error(e); server.close(); process.exit(1); });
});
