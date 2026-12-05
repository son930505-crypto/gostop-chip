// 고스톱 판 입력 음성 문장 파서. 정산은 하지 않고, 화면 칸에 넣을 값만 돌려준다.
(function (root) {
  var DIGIT = {
    '영': 0, '공': 0,
    '일': 1, '하나': 1, '한': 1,
    '이': 2, '둘': 2, '두': 2,
    '삼': 3, '셋': 3, '세': 3, '쓰리': 3,
    '사': 4, '넷': 4, '네': 4,
    '오': 5, '다섯': 5,
    '육': 6, '여섯': 6,
    '칠': 7, '일곱': 7,
    '팔': 8, '여덟': 8,
    '구': 9, '아홉': 9
  };
  var GO_WORD = {
    '한고': 1, '일고': 1,
    '두고': 2, '이고': 2,
    '세고': 3, '삼고': 3, '쓰리고': 3,
    '네고': 4, '사고': 4,
    '오고': 5, '다섯고': 5,
    '여섯고': 6, '육고': 6,
    '일곱고': 7, '칠고': 7,
    '여덟고': 8, '팔고': 8,
    '아홉고': 9, '구고': 9,
    '열고': 10, '십고': 10,
    '원고': 1, '투고': 2, '포고': 4
  };
  // '고'(영어 go) 벌금 때문에 '가자'로 바꿔 말한다. N가자 = 고 N번, 가자박 = 고박, 맞가자 = 맞고(칸 없음).
  var GAJA_GO = {
    '다섯가자': 5, '여섯가자': 6, '일곱가자': 7, '여덟가자': 8, '아홉가자': 9, '쓰리가자': 3,
    '한가자': 1, '일가자': 1, '원가자': 1,
    '두가자': 2, '이가자': 2, '투가자': 2,
    '세가자': 3, '삼가자': 3,
    '네가자': 4, '사가자': 4, '포가자': 4,
    '오가자': 5, '육가자': 6, '칠가자': 7, '팔가자': 8, '구가자': 9,
    '열가자': 10, '십가자': 10
  };
  function goFromGaja(compact) {
    var m = compact.match(/(\d+)가자/);
    if (m) return parseInt(m[1], 10);
    var words = Object.keys(GAJA_GO).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < words.length; i++) {
      if (compact.indexOf(words[i]) >= 0) return GAJA_GO[words[i]];
    }
    return null;
  }

  function norm(s) {
    return String(s || '').replace(/[.,!?~·]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function squash(s) { return norm(s).replace(/\s/g, ''); }
  function prepCompact(s) {
    return String(s || '')
      .replace(/피빡/g, '피박')
      .replace(/피바(?!박)/g, '피박')
      .replace(/비박/g, '피박')
      .replace(/광빡/g, '광박')
      .replace(/광바(?!박)/g, '광박')
      .replace(/승일가자/g, '승1고')
      .replace(/점(?:으로|로)?승(?:리)?/g, '점승');
  }
  function coverHits(src, hits) {
    var chars = String(src || '').split('');
    (hits || []).forEach(function (h) {
      var a = h.start;
      if (a > 0 && src.charAt(a - 1) === '승') a -= 1;
      for (var i = a; i < h.end && i < chars.length; i++) chars[i] = ' ';
    });
    return chars.join('');
  }

  function editDist(a, b) {
    var m = a.length, n = b.length, i, j, dp = [];
    if (!m) return n;
    if (!n) return m;
    for (i = 0; i <= m; i++) {
      dp[i] = [i];
      for (j = 1; j <= n; j++) dp[i][j] = i ? 0 : j;
    }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        dp[i][j] = a.charAt(i - 1) === b.charAt(j - 1) ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  var NATIVE = ['열아홉','열여덟','열일곱','열여섯','열다섯','열넷','열셋','열둘','열두','열하나','열한','스물','열'];
  var NATIVE_N = { '열': 10, '열한': 11, '열하나': 11, '열둘': 12, '열두': 12, '열셋': 13, '열넷': 14, '열다섯': 15, '열여섯': 16, '열일곱': 17, '열여덟': 18, '열아홉': 19, '스물': 20 };
  function koNumber(raw) {
    var s = squash(raw);
    if (!s) return null;
    if (/^\d+$/.test(s)) return parseInt(s, 10);
    if (NATIVE_N[s] !== undefined) return NATIVE_N[s];
    if (DIGIT[s] !== undefined && !/십|백/.test(s)) return DIGIT[s];
    var n = 0, cur = 0, i = 0, hit = false;
    while (i < s.length) {
      if (s.indexOf('백', i) === i && (i === 0 || cur)) {
        n += (cur || 1) * 100; cur = 0; hit = true; i += 1; continue;
      }
      if (s.substr(i, 1) === '십') {
        n += (cur || 1) * 10; cur = 0; hit = true; i += 1; continue;
      }
      var found = null, len = 0, k;
      for (k = Math.min(2, s.length - i); k >= 1; k--) {
        var w = s.substr(i, k);
        if (DIGIT[w] !== undefined) { found = DIGIT[w]; len = k; break; }
      }
      if (found === null) return null;
      cur = found; hit = true; i += len;
    }
    if (!hit) return null;
    return n + cur;
  }

  var SEATS = [
    { i: 0, words: ['1번', '일번', '첫번째', '첫째'] },
    { i: 1, words: ['2번', '이번', '두번째', '둘째'] },
    { i: 2, words: ['3번', '삼번', '세번째', '셋째'] },
    { i: 3, words: ['4번', '사번', '네번째', '넷째'] },
    { i: 4, words: ['5번', '오번', '다섯번째', '다섯째'] },
    { i: 5, words: ['6번', '육번', '여섯번째', '여섯째'] }
  ];
  function seatIndex(q, count) {
    var i, j;
    for (i = 0; i < SEATS.length; i++) {
      if (SEATS[i].i >= count) continue;
      for (j = 0; j < SEATS[i].words.length; j++) {
        if (q === SEATS[i].words[j]) return SEATS[i].i;
      }
    }
    return -1;
  }

  var MEMBER_ALIAS = {
    '수현이': '수현', '수현님': '수현', '수연': '수현', '수헌': '수현',
    '세훈이': '세훈', '세훈님': '세훈', '세운': '세훈', '세후': '세훈', '체온': '세훈',
    '준석이': '준석', '준석님': '준석', '준섭': '준석',
    '미경이': '미경', '미경님': '미경'
  };
  function aliasIndex(q, names) {
    var canon = MEMBER_ALIAS[squash(q)];
    if (!canon) return -1;
    return (names || []).indexOf(canon);
  }
  function matchPlayer(spoken, names) {
    var q = squash(spoken);
    if (!q || !names || !names.length) return { index: -1, ambiguous: false };
    var aliased = aliasIndex(q, names);
    if (aliased >= 0) return { index: aliased, ambiguous: false };
    var exact = [], loose = [], i;
    for (i = 0; i < names.length; i++) {
      var n = squash(names[i]);
      if (!n) continue;
      if (n === q) exact.push(i);
      else if (n.length >= 2 && q.length >= 2 && (n.indexOf(q) >= 0 || q.indexOf(n) >= 0 || editDist(n, q) <= 1)) loose.push(i);
    }
    if (exact.length === 1) return { index: exact[0], ambiguous: false };
    if (exact.length > 1) return { index: -1, ambiguous: true };
    if (/^(한|하나|두|둘|세|셋|네|넷|다섯|여섯|일곱|여덟|아홉|열)(번|회)$/.test(q)) return { index: -1, ambiguous: false };
    // '3점' '2가자'는 점수·고 횟수다. 이름이 '3번'이어도 자리로 붙이지 않는다.
    if (/점$|가자$|고$/.test(q) && seatIndex(q, names.length) < 0) return { index: -1, ambiguous: false };
    var seat = seatIndex(q, names.length);
    if (seat >= 0) return { index: seat, ambiguous: false };
    if (loose.length === 1) return { index: loose[0], ambiguous: false };
    if (loose.length > 1) return { index: -1, ambiguous: true };
    return { index: -1, ambiguous: false };
  }

  function maskScoreGo(compact) {
    var s = compact.split('');
    function cover(a, b) { for (var i = a; i < b && i < s.length; i++) s[i] = '×'; }
    function coverWord(w) {
      var from = 0, at;
      while ((at = compact.indexOf(w, from)) >= 0) { cover(at, at + w.length); from = at + w.length; }
    }
    Object.keys(GAJA_GO).concat(Object.keys(GO_WORD)).sort(function (a, b) { return b.length - a.length; }).forEach(coverWord);
    coverWord('가자박');
    coverWord('고박');
    compact.replace(/\d+점|\d+가자|\d+고/g, function (m, off) { cover(off, off + m.length); return m; });
    var countWord = '한|하나|두|둘|세|셋|네|넷|다섯|여섯|일곱|여덟|아홉|열|\\d+';
    compact.replace(new RegExp('폭탄(?:을)?(?:' + countWord + ')번', 'g'), function (m, off) { cover(off, off + m.length); return m; });
    compact.replace(new RegExp('(?:흔들기?(?:를)?|흔듦(?:을)?)(?:' + countWord + ')번', 'g'), function (m, off) { cover(off, off + m.length); return m; });
    var at = 0;
    while ((at = compact.indexOf('점', at)) >= 0) {
      for (var len = Math.min(6, at); len >= 1; len--) {
        var chunk = compact.substr(at - len, len);
        var n = /^\d+$/.test(chunk) ? parseInt(chunk, 10) : koNumber(chunk);
        if (n !== null) { cover(at - len, at + 1); break; }
      }
      at += 1;
    }
    return s.join('');
  }

  function findNames(text, names) {
    var hits = [], i;
    var ordered = names.map(function (name, idx) { return { name: name, idx: idx }; })
      .sort(function (a, b) { return squash(b.name).length - squash(a.name).length; });
    var used = [];
    ordered.forEach(function (p) {
      var n = squash(p.name);
      if (n.length < 1) return;
      var from = 0, src = squash(text);
      // search original with spaces removed is lossy for index; scan norm text
    });
    var flat = norm(text);
    var compact = maskScoreGo(flat.replace(/\s/g, ''));
    // map compact index back is hard; search in compact and also spaced form
    ordered.forEach(function (p) {
      var n = squash(p.name);
      if (!n) return;
      var at = compact.indexOf(n);
      if (at < 0) {
        var m = matchPlayer(n, [p.name]);
        // fuzzy: slide window
        for (i = 0; i <= compact.length - n.length; i++) {
          var slice = compact.substr(i, n.length);
          var mm = matchPlayer(slice, names);
          if (mm.index === p.idx) { at = i; break; }
          if (n.length >= 2 && i + n.length <= compact.length && editDist(slice, n) <= 1 && matchPlayer(slice, names).index === p.idx) {
            at = i; break;
          }
        }
      }
      if (at >= 0 && !used.some(function (u) { return at < u.end && at + n.length > u.start; })) {
        var slice = compact.substr(at, n.length);
        used.push({ start: at, end: at + n.length, idx: p.idx, name: names[p.idx], seat: seatIndex(slice, names.length) === p.idx });
      }
    });
    var seatWords = [];
    SEATS.forEach(function (s) {
      if (s.i >= names.length) return;
      s.words.forEach(function (w) { seatWords.push({ w: w, i: s.i }); });
    });
    seatWords.sort(function (a, b) { return b.w.length - a.w.length; });
    seatWords.forEach(function (s) {
      var from = 0, at;
      while ((at = compact.indexOf(s.w, from)) >= 0) {
        if (!used.some(function (u) { return at < u.end && at + s.w.length > u.start; })) {
          used.push({ start: at, end: at + s.w.length, idx: s.i, name: names[s.i], seat: true });
          break;
        }
        from = at + s.w.length;
      }
    });
    Object.keys(MEMBER_ALIAS).sort(function (a, b) { return b.length - a.length; }).forEach(function (alias) {
      var idx = names.indexOf(MEMBER_ALIAS[alias]);
      if (idx < 0) return;
      var from = 0, at;
      while ((at = compact.indexOf(alias, from)) >= 0) {
        if (!used.some(function (u) { return at < u.end && at + alias.length > u.start; })) {
          used.push({ start: at, end: at + alias.length, idx: idx, name: names[idx], seat: false });
          break;
        }
        from = at + alias.length;
      }
    });
    used.sort(function (a, b) { return a.start - b.start; });
    return used;
  }

  function parseVoiceScore(text, names) {
    names = (names || []).map(function (n) { return String(n); });
    var heard = norm(text).replace(/점수\s*반영/g, ' ');
    var applied = [], missed = [], unknown = [];
    var out = {
      heard: heard,
      winner: null,
      winnerIndex: -1,
      score: null,
      go: null,
      shake: null,
      bomb: null,
      giveup: false,
      pi: false,
      gwang: false,
      meong: false,
      gobak: false,
      bakWho: { pi: null, gwang: null, meong: null, gobak: null },
      deadIndexes: [],
      seatWinner: false,
      applied: applied,
      missed: missed,
      ambiguous: []
    };
    if (!heard) {
      missed.push('들은 문장이 없어요');
      return out;
    }

    var compact = prepCompact(squash(heard));
    var nameHits = findNames(compact, names);
    var BAK_TOKENS = [
      { w: '피박광박', pi: 1, gwang: 1 }, { w: '광박피박', pi: 1, gwang: 1 },
      { w: '가자박', gobak: 1 }, { w: '고박', gobak: 1 }, { w: '멍박', meong: 1 }, { w: '멍텔', meong: 1 },
      { w: '광박', gwang: 1 }, { w: '피박', pi: 1 }
    ];

    function nearName(at) {
      var best = null, bestD = 8;
      nameHits.forEach(function (h) {
        var d = Math.min(Math.abs(h.end - at), Math.abs(h.start - at));
        if (d < bestD) { bestD = d; best = h; }
      });
      return best;
    }
    function collectBaks(src) {
      var spans = [], i = 0, t;
      while (i < src.length) {
        var hit = null;
        for (t = 0; t < BAK_TOKENS.length; t++) {
          if (src.indexOf(BAK_TOKENS[t].w, i) === i) { hit = BAK_TOKENS[t]; break; }
        }
        if (!hit) { i++; continue; }
        spans.push({ start: i, end: i + hit.w.length, tok: hit });
        i += hit.w.length;
      }
      var rows = [];
      function gapJoin(gap) {
        var g = String(gap || '').replace(/이랑|하고|그리고|둘다|모두|전부|랑|와|과|도|은|는|이|가|요|를|을|다/g, '');
        return !/[0-9가-힣]/.test(g);
      }
      function addBak(idx, tok) {
        var row = null;
        rows.forEach(function (b) { if (b.idx === idx) row = b; });
        if (!row) { row = { idx: idx, pi: false, gwang: false, meong: false, gobak: false }; rows.push(row); }
        if (tok.pi) row.pi = true;
        if (tok.gwang) row.gwang = true;
        if (tok.meong) row.meong = true;
        if (tok.gobak) row.gobak = true;
      }
      spans.forEach(function (sp) {
        var before = nameHits.filter(function (h) { return h.end <= sp.start; }).sort(function (a, b) { return b.end - a.end; });
        var group = [], cursor = sp.start, ni;
        for (ni = 0; ni < before.length; ni++) {
          if (!gapJoin(src.slice(before[ni].end, cursor))) break;
          group.push(before[ni]);
          cursor = before[ni].start;
        }
        if (!group.length) {
          var after = nameHits.filter(function (h) { return h.start >= sp.end; }).sort(function (a, b) { return a.start - b.start; });
          if (after.length && gapJoin(src.slice(sp.end, after[0].start))) group.push(after[0]);
        }
        group.forEach(function (h) { addBak(h.idx, sp.tok); });
      });
      return { spans: spans, rows: rows };
    }
    function uniqHits(arr) {
      var seen = {}, o = [];
      arr.forEach(function (h) { if (seen[h.idx]) return; seen[h.idx] = 1; o.push(h); });
      return o;
    }
    function closestToScore(cands) {
      var marks = [], at = 0;
      while ((at = compact.indexOf('점', at)) >= 0) { marks.push(at); at += 1; }
      var gj = compact.search(/가자|고/);
      if (gj >= 0) marks.push(gj);
      if (!marks.length) return cands[0];
      var best = cands[0], bestD = 1e9;
      cands.forEach(function (h) {
        marks.forEach(function (m) {
          var d = Math.min(Math.abs(h.end - m), Math.abs(h.start - m));
          if (d < bestD) { bestD = d; best = h; }
        });
      });
      return best;
    }

    var DEAD_WORDS = ['죽었어', '빠졌어', '빠졌다', '사망', '죽음', '죽어', '죽었', '다이', '빠짐', '빠져'];
    function findDeadAt(src) {
      var best = null, i, at;
      for (i = 0; i < DEAD_WORDS.length; i++) {
        at = src.indexOf(DEAD_WORDS[i]);
        if (at < 0) continue;
        if (!best || at < best.at || (at === best.at && DEAD_WORDS[i].length > best.w.length)) best = { at: at, w: DEAD_WORDS[i] };
      }
      return best;
    }
    for (var dg = 0; dg < 6; dg++) {
      var deadHit = findDeadAt(compact);
      if (!deadHit) break;
      var deadWho = nearName(deadHit.at);
      if (deadWho && out.deadIndexes.indexOf(deadWho.idx) < 0) out.deadIndexes.push(deadWho.idx);
      var mask = '';
      for (var mi = 0; mi < deadHit.w.length; mi++) mask += '×';
      compact = compact.slice(0, deadHit.at) + mask + compact.slice(deadHit.at + deadHit.w.length);
    }
    function alive(h) { return out.deadIndexes.indexOf(h.idx) < 0; }
    var bakPack = collectBaks(compact);
    var owner = {};
    bakPack.rows.forEach(function (b) { if (b.pi || b.gwang || b.meong || b.gobak) owner[b.idx] = 1; });
    var seatHits = uniqHits(nameHits.filter(function (h) { return h.seat && alive(h); }));
    var winAt = compact.search(/승리|이겼|이김|이긴/);
    if (winAt < 0) winAt = compact.search(/(?:^|[^가-힣])승(?:[^가-힣]|$)/);
    function takeWinner(h, seat) {
      out.winner = h.name;
      out.winnerIndex = h.idx;
      out.seatWinner = !!seat;
      applied.push('승자 ' + h.name);
    }
    if (winAt >= 0) {
      var who = null, whoD = 8;
      nameHits.forEach(function (h) {
        if (!alive(h)) return;
        var d = Math.min(Math.abs(h.end - winAt), Math.abs(h.start - winAt));
        if (d < whoD) { whoD = d; who = h; }
      });
      if (who) takeWinner(who, who.seat);
      else if (nameHits.filter(alive).length === 1) takeWinner(nameHits.filter(alive)[0], false);
      else if (out.deadIndexes.length === 0) missed.push('승자 이름을 참가자와 맞추지 못했어요');
    } else if (seatHits.length === 1) {
      takeWinner(seatHits[0], true);
    } else if (seatHits.length > 1) {
      var freeSeats = seatHits.filter(function (h) { return !owner[h.idx]; });
      takeWinner(closestToScore(freeSeats.length ? freeSeats : seatHits), true);
    } else {
      var aliveHits = uniqHits(nameHits.filter(alive));
      var free = aliveHits.filter(function (h) { return !owner[h.idx]; });
      if (free.length === 1) takeWinner(free[0], false);
      else if (free.length > 1) takeWinner(closestToScore(free), false);
      else if (aliveHits.length === 1) takeWinner(aliveHits[0], false);
      else if (aliveHits.length > 1) takeWinner(aliveHits[0], false);
    }
    if (out.deadIndexes.length) applied.push('죽음 ' + out.deadIndexes.map(function (i) { return names[i]; }).join(', '));

    function numberBefore(src, marker) {
      var at = 0;
      while ((at = src.indexOf(marker, at)) >= 0) {
        var best = null;
        for (var len = Math.min(6, at); len >= 1; len--) {
          var chunk = src.substr(at - len, len);
          var n = /^\d+$/.test(chunk) ? parseInt(chunk, 10) : koNumber(chunk);
          if (n !== null) { best = n; break; }
        }
        if (best !== null) return best;
        at += marker.length;
      }
      return null;
    }
    var score = numberBefore(compact, '점');
    if (score !== null && score >= 0) {
      out.score = score;
      applied.push('점수 ' + score);
    }

    var go = null;
    var gm = compact.match(/(\d+)\s*고/);
    if (gm) go = parseInt(gm[1], 10);
    if (go === null) {
      var words = Object.keys(GO_WORD).sort(function (a, b) { return b.length - a.length; });
      for (var wi = 0; wi < words.length; wi++) {
        if (compact.indexOf(words[wi]) >= 0) { go = GO_WORD[words[wi]]; break; }
      }
    }
    if (go === null) go = goFromGaja(compact);
    if (go === null) {
      var g2 = compact.match(/고(?:를)?([가-힣]{1,3}|\d+)번/);
      if (g2) go = /^\d+$/.test(g2[1]) ? parseInt(g2[1], 10) : koNumber(g2[1]);
    }
    if (go !== null && go >= 0) {
      out.go = go;
      applied.push('고 ' + go);
    }

    function countOf(label, reNum, reBare) {
      var m = compact.match(reNum);
      if (m) {
        var g = m[1] || m[2];
        if (g) return /^\d+$/.test(g) ? parseInt(g, 10) : koNumber(g);
      }
      if (reBare.test(compact)) return 1;
      return null;
    }
    var shake = countOf('흔들기', /흔들기?(?:를)?([가-힣]{1,3}|\d+)번|흔듦(?:을)?([가-힣]{1,3}|\d+)번/, /흔들기?|흔듦/);
    if (shake !== null) { out.shake = shake; applied.push('흔들기 ' + shake); }
    var bomb = countOf('폭탄', /폭탄(?:을)?([가-힣]{1,3}|\d+)번/, /폭탄/);
    if (bomb !== null) { out.bomb = bomb; applied.push('폭탄 ' + bomb); }

    if (/총통포기|총통을포기/.test(compact)) {
      out.giveup = true;
      applied.push('총통 포기');
    }

    out.baks = [];
    bakPack.spans.forEach(function (sp) {
      if (sp.tok.pi) out.pi = true;
      if (sp.tok.gwang) out.gwang = true;
      if (sp.tok.meong) out.meong = true;
      if (sp.tok.gobak) out.gobak = true;
    });
    bakPack.rows.forEach(function (b) {
      if (b.idx === out.winnerIndex) return;
      if (out.deadIndexes.indexOf(b.idx) >= 0) return;
      out.baks.push(b);
      var bits = [];
      if (b.pi) bits.push('피박');
      if (b.gwang) bits.push('광박');
      if (b.meong) bits.push('멍박');
      if (b.gobak) bits.push('고박');
      if (bits.length) applied.push(names[b.idx] + ' ' + bits.join(' '));
    });
    if (out.pi && !out.baks.some(function (b) { return b.pi; })) applied.push('피박');
    if (out.gwang && !out.baks.some(function (b) { return b.gwang; })) applied.push('광박');
    if (out.meong && !out.baks.some(function (b) { return b.meong; })) applied.push('멍박');
    if (out.gobak && !out.baks.some(function (b) { return b.gobak; })) applied.push('고박');
    ['pi', 'gwang', 'meong', 'gobak'].forEach(function (k) {
      var ids = out.baks.filter(function (b) { return b[k]; }).map(function (b) { return b.idx; });
      if (ids.length === 1) out.bakWho[k] = ids[0];
    });

    var nameScan = coverHits(compact, nameHits);
    nameScan = nameScan.replace(/피박광박|광박피박|가자박|고박|멍텔|멍박|광박|피박|피박이|흔들기|흔듦|흔들|폭탄|총통포기|총통을포기|맞가자|맞고|승리|이겼어|이겼|이김|이긴|점수|점승|죽었어|빠졌어|빠졌다|사망|죽음|죽어|죽었|다이|빠짐|빠져/g, ' ');
    nameScan = nameScan.replace(/(?:열아홉|열여덟|열일곱|열여섯|열다섯|열넷|열셋|열둘|열두|열하나|열한|스물|아홉|여덟|일곱|여섯|다섯|하나|둘|셋|넷|열|한|두|세|네|사|오|육|칠|팔|구|일|이|삼|\d+)(?:점|고|가자|번)/g, ' ');
    nameScan = nameScan.replace(/이랑|하고|그리고|둘다|모두|전부/g, ' ');
    Object.keys(GAJA_GO).concat(Object.keys(GO_WORD)).forEach(function (w) { nameScan = nameScan.split(w).join(' '); });
    nameScan = nameScan.replace(/\d+/g, ' ');
    nameScan.split(/[^가-힣]+/).forEach(function (w) {
      if (w.length >= 2 && koNumber(w) === null) missed.push('없는 이름: ' + w);
    });
    var known = coverHits(compact, nameHits);
    known = known.replace(/피박광박|광박피박|승리|이겼어|이겼|이김|이긴|점수|점승|흔들기|흔듦|흔들|폭탄|피박이|피박|광박|멍텔|멍박|고박|가자박|맞가자|맞고|총통포기|총통을포기|그리고|님이|님|에서|으로|해요|했어|점|고|번/g, ' ');
    known = known.replace(new RegExp(Object.keys(GAJA_GO).sort(function (a, b) { return b.length - a.length; }).join('|') + '|\\d+가자', 'g'), ' ');
    known = known.replace(/\d+/g, ' ').replace(/\s+/g, ' ').trim();
    if (known && /[가-힣]{2,}/.test(known)) {
      known.split(' ').forEach(function (w) {
        if (w && /[가-힣]{2,}/.test(w) && koNumber(w) === null && !GO_WORD[w + '고'] && DIGIT[w] === undefined) unknown.push(w);
      });
    }
    if (unknown.length) missed.push('못 알아들은 말: ' + unknown.join(', '));
    out.unknown = unknown;
    if (out.score === null && out.go === null && !out.pi && !out.gwang && !out.meong && !out.gobak && out.shake === null && out.bomb === null && !out.giveup && out.winnerIndex < 0) {
      missed.push('점수·고·박을 찾지 못했어요');
    }
    out.missed = missed;
    return out;
  }

  function optNum(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Math.floor(+v);
    if (!isFinite(n) || n < 0) return null;
    return n;
  }
  function asBool(v) { return v === true || v === 'true' || v === 1 || v === '1'; }

  // Gemini JSON을 화면 칸에 넣는 값으로 바꾼다. 정산은 하지 않는다.
  function aiJsonToVoice(json, names) {
    json = json || {};
    names = (names || []).map(function (n) { return String(n); });
    var applied = [], missed = [];
    var winnerName = String(json.winner || '').trim();
    var wm = winnerName ? matchPlayer(winnerName, names) : { index: -1, ambiguous: false };
    var deadName = String(json.dead || '').trim();
    var dm = deadName ? matchPlayer(deadName, names) : { index: -1, ambiguous: false };
    var out = {
      heard: '',
      winner: wm.index >= 0 ? names[wm.index] : null,
      winnerIndex: wm.index,
      score: optNum(json.score),
      go: optNum(json.go),
      shake: optNum(json.shake),
      bomb: optNum(json.bomb),
      giveup: asBool(json.giveup),
      pi: asBool(json.pi),
      gwang: asBool(json.gwang),
      meong: asBool(json.meong),
      gobak: asBool(json.gobak),
      bakWho: { pi: null, gwang: null, meong: null, gobak: null },
      deadIndexes: dm.index >= 0 ? [dm.index] : [],
      seatWinner: false,
      itemKind: (function () {
        var k = String(json.command || '').trim();
        return { dead: 1, gpdead: 1, gwang: 1, cheot: 1, yeon2: 1, yeon3: 1, final3: 1, fine: 1, fool: 1, calc: 1, next: 1, undo: 1, start: 1 }[k] ? k : '';
      })(),
      itemWho: (function () {
        var w = String(json.commandWho || '').trim();
        if (!w) return -1;
        var m = matchPlayer(w, names);
        return m.index;
      })(),
      itemCount: (function () {
        var n = optNum(json.commandCount);
        return n === null ? 1 : n;
      })(),
      uiLabel: String(json.uiLabel || '').trim(),
      uiValue: optNum(json.uiValue),
      applied: applied,
      missed: missed
    };
    if (wm.index >= 0) applied.push('승자 ' + names[wm.index]);
    else if (winnerName) missed.push('승자 이름을 참가자와 맞추지 못했어요');
    else if (wm.ambiguous) missed.push('승자가 여러 명과 비슷해요');
    if (dm.index >= 0) applied.push('죽음 ' + names[dm.index]);
    else if (deadName) missed.push('죽음 대상을 참가자와 맞추지 못했어요');
    if (out.score !== null) applied.push('점수 ' + out.score);
    if (out.go !== null) applied.push('고 ' + out.go);
    if (out.shake !== null) applied.push('흔들기 ' + out.shake);
    if (out.bomb !== null) applied.push('폭탄 ' + out.bomb);
    if (out.giveup) applied.push('총통 포기');
    function who(flag, key, label) {
      if (!out[flag]) return;
      applied.push(label);
      var spoken = String(json[key] || '').trim();
      if (!spoken) return;
      var m = matchPlayer(spoken, names);
      if (m.index >= 0 && m.index !== out.winnerIndex) out.bakWho[flag] = m.index;
      else if (spoken) missed.push(label + ' 대상을 참가자와 맞추지 못했어요');
    }
    who('pi', 'piWho', '피박');
    who('gwang', 'gwangWho', '광박');
    who('meong', 'meongWho', '멍박');
    who('gobak', 'gobakWho', '고박');
    out.baks = [];
    (Array.isArray(json.losers) ? json.losers : []).forEach(function (row) {
      row = row || {};
      var spoken = String(row.who || '').trim();
      if (!spoken) return;
      var m = matchPlayer(spoken, names);
      if (m.ambiguous) { missed.push('모호한 이름: ' + spoken); return; }
      if (m.index < 0) { missed.push('없는 이름: ' + spoken); return; }
      if (m.index === out.winnerIndex) return;
      var b = { idx: m.index, pi: asBool(row.pi), gwang: asBool(row.gwang), meong: asBool(row.meong), gobak: asBool(row.gobak) };
      if (!(b.pi || b.gwang || b.meong || b.gobak)) return;
      out.baks.push(b);
      if (b.pi) out.pi = true;
      if (b.gwang) out.gwang = true;
      if (b.meong) out.meong = true;
      if (b.gobak) out.gobak = true;
      applied.push(names[m.index] + ' ' + ['pi', 'gwang', 'meong', 'gobak'].filter(function (k) { return b[k]; }).map(function (k) { return { pi: '피박', gwang: '광박', meong: '멍박', gobak: '고박' }[k]; }).join(' '));
    });
    if (out.baks.length) {
      out.bakWho = { pi: null, gwang: null, meong: null, gobak: null };
      ['pi', 'gwang', 'meong', 'gobak'].forEach(function (k) {
        var ids = out.baks.filter(function (b) { return b[k]; }).map(function (b) { return b.idx; });
        if (ids.length === 1) out.bakWho[k] = ids[0];
      });
    }
    var unk = json.unknown;
    if (Array.isArray(unk)) {
      var words = unk.map(function (x) { return String(x || '').trim(); }).filter(Boolean);
      if (words.length) missed.push('못 알아들은 말: ' + words.join(', '));
    }
    if (out.score === null && out.go === null && !out.pi && !out.gwang && !out.meong && !out.gobak && out.shake === null && out.bomb === null && !out.giveup && out.winnerIndex < 0) {
      missed.push('점수·고·박을 찾지 못했어요');
    }
    return out;
  }

  // 정확한 심판·점수반영은 문장 어디든, 그중 마지막 뒤만 명령. 비슷한 발음은 맨 앞에서만.
  var WAKE_ANY = ['점수반영', '심판아', '심판님', '심판요', '심판'];
  var WAKE_START = ['심파나', '심파요', '신판', '심반', '심팔', '시판', '심편', '심평'];
  var WAKE_SCORE = ['점수반영해', '점수반여', '점수반형', '점수반연', '점수변영', '점수반엉', '점수넣어', '반영해', '환영해', '반여', '환영', '반영'];
  var WAKE_LOOSE = ['점수반영', '반영해', '환영해', '점수넣어'];
  function looseScorePrefix(compact) {
    var best = null, t, len, slice, d, lo, hi;
    for (t = 0; t < WAKE_LOOSE.length; t++) {
      lo = Math.max(2, WAKE_LOOSE[t].length - 1);
      hi = Math.min(compact.length, WAKE_LOOSE[t].length + 1);
      for (len = lo; len <= hi; len++) {
        slice = compact.slice(0, len);
        d = editDist(slice, WAKE_LOOSE[t]);
        if (d > 1) continue;
        if (!best || d < best.dist || (d === best.dist && len > best.len)) best = { len: len, dist: d, word: WAKE_LOOSE[t], slice: slice };
      }
    }
    return best;
  }
  function wakeNear(text) {
    var compact = squash(norm(text));
    var targets = ['점수반영', '반영해', '환영해', '심판', '점수넣어'];
    var best = { word: '점수반영', dist: compact ? 99 : 0, slice: '' };
    var limit = Math.min(compact.length, 6), len, t, slice, d;
    for (len = 2; len <= limit; len++) {
      slice = compact.slice(0, len);
      for (t = 0; t < targets.length; t++) {
        d = editDist(slice, targets[t]);
        if (d < best.dist) best = { word: targets[t], dist: d, slice: slice };
      }
    }
    best.why = best.slice ? (best.word + '과 거리 ' + best.dist + ' (' + best.slice + ')') : '호출어 없음';
    return best;
  }
  function takeWake(text) {
    var heard = norm(text);
    if (!heard) return { heard: '', wake: false, command: '', wakeOnly: false, wakeWord: '' };
    var compact = '';
    var map = [];
    for (var i = 0; i < heard.length; i++) {
      if (heard.charAt(i) === ' ') continue;
      map[compact.length] = i;
      compact += heard.charAt(i);
    }
    var bestAt = -1, bestWord = '';
    function consider(w, at) {
      if (at < 0) return;
      if (at > bestAt || (at === bestAt && w.length > bestWord.length)) { bestAt = at; bestWord = w; }
    }
    WAKE_ANY.forEach(function (w) {
      var from = 0, at;
      while ((at = compact.indexOf(w, from)) >= 0) { consider(w, at); from = at + 1; }
    });
    WAKE_START.forEach(function (w) {
      if (compact.indexOf(w) === 0) consider(w, 0);
    });
    WAKE_SCORE.forEach(function (w) {
      if (compact.indexOf(w) === 0) consider(w, 0);
    });
    if (bestAt < 0) {
      var loose = looseScorePrefix(compact);
      if (loose) { bestAt = 0; bestWord = loose.slice; }
    }
    if (bestAt < 0) {
      var near = wakeNear(heard);
      return { heard: heard, wake: false, command: '', wakeOnly: false, wakeWord: '', near: near, why: near.why };
    }
    var end = bestAt + bestWord.length;
    var heardEnd = (map[end - 1] || 0) + 1;
    var command = heard.slice(heardEnd).replace(/^[\s,]+/, '').trim();
    return { heard: heard, wake: true, command: command, wakeOnly: !command, wakeWord: bestWord };
  }
  function wakeFromAlts(alts, opts) {
    var list = [];
    (alts || []).forEach(function (a) { a = String(a || '').trim(); if (a && list.indexOf(a) < 0) list.push(a); });
    if (!list.length) return wakeGate('', opts);
    var i, silent = null;
    for (i = 0; i < list.length; i++) {
      var g = wakeGate(list[i], opts);
      if (g.act && g.act !== 'silent') return g;
      silent = g;
    }
    return silent || { act: 'silent' };
  }
  function wakeMissHot(heard, names) {
    var c = squash(norm(heard));
    if (!c) return false;
    if (/심판|점수반영|신판|심반|심팔|시판|심편|심평|심파/.test(c)) return true;
    var i, n;
    for (i = 0; i < (names || []).length; i++) {
      n = squash(names[i]);
      if (n && c.indexOf(n) >= 0) return true;
    }
    var aliases = Object.keys(MEMBER_ALIAS);
    for (i = 0; i < aliases.length; i++) {
      if (c.indexOf(aliases[i]) >= 0) return true;
    }
    return false;
  }
  function handHasDeadStep(liveCount) {
    return (+liveCount || 0) >= 4;
  }
  // 호출어 마이크를 켤 구간. 4명 이상이면 죽음 선택부터, 그보다 적으면 그 판 첫 화면부터. 점수 반영이 끝나면 수동도 끈다.
  function wakeWindow(flags, event, liveCount) {
    flags = flags || {};
    var manual = !!flags.manual;
    var active = !!flags.active;
    var dead = handHasDeadStep(liveCount);
    event = String(event || '');
    if (event === 'manual-on') {
      manual = true;
      active = true;
    } else if (event === 'manual-off') {
      manual = false;
      active = false;
    } else if (event === 'hand-done') {
      manual = false;
      active = !dead;
    } else if (event === 'dead-open' || event === 'score-open') {
      active = true;
    } else if (event === 'hand-open') {
      manual = false;
      active = !dead;
    } else if (event === 'boot') {
      manual = false;
      if (flags.scoring || flags.deadChosen || !dead) active = true;
      else active = false;
    }
    return { manual: manual, active: active, deadStep: dead, idle: !active };
  }
  function wakeMissAllow(lastT, now, heard, opts) {
    heard = String(heard || '').trim();
    lastT = +lastT || 0;
    now = +now || 0;
    opts = opts || {};
    if (squash(heard).length < 2) return { ok: false, t: lastT };
    if (!wakeMissHot(heard, opts.names) && lastT && now - lastT < 15000) return { ok: false, t: lastT };
    return { ok: true, t: now };
  }

  function bareScoreCommand(text, names) {
    var c = prepCompact(squash(norm(text)));
    if (!c) return false;
    var hasPoint = /\d+점/.test(c) || /(한|하나|두|둘|세|셋|네|넷|다섯|여섯|일곱|여덟|아홉|열)점/.test(c);
    var hasWin = /점승|승리|이겼|이김|이긴/.test(c);
    if (!hasPoint || !hasWin) return false;
    if (/\d+번/.test(c)) return true;
    var i, n, keys;
    for (i = 0; i < (names || []).length; i++) {
      n = squash(names[i]);
      if (n && c.indexOf(n) >= 0) return true;
    }
    keys = Object.keys(MEMBER_ALIAS);
    for (i = 0; i < keys.length; i++) if (c.indexOf(keys[i]) >= 0) return true;
    return false;
  }
  function bareDeadCommand(text, names) {
    var cmd = parseVoiceCommand(text, names || []);
    if (!cmd || cmd.kind !== 'dead') return false;
    if (cmd.whoIndex >= 0) return true;
    return /\d+번/.test(squash(norm(text)));
  }
  // 호출어 대기가 켜져 있을 때의 반응. 듣기 구간에서는 점수 명령이면 호출어가 없어도 받는다.
  function wakeGate(text, opts) {
    opts = opts || {};
    if (opts.confirming) return { act: 'confirm' };
    var hit = takeWake(text);
    if (!hit.wake && !opts.hot) {
      if (bareScoreCommand(text, opts.names)) return { act: 'speak', text: String(text || '').trim(), bare: 'score' };
      if (opts.deadStage && bareDeadCommand(text, opts.names)) return { act: 'speak', text: String(text || '').trim(), bare: 'dead' };
      return { act: 'silent', heard: hit.heard || '', why: hit.why || '호출어 없음', near: hit.near || null };
    }
    if (hit.wake && hit.wakeOnly) return { act: 'arm', heard: hit.heard };
    var said = hit.wake ? (hit.command || '') : String(text || '').trim();
    if (!said) return { act: 'arm', heard: hit.heard || '' };
    return { act: 'speak', text: said };
  }

  var CONFIRM_NO = ['하지마', '하지말아', '취소해', '틀렸어', '틀려', '아니요', '아니야', '잠깐대기', '취소', '잠깐', '대기', '다시', '싫어', '아냐', '아니', '안돼', '안해', '노'];
  var CONFIRM_YES = ['오케이', 'okay', '오케', '예스', '맞아요', '맞아', '당연하지', '당연', '그러자', '그래', '좋아요', '좋아', '반영해', '적용해', '해줘', '확인', '고고', 'ㄱㄱ', '가자', '네네', '네에', '내에', '예에', '넨', '웅', '엉', '응', '네', '내', '예', '에', '대', '때', '어', '해', '고', '가', '동', '반영', 'ok'];
  function confirmWordsAt(s, i) {
    var list = CONFIRM_NO.concat(CONFIRM_YES), best = '', k;
    for (k = 0; k < list.length; k++) {
      if (s.indexOf(list[k], i) === i && list[k].length > best.length) best = list[k];
    }
    return best;
  }
  function confirmStripWake(s) {
    return squash(norm(s)).replace(/점수반영|심판아|심판님|심판요|심파나|심파요|심판/g, '');
  }
  function confirmIsRevise(text) {
    var c = confirmStripWake(text);
    if (!c) return false;
    var hasScore = /[0-9가-힣]+점|\d+고|\d+가자|[가-힣]가자/.test(c);
    if (!hasScore) return false;
    if (/\d+번/.test(c)) return true;
    var left = c.replace(/점수반영|점|\d+고|\d+가자|[가-힣]{1,2}가자|\d+/g, '');
    CONFIRM_NO.concat(CONFIRM_YES).forEach(function (w) { left = left.split(w).join(''); });
    return /[가-힣]{2,}/.test(left);
  }
  // 확인창 대답. 긍정과 부정이 같이 있으면 부정. 이름과 점수가 있으면 수정이라 답이 아니다.
  function judgeVoiceConfirm(text) {
    if (confirmIsRevise(text)) return null;
    var compact = confirmStripWake(text);
    if (!compact) return null;
    var i = 0, yes = false, no = false;
    while (i < compact.length) {
      var w = confirmWordsAt(compact, i);
      if (!w) { i++; continue; }
      if ((w === '고' || w === '가' || w === '가자') && i > 0 && /[0-9한두세네일이삼사오육칠팔구]/.test(compact.charAt(i - 1))) { i++; continue; }
      if (w.length === 1) {
        var prevHangul = i > 0 && /[가-힣]/.test(compact.charAt(i - 1));
        var nextKnown = i + 1 < compact.length && confirmWordsAt(compact, i + 1);
        var nextHangul = i + 1 < compact.length && /[가-힣]/.test(compact.charAt(i + 1));
        var glued = prevHangul && { '에': 1, '대': 1, '때': 1, '가': 1, '고': 1, '어': 1, '해': 1, '동': 1 }[w];
        if (glued || (nextHangul && !nextKnown)) { i++; continue; }
      }
      if (CONFIRM_NO.indexOf(w) >= 0) no = true;
      else yes = true;
      i += w.length;
    }
    if (no) return 'no';
    if (yes) return 'yes';
    return null;
  }
  function confirmFromAlts(alts) {
    var list = [];
    (alts || []).forEach(function (a) { a = String(a || '').trim(); if (a && list.indexOf(a) < 0) list.push(a); });
    if (!list.length) return null;
    var i, yes = false, no = false, revise = false;
    for (i = 0; i < list.length; i++) {
      if (confirmIsRevise(list[i])) revise = true;
      var j = judgeVoiceConfirm(list[i]);
      if (j === 'yes') yes = true;
      else if (j === 'no') no = true;
    }
    if (yes) return 'yes';
    if (no) return 'no';
    if (revise) return null;
    return null;
  }
  function isConfirmEcho(heard, spoken) {
    var a = squash(norm(heard)), b = squash(norm(spoken));
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.length >= 6 && (b.indexOf(a) >= 0 || a.indexOf(b) >= 0)) return true;
    if (/할까요|누를까요/.test(a) && !/반영해|적용해|취소해|하지마/.test(a)) return true;
    return false;
  }
  function confirmEarPlan(wakeListening) {
    return wakeListening ? 'resume-wake' : 'start-confirm';
  }
  function judgeConfirmIntent(json) {
    var v = String(json && json.intent || '').trim().toUpperCase();
    if (v === 'YES') return 'yes';
    if (v === 'NO') return 'no';
    if (v === 'UNCLEAR') return 'unclear';
    return null;
  }
  // Gemini가 YES/NO/UNCLEAR를 주면 그 뜻. 키 없음·오류·시간 초과면 단어 목록.
  function confirmDecision(heard, geminiResult, alts) {
    var list = (alts && alts.length) ? alts : [heard];
    var local = confirmFromAlts(list);
    if (local === 'yes' || local === 'no') return local;
    var ri, revise = false;
    for (ri = 0; ri < list.length; ri++) if (confirmIsRevise(list[ri])) revise = true;
    if (revise) return null;
    if (geminiResult && geminiResult.ok) {
      var intent = judgeConfirmIntent(geminiResult.json);
      if (intent === 'yes' || intent === 'no') return intent;
      if (intent === 'unclear') return 'unclear';
    }
    return local;
  }
  function confirmIntentPrompt(question, answer) {
    return '고스톱 확인창 대답의 뜻만 JSON으로 정해. intent는 YES, NO, UNCLEAR 중 하나.\n' +
      'YES는 반영·적용·동의·진행. NO는 취소·거절·대기·잠깐·싫어. 긍정과 부정이 같이 있으면 NO.\n' +
      '어느 쪽인지 모르면 UNCLEAR. 앞에 붙은 심판·점수반영은 호출어라 무시해.\n' +
      '질문: ' + String(question || '') + '\n' +
      '대답: ' + String(answer || '');
  }
  function commandPrompt(text, names, labels) {
    names = names || [];
    labels = (labels || []).map(function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); }).filter(Boolean).slice(0, 40);
    return '고스톱 판 입력을 JSON으로만 해석해. 참가자(앞에서부터 1번): ' + names.map(function (n, i) { return (i + 1) + '번 ' + n; }).join(', ') + '.\n' +
      '항목은 이 페이지에 있는 것만: winner(승자, 참가자 이름 또는 1번·2번 같은 번호, 없으면 빈 문자열), score(점수, 없으면 -1), go(고 횟수, 없으면 -1), shake(흔들기 횟수, 없으면 -1), bomb(폭탄 횟수, 없으면 -1), giveup(총통 포기), pi(피박), gwang(광박), meong(멍박), gobak(고박), piWho/gwangWho/meongWho/gobakWho(그 박을 당한 참가자 이름 또는 번호, 없으면 빈 문자열), unknown(알아듣지 못한 말 배열).\n' +
      '번호 호칭은 자리입니다. 1번·일번·첫번째는 첫 참가자, 2번·이번·두번째는 둘째 참가자입니다. 이름이 1번이 아니어도 "1번 승리"는 첫 참가자입니다.\n' +
      '맨 앞에 나오는 N번이 주어이자 승자입니다. 3점·2가자·2고처럼 점수나 고 횟수 앞의 숫자는 플레이어 번호가 아닙니다. 예: "1번 2가자 3점 승리" → winner는 1번, go 2, score 3. 3점을 3번으로 읽지 마세요.\n' +
      '죽음·죽어·죽었으면 dead에 그 사람 이름이나 N번을 넣으세요. 예: "2번 죽음" → dead는 2번, winner는 빈 문자열. 승자와 죽음이 같이 있으면 승자는 맨 앞 N번, dead는 죽음 옆 사람입니다.\n' +
      '자유로운 말투도 이해해. 예: "철수가 이고하고 피박 씌워서 다섯 점 났어" → winner 철수, go 2, pi true, score 5.\n' +
      '이 모임은 고가 영어 go라서 말하면 벌금이 있다. 그래서 고가 들어간 말을 가자로 바꿔 말한다. 고가 들어간 다른 말도 같은 식으로 바뀔 수 있다.\n' +
      '맞가자=맞고(게임 이름. 고 횟수도 고박도 아님). 삼가자=쓰리고=go 3. 한가자·일가자=원고/일고=go 1. 두가자·이가자=투고/이고=go 2. 네가자·사가자=포고/사고=go 4. 다섯가자·오가자=오고=go 5. 여섯가자·육가자=go 6처럼 N가자=고 N번. 가자박=고박.\n' +
      '예: "철수가 두가자하고 가자박에 다섯 점" → winner 철수, go 2, gobak true, score 5. "1번이 삼가자 피박 다섯 점" → winner 1번, go 3, pi true, score 5.\n' +
      '패자가 여러 명이면 losers 배열에 사람마다 넣으세요. who는 이름이나 N번, pi 피박, gwang 광박, meong 멍박(멍텔), gobak 고박(가자박). 예: "세훈 5점 2가자 준석 피박 수현 피박광박" → winner 세훈, score 5, go 2, losers [{who:"준석",pi:true},{who:"수현",pi:true,gwang:true}]. 2가자·두가자·이가자=go 2, 한가자·일가자=go 1, 삼가자=go 3. 어순이 바뀌어도 점수·고 옆의 박 없는 사람이 승자고, 박 바로 옆 사람이 그 박을 당합니다. 일부만 말해도 있는 항목만 채우세요. 참가자에 없는 이름이나 누구인지 모르면 unknown에 넣고 losers에는 넣지 마세요.\n' +
      '이 모임 멤버는 수현, 준석, 세훈, 미경 네 명입니다. 발음이 비슷하면 그 멤버로 맞추세요. 수연·수헌·수현이=수현, 세운·세후·세훈이=세훈, 준섭·준석이=준석, 미경이=미경.\n' +
      '이름과 점수가 붙어도 됩니다. "미경4점", "미경사점" → winner 미경, score 4. "미경 3점승", "삼점승", "3점 승리", "3점으로 승"도 그 사람 점수와 승리입니다. "승"이 다음 이름에 붙어도 그 이름입니다. "승세훈"·"승세운"은 세훈입니다.\n' +
      '박이 하나이고 그 앞에 이름이 여러 명이면 그 이름 모두입니다. "미경4점 준석 세훈 피박", "준석이랑 세훈 피박", "준석 세훈 둘다 피박" → 준석과 세훈 둘 다 pi. 피바·피빡·피 박·피박이=피박, 광바·광빡=광박. 미경·준석·세훈·수현은 참가자 이름 그대로 맞추세요.\n' +
      '폭탄은 bomb, 흔들기·흔듦은 shake입니다. 서로 바꾸지 마세요. "세훈 3점 폭탄" → winner 세훈, score 3, bomb 1. "폭탄 2번"·"폭탄 두번" → bomb 2. "흔들기 두 번" → shake 2. 횟수 앞의 N번은 사람 번호가 아닙니다.\n' +
      '점수 없이 판 중 명령만 말하면 command에 dead, gpdead, gwang, cheot, yeon2, yeon3, final3, fine, fool 중 하나를 넣고 commandWho에 그 사람, 벌금·멍청이·광 개수는 commandCount에 넣으세요. 점수나 승리가 있으면 command는 빈 문자열입니다.\n' +
      '죽음=dead, 광팔이죽음=gpdead(광 0개로 쉼). 광을 N개 판 것은 gwang입니다. "준석 광팔이 3개", "광팔이 준석 두개", "1번 광 세개 팔아", "준석 광 2개" → command gwang, commandWho 그 사람, commandCount 개수. 한·두·세·네·하나·둘·셋·넷과 숫자 모두 개수입니다. 0개만 gpdead입니다.\n' +
      '정해진 문장이 아니어도 뜻을 기존 동작으로 옮겨. "쉬게 해줘"·"이번 판 빠져"는 dead, "벌금 물려"는 fine, "광 세 장"은 gwang count 3, "첫 뻑"은 cheot, "두 번 연속 뻑"은 yeon2, "세 번 연속 뻑"은 yeon3, "마지막 세 뻑"은 final3, "멍청이"는 fool.\n' +
      '첫뻑=cheot, 연뻑·2연뻑=yeon2, 3뻑·3연뻑=yeon3, 최종3뻑=final3, 벌금=fine, 멍청이=fool. 예: "벌금 2번 세번" → command fine, commandWho 2번, commandCount 3. "준석 죽음"·"준석이 죽음"·"준석님 죽음"은 dead, commandWho 준석.\n' +
      '화면 버튼 말은 command에 calc(계산하기·계산해·정산해), next(다음), undo(되돌리기), start(판 시작·다음 판)를 넣으세요. 사람 이름은 비웁니다. 앞에 붙은 심판·점수반영은 호출어라 무시하세요.\n' +
      '지금 화면에 보이는 조작: ' + (labels.length ? labels.join(', ') : '없음') + '.\n' +
      '이 중 하나를 누르거나 칸의 숫자를 바꾸라는 말이면 command는 비우고 uiLabel에 목록의 글자를 그대로, 숫자를 말하면 uiValue에 그 숫자(없으면 -1)를 넣으세요. 목록에 없는 버튼은 만들지 마세요.\n' +
      '말한 문장:\n' + text;
  }
  var ITEM_KIND = { dead: 1, gpdead: 1, gwang: 1, cheot: 1, yeon2: 1, yeon3: 1, final3: 1, fine: 1, fool: 1 };
  var BUTTON_KIND = { calc: 1, next: 1, undo: 1, start: 1 };
  function handUsable(p) {
    if (!p) return false;
    return p.winnerIndex >= 0 || p.score !== null || p.go !== null || p.pi || p.gwang || p.meong || p.gobak || p.shake !== null || p.bomb !== null || p.giveup || (p.deadIndexes && p.deadIndexes.length);
  }
  function actionFromAi(p, controls) {
    if (!p) return null;
    var handCore = p.winnerIndex >= 0 || p.go !== null || p.pi || p.gwang || p.meong || p.gobak || p.shake !== null || p.bomb !== null || p.giveup;
    if (p.itemKind && ITEM_KIND[p.itemKind] && !handCore && p.score === null) {
      var who = p.itemWho;
      if (!(who >= 0) && p.deadIndexes && p.deadIndexes.length && (p.itemKind === 'dead' || p.itemKind === 'gpdead')) who = p.deadIndexes[0];
      return { type: 'item', kind: p.itemKind, whoIndex: who, count: p.itemKind === 'gwang' ? p.itemCount : (p.itemCount > 0 ? p.itemCount : 1) };
    }
    if (p.itemKind && BUTTON_KIND[p.itemKind] && !handCore && p.score === null) return { type: 'button', kind: p.itemKind };
    if (handCore) return { type: 'hand', parsed: p };
    if (p.uiLabel) {
      var m = matchVoiceUi(p.uiLabel, controls || []);
      if (m.ambiguous && m.ambiguous.length > 1) {
        return { type: 'ambiguous', labels: m.ambiguous.map(function (i) { return controls[i].label; }) };
      }
      if (m.index >= 0) {
        var c = controls[m.index];
        return { type: 'ui', index: m.index, label: c.label, kind: c.kind, value: p.uiValue };
      }
    }
    if (p.score !== null) return { type: 'hand', parsed: p };
    if (p.deadIndexes && p.deadIndexes.length) return { type: 'item', kind: 'dead', whoIndex: p.deadIndexes[0], count: 1 };
    return null;
  }
  function ruleAction(text, names, controls) {
    var cmd = parseVoiceCommand(text, names);
    if (cmd && cmd.kind) return { type: 'item', kind: cmd.kind, whoIndex: cmd.whoIndex, count: cmd.count };
    var btn = parseVoiceButton(text);
    if (btn && btn.kind) return { type: 'button', kind: btn.kind };
    var probe = parseVoiceScore(text, names);
    var handish = probe.winnerIndex >= 0 || probe.seatWinner || (probe.deadIndexes && probe.deadIndexes.length);
    var uiCue = /선택|체크|눌러|해줘|전체화면|기록보기|새게임|계산|정산|되돌|다음/.test(squash(norm(text)));
    if ((uiCue || !handish) && controls && controls.length) {
      var m = matchVoiceUi(text, controls);
      if (m.ambiguous && m.ambiguous.length > 1) {
        return { type: 'ambiguous', labels: m.ambiguous.map(function (i) { return controls[i].label; }) };
      }
      if (m.index >= 0) {
        var c = controls[m.index];
        return { type: 'ui', index: m.index, label: c.label, kind: c.kind, value: m.value };
      }
    }
    if (handUsable(probe)) return { type: 'hand', parsed: probe };
    return null;
  }
  // 키가 있고 Gemini가 동작을 주면 그걸 쓰고, 없거나 비면 규칙 해석.
  function commandDecision(text, names, controls, geminiResult) {
    controls = controls || [];
    names = names || [];
    var deadFirst = parseVoiceCommand(text, names);
    if (deadFirst && deadFirst.kind === 'dead' && deadFirst.whoIndex >= 0 && !/점|승리|이겼|이김/.test(squash(norm(text)))) {
      return { source: 'rule', action: { type: 'item', kind: 'dead', whoIndex: deadFirst.whoIndex, count: 1 } };
    }
    var ppeokFirst = parseVoiceCommand(text, names);
    if (ppeokFirst && (ppeokFirst.kind === 'cheot' || ppeokFirst.kind === 'yeon2' || ppeokFirst.kind === 'yeon3' || ppeokFirst.kind === 'final3')) {
      var aiPpeok = null;
      if (geminiResult && geminiResult.ok) aiPpeok = actionFromAi(aiJsonToVoice(geminiResult.json, names), controls);
      if (aiPpeok && aiPpeok.type === 'item' && aiPpeok.kind === ppeokFirst.kind && !(ppeokFirst.whoIndex >= 0) && aiPpeok.whoIndex >= 0) {
        return { source: 'ai', action: aiPpeok };
      }
      return { source: 'rule', action: { type: 'item', kind: ppeokFirst.kind, whoIndex: ppeokFirst.whoIndex, count: ppeokFirst.count } };
    }
    if (geminiResult && geminiResult.ok) {
      var parsed = aiJsonToVoice(geminiResult.json, names);
      var act = actionFromAi(parsed, controls);
      if (act && act.type === 'hand') {
        var ruleHand = parseVoiceScore(text, names);
        if (ruleHand.deadIndexes && ruleHand.deadIndexes.length && act.parsed) {
          act.parsed.deadIndexes = ruleHand.deadIndexes.slice();
          if (act.parsed.winnerIndex >= 0 && ruleHand.deadIndexes.indexOf(act.parsed.winnerIndex) >= 0) {
            if (ruleHand.winnerIndex >= 0 && ruleHand.deadIndexes.indexOf(ruleHand.winnerIndex) < 0) {
              act.parsed.winner = names[ruleHand.winnerIndex];
              act.parsed.winnerIndex = ruleHand.winnerIndex;
            } else {
              act.parsed.winner = null;
              act.parsed.winnerIndex = -1;
            }
          } else if (!(act.parsed.winnerIndex >= 0) && ruleHand.winnerIndex >= 0 && ruleHand.deadIndexes.indexOf(ruleHand.winnerIndex) < 0) {
            act.parsed.winner = names[ruleHand.winnerIndex];
            act.parsed.winnerIndex = ruleHand.winnerIndex;
          }
          if (act.parsed.score == null && ruleHand.score != null) act.parsed.score = ruleHand.score;
        }
        if (!(parsed.baks && parsed.baks.length) && ruleHand.baks && ruleHand.baks.length) {
          parsed.baks = ruleHand.baks;
          parsed.bakWho = ruleHand.bakWho;
          ['pi', 'gwang', 'meong', 'gobak'].forEach(function (k) { if (ruleHand[k]) parsed[k] = true; });
        }
        if (parsed.shake === null && ruleHand.shake !== null) parsed.shake = ruleHand.shake;
        if (parsed.bomb === null && ruleHand.bomb !== null) parsed.bomb = ruleHand.bomb;
      }
      if (act) return { source: 'ai', action: act };
    }
    var rule = ruleAction(text, names, controls);
    if (rule) return { source: 'rule', action: rule };
    return { source: 'none', action: null };
  }

  var COUNT_WORD = { '한': 1, '하나': 1, '두': 2, '둘': 2, '세': 3, '셋': 3, '네': 4, '넷': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9, '열': 10 };
  function normPpeok(s) {
    var finalMarks = [], yeon3 = [];
    s = String(s || '').replace(/최종3뻑|최종삼뻑|최종세뻑/g, function () { finalMarks.push(1); return '\u0001'; });
    s = s.replace(/3연뻑|삼연뻑|세연뻑|삼벅|세벅|3벅|3뻑|삼뻑|세뻑/g, function () { yeon3.push(1); return '\u0002'; });
    s = s.replace(/2연뻑|이연뻑|두연뻑|2연벅|연벅|연박|연뻑/g, '2연뻑')
      .replace(/첫번째뻑|첵보|척박|첫박|첫빡|처뻑|첫벌|첫보|첫벅|첫뻑/g, '첫뻑');
    return s.replace(/\u0002/g, '3연뻑').replace(/\u0001/g, '최종3뻑');
  }
  function nameTailCheot(compact, names) {
    if (!/첫$/.test(compact) || /첫뻑$/.test(compact)) return false;
    var base = compact.slice(0, -1), i, n;
    for (i = 0; i < (names || []).length; i++) {
      n = squash(names[i]);
      if (n && base.slice(-n.length) === n) return true;
    }
    return false;
  }
  // 판 중 단독 명령. 점수·승리가 있으면 판 입력이지 명령이 아니다. 이름 뒤 첫뻑은 점수보다 앞선다.
  function parseVoiceCommand(text, names) {
    names = (names || []).map(function (n) { return String(n); });
    var heard = norm(text);
    var compact = normPpeok(squash(heard));
    if (!compact) return null;
    var ppeokKind = /최종3뻑/.test(compact) ? 'final3' : (/3연뻑/.test(compact) ? 'yeon3' : (/2연뻑/.test(compact) ? 'yeon2' : ((/첫뻑/.test(compact) || nameTailCheot(compact, names)) ? 'cheot' : '')));
    if (!ppeokKind && /(?:뻑|벅)/.test(compact) && !/광박|피박|멍박|고박|가자박/.test(compact)) ppeokKind = 'cheot';
    if (!ppeokKind && /승리|이겼|이김|점/.test(compact)) return null;
    function countGe(src) {
      var m = src.match(/(\d+)개/);
      if (m) return parseInt(m[1], 10);
      var words = ['열', '아홉', '여덟', '일곱', '여섯', '다섯', '하나', '둘', '셋', '넷', '한', '두', '세', '네', '영', '공'];
      var map = { '영': 0, '공': 0, '한': 1, '하나': 1, '두': 2, '둘': 2, '세': 3, '셋': 3, '네': 4, '넷': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9, '열': 10 };
      for (var gi = 0; gi < words.length; gi++) {
        if (src.indexOf(words[gi] + '개') >= 0) return map[words[gi]];
      }
      return null;
    }
    var kind = null;
    var gwangDeath = /광팔이죽음|광팔이죽어|광팔이죽었/.test(compact);
    var gwangSell = !gwangDeath && !/광박/.test(compact) && (/광팔이/.test(compact) || (/광/.test(compact) && /개|팔/.test(compact)));
    var gwangN = gwangSell ? countGe(compact) : null;
    if (ppeokKind) kind = ppeokKind;
    else if (gwangDeath || (gwangSell && gwangN === 0)) kind = 'gpdead';
    else if (gwangSell) kind = 'gwang';
    else if (/벌금/.test(compact)) kind = 'fine';
    else if (/멍청이/.test(compact)) kind = 'fool';
    else if (/죽었어|빠졌어|빠졌다|사망|죽음|죽어|죽었|다이|빠짐|빠져/.test(compact)) kind = 'dead';
    else return null;
    var body = compact
      .replace(/점수반영|심판아|심판님|심판요|심판/g, ' ')
      .replace(/광팔이죽음|광팔이죽어|광팔이죽었|광팔이/g, ' ')
      .replace(/최종3뻑|3연뻑|2연뻑|첫뻑|뻑|벅/g, ' ')
      .replace(/벌금|멍청이/g, ' ')
      .replace(/죽었어|빠졌어|빠졌다|사망|죽음|죽어|죽었|다이|빠짐|빠져/g, ' ');
    if (kind === 'gwang' || kind === 'gpdead') {
      body = body.replace(/(?:열|아홉|여덟|일곱|여섯|다섯|하나|둘|셋|넷|한|두|세|네|영|공|\d+)개/g, ' ')
        .replace(/팔아|팔았|팔고/g, ' ')
        .replace(/광/g, ' ');
    }
    var hits = findNames(body, names);
    var who = hits.length ? hits[0] : null;
    var count = 1;
    if (kind === 'fine' || kind === 'fool') {
      var spoken = body.match(/(한|하나|두|둘|세|셋|네|넷|다섯|여섯|일곱|여덟|아홉|열)(번|회)/);
      if (spoken) count = COUNT_WORD[spoken[1]];
      else {
        var hoc = body.match(/(\d+)회/);
        if (hoc) count = parseInt(hoc[1], 10);
        else {
          var seats = [], rm, re = /(\d+)번/g;
          while ((rm = re.exec(body))) seats.push(parseInt(rm[1], 10));
          if (seats.length >= 2) count = seats[1];
        }
      }
      if (!(count > 0)) count = 1;
    }
    if (kind === 'gwang') count = gwangN === null ? 0 : gwangN;
    return { kind: kind, whoIndex: who ? who.idx : -1, whoName: who ? who.name : '', count: count, heard: heard };
  }

  // 화면에 있는 버튼을 누르라는 말. 점수 문장이나 판 중 명령이 아니면 null.
  function parseVoiceButton(text) {
    var heard = norm(text);
    var c = squash(heard).replace(/점수반영|심판아|심판님|심판요|심판/g, '');
    if (!c) return null;
    var stripped = c.replace(/(를|을)?(눌러줘|눌러주세요|눌러|해줘|해주세요)$/, '');
    function hit(s) {
      if (/^(계산하기|계산해|정산해|정산하기)$/.test(s)) return 'calc';
      if (/^(다음판|판시작|판끝|점수넣기)$/.test(s)) return 'start';
      if (/^다음$/.test(s)) return 'next';
      if (/^(되돌리기|되돌려|방금것되돌리기|방금거되돌려)$/.test(s)) return 'undo';
      return null;
    }
    var kind = hit(c) || hit(stripped);
    if (!kind) return null;
    return { kind: kind, heard: heard };
  }

  function uiNorm(s) {
    return String(s || '').replace(/[^\uAC00-\uD7A3a-zA-Z0-9]/g, '');
  }
  function uiStrip(s) {
    return s.replace(/(눌러줘|눌러주세요|눌러|해줘|해주세요|켜줘|꺼줘|선택해|체크해)$/, '')
      .replace(/(켜|꺼|선택|체크|를|을|이|가|은|는|의)$/, '');
  }
  function uiNumber(spoken) {
    var m = spoken.match(/(\d+)(?:점|번|개|회)/);
    if (m) return { n: parseInt(m[1], 10), token: m[0] };
    var words = ['열', '아홉', '여덟', '일곱', '여섯', '다섯', '하나', '둘', '셋', '넷', '한', '두', '세', '네'];
    var map = { '한': 1, '하나': 1, '두': 2, '둘': 2, '세': 3, '셋': 3, '네': 4, '넷': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9, '열': 10 };
    for (var i = 0; i < words.length; i++) {
      var token = words[i] + '(?:점|번|개|회)';
      var re = new RegExp(words[i] + '(?:점|번|개|회)');
      var mm = spoken.match(re);
      if (mm) return { n: map[words[i]], token: mm[0] };
    }
    return null;
  }
  function uiScore(q, label) {
    if (!q || !label) return 0;
    if (q === label) return 100;
    if (label.indexOf(q) === 0) return 90;
    if (q.length >= 2 && label.indexOf(q) >= 0) return 80;
    if (q.length >= 2 && label.length >= 2 && q.indexOf(label) >= 0) return 75;
    if (q.length >= 2 && label.length >= 2 && editDist(q, label) <= 1) return 70;
    return 0;
  }
  // 지금 보이는 조작의 글자와 맞춘다. controls: [{label, kind}]
  function matchVoiceUi(text, controls) {
    controls = controls || [];
    var spoken = uiNorm(text);
    var num = uiNumber(spoken);
    var q = uiStrip(num ? spoken.replace(num.token, '') : spoken);
    var pool = controls.map(function (c, i) { return { i: i, c: c, s: uiScore(q, uiNorm(c.label)) }; });
    if (num) pool = pool.filter(function (x) { return x.c.kind === 'field'; });
    pool = pool.filter(function (x) { return x.s >= 70; });
    pool.sort(function (a, b) { return b.s - a.s; });
    if (!pool.length) return { index: -1, value: num ? num.n : null, ambiguous: [] };
    var top = pool[0].s;
    var tied = pool.filter(function (x) { return x.s === top; });
    if (tied.length > 1) {
      var same = {};
      tied.forEach(function (x) { same[uiNorm(x.c.label)] = 1; });
      if (Object.keys(same).length > 1) return { index: -1, value: num ? num.n : null, ambiguous: tied.map(function (x) { return x.i; }) };
    }
    return { index: pool[0].i, value: num ? num.n : null, ambiguous: [] };
  }

  function moneySay(n) {
    n = Math.abs(Math.round(+n || 0));
    if (!n) return '0원';
    var man = Math.floor(n / 10000), rest = n % 10000, cheon = Math.floor(rest / 1000), tail = rest % 1000, bits = [];
    if (man) bits.push(man + '만');
    if (cheon) bits.push(cheon + '천');
    if (tail) bits.push(String(tail));
    return bits.join(' ') + ((man || cheon) ? ' 원' : '원');
  }
  function lineTags(parts) {
    var has = {};
    (parts || []).forEach(function (p) {
      var m = String(p).match(/^(.+) x\d+$/);
      if (!m) return;
      var lab = m[1];
      if (lab === '피박') has.pi = true;
      else if (lab === '광박') has.gwang = true;
      else if (lab === '멍박') has.meong = true;
      else if (lab === '흔들기') has.shake = true;
      else if (lab.indexOf('폭탄') >= 0) has.bomb = true;
      else if (lab.indexOf('무효') >= 0) has.nagari = true;
    });
    var a = [];
    if (has.pi && has.gwang) a.push('피박광박');
    else { if (has.pi) a.push('피박'); if (has.gwang) a.push('광박'); }
    if (has.meong) a.push('멍박');
    if (has.shake) a.push('흔들기');
    if (has.bomb) a.push('폭탄');
    if (has.nagari) a.push('지난 판 무효');
    return a;
  }
  function moneyComma(n) {
    var v = Math.round(+n || 0);
    return Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원';
  }
  function moneySigned(n) {
    var v = Math.round(+n || 0);
    if (!v) return '0원';
    return (v > 0 ? '+' : '-') + moneyComma(v);
  }
  function euro(word) {
    var c = String(word || '').charCodeAt(String(word || '').length - 1);
    var bat = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
    return String(word || '') + (bat ? '으로' : '로');
  }
  function bakWord(line) {
    var tags = lineTags(line.parts);
    if (line.gobak) tags.push('고박');
    return tags.join('');
  }
  function sideBit(s) {
    var label = s.label || { gwang: '광팔이', cheot: '첫뻑', yeon2: '2연뻑', yeon3: '3연뻑', pk: '뻑', fine: '벌금', fool: '멍청이' }[s.kind] || s.kind;
    var who = s.name ? s.name + ' ' : '';
    if (s.kind === 'gwang') return who + '광팔이' + (s.count ? ' ' + s.count + '개' : '');
    return who + label;
  }
  // 점수 반영 직후 수현만. 끝 금액은 그 판 실제 잔액 변화.
  function suhyeonSay(opt) {
    opt = opt || {};
    if (!opt.played) return '';
    var lines = (opt.lines || []).filter(function (line) { return !line.gobakSkip; });
    var settle = lines.length && lines[0].score != null && lines[0].score !== '' ? lines[0].score : opt.score;
    var sides = opt.sides || [];
    var endAmt = opt.net != null ? opt.net : (opt.total != null ? opt.total : 0);
    var chunks = [];
    if (opt.won) {
      var baks = lines.filter(function (line) { return bakWord(line); });
      var head = '수현 총' + settle + '점으로';
      if (baks.length) {
        var named = baks.map(function (line) { return line.name + ' ' + bakWord(line); });
        named[named.length - 1] = euro(named[named.length - 1]);
        head += ' ' + named.join(', ');
      }
      chunks.push(head);
    } else {
      var mine = lines[0] || {};
      var word = bakWord(mine);
      chunks.push('수현 ' + String(opt.winnerName || '').trim() + ' ' + settle + '점에' + (word ? ' ' + euro(word) : ''));
    }
    sides.forEach(function (s) { chunks.push(sideBit(s)); });
    chunks.push('총 ' + moneySigned(endAmt) + '입니다');
    return chunks.join('. ') + '.';
  }
  function suhyeonSides(pack) {
    pack = pack || {};
    var idx = pack.idx, round = pack.round, names = pack.names || [], sides = [], bucket = {};
    function add(key, row) {
      if (!bucket[key]) { bucket[key] = row; sides.push(row); return; }
      bucket[key].count += row.count || 0;
      bucket[key].amount += row.amount || 0;
    }
    function paidTo(rec) {
      return (rec.to || []).filter(function (x) { return x.i === idx; }).reduce(function (s, x) { return s + (+x.pay || 0); }, 0);
    }
    (pack.gws || []).forEach(function (rec) {
      if (rec.r !== round) return;
      var paid = paidTo(rec);
      if (paid) add('gw-out-' + rec.i, { kind: 'gwang', name: names[rec.i] || '', count: 1, amount: paid, out: true });
      if (rec.i === idx && rec.total) add('gw-in', { kind: 'gwang', name: '', count: 1, amount: rec.total, out: false });
    });
    function pkInfo(rec) {
      if (rec.final) return { kind: 'pk', label: '최종3뻑' };
      if ((rec.level || 0) >= 3) return { kind: 'yeon3', label: '3연뻑' };
      if (rec.level === 2) return { kind: 'yeon2', label: '2연뻑' };
      return { kind: 'cheot', label: '첫뻑' };
    }
    (pack.pks || []).forEach(function (rec) {
      if (rec.r !== round) return;
      var info = pkInfo(rec);
      var paid = paidTo(rec);
      if (paid) add('pk-out-' + info.kind + '-' + rec.i, { kind: info.kind, label: info.label, name: names[rec.i] || '', count: 1, amount: paid, out: true });
      if (rec.i === idx && rec.total) add('pk-in-' + info.kind, { kind: info.kind, label: info.label, name: '', count: 1, amount: rec.total, out: false });
    });
    [['fines', 'fine', '벌금'], ['fools', 'fool', '멍청이']].forEach(function (spec) {
      (pack[spec[0]] || []).forEach(function (rec) {
        if (rec.r !== round) return;
        var paid = paidTo(rec);
        if (rec.i === idx && rec.total) add(spec[1] + '-out', { kind: spec[1], label: spec[2], name: '', count: 1, amount: rec.total, out: true });
        else if (paid) add(spec[1] + '-in-' + rec.i, { kind: spec[1], label: spec[2], name: names[rec.i] || '', count: 1, amount: paid, out: false });
      });
    });
    return sides;
  }

  var VOICE_ERR_KEY = 'gostop_voice_err_v1';
  var VOICE_ERR_MAX = 300;
  function voiceErrList(v) {
    return (Array.isArray(v) ? v : []).map(function (s) { return String(s || '').trim(); }).filter(Boolean);
  }
  function voiceErrWorth(raw) {
    if (!raw) return false;
    if (raw.kind === 'announce') return !!String(raw.text || '').trim();
    if (raw.kind === 'wake-miss') return !!String(raw.heard || '').trim();
    if (raw.kind === 'confirm') return !!String(raw.heard || '').trim();
    if (raw.failed || raw.cancel || raw.edited) return true;
    if (voiceErrList(raw.missed).length || voiceErrList(raw.unknown).length || voiceErrList(raw.ambiguous).length) return true;
    return false;
  }
  function voiceErrRow(raw) {
    var alts = voiceErrList(raw.alts);
    var heard = String(raw.heard || '').trim();
    if (heard && alts.indexOf(heard) < 0) alts.unshift(heard);
    if (!heard && alts.length) heard = alts[0];
    return {
      id: String(raw.id || ''),
      t: raw.t || Date.now(),
      heard: heard,
      alts: alts,
      summary: String(raw.summary || ''),
      missed: voiceErrList(raw.missed),
      unknown: voiceErrList(raw.unknown),
      ambiguous: voiceErrList(raw.ambiguous),
      screen: String(raw.screen || ''),
      command: String(raw.command || ''),
      applied: !!raw.applied,
      edited: !!raw.edited,
      cancel: !!raw.cancel,
      failed: !!raw.failed,
      kind: (raw.kind === 'announce' || raw.kind === 'wake-miss' || raw.kind === 'confirm') ? raw.kind : '',
      text: String(raw.text || ''),
      judge: String(raw.judge || ''),
      voice: String(raw.voice || ''),
      why: String(raw.why || ''),
      version: String(raw.version || '')
    };
  }
  function voiceErrSummary(parsed, command) {
    parsed = parsed || {};
    var bits = [];
    if (command) bits.push(String(command));
    if (parsed.winner) bits.push('승자 ' + parsed.winner);
    if (parsed.score !== null && parsed.score !== undefined && parsed.score !== '') bits.push(parsed.score + '점');
    if (parsed.go !== null && parsed.go !== undefined && parsed.go !== '') bits.push('고 ' + parsed.go);
    if (parsed.applied && parsed.applied.length) bits.push(parsed.applied.join(', '));
    return bits.join(' · ');
  }
  var VOICE_ERR_URL = 'https://ntfy.sh/gostop-voicelog-d2190cb839099977';
  var VOICE_ERR_SEND_KEY = 'gostop_voice_err_send';
  function voiceErrSendKey(row) {
    row = row || {};
    return JSON.stringify({
      heard: String(row.heard || ''),
      alts: voiceErrList(row.alts),
      summary: String(row.summary || ''),
      missed: voiceErrList(row.missed),
      unknown: voiceErrList(row.unknown),
      ambiguous: voiceErrList(row.ambiguous),
      screen: String(row.screen || ''),
      t: row.t || 0,
      applied: !!row.applied,
      kind: (row.kind === 'announce' || row.kind === 'wake-miss' || row.kind === 'confirm') ? row.kind : '',
      judge: String(row.judge || ''),
      text: String(row.text || '')
    });
  }
  // 전송 본문. 오류는 들린 말·인식 결과만, 결과알림은 말한 문장·들린 말·화면·시각·버전만. 잔액 필드는 넣지 않는다.
  function voiceErrPayload(row, version) {
    row = row || {};
    if (row.kind === 'announce') {
      return {
        kind: 'announce',
        text: String(row.text || ''),
        heard: String(row.heard || ''),
        screen: String(row.screen || ''),
        t: row.t || 0,
        version: String(row.version || version || ''),
        voice: String(row.voice || '')
      };
    }
    if (row.kind === 'wake-miss') {
      return {
        kind: 'wake-miss',
        heard: String(row.heard || ''),
        alts: voiceErrList(row.alts),
        screen: String(row.screen || ''),
        t: row.t || 0,
        version: String(row.version || version || ''),
        why: String(row.why || row.summary || '')
      };
    }
    if (row.kind === 'confirm') {
      return {
        kind: 'confirm',
        heard: String(row.heard || ''),
        alts: voiceErrList(row.alts),
        judge: String(row.judge || 'unknown'),
        screen: String(row.screen || ''),
        t: row.t || 0,
        version: String(row.version || version || '')
      };
    }
    return {
      heard: String(row.heard || ''),
      alts: voiceErrList(row.alts),
      summary: String(row.summary || ''),
      missed: voiceErrList(row.missed),
      unknown: voiceErrList(row.unknown),
      ambiguous: voiceErrList(row.ambiguous),
      screen: String(row.screen || ''),
      t: row.t || 0,
      applied: !!row.applied,
      version: String(version || '')
    };
  }
  // 오류 기록은 여기서만 쌓는다. 네트워크는 페이지의 voiceErrAdd가 이어서 보낸다.
  function addVoiceError(list, raw) {
    list = Array.isArray(list) ? list.slice() : [];
    if (!voiceErrWorth(raw)) return list;
    var row = voiceErrRow(raw);
    if (!row.id) row.id = 'v' + row.t + '-' + Math.random().toString(16).slice(2, 8);
    var at = -1, i;
    for (i = 0; i < list.length; i++) if (list[i] && list[i].id === row.id) { at = i; break; }
    if (at >= 0) {
      row.t = list[at].t || row.t;
      row.sent = !!(list[at].sent && voiceErrSendKey(list[at]) === voiceErrSendKey(row));
      list[at] = row;
    } else if (list.some(function (old) {
      return old && old.t === row.t && !!old.applied === !!row.applied && String(old.screen || '') === String(row.screen || '') && String(old.kind || '') === String(row.kind || '') && String(old.heard || '') === String(row.heard || '') && String(old.text || '') === String(row.text || '');
    })) {
      return list;
    } else {
      row.sent = false;
      list.unshift(row);
      if (list.length > VOICE_ERR_MAX) list.length = VOICE_ERR_MAX;
    }
    return list;
  }
  function voiceErrText(list) {
    function z(n) { return (n < 10 ? '0' : '') + n; }
    return (list || []).map(function (row, n) {
      var t = new Date(row.t || 0);
      var when = isNaN(t.getTime()) ? '' : (t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate()) + ' ' + z(t.getHours()) + ':' + z(t.getMinutes()));
      if (row.kind === 'announce') {
        return [
          (n + 1) + '. ' + when + ' · 결과알림 · 화면 ' + (row.screen || ''),
          '말한 문장: ' + (row.text || ''),
          '들은 말: ' + (row.heard || '(없음)'),
          '음성: ' + (row.voice || '(기본)')
        ].join('\n');
      }
      if (row.kind === 'wake-miss') {
        return [
          (n + 1) + '. ' + when + ' · 호출어 없음 · 화면 ' + (row.screen || ''),
          '들은 말: ' + (row.heard || '(없음)'),
          '후보: ' + ((row.alts && row.alts.length) ? row.alts.join(' | ') : '(없음)'),
          '이유: ' + (row.why || row.summary || '호출어 없음')
        ].join('\n');
      }
      if (row.kind === 'confirm') {
        return [
          (n + 1) + '. ' + when + ' · 확인 대답 · ' + (row.judge || 'unknown') + ' · 화면 ' + (row.screen || ''),
          '들은 말: ' + (row.heard || '(없음)'),
          '후보: ' + ((row.alts && row.alts.length) ? row.alts.join(' | ') : '(없음)')
        ].join('\n');
      }
      var tail = (row.applied ? '반영됨' : '반영 안 됨');
      if (row.cancel) tail += ' · 확인 취소';
      if (row.edited) tail += ' · 수정';
      if (row.failed) tail += ' · 실패';
      return [
        (n + 1) + '. ' + when + ' · 화면 ' + (row.screen || '') + ' · ' + (row.command || ''),
        '들은 말: ' + (row.heard || '(없음)'),
        '후보: ' + ((row.alts && row.alts.length) ? row.alts.join(' | ') : '(없음)'),
        '요약: ' + (row.summary || ''),
        '못 알아들음: ' + ((row.missed || []).join(' · ') || ''),
        '모르는 말: ' + ((row.unknown || []).join(', ') || ''),
        '애매함: ' + ((row.ambiguous || []).join(', ') || ''),
        '최종: ' + tail
      ].join('\n');
    }).join('\n\n');
  }

  var GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
  function geminiFlashNames(models) {
    var found = [], i, raw, name, methods;
    for (i = 0; i < (models || []).length; i++) {
      raw = models[i];
      name = String((raw && raw.name) || raw || '').replace(/^models\//, '');
      methods = raw && raw.supportedGenerationMethods;
      if (methods && methods.indexOf('generateContent') < 0) continue;
      if (!/flash/i.test(name)) continue;
      if (/embedding|imagen|image|tts|live|audio|aqa|vision/i.test(name)) continue;
      if (found.indexOf(name) < 0) found.push(name);
    }
    if (!found.length) return GEMINI_MODELS.slice();
    found.sort(function (a, b) {
      function rank(n) {
        var at = GEMINI_MODELS.indexOf(n);
        if (at >= 0) return at;
        if (/2\.0/.test(n)) return 80;
        if (/preview|exp/.test(n)) return 70;
        return 40;
      }
      var d = rank(a) - rank(b);
      return d || (a < b ? -1 : 1);
    });
    return found;
  }
  function geminiModelOrder(saved, models) {
    var list = (models || GEMINI_MODELS).slice();
    saved = String(saved || '');
    if (!saved) return list;
    var at = list.indexOf(saved);
    if (at >= 0) list.splice(at, 1);
    list.unshift(saved);
    return list;
  }
  function geminiModelMissing(status, message) {
    message = String(message || '');
    if (/api key|API_KEY_INVALID/i.test(message)) return false;
    if (status === 404 || status === 503 || status === 429 || status === 400) return true;
    if (/시간 초과|timeout|aborted|abort|invalid argument/i.test(message)) return true;
    return /no longer available|is not available|not found|not supported|unknown model|invalid model|NOT_FOUND/i.test(message);
  }
  // 2.5는 thinkingBudget 0. 그 이후 Flash는 thinkingBudget을 400으로 거절하므로 thinkingLevel만 보낸다.
  function geminiThinking(model) {
    var m = String(model || '');
    if (m.indexOf('gemini-2.5') === 0) return { thinkingBudget: 0 };
    if (m.indexOf('lite') >= 0) return { thinkingLevel: 'MINIMAL' };
    return { thinkingLevel: 'LOW' };
  }
  // 404·503·429·시간 초과면 남은 예산 안에서 다음 모델. 키 오류는 멈춘다.
  function geminiRunModels(opts) {
    opts = opts || {};
    var models = geminiModelOrder(opts.saved, opts.models);
    var now = opts.now || function () { return Date.now(); };
    var deadline = now() + (opts.budgetMs || 12000);
    var minLeft = opts.minLeft == null ? 800 : opts.minLeft;
    var tried = [];
    function fail(reason) {
      var err = new Error('gemini');
      err.reason = reason;
      err.tried = tried.slice();
      return Promise.reject(err);
    }
    function step(i) {
      if (i >= models.length) {
        var brief = tried.map(function (t) { return t.model + ' ' + (t.reason || '실패'); }).join(', ');
        return fail(brief ? ('모델을 쓸 수 없어요: ' + brief.slice(0, 160)) : '모델을 쓸 수 없어요');
      }
      if (now() > deadline - minLeft) return fail(tried.length ? ('시간 초과: ' + tried.map(function (t) { return t.model; }).join(', ')) : '시간 초과');
      return Promise.resolve().then(function () {
        return opts.call(models[i], Math.max(0, deadline - now()));
      }).then(function (json) {
        if (opts.remember) opts.remember(models[i]);
        return json;
      }, function (err) {
        tried.push({ model: models[i], reason: (err && err.reason) || '실패' });
        if (err && (err.modelMissing || err.retry)) return step(i + 1);
        throw err;
      });
    }
    return step(0);
  }

  var TTS_RATE = 1.25;
  var TTS_PITCH = 0.95;
  function ttsVoiceBlob(v) {
    return (String(v && v.name || '') + ' ' + String(v && v.voiceURI || '')).toLowerCase();
  }
  function ttsVoiceKo(v) {
    var lang = String(v && v.lang || '').toLowerCase().replace('_', '-');
    if (lang === 'ko' || lang === 'ko-kr' || lang.indexOf('ko-') === 0) return true;
    return /ko-kr|한국어|korean/.test(ttsVoiceBlob(v));
  }
  function ttsVoiceGoogleKo(v) {
    var blob = ttsVoiceBlob(v);
    return blob.indexOf('google') >= 0 && (/한국|korean|ko-kr/.test(blob) || ttsVoiceKo(v));
  }
  function ttsPickMark(list, mark) {
    var i, local = null;
    for (i = 0; i < list.length; i++) {
      if (ttsVoiceBlob(list[i]).indexOf(mark) < 0) continue;
      if (list[i].localService === false) return list[i];
      if (!local) local = list[i];
    }
    return local;
  }
  // 한국어 여성·고품질 음성을 고른다. 없으면 null이라 브라우저 기본 목소리로 말한다.
  function pickTtsVoice(voices) {
    var list = (voices || []).filter(function (v) { return v && ttsVoiceKo(v); });
    var i;
    for (i = 0; i < list.length; i++) {
      if (ttsVoiceGoogleKo(list[i]) && list[i].localService === false) return list[i];
    }
    for (i = 0; i < list.length; i++) {
      if (ttsVoiceGoogleKo(list[i])) return list[i];
    }
    var marks = ['ko-kr-x-kob', 'ko-kr-x-koc', 'ko-kr-x-kod', 'sunhi', 'yuna'];
    var m, hit;
    for (m = 0; m < marks.length; m++) {
      hit = ttsPickMark(list, marks[m]);
      if (hit) return hit;
    }
    return null;
  }
  function ttsSpeakPlan(voices) {
    var voice = pickTtsVoice(voices);
    return {
      lang: 'ko-KR',
      rate: TTS_RATE,
      pitch: TTS_PITCH,
      voice: voice,
      voiceName: voice ? String(voice.name || voice.voiceURI || '') : ''
    };
  }

  var api = { parseVoiceScore: parseVoiceScore, suhyeonSay: suhyeonSay, suhyeonSides: suhyeonSides, aiJsonToVoice: aiJsonToVoice, matchPlayer: matchPlayer, koNumber: koNumber, takeWake: takeWake, wakeGate: wakeGate, judgeVoiceConfirm: judgeVoiceConfirm, confirmFromAlts: confirmFromAlts, judgeConfirmIntent: judgeConfirmIntent, confirmDecision: confirmDecision, confirmIntentPrompt: confirmIntentPrompt, commandPrompt: commandPrompt, commandDecision: commandDecision, isConfirmEcho: isConfirmEcho, confirmEarPlan: confirmEarPlan, parseVoiceCommand: parseVoiceCommand, parseVoiceButton: parseVoiceButton, matchVoiceUi: matchVoiceUi, addVoiceError: addVoiceError, voiceErrWorth: voiceErrWorth, voiceErrText: voiceErrText, voiceErrSummary: voiceErrSummary, voiceErrPayload: voiceErrPayload, voiceErrSendKey: voiceErrSendKey, geminiModelOrder: geminiModelOrder, geminiModelMissing: geminiModelMissing, geminiThinking: geminiThinking, geminiRunModels: geminiRunModels, wakeFromAlts: wakeFromAlts, wakeMissAllow: wakeMissAllow, handHasDeadStep: handHasDeadStep, wakeWindow: wakeWindow, wakeNear: wakeNear, geminiFlashNames: geminiFlashNames, GEMINI_MODELS: GEMINI_MODELS, VOICE_ERR_KEY: VOICE_ERR_KEY, VOICE_ERR_MAX: VOICE_ERR_MAX, VOICE_ERR_URL: VOICE_ERR_URL, VOICE_ERR_SEND_KEY: VOICE_ERR_SEND_KEY, TTS_RATE: TTS_RATE, TTS_PITCH: TTS_PITCH, pickTtsVoice: pickTtsVoice, ttsSpeakPlan: ttsSpeakPlan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GostopVoice = api;
})(typeof window !== 'undefined' ? window : this);
