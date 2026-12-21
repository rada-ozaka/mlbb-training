/* Radalibar EP.02 · question generator for Recognition (R01–R07) and Calculation (C01–C09) drills.
   ROUND 07: Memory (M01–M08) and Situation (S01–S08) drills are listed here and generated in js/questions-match.js
   (generator 'match-1.0.0', registered through register()). R and C questions keep gen-1.1.0 and their seeds.
   Spec V2.0 section 07. Pure and deterministic: the same generator version + seed + settings always
   gives the same question. No Date, no Math.random, no DOM. All times come from RLB_EP02.clock.

   Question contract (every question is deep-frozen):
     id        GEN_VERSION:drill:seed (immutable)      seed      versioned seed string
     drill     R01…C09                                 kind      choice | binary | sort | time | int | dec
     facts     what the learner is shown (prompt data) promptTh  the question in Thai
     media     icons the question needs (preloaded before any timer starts)
     precision 'second' | 'centisecond' | null         answer    the accepted answer (never rendered before submit)
     choices   [{ label }] for choice/binary            explainTh / steps  Thai explanation
     scored    may count in a scored session            evidence  evidence classes behind the facts
   check(question, response) is the only answer predicate. Exactly one choice is accepted, checked after
   formatting. A failed attempt is retried a bounded number of times, then a validated fixture is used. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var GEN_VERSION = 'gen-1.1.0';   // 1.1.0 (round 05): carry-forced C01 for the warm-up, icon scoring from settings
 var MATCH_VERSION = 'match-1.0.0';  // ROUND 07: M01–M08, S01–S08 (js/questions-match.js)
 // ROUND 08b: the redesigned Training hub asks for cfg.gen === 2. Ranked challenges (H01–H03), shared plans (H04/H05,
 // plan-1.0.0), mastery tests of earlier rounds and fixtures never set it, so their questions stay byte-identical.
 // gen-2.0.0 = controlled K/D/A (stacks drawn first, deaths never count), names on single-target questions,
 // dynamic duration groups in R04, staged R06 exposure, memory levels, balanced shuffled drill cycles.
 var GEN2_VERSION = 'gen-2.0.0';
 // Retired from active training (owner playtest, ROUND 08b). Generators stay so old history, links and plans still read.
 var RETIRED = Object.freeze(['C02', 'C03', 'M07', 'M08', 'S04', 'S06', 'S07']);
 function isActive(id){ return RETIRED.indexOf(id) < 0; }
 function isGen2(cfg){ return !!(cfg && cfg.gen === 2); }
 var MAX_TRIES = 24;

 function C(){ return NS.clock; }
 function S(){ return NS.spells; }

 /* ---------- seeded random ---------- */
 // xmur3 string hash → mulberry32 stream. Seeds are strings so a session code can be typed back in.
 function hash(str){
  var h = 1779033703 ^ str.length;
  for(var i = 0; i < str.length; i++){ h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
 }
 function rng(seed){
  var a = hash(String(seed));
  function next(){ a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  var r = {
   next: next,
   int: function(lo, hi){ return lo + Math.floor(next() * (hi - lo + 1)); },
   pick: function(arr){ return arr[Math.floor(next() * arr.length)]; },
   chance: function(p){ return next() < p; },
   shuffle: function(arr){ var a = arr.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(next() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
   weighted: function(items, weights){ var tot = 0, i; for(i = 0; i < weights.length; i++) tot += weights[i]; var x = next() * tot; for(i = 0; i < items.length; i++){ x -= weights[i]; if(x < 0) return items[i]; } return items[items.length - 1]; }
  };
  return r;
 }
 // Session code: 6 characters, no look-alikes. Only used to name a seed; picking one needs entropy from the caller.
 var CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
 function codeFrom(n){ var s = ''; n = Math.abs(Math.floor(n)); for(var i = 0; i < 6; i++){ s += CODE_CHARS[n % CODE_CHARS.length]; n = Math.floor(n / CODE_CHARS.length); } return s; }
 function validCode(s){ return typeof s === 'string' && /^[A-HJ-NP-Z2-9]{6}$/.test(s); }

 /* ---------- drills (spec section 07, names kept) ---------- */
 function D(o){ return Object.freeze(o); }
 var DRILLS = Object.freeze([
  D({ id: 'R01', group: 'R', en: 'Spell → Cooldown', th: 'ไอคอน → คูลดาวน์', goalTh: 'เห็นคาถา แล้วตอบคูลดาวน์พื้นฐาน', exampleTh: 'Purify → 90 วินาที', usesSet: true, keypad: false }),
  D({ id: 'R02', group: 'R', en: 'Cooldown → Spell', th: 'คูลดาวน์ → คาถา', goalTh: 'เห็นตัวเลข แล้วเลือกคาถาที่ถูก จากคนละกลุ่มเวลา', exampleTh: '35 วินาที → Retribution', usesSet: true, keypad: false }),
  D({ id: 'R03', group: 'R', en: 'Group Sort', th: 'จัดกลุ่มเวลา', goalTh: 'แตะการ์ดแล้วแตะกลุ่มเวลา ให้ครบทุกใบ', exampleTh: 'Sprint → กลุ่ม 75', usesSet: false, keypad: false }),
  D({ id: 'R04', group: 'R', en: 'Group Check', th: 'อยู่กลุ่มนี้ไหม', goalTh: 'ตอบให้ไวว่าคาถานี้อยู่กลุ่มเวลาที่ถามไหม (35 · 50 · 75 · 90 · 120)', exampleTh: 'Aegis อยู่กลุ่ม 75 ไหม → ใช่', usesSet: false, keypad: false }),
  D({ id: 'R05', group: 'R', en: 'Impostor', th: 'หาตัวแปลก', goalTh: 'สามตัวคูลดาวน์เท่ากัน หาตัวที่ไม่เข้าพวก', exampleTh: 'Inspire Aegis Vengeance Purify → Purify', usesSet: false, keypad: false }),
  D({ id: 'R06', group: 'R', en: 'Lightning Recall', th: 'จำแวบเดียว', goalTh: 'คาถาโผล่แวบเดียวแล้วถูกปิด ตอบคูลดาวน์', exampleTh: 'เห็น Flameshot 1.5 วินาที → 50', usesSet: true, keypad: false }),
  D({ id: 'R07', group: 'R', en: 'Emblem Recognition', th: 'ตรานี้มีผลไหม', goalTh: 'บอกว่าสิ่งที่เห็นทำให้คูลดาวน์สั้นลงหรือไม่', exampleTh: 'มี PYT แล้วตาย → ไม่มีผล', usesSet: false, keypad: false }),
  D({ id: 'C01', group: 'C', en: 'Time Reflex', th: 'คิดเวลาคอล', goalTh: 'จากเวลาที่กด คิดเวลาที่จะพร้อม', exampleTh: 'Flicker กด 02:34 → 04:34', usesSet: true, keypad: 'time' }),
  D({ id: 'C02', group: 'C', en: 'Reverse Tracking', th: 'ย้อนหาเวลากด', goalTh: 'รู้เวลาพร้อมจริงและคูลดาวน์ หาเวลาที่กด', exampleTh: 'Purify พร้อม 05:03.00 → กด 03:33', usesSet: true, keypad: 'time' }),
  D({ id: 'C03', group: 'C', en: 'Time Remaining', th: 'เหลืออีกกี่วินาที', goalTh: 'เทียบเวลาตอนนี้กับเวลาพร้อมจริง', exampleTh: 'พร้อม 04:34 ตอนนี้ 04:20 → 14 วินาที', usesSet: true, keypad: false }),
  D({ id: 'C04', group: 'C', en: 'Second Flip', th: 'วินาทีที่ได้', goalTh: 'ตอบแค่เลขวินาทีของเวลาคอล', exampleTh: 'Sprint กด 03:48 → วินาที 03', usesSet: true, keypad: 'int' }),
  D({ id: 'C05', group: 'C', en: 'Minute Decision', th: 'ข้ามกี่นาที', goalTh: 'นับว่าเลขนาทีเพิ่มกี่ครั้งถึงเวลาคอล', exampleTh: 'Purify กด 02:45 → ข้าม 2 นาที', usesSet: true, keypad: false }),
  D({ id: 'C06', group: 'C', en: 'Emblem Conversion', th: 'แปลงด้วยตรา', goalTh: 'คิดคูลดาวน์จริงเมื่อมี PYT ตามจำนวนสแต็ก', exampleTh: 'Flicker PYT 8 → 96.00', usesSet: true, keypad: 'dec', alwaysPyt: true }),
  D({ id: 'C07', group: 'C', en: 'Stack Calculation', th: 'นับสแต็ก', goalTh: 'อ่าน K/D/A แล้วตอบสแต็กหรือเปอร์เซ็นต์ตามที่ถาม', exampleTh: '3/5/4 → 7 สแต็ก', usesSet: false, keypad: 'int', alwaysPyt: true }),
  D({ id: 'C08', group: 'C', en: 'Same Spell, Different Time', th: 'คาถาเดียวกัน คนละเวลา', goalTh: 'สองคนใช้คาถาเดียวกันต่างเงื่อนไข ใครพร้อมก่อน', exampleTh: 'A ไม่มีตรา B มี PYT 8', usesSet: true, keypad: false, alwaysPyt: true }),
  D({ id: 'C09', group: 'C', en: 'Who Comes First', th: 'ใครพร้อมก่อน', goalTh: 'เรียงว่าใครพร้อมก่อน หรือบอกว่าพร้อมพร้อมกัน', exampleTh: 'สามคน สามคาถา', usesSet: true, keypad: false }),
  // ROUND 07 · Memory
  D({ id: 'M01', group: 'M', en: 'Memory Lock', th: 'ล็อกความจำ', goalTh: 'เห็นการกดแวบเดียวแล้วถูกปิด ตอบเวลาคอล', exampleTh: 'เห็น Flicker 02:34 แล้วปิด → 04:34', usesSet: true, keypad: false, flash: true }),
  D({ id: 'M02', group: 'M', en: 'Double Tracking', th: 'ติดตามสองคน', goalTh: 'จำสองคนพร้อมกัน แล้วตอบของคนที่ถูกถาม', exampleTh: 'Ling Flicker · Layla Purify → ถามของ Layla', usesSet: true, keypad: false, flash: true }),
  D({ id: 'M03', group: 'M', en: 'Multi Tracking', th: 'ติดตามหลายคน', goalTh: 'จำ 3–5 คน แล้วตอบของคนที่สุ่มถาม', exampleTh: '4 คน 4 คาถา → ถามคนที่ 3', usesSet: true, keypad: false, flash: true }),
  D({ id: 'M04', group: 'M', en: 'Memory Interruption', th: 'จำแล้วโดนขัด', goalTh: 'จำการกด ตอบเรื่องอื่นก่อน แล้วค่อยตอบเวลาคอล', exampleTh: 'จำ Purify → ตอบคำถามแทรก → คอล', usesSet: true, keypad: false, flash: true }),
  D({ id: 'M05', group: 'M', en: 'KDA Scanner', th: 'สแกนสกอร์บอร์ด', goalTh: 'อ่านสกอร์บอร์ด แล้วบอกว่าเป้าหมายลดคูลดาวน์ได้กี่ %', exampleTh: 'Ling 3/1/4 มี PYT → 19%', usesSet: false, keypad: false, alwaysPyt: true }),
  D({ id: 'M06', group: 'M', en: 'Flash Scoreboard', th: 'สกอร์บอร์ดแวบเดียว', goalTh: 'สกอร์บอร์ดโผล่แวบเดียว แล้วตอบสแต็กของเป้าหมาย', exampleTh: 'เห็น 2 วินาที → Ling 7 สแต็ก', usesSet: false, keypad: false, flash: true, alwaysPyt: true }),
  D({ id: 'M07', group: 'M', en: 'Snapshot Memory', th: 'จำ Snapshot', goalTh: 'จำบันทึกเหตุการณ์ คิลหลังกดไม่เปลี่ยนเวลาที่เดินอยู่', exampleTh: 'กด 05:00 คิล 05:10 → ใช้สแต็กตอนกด', usesSet: true, keypad: false, flash: true, alwaysPyt: true }),
  D({ id: 'M08', group: 'M', en: 'Voice Memory', th: 'จำจากเสียง', goalTh: 'ฟังเสียงบอกการกด แล้วตอบเวลาคอล (มีข้อความแทนได้ แต่ไม่นับคะแนน)', exampleTh: 'ได้ยิน “Ling Flicker สองนาทีสามสิบสี่” → 04:34', usesSet: true, keypad: false, voice: true }),
  // ROUND 07 · Situations
  D({ id: 'S01', group: 'S', en: 'Tactical Window', th: 'ช่วงเปิดไฟต์', goalTh: 'ตอนเปิดไฟต์ คาถาของศัตรูยังติดอยู่ไหม', exampleTh: 'Flicker กด 05:00 · ไฟต์ 06:30 → ยังติด', usesSet: true, keypad: false }),
  D({ id: 'S02', group: 'S', en: 'Cooldown Radar', th: 'เรดาร์คูลดาวน์', goalTh: 'ดูหลายคนพร้อมกัน บอกว่าพร้อม ยังไม่พร้อม หรือไม่แน่ใจ', exampleTh: 'ไม่รู้ว่ามี PYT ไหม → ไม่แน่ใจ', usesSet: true, keypad: false }),
  D({ id: 'S03', group: 'S', en: 'Objective Timing', th: 'จังหวะตีเต่า/ลอร์ด', goalTh: 'ก่อนตีเป้าหมาย Retribution ของศัตรูพร้อมหรือยัง', exampleTh: 'Retribution กด 07:50 · ตีเต่า 08:20 → พร้อมแล้ว', usesSet: false, keypad: false }),
  D({ id: 'S04', group: 'S', en: 'Shotcaller', th: 'คอลทีม', goalTh: 'คอลตามลำดับ: ตำแหน่ง → คาถา → เวลากลับ (เพดาน 1,000 คะแนน)', exampleTh: 'Gold Lane · Flicker · 04:34', usesSet: true, keypad: false, flash: true }),
  D({ id: 'S05', group: 'S', en: 'Fog of Information', th: 'หมอกข้อมูล', goalTh: 'ข้อมูลไม่ครบ ตอบช่วงเวลาที่เป็นไปได้ หรือบอกว่าข้อมูลไม่พอ', exampleTh: 'ไม่รู้สแต็ก → 04:10.00–04:19.60', usesSet: true, keypad: false }),
  D({ id: 'S06', group: 'S', en: 'Dual Task', th: 'จำสองอย่าง', goalTh: 'จำจุดที่เห็นแบบ EP.01 (LM RM LM2 RM2) พร้อมเวลาคาถา', exampleTh: 'เห็นที่ LM2 ใช้ Flicker → LM2 · 04:34', usesSet: true, keypad: false, flash: true }),
  D({ id: 'S07', group: 'S', en: 'Silent Shotcaller', th: 'คอลเงียบ', goalTh: 'คอลแบบไม่พูด: เลือกไอคอนแล้วเลือกเวลา', exampleTh: 'ไอคอน Purify + 03:33', usesSet: true, keypad: false, icons: true }),
  D({ id: 'S08', group: 'S', en: 'Full Match Simulation', th: 'จำลองทั้งเกม', goalTh: 'ไล่เหตุการณ์ตามลำดับ ตัดสินใจทีละจุด แล้วดูรีเพลย์', exampleTh: '5 เหตุการณ์ → 3 การตัดสินใจ', usesSet: true, keypad: false })
 ]);
 var DRILL_IDS = DRILLS.map(function(d){ return d.id; });
 function drill(id){ for(var i = 0; i < DRILLS.length; i++) if(DRILLS[i].id === id) return DRILLS[i]; return null; }

 /* ---------- helpers ---------- */
 var SEC = 1000;
 function sname(id){ var s = S().get(id); return s.en; }
 function fmtClock(ms){ return C().formatClock(ms); }
 function fmtExact(ms){ return C().formatExact(ms); }
 function fmtDur(ms){ return C().formatDuration(ms); }
 function secLabel(n){ return n + ' วินาที'; }
 function pad2(n){ return n < 10 ? '0' + n : String(n); }
 function cast(o){ return C().createCast(o); }
 function stateTh(c){ return c.pyt ? 'PYT ' + c.stacks + ' สแต็ก' : 'ไม่มีตรา'; }
 function specialTh(c){ return c.special ? S().SPECIAL_RULES[c.special].th : null; }

 // Spell pool for a settings object. Weighted pick: priority 60/25/15 renormalized over groups present.
 function poolFor(cfg){
  var all = S().list.map(function(s){ return s.id; });
  var set = cfg && cfg.spellSet || 'core';
  if(set === 'all') return all;
  if(set === 'one' && cfg.focusSpell && S().get(cfg.focusSpell)) return [cfg.focusSpell];
  if(set === 'list' && Array.isArray(cfg.spellList)){ var l = all.filter(function(id){ return cfg.spellList.indexOf(id) >= 0; }); if(l.length) return l; }
  var m = /^g(\d+)$/.exec(set);
  if(m) return all.filter(function(id){ return S().get(id).base === +m[1]; });
  return S().core.slice();
 }
 var PRIORITY_WEIGHT = { green: 60, yellow: 25, red: 15 };
 function spellWeights(pool, cfg){
  var mode = cfg && cfg.weights || 'priority', weak = cfg && cfg.weak || {};
  if(mode === 'balanced') return pool.map(function(){ return 1; });
  if(mode === 'weak') return pool.map(function(id){ var n = +weak[id] || 0; return 1 + Math.min(9, Math.max(0, n)); });
  var count = {}; pool.forEach(function(id){ var p = S().get(id).priority; count[p] = (count[p] || 0) + 1; });
  return pool.map(function(id){ var p = S().get(id).priority; return PRIORITY_WEIGHT[p] / count[p]; });
 }
 function pickSpell(r, cfg, pool){ pool = pool || poolFor(cfg); return r.weighted(pool, spellWeights(pool, cfg)); }

 // PYT state for a question. force true: always PYT (drills about the emblem).
 function pytState(r, cfg, force){
  var mode = force ? 'on' : (cfg && cfg.pyt) || 'off';
  var on = mode === 'on' || (mode === 'mixed' && r.chance(0.5));
  if(!on) return { pyt: false };
  if(isGen2(cfg)){ var kd = kdaFor(r, cfg); return { pyt: true, stacks: kd.stacks, kda: kd.kda }; }
  return { pyt: true, stacks: r.int(0, 8) };
 }
 /* ROUND 08b · controlled K/D/A. The effective stack count is drawn first (0–7: 10 % each, 8: 20 %), then kills and
    assists are made to match it (for 8: exactly 8 or 9–14 in total, half each), split at random between K and A.
    Deaths are drawn on their own and never count. cfg.distract (casual fun challenge only): deaths 0–1,000. */
 var KDA_STACKS = [0, 1, 2, 3, 4, 5, 6, 7, 8], KDA_WEIGHTS = [10, 10, 10, 10, 10, 10, 10, 10, 20];
 function deathsFor(r, cfg){
  if(cfg && cfg.distract) return r.int(0, 1000);
  var band = r.weighted(['low', 'mid', 'high'], [40, 40, 20]);
  return band === 'low' ? r.int(0, 3) : band === 'mid' ? r.int(4, 8) : r.int(9, 15);
 }
 function kdaFor(r, cfg, stacks){
  var s = stacks != null ? stacks : r.weighted(KDA_STACKS, KDA_WEIGHTS);
  var total = s < 8 ? s : (r.chance(0.5) ? 8 : r.int(9, 14));
  var k = r.int(0, total), a = total - k, d = deathsFor(r, cfg);
  return { stacks: Math.min(8, k + a), kda: { k: k, d: d, a: a } };
 }
 var KDA_OF = typeof WeakMap === 'function' ? new WeakMap() : null;
 function withKda(c, st){ if(KDA_OF && st && st.kda) KDA_OF.set(c, st.kda); return c; }
 function kdaOf(c){ return KDA_OF && c ? KDA_OF.get(c) || null : null; }
 function kdaTh(x){ return x.k + '/' + x.d + '/' + x.a; }
 // Names on single-target questions (gen-2.0.0): 50 % heroes · 40 % Thai/Lao players · 10 % international, unique per question.
 function whoLabels(r, n, cfg){
  var out = [], i;
  if(cfg && cfg.mode === 'guided'){ for(i = 0; i < n; i++) out.push(n === 1 ? 'ENEMY' : 'ENEMY ' + (i + 1)); return out; }
  var N = NS.names, pools = N ? N.pools : { heroes: ['Layla', 'Ling', 'Miya'], thaiLao: [], global: [] }, mix = N ? N.MIX : [['heroes', 1]];
  for(i = 0; i < n; i++){
   var name = null;
   for(var k = 0; k < 12 && !name; k++){
    var pid = r.weighted(mix.map(function(m){ return m[0]; }), mix.map(function(m){ return m[1]; }));
    var pool = (pools[pid] || []).filter(function(x){ return out.indexOf(x) < 0; });
    if(pool.length) name = r.pick(pool);
   }
   out.push(name || 'ENEMY ' + (i + 1));
  }
  return out;
 }
 // Optional scored special case (filter "special" on). Only states clock.scoredEligible accepts.
 function maybeSpecial(r, cfg, spellId, st){
  if(!cfg || cfg.special !== 'on' || !r.chance(0.35)) return { special: null, st: st };
  if(spellId === 'execute'){ if(st.pyt) st = { pyt: true, stacks: 8 }; return { special: 'execute-lethal', st: st }; }
  if(spellId === 'arrival' && !st.pyt) return { special: 'arrival-cancelled', st: st };
  return { special: null, st: st };
 }
 function mkCast(spellId, castMs, st, special, extra){
  // A fixed id and owner: the engine's running cast counter must never leak into a question (determinism).
  var o = { id: 'q', ownerId: 'enemy', spellId: spellId, castMs: castMs, pyt: !!st.pyt, stacks: st.pyt ? st.stacks : undefined, special: special || null };
  if(extra) for(var k in extra) o[k] = extra[k];
  return withKda(cast(o), st);
 }
 // A whole-second game time between 00:30 and 18:59 (typical match clock).
 function gameTime(r, lo, hi){ return r.int(lo == null ? 30 : lo, hi == null ? 1139 : hi) * SEC; }

 // Mental shortcut text for one cast (whole-second cast).
 function shortcutTh(c){
  if(c.special) return specialTh(c) + ': ' + fmtDur(c.durationMs) + ' วินาที บวกจากเวลาที่กด';
  if(!c.pyt){ var sc = C().shortcutFor(c.baseSeconds, Math.floor(c.castMs / SEC) % 60); return sc.th; }
  var kd = kdaOf(c), pre = kd ? 'K/D/A ตอนกด ' + kdaTh(kd) + ' → ' + kd.k + ' + ' + kd.a + (kd.k + kd.a > 8 ? ' เกิน 8 นับ 8' : '') + ' = ' + c.stacks + ' สแต็ก (การตายไม่นับ) · ' : '';
  return pre + 'มีตรา ' + c.stacks + ' สแต็ก: ' + c.baseSeconds + ' × ' + (100 - c.reductionPct) + '% = ' + fmtDur(c.durationMs) + ' วินาที (คอลบวก ' + C().tacticalOffset(c) + ')';
 }
 function castSteps(c){
  var st = [{ th: 'คาถา', val: sname(c.spellId) + ' ' + c.baseSeconds + ' วินาที' }];
  var kd = kdaOf(c);
  if(c.pyt && kd) st.push({ th: 'K/D/A ตอนกด ' + kdaTh(kd), val: 'คิล + แอสซิสต์ = ' + (kd.k + kd.a) + (kd.k + kd.a > 8 ? ' → 8' : '') + ' สแต็ก (ไม่นับตาย)' });
  if(c.pyt) st.push({ th: 'ตรา PYT ' + c.stacks + ' สแต็ก', val: 'ลด ' + c.reductionPct + '% → ' + fmtDur(c.normalMs) + ' วินาที' });
  if(c.special) st.push({ th: specialTh(c), val: fmtDur(c.durationMs) + ' วินาที' });
  st.push({ th: 'กด', val: fmtAuto(c.castMs) });
  st.push({ th: 'พร้อมจริง', val: fmtExact(c.readyMs) });
  st.push({ th: 'คอลให้ทีม (ปัดลง)', val: fmtClock(c.readyMs) });
  return st;
 }
 function fmtAuto(ms){ return ms % SEC === 0 ? fmtClock(ms) : fmtExact(ms); }
 function castFacts(c){
  var f = { spell: c.spellId, cast: c.castMs, pyt: c.pyt, stacks: c.pyt ? c.stacks : null, special: c.special }, kd = kdaOf(c);
  if(kd) f.kda = { k: kd.k, d: kd.d, a: kd.a };   // gen-2.0.0 only: K/D/A at the cast is shown, the stack count is not
  return f;
 }

 // Choose 3 distractors from candidate labels: drop invalid, drop the truth and repeats after formatting.
 function buildChoices(r, truth, candidates, fillers, n){
  n = n || 4;
  var seen = {}, out = []; seen[truth] = true;
  function add(l){ if(l == null || l === '' || seen[l] || out.length >= n - 1) return; seen[l] = true; out.push(l); }
  r.shuffle(candidates).forEach(add);
  (fillers || []).forEach(add);
  if(out.length < n - 1) return null;
  var all = r.shuffle(out.concat([truth]));
  return { labels: all, index: all.indexOf(truth) };
 }

 /* ---------- recognition drills ---------- */
 var BASES = [120, 90, 75, 50, 35];
 function durationChoices(r, base){
  var others = r.shuffle(BASES.filter(function(b){ return b !== base; })).slice(0, 3);
  var all = r.shuffle(others.concat([base]));
  return { labels: all.map(secLabel), index: all.indexOf(base) };
 }
 function spellsWithBase(b){ return S().list.filter(function(s){ return s.base === b; }).map(function(s){ return s.id; }); }

 var GEN = {};
 // ROUND 07: drills listed above without a generator here get one from js/questions-match.js (once each).
 function register(id, fn){ if(!drill(id) || GEN[id] || typeof fn !== 'function') throw new Error('cannot register ' + id); GEN[id] = fn; }
 function versionOf(id){ var d = drill(id); return d && (d.group === 'M' || d.group === 'S') ? MATCH_VERSION : GEN_VERSION; }
 // Icon-only scoring is decided by the caller and frozen in the settings (never read from the page here).
 function iconOk(cfg){ return !!(cfg && cfg.iconScoring === true); }
 GEN.R01 = function(r, cfg){
  var id = pickSpell(r, cfg), sp = S().get(id), ch = durationChoices(r, sp.base), hide = !!(cfg && cfg.hideName);
  return { kind: 'choice', facts: { spell: id, hideName: hide }, media: [id],
   promptTh: hide ? 'คาถานี้คูลดาวน์พื้นฐานเท่าไร (ซ่อนชื่อ)' : sp.en + ' คูลดาวน์พื้นฐานเท่าไร',
   choices: ch.labels, answer: { index: ch.index },
   // Icon-only recognition counts only when the caller passes iconScoring (Rada approved + every icon loads).
   scored: !hide || iconOk(cfg), unscoredReasonTh: hide && !iconOk(cfg) ? 'ซ่อนชื่อ = จำจากไอคอน ไอคอนยังโหลดไม่ครบ จึงไม่นับคะแนน' : null,
   explainTh: sp.en + ' อยู่กลุ่ม ' + sp.base + ' วินาที', steps: [{ th: 'กลุ่มเวลา', val: sp.base + ' วินาที' }], evidence: ['IN_GAME_DESCRIPTION'] };
 };
 GEN.R02 = function(r, cfg){
  var id = pickSpell(r, cfg), base = S().get(id).base, hide = !!(cfg && cfg.hideName);
  var others = r.shuffle(BASES.filter(function(b){ return b !== base; })).slice(0, 3).map(function(b){ return r.pick(spellsWithBase(b)); });
  var ids = r.shuffle(others.concat([id]));
  return { kind: 'choice', facts: { base: base, spells: ids, hideName: hide }, media: ids,
   promptTh: 'คาถาไหนคูลดาวน์ ' + base + ' วินาที', choices: ids.map(function(x){ return hide ? '' : sname(x); }), choiceSpells: ids,
   answer: { index: ids.indexOf(id) }, scored: !hide || iconOk(cfg), unscoredReasonTh: hide && !iconOk(cfg) ? 'ซ่อนชื่อ = จำจากไอคอน ไอคอนยังโหลดไม่ครบ จึงไม่นับคะแนน' : null,
   explainTh: sname(id) + ' = ' + base + ' วินาที · ' + others.map(function(x){ return sname(x) + ' ' + S().get(x).base; }).join(' · '),
   evidence: ['IN_GAME_DESCRIPTION'] };
 };
 GEN.R03 = function(r, cfg){
  // Always the 12 spells: the drill is about the groups. Each card once; 5 or 6 cards, at least 3 groups.
  var n = cfg && cfg.mode === 'guided' ? 4 : r.int(5, 6);
  var ids = r.shuffle(S().list.map(function(s){ return s.id; })).slice(0, n);
  var groups = {}; ids.forEach(function(id){ groups[S().get(id).base] = 1; });
  if(Object.keys(groups).length < 3) return null;
  return { kind: 'sort', facts: { spells: ids, buckets: BASES.slice() }, media: ids, promptTh: 'แตะการ์ด แล้วแตะกลุ่มเวลาที่ถูก ให้ครบทุกใบ',
   answer: { buckets: ids.map(function(id){ return S().get(id).base; }) }, scored: true,
   explainTh: ids.map(function(id){ return sname(id) + ' ' + S().get(id).base; }).join(' · '), evidence: ['IN_GAME_DESCRIPTION'] };
 };
 GEN.R04 = function(r, cfg){
  // gen-2.0.0: the asked group changes (35 · 50 · 75 · 90 · 120); half the statements are true
  var grp = isGen2(cfg) ? r.pick(BASES) : 75;
  var yes = r.chance(0.5), pool = S().list.filter(function(s){ return (s.base === grp) === yes; }).map(function(s){ return s.id; });
  var id = r.pick(pool), sp = S().get(id);
  return { kind: 'binary', facts: isGen2(cfg) ? { spell: id, group: grp } : { spell: id }, media: [id], promptTh: sp.en + ' อยู่กลุ่ม ' + grp + ' วินาทีไหม',
   choices: ['ใช่ ' + grp, 'ไม่ใช่'], answer: { index: yes ? 0 : 1 }, scored: true,
   explainTh: sp.en + ' = ' + sp.base + ' วินาที' + (yes && grp === 75 ? ' (กลุ่ม 75 มี 7 คาถา)' : yes || !isGen2(cfg) ? '' : ' ไม่ใช่กลุ่ม ' + grp), evidence: ['IN_GAME_DESCRIPTION'] };
 };
 GEN.R05 = function(r){
  // The only group with 3 or more spells is 75, so three come from it and the impostor from another group.
  var three = r.shuffle(spellsWithBase(75)).slice(0, 3);
  var odd = r.pick(S().list.filter(function(s){ return s.base !== 75; }).map(function(s){ return s.id; }));
  var ids = r.shuffle(three.concat([odd]));
  return { kind: 'choice', facts: { spells: ids }, media: ids, promptTh: 'สามตัวคูลดาวน์เท่ากัน ตัวไหนไม่เข้าพวก',
   choices: ids.map(sname), choiceSpells: ids, answer: { index: ids.indexOf(odd) }, scored: true,
   explainTh: three.map(sname).join(' · ') + ' = 75 วินาที · ' + sname(odd) + ' = ' + S().get(odd).base + ' วินาที', evidence: ['IN_GAME_DESCRIPTION'] };
 };
 // ROUND 08b (gen-2.0.0): exposure gets shorter as the player succeeds (stage set by the session, starting at 1,500 ms).
 var R06_STAGES = Object.freeze([1500, 1200, 1000, 800, 600]);
 GEN.R06 = function(r, cfg){
  var q = GEN.R01(r, cfg), stage = isGen2(cfg) ? Math.max(0, Math.min(R06_STAGES.length - 1, +cfg.r06Stage || 0)) : 0;
  q.facts.flashMs = cfg && cfg.mode === 'guided' ? 2500 : R06_STAGES[stage];
  if(isGen2(cfg)) q.facts.stage = stage + 1;
  q.promptTh = 'เมื่อกี้เห็นคาถาอะไร คูลดาวน์พื้นฐานเท่าไร';
  return q;
 };
 // R07 items: only what the owner's data says. No talents other than PYT are invented.
 var R07_ITEMS = [
  { th: 'มีตรา Pull Yourself Together (ยังไม่มีสแต็ก)', pyt: true, yes: true, why: 'PYT ลด 12% ตั้งแต่เริ่ม' },
  { th: 'มีตรา PYT แล้วได้คิล 1 ครั้ง', pyt: true, yes: true, why: 'คิลเพิ่ม 1 สแต็ก = ลดเพิ่ม 1% (ใช้กับการกดครั้งถัดไป)' },
  { th: 'มีตรา PYT แล้วได้แอสซิสต์ 1 ครั้ง', pyt: true, yes: true, why: 'แอสซิสต์นับเหมือนคิล +1%' },
  { th: 'มีตรา PYT แล้วตาย 1 ครั้ง', pyt: true, yes: false, why: 'การตายไม่เพิ่มและไม่ลดสแต็ก' },
  { th: 'มีตรา PYT แล้วฆ่าครีปหรือมอนสเตอร์ป่า', pyt: true, yes: false, why: 'ครีปไม่นับเป็นสแต็ก PYT (รองเท้าป่าของ Retribution นับแยก)' },
  { th: 'มีตรา PYT แล้วเลเวลอัป', pyt: true, yes: false, why: 'เลเวลไม่มีผลกับ PYT' },
  { th: 'ไม่มีตรา PYT แล้วได้คิล', pyt: false, yes: false, why: 'ไม่มีตรา คิลไม่ลดคูลดาวน์คาถา' },
  { th: 'มีตรา PYT ครบ 8 สแต็กแล้ว ได้คิลเพิ่มอีก', pyt: true, yes: false, why: 'เพดาน 8 สแต็ก (ลดสูงสุด 20%)' },
  { th: 'ได้คิลระหว่างที่คูลดาวน์เดินอยู่: คูลดาวน์ที่เดินอยู่สั้นลงไหม', pyt: true, yes: false, why: 'Snapshot: คูลดาวน์ล็อกตอนกด (Rada ทดสอบแล้ว)', ev: 'OWNER_TESTED' },
  { th: 'ได้คิลระหว่างคูลดาวน์ แล้วกดครั้งถัดไป: ครั้งถัดไปสั้นลงไหม', pyt: true, yes: true, why: 'สแต็กใหม่ใช้กับการกดครั้งถัดไป', ev: 'OWNER_TESTED' }
 ];
 GEN.R07 = function(r){
  var yes = r.chance(0.5), items = R07_ITEMS.filter(function(x){ return x.yes === yes; }), it = r.pick(items);
  return { kind: 'binary', facts: { item: R07_ITEMS.indexOf(it), th: it.th, pytIcon: it.pyt }, media: it.pyt ? ['pyt'] : [],
   promptTh: 'ทำให้คูลดาวน์คาถาสั้นลงไหม', choices: ['สั้นลง', 'ไม่มีผล'], answer: { index: it.yes ? 0 : 1 }, scored: true,
   explainTh: it.why, evidence: [it.ev || 'IN_GAME_DESCRIPTION'] };
 };

 /* ---------- calculation drills ---------- */
 function timeChoices(r, c, precision, extraCands){
  var C_ = C(), f = precision === 'centisecond' ? fmtExact : function(ms){ return fmtClock(ms); };
  var truthMs = precision === 'centisecond' ? c.readyMs : C_.callSeconds(c) * SEC;
  var cands = [], o = { spellId: c.spellId, castMs: c.castMs };
  function alt(ms){ if(ms >= 0 && ms <= C_.MAX_MS && ms % 10 === 0) cands.push(f(ms)); }
  alt(truthMs + 60 * SEC); alt(truthMs - 60 * SEC);                                     // carry error
  BASES.forEach(function(b){ if(b !== c.baseSeconds && Math.abs(b - c.baseSeconds) <= 40) alt(c.castMs + C_.durationMs(b, c.reductionPct)); }); // wrong group
  if(c.pyt) alt(c.castMs + c.baseSeconds * SEC); else alt(c.castMs + C_.durationMs(c.baseSeconds, 12));     // ignored emblem
  if(c.pyt && c.stacks > 0) alt(c.castMs + C_.durationMs(c.baseSeconds, c.reductionPct - 1));              // stale stack
  if(c.pyt && c.stacks < 8) alt(c.castMs + C_.durationMs(c.baseSeconds, c.reductionPct + 1));
  if(c.special) alt(c.castMs + c.normalMs);                                                               // ignored special rule
  if(precision === 'centisecond' && c.readyMs % SEC) alt(Math.floor(c.readyMs / SEC) * SEC);               // used the call as exact
  if(precision !== 'centisecond' && c.readyMs % SEC) alt(Math.ceil(c.readyMs / SEC) * SEC);                // rounded up instead of down
  (extraCands || []).forEach(alt);
  var fill = [truthMs + SEC, truthMs - SEC, truthMs + 10 * SEC, truthMs - 10 * SEC, truthMs + 30 * SEC, truthMs - 30 * SEC].filter(function(ms){ return ms >= 0; }).map(f);
  var ch = buildChoices(r, f(truthMs), cands, fill);
  return ch ? { labels: ch.labels, index: ch.index, truthMs: truthMs } : null;
 }
 // Warm-up "carry" block: a base with a carry rule and a cast second on the carry side (e.g. Purify at :30–:59).
 function carryFrom(id){ var b = S().get(id).base, f = null; S().DURATIONS.forEach(function(d){ if(d.seconds === b) f = d.carryFrom; }); return f; }
 function carrySpell(r, cfg){
  var pool = poolFor(cfg).filter(function(id){ return carryFrom(id) != null; });
  if(!pool.length) pool = S().list.map(function(s){ return s.id; }).filter(function(id){ return carryFrom(id) != null; });
  return pickSpell(r, cfg, pool);
 }
 function carryTime(r, id){ return (r.int(1, 18) * 60 + r.int(carryFrom(id), 59)) * SEC; }
 GEN.C01 = function(r, cfg){
  var forceCarry = cfg && cfg.carry === 'force';
  var id = forceCarry ? carrySpell(r, cfg) : pickSpell(r, cfg), st = forceCarry ? { pyt: false } : pytState(r, cfg), sp = forceCarry ? { special: null, st: st } : maybeSpecial(r, cfg, id, st); st = sp.st;
  var precision = cfg && cfg.answer === 'exact' ? 'centisecond' : 'second';
  var t = forceCarry ? carryTime(r, id) : gameTime(r), c, events = null, later = null;
  // Snapshot variant: a kill after the cast must not change this cooldown.
  if(cfg && cfg.snapshot === 'on' && st.pyt && st.stacks < 8 && !sp.special && r.chance(0.5)){
   later = t + r.int(5, 40) * SEC; events = [{ type: r.pick(['kill', 'assist']), atMs: later }];
  }
  c = mkCast(id, t, st, sp.special);
  var extra = events ? [c.castMs + C().durationMs(c.baseSeconds, c.reductionPct + 1)] : null;
  if(st.kda && !sp.special){   // gen-2.0.0: the classic slip of counting deaths too
   var wrong = Math.min(8, st.kda.k + st.kda.d + st.kda.a); if(wrong !== c.stacks) (extra = extra || []).push(c.castMs + C().durationMs(c.baseSeconds, 12 + wrong));
  }
  var ch = timeChoices(r, c, precision, extra); if(!ch) return null;
  var input = cfg && cfg.input === 'keypad' ? 'time' : 'choice';
  return { kind: input, facts: Object.assign(castFacts(c), { events: events ? events.map(function(e){ return { type: e.type, at: e.atMs }; }) : null }, isGen2(cfg) ? { who: whoLabels(r, 1, cfg)[0] } : {}), media: [id].concat(c.pyt ? ['pyt'] : []),
   promptTh: precision === 'centisecond' ? 'พร้อมจริงเวลาไหน (mm:ss.xx)' : 'คอลให้ทีมว่าพร้อมเวลาไหน', precision: precision,
   choices: input === 'choice' ? ch.labels : null,
   answer: input === 'choice' ? { index: ch.index } : { ms: ch.truthMs, precision: precision },
   scored: C().scoredEligible(c), castInfo: c,
   explainTh: (events ? 'คิลหลังกดไม่เปลี่ยนคูลดาวน์ที่เดินอยู่ (Snapshot) · ' : '') + shortcutTh(c) + ' → ' + (precision === 'centisecond' ? fmtExact(c.readyMs) : fmtClock(c.readyMs)),
   steps: castSteps(c), evidence: evidenceFor(c, !!events) };
 };
 function evidenceFor(c, snap){
  var ev = c.pyt ? ['IN_GAME_DESCRIPTION', 'CALCULATED'] : ['IN_GAME_DESCRIPTION'];
  if(c.special){ var R = S().SPECIAL_RULES[c.special]; ev.push(R.evidence); if(R.anchorEvidence) ev.push(R.anchorEvidence); }
  if(snap) ev.push('OWNER_TESTED');
  return ev.filter(function(x, i){ return ev.indexOf(x) === i; });
 }
 GEN.C02 = function(r, cfg){
  var id = pickSpell(r, cfg), st = pytState(r, cfg), sp = maybeSpecial(r, cfg, id, st); st = sp.st;
  var c = mkCast(id, gameTime(r), st, sp.special), C_ = C();
  var cands = [], f = fmtClock, d = c.durationMs;
  function alt(ms){ if(ms >= 0) cands.push(f(ms)); }
  alt(c.castMs + 60 * SEC); alt(c.castMs - 60 * SEC);
  alt(c.readyMs - Math.ceil(d / SEC) * SEC);                                  // took the rounded-up duration
  BASES.forEach(function(b){ if(b !== c.baseSeconds && Math.abs(b - c.baseSeconds) <= 40) alt(c.readyMs - C_.durationMs(b, c.reductionPct)); });
  if(c.pyt) alt(c.readyMs - c.baseSeconds * SEC); else alt(c.readyMs - C_.durationMs(c.baseSeconds, 12));
  if(c.special) alt(c.readyMs - c.normalMs);
  var fill = [c.castMs + SEC, c.castMs - SEC, c.castMs + 10 * SEC, c.castMs - 10 * SEC].filter(function(ms){ return ms >= 0; }).map(f);
  var ch = buildChoices(r, f(c.castMs), cands, fill); if(!ch) return null;
  var input = cfg && cfg.input === 'keypad' ? 'time' : 'choice';
  // The exact ready time (with hundredths) and a known duration give exactly one whole-second cast.
  return { kind: input, facts: { spell: id, readyExact: c.readyMs, pyt: c.pyt, stacks: c.pyt ? c.stacks : null, special: c.special, durationMs: d },
   media: [id].concat(c.pyt ? ['pyt'] : []), promptTh: 'กดตอนเวลาไหน (กดวินาทีเต็ม)', precision: 'second',
   choices: input === 'choice' ? ch.labels : null, answer: input === 'choice' ? { index: ch.index } : { ms: c.castMs, precision: 'second' },
   scored: C_.scoredEligible(c), castInfo: c,
   explainTh: fmtExact(c.readyMs) + ' − ' + fmtDur(d) + ' วินาที = ' + fmtClock(c.castMs), steps: castSteps(c), evidence: evidenceFor(c) };
 };
 var READY_TH = 'พร้อมแล้ว';
 GEN.C03 = function(r, cfg){
  var id = pickSpell(r, cfg), st = pytState(r, cfg), sp = maybeSpecial(r, cfg, id, st); st = sp.st;
  var c = mkCast(id, gameTime(r), st, sp.special), C_ = C(), now, ready = r.chance(0.25);
  if(ready) now = r.chance(0.4) ? Math.ceil(c.readyMs / SEC) * SEC : Math.ceil(c.readyMs / SEC) * SEC + r.int(1, 20) * SEC;
  else {
   var lo = Math.floor(c.castMs / SEC) + 1, hi = Math.ceil(c.readyMs / SEC) - 1;
   if(hi < lo) return null;
   // Lean towards the last 20 seconds, where the decision matters.
   now = (r.chance(0.6) ? r.int(Math.max(lo, hi - 20), hi) : r.int(lo, hi)) * SEC;
  }
  var rem = C_.remainingMs(c, now), truth = rem === 0 ? READY_TH : fmtDur(rem) + ' วินาที';
  var cands = [];
  function alt(ms){ if(ms > 0) cands.push(fmtDur(ms) + ' วินาที'); }
  if(rem > 0){
   cands.push(READY_TH);
   alt(rem + SEC); alt(rem - SEC); alt(rem + 10 * SEC); alt(rem + 60 * SEC);
   alt(C_.callSeconds(c) * SEC - now);                         // used the call instead of the exact time
   if(c.pyt) alt(c.castMs + c.baseSeconds * SEC - now);
  } else {
   if(c.pyt) alt(c.castMs + c.baseSeconds * SEC - now);       // ignored the emblem
   alt(c.readyMs + 60 * SEC - now);                            // carry error
   alt(c.castMs + C_.durationMs(c.baseSeconds === 35 ? 50 : c.baseSeconds === 120 ? 90 : 120, c.reductionPct) - now); // wrong group
  }
  var fill = [1000, 2000, 5000, 10000].map(function(x){ return rem > 0 ? rem + x + SEC * 3 : x + (c.readyMs % SEC); }).filter(function(ms){ return ms > 0; }).map(function(ms){ return fmtDur(ms) + ' วินาที'; });
  var ch = buildChoices(r, truth, cands, fill); if(!ch) return null;
  return { kind: 'choice', facts: Object.assign(castFacts(c), { now: now }), media: [id].concat(c.pyt ? ['pyt'] : []),
   promptTh: 'ตอนนี้ ' + fmtClock(now) + ' เหลืออีกกี่วินาที', precision: 'centisecond', choices: ch.labels, answer: { index: ch.index },
   scored: C_.scoredEligible(c), castInfo: c,
   explainTh: 'พร้อมจริง ' + fmtExact(c.readyMs) + (rem === 0 ? ' ถึงแล้วตอน ' + fmtClock(now) + ' (ตัดสินด้วยเวลาจริง)' : ' − ' + fmtClock(now) + ' = ' + fmtDur(rem) + ' วินาที'),
   steps: castSteps(c), evidence: evidenceFor(c) };
 };
 GEN.C04 = function(r, cfg){
  var id = pickSpell(r, cfg), st = pytState(r, cfg), c = mkCast(id, gameTime(r), st, null), C_ = C();
  var callS = C_.callSeconds(c) % 60, truth = ':' + pad2(callS), castS = Math.floor(c.castMs / SEC) % 60;
  var cands = [];
  function altS(s){ cands.push(':' + pad2(((s % 60) + 60) % 60)); }
  altS(callS + 1); altS(callS - 1); altS(callS + 10); altS(callS - 10); altS(castS);
  BASES.forEach(function(b){ if(b !== c.baseSeconds) altS(Math.floor((c.castMs + C_.durationMs(b, c.reductionPct)) / SEC)); });
  if(c.pyt) altS(castS + c.baseSeconds);
  var input = cfg && cfg.input === 'keypad' ? 'int' : 'choice';
  var ch = buildChoices(r, truth, cands, []); if(!ch) return null;
  return { kind: input, facts: Object.assign(castFacts(c), isGen2(cfg) ? { who: whoLabels(r, 1, cfg)[0] } : {}), media: [id].concat(c.pyt ? ['pyt'] : []), promptTh: 'เวลาคอลลงท้ายวินาทีที่เท่าไร', precision: 'second',
   choices: input === 'choice' ? ch.labels : null, answer: input === 'choice' ? { index: ch.index } : { value: callS, digits: 2, max: 59 },
   scored: true, castInfo: c, explainTh: shortcutTh(c) + ' → ' + fmtClock(c.readyMs) + ' วินาที ' + pad2(callS), steps: castSteps(c), evidence: evidenceFor(c) };
 };
 GEN.C05 = function(r, cfg){
  var id = pickSpell(r, cfg), st = pytState(r, cfg), c = mkCast(id, gameTime(r), st, null), C_ = C();
  var n = Math.floor(C_.callSeconds(c) / 60) - Math.floor(c.castMs / 60000);
  var labels = ['0 ครั้ง', '1 ครั้ง', '2 ครั้ง'];
  return { kind: 'choice', facts: Object.assign(castFacts(c), isGen2(cfg) ? { who: whoLabels(r, 1, cfg)[0] } : {}), media: [id].concat(c.pyt ? ['pyt'] : []), promptTh: 'จากเวลาที่กดถึงเวลาคอล เลขนาทีเพิ่มกี่ครั้ง',
   choices: labels, answer: { index: n }, scored: true, castInfo: c,
   explainTh: fmtClock(c.castMs) + ' → ' + fmtClock(c.readyMs) + ' นาที ' + Math.floor(c.castMs / 60000) + ' → ' + Math.floor(C_.callSeconds(c) / 60) + ' = ' + n + ' ครั้ง',
   steps: castSteps(c), evidence: evidenceFor(c) };
 };
 GEN.C06 = function(r, cfg){
  if(isGen2(cfg)) return C06v2(r, cfg);
  var id = pickSpell(r, cfg), k = r.int(0, 8), C_ = C(), base = S().get(id).base, pct = 12 + k, d = C_.durationMs(base, pct);
  var f = function(ms){ return fmtDur(ms) + ' วินาที'; }, cands = [];
  function alt(p, b){ if(p >= 0 && p <= 100) cands.push(f(C_.durationMs(b || base, p))); }
  alt(pct - 1); alt(pct + 1); alt(k); alt(0); alt(20); alt(12);
  BASES.forEach(function(b){ if(b !== base && Math.abs(b - base) <= 40) alt(pct, b); });
  var input = cfg && cfg.input === 'keypad' ? 'dec' : 'choice';
  var ch = buildChoices(r, f(d), cands, [f(d + SEC), f(d - SEC)]); if(!ch) return null;
  return { kind: input, facts: { spell: id, pyt: true, stacks: k }, media: [id, 'pyt'], promptTh: 'มี PYT ' + k + ' สแต็ก คูลดาวน์จริงกี่วินาที', precision: 'centisecond',
   choices: input === 'choice' ? ch.labels : null, answer: input === 'choice' ? { index: ch.index } : { centis: d / 10 },
   scored: true, explainTh: base + ' × (100 − ' + pct + ')% = ' + fmtDur(d) + ' วินาที', steps: [{ th: 'ลด', val: '12 + ' + k + ' = ' + pct + '%' }, { th: 'คูลดาวน์', val: fmtDur(d) + ' วินาที' }],
   evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED'] };
 };
 // gen-2.0.0 C06: the K/D/A at the cast is shown (not the stack count); the player works out the real cooldown.
 function C06v2(r, cfg){
  var id = pickSpell(r, cfg), kd = kdaFor(r, cfg), k = kd.stacks, x = kd.kda, C_ = C(), base = S().get(id).base, pct = 12 + k, d = C_.durationMs(base, pct);
  var f = function(ms){ return fmtDur(ms) + ' วินาที'; }, cands = [];
  function alt(p, b){ if(p >= 0 && p <= 100) cands.push(f(C_.durationMs(b || base, p))); }
  alt(pct - 1); alt(pct + 1); alt(12 + Math.min(8, x.k + x.d + x.a)); alt(12 + Math.min(8, x.k)); alt(k); alt(0); alt(20); alt(12);
  BASES.forEach(function(b){ if(b !== base && Math.abs(b - base) <= 40) alt(pct, b); });
  var input = cfg && cfg.input === 'keypad' ? 'dec' : 'choice';
  var ch = buildChoices(r, f(d), cands, [f(d + SEC), f(d - SEC)]); if(!ch) return null;
  return { kind: input, facts: { spell: id, pyt: true, stacks: k, kda: x, who: whoLabels(r, 1, cfg)[0] }, media: [id, 'pyt'], promptTh: 'มี PYT · คูลดาวน์จริงกี่วินาที', precision: 'centisecond',
   choices: input === 'choice' ? ch.labels : null, answer: input === 'choice' ? { index: ch.index } : { centis: d / 10 },
   scored: true, explainTh: 'K/D/A ' + kdaTh(x) + ' → ' + x.k + ' + ' + x.a + (x.k + x.a > 8 ? ' เกิน 8 นับ 8' : '') + ' = ' + k + ' สแต็ก (การตายไม่นับ) · ' + base + ' × (100 − ' + pct + ')% = ' + fmtDur(d) + ' วินาที',
   steps: [{ th: 'สแต็ก', val: 'คิล ' + x.k + ' + แอสซิสต์ ' + x.a + ' = ' + k }, { th: 'ลด', val: '12 + ' + k + ' = ' + pct + '%' }, { th: 'คูลดาวน์', val: fmtDur(d) + ' วินาที' }],
   evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED'] };
 }
 GEN.C07 = function(r, cfg){
  var k, d, a, stacks;
  if(isGen2(cfg)){ var kd = kdaFor(r, cfg); k = kd.kda.k; d = kd.kda.d; a = kd.kda.a; stacks = kd.stacks; }
  else { k = r.int(0, 9); d = r.int(0, 9); a = r.int(0, 12); stacks = Math.min(8, k + a); }
  var askPct = r.chance(0.5);
  var truthN = askPct ? 12 + stacks : stacks, unit = askPct ? '%' : ' สแต็ก', cands = [];
  function alt(n){ if(n >= 0) cands.push(n + unit); }
  if(askPct){ alt(stacks); alt(12 + Math.min(8, k + d + a)); alt(12 + k + a); alt(12 + Math.min(8, k)); alt(20); alt(12); }
  else { alt(Math.min(8, k + d + a)); alt(k + a); alt(Math.min(8, k)); alt(Math.min(8, a)); alt(12 + stacks); alt(8); }
  var fill = [truthN + 1, truthN - 1, truthN + 2].filter(function(n){ return n >= 0; }).map(function(n){ return n + unit; });
  var input = cfg && cfg.input === 'keypad' ? 'int' : 'choice';
  var ch = buildChoices(r, truthN + unit, cands, fill); if(!ch) return null;
  return { kind: input, facts: Object.assign({ kills: k, deaths: d, assists: a, ask: askPct ? 'percent' : 'stacks' }, isGen2(cfg) ? { who: whoLabels(r, 1, cfg)[0] } : {}), media: ['pyt'],
   promptTh: askPct ? 'มี PYT ลดคูลดาวน์คาถากี่ %' : 'มี PYT ได้กี่สแต็ก', choices: input === 'choice' ? ch.labels : null,
   answer: input === 'choice' ? { index: ch.index } : { value: truthN, digits: 2, max: 99 }, scored: true,
   explainTh: 'นับแค่คิล + แอสซิสต์ = ' + k + ' + ' + a + ' = ' + (k + a) + (k + a > 8 ? ' เกิน 8 นับ 8' : '') + ' สแต็ก' + (askPct ? ' · ลด 12 + ' + stacks + ' = ' + (12 + stacks) + '%' : '') + ' · การตายไม่นับ',
   evidence: ['IN_GAME_DESCRIPTION'] };
 };
 var AB = ['A', 'B'];
 GEN.C08 = function(r, cfg){
  var id = pickSpell(r, cfg), C_ = C();
  // gen-2.0.0: stacks come from a K/D/A shown to the player (controlled distribution)
  function st8(){ if(isGen2(cfg)){ var kd = kdaFor(r, cfg); return { pyt: true, stacks: kd.stacks, kda: kd.kda }; } return { pyt: true, stacks: r.int(0, 8) }; }
  var sa = r.chance(0.4) ? { pyt: false } : st8(), sb, guard = 0;
  do { sb = st8(); } while(sa.pyt && sb.stacks === sa.stacks && ++guard < 20);
  if(sa.pyt && sb.stacks === sa.stacks) return null;
  var ta = gameTime(r, 60, 1080), a = mkCast(id, ta, sa, null), b, tie = r.chance(0.2);
  if(tie){
   var tb = a.readyMs - C_.durationMs(S().get(id).base, 12 + sb.stacks);
   if(tb < 0 || tb % SEC) return null;           // a tie must come from whole-second casts, or it is not a fair question
   b = mkCast(id, tb, sb, null);
  } else b = mkCast(id, ta + r.int(-25, 25) * SEC, sb, null);
  if(b.castMs === a.castMs && b.durationMs === a.durationMs) return null;
  var ans = a.readyMs === b.readyMs ? 2 : a.readyMs < b.readyMs ? 0 : 1;
  return { kind: 'choice', facts: { spell: id, casters: [castFacts(a), castFacts(b)] }, media: [id, 'pyt'],
   promptTh: 'ใครพร้อมก่อน (ตัดสินด้วยเวลาพร้อมจริง)', choices: ['ศัตรู A', 'ศัตรู B', 'พร้อมพร้อมกัน'], answer: { index: ans }, scored: true,
   explainTh: 'A ' + stateTh(a) + ' พร้อม ' + fmtExact(a.readyMs) + ' · B ' + stateTh(b) + ' พร้อม ' + fmtExact(b.readyMs) + (ans === 2 ? ' เท่ากันพอดี' : ''),
   evidence: ['IN_GAME_DESCRIPTION', 'CALCULATED'] };
 };
 GEN.C09 = function(r, cfg){
  var pool = poolFor(cfg), C_ = C(), casts = [], tie = r.chance(0.2), i;
  for(i = 0; i < 3; i++){
   var id = pickSpell(r, cfg, pool), st = pytState(r, cfg);
   casts.push(mkCast(id, gameTime(r, 60, 1080), st, null));
  }
  if(tie){
   // Make two of them come back at exactly the same moment, earlier than the third.
   var x = casts[0], y = casts[1], tb = x.readyMs - y.durationMs;
   if(tb < 0 || tb % SEC) return null;
   casts[1] = mkCast(y.spellId, tb, { pyt: y.pyt, stacks: y.stacks }, null);
  }
  var min = Math.min.apply(null, casts.map(function(c){ return c.readyMs; }));
  var firsts = casts.filter(function(c){ return c.readyMs === min; }).length;
  var ans = firsts > 1 ? 3 : casts.map(function(c){ return c.readyMs; }).indexOf(min);
  if(tie && firsts < 2) return null;
  var labels = ['ศัตรู 1', 'ศัตรู 2', 'ศัตรู 3', 'มีคนพร้อมพร้อมกันก่อน'];
  return { kind: 'choice', facts: { casters: casts.map(castFacts) }, media: casts.map(function(c){ return c.spellId; }).concat(casts.some(function(c){ return c.pyt; }) ? ['pyt'] : []),
   promptTh: 'ใครพร้อมก่อน (ตัดสินด้วยเวลาพร้อมจริง)', choices: labels, answer: { index: ans }, scored: true,
   explainTh: casts.map(function(c, j){ return (j + 1) + ': ' + sname(c.spellId) + ' ' + stateTh(c) + ' พร้อม ' + fmtExact(c.readyMs); }).join(' · ') + (ans === 3 ? ' · มีสองคนพร้อมพร้อมกัน' : ''),
   evidence: ['IN_GAME_DESCRIPTION'].concat(casts.some(function(c){ return c.pyt; }) ? ['CALCULATED'] : []) };
 };

 /* ---------- fixtures: validated fallbacks, one per drill (used only if generation keeps failing) ---------- */
 var FIXTURE_SEEDS = { R01: 'fx1', R02: 'fx1', R03: 'fx1', R04: 'fx1', R05: 'fx1', R06: 'fx1', R07: 'fx1', C01: 'fx1', C02: 'fx1', C03: 'fx1', C04: 'fx1', C05: 'fx1', C06: 'fx1', C07: 'fx1', C08: 'fx1', C09: 'fx1' };
 function fixtureSeed(id){ return FIXTURE_SEEDS[id] || 'fx1'; }
 var FIXTURE_CFG = Object.freeze({ spellSet: 'core', pyt: 'off', answer: 'tactical', input: 'choices', special: 'off', snapshot: 'off', mode: 'normal', weights: 'priority' });

 /* ---------- validation, answer check ---------- */
 function check(q, resp){
  var a = q.answer;
  if(q.kind === 'choice' || q.kind === 'binary') return typeof resp === 'number' && resp === a.index;
  if(q.kind === 'sort'){ return Array.isArray(resp) && resp.length === a.buckets.length && resp.every(function(b, i){ return b === a.buckets[i]; }); }
  if(q.kind === 'time'){
   var p = C().parseClock(resp); if(!p.ok) return false;
   if(a.precision === 'second') return p.precision === 'second' && p.ms === a.ms;
   return p.ms === a.ms && (p.precision === 'centisecond' || a.ms % SEC === 0);
  }
  if(q.kind === 'steps') return Array.isArray(resp) && resp.length === q.parts.length && q.parts.every(function(pt, i){ return typeof resp[i] === 'number' && resp[i] === pt.answer.index; });
  if(q.kind === 'int'){ var s = String(resp == null ? '' : resp).trim(); return /^\d{1,3}$/.test(s) && +s === a.value; }
  if(q.kind === 'dec'){ var m = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(String(resp == null ? '' : resp).trim()); if(!m) return false;
   return +m[1] * 100 + (m[2] ? +(m[2].length === 1 ? m[2] + '0' : m[2]) : 0) === a.centis; }
  return false;
 }
 // Input format problems are reported before judging, so a typo is not marked wrong.
 function inputProblem(q, resp){
  var t = String(resp == null ? '' : resp).trim();
  if(q.kind === 'time'){
   var p = C().parseClock(t); if(!p.ok) return p.th;
   if(q.answer.precision === 'second' && p.precision !== 'second') return 'ข้อนี้ตอบเป็นวินาทีเต็ม เช่น 434 หรือ 0434';
   if(q.answer.precision === 'centisecond' && p.precision !== 'centisecond') return 'ข้อนี้ตอบเป็นเศษวินาที เช่น 71960 หรือ 071960';
   return null;
  }
  if(q.kind === 'int'){ if(!/^\d{1,3}$/.test(t)) return 'ใส่ตัวเลขเท่านั้น'; if(+t > q.answer.max) return 'ตัวเลขต้องไม่เกิน ' + q.answer.max; return null; }
  if(q.kind === 'dec'){ return /^(\d{1,3})(?:[.,](\d{1,2}))?$/.test(t) ? null : 'ใส่ตัวเลข เช่น 96 หรือ 105.60'; }
  return null;
 }
 // One choice list: 2–4 distinct labels (an icon-only label is told apart by its spell), exactly one accepted index.
 function choiceProblem(labels, spells, accept){
  if(!Array.isArray(labels) || labels.length < 2 || labels.length > 4) return 'choices';
  var keys = labels.map(function(l, i){ return l === '' && spells ? 'spell:' + spells[i] : l; });
  if(keys.some(function(l, i){ return typeof l !== 'string' || l === '' || keys.indexOf(l) !== i; })) return 'duplicate-choice';
  if(labels.filter(function(l, i){ return accept(i); }).length !== 1) return 'not-unique';
  return null;
 }
 function validate(q){
  if(!q || DRILL_IDS.indexOf(q.drill) < 0 || !q.promptTh) return 'shape';
  if(q.kind === 'choice' || q.kind === 'binary'){
   var cp = choiceProblem(q.choices, q.choiceSpells, function(i){ return check(q, i); }); if(cp) return cp;
   if(q.kind === 'binary' && q.choices.length !== 2) return 'binary';
  } else if(q.kind === 'steps'){
   if(!Array.isArray(q.parts) || q.parts.length < 2 || q.parts.length > 4) return 'steps';
   for(var pi = 0; pi < q.parts.length; pi++){
    var pt = q.parts[pi]; if(!pt || !pt.promptTh || !pt.answer) return 'steps';
    var sp = choiceProblem(pt.choices, pt.choiceSpells, function(i){ return i === pt.answer.index; }); if(sp) return 'part' + pi + ':' + sp;
   }
   if(!check(q, q.parts.map(function(pt){ return pt.answer.index; }))) return 'steps-check';
  } else if(q.kind === 'sort'){
   if(!check(q, q.answer.buckets)) return 'sort';
  } else if(q.kind === 'time'){
   var lab = q.answer.precision === 'second' ? C().formatClock(q.answer.ms) : C().formatExact(q.answer.ms);
   if(!check(q, lab.replace(/[:.]/g, ''))) return 'time-roundtrip';
  } else if(q.kind === 'int'){ if(!check(q, String(q.answer.value))) return 'int'; }
  else if(q.kind === 'dec'){ if(!check(q, (q.answer.centis / 100).toFixed(2))) return 'dec'; }
  else return 'kind';
  if(q.scored && q.castInfo && !C().scoredEligible(q.castInfo)) return 'scored-ineligible';
  if(q.extraCheck){ var xc = q.extraCheck(q); if(xc) return xc; }   // ROUND 07: generator-specific invariants (event logs, recasts)
  return null;
 }
 function deepFreeze(o){ if(o && typeof o === 'object' && !Object.isFrozen(o)){ Object.freeze(o); Object.keys(o).forEach(function(k){ deepFreeze(o[k]); }); } return o; }

 function normCfg(cfg){ return cfg || FIXTURE_CFG; }
 function makeQuestion(drillId, seed, cfg){
  if(!GEN[drillId]) throw new RangeError('unknown drill ' + drillId);
  cfg = normCfg(cfg); seed = String(seed);
  var q = null, tries = 0, why = null, ver = isGen2(cfg) ? GEN2_VERSION : versionOf(drillId);
  for(; tries < MAX_TRIES; tries++){
   var r = rng(ver + '|' + drillId + '|' + seed + '|' + tries);
   q = null;
   try{ q = GEN[drillId](r, cfg); }catch(e){ q = null; why = 'error'; }
   if(q){ q.drill = drillId; why = validate(q); if(!why) break; q = null; }
  }
  var fixture = false;
  if(!q){ fixture = true; q = GEN[drillId](rng(ver + '|' + drillId + '|' + fixtureSeed(drillId) + '|0'), FIXTURE_CFG); q.drill = drillId; if(validate(q)) throw new Error('fixture invalid ' + drillId); }
  delete q.extraCheck;
  q.id = ver + ':' + drillId + ':' + seed;
  q.seed = seed; q.version = ver; q.tries = tries; q.fixture = fixture; q.why = why;
  if(q.scored == null) q.scored = true;
  if(cfg.mode === 'guided') q.hintTh = q.castInfo && q.drill.charAt(0) !== 'S' ? shortcutTh(q.castInfo) : hintFor(q);
  q.signature = drillId + '|' + JSON.stringify(q.facts);
  return deepFreeze(q);
 }
 function hintFor(q){
  switch(q.drill){
   case 'R01': case 'R02': case 'R06': case 'R04': case 'R03': return 'ห้ากลุ่ม: 120 Flicker · 90 Purify Execute · 75 อีก 7 ตัว · 50 Flameshot · 35 Retribution';
   case 'R05': return 'กลุ่ม 75 มี 7 คาถา หาตัวที่ไม่ใช่ 75';
   case 'R07': return 'นับแค่ PYT กับคิลหรือแอสซิสต์ สูงสุด 8 และล็อกตอนกด';
   case 'C06': return '12% + 1% ต่อสแต็ก แล้วคูณกับคูลดาวน์พื้นฐาน';
   case 'C07': return 'คิล + แอสซิสต์ สูงสุด 8 การตายไม่นับ';
   case 'C08': case 'C09': return 'คิดเวลาพร้อมจริงของแต่ละคน แล้วเทียบตัวเลขที่มีเศษ';
   case 'M02': case 'M03': return 'จำเป็นคู่: ชื่อ + เวลาคอล ไม่ต้องจำทุกอย่าง';
   case 'M05': case 'M06': return 'PYT = 12% + คิล + แอสซิสต์ (สูงสุด 8) ไม่มีตรา = 0 ไม่รู้ว่ามีตราไหม = ข้อมูลไม่พอ';
   case 'M07': return 'ใช้สแต็กตอนกด เหตุการณ์หลังกดใช้กับครั้งถัดไป เหตุการณ์วินาทีเดียวกับการกด = ลำดับไม่ชัด';
   case 'S01': case 'S02': case 'S03': case 'S05': return 'ไม่รู้สแต็ก: เร็วสุด 20% ช้าสุด 12% · ไม่รู้ว่ามี PYT: ช้าสุดคือไม่มีตรา';
   case 'S04': case 'S07': return 'คอลสั้น ๆ ตามลำดับ: ที่ไหน · อะไร · เวลาไหน';
   default: return null;
  }
 }

 /* ---------- sessions ---------- */
 // Drill order: every cycle of the chosen drills is shuffled with its own seed, so each drill appears
 // once per cycle. A question that repeats the previous one exactly is re-rolled (bounded).
 function sessionDrill(drills, seed, i){
  var n = drills.length, cycle = Math.floor(i / n);
  return rng(GEN_VERSION + '|order|' + seed + '|' + cycle).shuffle(drills)[i % n];
 }
 // gen-2.0.0: a list may name a drill more than once (weight). Each cycle is shuffled with its own seed; where the list
 // has more than one distinct drill, a cycle never starts with the drill that ended the previous one, and the same
 // drill never appears twice in a row inside a cycle while another order exists.
 function cycle2(drills, seed, c){
  var a = rng(GEN2_VERSION + '|order|' + seed + '|' + c).shuffle(drills), distinct = drills.filter(function(x, j){ return drills.indexOf(x) === j; }).length;
  if(distinct < 2) return a;
  var prevLast = c > 0 ? cycle2(drills, seed, c - 1)[drills.length - 1] : null, out = [], rest = a.slice();
  while(rest.length){
   var before = out.length ? out[out.length - 1] : prevLast, k = 0;
   while(k < rest.length && rest[k] === before) k++;
   if(k >= rest.length) k = 0;
   out.push(rest.splice(k, 1)[0]);
  }
  return out;
 }
 var CYCLE_CACHE = {};
 function sessionDrill2(drills, seed, i){
  var n = drills.length, c = Math.floor(i / n), key = drills.join(',') + '|' + seed + '|' + c;
  if(!CYCLE_CACHE[key]){ if(Object.keys(CYCLE_CACHE).length > 200) CYCLE_CACHE = {}; CYCLE_CACHE[key] = cycle2(drills, seed, c); }
  return CYCLE_CACHE[key][i % n];
 }
 function sessionQuestion(cfg, seed, i, prevSignature){
  var drills = (cfg.drills && cfg.drills.length ? cfg.drills : DEFAULT_DRILLS).filter(function(d){ return GEN[d]; });
  var d = isGen2(cfg) ? sessionDrill2(drills, seed, i) : sessionDrill(drills, seed, i), q = null;
  for(var k = 0; k < 4; k++){
   q = makeQuestion(d, seed + '-' + i + (k ? 'r' + k : ''), cfg);
   if(q.signature !== prevSignature) break;
  }
  return q;
 }
 function sessionQuestions(cfg, seed, count){
  var out = [], prev = null;
  for(var i = 0; i < count; i++){ var q = sessionQuestion(cfg, seed, i, prev); out.push(q); prev = q.signature; }
  return out;
 }
 var DEFAULT_DRILLS = Object.freeze(['R01', 'C01', 'C04', 'C05']);   // Core Quick Start (ROUND 08b: C03 retired)

 // What spells a drill will draw for these settings (shown on the drill card).
 function drillNoteTh(id, cfg){
  var d = drill(id); if(!d) return '';
  var notes = [];
  if(!d.usesSet) notes.push(id === 'C07' || id === 'M05' || id === 'M06' ? 'ไม่ขึ้นกับชุดคาถา' : id === 'S03' ? 'ใช้ Retribution เสมอ' : 'ใช้คาถาทั้ง 12 ชนิด');
  if(d.flash) notes.push('เห็นแวบเดียวแล้วปิด');
  if(d.voice) notes.push('ใช้เสียงพูดภาษาไทยของเบราว์เซอร์');
  if(d.icons && !iconOk(cfg)) notes.push('ส่วนไอคอนไม่นับคะแนนจนกว่าไอคอนโหลดครบ');
  if(d.alwaysPyt) notes.push('มีตรา PYT เสมอ');
  if(d.usesSet && poolFor(cfg).length === 1 && (id === 'R01' || id === 'R06')) notes.push('มีคาถาเดียว คำตอบจะซ้ำ');
  return notes.join(' · ');
 }

 NS.questions = Object.freeze({
  GEN_VERSION: GEN_VERSION, MATCH_VERSION: MATCH_VERSION, GEN2_VERSION: GEN2_VERSION, RETIRED: RETIRED, isActive: isActive, isGen2: isGen2,
  kdaFor: kdaFor, R06_STAGES: R06_STAGES, KDA_WEIGHTS: Object.freeze(KDA_WEIGHTS.slice()), whoLabels: whoLabels, sessionDrill2: sessionDrill2, MAX_TRIES: MAX_TRIES, register: register, versionOf: versionOf,
  // ROUND 07: shared helpers for js/questions-match.js (pure; no state)
  kit: Object.freeze({ SEC: SEC, BASES: BASES, sname: sname, fmtClock: fmtClock, fmtExact: fmtExact, fmtDur: fmtDur, pad2: pad2, stateTh: stateTh, pickSpell: pickSpell, poolFor: poolFor,
   pytState: pytState, gameTime: gameTime, timeChoices: timeChoices, buildChoices: buildChoices, castSteps: castSteps, castFacts: castFacts, shortcutTh: shortcutTh,
   evidenceFor: evidenceFor, iconOk: iconOk, fmtAuto: fmtAuto, READY_TH: READY_TH, kdaFor: kdaFor, kdaOf: kdaOf, withKda: withKda, kdaTh: kdaTh, isGen2: isGen2 }), DRILLS: DRILLS, DRILL_IDS: Object.freeze(DRILL_IDS), DEFAULT_DRILLS: DEFAULT_DRILLS,
  R07_ITEMS: Object.freeze(R07_ITEMS.map(Object.freeze)), READY_TH: READY_TH,
  drill: drill, rng: rng, hash: hash, codeFrom: codeFrom, validCode: validCode, poolFor: poolFor, spellWeights: spellWeights,
  makeQuestion: makeQuestion, sessionQuestion: sessionQuestion, sessionQuestions: sessionQuestions, sessionDrill: sessionDrill,
  check: check, inputProblem: inputProblem, validate: validate, drillNoteTh: drillNoteTh
 });
})(window);
