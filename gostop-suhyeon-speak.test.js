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
assert(fromRound.indexOf('수현 9점 1가자로 났어요.') === 0, fromRound);
assert(fromRound.indexOf('점당 2천 원.') >= 0, fromRound);
assert(fromRound.indexOf('준석은 10점(9점+1가자), 2만 원.') >= 0, fromRound);
assert(fromRound.indexOf('세훈은 10점(9점+1가자), 2만 원.') >= 0, fromRound);
assert(fromRound.indexOf('미경은 10점(9점+1가자), 2만 원.') >= 0, fromRound);
assert(fromRound.indexOf('합쳐서 6만 원 땄어요.') >= 0, fromRound);
assert(fromRound.indexOf('잃었어요') < 0, '승리는 잃었어요가 아님');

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
            return { manual: manual, manualSaid: manualSaid, manualChunks: manualChunks, voiceSaid: voiceSaid, voiceChunks: voiceChunks };
          })()`;
          var ev = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: expr });
          if (ev.exceptionDetails) throw new Error(JSON.stringify(ev.exceptionDetails).slice(0, 1500));
          var out = ev.result.value;
          function ok(label, text) {
            assert(text && text.indexOf('점당 2천 원') >= 0, label + ' 점당 ' + text);
            assert(text.indexOf('준석은 10점(9점+1가자), 2만 원') >= 0, label + ' 준석 ' + text);
            assert(text.indexOf('세훈은 10점(9점+1가자), 2만 원') >= 0, label + ' 세훈 ' + text);
            assert(text.indexOf('미경은 10점(9점+1가자), 2만 원') >= 0, label + ' 미경 ' + text);
            assert(text.indexOf('합쳐서 6만 원 땄어요') >= 0, label + ' 합계 ' + text);
            assert(text.indexOf('반영했어요') < 0, label + ' 요약으로 덮임 ' + text);
          }
          ok('수동', out.manual);
          ok('수동음성', (out.manualSaid || []).join(' '));
          ok('음성', (out.voiceSaid || []).join(' '));
          ok('수동조각', (out.manualChunks || []).join(' '));
          ok('음성조각', (out.voiceChunks || []).join(' '));
          assert((out.manualChunks || []).length >= 5, '문장이 한 줄로만 나감 ' + (out.manualChunks || []).join('|'));
          assert(out.manual === (out.voiceSaid || [])[0], '수동과 음성 반영 문장이 다름');
          console.log('ok suhyeon-speak');
          console.log(out.manual);
          ch.proc.kill(); server.close(); process.exit(0);
        } catch (e) { console.error(e); ch.proc.kill(); server.close(); process.exit(1); }
    });
  }).catch(function (e) { console.error(e); server.close(); process.exit(1); });
});
