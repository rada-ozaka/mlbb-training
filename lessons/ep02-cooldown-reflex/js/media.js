/* Radalibar EP.02 · media manifest and audio.
   ── HOW TO ADD MEDIA (for Rada) ──────────────────────────────────────────────
   1. Put the file at the path shown below (paths are inside assets/ at the site root).
   2. Change its `present: false` to `present: true` in this file and upload both.
   If a file marked present fails to load, the page falls back on its own
   (temporary symbol for icons, captions only for narration) and says so.
   ─────────────────────────────────────────────────────────────────────────────
   Narration order for each chapter (round 03b, temporary until Rada records):
     1. the recorded MP3 (when present: true and it loads),
     2. the browser's own Thai text-to-speech voice (th-*), if this device has one,
     3. captions only.
   Lessons never need a narration file. The TTS uses whatever Thai system voice the
   browser offers; it never picks, tunes or imitates a real person's voice.
   Audio never starts before the player presses a button. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var ASSET_BASE = '../../assets/';

 var SPELL_IDS = ['flicker', 'purify', 'retribution', 'flameshot', 'execute', 'sprint', 'revitalize', 'inspire', 'vengeance', 'petrify', 'aegis', 'arrival'];
 var CHAPTERS = ['V00', 'V01', 'V02', 'V03', 'V04', 'V05', 'V06', 'V06B', 'V07', 'V08A', 'V08B', 'V08C', 'V09', 'V10'];
 function chFile(id){ return 'ep02-ch' + id.slice(1).toLowerCase() + '.mp3'; }   // V06B → ep02-ch06b.mp3

 var MANIFEST = {
  version: 'media-1.2.0',
  // Spell icons: PNG, 256×256, transparent background, square, owner has the right to use them.
  icons: {},
  pytIcon: { path: 'ep02/icons/pull-yourself-together.png', size: '256×256 PNG', present: true },   // Rada, 2026-12-17
  // Narration: one MP3 per chapter, mono 44.1 kHz, second 0 = lesson second 0 (see docs/ep02-narration-script.md).
  narration: {},
  // Optional: short pronunciation clip per spell name, recorded by a real person.
  pronunciation: {},
  // Already in V1.3.1 (verified present).
  music: { path: 'audio/background.mp3', present: true },
  effects: {
   tick: { path: 'audio/effects/tick.mp3', present: true }, correct: { path: 'audio/effects/correct.mp3', present: true },
   wrong: { path: 'audio/effects/wrong.mp3', present: true }, scene: { path: 'audio/effects/scene.mp3', present: true },
   marker: { path: 'audio/effects/marker.mp3', present: true }
  },
  // Real-icon recognition scoring needs every icon present AND Rada's review of all 12.
  // Rada reviewed and approved all 12 Battle Spell icons and asked to enable icon-only scoring (ROUND 05, 18 Dec 2026).
  // A run still scores icon-only questions only if every icon actually loads (iconScoringEnabled checks failures).
  iconScoringConfirmedByOwner: true
 };
 SPELL_IDS.forEach(function(id){
  MANIFEST.icons[id] = { path: 'ep02/icons/' + id + '.png', size: '256×256 PNG', present: true };   // all 12 supplied by Rada, 2026-12-17
  MANIFEST.pronunciation[id] = { path: 'audio/ep02/spell-' + id + '.mp3', present: false };
 });
 CHAPTERS.forEach(function(id){ MANIFEST.narration[id] = { path: 'audio/ep02/' + chFile(id), present: false }; });

 var failed = Object.create(null);   // url -> true once it failed to load this visit
 function url(entry){ return entry && entry.present ? ASSET_BASE + entry.path : null; }
 function iconUrl(id){ var u = url(MANIFEST.icons[id]); return u && !failed[u] ? u : null; }
 function pytIconUrl(){ var u = url(MANIFEST.pytIcon); return u && !failed[u] ? u : null; }
 function markFailed(u){ if(u) failed[u] = true; }
 function iconScoringEnabled(){
  return MANIFEST.iconScoringConfirmedByOwner === true && SPELL_IDS.every(function(id){ return MANIFEST.icons[id].present && !failed[url(MANIFEST.icons[id])]; });
 }

 /* ---------- audio ---------- */
 var DEFAULT_PREFS = { narration: 1, music: 0.15, effects: 0.4, muted: false, captions: true, rate: 1, tts: true };
 function loadPrefs(){
  var p = NS.storage ? NS.storage.getJSON('audio', null) : null, out = {};
  Object.keys(DEFAULT_PREFS).forEach(function(k){ out[k] = DEFAULT_PREFS[k]; });
  if(p && typeof p === 'object'){
   ['narration', 'music', 'effects'].forEach(function(k){ if(typeof p[k] === 'number' && isFinite(p[k])) out[k] = Math.min(1, Math.max(0, p[k])); });
   if(typeof p.muted === 'boolean') out.muted = p.muted;
   if(typeof p.captions === 'boolean') out.captions = p.captions;
   if(typeof p.tts === 'boolean') out.tts = p.tts;
   if([0.75, 1, 1.25, 1.5].indexOf(p.rate) >= 0) out.rate = p.rate;
  }
  return out;
 }
 var prefs = loadPrefs(), listeners = [];
 var unlocked = false;               // becomes true on the first press of a play/answer button
 var musicEl = null, effectEls = Object.create(null);

 function setPrefs(patch){
  Object.keys(patch).forEach(function(k){ prefs[k] = patch[k]; });
  if(NS.storage) NS.storage.setJSON('audio', prefs);
  if(musicEl) musicEl.volume = prefs.muted ? 0 : prefs.music;
  if(prefs.muted || !prefs.tts || prefs.narration <= 0) cancelSpeech();
  listeners.slice().forEach(function(f){ try{ f(prefs); }catch(e){} });
 }
 function onPrefs(f){ listeners.push(f); return function(){ listeners = listeners.filter(function(x){ return x !== f; }); }; }
 function unlock(){ unlocked = true; }
 function safePlay(el){ try{ var p = el.play(); if(p && p.catch) p.catch(function(){}); }catch(e){} }

 function effect(name){
  if(!unlocked || prefs.muted || prefs.effects <= 0) return;
  var u = url(MANIFEST.effects[name]); if(!u || failed[u]) return;
  try{
   var el = effectEls[name];
   if(!el){ el = effectEls[name] = new Audio(u); el.preload = 'auto'; el.addEventListener('error', function(){ markFailed(u); }); }
   el.volume = prefs.effects; el.currentTime = 0; safePlay(el);
  }catch(e){}
 }
 function music(on){
  try{
   if(!on){ if(musicEl) musicEl.pause(); return; }
   if(!unlocked || prefs.muted || prefs.music <= 0) return;
   var u = url(MANIFEST.music); if(!u || failed[u]) return;
   if(!musicEl){ musicEl = new Audio(u); musicEl.loop = true; musicEl.addEventListener('error', function(){ markFailed(u); }); }
   musicEl.volume = prefs.music; safePlay(musicEl);
  }catch(e){}
 }

 // Narration track for one chapter. Returns null when the file is not in the manifest.
 // onState('ready'|'failed') tells the player; it never throws into rendering.
 function narration(chapterId, onState){
  var u = url(MANIFEST.narration[chapterId]);
  if(!u || failed[u]) return null;
  var el; try{ el = new Audio(); }catch(e){ return null; }
  var dead = false;
  el.preload = 'auto';
  function err(){ if(dead) return; markFailed(u); onState && onState('failed'); }
  function ok(){ if(!dead) onState && onState('ready'); }
  el.addEventListener('error', err); el.addEventListener('canplay', ok);
  el.src = u;
  return {
   play: function(t, rate){ if(dead || failed[u] || !unlocked) return; try{ el.playbackRate = rate || 1; if(Math.abs(el.currentTime - t) > 0.25) el.currentTime = t; el.volume = prefs.muted ? 0 : prefs.narration; safePlay(el); }catch(e){} },
   pause: function(){ try{ el.pause(); }catch(e){} },
   seek: function(t){ try{ el.currentTime = t; }catch(e){} },
   drift: function(t){ try{ return el.paused ? 0 : el.currentTime - t; }catch(e){ return 0; } },
   destroy: function(){ dead = true; try{ el.pause(); el.removeAttribute('src'); el.load(); }catch(e){} el.removeEventListener('error', err); el.removeEventListener('canplay', ok); }
  };
 }
 /* ---------- browser Thai text-to-speech (temporary narration) ---------- */
 function synth(){ try{ return g.speechSynthesis && typeof g.SpeechSynthesisUtterance === 'function' ? g.speechSynthesis : null; }catch(e){ return null; } }
 function isThai(v){ return !!(v && typeof v.lang === 'string' && /^th([-_]|$)/i.test(v.lang)); }
 // The browser's first Thai voice, preferring one that runs on the device. null when there is none (yet).
 function thaiVoice(){
  var s = synth(); if(!s) return null;
  var list = []; try{ list = s.getVoices() || []; }catch(e){}
  var th = Array.prototype.filter.call(list, isThai);
  return th.filter(function(v){ return v.localService; })[0] || th[0] || null;
 }
 var ttsBroken = false;   // a Thai voice failed to speak this visit → captions only
 // Calls back once with the voice or null. Voices may arrive late, so wait up to `waitMs`.
 function findThaiVoice(cb, waitMs){
  var s = synth(); if(!s || ttsBroken){ cb(null); return function(){}; }
  var v = thaiVoice(); if(v){ cb(v); return function(){}; }
  var done = false, timer = 0;
  function finish(x){ if(done) return; done = true; clearTimeout(timer); try{ s.removeEventListener('voiceschanged', check); }catch(e){} cb(x); }
  function check(){ var x = thaiVoice(); if(x) finish(x); }
  try{ s.addEventListener('voiceschanged', check); }catch(e){}
  timer = setTimeout(function(){ finish(thaiVoice()); }, waitMs == null ? 1500 : waitMs);
  return function(){ done = true; clearTimeout(timer); try{ s.removeEventListener('voiceschanged', check); }catch(e){} };
 }
 function cancelSpeech(){ var s = synth(); if(s) try{ s.cancel(); }catch(e){} }

 // Speech track for one lesson: speaks each beat's line when the lesson clock reaches the beat,
 // so the voice follows the same timeline as the captions. A new beat cuts off a line that
 // runs long. Same shape as the MP3 track, plus tick(prev, next) and hold().
 function speech(lesson, voice, onState){
  var s = synth(); if(!s || !voice || !lesson) return null;
  var dead = false, rate = 1, current = null;
  function say(text){
   if(dead || !unlocked || prefs.muted || prefs.narration <= 0 || !prefs.tts || ttsBroken) return;
   s.cancel();
   var u = new g.SpeechSynthesisUtterance(text);
   u.voice = voice; u.lang = voice.lang || 'th-TH';
   u.rate = rate; u.pitch = 1; u.volume = prefs.narration;
   u.onerror = function(e){
    var code = e && e.error;
    if(dead || code === 'interrupted' || code === 'canceled') return;
    ttsBroken = true; onState && onState('ttsfailed');
   };
   current = u;
   try{ s.speak(u); }catch(e){ ttsBroken = true; onState && onState('ttsfailed'); }
  }
  function beatStartingNear(t){
   for(var i = 0; i < lesson.beats.length; i++){ var b = lesson.beats[i]; if(t >= b.t - 0.05 && t < b.t + 0.6) return b; }
   return null;
  }
  return {
   kind: 'tts',
   play: function(t, r){ rate = r || 1; if(dead) return; var b = beatStartingNear(t); if(b) say(b.say); else if(s.paused) try{ s.resume(); }catch(e){} },
   tick: function(prev, next){
    if(dead) return;
    for(var i = 0; i < lesson.beats.length; i++){ var b = lesson.beats[i]; if(b.t > prev && b.t <= next){ say(b.say); return; } }
   },
   hold: function(){},                                   // checkpoint: let the question line finish
   pause: function(){ if(current) cancelSpeech(); current = null; },
   seek: function(){ if(current) cancelSpeech(); current = null; },
   drift: function(){ return 0; },
   destroy: function(){ dead = true; if(current) cancelSpeech(); current = null; }
  };
 }

 // ROUND 07 · M08: speaks one line with the given Thai voice. Returns false (nothing spoken) when speech is
 // unavailable, muted or broken this visit, so the caller can fall back to text.
 function sayLine(text, voice, onEnd, onFail){
  var s = synth(); if(!s || !voice || ttsBroken || prefs.muted || prefs.narration <= 0) return false;
  try{
   s.cancel();
   var u = new g.SpeechSynthesisUtterance(text);
   u.voice = voice; u.lang = voice.lang || 'th-TH'; u.rate = 1; u.pitch = 1; u.volume = prefs.narration;
   u.onend = function(){ onEnd && onEnd(); };
   u.onerror = function(e){ var code = e && e.error; if(code === 'interrupted' || code === 'canceled') return; ttsBroken = true; onFail && onFail(); };
   s.speak(u); return true;
  }catch(e){ ttsBroken = true; return false; }
 }

 function stopAll(){ music(false); Object.keys(effectEls).forEach(function(k){ try{ effectEls[k].pause(); }catch(e){} }); cancelSpeech(); }

 NS.media = Object.freeze({
  ASSET_BASE: ASSET_BASE, MANIFEST: MANIFEST, SPELL_IDS: SPELL_IDS, CHAPTERS: CHAPTERS, chFile: chFile,
  url: url, iconUrl: iconUrl, pytIconUrl: pytIconUrl, markFailed: markFailed, iconScoringEnabled: iconScoringEnabled,
  speechSupported: function(){ return !!synth(); }, findThaiVoice: findThaiVoice, speech: speech, sayLine: sayLine, cancelSpeech: cancelSpeech,
  prefs: function(){ return prefs; }, setPrefs: setPrefs, onPrefs: onPrefs, unlock: unlock,
  effect: effect, music: music, narration: narration, stopAll: stopAll,
  hasFailed: function(u){ return !!failed[u]; }
 });
})(window);
