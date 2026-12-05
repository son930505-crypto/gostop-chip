// node gostop-pwa.test.js
var fs = require('fs');
var path = require('path');
function assert(c, m) { if (!c) throw new Error(m || 'fail'); }

var manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'gostop.webmanifest'), 'utf8'));
assert(manifest.name === '고스톱 칩 정산' && manifest.short_name === '고스톱', '이름');
assert(manifest.display === 'standalone' && !Object.prototype.hasOwnProperty.call(manifest, 'orientation'), '단독 실행, 방향 고정 없음');
assert(manifest.start_url === './index.html' && manifest.scope === './', 'Pages 하위 경로 기준 상대 주소');
assert(manifest.start_url.indexOf('/gostop-chip/') < 0 && manifest.scope.indexOf('/gostop-chip/') < 0, '절대 하위 경로를 박지 않음');
assert(manifest.background_color === '#13321f' && manifest.theme_color === '#13321f', '화면 색');
var purposes = {};
manifest.icons.forEach(function (icon) {
  assert(icon.src.indexOf('./') === 0 && icon.type === 'image/png', '아이콘 경로 ' + icon.src);
  purposes[icon.sizes + ':' + icon.purpose] = icon.src;
});
assert(purposes['192x192:any'] && purposes['512x512:any'] && purposes['192x192:maskable'] && purposes['512x512:maskable'], 'any와 maskable');

function pngSize(file) {
  var buf = fs.readFileSync(path.join(__dirname, file));
  assert(buf[0] === 0x89 && buf.slice(1, 4).toString() === 'PNG', file + ' PNG');
  assert(buf.slice(12, 16).toString() === 'IHDR', file + ' IHDR');
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}
var i192 = pngSize('gostop-icon-192.png');
var i512 = pngSize('gostop-icon-512.png');
assert(i192.w === 192 && i192.h === 192 && i512.w === 512 && i512.h === 512, '아이콘 크기 ' + i192.w + ' ' + i512.w);

var html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
assert(html.indexOf('<link rel="manifest" href="gostop.webmanifest">') >= 0, 'manifest 연결');
assert(html.indexOf('<link rel="apple-touch-icon" href="gostop-icon-192.png">') >= 0, '애플 아이콘');
assert(html.indexOf('<meta name="theme-color" content="#13321f">') >= 0, 'theme-color');
assert(html.indexOf("navigator.serviceWorker.register('gostop-sw.js')") >= 0, '서비스 워커 등록');
assert(html.indexOf('gostop-build" content="20261205h"') >= 0 && html.indexOf('gostop-voice.js?v=20261205h') >= 0 && html.indexOf("var APP_BUILD='20261205h'") >= 0, '빌드');

var sw = fs.readFileSync(path.join(__dirname, 'gostop-sw.js'), 'utf8');
assert(sw.indexOf('skipWaiting') >= 0 && sw.indexOf('clients.claim') >= 0, '바로 적용');
assert(sw.indexOf('fetch(req)') < sw.indexOf('caches.match'), '네트워크 우선');
assert(sw.indexOf("url.origin !== self.location.origin) return") >= 0, '외부 요청은 통과');
assert(sw.indexOf('if (!gostopFile(url)) return') >= 0 && sw.indexOf("rel === 'index.html'") >= 0, '다른 페이지는 통과');
assert(sw.indexOf('ntfy') < 0 && sw.indexOf('generativelanguage') < 0, '알림·모델 주소를 다루지 않음');
assert(sw.indexOf('vcheck=') >= 0, '버전 확인 응답은 캐시에 덮어쓰지 않음');

console.log('ok gostop-pwa');
