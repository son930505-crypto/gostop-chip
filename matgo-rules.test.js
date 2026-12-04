// node matgo-rules.test.js
var fs = require('fs');
var html = fs.readFileSync(__dirname + '/matgo.html', 'utf8');
var a = html.indexOf('<script id="logic">'), b = html.indexOf('</script>', a);
var L = new Function(html.slice(a + '<script id="logic">'.length, b) + '\nreturn L;')();
function assert(c, m){ if (!c) throw new Error(m || 'fail'); }
function bals(g){ return g.players.map(function(p){ return p.bal; }).join(); }
function sum(g){ return g.players.reduce(function(s,p){ return s+p.bal; }, 0); }
function two(){
  var g = L.newGame(['준석','수현'], 100000, 2000);
  g.players.forEach(function(p,i){ L.charge(g, i, i+1, 100000); });
  return g;
}

// 1) 손실은 넣은 돈까지. 부족분은 받은 사람이 500원 단위로 덜 받음
var neg = two();
neg.players[0].bal = 150000;
neg.players[1].bal = -500;
neg.owe = {1:{0:500}};
var st = L.settle(neg);
assert(st.rows[1].net===-100000 && st.rows[1].short===500, '넣은 돈까지만 '+st.rows[1].net);
assert(st.rows[0].cut===500 && st.sumNet===-50500, '받은 사람이 500 덜 받음 '+st.sumNet);

// 2) 500원. 잔액 2,300이면 첫뻑은 2,000만
var poor = two();
poor.players[1].bal = 2300;
var pk = L.mbonus(poor, 0, 'pk1');
assert(pk.ok && pk.pay===2000 && poor.players[1].bal===300 && poor.players[0].bal===102000, '2300→2000 '+bals(poor));
assert(!poor.owe, '뻑은 빚 장부 없음');
assert(sum(poor)===102300, '합계');

// 3) 고박은 이긴 점수의 2배 한 번. 첫 충전으로 자르지 않음. 뻑은 점수와 따로
var cap = L.newGame(['준석','수현','세훈'], 100000, 2000);
[0,1,2].forEach(function(i){ L.charge(cap, i, i+1, 10000); cap.players[i].bal = 100000; });
var sc = L.calcRound(cap, 0, {score:7, go:0, losers:[{idx:1, gobak:true},{idx:2}]});
assert(sc.lines[0].share===14000 && sc.lines[0].raw===28000 && !sc.lines[0].maxim && sc.lines[0].pay===28000, '고박 28000 그대로 '+sc.lines[0].raw);
assert(sc.lines[1].raw===14000 && sc.lines[1].pay===14000, '다른 사람은 자기 몫만 '+sc.lines[1].raw);
var gx = two();
var gxr = L.calcRound(gx, 0, {score:7, go:0, losers:[{idx:1, gobak:true}]});
assert(gxr.lines[0].share===14000 && gxr.lines[0].raw===28000 && gxr.lines[0].pay===28000, '2배 한 번 '+gxr.lines[0].raw);
L.mbonus(cap, 0, 'pk1');
assert(cap.players[1].bal===100000-14000, '뻑 14000은 상한과 따로 '+cap.players[1].bal);

// 4) 첫뻑 즉시, 연뻑은 차액만, 판 점수에서 또 안 뺌
var live = two();
assert(L.mbDue(live, 0, 'pk1').amt===14000 && L.mbDue(live, 0, 'pk2').label==='첫뻑 다음' && L.mbDue(live, 0, 'tt1').amt===14000, '버튼은 점당 원');
var a1 = L.mbonus(live, 0, 'pk1');
assert(a1.pay===14000 && bals(live)==='114000,86000', bals(live));
assert(L.mbDue(live, 0, 'pk2').name==='2연뻑' && L.mbDue(live, 0, 'pk2').amt===14000, '2연뻑 버튼');
var a2 = L.mbonus(live, 0, 'pk2');
assert(a2.pay===14000 && bals(live)==='128000,72000', '2연뻑은 누적 14의 차액 '+bals(live));
assert(L.mbDue(live, 0, 'pk2').name==='3연뻑' && L.mbDue(live, 0, 'pk2').amt===28000, '3연뻑 버튼 '+L.mbDue(live, 0, 'pk2').amt);
var again = L.mbonus(live, 0, 'pk2');
assert(again.pay===28000 && again.win && again.win.yeon && again.win.score===0 && bals(live)==='156000,44000', '3연뻑 누적 28, 추가 점수 없음 '+bals(live));
var res = L.calcRound(live, 1, {score:7, go:0, losers:[{idx:0}], ppeoks:[]});
var copy = JSON.parse(JSON.stringify(live));
L.applyRound(copy, res);
assert(copy.players[0].bal===156000-res.lines[0].pay, '점수만 '+copy.players[0].bal);
assert(res.lines[0].pay===14000, '7점 '+res.lines[0].pay);

// 5) 무효는 뻑 돈을 되돌림. 이미 썼으면 막힘
var back = two();
L.mbonus(back, 0, 'pk1');
var sv = sum(back);
assert(L.voidRound(back, false).ok && bals(back)==='100000,100000', '무효 '+bals(back));
assert(sum(back)===sv, '무효 합계');
var stuck = two();
L.mbonus(stuck, 0, 'pk1');
stuck.players[0].bal = 0;
var bad = L.voidRound(stuck, false);
assert(bad.ok===false && stuck.players[1].bal===86000, '쓴 돈 무효 거부');

// 6) 첫따닥도 즉시, 500원
var tt = two();
tt.ppp = 1500;
var t1 = L.mbonus(tt, 0, 'tt1');
assert(t1.pay===10500 && tt.players[1].bal===89500, '따닥 '+bals(tt));

// 7) 점당 2200은 2000으로. 판 점수도 그 단위
assert(L.unitAmt(2200)===2000 && L.unitAmt(100)===500, '단위');
var odd = two(); odd.ppp = 2200;
var od = L.calcRound(odd, 0, {score:7, go:0, losers:[{idx:1}]});
assert(od.lines[0].raw===14000 && od.lines[0].pay===14000, '점당 맞춤 '+od.lines[0].raw);

// 8) 벌금·멍청이·광값·죽음은 새로 못 냄. 예전 저장분의 잔액과 빚 장부는 그대로
var fn = two();
fn.players[0].bal = 99000; fn.players[1].bal = 101000;
fn.fines = [{id:1, t:1, r:1, i:0, kind:'fine', each:500, to:[{i:1, pay:500}], total:500, after:99000}];
fn.owe = {0:{1:500}};
var before = bals(fn);
L.negFix(fn);
assert(L.fine(fn, 0, 'fine')===null, '새 벌금 없음');
assert(L.foolStep(fn, 0, 1).ok===false, '새 멍청이 없음');
assert(L.gwStep(fn, 0, 1).ok===false, '새 광값 없음');
assert(L.setDead(fn, 0, true).ok===false, '죽음 없음');
assert(bals(fn)===before && fn.fines.length===1 && fn.owe[0][1]===500, '예전 잔액 유지 '+bals(fn));
var rp = L.roundPlayers(fn, {0:true}, {1:true});
assert(rp.play.join()==='0,1', '광팔이·죽음 표시는 사람을 빼지 않음 '+rp.play);

// 9) 보기용 링크에 이번 판 뻑이 남음
var pkd = two();
L.mbonus(pkd, 0, 'pk1');
var packed = L.packState(pkd);
assert(packed.g.mbs && packed.g.mbs.length===1 && packed.g.mbs[0].pay===14000 && packed.g.mbs[0].kind==='pk1', '링크 저장');

// 10) 부족분 비율: 받은 600·400이면 500원 단위로 나눔
var sp = L.newGame(['가','나','다'], 100000, 2000);
[0,1,2].forEach(function(i){ L.charge(sp, i, i+1, 100000); });
sp.players[0].bal = 160000; sp.players[1].bal = 140000; sp.players[2].bal = -1000;
sp.owe = {2:{0:600, 1:400}};
var ss = L.settle(sp);
assert(ss.rows[2].net===-100000 && ss.rows[0].cut+ss.rows[1].cut===1000, '부족분 '+ss.rows[0].cut+'+'+ss.rows[1].cut);
assert(ss.rows[0].cut%500===0 && ss.rows[1].cut%500===0, '500 단위');

// 11) 5고 x8, 점당 2,000, 계산 496,000. 첫 충전이 10만이어도 점수 돈은 자르지 않음. 잔액만.
var seed = L.newGame(['준석','세훈'], 100000, 2000);
L.charge(seed, 0, 1, 100000);
L.charge(seed, 1, 2, 100000);
L.charge(seed, 1, 3, 50000);
assert(L.chargeCap(seed, 1)===100000, '첫 충전은 10만 '+L.chargeCap(seed, 1));
seed.players[0].bal = 96000;
seed.players[1].bal = 104000;
var sd = L.calcRound(seed, 0, {score:26, go:5, losers:[{idx:1}]});
assert(sd.lines[0].formula.indexOf('496,000')>=0 && sd.lines[0].raw===496000 && sd.lines[0].allIn && sd.lines[0].pay===100000, '올인이면 첫 충전 10만 '+sd.lines[0].pay);
assert(sd.total===100000, '받는 돈 '+sd.total);
seed.players[1].bal = 80000;
var low = L.calcRound(seed, 0, {score:26, go:5, losers:[{idx:1}]});
assert(low.lines[0].raw===496000 && low.lines[0].pay===80000 && low.lines[0].capped && low.lines[0].allIn, '잔액이 더 적으면 잔액 '+low.lines[0].pay);
var gbSeed = L.calcRound(seed, 0, {score:26, go:5, losers:[{idx:1, gobak:true}]});
assert(gbSeed.lines[0].raw===992000 && gbSeed.lines[0].pay===80000 && gbSeed.lines[0].allIn, '고박 올인도 잔액 '+gbSeed.lines[0].pay);

// 12) 미션 이벤트는 새로 정산하지 않음. 예전 잔액과 기록 글은 그대로
var evg = two();
evg.players[0].bal = 110000; evg.players[1].bal = 90000;
evg.evs = [{t:1, r:1, i:0, id:'cheong', total:4000}];
evg.log = [{t:'이벤트', r:1, txt:'이벤트 청단 미션 x2!! 준석 성공'}];
var evb = bals(evg);
assert(L.eventApply(evg, 0, L.EVENTS.filter(function(e){ return e.id==='cheong'; })[0])===null, '이벤트 정산 없음');
assert(bals(evg)===evb && evg.evs.length===1 && evg.log[0].txt.indexOf('청단')>=0, '예전 이벤트 잔액·기록');
assert(html.indexOf('🎉 이벤트')<0 && html.indexOf('시간대별 점당 자동')>=0, '팝업 문구는 없고 점당 자동은 있음');

// 13) 첫따닥은 같은 판에 한 번. 연타는 차액 0. 뻑이 있으면 점당은 안 바뀜
var once = two();
assert(L.mbonus(once, 0, 'tt1').pay===14000, '따닥 1');
assert(L.mbonus(once, 0, 'tt1').pay===0 && once.players[1].bal===86000, '따닥 연타 '+bals(once));

// 14) 끊긴 최종3뻑은 10점 돈만 남김(앞 뻑은 돌려줌). 연속 3연뻑은 누적 28점만. 둘 다 판 점수·나가리·시드 상한 없음
var sep = two(); sep.nextMult = 2;
var s1=L.mbonus(sep,0,'pk1'), s2=L.mbonus(sep,0,'pk1');
var dueF=L.mbDue(sep,0,'pk1');
assert(L.final3Pts()===10 && s1.pay===14000 && s2.pay===14000 && dueF.name==='최종3뻑' && dueF.label==='−8,000원', '최종3뻑 버튼 '+dueF.label);
var s3=L.mbonus(sep,0,'pk1');
assert(s3.win && s3.win.final && s3.win.show===10 && !s3.win.yeon && s3.win.score===0 && s3.pay===-8000 && bals(sep)==='120000,80000', '10점만 남음 '+bals(sep));
assert(sep.nextMult===2, '최종3뻑은 나가리를 안 씀');
L.closeFinal(sep, 0);
assert(sep.nextMult===2 && sep.round===1, '끝내도 나가리 유지');
var spent=two();
L.mbonus(spent,0,'pk1'); L.mbonus(spent,0,'pk1'); spent.players[0].bal=0;
var cant=L.mbonus(spent,0,'pk1');
assert(cant.ok===false && spent.players[1].bal===72000, '쓴 돈은 최종3뻑으로 못 바꿈');
var mix=two();
L.mbonus(mix,0,'pk1'); L.mbonus(mix,0,'pk2'); L.mbonus(mix,0,'pk1');
var mix3=L.mbonus(mix,0,'pk1');
assert(mix3.win && mix3.win.final && bals(mix)==='120000,80000', '앞 연뻑도 10점만 남김 '+bals(mix));
var vd=two();
L.mbonus(vd,0,'pk1'); L.mbonus(vd,0,'pk1'); L.mbonus(vd,0,'pk1');
assert(L.voidRound(vd, false).ok && bals(vd)==='100000,100000', '최종3뻑 무효 '+bals(vd));
var yeon=two(); yeon.players[0].bal=300000; yeon.players[1].bal=300000; yeon.nextMult=2;
var y1=L.mbonus(yeon,0,'pk1'), y2=L.mbonus(yeon,0,'pk2'), y3=L.mbonus(yeon,0,'pk2');
assert(y1.pay===14000 && y2.pay===14000 && y3.pay===28000 && y3.win && y3.win.yeon && y3.win.score===0 && y3.win.chainPts===28, '누적 28 '+ (y1.pay+y2.pay+y3.pay));
var yBal=yeon.players[0].bal;
L.closeYeon(yeon, 0);
assert(yeon.nextMult===2 && yeon.players[0].bal===yBal && yeon.round===1, '3연뻑은 나가리를 다음 판에 남김 '+yeon.nextMult);
var poorChain=two(); poorChain.players[1].bal=5000;
var c1=L.mbonus(poorChain,0,'pk1');
assert(c1.pay===5000 && c1.capped && poorChain.players[1].bal===0, '사슬도 잔액만큼 '+c1.pay);
var seedWin=L.newGame(['준석','수현'],100000,2000);
L.charge(seedWin,0,1,100000); L.charge(seedWin,1,2,10000);
seedWin.players[0].bal=400000; seedWin.players[1].bal=400000;
var z1=L.mbonus(seedWin,0,'pk1'), z2=L.mbonus(seedWin,0,'pk2'), z3=L.mbonus(seedWin,0,'pk2');
assert(z1.pay+z2.pay+z3.pay===56000, '뻑 28점은 시드 1만보다 커도 그대로 '+ (z1.pay+z2.pay+z3.pay));
seedWin.nextMult=8;
L.closeYeon(seedWin, 0);
assert(seedWin.nextMult===8, '3연뻑 뒤에도 나가리 유지');
var seed3=L.newGame(['준석','수현'],100000,2000);
L.charge(seed3,0,1,100000); L.charge(seed3,1,2,10000);
seed3.players[0].bal=400000; seed3.players[1].bal=400000; seed3.nextMult=8;
L.mbonus(seed3,0,'pk1'); L.mbonus(seed3,0,'pk1'); L.mbonus(seed3,0,'pk1');
assert(seed3.players[0].bal===420000 && seed3.players[1].bal===380000 && seed3.nextMult===8, '최종3뻑은 시드·나가리 밖 '+bals(seed3));

// 15) 나가리 배수는 총통 승리에만 곱하고, 반영하면 1. 최종3뻑 돈은 그대로
var ct = two(); ct.nextMult = 2;
var ctRes = L.calcRound(ct, 0, {chongtong:true, losers:[{idx:1}]});
assert(ctRes.lines[0].raw===40000 && ctRes.lines[0].pay===40000 && ctRes.lines[0].formula.indexOf('나가리')>=0, '총통 10점 x2 '+ctRes.lines[0].pay);
L.applyRound(ct, ctRes, '총통');
assert(ct.nextMult===1 && ct.players[1].bal===60000, '총통 반영 후 나가리 소진 '+ct.nextMult+' '+ct.players[1].bal);
var p3n = two(); p3n.nextMult = 2;
L.mbonus(p3n,0,'pk1'); L.mbonus(p3n,0,'pk1'); L.mbonus(p3n,0,'pk1');
assert(bals(p3n)==='120000,80000' && p3n.nextMult===2, '최종3뻑 돈은 나가리 안 탐 '+bals(p3n));
L.closeFinal(p3n, 0);
assert(p3n.nextMult===2 && bals(p3n)==='120000,80000', '끝내도 배수 유지 '+p3n.nextMult);
var ctSeed = L.newGame(['준석','수현'], 100000, 2000);
L.charge(ctSeed, 0, 1, 100000); L.charge(ctSeed, 1, 2, 10000);
ctSeed.players[0].bal = 200000; ctSeed.players[1].bal = 200000; ctSeed.nextMult = 8;
var ctCap = L.calcRound(ctSeed, 0, {chongtong:true, losers:[{idx:1}]});
assert(!ctCap.lines[0].maxim && ctCap.lines[0].raw===160000 && ctCap.lines[0].pay===160000, '총통 x8은 16만 '+ctCap.lines[0].pay);
once.tierOn=true; once.t0=1; once.ppp=1000;
assert(L.syncPpp(once, 1+40*60000)===false && once.ppp===1000, '판 중 점당 고정');
var fresh = two(); fresh.tierOn=true; fresh.t0=1; fresh.ppp=1000; fresh.mbs=[];
assert(L.syncPpp(fresh, 1+40*60000)===true && fresh.ppp===1500, '손 대기 점당 1500');
assert(L.syncPpp(fresh, 1+100*60000)===true && fresh.ppp===2000, '손 대기 점당 2000');

// 16) 따로 뻑: 1번째는 첫뻑 7, 2번째는 7(합 14), 3번째는 최종3뻑 10. 연뻑 사슬은 그대로. 되돌리기는 상태 전체
var bare = two();
assert(L.mbonus(bare, 0, 'sep').ok===false && L.mbDue(bare, 0, 'sep').label==='첫뻑 먼저', '따로만으로는 첫 뻑 안 됨');
var td = two();
var t1 = L.mbonus(td, 0, 'pk1');
assert(t1.pay===14000 && L.mbDue(td, 0, 'sep').name==='따로 뻑' && L.mbDue(td, 0, 'sep').amt===14000 && L.mbDue(td, 0, 'sep').hint==='연뻑 아님', '2번째 따로 7점');
var snap1 = JSON.stringify(td);
var t2 = L.mbonus(td, 0, 'sep');
assert(t2.pay===14000 && bals(td)==='128000,72000', '합 14점 '+bals(td));
var undone = JSON.parse(snap1);
assert(undone.players[0].bal===114000 && undone.players[1].bal===86000 && (undone.mbs||[]).length===1, '따로 되돌리기');
var snap2 = JSON.stringify(td);
var t3 = L.mbonus(td, 0, 'sep');
assert(t3.win && t3.win.final && t3.win.show===10 && t3.pay===-8000 && bals(td)==='120000,80000', '3번째 따로는 10점 '+bals(td));
var undone3 = JSON.parse(snap2);
assert(undone3.players[0].bal===128000 && undone3.players[1].bal===72000, '최종3뻑 되돌리기');
var poorSep = two(); poorSep.players[1].bal = 19000;
L.mbonus(poorSep, 0, 'pk1');
var ps = L.mbonus(poorSep, 0, 'sep');
assert(ps.pay===5000 && ps.capped && poorSep.players[1].bal===0, '따로도 잔액만큼 '+ps.pay);
var mix2 = two();
assert(L.mbonus(mix2, 0, 'pk1').pay===14000 && L.mbonus(mix2, 0, 'pk2').pay===14000, '연뻑 사슬');
var mx = L.mbonus(mix2, 0, 'sep');
assert(mx.pay===14000 && bals(mix2)==='142000,58000', '연뻑 다음 따로는 7점만 더 '+bals(mix2));
assert(L.mbChainState(mix2, 0).level===1 && L.mbonus(mix2, 0, 'pk2').pay===14000 && bals(mix2)==='156000,44000', '따로 뒤 연뻑은 새 사슬 '+bals(mix2));
var seedSep = L.newGame(['준석','수현'], 100000, 2000);
L.charge(seedSep, 0, 1, 10000); L.charge(seedSep, 1, 2, 10000);
seedSep.players[0].bal = 200000; seedSep.players[1].bal = 200000;
L.mbonus(seedSep, 0, 'pk1'); L.mbonus(seedSep, 0, 'sep');
assert(seedSep.players[0].bal===228000, '따로 14점은 시드 1만 밖');

// 17) 새 게임 점당 기본. 저장된 게임의 점당·시간대는 그대로
var ng = L.newGame(['준석','수현'], 100000);
var ntr = L.tiersOf(ng);
assert(ng.ppp===1500, '수동 점당 기본 1500 '+ng.ppp);
assert(ntr[0].min===30 && ntr[0].ppp===1000 && ntr[1].min===90 && ntr[1].ppp===1500 && ntr[2].ppp===2000, '자동 1000→1500→2000');
var kept = L.newGame(['준석','수현'], 100000, 2500);
kept.tiers = [{min:10, ppp:2500},{min:20, ppp:3000},{min:null, ppp:4000}];
kept = JSON.parse(JSON.stringify(kept));
var ktr = L.tiersOf(kept);
assert(kept.ppp===2500 && ktr[0].min===10 && ktr[0].ppp===2500 && ktr[1].ppp===3000 && ktr[2].ppp===4000, '저장값은 유지');

// 시드 10만, A 13만, B 7만. B가 11만을 이기면 A 2만, B 18만. 잔액이 남으면 다음 판.
var ex = L.newGame(['A','B'], 100000, 2000);
L.charge(ex, 0, 1, 100000);
L.charge(ex, 1, 2, 100000);
ex.players[0].bal = 130000;
ex.players[1].bal = 70000;
assert(L.chargeCap(ex, 0)===100000, 'A 첫 충전 10만');
var exr = L.calcRound(ex, 1, {score:55, go:0, losers:[{idx:0}]});
assert(exr.lines[0].raw===110000 && exr.lines[0].pay===110000 && !exr.lines[0].allIn, '11만 전액 '+exr.lines[0].pay);
var sumEx = sum(ex);
L.applyRound(ex, exr);
assert(ex.players[0].bal===20000 && ex.players[1].bal===180000, 'A 2만 B 18만 '+bals(ex));
assert(sum(ex)===sumEx && !L.allIn(ex).length && L.live(ex,0) && L.live(ex,1), '남으면 계속');
var bust = L.newGame(['A','B'], 100000, 2000);
L.charge(bust, 0, 1, 100000);
L.charge(bust, 1, 2, 100000);
bust.players[0].bal = 90000;
bust.players[1].bal = 110000;
var bustR = L.calcRound(bust, 1, {score:55, go:0, losers:[{idx:0}]});
assert(bustR.lines[0].allIn && bustR.lines[0].pay===90000, '올인은 잔액 '+bustR.lines[0].pay);
L.applyRound(bust, bustR);
assert(bust.players[0].bal===0 && bust.players[1].bal===200000 && L.allIn(bust).join()==='A', '잔액 0이면 정산 '+bals(bust));
var seedLeft = L.newGame(['A','B'], 100000, 2000);
L.charge(seedLeft, 0, 1, 100000);
L.charge(seedLeft, 1, 2, 100000);
seedLeft.players[0].bal = 150000;
seedLeft.players[1].bal = 50000;
var sl = L.calcRound(seedLeft, 1, {score:80, go:0, losers:[{idx:0}]});
assert(sl.lines[0].raw===160000 && sl.lines[0].allIn && sl.lines[0].pay===100000, '올인이면 첫 충전까지만 '+sl.lines[0].pay);
L.applyRound(seedLeft, sl);
assert(seedLeft.players[0].bal===50000 && seedLeft.players[1].bal===150000 && !L.allIn(seedLeft).length, '시드만 내고 잔액 남음 '+bals(seedLeft));

console.log('ok', bals(live), 'cap', sc.lines[0].raw, 'poor', pk.pay, 'old', bals(fn), 'seed', sd.lines[0].pay);
