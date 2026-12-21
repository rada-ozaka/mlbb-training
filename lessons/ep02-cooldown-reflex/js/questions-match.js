/* Radalibar EP.02 · Memory (M01–M08) and Situation (S01–S08) generators · match-1.0.0 (ROUND 07, spec V2.0 sections 05 and 07).
   Same contract as js/questions.js: pure, deterministic (seeded), no Date, no Math.random, no DOM. All times come from
   RLB_EP02.clock. Every question has exactly one accepted choice per part; unknowable outcomes are answered by the
   explicit "ข้อมูลไม่พอ" choice, never guessed.

   Information levels (spec section 05):
     exact          PYT state and stacks known (or no PYT)              → one ready time
     stacksUnknown  PYT known, stacks unknown → 12–20 %                 → earliest (20 %) … latest (12 %)
     pytUnknown     PYT unknown              → 0–20 %                  → earliest (20 %) … latest (no PYT)
     castUnknown    the cast time itself was not seen                  → insufficient information
   Snapshot event log (M07, S08): the spell, owner, cast time, event order, PYT state, stacks, rules version and duration
   are captured at the cast. Kills and assists strictly before the cast count; later ones only count for the next cast.
   An event in the same second as the cast has unknown order: the outcome is "ข้อมูลไม่พอ" unless both orders give
   the same duration. A spell is never cast again before it is ready (recasts are checked).
   Positions and objectives are labels only. No objective spawn time is stated or used. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var Q = NS.questions; if(!Q || !Q.kit) return;
 var K = Q.kit, SEC = K.SEC;
 function C(){ return NS.clock; }
 function S(){ return NS.spells; }
 var UNKNOWN_TH = 'ข้อมูลไม่พอ';
 var STATUS = Object.freeze(['down', 'ready', 'maybe']);
 var STATUS_TH = Object.freeze(['ยังติดคูลดาวน์', 'พร้อมแล้ว', 'ไม่แน่ใจ (ข้อมูลไม่พอ)']);
 var INFO_TH = Object.freeze({ exact: 'รู้ครบ', stacksUnknown: 'มี PYT แต่ไม่รู้สแต็ก', pytUnknown: 'ไม่รู้ว่ามี PYT ไหม', castUnknown: 'ไม่รู้ว่ากดตอนไหน' });

 /* ---------- labels ---------- */
 // Unique labels for one question. Guided (tutorial) questions use ENEMY.
 function labels(r, n, cfg){
  var out = [], i;
  if(cfg && cfg.mode === 'guided'){ for(i = 0; i < n; i++) out.push(n === 1 ? 'ENEMY' : 'ENEMY ' + (i + 1)); return out; }
  var N = NS.names, pools = N ? N.pools : { heroes: ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'], thaiLao: [], global: [] };
  var mix = N ? N.MIX : [['heroes', 1]];
  for(i = 0; i < n; i++){
   var name = null;
   for(var k = 0; k < 12 && !name; k++){
    var poolId = r.weighted(mix.map(function(m){ return m[0]; }), mix.map(function(m){ return m[1]; }));
    var pool = (pools[poolId] || []).filter(function(x){ return out.indexOf(x) < 0; });
    if(pool.length) name = r.pick(pool);
   }
   if(!name) name = 'ENEMY ' + (i + 1);
   out.push(name);
  }
  return out;
 }

 /* ---------- small helpers ---------- */
 function precisionOf(cfg){ return cfg && cfg.answer === 'exact' ? 'centisecond' : 'second'; }
 function callMs(c, prec){ return prec === 'centisecond' ? c.readyMs : C().callSeconds(c) * SEC; }
 function callLabel(c, prec){ return prec === 'centisecond' ? K.fmtExact(c.readyMs) : K.fmtClock(c.readyMs); }
 function mkCast(i, spellId, castMs, st){
  return K.withKda(C().createCast({ id: 'q' + i, ownerId: 'o' + i, spellId: spellId, castMs: castMs, pyt: !!st.pyt, stacks: st.pyt ? st.stacks : undefined }), st);
 }
 function row(label, c){ var o = { label: label, spell: c.spellId, cast: c.castMs, pyt: c.pyt, stacks: c.pyt ? c.stacks : null }, kd = K.kdaOf(c); if(kd) o.kda = { k: kd.k, d: kd.d, a: kd.a }; return o; }
 function mediaOf(spells, pyt){ var m = []; spells.forEach(function(s){ if(m.indexOf(s) < 0) m.push(s); }); if(pyt) m.push('pyt'); return m; }
 // ROUND 08b (gen-2.0.0): memory level easy ×1.5 · normal ×1 · hard ×0.7 exposure.
 var LEVEL_X = { easy: 1.5, normal: 1, hard: 0.7 };
 function flashMs(cfg, weight){ var ms = 1800 + 900 * weight; if(K.isGen2(cfg) && LEVEL_X[cfg.memLevel]) ms = Math.round(ms * LEVEL_X[cfg.memLevel] / 100) * 100; return cfg && cfg.mode === 'guided' ? Math.round(ms * 1.6) : ms; }
 function choicesWith(r, truth, forced, cands, fill, n){
  n = n || 4; var seen = {}, out = []; seen[truth] = true;
  function add(l){ if(l == null || l === '' || seen[l] || out.length >= n - 1) return; seen[l] = true; out.push(l); }
  (forced || []).forEach(add); r.shuffle(cands || []).forEach(add); (fill || []).forEach(add);
  if(out.length < n - 1) return null;
  var all = r.shuffle(out.concat([truth]));
  return { labels: all, index: all.indexOf(truth) };
 }
 // Time choices for one cast (shared distractor rules), plus "ข้อมูลไม่พอ" in place of one distractor when asked.
 function timeChoicesFor(r, c, prec, extraMs, withUnknown){
  var ch = K.timeChoices(r, c, prec, extraMs); if(!ch) return null;
  if(withUnknown){ var idx = [0, 1, 2, 3].filter(function(i){ return i !== ch.index; }); ch.labels[r.pick(idx)] = UNKNOWN_TH; }
  return ch;
 }
 function exactCastFor(r, cfg, i, lo, hi){ var id = K.pickSpell(r, cfg), st = K.pytState(r, cfg); return mkCast(i, id, K.gameTime(r, lo, hi), st); }
 function stateLine(c){ return c.pyt ? 'PYT ' + c.stacks + ' สแต็ก' : 'ไม่มีตรา'; }
 function castTh(label, c){ return label + ' ใช้ ' + K.sname(c.spellId) + ' ตอน ' + K.fmtClock(c.castMs) + ' (' + stateLine(c) + ')'; }

 /* ---------- unknown information (spec section 05) ---------- */
 // Returns the window for an information level. exact: earliest = latest = ready time.
 function windowFor(info, spellId, castMs, st){
  var base = S().get(spellId).base;
  if(info === 'exact'){ var c = mkCast(0, spellId, castMs, st); return { earliestMs: c.readyMs, latestMs: c.readyMs, exact: true, cast: c }; }
  var w = C().unknownWindow(base, castMs, info === 'stacksUnknown' ? true : null);
  return { earliestMs: w.earliestMs, latestMs: w.latestMs, exact: false, cast: null };
 }
 // 'down' before earliest, 'maybe' between, 'ready' from latest on (an exact window has no 'maybe').
 function statusAt(win, nowMs){ if(win.exact) return nowMs >= win.latestMs ? 'ready' : 'down'; return C().windowStatus({ earliestMs: win.earliestMs, latestMs: win.latestMs }, nowMs); }
 function infoLevel(r, weights){ return r.weighted(['exact', 'stacksUnknown', 'pytUnknown'], weights || [40, 35, 25]); }
 function stForInfo(r, cfg, info){ if(info === 'exact') return K.pytState(r, cfg); return { pyt: info === 'stacksUnknown', stacks: 0 }; }
 function infoLine(info, st){ return info === 'exact' ? (st.pyt ? 'PYT ' + st.stacks + ' สแต็ก' : 'ไม่มีตรา') : INFO_TH[info]; }
 function windowTh(win){ return win.exact ? 'พร้อม ' + K.fmtExact(win.earliestMs) : 'เร็วสุด ' + K.fmtExact(win.earliestMs) + ' · ช้าสุด ' + K.fmtExact(win.latestMs); }
 // A time near the interesting part of the window (whole seconds).
 function timeNear(r, win){
  var lo = Math.floor(win.earliestMs / SEC) - 15, hi = Math.ceil(win.latestMs / SEC) + 12;
  return Math.max(0, r.int(lo, hi)) * SEC;
 }

 /* ---------- snapshot event log ---------- */
 // events: [{ id, ownerId, label, type: kill|assist|death, atMs }] · cast: from createCast.
 function snapshotOf(cast, events, label){
  var own = events.filter(function(e){ return e.ownerId === cast.ownerId; });
  return {
   spell: cast.spellId, owner: cast.ownerId, label: label, castMs: cast.castMs, pyt: cast.pyt, stacks: cast.stacks, durationMs: cast.durationMs,
   rulesVersion: cast.rulesVersion, dataVersion: cast.dataVersion,
   order: own.map(function(e){ return { id: e.id, type: e.type, atMs: e.atMs, when: e.atMs < cast.castMs ? 'before' : e.atMs > cast.castMs ? 'after' : 'same' }; })
  };
 }
 // Checks a log: each cast's stacks equal stacksAtCast of the events before it (plus a stated starting count),
 // durations match the engine, no unknown order inside a scored cast, and no spell is cast again before it is ready.
 function checkLog(log){
  var byKey = {}, problem = null;
  log.casts.forEach(function(x){
   if(problem) return;
   var at = C().stacksAtCast(log.events, x.ownerId, x.castMs);
   var expect = Math.min(C().PYT.maxBonus, (x.startStacks || 0) + at.rawCount);
   if(x.pyt && !x.allowAmbiguous && at.ambiguous) problem = 'log-ambiguous';
   else if(x.pyt && expect !== x.stacks) problem = 'log-stacks';
   var c = C().createCast({ id: 'chk', ownerId: x.ownerId, spellId: x.spellId, castMs: x.castMs, pyt: x.pyt, stacks: x.pyt ? x.stacks : undefined });
   if(!problem && c.durationMs !== x.durationMs) problem = 'log-duration';
   var k = x.ownerId + '|' + x.spellId;
   if(!problem && byKey[k] != null && x.castMs < byKey[k]) problem = 'impossible-recast';
   byKey[k] = x.castMs + c.durationMs;
  });
  return problem;
 }

 var GEN = {};
 /* ---------- Memory ---------- */
 GEN.M01 = function(r, cfg){
  var c = exactCastFor(r, cfg, 0), lab = labels(r, 1, cfg), prec = precisionOf(cfg);
  var ch = timeChoicesFor(r, c, prec); if(!ch) return null;
  return { kind: 'choice', facts: { memo: { rows: [row(lab[0], c)] }, flashMs: flashMs(cfg, 1), target: 0 }, media: mediaOf([c.spellId], c.pyt),
   promptTh: (prec === 'centisecond' ? 'คาถาที่เพิ่งเห็น พร้อมจริงเวลาไหน' : 'คาถาที่เพิ่งเห็น คอลให้ทีมว่าพร้อมเวลาไหน'), precision: prec,
   choices: ch.labels, answer: { index: ch.index }, scored: C().scoredEligible(c), castInfo: c,
   explainTh: castTh(lab[0], c) + ' · ' + K.shortcutTh(c) + ' → ' + callLabel(c, prec), steps: K.castSteps(c), evidence: K.evidenceFor(c) };
 };
 function tracking(r, cfg, n){
  var casts = [], lab = labels(r, n, cfg), prec = precisionOf(cfg), i;
  for(i = 0; i < n; i++) casts.push(exactCastFor(r, cfg, i, 60, 1080));
  var t = r.int(0, n - 1), c = casts[t];
  var others = casts.filter(function(x){ return x !== c; }).map(function(x){ return callMs(x, prec); });
  var ch = timeChoicesFor(r, c, prec, others); if(!ch) return null;
  return { kind: 'choice', facts: { memo: { rows: casts.map(function(x, j){ return row(lab[j], x); }) }, flashMs: flashMs(cfg, n), target: t, asked: lab[t] },
   media: mediaOf(casts.map(function(x){ return x.spellId; }), casts.some(function(x){ return x.pyt; })),
   promptTh: lab[t] + ' พร้อมเวลาไหน' + (prec === 'centisecond' ? ' (เวลาจริง)' : ' (เวลาคอล)'), precision: prec,
   choices: ch.labels, answer: { index: ch.index }, scored: true, castInfo: c,
   explainTh: casts.map(function(x, j){ return lab[j] + ' ' + K.sname(x.spellId) + ' ' + K.fmtClock(x.castMs) + ' → ' + callLabel(x, prec); }).join(' · ') + ' · ถาม ' + lab[t],
   steps: K.castSteps(c), evidence: ['IN_GAME_DESCRIPTION'].concat(casts.some(function(x){ return x.pyt; }) ? ['CALCULATED'] : []) };
 }
 GEN.M02 = function(r, cfg){ return tracking(r, cfg, 2); };
 GEN.M03 = function(r, cfg){ return tracking(r, cfg, cfg && cfg.mode === 'guided' ? 3 : r.int(3, 5)); };
 GEN.M04 = function(r, cfg){
  var c = exactCastFor(r, cfg, 0), lab = labels(r, 1, cfg), prec = precisionOf(cfg);
  var other = r.pick(S().list.filter(function(s){ return s.id !== c.spellId; })), yes = other.base === 75;
  var ch = timeChoicesFor(r, c, prec); if(!ch) return null;
  return { kind: 'steps', facts: { memo: { rows: [row(lab[0], c)] }, flashMs: flashMs(cfg, 1), target: 0, interrupt: other.id }, media: mediaOf([c.spellId, other.id], c.pyt),
   promptTh: 'ตอบคำถามแทรกก่อน แล้วค่อยคอลเวลาที่จำไว้', precision: prec,
   parts: [
    { promptTh: 'คำถามแทรก: ' + other.en + ' อยู่กลุ่ม 75 วินาทีไหม', choices: ['ใช่ 75', 'ไม่ใช่'], answer: { index: yes ? 0 : 1 }, role: 'interrupt' },
    { promptTh: 'กลับมาที่ ' + lab[0] + ': คอลว่าพร้อมเวลาไหน', choices: ch.labels, answer: { index: ch.index }, role: 'recall' }
   ], scored: true, castInfo: c,
   explainTh: other.en + ' = ' + other.base + ' วินาที · ' + castTh(lab[0], c) + ' → ' + callLabel(c, prec), steps: K.castSteps(c), evidence: K.evidenceFor(c) };
 };
 // Scoreboard: 4–5 rows with K/D/A and PYT yes / no / unknown.
 function board(r, cfg, n, targetPyt){
  var lab = labels(r, n, cfg), rows = [];
  for(var i = 0; i < n; i++){
   if(K.isGen2(cfg)){ var kd = K.kdaFor(r, cfg); rows.push({ label: lab[i], k: kd.kda.k, d: kd.kda.d, a: kd.kda.a, pyt: r.weighted(['yes', 'no', 'unknown'], [60, 20, 20]) }); }
   else rows.push({ label: lab[i], k: r.int(0, 9), d: r.int(0, 9), a: r.int(0, 12), pyt: r.weighted(['yes', 'no', 'unknown'], [60, 20, 20]) });
  }
  var t = r.int(0, n - 1); rows[t].pyt = targetPyt;
  return { rows: rows, t: t };
 }
 function stacksOf(row){ return Math.min(8, row.k + row.a); }
 GEN.M05 = function(r, cfg){
  var tp = r.weighted(['yes', 'no', 'unknown'], [60, 20, 20]), b = board(r, cfg, 5, tp), x = b.rows[b.t];
  function pct(n){ return n + '%'; }
  var truth = tp === 'yes' ? pct(12 + stacksOf(x)) : tp === 'no' ? '0%' : UNKNOWN_TH, cands = [];
  cands.push(pct(12 + Math.min(8, x.k + x.d + x.a)), pct(12 + Math.min(8, x.k)), pct(stacksOf(x)), pct(12 + x.k + x.a), pct(12), pct(20));
  if(tp !== 'no') cands.push('0%');
  b.rows.forEach(function(o, j){ if(j !== b.t) cands.push(pct(12 + stacksOf(o))); });
  var ch = choicesWith(r, truth, tp === 'unknown' ? [] : [UNKNOWN_TH], cands, [pct(13), pct(14), pct(19)]); if(!ch) return null;
  return { kind: 'choice', facts: { board: b.rows, target: b.t, asked: x.label, ask: 'percent' }, media: ['pyt'],
   promptTh: x.label + ' ลดคูลดาวน์คาถาได้กี่ %', choices: ch.labels, answer: { index: ch.index }, scored: true,
   explainTh: x.label + ' ' + x.k + '/' + x.d + '/' + x.a + ' · ' + (tp === 'yes' ? 'มี PYT: 12 + min(8, ' + x.k + ' + ' + x.a + ') = ' + (12 + stacksOf(x)) + '% (การตายไม่นับ)' : tp === 'no' ? 'ไม่มีตรา PYT จึงไม่ลด (0%)' : 'ไม่รู้ว่ามีตรา PYT ไหม จึงตอบไม่ได้: ข้อมูลไม่พอ'),
   evidence: tp === 'unknown' ? ['IN_GAME_DESCRIPTION'] : ['IN_GAME_DESCRIPTION', 'CALCULATED'], unknownInfo: tp === 'unknown' };
 };
 GEN.M06 = function(r, cfg){
  var tp = r.weighted(['yes', 'no', 'unknown'], [60, 20, 20]), b = board(r, cfg, 4, tp), x = b.rows[b.t];
  function st(n){ return n + ' สแต็ก'; }
  var NONE = 'ไม่มีตรา (0)';
  var truth = tp === 'yes' ? st(stacksOf(x)) : tp === 'no' ? NONE : UNKNOWN_TH, cands = [];
  cands.push(st(Math.min(8, x.k + x.d + x.a)), st(Math.min(8, x.k)), st(Math.min(8, x.a)), st(8));
  b.rows.forEach(function(o, j){ if(j !== b.t) cands.push(st(stacksOf(o))); });
  var forced = []; if(tp !== 'unknown') forced.push(UNKNOWN_TH); if(tp !== 'no' && r.chance(0.5)) forced.push(NONE);
  var ch = choicesWith(r, truth, forced, cands, [st(0), st(1), st(2), st(3)]); if(!ch) return null;
  return { kind: 'choice', facts: { board: b.rows, target: b.t, asked: x.label, ask: 'stacks', flashMs: flashMs(cfg, 2) }, media: ['pyt'],
   promptTh: x.label + ' มีโบนัส PYT กี่สแต็ก', choices: ch.labels, answer: { index: ch.index }, scored: true,
   explainTh: x.label + ' ' + x.k + '/' + x.d + '/' + x.a + ' · ' + (tp === 'yes' ? 'คิล + แอสซิสต์ = ' + (x.k + x.a) + (x.k + x.a > 8 ? ' เกิน 8 นับ 8' : '') + ' สแต็ก' : tp === 'no' ? 'ไม่มีตรา PYT' : 'ไม่รู้ว่ามีตรา PYT ไหม: ข้อมูลไม่พอ'),
   evidence: ['IN_GAME_DESCRIPTION'], unknownInfo: tp === 'unknown' };
 };
 GEN.M07 = function(r, cfg){
  var id = K.pickSpell(r, cfg), base = S().get(id).base, castS = r.int(150, 1000), prec = precisionOf(cfg);
  var lab = labels(r, 2, cfg), owner = 'o0', events = [], n = 0, usedS = {};
  function ev(type, s, who){ usedS[s] = 1; events.push({ id: 'e' + (++n), ownerId: who || owner, label: who ? lab[1] : lab[0], type: type, atMs: s * SEC }); }
  function freeSecond(lo, hi){ for(var k = 0; k < 20; k++){ var s = r.int(lo, hi); if(!usedS[s] && s !== castS) return s; } return null; }
  var before = r.int(0, 6), after = r.int(1, 3), i, s;
  for(i = 0; i < before; i++){ s = freeSecond(castS - 140, castS - 1); if(s == null) return null; ev(r.weighted(['kill', 'assist', 'death'], [40, 40, 20]), s); }
  for(i = 0; i < after; i++){ s = freeSecond(castS + 1, castS + 60); if(s == null) return null; ev(r.weighted(['kill', 'assist', 'death'], [45, 45, 10]), s); }
  s = freeSecond(castS - 60, castS + 30); if(s != null) ev(r.pick(['kill', 'assist']), s, 'o1');   // a teammate's event: never counts for this owner
  var ambiguousWanted = r.chance(0.25);
  if(ambiguousWanted) ev(r.pick(['kill', 'assist']), castS);       // same second as the cast: unknown order
  events.sort(function(a, b){ return a.atMs - b.atMs || (a.id < b.id ? -1 : 1); });
  var at = C().stacksAtCast(events, owner, castS * SEC);
  var c = C().createCast({ id: 'q', ownerId: owner, spellId: id, castMs: castS * SEC, pyt: true, stacks: at.stacks });
  var alt = C().createCast({ id: 'q2', ownerId: owner, spellId: id, castMs: castS * SEC, pyt: true, stacks: Math.min(8, at.rawCount + 1) });
  var ambiguous = at.ambiguous && alt.durationMs !== c.durationMs;     // both orders give the same time → still known
  var allKA = events.filter(function(e){ return e.ownerId === owner && (e.type === 'kill' || e.type === 'assist'); }).length;
  var stale = C().durationMs(base, 12 + Math.min(8, allKA));
  var ch;
  if(ambiguous){
   var fx = prec === 'centisecond' ? K.fmtExact : K.fmtClock;
   ch = choicesWith(r, UNKNOWN_TH, [], [fx(callMs(c, prec)), fx(callMs(alt, prec)), fx(c.castMs + stale), fx(c.castMs + base * SEC)], [fx(callMs(c, prec) + 60 * SEC)]);
  } else ch = timeChoicesFor(r, c, prec, [c.castMs + stale], true);
  if(!ch) return null;
  var snap = snapshotOf(c, events, lab[0]); snap.ambiguous = ambiguous;
  var log = { events: events, casts: [{ ownerId: owner, spellId: id, castMs: c.castMs, pyt: true, stacks: c.stacks, durationMs: c.durationMs, startStacks: 0, allowAmbiguous: true }] };
  return { kind: 'choice', facts: { log: { events: events.map(function(e){ return { id: e.id, label: e.label, type: e.type, at: e.atMs, ownerId: e.ownerId }; }), cast: { label: lab[0], spell: id, at: c.castMs, pyt: true } },
    snapshot: snap, flashMs: flashMs(cfg, 1 + Math.ceil(events.length / 2)), events: true }, media: [id, 'pyt'],
   promptTh: lab[0] + ' (มี PYT) กด ' + K.sname(id) + ' ตอน ' + K.fmtClock(c.castMs) + ': ' + (prec === 'centisecond' ? 'พร้อมจริงเวลาไหน' : 'คอลว่าพร้อมเวลาไหน'), precision: prec,
   choices: ch.labels, answer: { index: ch.index }, scored: true, castInfo: ambiguous ? null : c, unknownInfo: ambiguous,
   explainTh: ambiguous ? 'มีคิล/แอสซิสต์ในวินาทีเดียวกับที่กด ไม่รู้ว่าอะไรเกิดก่อน (' + c.stacks + ' หรือ ' + alt.stacks + ' สแต็กให้เวลาต่างกัน) จึงตอบว่าข้อมูลไม่พอ'
    : 'Snapshot: นับเฉพาะคิล/แอสซิสต์ของ ' + lab[0] + ' ก่อนกด = ' + c.stacks + ' สแต็ก · เหตุการณ์หลังกดและของคนอื่นไม่นับ · ' + K.shortcutTh(c) + ' → ' + callLabel(c, prec),
   steps: ambiguous ? null : K.castSteps(c), evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED', 'OWNER_TESTED'],
   extraCheck: function(){ return checkLog(log); } };
 };
 // UX: speech uses the Thai reading of the spell name (English stays first on screen)
 function thRead(id){ var sp = NS.spells.get(id); return String(sp.th || sp.en).split(' / ')[0]; }
 GEN.M08 = function(r, cfg){
  var c = exactCastFor(r, cfg, 0), lab = labels(r, 1, cfg), prec = precisionOf(cfg);
  var ch = timeChoicesFor(r, c, prec); if(!ch) return null;
  var m = Math.floor(c.castMs / 60000), s = Math.floor(c.castMs / SEC) % 60;
  var say = lab[0] + ' ใช้ ' + thRead(c.spellId) + ' ตอน ' + m + ' นาที ' + s + ' วินาที ' + (c.pyt ? 'มีตรา PYT ' + c.stacks + ' สแต็ก' : 'ไม่มีตรา');
  return { kind: 'choice', facts: { voice: { th: say, text: castTh(lab[0], c) }, target: 0 }, media: mediaOf([c.spellId], c.pyt),
   promptTh: 'จากเสียงที่ได้ยิน ' + (prec === 'centisecond' ? 'พร้อมจริงเวลาไหน' : 'คอลว่าพร้อมเวลาไหน'), precision: prec,
   choices: ch.labels, answer: { index: ch.index }, scored: true, castInfo: c, voiceScoring: true,
   explainTh: castTh(lab[0], c) + ' · ' + K.shortcutTh(c) + ' → ' + callLabel(c, prec), steps: K.castSteps(c), evidence: K.evidenceFor(c) };
 };

 /* ---------- Situations ---------- */
 function situation(r, cfg, spellId, info){
  var st = stForInfo(r, cfg, info), castMs = K.gameTime(r, 60, 1080), win = windowFor(info, spellId, castMs, st);
  return { spellId: spellId, st: st, castMs: castMs, win: win, info: info };
 }
 function statusChoice(status, labelsTh){ return { labels: (labelsTh || STATUS_TH).slice(), index: STATUS.indexOf(status) }; }
 GEN.S01 = function(r, cfg){
  var x = situation(r, cfg, K.pickSpell(r, cfg), infoLevel(r)), lab = labels(r, 1, cfg)[0];
  var E = timeNear(r, x.win), status = statusAt(x.win, E), ch = statusChoice(status);
  return { kind: 'choice', facts: { sit: { label: lab, spell: x.spellId, cast: x.castMs, info: x.info, pyt: x.info === 'exact' ? x.st.pyt : x.info === 'stacksUnknown' ? true : null, stacks: x.info === 'exact' && x.st.pyt ? x.st.stacks : null }, engage: E },
   media: mediaOf([x.spellId], x.info !== 'pytUnknown' && (x.info === 'stacksUnknown' || x.st.pyt)),
   promptTh: 'ทีมจะเปิดไฟต์ตอน ' + K.fmtClock(E) + ' · ' + K.sname(x.spellId) + ' ของ ' + lab + ' ตอนนั้น', choices: ch.labels, answer: { index: ch.index }, scored: true,
   castInfo: x.win.cast, unknownInfo: status === 'maybe',
   explainTh: K.sname(x.spellId) + ' กด ' + K.fmtClock(x.castMs) + ' (' + infoLine(x.info, x.st) + ') · ' + windowTh(x.win) + ' · ไฟต์ ' + K.fmtClock(E) + ' → ' + STATUS_TH[STATUS.indexOf(status)],
   evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED'] };
 };
 GEN.S02 = function(r, cfg){
  var n = 3, lab = labels(r, n, cfg), xs = [], i;
  for(i = 0; i < n; i++) xs.push(situation(r, cfg, K.pickSpell(r, cfg), infoLevel(r)));
  var t = r.int(0, n - 1), x = xs[t], now = timeNear(r, x.win), status = statusAt(x.win, now), ch = statusChoice(status, ['ยังไม่พร้อม', 'พร้อมแล้ว', 'ไม่แน่ใจ']);
  return { kind: 'choice', facts: { radar: xs.map(function(o, j){ return { label: lab[j], spell: o.spellId, cast: o.castMs, info: o.info, pyt: o.info === 'exact' ? o.st.pyt : o.info === 'stacksUnknown' ? true : null, stacks: o.info === 'exact' && o.st.pyt ? o.st.stacks : null }; }), now: now, target: t, asked: lab[t] },
   media: mediaOf(xs.map(function(o){ return o.spellId; }), xs.some(function(o){ return o.info === 'stacksUnknown' || (o.info === 'exact' && o.st.pyt); })),
   promptTh: 'ตอนนี้ ' + K.fmtClock(now) + ' · ' + K.sname(x.spellId) + ' ของ ' + lab[t], choices: ch.labels, answer: { index: ch.index }, scored: true,
   castInfo: x.win.cast, unknownInfo: status === 'maybe',
   explainTh: lab[t] + ': ' + K.sname(x.spellId) + ' กด ' + K.fmtClock(x.castMs) + ' (' + infoLine(x.info, x.st) + ') · ' + windowTh(x.win) + ' → ' + ['ยังไม่พร้อม', 'พร้อมแล้ว', 'ไม่แน่ใจ'][STATUS.indexOf(status)],
   evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED'] };
 };
 GEN.S03 = function(r, cfg){
  var x = situation(r, cfg, 'retribution', infoLevel(r)), lab = labels(r, 1, cfg)[0], obj = r.pick(NS.names ? NS.names.OBJECTIVES : [{ th: 'เต่า', en: 'Turtle' }]);
  var facts = { sit: { label: lab, spell: 'retribution', cast: x.castMs, info: x.info, pyt: x.info === 'exact' ? x.st.pyt : x.info === 'stacksUnknown' ? true : null, stacks: x.info === 'exact' && x.st.pyt ? x.st.stacks : null }, objective: obj.th + ' (' + obj.en + ')' };
  var media = mediaOf(['retribution'], x.info === 'stacksUnknown' || (x.info === 'exact' && x.st.pyt));
  if(r.chance(0.6)){
   var T = timeNear(r, x.win), status = statusAt(x.win, T);
   var ch = statusChoice(status, ['Retribution ยังไม่พร้อม: ตีได้', 'Retribution พร้อมแล้ว: ระวังโดนแย่ง', 'ไม่แน่ใจ: ข้อมูลไม่พอ']);
   facts.fight = T; facts.ask = 'decision';
   return { kind: 'choice', facts: facts, media: media, promptTh: 'จะตี' + obj.th + 'ตอน ' + K.fmtClock(T) + ' · Retribution ของ ' + lab, choices: ch.labels, answer: { index: ch.index }, scored: true,
    castInfo: x.win.cast, unknownInfo: status === 'maybe',
    explainTh: 'Retribution 35 วินาที กด ' + K.fmtClock(x.castMs) + ' (' + infoLine(x.info, x.st) + ') · ' + windowTh(x.win) + ' · ตี ' + K.fmtClock(T), evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED'] };
  }
  // Earliest possible return (always knowable once the cast time is seen).
  var f = K.fmtExact, truth = f(x.win.earliestMs), w12 = C().durationMs(35, 12), w0 = C().durationMs(35, 0);
  var cands = [f(x.win.latestMs), f(x.castMs + w12), f(x.castMs + w0), f(x.win.earliestMs + 60 * SEC), f(x.castMs + C().durationMs(50, 20)), f(x.win.earliestMs + SEC)];
  var ch2 = choicesWith(r, truth, [], cands, [f(x.win.earliestMs + 10 * SEC), f(x.win.earliestMs - SEC)]); if(!ch2) return null;
  facts.ask = 'earliest';
  return { kind: 'choice', facts: facts, media: media, promptTh: 'วางแผนตี' + obj.th + ': Retribution ของ ' + lab + ' กลับมาได้เร็วที่สุดตอนไหน', precision: 'centisecond',
   choices: ch2.labels, answer: { index: ch2.index }, scored: true, castInfo: x.win.cast,
   explainTh: 'Retribution 35 วินาที กด ' + K.fmtClock(x.castMs) + ' (' + infoLine(x.info, x.st) + ') · เร็วที่สุด = ' + (x.info === 'exact' ? 'เวลาพร้อมจริง' : 'ถ้าลด 20%') + ' → ' + truth, evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED'] };
 };
 GEN.S04 = function(r, cfg){
  var c = exactCastFor(r, cfg, 0), lab = labels(r, 1, cfg)[0], prec = precisionOf(cfg);
  var P = NS.names ? NS.names.POSITIONS : [{ id: 'gold', en: 'Gold Lane' }, { id: 'exp', en: 'EXP Lane' }, { id: 'mid', en: 'Mid Lane' }, { id: 'jungle', en: 'Jungle' }];
  var pos = r.pick(P), posCh = choicesWith(r, pos.en, [], P.map(function(x){ return x.en; }), []);
  var spCh = choicesWith(r, K.sname(c.spellId), [], S().list.map(function(s){ return s.en; }), []);
  var tCh = timeChoicesFor(r, c, prec); if(!posCh || !spCh || !tCh) return null;
  return { kind: 'steps', facts: { scene: { label: lab, pos: pos.id, posEn: pos.en, spell: c.spellId, cast: c.castMs, pyt: c.pyt, stacks: c.pyt ? c.stacks : null }, flashMs: flashMs(cfg, 1.5) },
   media: mediaOf([c.spellId], c.pyt), promptTh: 'คอลให้ทีมตามลำดับ: ตำแหน่ง → คาถา → เวลากลับ', precision: prec,
   parts: [
    { promptTh: '1 · ตำแหน่ง', choices: posCh.labels, answer: { index: posCh.index }, role: 'position', points: 100 },
    { promptTh: '2 · คาถาที่ใช้ไป', choices: spCh.labels, answer: { index: spCh.index }, role: 'spell', points: 100 },
    { promptTh: '3 · คาถากลับมาเวลาไหน', choices: tCh.labels, answer: { index: tCh.index }, role: 'time', points: 300 }
   ], scored: true, castInfo: c, scoring: 'shotcaller',
   explainTh: 'คอล: “' + pos.en + ' · ' + K.sname(c.spellId) + ' · ' + callLabel(c, prec) + '” · ' + K.shortcutTh(c), steps: K.castSteps(c), evidence: K.evidenceFor(c) };
 };
 GEN.S05 = function(r, cfg){
  var info = r.weighted(['exact', 'stacksUnknown', 'pytUnknown', 'castUnknown'], [20, 35, 30, 15]);
  var id = K.pickSpell(r, cfg), base = S().get(id).base, lab = labels(r, 1, cfg)[0], f = K.fmtExact;
  function rangeTh(a, b){ return a === b ? 'พร้อม ' + f(a) + ' พอดี' : f(a) + ' – ' + f(b); }
  var st = info === 'castUnknown' ? { pyt: r.chance(0.5), stacks: r.int(0, 8) } : stForInfo(r, cfg, info);
  var castMs = K.gameTime(r, 60, 1080), seenAt = castMs + r.int(5, 30) * SEC;
  var truth, win = null, cands = [];
  function addWin(level, anchor, b){ var w = level === 'exact' ? null : C().unknownWindow(b || base, anchor, level === 'stacksUnknown' ? true : null); if(w) cands.push(rangeTh(w.earliestMs, w.latestMs)); }
  if(info === 'castUnknown'){
   truth = UNKNOWN_TH;
   addWin('stacksUnknown', seenAt); addWin('pytUnknown', seenAt); var cc = mkCast(0, id, seenAt, st); cands.push(rangeTh(cc.readyMs, cc.readyMs));
  } else {
   win = windowFor(info, id, castMs, st); truth = rangeTh(win.earliestMs, win.latestMs);
   if(info !== 'stacksUnknown') addWin('stacksUnknown', castMs);
   if(info !== 'pytUnknown') addWin('pytUnknown', castMs);
   cands.push(rangeTh(win.earliestMs + 60 * SEC, win.latestMs + 60 * SEC));
   var c12 = mkCast(0, id, castMs, { pyt: true, stacks: 0 }); cands.push(rangeTh(c12.readyMs, c12.readyMs));
   var c0 = mkCast(0, id, castMs, { pyt: false }); cands.push(rangeTh(c0.readyMs, c0.readyMs));
   K.BASES.forEach(function(b){ if(b !== base && Math.abs(b - base) <= 40) addWin(info === 'exact' ? 'stacksUnknown' : info, castMs, b); });
  }
  var ch = choicesWith(r, truth, truth === UNKNOWN_TH ? [] : [UNKNOWN_TH], cands, []); if(!ch) return null;
  var line = info === 'castUnknown' ? lab + ': เห็น ' + K.sname(id) + ' ติดคูลดาวน์ตอน ' + K.fmtClock(seenAt) + ' แต่ไม่เห็นว่ากดตอนไหน' : lab + ' ใช้ ' + K.sname(id) + ' ตอน ' + K.fmtClock(castMs) + ' · ' + infoLine(info, st);
  return { kind: 'choice', facts: { fog: { label: lab, spell: id, info: info, cast: info === 'castUnknown' ? null : castMs, seen: info === 'castUnknown' ? seenAt : null, pyt: info === 'exact' ? st.pyt : info === 'stacksUnknown' ? true : null, stacks: info === 'exact' && st.pyt ? st.stacks : null, line: line } },
   media: mediaOf([id], info === 'stacksUnknown' || (info === 'exact' && st.pyt)),
   promptTh: K.sname(id) + ' ของ ' + lab + ' พร้อมได้ช่วงไหน (เร็วสุด – ช้าสุด)', precision: 'centisecond', choices: ch.labels, answer: { index: ch.index }, scored: true,
   castInfo: win && win.cast, unknownInfo: info !== 'exact',
   explainTh: info === 'castUnknown' ? 'ไม่รู้เวลากด จึงบอกเวลาพร้อมไม่ได้: ข้อมูลไม่พอ' : INFO_TH[info] + ' · ' + windowTh(win) + (info === 'stacksUnknown' ? ' (ลด 20% ถึง 12%)' : info === 'pytUnknown' ? ' (ลด 20% ถึงไม่มีตรา)' : ''),
   evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED'] };
 };
 GEN.S06 = function(r, cfg){
  var c = exactCastFor(r, cfg, 0), lab = labels(r, 1, cfg)[0], prec = precisionOf(cfg);
  var cues = NS.names && NS.names.EP01_CUES && NS.names.EP01_CUES.length >= 4 ? NS.names.EP01_CUES : null;
  var useCue = !!cues && !(cfg && cfg.ep01Cue === 'off');
  var tCh = timeChoicesFor(r, c, prec); if(!tCh) return null;
  var base = { media: mediaOf([c.spellId], c.pyt), precision: prec, scored: true, castInfo: c, steps: K.castSteps(c), evidence: K.evidenceFor(c) };
  if(!useCue){
   return Object.assign(base, { kind: 'choice', facts: { scene: { label: lab, cue: null, spell: c.spellId, cast: c.castMs, pyt: c.pyt, stacks: c.pyt ? c.stacks : null }, flashMs: flashMs(cfg, 1), cueMissing: !cues, cueOff: !!cues },
    promptTh: lab + ' พร้อมเวลาไหน (ไม่มี cue จุดพุ่ม EP.01 ในข้อนี้)', choices: tCh.labels, answer: { index: tCh.index },
    explainTh: (cues ? 'ปิด cue EP.01 ไว้ ' : 'ไม่พบข้อมูล cue EP.01 ') + 'จึงถามแค่เวลา · ' + castTh(lab, c) + ' → ' + callLabel(c, prec) });
  }
  var cue = r.pick(cues), cueCh = choicesWith(r, cue.code, [cue.pair], cues.map(function(x){ return x.code; }), []); if(!cueCh) return null;
  return Object.assign(base, { kind: 'steps', facts: { scene: { label: lab, cue: cue.code, cueTh: cue.th, spell: c.spellId, cast: c.castMs, pyt: c.pyt, stacks: c.pyt ? c.stacks : null }, flashMs: flashMs(cfg, 1.5) },
   promptTh: 'คอลสองอย่าง: เห็นที่จุดไหน แล้วคาถาพร้อมเวลาไหน',
   parts: [
    { promptTh: '1 · เห็น ' + lab + ' ที่จุดไหน (EP.01)', choices: cueCh.labels, answer: { index: cueCh.index }, role: 'location' },
    { promptTh: '2 · ' + K.sname(c.spellId) + ' ของ ' + lab + ' พร้อมเวลาไหน', choices: tCh.labels, answer: { index: tCh.index }, role: 'time' }
   ],
   explainTh: 'จุด ' + cue.code + ' = ' + cue.th + ' (คู่ฝั่งตรงข้ามคือ ' + cue.pair + ') · ' + castTh(lab, c) + ' → ' + callLabel(c, prec) });
 };
 GEN.S07 = function(r, cfg){
  var c = exactCastFor(r, cfg, 0), lab = labels(r, 1, cfg)[0], prec = precisionOf(cfg);
  var others = r.shuffle(S().list.map(function(s){ return s.id; }).filter(function(x){ return x !== c.spellId; })).slice(0, 3);
  var ids = r.shuffle(others.concat([c.spellId]));
  var tCh = timeChoicesFor(r, c, prec); if(!tCh) return null;
  var ok = K.iconOk(cfg);
  return { kind: 'steps', facts: { scene: { label: lab, spell: c.spellId, cast: c.castMs, pyt: c.pyt, stacks: c.pyt ? c.stacks : null }, hideName: true },
   media: mediaOf(ids, c.pyt), promptTh: 'คอลเงียบ: ปักไอคอนคาถา แล้วเลือกเวลาที่จะพร้อม', precision: prec,
   parts: [
    { promptTh: '1 · ไอคอนคาถาที่ ' + lab + ' ใช้', choices: ids.map(function(){ return ''; }), choiceSpells: ids, hideName: true, answer: { index: ids.indexOf(c.spellId) }, role: 'icon' },
    { promptTh: '2 · เวลาที่จะพร้อม', choices: tCh.labels, answer: { index: tCh.index }, role: 'time' }
   ],
   scored: ok, unscoredReasonTh: ok ? null : 'ส่วนไอคอนต้องจำจากรูป ไอคอนยังโหลดไม่ครบ จึงไม่นับคะแนน', castInfo: c,
   explainTh: 'ไอคอน ' + K.sname(c.spellId) + ' + “' + callLabel(c, prec) + '” · ' + K.shortcutTh(c), steps: K.castSteps(c), evidence: K.evidenceFor(c) };
 };
 // Full match: 2–3 enemies, stacks from a starting K/A count plus events, ordered casts (a recast only once ready), three decisions.
 GEN.S08 = function(r, cfg){
  var n = r.int(2, 3), lab = labels(r, n, cfg), prec = precisionOf(cfg), i;
  var pool = K.poolFor(cfg), people = [];
  for(i = 0; i < n; i++) people.push({ ownerId: 'o' + i, label: lab[i], pyt: r.chance(0.6), start: r.int(0, 5), spell: K.pickSpell(r, cfg, pool) });
  var t0 = r.int(240, 900), events = [], casts = [], used = {}, ne = 0;
  function freeS(lo, hi){ for(var k = 0; k < 30; k++){ var s = r.int(lo, hi); if(!used[s]) { used[s] = 1; return s; } } return null; }
  // kills/assists between t0 and t0+150
  var nev = r.int(2, 4);
  for(i = 0; i < nev; i++){ var who = r.pick(people), s = freeS(t0, t0 + 150); if(s == null) return null; events.push({ id: 'e' + (++ne), ownerId: who.ownerId, label: who.label, type: r.weighted(['kill', 'assist', 'death'], [45, 40, 15]), atMs: s * SEC }); }
  function castFor(p, castS){
   var at = C().stacksAtCast(events, p.ownerId, castS * SEC), stacks = Math.min(8, p.start + at.rawCount);
   var c = C().createCast({ id: 'c' + casts.length, ownerId: p.ownerId, spellId: p.spell, castMs: castS * SEC, pyt: p.pyt, stacks: p.pyt ? stacks : undefined });
   casts.push({ ownerId: p.ownerId, label: p.label, spellId: p.spell, castMs: c.castMs, pyt: p.pyt, stacks: c.stacks, durationMs: c.durationMs, readyMs: c.readyMs, startStacks: p.start, c: c });
   return c;
  }
  for(i = 0; i < n; i++){ var cs = freeS(t0 + 10, t0 + 170); if(cs == null) return null; castFor(people[i], cs); }
  // optional recast by the first person once the spell is back (never earlier)
  var first = casts[0];
  if(r.chance(0.35)){ var rs = Math.ceil(first.readyMs / SEC) + r.int(0, 20); if(!used[rs]){ used[rs] = 1; castFor(people[0], rs); } }
  casts.sort(function(a, b){ return a.castMs - b.castMs; });
  events.sort(function(a, b){ return a.atMs - b.atMs; });
  // decisions
  var lastOf = function(owner){ var l = null; casts.forEach(function(x){ if(x.ownerId === owner) l = x; }); return l; };
  var A = lastOf(people[0].ownerId), B = lastOf(people[1].ownerId);
  var X = (Math.floor(Math.max(A.castMs, B.castMs) / SEC) + r.int(5, 90)) * SEC;
  var d1 = X >= A.readyMs ? 1 : 0;
  var d2 = A.readyMs === B.readyMs ? 2 : A.readyMs < B.readyMs ? 0 : 1;
  var d3c = B.c, tCh = timeChoicesFor(r, d3c, prec, [callMs(A.c, prec)]); if(!tCh) return null;
  var log = { events: events, casts: casts.map(function(x){ return { ownerId: x.ownerId, spellId: x.spellId, castMs: x.castMs, pyt: x.pyt, stacks: x.stacks, durationMs: x.durationMs, startStacks: x.startStacks }; }) };
  var timeline = events.map(function(e){ return { at: e.atMs, label: e.label, type: e.type }; }).concat(casts.map(function(x){ return { at: x.castMs, label: x.label, type: 'cast', spell: x.spellId, pyt: x.pyt, stacks: x.pyt ? x.stacks : null, ready: x.readyMs }; }))
   .sort(function(a, b){ return a.at - b.at; });
  return { kind: 'steps', facts: { match: { people: people.map(function(p){ return { label: p.label, pyt: p.pyt, start: p.start, spell: p.spell }; }), timeline: timeline }, replay: true },
   media: mediaOf(people.map(function(p){ return p.spell; }), people.some(function(p){ return p.pyt; })), precision: prec,
   promptTh: 'ไล่เหตุการณ์ตามลำดับ แล้วตัดสินใจทีละจุด',
   parts: [
    { promptTh: '1 · ตอน ' + K.fmtClock(X) + ' ' + K.sname(A.spellId) + ' ของ ' + A.label + ' (ครั้งล่าสุด) พร้อมไหม', choices: ['ยังไม่พร้อม', 'พร้อมแล้ว'], answer: { index: d1 }, role: 'decision' },
    { promptTh: '2 · ใครได้คาถากลับมาก่อน', choices: [A.label + ' · ' + K.sname(A.spellId), B.label + ' · ' + K.sname(B.spellId), 'พร้อมพร้อมกัน'], answer: { index: d2 }, role: 'order' },
    { promptTh: '3 · คอลให้ทีม: ' + K.sname(B.spellId) + ' ของ ' + B.label + ' พร้อมเวลาไหน', choices: tCh.labels, answer: { index: tCh.index }, role: 'time' }
   ], scored: true, castInfo: d3c,
   explainTh: casts.map(function(x){ return x.label + ' ' + K.sname(x.spellId) + ' ' + K.fmtClock(x.castMs) + ' (' + (x.pyt ? 'PYT ' + x.stacks : 'ไม่มีตรา') + ') → ' + K.fmtExact(x.readyMs); }).join(' · '),
   steps: K.castSteps(d3c), evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED', 'OWNER_TESTED'],
   extraCheck: function(){ return checkLog(log); } };
 };

 Object.keys(GEN).forEach(function(id){ Q.register(id, GEN[id]); });
 NS.questionsMatch = Object.freeze({ VERSION: Q.MATCH_VERSION, UNKNOWN_TH: UNKNOWN_TH, STATUS: STATUS, STATUS_TH: STATUS_TH, INFO_TH: INFO_TH,
  labels: labels, windowFor: windowFor, statusAt: statusAt, snapshotOf: snapshotOf, checkLog: checkLog });
})(window);
