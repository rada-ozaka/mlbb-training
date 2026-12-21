/* Radalibar EP.02 · small preference storage.
   Only keys that start with "radalibar.ep02." are ever read or written here.
   EP.01 keys (radalibar.ep01.*) and every other key are never touched.
   If the browser refuses storage (private mode, blocked, full), values are kept for this visit only. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var PREFIX = 'radalibar.ep02.';
 var memory = Object.create(null);
 var mode = 'local';
 function probe(){
  try{
   var k = PREFIX + '__probe';
   g.localStorage.setItem(k, '1');
   var ok = g.localStorage.getItem(k) === '1';
   g.localStorage.removeItem(k);
   return ok;
  }catch(e){ return false; }
 }
 if(!probe()) mode = 'session';
 function full(name){
  if(typeof name !== 'string' || !/^[a-z0-9.]{1,40}$/.test(name)) throw new Error('bad key');
  return PREFIX + name;
 }
 // A key whose last write failed (for example a full disk) is read from memory for the rest of this visit,
 // every other key is still read from localStorage. mode(): 'local' · 'partial' (some keys unsaved) · 'session'.
 var unsaved = Object.create(null);
 function getJSON(name, fallback){
  var k = full(name), raw = null;
  if(mode === 'local' && !(k in unsaved)){ try{ raw = g.localStorage.getItem(k); }catch(e){ mode = 'session'; } }
  if(mode === 'session' || (k in unsaved)) raw = (k in memory) ? memory[k] : null;
  if(raw == null) return fallback;
  try{ return JSON.parse(raw); }catch(e){ return fallback; }
 }
 function setJSON(name, value){
  var k = full(name), raw = JSON.stringify(value);
  memory[k] = raw;
  if(mode === 'local'){
   try{ g.localStorage.setItem(k, raw); delete unsaved[k]; return true; }
   catch(e){ unsaved[k] = 1; }
  }
  return false;
 }
 // Several EP.02 keys at once, all or nothing (value undefined = remove the key). On a failure the keys already
 // written are put back as they were, and the result says which key failed and whether the roll-back worked.
 // While storage is refused (session mode) the values are kept in memory and the result says sessionOnly.
 function setMany(map){
  var names = Object.keys(map), keys = names.map(full);
  if(mode === 'session'){
   names.forEach(function(n, i){ if(map[n] === undefined) delete memory[keys[i]]; else memory[keys[i]] = JSON.stringify(map[n]); });
   return { ok: true, sessionOnly: true };
  }
  var prev = {}, done = [];
  try{ keys.forEach(function(k){ prev[k] = g.localStorage.getItem(k); }); }catch(e){ return { ok: false, failed: null, rolledBack: true, error: String(e && e.name || e) }; }
  for(var i = 0; i < names.length; i++){
   var k = keys[i], v = map[names[i]];
   try{ if(v === undefined) g.localStorage.removeItem(k); else g.localStorage.setItem(k, JSON.stringify(v)); done.push(k); }
   catch(e){
    var back = true;
    done.reverse().forEach(function(d){ try{ if(prev[d] == null) g.localStorage.removeItem(d); else g.localStorage.setItem(d, prev[d]); }catch(x){ back = false; } });
    return { ok: false, failed: names[i], rolledBack: back, error: String(e && e.name || e) };
   }
  }
  names.forEach(function(n, i){ var k = keys[i]; delete unsaved[k]; if(map[n] === undefined) delete memory[k]; else memory[k] = JSON.stringify(map[n]); });
  return { ok: true };
 }
 // Removes one EP.02 key (used only by a confirmed EP.02 replace). Never touches other keys.
 function remove(name){
  var k = full(name);
  delete memory[k];
  if(mode === 'local'){ try{ g.localStorage.removeItem(k); delete unsaved[k]; return true; }catch(e){ unsaved[k] = 1; } }
  return false;
 }
 NS.storage = Object.freeze({
  PREFIX: PREFIX,
  mode: function(){ return mode === 'local' && Object.keys(unsaved).length ? 'partial' : mode; },   // 'local' · 'partial' · 'session'
  unsavedKeys: function(){ return Object.keys(unsaved).map(function(k){ return k.slice(PREFIX.length); }); },
  setMany: setMany,
  getJSON: getJSON,
  setJSON: setJSON,
  remove: remove
 });
})(window);
