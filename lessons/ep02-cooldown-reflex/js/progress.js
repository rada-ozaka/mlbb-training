/* Radalibar EP.02 · progress, history and backup (spec V2.0 section 09) · prog-1.2.0 (ROUND 07; 06b rules unchanged)
   ROUND 07: two more kinds, 'friend' (H04 first attempts) and 'daily' (H05 first attempts); replays of either are
   stored as 'practice' with source 'replay'. Two more local keys: 'challenges' (first-attempt registry, own nickname)
   and 'final' (best final examination). Backup format 1 is unchanged; files from rounds 06/06b import as before.
   Where things live
   - localStorage (js/storage.js, keys radalibar.ep02.*): small preferences and indexes (settings, best scores,
     chapter stars, the rolling mastery window, the weak-spell tally).
   - IndexedDB database "radalibar-ep02" (this file): runs, attempts, review schedule, schema meta, automatic backups.
   Rules
   - EP.02 only. Nothing here reads or writes any other database or any key outside radalibar.ep02.*.
   - Every run and attempt has an immutable id. Imports merge by id; same id with different content = collision,
     the existing record is kept and the collision is reported.
   - Retention limits (owner decision, round 06b): 3,000 runs · 30,000 attempts · 2,000 reviews · 3 automatic backups.
     A merge that would pass a limit is previewed first and needs an explicit confirmation of how many of the
     oldest records go; whole runs go with their attempts (no orphans); migrated records and the runs that hold a
     personal best or chapter stars are never removed.
   - A backup is written before a migration, a replace, a restore and before a retry that replays a replace.
     It is written in the same IndexedDB transaction as the change, so if either fails nothing changes.
   - If IndexedDB is refused, full or broken, records are kept in memory for this visit ("session-only") and every
     change is kept in a journal. "Retry" replays the journal on top of what is really stored (never a blind
     overwrite): new ids are added, existing ids are kept, review progress is re-applied to the stored schedule.
   - localStorage changes that belong to one action (merge, replace, restore) are written all-or-nothing. If they
     fail, the page says exactly what was and was not saved and offers retry or undo from the backup.
   - Practice, assisted, exam, competitive and warm-up results are stored with their kind, preset key and versions,
     and are never mixed or compared across scoring versions. Warm-up never feeds bests, mastery, weak areas or reviews.
   - Sizes are measured in UTF-8 bytes. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var VERSION = 'prog-1.2.0', DB_NAME = 'radalibar-ep02', DB_VERSION = 1, SCHEMA = 1;
 var FORMAT = 'radalibar-ep02-backup', FORMAT_VERSION = 1;
 var DATA = ['runs', 'attempts', 'reviews'], ALL = ['runs', 'attempts', 'reviews', 'meta', 'backups'];
 // importBytes: the largest file the app itself can produce at full retention is far below this (see STORAGE-SCHEMA.md §5);
 // the cap is what any file that passes the field rules can reach at the record limits, rounded up.
 var LIMITS = Object.freeze({ runs: 3000, attempts: 30000, reviews: 2000, backups: 3, importBytes: 64 * 1024 * 1024, localBytes: 192 * 1024 });
 var LOCAL_KEYS = Object.freeze(['prefs', 'audio', 'lessons', 'lastlesson', 'practice', 'weak', 'mastery', 'best', 'chapters', 'challenges', 'final']);
 var KINDS = Object.freeze(['practice', 'assisted', 'exam', 'ranked', 'challenge', 'warmup', 'friend', 'daily']);
 var KIND_TH = Object.freeze({ practice: 'ฝึก', assisted: 'ฝึกแบบมีตัวช่วย', exam: 'ทดสอบความชำนาญ', ranked: 'ท้าทายมีแรงก์', challenge: 'ท้าทาย', warmup: 'อุ่นเครื่อง', friend: 'ท้าเพื่อน', daily: 'ท้าทายรายวัน' });
 var TAGS = Object.freeze(['timeout', 'carry', 'emblem', 'round', 'group', 'stack', 'other']);
 var FOCUS_OK = Object.freeze(['R01', 'R06', 'C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C08', 'C09']);   // drills that honour one focus spell
 var REVIEW_DAYS = Object.freeze([1, 3, 7]);   // after the first success following a miss: due again in 1, 3, 7 days
 // Owner decision (round 06b): the latest 20 eligible attempts per skill; weak = ≥5 and <80 %; mastered = ≥10 and ≥90 %.
 var SKILL = Object.freeze({ window: 20, weakMin: 5, weakBelow: 0.8, masteredMin: 10, masteredAt: 0.9 });
 var LEARN = Object.freeze(['practice', 'exam', 'ranked', 'challenge', 'friend', 'daily']);   // assisted and warm-up never count
 var MAX_T = 4102444800000;                   // 2100-01-01, upper bound for timestamps

 /* ---------- small helpers ---------- */
 function rid(prefix){
  var s = '';
  try{ var a = new Uint32Array(2); g.crypto.getRandomValues(a); s = a[0].toString(36) + a[1].toString(36); }
  catch(e){ s = Math.floor(Math.random() * 1e12).toString(36) + Math.floor(Math.random() * 1e12).toString(36); }
  return prefix + Date.now().toString(36) + '-' + s.slice(0, 10);
 }
 function pad(n){ return (n < 10 ? '0' : '') + n; }
 // Reviews use the device's own calendar day, computed from absolute timestamps each time (owner decision 06b).
 function dayKey(ms){ var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
 function addDays(day, n){ var p = day.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2] + n, 12); return dayKey(d.getTime()); }
 function tzOffset(ms){ try{ return -new Date(ms).getTimezoneOffset(); }catch(e){ return null; } }   // minutes east of UTC, for the record only
 function vals(o){ return Object.keys(o).map(function(k){ return o[k]; }); }
 function canon(v){
  if(Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if(v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function(k){ return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
 }
 // UTF-8 length of a JS string without building a copy (surrogate pairs = 4 bytes, lone surrogates = 3 like TextEncoder).
 function utf8Bytes(s){
  var n = 0, i, c, d;
  for(i = 0; i < s.length; i++){
   c = s.charCodeAt(i);
   if(c < 0x80) n += 1; else if(c < 0x800) n += 2;
   else if(c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length && (d = s.charCodeAt(i + 1)) >= 0xDC00 && d <= 0xDFFF){ n += 4; i++; }
   else n += 3;
  }
  return n;
 }
 function mb(n){ return (n / 1048576).toFixed(2) + ' MB'; }
 function versions(){ var V = NS.VERSION || {}; return { site: V.site || '', scoring: V.scoring || '', generator: V.generator || '', rules: V.rules || '', progress: VERSION }; }
 function errName(e){ return String(e && (e.name || e.message) || e).slice(0, 80); }
 function isQuota(e){ return !!e && (e.name === 'QuotaExceededError' || e.code === 22 || /quota/i.test(String(e.message || ''))); }

 /* ---------- state ---------- */
 var cache = { runs: {}, attempts: {}, reviews: {} };
 var bkMeta = {}, sessionBackups = {};      // backup list (metadata only; data stays in IndexedDB) · backups made while session-only
 var st = { mode: 'loading', reason: null, error: null, migration: null, ready: false, loadedFromDb: false };
 var journal = [], unsavedActions = 0;       // changes not yet in IndexedDB (session-only), replayed by retry()
 var pendingLocal = null;                    // localStorage part of an action that could not be written
 var db = null, subs = [], chan = null, tab = rid('t'), readyP = null, pending = null, gen = 0, queue = Promise.resolve();
 function status(){
  return { mode: st.mode, reason: st.reason, error: st.error, unsaved: unsavedActions, migration: st.migration, ready: st.ready, loadedFromDb: st.loadedFromDb,
   local: NS.storage ? NS.storage.mode() : 'session', localUnsaved: NS.storage && NS.storage.unsavedKeys ? NS.storage.unsavedKeys() : [],
   pendingLocal: pendingLocal ? { reason: pendingLocal.reason, keys: Object.keys(pendingLocal.map), backup: pendingLocal.backup || null } : null };
 }
 function emit(){ subs.slice().forEach(function(f){ try{ f(status()); }catch(e){} }); }
 function subscribe(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; }
 function fall(reason, e){ if(db){ try{ db.close(); }catch(x){} } db = null; st.mode = 'session'; st.reason = reason; st.error = e ? errName(e) : null; }
 // One change at a time in this tab, and one at a time across tabs where the browser offers Web Locks.
 function locked(fn){
  var run = function(){
   try{ if(g.navigator && g.navigator.locks && typeof g.navigator.locks.request === 'function') return g.navigator.locks.request('radalibar.ep02.write', function(){ return fn(); }); }catch(e){}
   return fn();
  };
  var p = queue.then(run, run); queue = p.then(function(){}, function(){}); return p;
 }

 /* ---------- IndexedDB ---------- */
 function openDb(){
  return new Promise(function(res, rej){
   var idb;
   try{ idb = g.indexedDB; }catch(e){ return rej({ reason: 'denied', e: e }); }
   if(!idb || typeof idb.open !== 'function') return rej({ reason: 'unavailable' });
   var done = false, t = setTimeout(function(){ if(!done){ done = true; rej({ reason: 'timeout' }); } }, 5000);
   var rq;
   try{ rq = idb.open(DB_NAME, DB_VERSION); }catch(e){ clearTimeout(t); return rej({ reason: 'denied', e: e }); }
   rq.onupgradeneeded = function(){
    var d = rq.result;
    if(!d.objectStoreNames.contains('runs')) d.createObjectStore('runs', { keyPath: 'id' }).createIndex('at', 'at');
    if(!d.objectStoreNames.contains('attempts')){ var a = d.createObjectStore('attempts', { keyPath: 'id' }); a.createIndex('runId', 'runId'); a.createIndex('at', 'at'); }
    if(!d.objectStoreNames.contains('reviews')) d.createObjectStore('reviews', { keyPath: 'key' });
    if(!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'key' });
    if(!d.objectStoreNames.contains('backups')) d.createObjectStore('backups', { keyPath: 'id' });
   };
   rq.onsuccess = function(){
    clearTimeout(t); var d = rq.result;
    if(done){ try{ d.close(); }catch(e){} return; }
    done = true;
    d.onversionchange = function(){ try{ d.close(); }catch(e){} if(db === d) db = null; };   // another tab upgrades: step aside
    res(d);
   };
   rq.onerror = function(){ clearTimeout(t); if(!done){ done = true; rej({ reason: isQuota(rq.error) ? 'quota' : 'denied', e: rq.error }); } };
  });
 }
 function idOf(store, r){ return store === 'reviews' || store === 'meta' ? r.key : r.id; }
 function backupId(at, reason){ return 'b-' + at.toString(36) + '-' + reason; }
 function metaFromId(id){ var m = /^b-([0-9a-z]+)-([a-z]+)$/.exec(id); return { id: id, at: m ? parseInt(m[1], 36) : 0, reason: m ? m[2] : 'backup', runs: null, attempts: null, bytes: null }; }
 function backupRecord(reason, data){
  var at = Date.now(), b = { id: backupId(at, reason), at: at, reason: reason, data: data };
  var text = JSON.stringify(data);
  return { record: b, meta: { key: 'bk:' + b.id, id: b.id, at: at, reason: reason, runs: data.runs.length, attempts: data.attempts.length, reviews: data.reviews.length, bytes: utf8Bytes(text) } };
 }
 function backupData(runs, attempts, reviews, local){ return { format: FORMAT, formatVersion: FORMAT_VERSION, exportedAt: Date.now(), app: versions(), note: 'Radalibar EP.02 only. EP.01 data is not included.', local: local, runs: runs, attempts: attempts, reviews: reviews }; }

 /* Operations, applied strictly in order inside ONE transaction (each step waits for its own reads):
    { put: { store: [records] } }        overwrite
    { putNew: { store: [records] } }     add only if the id is not stored; a different stored record is kept (conflict)
    { del: { store: [ids] } }            delete
    { clear: [stores] }                  empty these stores
    { rmw: [{ store, key, fn }] }        read the stored record, write fn(stored) (used for the review schedule)
    { backupDb: { reason, local } }      back up what is stored right now (and keep only the newest LIMITS.backups) */
 function runOps(t, list, out){
  var i = 0;
  function next(){ if(i < list.length) step(list[i++], next); }
  function step(op, cb){
   var pending = 0, fired = false;
   function done(){ if(!fired && pending === 0){ fired = true; cb(); } }
   // an error inside a callback aborts the whole transaction (nothing is written) and is reported, not thrown
   function req(rq, f){ pending++; rq.onsuccess = function(){ if(f){ try{ f(rq.result); }catch(e){ out.error = out.error || e; try{ t.abort(); }catch(x){} return; } } pending--; done(); }; }
   (op.clear || []).forEach(function(s){ req(t.objectStore(s).clear()); });
   Object.keys(op.del || {}).forEach(function(s){ var os = t.objectStore(s); op.del[s].forEach(function(id){ req(os.delete(id)); }); });
   Object.keys(op.put || {}).forEach(function(s){ var os = t.objectStore(s); op.put[s].forEach(function(r){ req(os.put(r)); }); });
   Object.keys(op.putNew || {}).forEach(function(s){ var os = t.objectStore(s); op.putNew[s].forEach(function(r){
    req(os.get(idOf(s, r)), function(cur){
     if(!cur){ req(os.put(r)); out.added[s] = (out.added[s] || 0) + 1; }
     else if(canon(cur) === canon(r)) out.same++;
     else { out.conflicts++; if(out.conflictIds.length < 20) out.conflictIds.push(idOf(s, r)); }
    });
   }); });
   (op.rmw || []).forEach(function(u){ var os = t.objectStore(u.store);
    req(os.get(u.key), function(cur){ var nv = u.fn(cur || null); if(nv){ req(os.put(nv)); out.rmw[u.store + '|' + u.key] = nv; } });
   });
   if(op.backupDb){
    var got = {};
    DATA.forEach(function(s){ req(t.objectStore(s).getAll(), function(r){ got[s] = r || []; }); });
    req(t.objectStore('backups').getAllKeys(), function(keys){
     // the three getAll above were queued first, so their results are in by now
     var b = backupRecord(op.backupDb.reason, backupData(got.runs, got.attempts, got.reviews, op.backupDb.local || {}));
     var old = (keys || []).map(metaFromId).sort(function(x, y){ return x.at - y.at; });
     for(var k = 0; k < old.length - (LIMITS.backups - 1); k++){ req(t.objectStore('backups').delete(old[k].id)); req(t.objectStore('meta').delete('bk:' + old[k].id)); }
     req(t.objectStore('backups').put(b.record)); req(t.objectStore('meta').put(b.meta));
     out.backup = b.record.id;
    });
   }
   done();
  }
  next();
 }
 // Runs ops in one readwrite transaction. Resolves with what happened on commit; rejects on abort (nothing written).
 function txOps(list){
  return new Promise(function(res, rej){
   if(!db) return rej(new Error('no-db'));
   var t, out = { added: {}, same: 0, conflicts: 0, conflictIds: [], rmw: {}, backup: null };
   try{ t = db.transaction(ALL, 'readwrite'); }catch(e){ return rej(e); }
   t.oncomplete = function(){ res(out); };
   t.onabort = function(){ rej(out.error || t.error || new Error('aborted')); };
   try{ runOps(t, list, out); }catch(e){ try{ t.abort(); }catch(x){} rej(e); }
  });
 }
 // Reads everything (except backup bodies) in ONE readonly transaction, so the picture is consistent.
 // If this tab changed its memory copy while reading, the read is stale: read again.
 function loadAll(tries){
  tries = tries || 0;
  var g0 = gen;
  return new Promise(function(res, rej){
   if(!db) return rej(new Error('no-db'));
   var t, got = {};
   try{ t = db.transaction(['runs', 'attempts', 'reviews', 'meta', 'backups'], 'readonly'); }catch(e){ return rej(e); }
   DATA.concat(['meta']).forEach(function(s){ var rq = t.objectStore(s).getAll(); rq.onsuccess = function(){ got[s] = rq.result || []; }; });
   var kq = t.objectStore('backups').getAllKeys(); kq.onsuccess = function(){ got.bk = kq.result || []; };
   t.oncomplete = function(){ res(got); };
   t.onabort = t.onerror = function(){ rej(t.error || new Error('read failed')); };
  }).then(function(got){
   if(gen !== g0 && tries < 3) return loadAll(tries + 1);
   var c = { runs: {}, attempts: {}, reviews: {} };
   got.runs.forEach(function(x){ c.runs[x.id] = x; }); got.attempts.forEach(function(x){ c.attempts[x.id] = x; }); got.reviews.forEach(function(x){ c.reviews[x.key] = x; });
   var m = {}; got.meta.forEach(function(x){ if(x && typeof x.key === 'string' && x.key.indexOf('bk:') === 0) m[x.id] = x; });
   var b = {}; got.bk.forEach(function(id){ b[id] = m[id] ? { id: id, at: m[id].at, reason: m[id].reason, runs: m[id].runs, attempts: m[id].attempts, bytes: m[id].bytes } : metaFromId(id); });
   cache = c; bkMeta = b; gen++; st.loadedFromDb = true;
  });
 }
 function readMeta(key){
  return new Promise(function(res, rej){
   try{ var rq = db.transaction(['meta'], 'readonly').objectStore('meta').get(key); rq.onsuccess = function(){ res(rq.result || null); }; rq.onerror = function(){ rej(rq.error); }; }
   catch(e){ rej(e); }
  });
 }

 /* ---------- localStorage side (EP.02 keys only, through js/storage.js) ---------- */
 function readLocal(){
  var o = {}; if(!NS.storage) return o;
  LOCAL_KEYS.forEach(function(k){ var v = NS.storage.getJSON(k, undefined); if(v !== undefined && v !== null) o[k] = v; });
  return o;
 }
 // All-or-nothing write of several EP.02 keys (undefined = remove). Falls back to one-by-one only if storage.js is old.
 function setLocal(map, exact){
  var m = {}; Object.keys(map).forEach(function(k){ m[k] = map[k]; });
  if(exact) LOCAL_KEYS.forEach(function(k){ if(!(k in m)) m[k] = undefined; });
  if(!Object.keys(m).length) return { ok: true };
  if(NS.storage && NS.storage.setMany) return NS.storage.setMany(m);
  var ok = Object.keys(m).every(function(k){ return m[k] === undefined ? (NS.storage.remove ? NS.storage.remove(k) : true) : NS.storage.setJSON(k, m[k]); });
  return { ok: ok };
 }

 /* ---------- migration (schema 0 = rounds 01–05b, localStorage only → schema 1) ---------- */
 // Copies the best scores of rounds 05/05b into IndexedDB as versioned records (localStorage stays as it is).
 // One transaction with the backup: if anything fails, nothing is written and the next load tries again.
 function legacyRecords(local){
  var out = [], b = local.best;
  if(b && typeof b === 'object') Object.keys(b).forEach(function(k){
   var r = b[k], parts = k.split('|');
   if(!r || typeof r.score !== 'number' || !isFinite(r.score) || parts.length < 4) return;
   var scoring = parts[3];
   out.push({ id: 'legacy-best:' + k.replace(/[^A-Za-z0-9.|-]/g, '').slice(0, 120), kind: parts[0] === 'H01' ? 'ranked' : 'challenge', mode: parts[0], preset: parts[1], key: k, chapter: null,
    scoring: scoring, generator: parts[4] || '', rules: parts[5] || '', seed: '', at: 0, startedAt: null, endedAt: null, endReason: 'best', source: 'migrated-best',
    legacy: scoring === 'score-1.0.0' ? 'ROUND 05' : null,
    summary: { attempts: num(r.attempts), correct: num(r.correct), accuracy: r.attempts ? num(r.correct) / num(r.attempts) : null, meanCorrectMs: null, score: r.score, bestCombo: null, penalties: null, rank: typeof r.rank === 'string' ? r.rank.slice(0, 4) : null, stars: null } });
  });
  return out;
 }
 function num(x){ return typeof x === 'number' && isFinite(x) ? x : 0; }
 function migrate(){
  return readMeta('schema').then(function(m){
   if(m && m.value >= SCHEMA){ st.migration = { ok: true, schema: m.value, at: m.at }; return; }
   var local = readLocal(), recs = legacyRecords(local), at = Date.now();
   return txOps([{ backupDb: { reason: 'migration', local: local } }, { put: { runs: recs, meta: [{ key: 'schema', value: SCHEMA, at: at, from: 'localStorage r05b', migrated: recs.length }] } }])
    .then(function(){ st.migration = { ok: true, schema: SCHEMA, at: at, migrated: recs.length }; },
     function(e){ st.migration = { ok: false, error: errName(e) }; });   // old data untouched; retried next load
  });
 }

 /* ---------- start ---------- */
 function init(){
  if(readyP) return readyP;
  readyP = openDb().then(function(d){ db = d; return migrate(); })
   .then(function(){ return loadAll(); })
   .then(function(){ st.mode = 'idb'; st.reason = null; st.error = null; },
     function(x){ fall(x && x.reason ? x.reason : (isQuota(x) ? 'quota' : 'error'), x && x.reason ? x.e : x); })
   .then(function(){ st.ready = true; listen(); emit(); });
  return readyP;
 }
 var listening = false;
 function listen(){
  if(listening) return; listening = true;
  try{
   if(typeof g.BroadcastChannel === 'function'){
    chan = new g.BroadcastChannel('radalibar.ep02');
    chan.onmessage = function(ev){
     var m = ev && ev.data; if(!m || m.from === tab || m.type !== 'changed') return;
     if(st.mode === 'idb' && db && !journal.length) loadAll().then(emit, function(){});   // another tab wrote: re-read
     else emit();
    };
   }
  }catch(e){}
  try{ g.addEventListener('storage', function(ev){ if(ev && typeof ev.key === 'string' && ev.key.indexOf('radalibar.ep02.') === 0) emit(); }); }catch(e){}
 }
 function announce(){ try{ if(chan) chan.postMessage({ type: 'changed', from: tab }); }catch(e){} }

 /* ---------- memory copy ---------- */
 function applyCache(list){
  gen++;
  list.forEach(function(op){
   if(op.backupDb){ var b = backupRecord(op.backupDb.reason, backupData(vals(cache.runs), vals(cache.attempts), vals(cache.reviews), op.backupDb.local || {})); addSessionBackup(b); op.sessionBackup = b.record.id; }
   (op.clear || []).forEach(function(s){ cache[s] = {}; });
   Object.keys(op.del || {}).forEach(function(s){ if(cache[s]) op.del[s].forEach(function(id){ delete cache[s][id]; }); });
   Object.keys(op.put || {}).forEach(function(s){ if(cache[s]) op.put[s].forEach(function(r){ cache[s][idOf(s, r)] = r; }); });
   Object.keys(op.putNew || {}).forEach(function(s){ op.putNew[s].forEach(function(r){ var k = idOf(s, r); if(!cache[s][k]) cache[s][k] = r; }); });
   (op.rmw || []).forEach(function(u){ var nv = u.fn(cache[u.store][u.key] || null); if(nv) cache[u.store][u.key] = nv; });
  });
 }
 function addSessionBackup(b){
  sessionBackups[b.record.id] = b.record;
  bkMeta[b.record.id] = { id: b.record.id, at: b.record.at, reason: b.record.reason, runs: b.meta.runs, attempts: b.meta.attempts, bytes: b.meta.bytes, session: true };
  var ids = Object.keys(bkMeta).sort(function(x, y){ return bkMeta[x].at - bkMeta[y].at; });
  while(ids.length > LIMITS.backups){ var id = ids.shift(); delete bkMeta[id]; delete sessionBackups[id]; }
 }
 // Results of an everyday write (a finished set): shown at once, then stored. If storing fails the page keeps it
 // (session-only) and the change waits in the journal for retry().
 function write(list){
  applyCache(list);
  if(st.mode !== 'idb' || !db){ journal.push.apply(journal, list); unsavedActions++; emit(); return Promise.resolve(false); }
  return txOps(list).then(function(out){
   Object.keys(out.rmw).forEach(function(k){ var p = k.split('|'); cache[p[0]][p.slice(1).join('|')] = out.rmw[k]; });   // stored schedule wins
   announce(); emit(); return true;
  }, function(e){ journal.push.apply(journal, list); unsavedActions++; fall(isQuota(e) ? 'quota' : 'error', e); emit(); return false; });
 }

 /* ---------- retry: reconcile, never overwrite blindly ---------- */
 // Replays the journal on top of what IndexedDB holds now (other tabs may have written meanwhile):
 // new runs/attempts are added only if their id is free, stored records are kept, the review schedule is
 // re-applied to the stored schedule, and a replace made while session-only first backs up what is stored.
 // One transaction: if it fails nothing changes and the journal is kept for the next try.
 function retry(){
  return locked(function(){
   if(st.mode === 'idb' && db && !journal.length) return { ok: true, replayed: 0 };
   var n = journal.length, firstClear = -1;
   // runs and attempts: add only if the id is free (another tab may hold it); after a clear the store is empty anyway
   var list = journal.filter(function(op){ return !op.backupDb; }).map(function(op){
    if(!op.put || !(op.put.runs || op.put.attempts)) return op;
    var o = Object.assign({}, op), rest = Object.assign({}, op.put); o.putNew = { runs: rest.runs || [], attempts: rest.attempts || [] }; delete rest.runs; delete rest.attempts; o.put = rest; return o;
   });
   list.forEach(function(op, i){ if(firstClear < 0 && op.clear) firstClear = i; });
   // a replace made while session-only: back up what is stored now, in the same transaction, before it is cleared
   if(firstClear >= 0) list.splice(firstClear, 0, { backupDb: { reason: 'retry', local: readLocal() } });
   var opened = db ? Promise.resolve(db) : openDb();
   return opened.then(function(d){ db = d; return st.migration && st.migration.ok ? null : migrate(); })
    .then(function(){ return txOps(list); })
    .then(function(out){
     journal = journal.slice(n); unsavedActions = journal.length ? unsavedActions : 0;
     st.mode = 'idb'; st.reason = null; st.error = null;
     return loadAll().then(function(){ announce(); emit(); return { ok: true, replayed: list.length, added: out.added, kept: out.conflicts, backup: out.backup }; },
      function(e){ emit(); return { ok: true, replayed: list.length, added: out.added, kept: out.conflicts, backup: out.backup, reloadNeeded: true }; });
    }, function(x){
     var e = x && x.reason ? x.e : x;
     if(db){ try{ db.close(); }catch(y){} db = null; }
     st.mode = 'session'; st.reason = x && x.reason ? x.reason : (isQuota(e) ? 'quota' : 'error'); st.error = e ? errName(e) : null;
     emit(); return { ok: false, error: st.reason };
    });
  });
 }

 /* ---------- retention ---------- */
 // Runs that must never be pruned: migrated records, the newest run holding each personal best, the newest exam
 // run holding each chapter's stars.
 function protectedRuns(list, local){
  var best = local.best || {}, ch = local.chapters || {}, fin = local.final && local.final.best, p = {}, bestRun = {}, chRun = {};
  list.forEach(function(r){
   if(r.source === 'migrated-best'){ p[r.id] = 1; return; }
   var b = r.key && best[r.key];
   if(b && (r.kind === 'ranked' || r.kind === 'challenge') && r.endReason !== 'abandon' && r.summary && r.summary.score === b.score && (!bestRun[r.key] || r.at > bestRun[r.key].at)) bestRun[r.key] = r;
   var c = r.chapter && ch[r.chapter];
   if(c && r.kind === 'exam' && r.summary && r.summary.stars === c.stars && (!chRun[r.chapter] || r.at > chRun[r.chapter].at)) chRun[r.chapter] = r;
   if(fin && r.kind === 'exam' && r.chapter === 'FINAL' && r.summary && r.summary.correct === fin.correct && (!chRun.FINAL || r.at > chRun.FINAL.at)) chRun.FINAL = r;   // ROUND 07
  });
  vals(bestRun).concat(vals(chRun)).forEach(function(r){ p[r.id] = 1; });
  return p;
 }
 // Oldest unprotected runs go first, each with all its attempts, until both limits hold.
 function selectPrune(list, attCount, keep){
  var nR = list.length, nA = 0; list.forEach(function(r){ nA += attCount[r.id] || 0; });
  var drop = [];
  if(nR > LIMITS.runs || nA > LIMITS.attempts){
   var order = list.slice().sort(function(a, b){ return (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1); });
   for(var i = 0; i < order.length && (nR > LIMITS.runs || nA > LIMITS.attempts); i++){
    var r = order[i]; if(keep[r.id]) continue;
    drop.push(r.id); nR--; nA -= attCount[r.id] || 0;
   }
  }
  return { drop: drop, runs: nR, attempts: nA, ok: nR <= LIMITS.runs && nA <= LIMITS.attempts };
 }
 // Reviews over the limit: finished schedules first, then the longest untouched.
 function selectReviewPrune(list){
  if(list.length <= LIMITS.reviews) return [];
  return list.slice().sort(function(a, b){ return ((a.dueDay == null ? 0 : 1) - (b.dueDay == null ? 0 : 1)) || ((a.lastAt || 0) - (b.lastAt || 0)); })
   .slice(0, list.length - LIMITS.reviews).map(function(r){ return r.key; });
 }

 /* ---------- recording ---------- */
 function spellOf(q){ if(!q) return null; if(q.facts && q.facts.spell) return q.facts.spell; var m = (q.media || []).filter(function(x){ return x !== 'pyt'; }); return m[0] || null; }
 function categories(q){
  var c = q && q.castInfo, carry = false;
  try{ if(c && c.baseSeconds && NS.clock && NS.clock.shortcutFor) carry = NS.clock.shortcutFor(c.baseSeconds, Math.floor(c.castMs / 1000) % 60).carry; }catch(e){}
  return { carry: !!carry, stacks: !!(c && c.pyt) || /^(C06|C07|R07)$/.test(q && q.drill || ''), snapshot: !!(q && q.facts && q.facts.events) };
 }
 function itemKey(drill, spell){ return drill + ':' + (spell || '-'); }
 function attemptRecord(runId, i, it, kind, at){
  var q = it.q || {}, sp = spellOf(q), tag = null;
  if(!it.correct && NS.challenge){ try{ tag = NS.challenge.mistakeTag({ q: q, resp: it.resp, correct: false, timeout: !!it.timeout }); }catch(e){ tag = null; } }
  return { id: runId + '.' + i, runId: runId, i: i, qid: String(q.id || it.qid || '').slice(0, 120), drill: q.drill || it.drill, spell: sp, key: itemKey(q.drill || it.drill, sp),
   correct: !!it.correct, timeout: !!it.timeout, ms: Math.max(0, Math.min(3600000, Math.round(+it.ms || 0))), assisted: kind === 'assisted',
   scored: kind === 'warmup' ? false : it.scored !== false, points: num(it.points), hidden: !!it.hidden, tags: tag ? [tag.id] : [], cat: categories(q),
   evidence: Array.isArray(q.evidence) ? q.evidence.slice(0, 6) : [], at: at };
 }
 // Spaced review: a miss makes the item due now; the next success schedules 1 day, then 3, then 7, then done.
 function reviewStep(rev, correct, now){
  var today = dayKey(now), r = rev ? Object.assign({}, rev) : null;
  if(!correct){ r = r || { key: null, misses: 0, successes: 0 }; r.step = 0; r.dueDay = today; r.misses++; r.lastAt = now; return r; }
  if(!r || r.dueDay == null) return r;          // never missed, or already graduated
  if(r.dueDay > today) return r;                 // success before it is due changes nothing
  r.successes++; r.lastAt = now;
  if(r.step < REVIEW_DAYS.length){ r.dueDay = addDays(today, REVIEW_DAYS[r.step]); r.step++; }
  else { r.dueDay = null; r.step = REVIEW_DAYS.length + 1; }
  return r;
 }
 // One function per item key: applies this run's answers, in order, to whatever schedule is stored.
 function reviewFn(key, drill, spell, answers, at){
  return function(cur){
   var r = cur, changed = false;
   answers.forEach(function(ok){ var nx = reviewStep(r, ok, at); if(nx && nx !== r){ r = nx; changed = true; } });
   if(!changed || !r) return null;
   r.key = key; r.drill = drill; r.spell = spell; return r;
  };
 }
 function record(o){
  var at = o.endedAt || Date.now(), id = rid('r'), kind = KINDS.indexOf(o.kind) >= 0 ? o.kind : 'practice';
  var items = (o.items || []).filter(function(x){ return x && x.q; });
  var atts = items.map(function(it, i){ return attemptRecord(id, i, it, kind, (o.startedAt || at) + i); });
  // warm-up answers are stored unscored (so nothing else can count them); its own summary still shows right/answered
  var scored = atts.filter(function(a){ return a.scored; }), basis = kind === 'warmup' ? atts : scored, ok = basis.filter(function(a){ return a.correct; });
  var s = o.summary || {};
  var run = { id: id, kind: kind, mode: o.mode || 'practice', preset: o.preset || '', key: o.key || '', chapter: o.chapter || null, source: o.source || 'train',
   scoring: o.scoring || (NS.challenge ? NS.challenge.SCORING_VERSION : ''), generator: typeof o.generator === 'string' && /^gen-\d+\.\d+\.\d+$/.test(o.generator) ? o.generator : NS.questions ? NS.questions.GEN_VERSION : '', /* 08b: gen-2 runs pass their own version */ rules: NS.clock ? NS.clock.RULES_VERSION : '',
   seed: String(o.seed || '').slice(0, 40), at: at, startedAt: o.startedAt || null, endedAt: at, endReason: o.endReason || (o.early ? 'early' : 'done'), legacy: null, tz: tzOffset(at),
   summary: { attempts: atts.length, correct: ok.length, accuracy: basis.length ? ok.length / basis.length : null,
    meanCorrectMs: ok.length ? ok.reduce(function(a, x){ return a + x.ms; }, 0) / ok.length : null,
    score: num(s.score), bestCombo: s.bestCombo == null ? null : num(s.bestCombo), penalties: s.penalties == null ? null : num(s.penalties),
    rank: s.rank || null, stars: s.stars == null ? null : num(s.stars) } };
  // reviews: never from assisted or warm-up answers, never from unscored ones
  var byKey = {}, rmw = [];
  if(kind !== 'assisted' && kind !== 'warmup') scored.forEach(function(a){ (byKey[a.key] = byKey[a.key] || { drill: a.drill, spell: a.spell, answers: [] }).answers.push(a.correct); });
  Object.keys(byKey).forEach(function(k){ var b = byKey[k]; rmw.push({ store: 'reviews', key: k, fn: reviewFn(k, b.drill, b.spell, b.answers, at) }); });
  // retention: oldest unprotected runs (with their attempts) leave when a limit would be passed
  var list = vals(cache.runs).concat([run]), cnt = {}, keep = protectedRuns(list, readLocal());
  keep[id] = 1;
  vals(cache.attempts).forEach(function(a){ cnt[a.runId] = (cnt[a.runId] || 0) + 1; }); cnt[id] = atts.length;
  var sel = selectPrune(list, cnt, keep), dropSet = {}; sel.drop.forEach(function(x){ dropSet[x] = 1; });
  var dropA = sel.drop.length ? vals(cache.attempts).filter(function(a){ return dropSet[a.runId]; }).map(function(a){ return a.id; }) : [];
  var revAfter = vals(cache.reviews).concat(Object.keys(byKey).filter(function(k){ return !cache.reviews[k]; }).map(function(k){ return { key: k, dueDay: '9999-12-31', lastAt: at }; }));
  var dropV = selectReviewPrune(revAfter);
  var list2 = [{ put: { runs: [run], attempts: atts } }];
  if(rmw.length) list2.push({ rmw: rmw });
  if(sel.drop.length || dropV.length) list2.push({ del: { runs: sel.drop, attempts: dropA, reviews: dropV } });
  return write(list2).then(function(saved){ return { id: id, saved: saved, run: run, pruned: sel.drop.length }; });
 }

 /* ---------- queries (synchronous, from the memory copy) ---------- */
 function runs(filter){ return vals(cache.runs).filter(function(r){ return !filter || filter(r); }).sort(function(a, b){ return (b.at || 0) - (a.at || 0); }); }
 function attemptsOf(kinds){
  var ok = {}; vals(cache.runs).forEach(function(r){ if(kinds.indexOf(r.kind) >= 0) ok[r.id] = 1; });
  return vals(cache.attempts).filter(function(a){ return ok[a.runId] && a.scored; }).sort(function(a, b){ return a.at - b.at; });
 }
 function agg(list){ var n = list.length, c = list.filter(function(a){ return a.correct; }); return { n: n, correct: c.length, accuracy: n ? c.length / n : null, meanMs: c.length ? c.reduce(function(s, a){ return s + a.ms; }, 0) / c.length : null }; }
 function groupBy(list, f){ var o = {}; list.forEach(function(a){ var k = f(a); if(k == null) return; (o[k] = o[k] || []).push(a); }); return Object.keys(o).map(function(k){ return Object.assign({ id: k }, agg(o[k])); }); }
 var BUCKETS = [[0, 1000, '< 1 วินาที'], [1000, 2000, '1–2 วินาที'], [2000, 3000, '2–3 วินาที'], [3000, 5000, '3–5 วินาที'], [5000, Infinity, '5 วินาทีขึ้นไป']];
 function analysis(kinds){
  var a = kinds.indexOf('warmup') >= 0 ? warmupAttempts() : attemptsOf(kinds);
  var speed = BUCKETS.map(function(b){ var l = a.filter(function(x){ return !x.timeout && x.ms >= b[0] && x.ms < b[1]; }); return Object.assign({ id: b[2] }, agg(l)); });
  var to = a.filter(function(x){ return x.timeout; }); if(to.length) speed.push({ id: 'หมดเวลา', n: to.length, correct: 0, accuracy: 0, meanMs: null });
  return {
   total: agg(a),
   spells: groupBy(a, function(x){ return x.spell; }).sort(function(x, y){ return x.accuracy - y.accuracy; }),
   drills: groupBy(a, function(x){ return x.drill; }).sort(function(x, y){ return x.id < y.id ? -1 : 1; }),
   cats: [['carry', 'ทดนาที'], ['stacks', 'ตรา PYT / สแต็ก'], ['snapshot', 'Snapshot']].map(function(c){ return Object.assign({ id: c[0], th: c[1] }, agg(a.filter(function(x){ return x.cat && x.cat[c[0]]; }))); }),
   speed: speed
  };
 }
 // Warm-up answers are stored unscored (so they can never count anywhere else); its own page shows them as answered.
 function warmupAttempts(){
  var ok = {}; vals(cache.runs).forEach(function(r){ if(r.kind === 'warmup') ok[r.id] = 1; });
  return vals(cache.attempts).filter(function(a){ return ok[a.runId]; }).sort(function(a, b){ return a.at - b.at; });
 }
 // Per skill (drill + spell): the latest SKILL.window eligible answers (unassisted, scored, not warm-up).
 function weakAreas(){
  var a = attemptsOf(LEARN).filter(function(x){ return !x.assisted; }), recent = {};
  a.forEach(function(x){ (recent[x.key] = recent[x.key] || []).push(x); });
  var items = Object.keys(recent).map(function(k){ var l = recent[k].slice(-SKILL.window), s = agg(l); return Object.assign({ key: k, drill: l[0].drill, spell: l[0].spell }, s); });
  return {
   weak: items.filter(function(x){ return x.n >= SKILL.weakMin && x.accuracy < SKILL.weakBelow; }).sort(function(x, y){ return x.accuracy - y.accuracy || y.n - x.n; }),
   mastered: items.filter(function(x){ return x.n >= SKILL.masteredMin && x.accuracy >= SKILL.masteredAt; }).sort(function(x, y){ return y.accuracy - x.accuracy; }),
   all: items
  };
 }
 function due(now){ var today = dayKey(now || Date.now()); return vals(cache.reviews).filter(function(r){ return r.dueDay != null && r.dueDay <= today; }).sort(function(a, b){ return a.dueDay < b.dueDay ? -1 : a.dueDay > b.dueDay ? 1 : 0; }); }
 function upcoming(now){ var today = dayKey(now || Date.now()); return vals(cache.reviews).filter(function(r){ return r.dueDay != null && r.dueDay > today; }).sort(function(a, b){ return a.dueDay < b.dueDay ? -1 : 1; }); }
 function sname(id){ var s = NS.spells && id ? NS.spells.get(id) : null; return s ? s.en : ''; }
 function itemTh(x){ var d = NS.questions ? NS.questions.drill(x.drill) : null; return x.drill + (d ? ' ' + d.th : '') + (x.spell ? ' · ' + sname(x.spell) : ''); }
 // Suggested adaptive set (spec 09): 50% weak, 25% due reviews, 15% mixed, 10% mastered checks.
 // Items are deduplicated per group; an empty group gives its places to the others; a group with few skills repeats
 // them (owner decision 06b) and Training makes a fresh scenario each time. Equal neighbours are separated.
 function plan(n, seed, now){
  n = n || 20; var w = weakAreas(), d = due(now), used = {};
  // ROUND 08b: retired drills keep their history but are never recommended again
  function take(list, why){ var out = []; list.forEach(function(x){ var k = itemKey(x.drill, x.spell); if(used[k] || !(NS.questions && NS.questions.drill(x.drill) && NS.questions.isActive(x.drill))) return; used[k] = 1; out.push({ drill: x.drill, spell: x.spell || null, why: why }); }); return out; }
  var weak = take(w.weak, 'weak'), dues = take(d, 'due'), checks = take(w.mastered, 'check');
  var quick = (NS.questions ? NS.questions.DEFAULT_DRILLS : ['C01']).map(function(id){ return { drill: id, spell: null }; });
  var mixed = take(quick, 'mixed');
  var want = { weak: Math.round(n * 0.5), due: Math.round(n * 0.25), mixed: Math.round(n * 0.15) }; want.check = n - want.weak - want.due - want.mixed;
  var groups = { weak: weak, due: dues, mixed: mixed, check: checks }, order = ['weak', 'due', 'mixed', 'check'], slots = {};
  var spare = 0; order.forEach(function(k){ slots[k] = groups[k].length ? want[k] : 0; if(!groups[k].length) spare += want[k]; });
  while(spare > 0){ var given = false; for(var i = 0; i < order.length && spare > 0; i++){ if(groups[order[i]].length){ slots[order[i]]++; spare--; given = true; } } if(!given){ slots.mixed = (slots.mixed || 0) + spare; groups.mixed = quick.map(function(x){ return { drill: x.drill, spell: null, why: 'mixed' }; }); spare = 0; } }
  var out = [];
  order.forEach(function(k){ for(var i = 0; i < slots[k]; i++){ var it = groups[k][i % groups[k].length]; out.push({ drill: it.drill, spell: FOCUS_OK.indexOf(it.drill) >= 0 ? it.spell : null, why: k }); } });
  var rr = NS.questions ? NS.questions.rng(String(seed || 'plan')) : null, r = rr ? rr.next : Math.random;
  for(var j = out.length - 1; j > 0; j--){ var x = Math.floor(r() * (j + 1)), t = out[j]; out[j] = out[x]; out[x] = t; }
  separate(out);
  return { items: out, counts: { weak: slots.weak, due: slots.due, mixed: slots.mixed, check: slots.check }, empty: !weak.length && !dues.length && !checks.length };
 }
 function same(a, b){ return !!a && !!b && a.drill === b.drill && (a.spell || null) === (b.spell || null); }
 // Rebuilds the order so that no two neighbours are the same skill wherever another order exists: each place takes
 // the first remaining item (in the shuffled order) that differs from the one before it.
 function separate(out){
  var rest = out.slice(), res = [];
  while(rest.length){
   var k = 0, prev = res[res.length - 1];
   while(k < rest.length && same(rest[k], prev)) k++;
   if(k >= rest.length) k = 0;
   res.push(rest.splice(k, 1)[0]);
  }
  // a run left at the end (only one skill remained) is moved into earlier gaps where it fits
  for(var i = 1; i < res.length; i++){
   if(!same(res[i], res[i - 1])) continue;
   for(var m = 0; m <= res.length; m++){
    var before = m > 0 ? res[m - 1] : null, after = m < res.length ? res[m] : null;
    if(m !== i && m !== i + 1 && !same(before, res[i]) && !same(after, res[i])){ var it = res.splice(i, 1)[0]; res.splice(m < i ? m : m - 1, 0, it); break; }
   }
  }
  for(var j = 0; j < out.length; j++) out[j] = res[j];
  return out;
 }
 // The single most useful next drill, with the reason in Thai.
 function nextDrill(now){
  var act = function(x){ return !NS.questions || NS.questions.isActive(x.drill); };
  var d = due(now).filter(act), w = weakAreas(); w = { weak: w.weak.filter(act) };
  if(d.length) return { drill: d[0].drill, spell: d[0].spell, whyTh: 'ถึงกำหนดทบทวน: ' + itemTh(d[0]) + ' (เคยตอบผิด ' + d[0].misses + ' ครั้ง)' };
  if(w.weak.length){ var x = w.weak[0]; return { drill: x.drill, spell: x.spell, whyTh: 'จุดอ่อนที่สุด: ' + itemTh(x) + ' ถูก ' + Math.round(100 * x.accuracy) + '% จาก ' + x.n + ' ข้อล่าสุด' }; }
  return null;
 }

 /* ---------- export ---------- */
 function exportData(){ return backupData(vals(cache.runs), vals(cache.attempts), vals(cache.reviews), readLocal()); }
 function exportText(){ return JSON.stringify(exportData()); }
 function exportInfo(){ var t = exportText(); return { text: t, bytes: utf8Bytes(t), runs: Object.keys(cache.runs).length, attempts: Object.keys(cache.attempts).length, reviews: Object.keys(cache.reviews).length }; }

 /* ---------- import: validate everything before any write ---------- */
 var RE_ID = /^[A-Za-z0-9:._|-]{1,160}$/, RE_DAY = /^\d{4}-\d{2}-\d{2}$/;
 function finite(x, lo, hi){ return typeof x === 'number' && isFinite(x) && x >= lo && x <= hi; }
 function optNum(x, lo, hi){ return x === null || x === undefined || finite(x, lo, hi); }
 function str(x, max, re){ return typeof x === 'string' && x.length <= max && (!re || re.test(x)); }
 function optStr(x, max){ return x === null || x === undefined || str(x, max); }
 // Free-text fields the app writes are printable ASCII (ids, version names, seeds). Keeping them ASCII bounds the
 // size of any valid file (at most 2 bytes per character after JSON escaping), so the import limit covers every file.
 var RE_ASCII = /^[\x20-\x7e]*$/;
 function optAscii(x, max){ return x === null || x === undefined || str(x, max, RE_ASCII); }
 function cleanRun(r){
  if(!r || typeof r !== 'object' || !str(r.id, 160, RE_ID) || KINDS.indexOf(r.kind) < 0 || !str(r.mode, 16, /^[A-Za-z0-9]+$/)) return null;
  if(!optNum(r.at, 0, MAX_T) || !optNum(r.startedAt, 0, MAX_T) || !optNum(r.endedAt, 0, MAX_T) || !optNum(r.tz, -900, 900)) return null;
  var s = r.summary || {};
  if(!finite(s.attempts, 0, 100000) || !finite(s.correct, 0, 100000) || s.correct > s.attempts || !optNum(s.accuracy, 0, 1) || !optNum(s.meanCorrectMs, 0, 3600000)
   || !finite(s.score, 0, 1e8) || !optNum(s.bestCombo, 0, 100000) || !optNum(s.penalties, 0, 100000) || !optStr(s.rank, 4) || !optNum(s.stars, 0, 4)) return null;
  if(![r.preset, r.key, r.scoring, r.generator, r.rules, r.seed, r.endReason, r.source].every(function(x){ return optAscii(x, 200); }) || !optAscii(r.chapter, 8) || !optAscii(r.legacy, 20) || !optAscii(s.rank, 4)) return null;
  var out = { id: r.id, kind: r.kind, mode: r.mode, preset: r.preset || '', key: r.key || '', chapter: r.chapter || null, source: r.source || 'import', scoring: r.scoring || '', generator: r.generator || '', rules: r.rules || '',
   seed: r.seed || '', at: r.at || 0, startedAt: r.startedAt == null ? null : r.startedAt, endedAt: r.endedAt == null ? null : r.endedAt, endReason: r.endReason || '', legacy: r.legacy || null,
   summary: { attempts: s.attempts, correct: s.correct, accuracy: s.accuracy == null ? null : s.accuracy, meanCorrectMs: s.meanCorrectMs == null ? null : s.meanCorrectMs, score: s.score,
    bestCombo: s.bestCombo == null ? null : s.bestCombo, penalties: s.penalties == null ? null : s.penalties, rank: s.rank || null, stars: s.stars == null ? null : s.stars } };
  if('tz' in r) out.tz = r.tz == null ? null : r.tz;   // added in 06b; older records have no such field and stay identical
  return out;
 }
 function cleanAttempt(a){
  if(!a || typeof a !== 'object' || !str(a.id, 160, RE_ID) || !str(a.runId, 160, RE_ID) || !(NS.questions && NS.questions.drill(a.drill))) return null;
  if(!finite(a.i, 0, 100000) || !finite(a.ms, 0, 3600000) || !finite(a.at, 0, MAX_T) || !optNum(a.points, 0, 100000) || !str(a.qid, 160, RE_ASCII) || !str(a.key, 60, RE_ASCII)) return null;
  if(a.spell != null && !(NS.spells && NS.spells.get(a.spell))) return null;
  var tags = Array.isArray(a.tags) ? a.tags : []; if(tags.length > 4 || !tags.every(function(t){ return TAGS.indexOf(t) >= 0; })) return null;
  var ev = Array.isArray(a.evidence) ? a.evidence : []; if(ev.length > 6 || !ev.every(function(t){ return str(t, 30, /^[A-Z_]+$/); })) return null;
  var c = a.cat || {};
  return { id: a.id, runId: a.runId, i: a.i, qid: a.qid, drill: a.drill, spell: a.spell || null, key: a.key, correct: a.correct === true, timeout: a.timeout === true, ms: a.ms,
   assisted: a.assisted === true, scored: a.scored !== false, points: a.points || 0, hidden: a.hidden === true, tags: tags.slice(), cat: { carry: c.carry === true, stacks: c.stacks === true, snapshot: c.snapshot === true },
   evidence: ev.slice(), at: a.at };
 }
 function cleanReview(r){
  if(!r || typeof r !== 'object' || !str(r.key, 60, /^[A-Z][0-9]{2}:[a-z-]{1,30}$/) || !(NS.questions && NS.questions.drill(r.drill))) return null;
  if(!finite(r.step, 0, 9) || !(r.dueDay === null || str(r.dueDay, 10, RE_DAY)) || !finite(r.misses, 0, 1e6) || !finite(r.successes, 0, 1e6) || !optNum(r.lastAt, 0, MAX_T)) return null;
  if(r.spell != null && !(NS.spells && NS.spells.get(r.spell))) return null;
  return { key: r.key, drill: r.drill, spell: r.spell || null, step: r.step, dueDay: r.dueDay, misses: r.misses, successes: r.successes, lastAt: r.lastAt == null ? null : r.lastAt };
 }
 var LOCAL_TYPE = { prefs: 'object', audio: 'object', lessons: 'object', lastlesson: 'any', practice: 'object', weak: 'object', mastery: 'object', best: 'object', chapters: 'object', challenges: 'object', final: 'object' };
 function cleanLocal(o, warn){
  var out = {}; if(!o || typeof o !== 'object' || Array.isArray(o)) return out;
  Object.keys(o).forEach(function(k){
   if(LOCAL_KEYS.indexOf(k) < 0){ warn.push('ข้าม key ที่ไม่รู้จัก: ' + String(k).slice(0, 40)); return; }
   var v = o[k], raw = JSON.stringify(v);
   if(raw == null || utf8Bytes(raw) > LIMITS.localBytes){ warn.push('ข้าม ' + k + ': ใหญ่เกินไป'); return; }
   if(LOCAL_TYPE[k] === 'object' && (!v || typeof v !== 'object' || Array.isArray(v))){ warn.push('ข้าม ' + k + ': รูปแบบไม่ถูกต้อง'); return; }
   out[k] = JSON.parse(raw);
   // 07b: nicknames inside the challenge registry follow the same rules as the page (1–16 clusters, a letter or digit, no control characters)
   if(k === 'challenges' && NS.match){
    var bad = 0, okNick = function(n){ return n == null || (typeof n === 'string' && NS.match.checkNickname(n).ok); }, c = out[k];
    if(!okNick(c.nick)){ c.nick = null; bad++; }
    ['friend', 'daily'].forEach(function(kind){ var m = c[kind]; if(!m || typeof m !== 'object') return; Object.keys(m).forEach(function(id){ var e = m[id]; if(!e || typeof e !== 'object') return;
     if(!okNick(e.nick)){ e.nick = null; bad++; } if(e.opp && typeof e.opp === 'object' && !okNick(e.opp.nick)){ e.opp = null; bad++; } }); });
    if(bad) warn.push('ล้างชื่อเล่นที่ไม่ผ่านกติกา ' + bad + ' รายการในทะเบียนท้าทาย');
   }
  });
  return out;
 }
 function compare(list, store){
  var res = { add: [], same: 0, collide: [] };
  list.forEach(function(r){ var k = idOf(store, r), cur = cache[store][k]; if(!cur) res.add.push(r); else if(canon(cur) === canon(r)) res.same++; else res.collide.push(k); });
  return res;
 }
 // What a merge of `data` into the current copy would do, limits included. Nothing is written.
 function planMerge(data){
  var pr = compare(data.runs, 'runs'), pv = compare(data.reviews, 'reviews');
  var collideRun = {}; pr.collide.forEach(function(id){ collideRun[id] = 1; });
  var addA = [], skippedA = 0, sameA = 0, collideA = [];
  data.attempts.forEach(function(a){
   var cur = cache.attempts[a.id];
   if(cur){ if(canon(cur) === canon(a)) sameA++; else collideA.push(a.id); return; }
   if(collideRun[a.runId]){ skippedA++; return; }   // its run is a different record here: adding would make that run inconsistent
   addA.push(a);
  });
  var list = vals(cache.runs).concat(pr.add), cnt = {}, addById = {}; pr.add.forEach(function(r){ addById[r.id] = r; });
  vals(cache.attempts).forEach(function(a){ cnt[a.runId] = (cnt[a.runId] || 0) + 1; });
  addA.forEach(function(a){ cnt[a.runId] = (cnt[a.runId] || 0) + 1; });
  var local = readLocal(), keep = protectedRuns(list, mergedLocal(local, data.local).view);
  var sel = selectPrune(list, cnt, keep), dropSet = {}; sel.drop.forEach(function(id){ dropSet[id] = 1; });
  var dropExisting = sel.drop.filter(function(id){ return !!cache.runs[id]; }), dropImported = sel.drop.length - dropExisting.length;
  var delA = dropExisting.length ? vals(cache.attempts).filter(function(a){ return dropSet[a.runId]; }).map(function(a){ return a.id; }) : [];
  var keepA = addA.filter(function(a){ return !dropSet[a.runId]; });
  var revList = vals(cache.reviews).concat(pv.add), dropV = selectReviewPrune(revList), dropVSet = {}; dropV.forEach(function(k){ dropVSet[k] = 1; });
  var addV = pv.add.filter(function(r){ return !dropVSet[r.key]; }), delV = dropV.filter(function(k){ return !!cache.reviews[k]; });
  var before = { runs: Object.keys(cache.runs).length, attempts: Object.keys(cache.attempts).length, reviews: Object.keys(cache.reviews).length };
  var pruneRuns = sel.drop.length, pruneA = delA.length + (addA.length - keepA.length), pruneV = dropV.length;
  return {
   ok: sel.ok,
   ops: [{ putNew: { runs: pr.add.filter(function(r){ return !dropSet[r.id]; }), attempts: keepA, reviews: addV } }].concat(dropExisting.length || delV.length ? [{ del: { runs: dropExisting, attempts: delA, reviews: delV } }] : []),
   summary: {
    before: before,
    incoming: { runs: pr.add.length, attempts: addA.length, reviews: pv.add.length },
    projected: { runs: sel.runs, attempts: sel.attempts, reviews: revList.length - dropV.length },
    prune: { runs: pruneRuns, attempts: pruneA, reviews: pruneV, total: pruneRuns + pruneA + pruneV, existingRuns: dropExisting.length, importedRuns: dropImported,
     oldestAt: sel.drop.length ? sel.drop.reduce(function(m, id){ var r = cache.runs[id] || addById[id]; return Math.min(m, r ? r.at || 0 : m); }, Infinity) : null },
    skippedAttempts: skippedA, protectedRuns: Object.keys(keep).length, limits: { runs: LIMITS.runs, attempts: LIMITS.attempts, reviews: LIMITS.reviews }
   }
  };
 }
 // Returns { ok, errors, warnings, data, preview }. Nothing is written.
 function inspect(text){
  var errors = [], warnings = [];
  if(typeof text !== 'string' || !text.trim()) return { ok: false, errors: ['ไฟล์ว่าง'], warnings: warnings };
  // quick bound first (a UTF-8 byte is at least one character), then the exact UTF-8 size
  var bytes = text.length > LIMITS.importBytes ? text.length : utf8Bytes(text);
  if(bytes > LIMITS.importBytes) return { ok: false, errors: ['ไฟล์ใหญ่เกิน ' + mb(LIMITS.importBytes) + ' (ไฟล์นี้ ' + mb(bytes) + ')'], warnings: warnings };
  var o; try{ o = JSON.parse(text); }catch(e){ return { ok: false, errors: ['ไม่ใช่ JSON ที่อ่านได้ (ไฟล์เสียหรือไม่ครบ)'], warnings: warnings }; }
  if(!o || typeof o !== 'object' || o.format !== FORMAT) return { ok: false, errors: ['ไม่ใช่ไฟล์สำรองของ Radalibar EP.02'], warnings: warnings };
  if(o.formatVersion !== FORMAT_VERSION) return { ok: false, errors: ['รุ่นไฟล์สำรอง ' + String(o.formatVersion).slice(0, 10) + ' ไม่รองรับ (รองรับรุ่น ' + FORMAT_VERSION + ')'], warnings: warnings };
  var R = Array.isArray(o.runs) ? o.runs : null, A = Array.isArray(o.attempts) ? o.attempts : null, V = Array.isArray(o.reviews) ? o.reviews : [];
  if(!R || !A) return { ok: false, errors: ['ไม่มีรายการ runs หรือ attempts'], warnings: warnings };
  if(R.length > LIMITS.runs || A.length > LIMITS.attempts || V.length > LIMITS.reviews) return { ok: false, errors: ['จำนวนรายการเกินขีดจำกัด (runs ' + LIMITS.runs + ' · attempts ' + LIMITS.attempts + ' · reviews ' + LIMITS.reviews + ')'], warnings: warnings };
  var runs = [], atts = [], revs = [], seen = {};
  R.forEach(function(r, i){ var c = cleanRun(r); if(!c) errors.push('runs[' + i + '] ไม่ถูกต้อง'); else if(seen['r' + c.id]) errors.push('runs[' + i + '] id ซ้ำในไฟล์'); else { seen['r' + c.id] = 1; runs.push(c); } });
  A.forEach(function(a, i){ var c = cleanAttempt(a); if(!c) errors.push('attempts[' + i + '] ไม่ถูกต้อง'); else if(seen['a' + c.id]) errors.push('attempts[' + i + '] id ซ้ำในไฟล์'); else if(!seen['r' + c.runId] && !cache.runs[c.runId]) errors.push('attempts[' + i + '] อ้างถึงรอบที่ไม่มี'); else { seen['a' + c.id] = 1; atts.push(c); } });
  V.forEach(function(v, i){ var c = cleanReview(v); if(!c) errors.push('reviews[' + i + '] ไม่ถูกต้อง'); else if(seen['v' + c.key]) errors.push('reviews[' + i + '] key ซ้ำในไฟล์'); else { seen['v' + c.key] = 1; revs.push(c); } });
  if(errors.length) return { ok: false, errors: errors.slice(0, 12).concat(errors.length > 12 ? ['และอีก ' + (errors.length - 12) + ' รายการ'] : []), warnings: warnings };
  var local = cleanLocal(o.local, warnings);
  var data = { runs: runs, attempts: atts, reviews: revs, local: local, app: o.app && typeof o.app === 'object' ? { site: String(o.app.site || '').slice(0, 60), scoring: String(o.app.scoring || '').slice(0, 20) } : {}, exportedAt: finite(o.exportedAt, 0, MAX_T) ? o.exportedAt : null, bytes: bytes };
  var pr = compare(runs, 'runs'), pa = compare(atts, 'attempts'), pv = compare(revs, 'reviews');
  var cur = readLocal(), localDiff = Object.keys(local).filter(function(k){ return canon(local[k]) !== canon(cur[k]); });
  var ml = mergedLocal(cur, local); ml.warnings.forEach(function(w){ warnings.push(w); });
  var mp = planMerge(data);
  return { ok: true, errors: [], warnings: warnings, data: data,
   preview: { runs: { add: pr.add.length, same: pr.same, collide: pr.collide.length }, attempts: { add: pa.add.length, same: pa.same, collide: pa.collide.length }, reviews: { add: pv.add.length, same: pv.same, collide: pv.collide.length },
    collisions: pr.collide.concat(pa.collide, pv.collide).slice(0, 20), collisionCount: pr.collide.length + pa.collide.length + pv.collide.length, local: Object.keys(local), localChanged: localDiff,
    exportedAt: data.exportedAt, from: o.app && o.app.site ? String(o.app.site).slice(0, 60) : '', bytes: bytes,
    merge: mp.summary, mergeOk: mp.ok, replaceTotals: { runs: runs.length, attempts: atts.length, reviews: revs.length } } };
 }
 function betterBest(a, b){ return !b || (typeof a.score === 'number' && a.score > b.score); }
 function betterStars(a, b){ return !b || (a.stars > b.stars) || (a.stars === b.stars && a.accuracy > b.accuracy); }
 // Owner decision 06b: keep this device's settings; fill only what is missing; best scores per key (the key holds the
 // scoring, generator and rules versions, so only like is compared with like) and chapter stars keep the better entry.
 // Chapter results measured on a different number of items are not compared: the existing one stays.
 function mergedLocal(cur, inc){
  var out = {}, view = Object.assign({}, cur), warnings = [];
  Object.keys(inc).forEach(function(k){
   var v = inc[k];
   if(cur[k] === undefined){ out[k] = v; view[k] = v; return; }
   if(k === 'best' || k === 'chapters'){
    var m = Object.assign({}, cur[k]), changed = false;
    Object.keys(v).forEach(function(x){
     var nv = v[x], ov = m[x]; if(!nv || typeof nv !== 'object') return;
     if(k === 'best'){ if(typeof nv.score === 'number' && betterBest(nv, ov)){ m[x] = nv; changed = true; } return; }
     if(ov && nv.items != null && ov.items != null && nv.items !== ov.items){ warnings.push('ดาวบท ' + String(x).slice(0, 8) + ': จำนวนข้อสอบต่างกัน ไม่เทียบ เก็บของเครื่องนี้'); return; }
     if(typeof nv.stars === 'number' && betterStars(nv, ov)){ m[x] = nv; changed = true; }
    });
    if(changed){ out[k] = m; view[k] = m; }
   }
   // ROUND 07: first-attempt registry = union; an entry already on this device always stays (its first attempt counts).
   if(k === 'challenges' && v && typeof v === 'object'){
    var cr = JSON.parse(JSON.stringify(cur[k] || {})), add = false;
    ['friend', 'daily'].forEach(function(kind){ var src = v[kind]; if(!src || typeof src !== 'object') return; cr[kind] = cr[kind] || {};
     Object.keys(src).forEach(function(id){ if(!cr[kind][id] && /^[A-Za-z0-9.|:-]{1,80}$/.test(id) && src[id] && typeof src[id].at === 'number'){ cr[kind][id] = src[id]; add = true; } }); });
    if(add){ out[k] = cr; view[k] = cr; }
   }
   // ROUND 07: the final examination keeps the better best, only within the same final version.
   if(k === 'final' && v && v.best && typeof v.best.correct === 'number'){
    var ob = cur[k] && cur[k].best;
    if(ob && ob.version !== v.best.version) warnings.push('ข้อสอบรวม: รุ่นต่างกัน ไม่เทียบ เก็บของเครื่องนี้');
    else if(!ob || v.best.correct > ob.correct || (v.best.correct === ob.correct && v.best.meanCorrectMs != null && (ob.meanCorrectMs == null || v.best.meanCorrectMs < ob.meanCorrectMs))){
     var nf = { best: v.best, tries: Math.max(+(cur[k] && cur[k].tries) || 0, +v.tries || 0) }, lg = (cur[k] && cur[k].legacy) || v.legacy;
     if(lg && typeof lg.correct === 'number') nf.legacy = lg;   // ROUND 08b: a kept older-version best is never dropped by a merge
     out[k] = nf; view[k] = nf;
    }
   }
  });
  return { out: out, view: view, warnings: warnings };
 }
 // Merge (owner decision 06b): limits are kept. If the oldest records would have to go, nothing is written unless the
 // caller confirms at least that many (opts.allowPrune = number shown to the person). Re-checked under the write lock
 // against what is stored right now, so another tab cannot make the preview wrong.
 function merge(data, opts){
  opts = opts || {};
  return locked(function(){
   var fresh = st.mode === 'idb' && db ? loadAll().catch(function(){}) : Promise.resolve();
   return fresh.then(function(){
    var mp = planMerge(data), s = mp.summary;
    if(!mp.ok) return { ok: false, error: 'limit', merge: s };
    if(s.prune.total > 0 && !(typeof opts.allowPrune === 'number' && opts.allowPrune >= s.prune.total)) return { ok: false, error: 'needs-confirm', merge: s };
    var ml = mergedLocal(readLocal(), data.local);
    var counts = { runs: mp.ops[0].putNew.runs.length, attempts: mp.ops[0].putNew.attempts.length, reviews: mp.ops[0].putNew.reviews.length };
    var stored = st.mode === 'idb' && db
     ? txOps(mp.ops).then(function(out){ return loadAll().then(function(){ announce(); return { saved: true, kept: out.conflicts }; }, function(){ applyCache(mp.ops); return { saved: true, kept: out.conflicts }; }); },
        function(e){ return { saved: false, error: isQuota(e) ? 'quota' : errName(e) }; })
     : Promise.resolve().then(function(){ applyCache(mp.ops); journal.push.apply(journal, mp.ops); unsavedActions++; return { saved: false, sessionOnly: true }; });
    return stored.then(function(w){
     if(!w.saved && !w.sessionOnly){ emit(); return { ok: false, error: w.error, historySaved: false, localSaved: false }; }   // nothing changed
     var lres = setLocal(ml.out);
     pendingLocal = lres.ok ? null : { reason: 'merge', map: ml.out };
     emit();
     return { ok: lres.ok && !w.sessionOnly, partial: !lres.ok, historySaved: true, sessionOnly: !!w.sessionOnly, localSaved: lres.ok, localError: lres.ok ? null : lres,
      added: counts, pruned: s.prune, kept: w.kept || 0, local: Object.keys(ml.out), saved: !!w.saved };
    });
   });
  });
 }
 function listBackups(){ return vals(bkMeta).sort(function(a, b){ return b.at - a.at; }); }
 // Replace all EP.02 data with `data` (already validated). The backup of what is STORED is written first in the same
 // transaction; if that transaction fails nothing changes. Then EP.02 localStorage keys are set all-or-nothing; if
 // that fails the history is replaced but the settings are unchanged, and the result says so (retryLocal / undo).
 function replace(data, reason){
  reason = reason || 'replace';
  return locked(function(){
   var beforeLocal = readLocal();
   var ops = [{ backupDb: { reason: reason, local: beforeLocal } }, { clear: DATA.slice() }, { put: { runs: data.runs, attempts: data.attempts, reviews: data.reviews } }];
   var stored;
   if(st.mode === 'idb' && db){
    stored = txOps(ops).then(function(out){ return loadAll().then(function(){ announce(); return { saved: true, backup: out.backup }; }, function(){ applyCache(ops.slice(1)); return { saved: true, backup: out.backup }; }); },
     function(e){ return { saved: false, error: isQuota(e) ? 'quota' : errName(e) }; });
   } else {
    stored = Promise.resolve().then(function(){ applyCache(ops); journal.push.apply(journal, ops.slice(1)); unsavedActions++; return { saved: false, sessionOnly: true, backup: ops[0].sessionBackup }; });
   }
   return stored.then(function(w){
    if(!w.saved && !w.sessionOnly){ emit(); return { ok: false, error: w.error, historySaved: false, localSaved: false }; }
    var lres = setLocal(data.local, true);
    pendingLocal = lres.ok ? null : { reason: reason, map: Object.assign({}, data.local), exact: true, backup: w.backup };
    emit();
    return { ok: lres.ok, partial: !lres.ok, historySaved: true, localSaved: lres.ok, localError: lres.ok ? null : lres, backup: w.backup, sessionOnly: !!w.sessionOnly };
   });
  });
 }
 // The settings part of the last merge / replace / restore, written again (all-or-nothing).
 function retryLocal(){
  if(!pendingLocal) return Promise.resolve({ ok: true, nothing: true });
  var r = setLocal(pendingLocal.map, pendingLocal.exact);
  if(r.ok) pendingLocal = null;
  emit(); return Promise.resolve({ ok: r.ok, localError: r.ok ? null : r });
 }
 function dropPendingLocal(){ pendingLocal = null; emit(); }
 function backups(){ return listBackups().map(function(b){ return { id: b.id, at: b.at, reason: b.reason, runs: b.runs, attempts: b.attempts, bytes: b.bytes, session: !!b.session }; }); }
 // Backup bodies stay in IndexedDB (not in memory) and are read only when needed.
 function backupText(id){
  if(sessionBackups[id]) return Promise.resolve(JSON.stringify(sessionBackups[id].data));
  if(!db) return Promise.resolve(null);
  return new Promise(function(res){
   try{ var rq = db.transaction(['backups'], 'readonly').objectStore('backups').get(id); rq.onsuccess = function(){ res(rq.result ? JSON.stringify(rq.result.data) : null); }; rq.onerror = function(){ res(null); }; }
   catch(e){ res(null); }
  });
 }
 function restore(id){
  return backupText(id).then(function(t){
   if(!t) return { ok: false, error: 'missing' };
   var r = inspect(t); if(!r.ok) return { ok: false, error: r.errors[0] };
   return replace(r.data, 'restore');
  });
 }

 /* ---------- hand-off from Statistics to Training (memory only) ---------- */
 function setPending(p){ pending = p; }
 function takePending(){ var p = pending; pending = null; return p; }

 NS.progress = Object.freeze({
  VERSION: VERSION, DB_NAME: DB_NAME, SCHEMA: SCHEMA, FORMAT: FORMAT, FORMAT_VERSION: FORMAT_VERSION, LIMITS: LIMITS, LOCAL_KEYS: LOCAL_KEYS, KINDS: KINDS, KIND_TH: KIND_TH, FOCUS_OK: FOCUS_OK, REVIEW_DAYS: REVIEW_DAYS, SKILL: SKILL,
  init: init, status: status, subscribe: subscribe, retry: retry, retryLocal: retryLocal, dropPendingLocal: dropPendingLocal,
  record: record, runs: runs, analysis: analysis, weakAreas: weakAreas, due: due, upcoming: upcoming, plan: plan, nextDrill: nextDrill, itemTh: itemTh, separate: separate,
  exportData: exportData, exportText: exportText, exportInfo: exportInfo, inspect: inspect, planMerge: function(d){ return planMerge(d).summary; }, merge: merge, replace: replace,
  backups: backups, backupText: backupText, restore: restore, utf8Bytes: utf8Bytes,
  setPending: setPending, takePending: takePending, dayKey: dayKey, addDays: addDays, reviewStep: reviewStep, itemKey: itemKey
 });
 init();
})(window);
