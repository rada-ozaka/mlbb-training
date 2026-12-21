/* Radalibar EP.02 · clock diagnostic page. Uses only NS.clock and NS.spells; renders with textContent. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02, C = NS.clock, S = NS.spells, d = document;
 function $(id){ return d.getElementById(id); }
 function el(tag, text, cls){ var e = d.createElement(tag); if(text != null) e.textContent = text; if(cls) e.className = cls; return e; }
 var ms = function(m, s, cs){ return ((m * 60 + s) * 1000) + (cs || 0) * 10; };
 function secs(msVal){ return C.formatDuration(msVal) + ' s'; }
 function exactOrClock(msVal){ return msVal % 10 === 0 ? C.formatExact(msVal) : C.formatClock(msVal); }

 $('versions').textContent = 'ข้อมูล ' + S.PROFILE.dataVersion + ' (' + S.PROFILE.date + ') · สูตร ' + C.RULES_VERSION + ' · ' + S.PROFILE.sourceTh;

 var spellSel = $('spell');
 S.list.forEach(function(s){ var o = el('option', s.en + ' · ' + s.th + ' · ' + s.base + ' s'); o.value = s.id; spellSel.appendChild(o); });

 var nowMs = null;
 function setErr(input, errEl, msg){ input.setAttribute('aria-invalid', msg ? 'true' : 'false'); $(errEl).textContent = msg || ''; }

 function refreshSpecial(){
  var sel = $('special'), keep = sel.value;
  while(sel.options.length > 1) sel.remove(1);
  Object.keys(S.SPECIAL_RULES).forEach(function(id){
   var r = S.SPECIAL_RULES[id]; if(r.spell !== spellSel.value) return;
   var o = el('option', r.th + (r.provisional ? ' (สมมติฐาน)' : '')); o.value = id; sel.appendChild(o);
  });
  sel.value = Array.prototype.some.call(sel.options, function(o){ return o.value === keep; }) ? keep : '';
  sel.disabled = sel.options.length < 2;
 }

 function compute(){
  var out = { dur: '–', exact: '–', call: '–', rem: '–', ready: '–', box: '', why: '', win: '' };
  var cast = C.parseClock($('cast').value); setErr($('cast'), 'cast-err', cast.ok ? '' : cast.th);
  var now = C.parseClock($('now').value); setErr($('now'), 'now-err', now.ok ? '' : now.th);
  var stacksRaw = $('stacks').value.trim(), stacks = /^\d{1,3}$/.test(stacksRaw) ? +stacksRaw : NaN;
  var pyt = $('pyt').value === 'on';
  setErr($('stacks'), 'stacks-err', pyt && !(stacks >= 0) ? 'ใส่จำนวนเต็ม 0 ขึ้นไป' : '');
  $('stacks').disabled = !pyt;
  if(now.ok) nowMs = now.ms;
  if(cast.ok && (!pyt || stacks >= 0)){
   try{
    var c = C.createCast({ spellId: spellSel.value, castMs: cast.ms, pyt: pyt, stacks: pyt ? stacks : undefined, special: $('special').value || null });
    out.dur = secs(c.durationMs);
    out.exact = C.exactReady(c);
    out.call = C.tacticalCall(c);
    var base = S.get(c.spellId).base;
    var rule = c.special ? S.SPECIAL_RULES[c.special] : null;
    out.why = base + ' × (100 − ' + c.reductionPct + ')% = ' + C.formatDuration(c.normalMs) + ' วินาที' + (pyt ? ' · PYT 12% + ' + c.stacks + ' สแต็ก' + (stacks > 8 ? ' (เกิน 8 นับแค่ 8)' : '') : '')
      + (rule ? (rule.kind === 'scale' ? ' · ปิดคิล × 0.60 = ' : ' · ลบ 30 ไม่ต่ำกว่า 40 (สมมติฐาน ไม่ใช้ในโหมดที่มีคะแนน) = ') + C.formatDuration(c.durationMs) + ' วินาที' : '')
      + ' · ตัวเลขในเกมน่าจะแสดง ' + C.initialDisplay(c) + ' (สมมติฐาน)'
      + ' · คอล = ปัดลงหลังบวกแล้ว ไม่ใช่เวลาที่พร้อมจริง';
    if(!pyt && !c.special && cast.ms % 1000 === 0){ out.why += ' · ทางลัด: ' + C.shortcutFor(base, (cast.ms / 1000) % 60).th; }
    var wK = C.unknownWindow(base, cast.ms, true), wU = C.unknownWindow(base, cast.ms, null);
    out.win = 'ถ้ารู้ว่ามี PYT แต่ไม่รู้สแต็ก: พร้อมระหว่าง ' + exactOrClock(wK.earliestMs) + ' ถึง ' + exactOrClock(wK.latestMs)
      + ' · ถ้าไม่รู้ว่ามี PYT ไหม: ' + exactOrClock(wU.earliestMs) + ' ถึง ' + exactOrClock(wU.latestMs);
    if(now.ok){
     out.rem = secs(C.remainingMs(c, now.ms));
     var r = C.isReady(c, now.ms); out.ready = r ? 'พร้อม' : 'ยังไม่พร้อม'; out.box = r ? 'yes' : 'no';
     out.win += ' · ตอนนี้: ' + ({ down: 'ยังไม่พร้อมแน่นอน', maybe: 'อาจพร้อมแล้ว', ready: 'พร้อมแน่นอน (ถ้าไม่ได้กดซ้ำ)' })[C.windowStatus(wK, now.ms)] + ' (กรณีไม่รู้สแต็ก)';
    }
   }catch(e){ out.why = 'คำนวณไม่ได้: ' + (e.code || e.message); }
  }
  $('o-dur').textContent = out.dur; $('o-exact').textContent = out.exact; $('o-call').textContent = out.call;
  $('o-rem').textContent = out.rem; $('o-ready').textContent = out.ready; $('o-ready-box').className = out.box;
  $('o-why').textContent = out.why; $('o-window').textContent = out.win;
 }

 ['cast', 'now', 'stacks'].forEach(function(id){ $(id).addEventListener('input', compute); });
 spellSel.addEventListener('change', function(){ refreshSpecial(); compute(); });
 $('pyt').addEventListener('change', function(){ refreshSpecial(); compute(); });
 $('special').addEventListener('change', compute);
 Array.prototype.forEach.call(d.querySelectorAll('[data-step]'), function(b){
  b.addEventListener('click', function(){
   if(nowMs == null) return;
   var next = Math.max(0, nowMs + Number(b.getAttribute('data-step')));
   $('now').value = next % 1000 === 0 ? C.formatClock(next) : C.formatExact(next);
   compute();
  });
 });

 /* Worked replay from section 05, computed by the engine. */
 (function(){
  var events = [{ id: 'as1', ownerId: 'E1', type: 'assist', atMs: ms(6, 0) }];
  var first = C.createCast({ id: 'r1', spellId: 'flicker', ownerId: 'E1', castMs: ms(5, 34), pyt: true, stacks: C.stacksAtCast(events, 'E1', ms(5, 34)).stacks });
  var k = C.stacksAtCast(events, 'E1', ms(7, 20));
  var second = C.createCast({ id: 'r2', spellId: 'flicker', ownerId: 'E1', castMs: ms(7, 20), pyt: true, stacks: k.stacks });
  var rows = [
   ['05:34', 'ศัตรู (มี PYT, 0 สแต็ก) กด Flicker', 'ใช้ ' + C.formatDuration(first.durationMs) + ' วินาที · คอล “ฟลิกกลับ ' + C.tacticalCall(first) + '” · พร้อมจริง ' + C.exactReady(first)],
   ['06:00', 'ศัตรูได้แอสซิสต์ (สแต็กเป็น ' + k.stacks + ')', 'Flicker ที่กำลังเดินไม่เปลี่ยน: ยังพร้อม ' + C.exactReady(first)],
   ['07:19.00', 'ถึงเวลาที่คอล', (C.isReady(first, ms(7, 19)) ? 'พร้อม' : 'ยังไม่พร้อม') + ' · เหลือ ' + C.formatDuration(C.remainingMs(first, ms(7, 19))) + ' วินาที'],
   ['07:19.60', 'เวลาพร้อมจริง', C.isReady(first, ms(7, 19, 60)) ? 'พร้อม' : 'ยังไม่พร้อม'],
   ['07:20', 'กด Flicker อีกครั้ง (1 สแต็ก)', 'ใช้ ' + C.formatDuration(second.durationMs) + ' วินาที · พร้อมจริง ' + C.exactReady(second) + ' · คอล ' + C.tacticalCall(second)]
  ];
  var tb = d.querySelector('#replay tbody');
  rows.forEach(function(r){ var tr = el('tr'); r.forEach(function(c, i){ tr.appendChild(el('td', c, i === 0 ? 'num' : null)); }); tb.appendChild(tr); });
 })();

 /* Live tactical table. */
 (function(){
  var t = C.tacticalTable(), tbl = $('table'), head = el('tr');
  head.appendChild(el('th', 'คูลดาวน์ \\ สแต็ก'));
  for(var k = 0; k <= C.PYT.maxBonus; k++) head.appendChild(el('th', String(k), 'num'));
  var th = el('thead'); th.appendChild(head); tbl.appendChild(th);
  var tb = el('tbody');
  Object.keys(t).map(Number).sort(function(a, b){ return a - b; }).forEach(function(base){
   var tr = el('tr'); tr.appendChild(el('th', base + ' s'));
   t[base].forEach(function(v){ tr.appendChild(el('td', String(v), 'num')); });
   tb.appendChild(tr);
  });
  tbl.appendChild(tb);
 })();

 refreshSpecial();
 $('pyt').value = 'on';
 refreshSpecial();
 compute();
 g.RLB_EP02_DIAG_READY = true;
})(window);
