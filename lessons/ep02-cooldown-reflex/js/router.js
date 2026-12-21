/* Radalibar EP.02 · hash routes. Pure functions; app.js wires them to the page.
   Routes: #lesson #study #train #stats. Old names are accepted and rewritten:
   #video (old EP.01-style name) -> #lesson, #training -> #train, #statistics -> #stats. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var VIEWS = ['lesson', 'study', 'train', 'stats'];
 var ALIASES = { video: 'lesson', lessons: 'lesson', training: 'train', statistics: 'stats', stat: 'stats' };
 var DEFAULT_VIEW = 'lesson';

 // "#Study" -> {view:'study', known:true, canonical:true}; "" -> {view:null}; "#zzz" -> {view:null, known:false}
 function parseHash(hash){
  var raw = String(hash || '').replace(/^#/, '');
  var name = raw.split(/[?&\/]/)[0];
  try{ name = decodeURIComponent(name); }catch(e){}
  name = name.trim().toLowerCase();
  if(!name) return { view: null, known: true, canonical: false, raw: raw };
  if(VIEWS.indexOf(name) >= 0) return { view: name, known: true, canonical: raw === name, raw: raw };
  if(Object.prototype.hasOwnProperty.call(ALIASES, name)) return { view: ALIASES[name], known: true, canonical: false, raw: raw };
  return { view: null, known: false, canonical: false, raw: raw };
 }

 // Which view to open when the page loads. A view in the address wins; then the last view; then Lesson.
 function initialView(hash, lastView){
  var p = parseHash(hash);
  if(p.view) return { view: p.view, rewrite: !p.canonical, unknown: null };
  var last = VIEWS.indexOf(lastView) >= 0 ? lastView : DEFAULT_VIEW;
  return { view: p.known ? last : DEFAULT_VIEW, rewrite: true, unknown: p.known ? null : p.raw };
 }

 NS.router = Object.freeze({ VIEWS: VIEWS, ALIASES: ALIASES, DEFAULT_VIEW: DEFAULT_VIEW, parseHash: parseHash, initialView: initialView });
})(window);
