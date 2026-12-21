/* Radalibar EP.02 · H04 Friend Challenge and H05 Daily Challenge (ROUND 07, spec V2.0 section 08) · plan-1.0.0 (read-only) + plan-2.0.0 (ROUND 08c).
   Pure helpers (no DOM except reading the address once): difficulty plans, matched variants, challenge links,
   nickname rules, result comparison, the UTC+7 calendar day and the local first-attempt registry.

   Plan: a fixed list of slots, each a drill and a difficulty band (duration group, PYT stack band, minute carries,
   information level). A plan comes from a 6-character plan code (friend) or from the UTC+7 date (daily).
   Variant: the questions for one player. Friends get different variants of the same plan: each slot is filled with
   a question whose band equals the slot's band (searched in a fixed, bounded order; the reference question is the
   fallback). The daily challenge uses the plan's own reference questions, so everyone answers the same set.
   Links: #train?… with a whitelist of short, versioned, validated parameters. A self-reported result may ride along;
   it is shown as "self-reported, not verified". There is no server, no lookup and no account: a code only recreates
   the questions. First attempts: the first started attempt per challenge in this browser counts; replays are
   practice. Clearing the browser's storage removes that record, so the limit is local only. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var LINK_VERSION = '1';
 var COUNTS = Object.freeze([10, 20, 30]), DEFAULT_COUNT = 20;
 // ROUND 08c · two plan versions. plan-1.0.0 (ROUND 07, gen-1.1.0) still contains C03, which ROUND 08b retired; it is
 // kept read-only so every link and result made with it replays exactly as before. plan-2.0.0 (gen-2.0.0, C03 → C06,
 // order rebalanced so no drill repeats back to back) is used for every NEW friend challenge and for today's daily set.
 // A plan version is part of the link (p=), of the first-attempt id and of the result, so results of the two plans are
 // never mixed, compared or rewritten. See PLAN-2-COMPATIBILITY.md in the release documents.
 var PLAN1 = 'plan-1.0.0', PLAN2 = 'plan-2.0.0', CREATE_PLAN = PLAN2, PLAN_VERSION = CREATE_PLAN;
 var PATTERN1 = Object.freeze(['C01', 'R01', 'C01', 'C04', 'C01', 'C03', 'C06', 'C01', 'S01', 'C08']);
 var PATTERN2 = Object.freeze(['C01', 'R01', 'C01', 'C04', 'C06', 'C01', 'C06', 'C01', 'S01', 'C08']);
 var PLANS = Object.freeze({ 'plan-1.0.0': Object.freeze({ pattern: PATTERN1, gen: 1 }), 'plan-2.0.0': Object.freeze({ pattern: PATTERN2, gen: 2 }) });
 var PATTERN = PATTERN2;
 function planDef(v){ return PLANS[v] || null; }
 function knownPlan(v){ return !!PLANS[v]; }
 var TRIES = 64;
 function Q(){ return NS.questions; }
 function C(){ return NS.clock; }

 /* ---------- bands ---------- */
 function stackBand(f){ if(!f || !f.pyt) return 'none'; return f.stacks <= 3 ? 'low' : f.stacks <= 7 ? 'mid' : 'max'; }
 // The difficulty band of a question (what must match between friends).
 function bandOf(q){
  var f = q.facts || {}, S = NS.spells, base = function(id){ var s = S.get(id); return s ? s.base : null; };
  switch(q.drill){
   case 'R01': return 'R01|' + base(f.spell);
   case 'C01': case 'C04': {
    var c = q.castInfo, carries = Math.floor(C().callSeconds(c) / 60) - Math.floor(c.castMs / 60000);
    return q.drill + '|' + c.baseSeconds + '|' + stackBand(f) + '|m' + carries;
   }
   case 'C03': return 'C03|' + q.castInfo.baseSeconds + '|' + stackBand(f) + '|' + (q.answer.index === q.choices.indexOf(Q().kit.READY_TH) ? 'ready' : 'left');
   case 'C06': return 'C06|' + base(f.spell) + '|' + stackBand(f);
   case 'C08': return 'C08|' + base(f.spell) + '|' + (q.answer.index === 2 ? 'tie' : 'diff');
   case 'S01': return 'S01|' + base(f.sit.spell) + '|' + f.sit.info + '|' + ['down', 'ready', 'maybe'][q.answer.index];
  }
  return q.drill;
 }
 var CFG = Object.freeze({ spellSet: 'core', pyt: 'mixed', answer: 'tactical', input: 'choices', special: 'off', snapshot: 'off', mode: 'normal', weights: 'priority', hideName: false, iconScoring: false });
 function cfgFor(drill, band){
  var parts = band ? band.split('|') : [], base = parts[1];
  var c = Object.assign({}, CFG);
  if(base && drill !== 'S01') c.spellSet = 'g' + base;
  if(drill === 'S01' && base) c.spellSet = 'g' + base;
  if(parts[2] === 'none') c.pyt = 'off'; else if(parts[2] === 'low' || parts[2] === 'mid' || parts[2] === 'max') c.pyt = 'on';
  return Object.freeze(c);
 }
 /* ---------- plans ---------- */
 function planSlots(n, version){ var pat = (planDef(version) || PLANS[CREATE_PLAN]).pattern, out = []; for(var i = 0; i < n; i++) out.push(pat[i % pat.length]); return out; }
 function genCfg(cfg, version){ return (planDef(version) || {}).gen === 2 ? Object.assign({}, cfg, { gen: 2 }) : cfg; }
 // Reference questions of a plan: slot i, seed "<planSeed>/ref/i". Their bands are the plan's bands.
 function buildPlan(planSeed, n, version){
  n = COUNTS.indexOf(n) >= 0 ? n : DEFAULT_COUNT;
  version = knownPlan(version) ? version : CREATE_PLAN;
  var drills = planSlots(n, version), slots = [];
  // core spells mostly; every third slot draws from all twelve so a plan covers more groups
  drills.forEach(function(d, i){
   var cfg = genCfg(Object.assign({}, CFG, { spellSet: i % 3 === 2 ? 'all' : 'core' }), version);
   var q = Q().makeQuestion(d, version + '/' + planSeed + '/ref/' + i, cfg);
   slots.push({ i: i, drill: d, band: bandOf(q), ref: q });
  });
  return Object.freeze({ version: version, seed: planSeed, n: n, slots: Object.freeze(slots) });
 }
 // A player's questions: matched to each slot's band. variant null = the reference questions (daily).
 function variantQuestions(plan, variant){
  return plan.slots.map(function(s){
   if(!variant) return s.ref;
   var cfg = genCfg(cfgFor(s.drill, s.band), plan.version);
   for(var k = 0; k < TRIES; k++){
    var q = Q().makeQuestion(s.drill, plan.version + '/' + plan.seed + '/' + variant + '/' + s.i + '/' + k, cfg);
    if(bandOf(q) === s.band && q.signature !== s.ref.signature) return q;
   }
   return s.ref;
  });
 }

 /* ---------- UTC+7 day (daily challenge) ---------- */
 var DAY_OFFSET_MS = 7 * 3600000;
 function pad(n){ return (n < 10 ? '0' : '') + n; }
 function dayUTC7(ms){ var d = new Date(ms + DAY_OFFSET_MS); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
 function nextDayStartMs(ms){ var d = new Date(ms + DAY_OFFSET_MS); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - DAY_OFFSET_MS; }
 function validDay(s){ if(typeof s !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(s)) return false; var p = s.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2])); return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2]; }
 function dailyPlan(day, version){ return buildPlan('daily-' + day, DEFAULT_COUNT, version); }

 /* ---------- nicknames ---------- */
 // Thai, Lao or English letters (with their combining marks), digits, space, underscore, hyphen. 1–16 grapheme
 // clusters after NFC, at least one letter or digit (07b: short names such as คำ / ຄຳ allowed; -- or __ rejected). No control or format characters, no mark without a base letter, at most 3 marks per cluster,
 // no leading/trailing or double spaces. Rendered as plain text everywhere.
 var RE_THAI = /^[\u0E01-\u0E3A\u0E40-\u0E4E\u0E50-\u0E59]$/, RE_LAO = /^[\u0E81-\u0EDF]$/, RE_MARK = /^\p{M}$/u, RE_LAO_OK = /^[\p{L}\p{M}\p{Nd}]$/u;
 function charClass(ch){
  if(/^[A-Za-z]$/.test(ch)) return 'latin';
  if(/^[0-9]$/.test(ch)) return 'digit';
  if(ch === ' ' || ch === '_' || ch === '-') return 'sep';
  if(RE_THAI.test(ch)) return 'thai';
  if(RE_LAO.test(ch) && RE_LAO_OK.test(ch)) return 'lao';
  return null;
 }
 function graphemes(s){
  try{ if(g.Intl && Intl.Segmenter){ var seg = new Intl.Segmenter('th', { granularity: 'grapheme' }); return Array.from(seg.segment(s), function(x){ return x.segment; }); } }catch(e){}
  // fallback: a base character followed by its combining marks
  // (07b) SARA AM (U+0E33) and Lao AM (U+0EB3) are spacing marks in Unicode grapheme rules: they join the previous cluster too
  var out = []; Array.from(s).forEach(function(ch){ if((RE_MARK.test(ch) || ch === '\u0E33' || ch === '\u0EB3') && out.length) out[out.length - 1] += ch; else out.push(ch); });
  return out;
 }
 function checkNickname(raw){
  if(typeof raw !== 'string') return { ok: false, code: 'type', th: 'ชื่อเล่นไม่ถูกต้อง' };
  if(raw.length > 96) return { ok: false, code: 'long', th: 'ชื่อเล่นยาวเกินไป (สูงสุด 16 ตัวอักษร)' };
  var s = raw.normalize ? raw.normalize('NFC') : raw;
  if(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/.test(s)) return { ok: false, code: 'control', th: 'มีอักขระควบคุมหรืออักขระที่มองไม่เห็น' };
  if(/^ | $/.test(s) || / {2}/.test(s)) return { ok: false, code: 'space', th: 'ห้ามขึ้นต้นหรือลงท้ายด้วยช่องว่าง หรือเว้นวรรคติดกัน' };
  var chars = Array.from(s), scripts = {};
  for(var i = 0; i < chars.length; i++){
   var cl = charClass(chars[i]);
   if(!cl) return { ok: false, code: 'char', th: 'ใช้ได้เฉพาะตัวอักษรไทย ลาว อังกฤษ ตัวเลข ช่องว่าง _ และ -' };
   if(cl === 'thai' || cl === 'lao') scripts[cl] = 1;
   if(RE_MARK.test(chars[i])){
    var prev = i ? charClass(chars[i - 1]) : null;
    if(prev !== cl) return { ok: false, code: 'mark', th: 'สระหรือวรรณยุกต์ต้องตามหลังพยัญชนะของภาษาเดียวกัน' };
   }
  }
  var gs = graphemes(s);
  if(gs.some(function(x){ var c0 = Array.from(x)[0]; return RE_MARK.test(c0) || c0 === '\u0E33' || c0 === '\u0EB3'; })) return { ok: false, code: 'mark', th: 'สระหรือวรรณยุกต์ต้องตามหลังพยัญชนะของภาษาเดียวกัน' };
  if(gs.some(function(x){ return Array.from(x).filter(function(c){ return RE_MARK.test(c); }).length > 3; })) return { ok: false, code: 'stack', th: 'มีสระหรือวรรณยุกต์ซ้อนกันมากเกินไป' };
  if(!chars.some(function(ch){ var c = charClass(ch); return c && c !== 'sep' && !RE_MARK.test(ch); })) return { ok: false, code: 'noletter', th: 'ชื่อเล่นต้องมีตัวอักษรหรือตัวเลขอย่างน้อย 1 ตัว' };
  if(gs.length < 1) return { ok: false, code: 'short', th: 'ใส่ชื่อเล่นอย่างน้อย 1 ตัวอักษร' };
  if(gs.length > 16) return { ok: false, code: 'long', th: 'ชื่อเล่นยาวได้ไม่เกิน 16 ตัวอักษร' };
  return { ok: true, value: s, clusters: gs.length, scripts: Object.keys(scripts) };
 }

 /* ---------- results and comparison ---------- */
 // Self-reported result: correct, attempts, mean correct ms (null when no correct answer), best combo, score.
 function resultOf(summary){ return { c: summary.correct, a: summary.attempts, m: summary.meanCorrectMs == null ? null : Math.round(summary.meanCorrectMs), b: summary.bestCombo, s: summary.score }; }
 function validResult(r, n){
  if(!r || typeof r !== 'object') return false;
  var ints = [r.c, r.a, r.b, r.s].every(function(x){ return Number.isSafeInteger(x) && x >= 0; });
  if(!ints || r.a !== n || r.c > r.a || r.b > r.c) return false;
  if(r.c === 0 ? r.m !== null : !(Number.isSafeInteger(r.m) && r.m >= 0 && r.m <= 3600000)) return false;
  var H = NS.challenge, maxPer = (H ? 500 + 500 : 1000);
  // every correct answer is worth 500 + speed (≤ 500) + the combo of its streak; the combo total is bounded by the streaks
  var comboMax = 0; for(var k = 1; k <= r.c; k++) comboMax += H ? H.comboBonus(k) : 300;
  return r.s >= 500 * r.c && r.s <= maxPer * r.c + comboMax;
 }
 // Order: higher accuracy → lower mean correct time (a missing mean loses to a finite one) → more correct → higher best combo → draw.
 function compare(a, b){
  var accA = a.a ? a.c / a.a : 0, accB = b.a ? b.c / b.a : 0;
  if(accA !== accB) return { winner: accA > accB ? 'a' : 'b', by: 'accuracy' };
  var mA = a.m == null ? Infinity : a.m, mB = b.m == null ? Infinity : b.m;
  if(mA !== mB) return { winner: mA < mB ? 'a' : 'b', by: 'mean' };
  if(a.c !== b.c) return { winner: a.c > b.c ? 'a' : 'b', by: 'correct' };
  if(a.b !== b.b) return { winner: a.b > b.b ? 'a' : 'b', by: 'combo' };
  return { winner: null, by: 'draw' };
 }
 var BY_TH = { accuracy: 'ความแม่นยำ', mean: 'เวลาเฉลี่ยข้อที่ถูก', correct: 'จำนวนข้อที่ถูก', combo: 'คอมโบสูงสุด', draw: 'เสมอทุกด้าน' };

 /* ---------- links ---------- */
 var KEYS = ['v', 'h', 'c', 'n', 'p', 's', 'd', 'nm', 'r', 'vc'];
 var SCORE_SHORT = function(){ return (NS.challenge ? NS.challenge.SCORING_VERSION : 'score-1.1.0'); };
 // 07b: where a shared link points. The public site is GitHub Pages under /mlbb-training/. A page served from this
 // computer (localhost, 127.x, private LAN, *.local, file:) or from a preview frame is NOT a public address: links made
 // there are labelled as test links, and the preview build (data-preview on <html>) points at the public page.
 var PUBLIC_PAGE = 'https://rada-ozaka.github.io/mlbb-training/lessons/ep02-cooldown-reflex/';
 function ownPage(L){ return (L.origin && L.origin !== 'null' ? L.origin : L.protocol + '//' + L.host) + String(L.pathname || '/').replace(/index\.html$/i, ''); }
 function isLocalHost(h){ h = String(h || '').toLowerCase().replace(/^\[|\]$/g, '');
  return !h || h === 'localhost' || /\.localhost$/.test(h) || /\.local$/.test(h) || /^127\./.test(h) || h === '0.0.0.0' || h === '::1' || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^169\.254\./.test(h); }
 function shareEnv(){
  var L = g.location, d = g.document && g.document.documentElement;
  if(d && d.getAttribute && d.getAttribute('data-preview')) return { kind: 'preview', base: PUBLIC_PAGE, th: 'หน้านี้เป็นพรีวิว ลิงก์และ QR ชี้ไปที่เว็บจริง จะเล่นได้เมื่ออัปโหลดรุ่นนี้ขึ้นเว็บแล้ว' };
  if(!L || !L.protocol) return { kind: 'unknown', base: PUBLIC_PAGE, th: 'ไม่รู้ที่อยู่ของหน้านี้ ลิงก์ชี้ไปที่เว็บจริง' };
  if(L.protocol === 'file:' || isLocalHost(L.hostname)) return { kind: 'local', base: ownPage(L), th: 'ลิงก์ทดสอบ: หน้านี้เปิดจากเครื่องนี้ (' + (L.host || 'file') + ') เพื่อนเปิดลิงก์และ QR นี้ไม่ได้ อย่าแชร์เป็นลิงก์สาธารณะ' };
  if(L.protocol !== 'https:') return { kind: 'insecure', base: ownPage(L), th: 'หน้านี้ไม่ได้เปิดผ่าน https ลิงก์อาจเปิดไม่ได้ในเครื่องอื่น' };
  return { kind: 'public', base: ownPage(L), th: '' };
 }
 function pageUrl(base){ return String(base || shareEnv().base).split('#')[0].split('?')[0]; }
 function resultParam(r){ return [r.c, r.a, r.m == null ? 'x' : r.m, r.b, r.s].join('.'); }
 // o: { mode: 'H04'|'H05', code, n, day, nick, result, variant }
 function linkFor(o, base){
  var p = ['v=' + LINK_VERSION, 'h=' + o.mode];
  if(o.mode === 'H04') p.push('c=' + o.code, 'n=' + o.n); else p.push('d=' + o.day);
  p.push('p=' + (knownPlan(o.plan) ? o.plan : CREATE_PLAN).replace('plan-', ''), 's=' + SCORE_SHORT().replace('score-', ''));
  if(o.nick) p.push('nm=' + encodeURIComponent(o.nick));
  if(o.result) p.push('r=' + resultParam(o.result));
  if(o.variant) p.push('vc=' + o.variant);
  return pageUrl(base) + '#train?' + p.join('&');
 }
 var MAX_LINK = 700;
 // Returns { ok, link } or { ok: false, code, th }. Never throws; never trusts a field it did not check.
 function parseLink(hash){
  var h = String(hash == null ? '' : hash);
  if(h.length > MAX_LINK) return { ok: false, code: 'too-long', th: 'ลิงก์ยาวผิดปกติ' };
  var m = /^#?train\?(.*)$/i.exec(h); if(!m) return { ok: false, code: 'none', th: '' };
  var q = m[1], seen = {}, o = {};
  if(!q) return { ok: false, code: 'empty', th: 'ลิงก์ไม่มีข้อมูลการท้าทาย' };
  var pairs = q.split('&');
  for(var i = 0; i < pairs.length; i++){
   var kv = /^([a-z]{1,2})=([^&=]*)$/.exec(pairs[i]);
   if(!kv || KEYS.indexOf(kv[1]) < 0) return { ok: false, code: 'param', th: 'ลิงก์มีข้อมูลที่ไม่รู้จัก' };
   if(seen[kv[1]]) return { ok: false, code: 'dup', th: 'ลิงก์มีข้อมูลซ้ำ' };
   seen[kv[1]] = 1; o[kv[1]] = kv[2];
  }
  if(o.v !== LINK_VERSION) return { ok: false, code: 'version', th: 'ลิงก์รุ่นนี้เปิดไม่ได้ (รุ่นลิงก์ไม่รองรับ)' };
  if(o.h !== 'H04' && o.h !== 'H05') return { ok: false, code: 'mode', th: 'ลิงก์ระบุโหมดไม่ถูกต้อง' };
  var out = { mode: o.h, plan: 'plan-' + (o.p || ''), scoring: 'score-' + (o.s || ''), nick: null, result: null, variant: null };
  if(!/^\d\.\d\.\d$/.test(o.p || '') || !/^\d\.\d\.\d$/.test(o.s || '')) return { ok: false, code: 'versions', th: 'ลิงก์ไม่มีรุ่นกติกาที่ถูกต้อง' };
  if(!knownPlan(out.plan)) return { ok: false, code: 'plan', th: 'ลิงก์นี้ใช้ชุดโจทย์รุ่นอื่น (' + out.plan + ') หน้านี้สร้างให้เหมือนเดิมไม่ได้' };
  out.sameScoring = out.scoring === SCORE_SHORT();
  if(o.h === 'H04'){
   if(!Q().validCode(o.c || '')) return { ok: false, code: 'code', th: 'รหัสการท้าทายไม่ถูกต้อง' };
   if(!/^(10|20|30)$/.test(o.n || '')) return { ok: false, code: 'count', th: 'จำนวนข้อไม่ถูกต้อง' };
   out.code = o.c; out.n = +o.n;
   if(o.d != null) return { ok: false, code: 'param', th: 'ลิงก์มีข้อมูลที่ไม่รู้จัก' };
  } else {
   if(!validDay(o.d)) return { ok: false, code: 'day', th: 'วันที่ในลิงก์ไม่ถูกต้อง' };
   out.day = o.d; out.n = DEFAULT_COUNT;
   if(o.c != null || o.n != null) return { ok: false, code: 'param', th: 'ลิงก์มีข้อมูลที่ไม่รู้จัก' };
  }
  if(o.nm != null){
   var dec; try{ dec = decodeURIComponent(o.nm); }catch(e){ return { ok: false, code: 'nick', th: 'ชื่อเล่นในลิงก์อ่านไม่ได้' }; }
   var nk = checkNickname(dec); if(!nk.ok) return { ok: false, code: 'nick', th: 'ชื่อเล่นในลิงก์ไม่ถูกต้อง: ' + nk.th };
   out.nick = nk.value;
  }
  if(o.vc != null){ if(!Q().validCode(o.vc)) return { ok: false, code: 'variant', th: 'รหัสชุดโจทย์ของเพื่อนไม่ถูกต้อง' }; out.variant = o.vc; }
  if(o.r != null){
   var rm = /^(\d{1,2})\.(\d{1,2})\.(x|\d{1,7})\.(\d{1,2})\.(\d{1,6})$/.exec(o.r);
   if(!rm) return { ok: false, code: 'result', th: 'ผลคะแนนในลิงก์ไม่ถูกต้อง' };
   var res = { c: +rm[1], a: +rm[2], m: rm[3] === 'x' ? null : +rm[3], b: +rm[4], s: +rm[5] };
   if(!validResult(res, out.n)) return { ok: false, code: 'result', th: 'ผลคะแนนในลิงก์เป็นไปไม่ได้ตามกติกา จึงไม่เปิดลิงก์นี้' };
   if(!out.nick) return { ok: false, code: 'result', th: 'ผลคะแนนในลิงก์ต้องมีชื่อเล่นกำกับ' };
   out.result = res;
  }
  return { ok: true, link: out };
 }

 /* ---------- first attempts (radalibar.ep02.challenges) ---------- */
 var KEEP = 60;
 function emptyReg(){ return { v: 1, nick: null, friend: {}, daily: {} }; }
 function loadReg(){
  var r = NS.storage ? NS.storage.getJSON('challenges', null) : null, o = emptyReg();
  if(!r || typeof r !== 'object') return o;
  if(typeof r.nick === 'string' && checkNickname(r.nick).ok) o.nick = r.nick;
  ['friend', 'daily'].forEach(function(k){ var m = r[k]; if(m && typeof m === 'object') Object.keys(m).forEach(function(id){ var e = m[id]; if(/^[A-Za-z0-9.|:-]{1,80}$/.test(id) && e && typeof e.at === 'number') o[k][id] = e; }); });
  return o;
 }
 function saveReg(o){
  ['friend', 'daily'].forEach(function(k){ var ids = Object.keys(o[k]).sort(function(a, b){ return o[k][b].at - o[k][a].at; }); ids.slice(KEEP).forEach(function(id){ delete o[k][id]; }); });
  return NS.storage.setJSON('challenges', o);
 }
 function friendId(code, n, version){ return code + '|' + n + '|' + (knownPlan(version) ? version : CREATE_PLAN) + '|' + SCORE_SHORT(); }
 function dailyId(day, version){ return day + '|' + (knownPlan(version) ? version : CREATE_PLAN) + '|' + SCORE_SHORT(); }
 function entry(kind, id){ return loadReg()[kind][id] || null; }
 // Called when the player presses Start: the first call for a challenge makes it the counted attempt.
 function markStart(kind, id, extra){
  var o = loadReg(); if(o[kind][id]) return { first: false, entry: o[kind][id] };
  o[kind][id] = Object.assign({ at: Date.now(), result: null }, extra || {}); saveReg(o);
  return { first: true, entry: o[kind][id] };
 }
 function markResult(kind, id, result, extra){ var o = loadReg(); if(!o[kind][id]) return null; o[kind][id] = Object.assign({}, o[kind][id], extra || {}, { result: result, doneAt: Date.now() }); saveReg(o); return o[kind][id]; }
 function setNick(n){ var c = checkNickname(n); if(!c.ok) return c; var o = loadReg(); o.nick = c.value; saveReg(o); return c; }

 /* ---------- incoming link (captured before the page rewrites the address) ---------- */
 var pending = null;
 function capture(){
  try{ var h = g.location ? g.location.hash : ''; if(/^#train\?/i.test(h)){ pending = parseLink(h); if(g.dispatchEvent && g.CustomEvent) g.dispatchEvent(new g.CustomEvent('rlb-link')); } }catch(e){}
 }
 capture();
 if(g.addEventListener) g.addEventListener('hashchange', capture);
 function takeLink(){ var p = pending; pending = null; return p; }

 NS.match = Object.freeze({
  PLAN_VERSION: PLAN_VERSION, PLAN1: PLAN1, PLAN2: PLAN2, CREATE_PLAN: CREATE_PLAN, PLANS: PLANS, PATTERN1: PATTERN1, PATTERN2: PATTERN2, knownPlan: knownPlan, LINK_VERSION: LINK_VERSION, COUNTS: COUNTS, DEFAULT_COUNT: DEFAULT_COUNT, PATTERN: PATTERN, BY_TH: BY_TH, MAX_LINK: MAX_LINK,
  bandOf: bandOf, cfgFor: cfgFor, buildPlan: buildPlan, variantQuestions: variantQuestions, dailyPlan: dailyPlan,
  dayUTC7: dayUTC7, nextDayStartMs: nextDayStartMs, validDay: validDay,
  checkNickname: checkNickname, graphemes: graphemes, resultOf: resultOf, validResult: validResult, compare: compare,
  linkFor: linkFor, parseLink: parseLink, pageUrl: pageUrl, shareEnv: shareEnv, PUBLIC_PAGE: PUBLIC_PAGE, isLocalHost: isLocalHost,
  loadReg: loadReg, friendId: friendId, dailyId: dailyId, entry: entry, markStart: markStart, markResult: markResult, setNick: setNick, takeLink: takeLink
 });
})(window);
