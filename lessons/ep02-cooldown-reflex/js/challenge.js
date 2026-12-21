/* Radalibar EP.02 · scoring and Reflex Challenges (spec V2.0 section 08, round 05).
   Pure functions, no DOM, no timers. Every function that depends on time takes `now` (ms) from the caller,
   so the same run replays identically under a controlled clock. Deadlines use elapsed time, never tick counts.

   Standard correct answer = 500 + speed + combo (+250 in the exact pool). Speed comes from the first inclusive
   threshold of the question's timing profile, on the raw elapsed time. The streak goes up before its bonus.
   A wrong answer or a timeout gives 0 and resets the streak. Nothing ever deducts points.

   H01 60 Seconds: 60 s from the first presented question. A wrong answer takes 3 s off once (clamped at 0)
     and moves on at once without showing the solution. Ends once at expiry; the unfinished question is not
     an attempt; late answers and repeated taps are ignored.
   H02 Survival: 3 lives; each wrong answer or timeout costs one. Per-question deadlines by band of ten:
     8, 6, 5, 4, 3 s, then 2 s.
   H03 Perfect 30: stops at the first miss, or at 30 correct.
   Settings are frozen at the start of a run. Every submission names the question id it answers.
   ROUND 05b (Rada): competitive runs never pause; while the page is hidden every submission is rejected; the
   hidden time stays inside the response time of the question (and so in the mean correct time).
   ROUND 07: H04 Friend Challenge and H05 Daily Challenge play a fixed list of questions (js/match.js builds it):
     same standard formula, no clock, no lives; a wrong answer moves on without the solution; ends after the last item.
   S04 Shotcaller has its own 1,000-point ceiling: position 100 + spell 100 + time 300 + speed up to 500 (multi-target
   thresholds) only when all three are right; it never adds or breaks a combo.
   Chapter 10: 10.1 multi-target (20) → 10.2 decisions (20) → 10.3 final examination (50 = five blocks of 10),
   ranked by correct count. Results are kept apart from chapter stars (local key radalibar.ep02.final). */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var SCORING_VERSION = 'score-1.1.0';   // 1.1.0 (ROUND 05b): hidden submissions rejected, rank C = ROOKIE

 /* ---------- scoring ---------- */
 var PROFILES = Object.freeze({
  recognition: Object.freeze([600, 900, 1200, 2000, 3000]),
  standard:    Object.freeze([1000, 1500, 2000, 3000, 5000]),
  manual:      Object.freeze([1500, 2000, 3000, 4000, 6000]),
  stack:       Object.freeze([2000, 3000, 4000, 5000, 7000]),
  snapshot:    Object.freeze([2500, 3500, 5000, 7000, 9000]),
  multi:       Object.freeze([3000, 4000, 6000, 8000, 10000])
 });
 var PROFILE_TH = Object.freeze({ recognition: 'จำคาถา', standard: 'คำนวณมาตรฐาน', manual: 'พิมพ์เอง / แปลงด้วยตรา', stack: 'นับสแต็ก', snapshot: 'Snapshot', multi: 'หลายเป้าหมาย', none: 'ไม่มีโบนัสความเร็ว' });
 var SPEED = Object.freeze([500, 400, 300, 200, 100]);
 var BASE_POINTS = 500, EXACT_BONUS = 250;

 // Most specific profile wins: multi before snapshot before stack before manual. Sorting has no speed rank.
 function profileFor(q){
  if(!q) return 'standard';
  if(q.kind === 'sort') return 'none';
  if(q.drill === 'C08' || q.drill === 'C09') return 'multi';
  if(q.drill && /^[MS]/.test(q.drill)) return q.drill === 'M07' || q.drill === 'M01' || q.drill === 'M08' ? 'snapshot' : 'multi';   // ROUND 07: memory and situations
  if(q.facts && q.facts.events) return 'snapshot';
  if(q.drill === 'C07') return 'stack';
  if(q.kind === 'time' || q.kind === 'int' || q.kind === 'dec' || q.drill === 'C06') return 'manual';
  if(q.drill && q.drill.charAt(0) === 'R') return 'recognition';
  return 'standard';
 }
 function speedPoints(profile, ms){
  var t = PROFILES[profile]; if(!t || typeof ms !== 'number' || !(ms >= 0)) return 0;
  for(var i = 0; i < t.length; i++) if(ms <= t[i]) return SPEED[i];
  return 0;
 }
 function comboBonus(streak){ return streak >= 30 ? 300 : streak >= 20 ? 200 : streak >= 10 ? 100 : streak >= 5 ? 50 : 0; }
 // opts: { ms, profile, streakBefore, exact (exact pool), noSpeed (hidden tab or no speed rank) }
 function scoreCorrect(opts){
  var streak = (opts.streakBefore || 0) + 1;
  var speed = opts.noSpeed ? 0 : speedPoints(opts.profile, opts.ms), combo = comboBonus(streak), exact = opts.exact ? EXACT_BONUS : 0;
  return { points: BASE_POINTS + speed + combo + exact, base: BASE_POINTS, speed: speed, combo: combo, exact: exact, streak: streak };
 }

 // ROUND 07 · S04 Shotcaller: parts right/wrong in order position, spell, time.
 var SHOT = Object.freeze({ position: 100, spell: 100, time: 300, speedMax: 500, profile: 'multi' });
 function scoreShotcaller(partsOk, ms, noSpeed){
  var pts = [SHOT.position, SHOT.spell, SHOT.time], base = 0, all = partsOk.length === 3;
  partsOk.forEach(function(ok, i){ if(ok) base += pts[i] || 0; else all = false; });
  var speed = all && !noSpeed ? speedPoints(SHOT.profile, ms) : 0;
  return { points: base + speed, base: base, speed: speed, combo: 0, exact: 0, all: all, shotcaller: true };
 }

 /* ---------- ranks (H01) ---------- */
 var RANKS = Object.freeze([
  Object.freeze({ id: 'S++', name: 'HUMAN TIMER', acc: 0.98, mean: 1000, min: 15 }),
  Object.freeze({ id: 'S+', name: 'COOLDOWN DEMON', acc: 0.95, mean: 1500, min: 12 }),
  Object.freeze({ id: 'S', name: 'TRACKER', acc: 0.90, mean: 2000, min: 10 }),
  Object.freeze({ id: 'A', name: 'SHARP', acc: 0.85, mean: 3000, min: 8 }),
  Object.freeze({ id: 'B', name: 'SOLID', acc: 0.75, mean: null, min: 5 }),
  Object.freeze({ id: 'C', name: 'ROOKIE', acc: 0, mean: null, min: 5 })   // name decided by Rada (ROUND 05b)
 ]);
 // Highest satisfied row, on unrounded values. Below 5 attempts: unranked (null). No correct answer: no mean.
 function rankFor(attempts, correct, meanCorrectMs){
  if(attempts < 5) return null;
  var acc = correct / attempts;
  for(var i = 0; i < RANKS.length; i++){
   var r = RANKS[i];
   if(attempts < r.min || acc < r.acc) continue;
   if(r.mean != null && !(meanCorrectMs != null && meanCorrectMs <= r.mean)) continue;
   return r;
  }
  return null;
 }

 /* ---------- presets (frozen at run start) ---------- */
 function P(o){ return Object.freeze(o); }
 var BASE_PRESET = { spellSet: 'core', focusSpell: null, pyt: 'off', answer: 'tactical', input: 'choices', drills: Object.freeze(['C01']), special: 'off', snapshot: 'off', weights: 'priority', mode: 'normal', hideName: false, iconScoring: false, weak: Object.freeze({}) };
 var PRESETS = Object.freeze({
  'standard': P(Object.assign({}, BASE_PRESET, { id: 'standard', pool: 'tactical', th: 'มาตรฐาน: คาถาหลัก ไม่มีตรา เวลาคอล 4 ตัวเลือก', ranked: true })),
  'exact': P(Object.assign({}, BASE_PRESET, { answer: 'exact', id: 'exact', pool: 'exact', th: 'เวลาจริง (mm:ss.xx) +250 ต่อข้อ คะแนนแยกกลุ่ม', ranked: true }))
 });
 // ROUND 07: H04 / H05 use the standard preset (tactical calls, four choices); their questions come from a plan.
 PRESETS = Object.freeze(Object.assign({}, PRESETS, {
  'friend': P(Object.assign({}, BASE_PRESET, { id: 'friend', pool: 'tactical', th: 'ท้าเพื่อน: โจทย์ชุดเดียวกันแบบสลับตัวเลข ความยากเท่ากัน', ranked: false })),
  'daily': P(Object.assign({}, BASE_PRESET, { id: 'daily', pool: 'tactical', th: 'รายวัน: โจทย์ชุดเดียวกันทุกคน เปลี่ยนทุกวันตามเวลาไทย (UTC+7)', ranked: false }))
 }));
 var MODES = Object.freeze({
  H01: P({ id: 'H01', en: '60 Second Reflex', th: '60 วินาที', goalTh: 'ตอบให้ถูกมากที่สุดใน 60 วินาที ผิดหัก 3 วินาที', presets: Object.freeze(['standard', 'exact']) }),
  H02: P({ id: 'H02', en: 'Survival', th: 'เอาตัวรอด', goalTh: '3 ชีวิต เวลาต่อข้อสั้นลงทุก 10 ข้อ', presets: Object.freeze(['standard']) }),
  H03: P({ id: 'H03', en: 'Perfect 30', th: 'สมบูรณ์แบบ 30', goalTh: 'ตอบถูกติดกัน 30 ข้อ ผิดข้อเดียวจบ', presets: Object.freeze(['standard']) }),
  H04: P({ id: 'H04', en: 'Friend Challenge', th: 'ท้าเพื่อน', goalTh: '20 ข้อ ความยากเท่ากัน ส่งลิงก์ให้เพื่อนเล่นแล้วเทียบผล', presets: Object.freeze(['friend']), list: true }),
  H05: P({ id: 'H05', en: 'Daily Challenge', th: 'ท้าทายรายวัน', goalTh: '20 ข้อ ชุดเดียวกันทุกคน วันละชุด (เวลาไทย UTC+7)', presets: Object.freeze(['daily']), list: true })
 });
 var H01_MS = 60000, PENALTY_MS = 3000, LIVES = 3, PERFECT = 30, BANDS = Object.freeze([8, 6, 5, 4, 3]), LAST_BAND = 2;
 function deadlineSeconds(index){ var b = Math.floor(index / 10); return b < BANDS.length ? BANDS[b] : LAST_BAND; }
 function presetKey(mode, preset){ return [mode, preset.id, preset.pool, SCORING_VERSION, NS.questions ? NS.questions.GEN_VERSION : 'gen', NS.clock ? NS.clock.RULES_VERSION : 'clock'].join('|'); }
 // ROUND 07: list modes also name the plan version (and the match generator) so unlike plans are never compared.
 function listKey(mode, preset, planVersion){
  var k = presetKey(mode, preset), Qn = NS.questions, pd = NS.match && NS.match.PLANS ? NS.match.PLANS[planVersion] : null;
  if(pd && pd.gen === 2 && Qn) k = k.replace('|' + Qn.GEN_VERSION + '|', '|' + Qn.GEN2_VERSION + '|');   // ROUND 08c: plan-2 runs say gen-2.0.0 (plan-1 keys unchanged)
  return k + '|' + (planVersion || 'plan') + '|' + (Qn && Qn.MATCH_VERSION || 'match'); }

 /* ---------- runs (immutable state, each step returns a new state) ---------- */
 function freezeDeep(o){ if(o && typeof o === 'object' && !Object.isFrozen(o)){ Object.freeze(o); Object.keys(o).forEach(function(k){ freezeDeep(o[k]); }); } return o; }
 function nextQuestion(st, index, prevSig){ if(st.list) return st.list[index] || null; return NS.questions.sessionQuestion(st.preset, st.seed, index, prevSig); }
 function start(o){
  var mode = MODES[o.mode]; if(!mode) throw new RangeError('unknown mode ' + o.mode);
  var base = PRESETS[o.preset || 'standard']; if(!base || mode.presets.indexOf(base.id) < 0) throw new RangeError('preset ' + o.preset + ' not allowed for ' + o.mode);
  var preset = freezeDeep(Object.assign({}, base, o.overrides || {}));
  if(mode.list && !(Array.isArray(o.questions) && o.questions.length)) throw new RangeError(o.mode + ' needs a question list');
  var st = { id: o.runId || (o.mode + '-' + o.seed), mode: o.mode, preset: preset, key: mode.list ? listKey(o.mode, preset, o.planVersion) : presetKey(o.mode, preset), seed: String(o.seed),
   list: mode.list ? o.questions.slice() : null, meta: o.meta || null,
   scoringVersion: SCORING_VERSION, createdAt: o.now, startedAt: null, endsAt: null, penalties: 0,
   lives: o.mode === 'H02' ? LIVES : null, index: 0, q: null, presentedAt: null, deadlineAt: null, qHidden: false,
   hiddenSince: null, hiddenMs: 0, hiddenCount: 0, done: {}, items: [], score: 0, streak: 0, bestStreak: 0, correct: 0,
   ended: false, endReason: null, endedAt: null, ignored: 0 };
  st.q = nextQuestion(st, 0, null);
  return freezeDeep(st);
 }
 function upd(st, patch){ return freezeDeep(Object.assign({}, st, patch)); }
 function end(st, reason, now){ if(st.ended) return st; return upd(st, { ended: true, endReason: reason, endedAt: now, q: null, presentedAt: null, deadlineAt: null }); }
 function advance(st, now){
  var i = st.index + 1;
  if(st.list && i >= st.list.length) return end(upd(st, { index: i }), 'complete', now);
  return upd(st, { index: i, q: nextQuestion(st, i, st.q ? st.q.signature : null), presentedAt: null, deadlineAt: null, qHidden: st.hiddenSince != null });
 }
 // The question's evidence is on screen and answers are enabled: response time and deadlines start now.
 function present(st, qid, now){
  if(st.ended || !st.q || st.q.id !== qid || st.presentedAt != null) return st;
  var patch = { presentedAt: now };
  if(st.mode === 'H01' && st.startedAt == null){ patch.startedAt = now; patch.endsAt = now + H01_MS; }
  if(st.startedAt == null && st.mode !== 'H01') patch.startedAt = now;
  if(st.mode === 'H02') patch.deadlineAt = now + deadlineSeconds(st.index) * 1000;
  return upd(st, patch);
 }
 function timeLeftMs(st, now){
  if(st.mode === 'H01'){ if(st.endsAt == null) return H01_MS; return Math.max(0, st.endsAt - (st.ended ? st.endedAt : now)); }
  if(st.mode === 'H02'){ if(st.deadlineAt == null || st.ended) return null; return Math.max(0, st.deadlineAt - now); }
  return null;
 }
 // Apply what elapsed time decides: H01 expiry, H02 item timeout. Safe to call any number of times.
 function tick(st, now){
  if(st.ended) return st;
  if(st.mode === 'H01' && st.endsAt != null && now >= st.endsAt) return end(st, 'time', st.endsAt);
  if(st.mode === 'H02' && st.deadlineAt != null && now >= st.deadlineAt && st.q && !st.done[st.q.id]){
   var done = Object.assign({}, st.done); done[st.q.id] = true;
   var item = { qid: st.q.id, drill: st.q.drill, q: st.q, resp: null, correct: false, timeout: true, ms: st.deadlineAt - st.presentedAt, points: 0, speed: 0, combo: 0, exact: 0, streak: 0, hidden: st.qHidden, profile: profileFor(st.q) };
   var lives = st.lives - 1;
   var s2 = upd(st, { done: done, items: st.items.concat([item]), streak: 0, lives: lives });
   return lives <= 0 ? end(s2, 'lives', st.deadlineAt) : advance(s2, now);
  }
  return st;
 }
 // Returns the new state; st.lastResult tells the caller what happened ('ignored' leaves everything unchanged).
 function submit(st, qid, resp, now){
  var t = tick(st, now);
  if(t !== st) return t;                          // the deadline won: the answer is late
  if(st.ended || !st.q || st.q.id !== qid || st.done[qid] || st.presentedAt == null) return upd(st, { ignored: st.ignored + 1 });
  if(st.hiddenSince != null) return upd(st, { ignored: st.ignored + 1, hiddenRejected: (st.hiddenRejected || 0) + 1 });   // ROUND 05b: no answers while the page is hidden
  var q = st.q, ok = NS.questions.check(q, resp), ms = now - st.presentedAt, prof = profileFor(q);
  var done = Object.assign({}, st.done); done[qid] = true;
  var item = { qid: qid, drill: q.drill, q: q, resp: resp, correct: ok, timeout: false, ms: ms, hidden: st.qHidden, profile: prof, points: 0, speed: 0, combo: 0, exact: 0, streak: 0 };
  var patch = { done: done };
  if(ok){
   var sc = scoreCorrect({ ms: ms, profile: prof, streakBefore: st.streak, exact: st.preset.pool === 'exact', noSpeed: st.qHidden || prof === 'none' });
   item.points = sc.points; item.speed = sc.speed; item.combo = sc.combo; item.exact = sc.exact; item.streak = sc.streak;
   patch.score = st.score + sc.points; patch.streak = sc.streak; patch.bestStreak = Math.max(st.bestStreak, sc.streak); patch.correct = st.correct + 1;
  } else {
   patch.streak = 0;
   if(st.mode === 'H01'){ patch.penalties = st.penalties + 1; patch.endsAt = st.endsAt - PENALTY_MS; }
   if(st.mode === 'H02') patch.lives = st.lives - 1;
  }
  patch.items = st.items.concat([item]);
  var s2 = upd(st, patch);
  if(st.mode === 'H01' && now >= s2.endsAt) return end(s2, 'time', Math.max(now, s2.startedAt));   // the penalty used up the clock
  if(st.mode === 'H02' && s2.lives <= 0) return end(s2, 'lives', now);
  if(st.mode === 'H03' && !ok) return end(s2, 'miss', now);
  if(st.mode === 'H03' && s2.correct >= PERFECT) return end(s2, 'perfect', now);
  // ROUND 07: list modes (H04, H05) move on after a wrong answer too; advance() ends after the last item.
  return advance(s2, now);
 }
 // Competitive deadlines keep running while the page is hidden. The question that was on screen while
 // hidden gets no speed points (hidden time is never counted as reflex practice).
 function hide(st, now){ if(st.ended || st.hiddenSince != null) return st; return upd(st, { hiddenSince: now, qHidden: st.q ? true : st.qHidden, hiddenCount: st.hiddenCount + 1 }); }
 function show(st, now){ if(st.hiddenSince == null) return st; return tick(upd(st, { hiddenMs: st.hiddenMs + (now - st.hiddenSince), hiddenSince: null }), now); }
 function abandon(st, now){ return end(st, 'abandon', now); }

 function summary(st){
  var items = st.items, attempts = items.length, correct = items.filter(function(x){ return x.correct; });
  var mean = correct.length ? correct.reduce(function(a, x){ return a + x.ms; }, 0) / correct.length : null;
  var acc = attempts ? correct.length / attempts : null;
  var fast = items.filter(function(x){ return !x.timeout && x.ms < 100; }).length;
  var ranked = st.mode === 'H01' && st.preset.ranked && st.endReason !== 'abandon';
  var flags = [];
  if(attempts >= 10 && acc < 0.5) flags.push('low-accuracy');
  if(fast >= 3) flags.push('very-fast');
  if(st.hiddenCount) flags.push('hidden');
  return {
   mode: st.mode, preset: st.preset.id, pool: st.preset.pool, key: st.key, score: st.score, attempts: attempts, correct: correct.length,
   accuracy: acc, meanCorrectMs: mean, bestCombo: st.bestStreak, penalties: st.penalties, penaltySeconds: st.penalties * PENALTY_MS / 1000,
   lives: st.lives, endReason: st.endReason, rank: ranked ? rankFor(attempts, correct.length, mean) : null, ranked: ranked, flags: flags,
   items: st.list ? st.list.length : null, complete: st.endReason === 'complete',
   points: { base: correct.length * BASE_POINTS, speed: sum(items, 'speed'), combo: sum(items, 'combo'), exact: sum(items, 'exact') }
  };
 }
 function sum(items, k){ return items.reduce(function(a, x){ return a + (x[k] || 0); }, 0); }

 // Mistake analysis for the review screen: which error the learner most likely made.
 function mistakeTag(item){
  var q = item.q; if(item.correct) return null;
  if(item.timeout) return { id: 'timeout', th: 'หมดเวลา' };
  var c = q.castInfo; if(!c || q.kind !== 'choice' || typeof item.resp !== 'number') return { id: 'other', th: 'ตอบผิด' };
  var label = q.choices[item.resp], C = NS.clock;
  function f(ms){ return q.precision === 'centisecond' ? C.formatExact(ms) : C.formatClock(ms); }
  var truth = q.precision === 'centisecond' ? c.readyMs : C.callSeconds(c) * 1000;
  if(label === f(truth + 60000) || label === f(truth - 60000)) return { id: 'carry', th: 'ทดนาทีผิด' };
  if(c.pyt && label === f(c.castMs + c.baseSeconds * 1000)) return { id: 'emblem', th: 'ลืมตรา PYT' };
  if(!c.pyt && label === f(c.castMs + C.durationMs(c.baseSeconds, 12))) return { id: 'emblem', th: 'ใส่ตราทั้งที่ไม่มี' };
  if(q.precision !== 'centisecond' && c.readyMs % 1000 && label === f(Math.ceil(c.readyMs / 1000) * 1000)) return { id: 'round', th: 'ปัดขึ้นแทนปัดลง' };
  if(q.precision === 'centisecond' && label === f(Math.floor(c.readyMs / 1000) * 1000)) return { id: 'round', th: 'ใช้เวลาคอลแทนเวลาจริง' };
  var wrongGroup = [120, 90, 75, 50, 35].some(function(b){ return b !== c.baseSeconds && label === f(c.castMs + C.durationMs(b, c.reductionPct)); });
  if(wrongGroup) return { id: 'group', th: 'จำกลุ่มเวลาผิด' };
  if(c.pyt && [c.reductionPct - 1, c.reductionPct + 1].some(function(p){ return label === f(c.castMs + C.durationMs(c.baseSeconds, p)); })) return { id: 'stack', th: 'นับสแต็กผิด' };
  return { id: 'other', th: 'บวกเวลาผิด' };
 }
 function analysis(items){
  var by = {}; items.forEach(function(x){ var t = mistakeTag(x); if(t){ by[t.id] = by[t.id] || { id: t.id, th: t.th, n: 0 }; by[t.id].n++; } });
  return Object.keys(by).map(function(k){ return by[k]; }).sort(function(a, b){ return b.n - a.n; });
 }

 /* ---------- warm-up (unranked): 3 minutes in five blocks ---------- */
 var WARMUP = Object.freeze([
  // ROUND 08b: gen-2.0.0 · Second Flip (C04) and Minute Decision (C05) join as beginner steps
  P({ id: 'recognition', th: 'จำคาถา', seconds: 30, cfg: P({ drills: Object.freeze(['R01']), spellSet: 'all', pyt: 'off', gen: 2 }) }),
  P({ id: 'core', th: 'บวกเวลาคาถาหลัก', seconds: 60, cfg: P({ drills: Object.freeze(['C01', 'C04', 'C01', 'C05']), spellSet: 'core', pyt: 'off', gen: 2 }) }),
  P({ id: 'carry', th: 'ทดนาที', seconds: 30, cfg: P({ drills: Object.freeze(['C01']), spellSet: 'core', pyt: 'off', carry: 'force', gen: 2 }) }),
  P({ id: 'pyt', th: 'ตรา PYT', seconds: 30, cfg: P({ drills: Object.freeze(['C06', 'C01', 'C07']), spellSet: 'core', pyt: 'on', gen: 2 }) }),
  P({ id: 'recall', th: 'จำแวบเดียว', seconds: 30, cfg: P({ drills: Object.freeze(['R06']), spellSet: 'all', pyt: 'off', gen: 2 }) })
 ]);

 /* ---------- chapter mastery (available chapters now, dependent ones reserved for round 07) ---------- */
 var WINDOW = 20;   // recent unassisted answers kept per drill (shown as practice context, not as mastery)
 var RESERVED = Object.freeze({});   // ROUND 07: V08C (S05) and V10 (S08) are open
 // Chapter 10 in order: 10.1 multi-target → 10.2 decisions → 10.3 final. A stage opens once the one before has ≥ 1 star / a rank.
 var CH10 = Object.freeze([Object.freeze({ id: 'V10A', th: '10.1 หลายเป้าหมาย', items: 20 }), Object.freeze({ id: 'V10B', th: '10.2 ตัดสินใจ', items: 20 }), Object.freeze({ id: 'FINAL', th: '10.3 ข้อสอบรวม 50 ข้อ', items: 50 })]);
 function loadMastery(){
  var raw = NS.storage ? NS.storage.getJSON('mastery', null) : null, o = {};
  if(raw && typeof raw === 'object') Object.keys(raw).forEach(function(k){
   if(NS.questions && NS.questions.drill(k) && Array.isArray(raw[k])) o[k] = raw[k].filter(function(v){ return v === 0 || v === 1; }).slice(-WINDOW);
  });
  return o;
 }
 // Only unassisted, scored answers count (not guided, warm-up, retries or unscored questions).
 function recordMastery(drill, correct){
  if(!NS.questions || !NS.questions.drill(drill)) return;
  var m = loadMastery(); m[drill] = (m[drill] || []).concat([correct ? 1 : 0]).slice(-WINDOW);
  NS.storage.setJSON('mastery', m);
 }
 // Chapter mastery test (spec 08 / chapter table): 20 items by default, 30 for chapters 06, 08 and 09, 50 for chapter 10
 // (reserved). 06.1 (V06B) is optional and never gates completion. Stars: 1 = ≥80% · 2 = ≥90% and mean ≤5 s ·
 // 3 = ≥95% and ≤3 s · 4 = 100% and ≤2 s; the highest qualified tier, on unrounded values. Stored apart from practice.
 var STARS = Object.freeze([
  Object.freeze({ stars: 4, acc: 1, mean: 2000 }), Object.freeze({ stars: 3, acc: 0.95, mean: 3000 }),
  Object.freeze({ stars: 2, acc: 0.90, mean: 5000 }), Object.freeze({ stars: 1, acc: 0.80, mean: null })
 ]);
 function masteryItems(chapterId){ return chapterId === 'FINAL' || chapterId === 'V10' ? 50 : /^V10[AB]$/.test(chapterId) ? 20 : /^V0(6|8[AB]?|9)$/.test(chapterId) ? 30 : 20; }
 function starsFor(acc, meanMs){
  if(acc == null) return 0;
  for(var i = 0; i < STARS.length; i++){ var r = STARS[i]; if(acc >= r.acc && (r.mean == null || (meanMs != null && meanMs <= r.mean))) return r.stars; }
  return 0;
 }
 function loadChapters(){
  var raw = NS.storage ? NS.storage.getJSON('chapters', null) : null, o = {};
  if(raw && typeof raw === 'object') Object.keys(raw).forEach(function(k){ var r = raw[k]; if(/^V\d{2}[A-C]?$/.test(k) && r && typeof r.stars === 'number') o[k] = r; });
  return o;
 }
 // results: the practice session's items ({ correct, ms, scored }). Only scored items count; an unfinished test is not saved.
 function masteryResult(chapterId, results){
  var sc = results.filter(function(x){ return x.scored; }), ok = sc.filter(function(x){ return x.correct; });
  var acc = sc.length ? ok.length / sc.length : null, mean = ok.length ? ok.reduce(function(a, x){ return a + x.ms; }, 0) / ok.length : null;
  return { id: chapterId, items: sc.length, correct: ok.length, accuracy: acc, meanCorrectMs: mean, stars: starsFor(acc, mean) };
 }
 function better(a, b){ return !b || a.stars > b.stars || (a.stars === b.stars && (a.accuracy > b.accuracy || (a.accuracy === b.accuracy && a.meanCorrectMs != null && (b.meanCorrectMs == null || a.meanCorrectMs < b.meanCorrectMs)))); }
 function saveChapterResult(chapterId, results){
  if(RESERVED[chapterId] || chapterId === 'V10' || chapterId === 'FINAL') return null;   // V10 is a container of V10A · V10B · FINAL (final exam has its own store)
  var r = masteryResult(chapterId, results); if(results.length < masteryItems(chapterId)) return Object.assign({ saved: false }, r);
  var all = loadChapters(), old = all[chapterId];
  r.at = Date.now();
  if(better(r, old)){ all[chapterId] = { stars: r.stars, accuracy: r.accuracy, meanCorrectMs: r.meanCorrectMs, items: r.items, at: r.at }; NS.storage.setJSON('chapters', all); }
  return Object.assign({ saved: true, best: all[chapterId] }, r);
 }
 function chapterMastery(chapterId, m, ch){
  m = m || loadMastery(); ch = ch || loadChapters();
  if(RESERVED[chapterId]) return { id: chapterId, status: 'reserved', reserved: RESERVED[chapterId], items: masteryItems(chapterId) };
  if(chapterId === 'V10'){
   var fin = loadFinal(), a = chapterMastery('V10A', m, ch), b = chapterMastery('V10B', m, ch);
   var stages = [a, Object.assign({}, b, { locked: a.status !== 'passed' }), { id: 'FINAL', items: 50, best: fin.best, locked: b.status !== 'passed', status: fin.best ? (fin.best.rank ? 'passed' : 'tried') : 'new' }];
   return { id: 'V10', stages: stages, items: 50, status: stages[2].status === 'passed' ? 'passed' : a.status === 'new' ? 'new' : 'tried' };
  }
  var drills = (NS.practice && NS.practice.LESSON_DRILLS[chapterId]) || [];
  var n = 0, c = 0;
  drills.forEach(function(d){ var a = m[d] || []; n += a.length; c += a.reduce(function(x, y){ return x + y; }, 0); });
  var best = ch[chapterId] || null;
  return { id: chapterId, drills: drills, items: masteryItems(chapterId), optional: chapterId === 'V06B', best: best,
   practice: { answers: n, accuracy: n ? c / n : null },
   status: best ? (best.stars >= 1 ? 'passed' : 'tried') : 'new' };
 }

 /* ---------- ROUND 07 · final examination (10.3): 50 items in five blocks of 10, ranked by correct count ---------- */
 var FINAL_VERSION = 'final-1.1.0';   // ROUND 08b: new block pools (see FINAL_BLOCKS); a final-1.0.0 best is kept as legacy, never overwritten
 var FINAL_BLOCKS = Object.freeze([
  P({ id: 'recognition', th: 'จำคาถา', drills: Object.freeze(['R01', 'R02', 'R04', 'R05', 'R06']) }),
  // final-1.1.0 (ROUND 08b): retired C02/C03/M07 replaced by the same goals in active drills ('C01P' = C01 with PYT,
  // 'C01S' = C01 with a kill after the cast, PYT on; 'C09' who comes first)
  P({ id: 'calculation', th: 'คำนวณเวลา', drills: Object.freeze(['C01', 'C01P', 'C09', 'C04', 'C05']) }),
  P({ id: 'emblem', th: 'ตรา PYT', drills: Object.freeze(['C06', 'C07', 'R07', 'C08', 'M05']) }),
  P({ id: 'snapshot', th: 'Snapshot', drills: Object.freeze(['C01S', 'R07', 'C01S', 'M01', 'C01S']) }),
  P({ id: 'simulation', th: 'สถานการณ์', drills: Object.freeze(['S01', 'S02', 'S03', 'S05', 'S08']) })
 ]);
 var FINAL_RANKS = Object.freeze([
  P({ id: 'S++', min: 49 }), P({ id: 'S+', min: 48 }), P({ id: 'S', min: 45 }), P({ id: 'A', min: 42 }), P({ id: 'B', min: 38 }), P({ id: 'C', min: 30 })
 ]);
 function finalRank(correct){ for(var i = 0; i < FINAL_RANKS.length; i++) if(correct >= FINAL_RANKS[i].min) return FINAL_RANKS[i].id; return null; }   // null = keep training
 // The plan: each block gives 10 items, two of each listed drill ('C01S' = C01 with a kill after the cast, PYT on).
 function finalPlan(){
  var out = [];
  FINAL_BLOCKS.forEach(function(b){ for(var k = 0; k < 2; k++) b.drills.forEach(function(d){
   out.push(d === 'C01S' ? { drill: 'C01', why: 'final', block: b.id, cfg: { pyt: 'on', snapshot: 'on' } } : d === 'C01P' ? { drill: 'C01', why: 'final', block: b.id, cfg: { pyt: 'on' } } : { drill: d, why: 'final', block: b.id, cfg: /^(C06|C07|C08|R07|M05)$/.test(d) ? { pyt: 'on' } : {} });
  }); });
  return out;
 }
 function loadFinal(){
  var f = NS.storage ? NS.storage.getJSON('final', null) : null;
  if(!(f && typeof f === 'object' && !Array.isArray(f))) return { best: null, tries: 0, legacy: null };
  var best = f.best && typeof f.best.correct === 'number' ? f.best : null, legacy = f.legacy && typeof f.legacy.correct === 'number' ? f.legacy : null;
  // a stored final-1.0.0 best reads as legacy until the first final-1.1.0 attempt moves it there for good
  if(best && best.version && best.version !== FINAL_VERSION){ legacy = legacy || best; best = null; }
  return { best: best, tries: +f.tries || 0, legacy: legacy };
 }
 // results: the session items. Saved only when all 50 were answered; the best is the most correct, then the lower mean.
 function saveFinal(results, early){
  var sc = results.filter(function(x){ return x.scored; }), ok = sc.filter(function(x){ return x.correct; });
  var mean = ok.length ? ok.reduce(function(a, x){ return a + x.ms; }, 0) / ok.length : null;
  var byBlock = {}; results.forEach(function(x){ var b = x.block || 'other'; byBlock[b] = byBlock[b] || { n: 0, ok: 0 }; byBlock[b].n++; if(x.correct && x.scored) byBlock[b].ok++; });
  var r = { id: 'FINAL', items: sc.length, correct: ok.length, meanCorrectMs: mean, rank: finalRank(ok.length), blocks: byBlock, version: FINAL_VERSION, scoring: SCORING_VERSION };
  if(early || results.length < 50) return Object.assign({ saved: false }, r);
  var f = loadFinal(), old = f.best;
  r.at = Date.now();
  // An older exam version's best is moved to legacy (kept, shown apart) instead of being replaced or compared.
  var legacy = f.legacy || null;
  if(old && old.version !== FINAL_VERSION){ legacy = legacy || old; old = null; }
  var better2 = !old || r.correct > old.correct || (r.correct === old.correct && mean != null && (old.meanCorrectMs == null || mean < old.meanCorrectMs));
  var best = better2 ? { correct: r.correct, items: r.items, rank: r.rank, meanCorrectMs: mean, at: r.at, version: FINAL_VERSION, scoring: SCORING_VERSION } : old;
  var rec = { best: best, tries: f.tries + 1 }; if(legacy) rec.legacy = legacy;
  NS.storage.setJSON('final', rec);
  return Object.assign({ saved: true, best: best, legacy: legacy }, r);
 }

 /* ---------- local bests, one per preset key (unlike presets never compared) ---------- */
 function loadBest(){ var b = NS.storage ? NS.storage.getJSON('best', null) : null; return b && typeof b === 'object' ? b : {}; }
 function saveBest(sum){
  if(!sum.attempts || sum.endReason === 'abandon') return null;
  var b = loadBest(), k = sum.key, old = b[k];
  if(old && typeof old.score === 'number' && old.score >= sum.score) return old;
  b[k] = { score: sum.score, correct: sum.correct, attempts: sum.attempts, rank: sum.rank ? sum.rank.id : null };
  NS.storage.setJSON('best', b); return b[k];
 }

 NS.challenge = Object.freeze({
  SCORING_VERSION: SCORING_VERSION, PROFILES: PROFILES, PROFILE_TH: PROFILE_TH, SPEED: SPEED, RANKS: RANKS, PRESETS: PRESETS, MODES: MODES, WARMUP: WARMUP,
  H01_MS: H01_MS, PENALTY_MS: PENALTY_MS, LIVES: LIVES, PERFECT: PERFECT, RESERVED: RESERVED, CH10: CH10, SHOT: SHOT, scoreShotcaller: scoreShotcaller, listKey: listKey,
  FINAL_VERSION: FINAL_VERSION, FINAL_BLOCKS: FINAL_BLOCKS, FINAL_RANKS: FINAL_RANKS, finalRank: finalRank, finalPlan: finalPlan, loadFinal: loadFinal, saveFinal: saveFinal,
  profileFor: profileFor, speedPoints: speedPoints, comboBonus: comboBonus, scoreCorrect: scoreCorrect, rankFor: rankFor, deadlineSeconds: deadlineSeconds, presetKey: presetKey,
  masteryItems: masteryItems, starsFor: starsFor, STARS: STARS, loadChapters: loadChapters, masteryResult: masteryResult, saveChapterResult: saveChapterResult,
  start: start, present: present, submit: submit, tick: tick, hide: hide, show: show, abandon: abandon, timeLeftMs: timeLeftMs, summary: summary,
  mistakeTag: mistakeTag, analysis: analysis, loadMastery: loadMastery, recordMastery: recordMastery, chapterMastery: chapterMastery, loadBest: loadBest, saveBest: saveBest
 });
})(window);
