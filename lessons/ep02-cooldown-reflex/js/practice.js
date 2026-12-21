/* Radalibar EP.02 · practice settings (spec section 07 quick start defaults and filters).
   Round 03 stored the first fields; round 04 adds the drill choice and filters. Old saved settings
   still load: unknown or missing fields fall back to the defaults, nothing else is touched. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var QUICK = ['R01', 'C01', 'C04', 'C05'];   // ROUND 08b: C03 retired (owner playtest); C04/C05 stay as beginner steps
 var DEFAULTS = Object.freeze({ spellSet: 'core', focusSpell: null, pyt: 'off', answer: 'tactical', input: 'choices', count: 10, fromLesson: null, source: 'default',
  // round 04
  drills: Object.freeze(QUICK.slice()), mode: 'normal', special: 'off', snapshot: 'off', weights: 'priority', timer: 0, feedback: 'full', hideName: false, favs: Object.freeze([]),
  // ROUND 07: S06 may show the EP.01 bush codes (LM RM LM2 RM2); off = spell timing only
  ep01Cue: 'on',
  // ROUND 08b · Training hub: Time Reflex spell choice (all = random from 12 · core · list) and memory level
  rxSet: 'all', spellList: Object.freeze([]), rxPyt: 'off', memLevel: 'auto' });
 var CHOICES = Object.freeze({
  spellSet: ['core', 'all', 'g120', 'g90', 'g75', 'g50', 'g35', 'one'],
  pyt: ['off', 'on', 'mixed'], answer: ['tactical', 'exact'], input: ['choices', 'keypad'], count: [10, 20, 30, 50, 0],   // 0 = endless
  mode: ['normal', 'guided'], special: ['off', 'on'], snapshot: ['off', 'on'], weights: ['priority', 'balanced', 'weak'], timer: [0, 20, 10], feedback: ['full', 'brief'], ep01Cue: ['on', 'off'],
  rxSet: ['all', 'core', 'list'], rxPyt: ['off', 'on', 'mixed'], memLevel: ['auto', 'easy', 'normal', 'hard']
 });
 function drillIds(){ return NS.questions ? NS.questions.DRILL_IDS : ['R01','R02','R03','R04','R05','R06','R07','C01','C02','C03','C04','C05','C06','C07','C08','C09']; }
 function active(id){ return !NS.questions || NS.questions.isActive(id); }
 // Retired drills (ROUND 08b) are dropped from saved lists; their history stays in Statistics.
 function cleanList(v){ var ids = drillIds(); return Array.isArray(v) ? ids.filter(function(id){ return v.indexOf(id) >= 0 && active(id); }) : null; }
 function clean(p){
  var o = {}; Object.keys(DEFAULTS).forEach(function(k){ o[k] = Array.isArray(DEFAULTS[k]) ? DEFAULTS[k].slice() : DEFAULTS[k]; });
  if(!p || typeof p !== 'object') return o;
  Object.keys(CHOICES).forEach(function(k){ if(CHOICES[k].indexOf(p[k]) >= 0) o[k] = p[k]; });
  if(typeof p.focusSpell === 'string' && NS.spells && NS.spells.get(p.focusSpell)) o.focusSpell = p.focusSpell;
  if(typeof p.fromLesson === 'string' && /^V\d{2}[A-C]?$/.test(p.fromLesson)) o.fromLesson = p.fromLesson;
  if(typeof p.source === 'string' && /^[a-z]{1,12}$/.test(p.source)) o.source = p.source;
  if(o.spellSet === 'one' && !o.focusSpell) o.spellSet = 'core';
  var d = cleanList(p.drills); if(d && d.length) o.drills = d;
  var f = cleanList(p.favs); if(f) o.favs = f;
  if(typeof p.hideName === 'boolean') o.hideName = p.hideName;
  if(Array.isArray(p.spellList) && NS.spells) o.spellList = NS.spells.list.map(function(s){ return s.id; }).filter(function(id){ return p.spellList.indexOf(id) >= 0; });
  if(o.rxSet === 'list' && !o.spellList.length) o.rxSet = 'all';
  return o;
 }
 function load(){ return clean(NS.storage.getJSON('practice', null)); }
 function save(p){ var c = clean(p); NS.storage.setJSON('practice', c); return c; }

 // Which drills a lesson leads to (lesson end card → Training).
 var LESSON_DRILLS = Object.freeze({
  // ROUND 08b: C03 (retired) replaced by C04 in V04 and V06B (same lesson goal: reading the call from the cast)
  V00: ['C04', 'C05'], V01: ['R01', 'C01', 'C04'], V02: ['R01', 'C01', 'C04'], V03: ['R01', 'C01', 'C04'], V04: ['C01', 'C04', 'C09'],
  V05: ['R04', 'R05', 'R06'], V06: ['R02', 'R03', 'R01'], V06B: ['C01', 'C04'], V07: ['C06', 'R07'], V08A: ['C07', 'R07'],
  V08B: ['C01', 'C06'], V08C: ['S05', 'C06', 'C08'], V09: ['C01', 'C08'], V10: ['C09', 'M02', 'M03', 'S08'],
  // ROUND 07: chapter 10 stages (10.3 is the final examination, js/challenge.js finalPlan)
  V10A: ['C09', 'M02', 'M03'], V10B: ['S01', 'S02', 'S03', 'S05', 'S08']
 });
 var LESSON_SPELL = { V01: 'flicker', V02: 'purify', V03: 'retribution' };
 // Called from Study cards and lesson end cards.
 function preset(patch){
  var p = load();
  if(patch.focusSpell){ p.focusSpell = patch.focusSpell; p.spellSet = 'one'; p.source = 'study'; p.drills = ['R01', 'C01', 'C04']; }
  if(patch.fromLesson){ p.fromLesson = patch.fromLesson; p.source = 'lesson';
   if(/^V0[78]|^V09/.test(patch.fromLesson)) p.pyt = 'on';
   if(/^V10/.test(patch.fromLesson)){ p.pyt = 'mixed'; p.spellSet = 'all'; }
   if(patch.fromLesson === 'V09'){ p.answer = 'exact'; p.snapshot = 'on'; }
   if(patch.fromLesson === 'V06B'){ p.special = 'on'; p.spellSet = 'all'; }
   if(LESSON_SPELL[patch.fromLesson]){ p.focusSpell = LESSON_SPELL[patch.fromLesson]; p.spellSet = 'one'; }
   else if(patch.fromLesson === 'V05') p.spellSet = 'g75';
   else if(/^V0[0-4]$/.test(patch.fromLesson)) p.spellSet = 'core';
   if(LESSON_DRILLS[patch.fromLesson]) p.drills = LESSON_DRILLS[patch.fromLesson].slice();
  }
  return save(p);
 }
 // The Core Quick Start (spec section 07): core spells, PYT off, tactical, four choices, ten questions.
 // ROUND 08b: returns the set only; the player's saved settings are never overwritten.
 function quickStart(){
  var p = clean(load());
  ['spellSet', 'pyt', 'answer', 'input', 'count', 'mode', 'special', 'snapshot', 'weights', 'timer', 'feedback', 'hideName'].forEach(function(k){ p[k] = DEFAULTS[k]; });
  p.focusSpell = null; p.drills = QUICK.slice(); p.source = 'quick'; p.fromLesson = null; p.gen = 2;
  return p;
 }
 /* ROUND 08b · the four skill categories of the Training hub plus the casual distraction challenge. Each returns a
    session config built from the player's general settings (count, answer style, input, timer, feedback) and never
    saves anything. All use gen-2.0.0 (cfg.gen = 2). */
 var CATEGORY = Object.freeze({
  recognition: Object.freeze(['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07']),
  reflex: Object.freeze(['C01', 'C01', 'C01', 'C06']),           // C06 appears now and then as a support exercise
  hard: Object.freeze(['C01', 'C08', 'C09', 'S01', 'S02', 'S03', 'S05', 'S08']),
  fun: Object.freeze(['C01', 'C06', 'C07'])
 });
 // Memory: easy = one target, long exposure · normal = two targets, K/D/A · hard = many targets, interruption, short exposure
 var MEMORY = Object.freeze({
  easy: Object.freeze({ drills: Object.freeze(['M01', 'C07', 'M01', 'M05']), pyt: 'off' }),
  normal: Object.freeze({ drills: Object.freeze(['M02', 'M05', 'M06', 'M01']), pyt: 'mixed' }),
  hard: Object.freeze({ drills: Object.freeze(['M03', 'M04', 'M06', 'M02']), pyt: 'mixed' })
 });
 function base(p){ return Object.assign({}, p, { gen: 2, focusSpell: null, fromLesson: null, special: 'off', snapshot: 'off', hideName: false, mode: p.mode === 'guided' ? 'guided' : 'normal' }); }
 // ROUND 08c · one Memory item by its position. n = the set length; n = 0 = unlimited ("ไม่จำกัด"): the automatic
 // ladder then climbs easy → normal → hard (ENDLESS_RAMP) and stays on hard until the player leaves. Items are made one
 // at a time while the set runs (Session asks for the next one), so an unlimited set never prepares a long list.
 var ENDLESS_RAMP = Object.freeze([4, 8]);
 function memoryItem(level, i, n){
  var lv = level === 'easy' || level === 'normal' || level === 'hard' ? level
   : n ? (i < Math.ceil(n / 3) ? 'easy' : i < Math.ceil(2 * n / 3) ? 'normal' : 'hard')
   : i < ENDLESS_RAMP[0] ? 'easy' : i < ENDLESS_RAMP[1] ? 'normal' : 'hard';
  var m = MEMORY[lv], d = m.drills[i % m.drills.length];
  return { drill: d, why: 'level-' + lv, cfg: { memLevel: lv, pyt: d === 'C07' || d === 'M05' || d === 'M06' ? 'on' : m.pyt } };
 }
 function memoryPlan(level, count){
  var n = count || 12, out = [];
  for(var i = 0; i < n; i++) out.push(memoryItem(level, i, n));
  return out;
 }
 function category(id, over){
  var p = base(Object.assign(load(), over || {}));
  if(id === 'quick') return quickStart();
  if(id === 'recognition') return Object.assign(p, { drills: CATEGORY.recognition.slice(), spellSet: 'all', pyt: 'off', source: 'recognition' });
  if(id === 'reflex') return Object.assign(p, { drills: p.rxPyt === 'off' ? ['C01'] : CATEGORY.reflex.slice(),   // C06 always has PYT: only with PYT on/mixed
   spellSet: p.rxSet === 'list' && p.spellList.length ? 'list' : p.rxSet === 'core' ? 'core' : 'all', pyt: p.rxPyt, source: 'reflex' });
  if(id === 'hard') return Object.assign(p, { drills: CATEGORY.hard.slice(), spellSet: 'all', pyt: 'mixed', source: 'hard' });
  if(id === 'fun') return Object.assign(p, { drills: CATEGORY.fun.slice(), spellSet: 'core', pyt: 'on', distract: true, count: 20, timer: 0, input: 'choices', answer: 'tactical', source: 'fun' });
  if(id === 'memory'){
   var lvl = p.memLevel || 'auto';
   // ROUND 08c: count 0 (unlimited) = a continuous set. Only the first item is prepared here; Session adds the next
   // one each time (memoryItem), and the set ends when the player taps "จบ".
   if(!p.count) return Object.assign(p, { drills: ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'C07'], plan: [memoryItem(lvl, 0, 0)], endless: true, memLevel: lvl, count: 0, noRepeat: true, spellSet: 'all', source: 'memory' });
   var plan = memoryPlan(lvl, p.count); return Object.assign(p, { drills: plan.map(function(x){ return x.drill; }).filter(function(d, i, a){ return a.indexOf(d) === i; }), plan: plan, count: plan.length, noRepeat: true, spellSet: 'all', source: 'memory' }); }
  return null;
 }

 // Weak areas: a small per-spell miss tally kept on this device (radalibar.ep02.weak). Not statistics.
 function loadWeak(){ var w = NS.storage.getJSON('weak', null), o = {}; if(w && typeof w === 'object') Object.keys(w).forEach(function(k){ if(NS.spells && NS.spells.get(k) && Number.isInteger(w[k]) && w[k] > 0) o[k] = Math.min(9, w[k]); }); return o; }
 function noteResult(spellIds, correct){
  if(!spellIds || !spellIds.length) return;
  var w = loadWeak();
  spellIds.forEach(function(id){ if(!NS.spells.get(id)) return; w[id] = Math.max(0, Math.min(9, (w[id] || 0) + (correct ? -1 : 1))); if(!w[id]) delete w[id]; });
  NS.storage.setJSON('weak', w);
 }
 NS.practice = Object.freeze({ DEFAULTS: DEFAULTS, CHOICES: CHOICES, QUICK: Object.freeze(QUICK), LESSON_DRILLS: LESSON_DRILLS,
  load: load, save: save, preset: preset, clean: clean, quickStart: quickStart, loadWeak: loadWeak, noteResult: noteResult,
  CATEGORY: CATEGORY, MEMORY: MEMORY, category: category, memoryPlan: memoryPlan, memoryItem: memoryItem, ENDLESS_RAMP: ENDLESS_RAMP });
})(window);
