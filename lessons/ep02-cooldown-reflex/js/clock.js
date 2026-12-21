/* Radalibar EP.02 · one clock and one calculation engine (spec V2.0 section 05).
   Pure functions on integer milliseconds. No Date.now(), no timers, no DOM, no rounding before addition.

   reductionPct = pyt ? 12 + min(8, kills + assists) : 0
   durationMs   = baseSeconds × 10 × (100 − reductionPct)
   readyMs      = castMs + durationMs
   remainingMs  = max(0, readyMs − nowMs);  ready iff nowMs ≥ readyMs
   tactical call = floor(readyMs / 1000) as mm:ss  (a communication rule only, never the readiness test)
   Minutes never wrap at 60.

   Round 03c (clock-1.1.0), special rules only when the caller names one:
   Execute lethal     durationMs = normal × 6 / 10            (= base × 6 × (100 − pct), always whole ms)
   Arrival cancelled  durationMs = max(40000, normal − 30000)  (40 s floor is a HYPOTHESIS)
   Round 04 (clock-1.2.0): Arrival counts from the initial cast (OWNER_TESTED), so readyMs = castMs + durationMs
   holds for cancelled casts too. A refund-floor result is provisional only when it lands on the floor
   (normal − refund < floor), or when the rule itself is provisional (interrupted: not separately tested).
   Three different times, never mixed:
     exact     durationMs / readyMs                   → readiness checks
     display   ceil(remainingMs / 1000)                → estimate of the in-game countdown (HYPOTHESIS)
     tactical  floor(readyMs / 1000), offset floor(durationMs / 1000) for whole-second casts → team calls */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};

 var RULES_VERSION = 'clock-1.2.0';
 var PYT = Object.freeze({ basePct: 12, perEventPct: 1, maxBonus: 8 });
 var MAX_MS = 999 * 60000 + 59990;          // 999:59.99, the largest time the editor can show
 var STACK_EVENTS = Object.freeze(['kill', 'assist']);   // deaths, creeps, levels never add stacks

 function fail(code, msg){ var e = new RangeError(msg || code); e.code = code; throw e; }
 function isNonNegInt(n){ return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0; }
 function needInt(n, name, max){
  if(!isNonNegInt(n)) fail('invalid-' + name, name + ' must be a whole number ≥ 0');
  if(max != null && n > max) fail('invalid-' + name, name + ' must be ≤ ' + max);
  return n;
 }
 function pad2(n){ return n < 10 ? '0' + n : String(n); }

 /* ---------- PYT ---------- */
 // opts: { pyt: boolean, stacks?: int } or { pyt: boolean, kills?: int, assists?: int }.
 // Over-cap input is allowed and capped at 8 bonuses. Without PYT the reduction is 0.
 function bonusStacks(opts){
  opts = opts || {};
  var hasStacks = opts.stacks != null, hasKA = opts.kills != null || opts.assists != null;
  if(hasStacks && hasKA) fail('ambiguous-stacks', 'give stacks or kills/assists, not both');
  var n = hasStacks ? needInt(opts.stacks, 'stacks') : needInt(opts.kills || 0, 'kills') + needInt(opts.assists || 0, 'assists');
  return Math.min(PYT.maxBonus, n);
 }
 function reductionPct(opts){
  opts = opts || {};
  if(typeof opts.pyt !== 'boolean') fail('invalid-pyt', 'pyt must be true or false');
  var stacks = bonusStacks(opts);          // validates input even when PYT is off
  return opts.pyt ? PYT.basePct + PYT.perEventPct * stacks : 0;
 }

 /* ---------- durations ---------- */
 function durationMs(baseSeconds, pct){
  needInt(baseSeconds, 'baseSeconds'); if(baseSeconds === 0) fail('invalid-baseSeconds', 'baseSeconds must be > 0');
  needInt(pct, 'reductionPct', 100);
  return baseSeconds * 10 * (100 - pct);
 }

 // Resolve which duration applies. A special rule starts from the normal duration (with PYT if any),
 // using the stacks held before the cast (working model), then applies its own step.
 function resolve(input){
  var S = NS.spells; if(!S) fail('no-data', 'spell data not loaded');
  var spell = S.get(input.spellId); if(!spell) fail('unknown-spell', 'unknown spell ' + input.spellId);
  var pct = reductionPct(input), normal = durationMs(spell.base, pct);
  var out = { spell: spell, baseSeconds: spell.base, stacks: input.pyt ? bonusStacks(input) : 0, reductionPct: pct,
   normalMs: normal, durationMs: normal, special: null, provisional: false, floorApplied: false, anchorKnown: true };
  if(input.special != null){
   var rule = S.SPECIAL_RULES[input.special];
   if(!rule) fail('unknown-special', 'unknown special rule ' + input.special);
   if(rule.spell !== spell.id) fail('special-mismatch', input.special + ' does not apply to ' + spell.id);
   if(rule.kind === 'scale') out.durationMs = normal * rule.num / rule.den;   // normal is a multiple of 10 ms, so ×6/10 stays whole
   else if(rule.kind === 'refund-floor'){
    out.floorApplied = normal - rule.refundMs < rule.floorMs;
    out.durationMs = Math.max(rule.floorMs, normal - rule.refundMs);
   }
   else fail('unknown-special', 'unknown rule kind ' + rule.kind);
   if(!Number.isSafeInteger(out.durationMs)) fail('not-integer', 'special duration is not whole ms');
   out.special = input.special;
   out.provisional = !!rule.provisional || (!!out.floorApplied && rule.floorEvidence === 'HYPOTHESIS');
   out.anchorKnown = rule.anchorEvidence ? rule.anchorEvidence === 'OWNER_TESTED' : true;
  }
  return out;
 }

 /* ---------- immutable cast snapshots ---------- */
 // Everything is captured at cast time. Later kills/assists never change a running timer.
 var seq = 0;
 function createCast(input){
  input = input || {};
  needInt(input.castMs, 'castMs', MAX_MS);
  var r = resolve(input);
  var readyMs = input.castMs + r.durationMs;
  return Object.freeze({
   id: input.id != null ? String(input.id) : 'cast-' + (++seq),
   spellId: r.spell.id,
   ownerId: input.ownerId != null ? String(input.ownerId) : 'enemy',
   castMs: input.castMs,
   pyt: !!input.pyt,
   stacks: r.stacks,
   reductionPct: r.reductionPct,
   baseSeconds: r.baseSeconds,
   normalMs: r.normalMs,
   durationMs: r.durationMs,
   readyMs: readyMs,
   special: r.special,
   provisional: r.provisional,
   uncertain: r.provisional,          // kept for round 02/03 callers
   floorApplied: r.floorApplied,      // refund-floor rules: the 40 s floor decided the result
   anchorKnown: r.anchorKnown,        // false: where the cooldown starts is not verified (ready time not taught)
   eventOrder: input.eventOrder != null ? input.eventOrder : null,
   rulesVersion: RULES_VERSION,
   dataVersion: NS.spells.PROFILE.dataVersion
  });
 }
 function remainingMs(cast, nowMs){ needInt(nowMs, 'nowMs'); return Math.max(0, cast.readyMs - nowMs); }
 function isReady(cast, nowMs){ needInt(nowMs, 'nowMs'); return nowMs >= cast.readyMs; }
 function callSeconds(cast){ return Math.floor(cast.readyMs / 1000); }
 function tacticalCall(cast){ return formatClock(cast.readyMs); }
 function exactReady(cast){ return formatExact(cast.readyMs); }
 // May this cast appear in scored training (round 04+)? Normal casts: yes. Special casts: only the
 // states Rada allowed in SPECIAL_RULES[rule].scored. Everything else is Study-only.
 function scoredEligible(cast){
  if(!cast.special) return true;
  var r = NS.spells.SPECIAL_RULES[cast.special], sc = r && r.scored;
  if(!r || !r.scoredAllowed || !sc || cast.provisional || cast.anchorKnown === false) return false;
  return cast.pyt ? sc.pytStacks.indexOf(cast.stacks) >= 0 : sc.noPyt === true;
 }
 // Estimated in-game countdown number for a remaining time (ceil to whole seconds; 0 when ready).
 function displaySeconds(remaining){ needInt(remaining, 'remainingMs'); return Math.ceil(remaining / 1000); }
 function displayAt(cast, nowMs){ return displaySeconds(remainingMs(cast, nowMs)); }
 function initialDisplay(cast){ return displaySeconds(cast.durationMs); }
 // Seconds to add to a whole-second cast for the team call.
 function tacticalOffset(cast){ return Math.floor(cast.durationMs / 1000); }
 // The three times side by side, for teaching.
 function threeTimes(cast){
  return Object.freeze({ exactMs: cast.durationMs, exact: formatDuration(cast.durationMs), display: initialDisplay(cast),
   callOffset: tacticalOffset(cast), exactReady: exactReady(cast), call: tacticalCall(cast) });
 }

 /* ---------- snapshot from an event log ---------- */
 // events: [{ id, ownerId, type: 'kill'|'assist'|'death'|'creep'|'level', atMs }]
 // Counts each event id once, only kill/assist of that owner strictly before the cast.
 // An event at the same millisecond as the cast has unknown order: ambiguous, never guessed.
 function stacksAtCast(events, ownerId, castMs){
  needInt(castMs, 'castMs');
  var seen = Object.create(null), count = 0, ambiguous = false;
  (events || []).forEach(function(e){
   if(!e || String(e.ownerId) !== String(ownerId) || STACK_EVENTS.indexOf(e.type) < 0) return;
   needInt(e.atMs, 'atMs');
   var key = e.id != null ? String(e.id) : e.type + '@' + e.atMs;
   if(seen[key]) return; seen[key] = true;
   if(e.atMs < castMs) count++;
   else if(e.atMs === castMs) ambiguous = true;
  });
  return { stacks: Math.min(PYT.maxBonus, count), rawCount: count, ambiguous: ambiguous };
 }

 /* ---------- unknown information ---------- */
 // pyt: true (known PYT, unknown stacks), null (PYT unknown), false (no PYT: exact).
 function unknownWindow(baseSeconds, castMs, pyt){
  needInt(castMs, 'castMs');
  var shortest = durationMs(baseSeconds, pyt === false ? 0 : PYT.basePct + PYT.maxBonus);
  var longest = durationMs(baseSeconds, pyt === true ? PYT.basePct : 0);
  return Object.freeze({ earliestMs: castMs + shortest, latestMs: castMs + longest, shortestMs: shortest, longestMs: longest });
 }
 // Assumes no further cast. 'down' before earliest, 'maybe' from earliest until just before latest, 'ready' at latest.
 function windowStatus(win, nowMs){
  needInt(nowMs, 'nowMs');
  if(nowMs < win.earliestMs) return 'down';
  if(nowMs < win.latestMs) return 'maybe';
  return 'ready';
 }

 /* ---------- formatting ---------- */
 function formatClock(ms){ needInt(ms, 'ms'); var s = Math.floor(ms / 1000); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); }
 function formatExact(ms){
  needInt(ms, 'ms');
  if(ms % 10 !== 0) fail('not-centiseconds', 'time is not a whole number of centiseconds');
  var cs = ms / 10, s = Math.floor(cs / 100);
  return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60) + '.' + pad2(cs % 100);
 }
 function formatDuration(ms){ needInt(ms, 'ms'); var cs = ms / 10; return Math.floor(cs / 100) + '.' + pad2(Math.floor(cs % 100)); }

 /* ---------- typed input ---------- */
 // "0434" → 04:34, "071960" → 07:19.60, "4:34", "61:05", "7:19.60". Digits only: 3/4 or 5/6 digits, with optional tens of minutes.
 // Longer minutes need a ':' (delimited editor). Seconds 00–59, hundredths 00–99.
 var MSG = {
  empty: 'กรอกเวลา เช่น 434',
  format: 'รูปแบบเวลาไม่ถูกต้อง ใช้ 434, 0434 หรือ 4:34',
  seconds: 'วินาทีต้องอยู่ระหว่าง 00–59',
  hundredths: 'เศษวินาทีต้องอยู่ระหว่าง 00–99',
  range: 'เวลานานเกินไป'
 };
 function parseClock(text){
  var t = String(text == null ? '' : text).trim();
  if(!t) return { ok: false, code: 'empty', th: MSG.empty };
  if(/^(?:\d{3}|\d{5})$/.test(t)) t = '0' + t;
  var m, mm, ss, cs = null;
  if((m = /^(\d{2})(\d{2})(\d{2})?$/.exec(t))){ mm = +m[1]; ss = +m[2]; if(m[3] != null) cs = +m[3]; }
  else if((m = /^(\d{1,3}):(\d{2})(?:[.,](\d{2}))?$/.exec(t))){ mm = +m[1]; ss = +m[2]; if(m[3] != null) cs = +m[3]; }
  else return { ok: false, code: 'format', th: MSG.format };
  if(ss > 59) return { ok: false, code: 'seconds', th: MSG.seconds };
  if(cs != null && cs > 99) return { ok: false, code: 'hundredths', th: MSG.hundredths };
  var ms = (mm * 60 + ss) * 1000 + (cs || 0) * 10;
  if(ms > MAX_MS) return { ok: false, code: 'range', th: MSG.range };
  return { ok: true, ms: ms, precision: cs == null ? 'second' : 'centisecond' };
 }
 // True when the digits typed so far can only be one complete answer (for optional auto-submit).
 function isCompleteFixedLength(text, precision){
  var t = String(text || '');
  return /^\d+$/.test(t) && t.length === (precision === 'centisecond' ? 6 : 4) && parseClock(t).ok;
 }

 /* ---------- teaching helpers ---------- */
 // Which mental shortcut applies to a whole-second cast with this base (no PYT).
 function shortcutFor(baseSeconds, castSecondOfMinute){
  needInt(castSecondOfMinute, 'second', 59);
  var d = null; (NS.spells.DURATIONS || []).forEach(function(x){ if(x.seconds === baseSeconds) d = x; });
  if(!d) fail('unknown-base', 'no shortcut for ' + baseSeconds);
  var carry = d.carryFrom != null && castSecondOfMinute >= d.carryFrom;
  return { baseSeconds: baseSeconds, carry: carry, th: carry ? d.carryTh : d.shortcutTh };
 }
 // Tactical seconds to add for whole-second casts: floor(duration). Rows 35..120, columns 0..8 stacks.
 function tacticalTable(){
  var out = {};
  NS.spells.durations.slice().sort(function(a, b){ return a - b; }).forEach(function(base){
   var row = [];
   for(var k = 0; k <= PYT.maxBonus; k++) row.push(Math.floor(durationMs(base, PYT.basePct + k) / 1000));
   out[base] = row;
  });
  return out;
 }

 NS.clock = Object.freeze({
  RULES_VERSION: RULES_VERSION, PYT: PYT, MAX_MS: MAX_MS,
  bonusStacks: bonusStacks, reductionPct: reductionPct, durationMs: durationMs, resolve: resolve,
  createCast: createCast, remainingMs: remainingMs, isReady: isReady, callSeconds: callSeconds,
  tacticalCall: tacticalCall, exactReady: exactReady, stacksAtCast: stacksAtCast,
  scoredEligible: scoredEligible, displaySeconds: displaySeconds, displayAt: displayAt, initialDisplay: initialDisplay, tacticalOffset: tacticalOffset, threeTimes: threeTimes,
  unknownWindow: unknownWindow, windowStatus: windowStatus,
  formatClock: formatClock, formatExact: formatExact, formatDuration: formatDuration,
  parseClock: parseClock, isCompleteFixedLength: isCompleteFixedLength,
  shortcutFor: shortcutFor, tacticalTable: tacticalTable
 });
})(window);
