/* Radalibar EP.02 · Lesson tab: chapter list + timed visual lesson player.
   One requestAnimationFrame clock per player. Pauses at checkpoints, on hidden page and on route change.
   Narration MP3 is optional: without it the lesson runs with captions (no speech synthesis). */
(function(g){
 'use strict';
 var NS = g.RLB_EP02, React = g.React;
 if(!NS || !React || !NS.ui) return;
 var U = NS.ui, html = U.html, C = NS.clock, S = NS.spells, M = NS.media, LS = NS.lessons;
 var useState = React.useState, useRef = React.useRef, useEffect = React.useEffect, useCallback = React.useCallback;
 var T = U.T, fmtAuto = U.fmtAuto;

 function mmss(sec){ sec = Math.max(0, Math.floor(sec)); return (sec < 600 ? '0' : '') + Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60); }
 function beatAt(lesson, t){ var b = lesson.beats; for(var i = b.length - 1; i >= 0; i--) if(t >= b[i].t) return i; return 0; }
 function progressStore(){ var p = NS.storage.getJSON('lessons', null); return (p && typeof p === 'object' && !Array.isArray(p)) ? p : {}; }
 function markDone(id){ var p = progressStore(); if(!p[id]){ p[id] = { done: true }; NS.storage.setJSON('lessons', p); } }
 function randInt(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

 /* ---------- scenes ---------- */
 function Scene(p){
  var s = p.beat.scene, prog = p.progress;
  switch(s.type){
   case 'title': return html`<div class="sc sc-title"><div class="kick">${s.kicker}</div><div class="big">${s.title}</div>${s.sub ? html`<div class="sub">${s.sub}</div>` : null}</div>`;
   case 'clock': {
    var sp = s.spell ? S.get(s.spell) : null;
    return html`<div class="sc sc-clock">${sp ? html`<div class="who"><${U.SpellIcon} id=${sp.id} size=${64} /><div><b>${sp.en}</b><span>${sp.th} · ${sp.base} วินาที</span></div></div>` : null}
     <${U.Clock} time=${s.time} hl=${s.hl} labels=${s.labels} size="xl" /></div>`;
   }
   case 'rollover': {
    var flipped = prog >= 0.45;
    return html`<div class="sc sc-clock"><div class="chip big-chip">+1 วินาที</div><${U.Clock} time=${flipped ? s.to : s.from} hl=${flipped ? 'min' : 'sec'} labels=${true} size="xl" />
     <div class="sub">${flipped ? 'วินาทีกลับเป็น 00 นาทีขึ้น 1' : '59 คือวินาทีสุดท้ายของนาที'}</div></div>`;
   }
   case 'typing': {
    var n = Math.min(s.digits.length, Math.floor(prog * 1.8 * s.digits.length));
    var done = n >= s.digits.length, r = C.parseClock(s.digits);
    return html`<div class="sc sc-typing"><div class="keys" aria-label=${'พิมพ์ ' + s.digits}>${s.digits.split('').map(function(d, i){ return html`<span key=${i} class=${i < n ? 'k on' : 'k'}>${d}</span>`; })}</div>
     <div class=${'arrow' + (done ? ' on' : '')} aria-hidden="true">↓</div>${done ? html`<${U.Clock} time=${C.formatClock(r.ms)} size="lg" />` : html`<div class="gclock lg ghost">--:--</div>`}</div>`;
   }
   case 'calc': return html`<div class="sc sc-calc"><${U.CalcSteps} o=${s} progress=${prog} /></div>`;
   case 'compare': {
    var rows = s.items.map(function(it){ return { it: it, c: U.castOf(it) }; });
    var shown = Math.max(1, Math.min(rows.length, Math.floor(prog * (rows.length + 0.8)) + 1));
    var firm = rows.filter(function(r){ return !r.c.provisional; });   // a hypothesis row never gets the "first back" chip
    var first = !s.durationOnly && rows.length > 2 && shown === rows.length && firm.length ? firm.reduce(function(a, b){ return b.c.readyMs < a.c.readyMs ? b : a; }) : null;
    var only = !!s.durationOnly;   // durations only, for a case whose start point is not verified (no lesson uses it since round 04)
    return html`<div class="sc sc-compare"><table class=${'cmp' + (only ? ' dur-only' : '')}>${only || rows.some(function(r){ return r.c.provisional; }) ? html`<caption class="cap-note">${only ? 'แสดงเฉพาะระยะเวลา ยังไม่รู้จุดเริ่มนับ' : ''}${only && rows.some(function(r){ return r.c.provisional; }) ? ' · ' : ''}${rows.some(function(r){ return r.c.provisional; }) ? '* สูตรชั่วคราว (สมมติฐาน)' : ''}</caption>` : null}<thead><tr><th>กรณี</th><th>ใช้เวลา</th>${only ? null : html`<th>พร้อมจริง</th><th>คอล</th>`}</tr></thead><tbody>
     ${rows.map(function(r, i){ var vis = i < shown; return html`<tr key=${i} class=${(vis ? 'on' : 'off') + (first === r ? ' first' : '') + (r.c.special ? ' special' : '')} aria-hidden=${vis ? null : 'true'}>
      <th scope="row"><${U.SpellIcon} id=${r.c.spellId} size=${32} decorative=${true} /> ${r.it.label}${r.c.provisional ? html`<span aria-label="สูตรชั่วคราว">*</span>` : null}${first === r ? html`<span class="chip ok">กลับก่อน</span>` : null}</th>
      <td class="num">${C.formatDuration(r.c.durationMs)} s</td>${only ? null : html`<td class="num">${C.exactReady(r.c)}</td><td class="num call">${C.tacticalCall(r.c)}</td>`}</tr>`; })}
     </tbody></table></div>`;
   }
   case 'times': {
    var tc = U.castOf(s), tt = C.threeTimes(tc), n3 = Math.max(1, Math.min(3, Math.floor(prog * 3.6) + 1));
    return html`<div class="sc sc-times"><div class="calc-head"><${U.SpellIcon} id=${tc.spellId} size=${40} decorative=${true} /><b>${S.get(tc.spellId).en}</b>
      ${tc.pyt ? html`<span class="chip"><${U.PytIcon} size=${20} /> PYT ${tc.stacks} สแต็ก</span>` : null}${tc.special ? html`<span class="chip">${U.specialLabel(tc)}</span>` : null}</div>
     <div class="three">
      <div class=${'t3' + (n3 >= 1 ? '' : ' off')}><span>เวลาที่คำนวณได้</span><b class="num">${tt.exact}</b><${U.Evidence} code="CALCULATED" /></div>
      <div class=${'t3' + (n3 >= 2 ? '' : ' off')} aria-hidden=${n3 >= 2 ? null : 'true'}><span>ตัวเลขในเกม</span><b class="num">${tt.display}</b><${U.Evidence} code=${s.displayObserved ? 'OWNER_TESTED' : 'HYPOTHESIS'} /></div>
      <div class=${'t3 call' + (n3 >= 3 ? '' : ' off')} aria-hidden=${n3 >= 3 ? null : 'true'}><span>คอลให้ทีม</span><b class="num">+${tt.callOffset}</b><${U.Evidence} code="CONVENTION" /></div>
     </div></div>`;
   }
   case 'groups': return html`<div class="sc sc-groups"><${Groups} focus=${s.focus} hideValues=${s.hideValues} /></div>`;
   case 'rule': return html`<div class="sc sc-rule"><${RuleCard} base=${s.base} /></div>`;
   case 'timeline': {
    var c = U.castOf(s), nowEnd = s.now ? T(s.now) : null, now = null;
    if(nowEnd != null){ now = c.castMs + Math.round((nowEnd - c.castMs) * Math.min(1, prog * 1.4)); now -= now % 10; }
    return html`<div class="sc sc-tl"><${U.TimelineBar} cast=${c} from=${c.castMs - 5000} to=${c.readyMs + 8000} now=${now} />
     ${now != null ? html`<div class=${'status ' + (C.isReady(c, now) ? 'ok' : 'no')}>${fmtAuto(now)} · ${C.isReady(c, now) ? 'พร้อมแล้ว' : 'ยังไม่พร้อม เหลือ ' + C.formatDuration(C.remainingMs(c, now)) + ' วินาที'}</div>` : null}</div>`;
   }
   case 'kda': {
    var stacks = Math.min(8, s.k + s.a), pct = 12 + stacks;
    return html`<div class="sc sc-kda"><div class="score" aria-label=${'K/D/A ' + s.k + '/' + s.d + '/' + s.a}>
      <span class="kk"><small>K</small>${s.k}</span><span class="dd"><small>D</small>${s.d}</span><span class="aa"><small>A</small>${s.a}</span></div>
     <div class="formula">${(s.showCalc || prog > 0.55) && (s.k + s.a) > 0
      ? html`<span>${s.k} + ${s.a} = ${s.k + s.a} สแต็ก${s.k + s.a > 8 ? ' → นับ 8' : ''}</span><b>12% + ${stacks}% = ${pct}%</b>`
      : html`<span><${U.PytIcon} size=${32} /> PYT = 12% + 1% ต่อ K หรือ A</span><b>สูงสุด 8 ครั้ง = 20%</b>`}</div>
     <p class="sub">เลข D (ตาย) ไม่นับ</p></div>`;
   }
   case 'table': return html`<div class="sc sc-table"><${StackTable} focusCol=${s.focusCol} focusRows=${s.focusRows} /></div>`;
   case 'window': {
    if(s.scoreboard){
     var score=s.scoreboard, stacks=Math.min(8,score[0]+score[2]);
     var snap=C.createCast({spellId:s.spell, castMs:T(s.cast), pyt:true, stacks:stacks});
     return html`<div class="sc sc-window">
      <div class="wl-head"><${U.SpellIcon} id=${s.spell} size=${36} decorative=${true} /> ${S.get(s.spell).en} · ${s.cast.replace(/^0/,'')} <${U.PytIcon} size=${24} /> PYT</div>
      <p class="sub">K / D / A ตอนกด · ${score.join(' / ')}</p>
      <b class="stack-read">${score[0]} คิล + ${score[2]} แอสซิสต์ = ${stacks} สแต็ก</b>
      <p class="sub">ลด ${snap.reductionPct}% · พร้อมจริง ${C.exactReady(snap).replace(/^0/,'')}</p>
     </div>`;
    }
    var base = S.get(s.spell).base, castMs = T(s.cast), w = C.unknownWindow(base, castMs, s.pyt);
    var nowW = s.now ? T(s.now) : null, from = castMs + w.shortestMs - 12000, to = castMs + w.longestMs + 8000;
    var pos = function(ms){ return Math.max(0, Math.min(100, (ms - from) / (to - from) * 100)) + '%'; };
    var label = { down: 'ยังไม่พร้อมแน่นอน', maybe: 'อาจพร้อมแล้ว', ready: 'พร้อมแน่นอน' };
    return html`<div class="sc sc-window"><div class="wl-head"><${U.SpellIcon} id=${s.spell} size=${40} decorative=${true} /> ${S.get(s.spell).en} กด ${s.cast.replace(/^0/,'')} · <${U.PytIcon} size=${22} off=${!s.pyt} /> ${s.pyt === true ? 'มี PYT · พลาดสกอร์ตอนกด' : 'ยังไม่ยืนยันว่ามี PYT'}</div>
     <div class="wl" role="img" aria-label=${'อาจพร้อมระหว่าง ' + fmtAuto(w.earliestMs).replace(/^0/,'') + ' ถึง ' + fmtAuto(w.latestMs).replace(/^0/,'')}>
      <div class="z down" style=${{ left: 0, width: pos(w.earliestMs) }}>${s.zones ? 'ยังไม่พร้อม' : ''}</div>
      <div class="z maybe" style=${{ left: pos(w.earliestMs), width: 'calc(' + pos(w.latestMs) + ' - ' + pos(w.earliestMs) + ')' }}>${s.zones ? 'อาจพร้อม' : ''}</div>
      <div class="z ready" style=${{ left: pos(w.latestMs), right: 0 }}>${s.zones ? 'พร้อม' : ''}</div>
      <span class="mk" style=${{ left: pos(w.earliestMs) }}><i>${fmtAuto(w.earliestMs).replace(/^0/,'')}</i></span>
      <span class="mk up" style=${{ left: pos(w.latestMs) }}><i>${fmtAuto(w.latestMs).replace(/^0/,'')}</i></span>
      ${nowW != null && prog > 0.2 ? html`<span class="mk now" style=${{ left: pos(nowW) }}><i>ตอนนี้ ${s.now}</i></span>` : null}
     </div>
     <p class="sub">ใช้เวลา ${C.formatDuration(w.shortestMs)}–${C.formatDuration(w.longestMs)} วินาที${nowW != null && p.revealed ? ' · ตอนนี้: ' + label[C.windowStatus(w, nowW)] : ''}</p></div>`;
   }
   case 'replay': return html`<div class="sc sc-replay"><${Replay} progress=${prog} hidePinned=${s.hidePinned} upTo=${s.upTo} /></div>`;
   case 'match': return html`<div class="sc sc-match"><${Match} reveal=${s.reveal} now=${s.now} revealed=${p.revealed} /></div>`;
   case 'call': return html`<div class="sc sc-call"><div class="callbox">${s.text}</div><p class="sub">สั้น ชัด มีเวลา ทีมฟังทันในไฟต์</p></div>`;
   default: return html`<div class="sc"><p>—</p></div>`;
  }
 }

 function Groups(p){
  return html`<div class="groups-vis">${S.DURATIONS.map(function(d){
   var list = S.list.filter(function(s){ return s.base === d.seconds; });
   var dim = p.focus != null && p.focus !== d.seconds;
   return html`<div key=${d.seconds} class=${'gcol' + (dim ? ' dim' : '') + (p.focus === d.seconds ? ' focus' : '')}>
    <div class="gsec">${p.hideValues ? '??' : d.seconds}<small>${p.hideValues ? '' : 'วินาที'}</small></div>
    <ul>${list.map(function(s){ return html`<li key=${s.id}><${U.SpellIcon} id=${s.id} size=${28} decorative=${true} /><span>${s.en}</span>${s.retired ? html`<em class="retired">ค่าเก่า ${s.retired.base} เลิกใช้</em>` : null}</li>`; })}</ul>
   </div>`; })}</div>`;
 }
 function RuleCard(p){
  var d = S.DURATIONS.filter(function(x){ return x.seconds === p.base; })[0];
  var sp = S.list.filter(function(s){ return s.base === p.base; })[0];
  function ex(sec){ var c = C.createCast({ spellId: sp.id, castMs: (3 * 60 + sec) * 1000, pyt: false }); return '03:' + (sec < 10 ? '0' : '') + sec + ' → ' + C.tacticalCall(c); }
  return html`<div class="rule"><div class="rule-h">${d.seconds} วินาที <small>= ${d.label}</small></div>
   <div class="rule-row"><b>${d.shortcutTh}</b><span class="num">${ex(d.carryFrom ? d.carryFrom - 1 : 34)}</span></div>
   ${d.carryTh ? html`<div class="rule-row carry"><b>${d.carryTh}</b><span class="num">${ex(d.carryFrom)}</span></div>` : null}</div>`;
 }
 function StackTable(p){
  var t = C.tacticalTable(), bases = Object.keys(t).map(Number).sort(function(a, b){ return b - a; });
  return html`<div class="tbl-wrap"><table class="stack-table"><caption>วินาทีที่บวกเพื่อคอล เมื่อมี PYT (กดตอนวินาทีเต็ม)</caption>
   <thead><tr><th scope="col">CD \\ สแต็ก</th>${[0,1,2,3,4,5,6,7,8].map(function(k){ return html`<th scope="col" key=${k} class=${p.focusCol === k ? 'fc' : null}>${k}</th>`; })}</tr></thead>
   <tbody>${bases.map(function(b){ var fr = (p.focusRows || []).indexOf(b) >= 0;
    return html`<tr key=${b} class=${fr ? 'fr' : null}><th scope="row">${b} s</th>${t[b].map(function(v, k){ return html`<td key=${k} class=${(p.focusCol === k ? 'fc' : '') + (fr && p.focusCol === k ? ' hit' : '')}>${v}</td>`; })}</tr>`; })}</tbody></table></div>`;
 }
 function Replay(p){
  var R = LS.REPLAY, ev = [{ id: 'as1', ownerId: R.owner, type: 'assist', atMs: T(R.assist) }];
  var first = C.createCast({ spellId: 'flicker', ownerId: R.owner, castMs: T(R.cast1), pyt: true, stacks: C.stacksAtCast(ev, R.owner, T(R.cast1)).stacks });
  var k2 = C.stacksAtCast(ev, R.owner, T(R.recast)).stacks;
  var second = C.createCast({ spellId: 'flicker', ownerId: R.owner, castMs: T(R.recast), pyt: true, stacks: k2 });
  var steps = [
   { at: first.castMs, th: R.cast1 + ' กด Flicker (PYT 0 สแต็ก) · คอล ' + C.tacticalCall(first) },
   { at: T(R.assist), th: R.assist + ' ได้แอสซิสต์ → สแต็กเป็น ' + k2 + ' แต่ Flicker ที่เดินอยู่ไม่เปลี่ยน' },
   { at: T(R.check), th: R.check + '.00 ยังไม่พร้อม เหลือ ' + C.formatDuration(C.remainingMs(first, T(R.check))) + ' วินาที' },
   { at: first.readyMs, th: C.exactReady(first) + ' พร้อมจริง' },
   { at: second.castMs, th: R.recast + ' กดใหม่ด้วย ' + k2 + ' สแต็ก → ' + C.formatDuration(second.durationMs) + ' วินาที' + (p.upTo === 4 ? '' : ' → ' + C.exactReady(second)) }
  ];
  var limit = p.upTo != null ? p.upTo : steps.length;
  var shown = Math.max(1, Math.min(limit, Math.floor(p.progress * (limit + 0.5)) + 1));
  var from = first.castMs - 5000, to = second.readyMs + 5000, now = steps[shown - 1].at;
  function pos(ms){ return ((ms - from) / (to - from) * 100) + '%'; }
  return html`<div class="replay">
   <div class="rp-track" role="img" aria-label="เส้นเวลา Snapshot">
    <div class="rp-bar a" style=${{ left: pos(first.castMs), width: 'calc(' + pos(first.readyMs) + ' - ' + pos(first.castMs) + ')' }}></div>
    ${shown >= 5 ? html`<div class="rp-bar b" style=${{ left: pos(second.castMs), width: 'calc(' + pos(second.readyMs) + ' - ' + pos(second.castMs) + ')' }}></div>` : null}
    <span class="pin" style=${{ left: pos(first.readyMs) }}><i>${p.hidePinned ? '📌 ??' : '📌 ' + C.exactReady(first)}</i></span>
    ${shown >= 2 ? html`<span class="ev" style=${{ left: pos(T(R.assist)) }}><i>+A</i></span>` : null}
    <span class="mk now" style=${{ left: pos(now) }}></span>
   </div>
   <ol class="rp-steps">${steps.slice(0, shown).map(function(s, i){ var txt = s.th;
    if(p.hidePinned && (i === 3)) txt = '??.?? พร้อมจริง (ลองนึกเองก่อน)';
    return html`<li key=${i} class=${i === shown - 1 ? 'cur' : null}>${txt}</li>`; })}</ol></div>`;
 }
 function Match(p){
  var MT = LS.MATCH, now = p.now ? T(p.now) : null, obj = T(MT.objective);
  return html`<div class="match"><div class="obj">🎯 ${MT.objectiveTh} ${MT.objective}</div>
   <ul>${MT.trackers.map(function(tr, i){ var c = U.castOf(tr), ready = now != null && C.isReady(c, now);
    return html`<li key=${i}><${U.SpellIcon} id=${tr.spell} size=${40} decorative=${true} /><div><b>${tr.who}</b> · ${S.get(tr.spell).en}${tr.pyt ? ' · PYT ' + tr.stacks + ' สแต็ก' : ''}<br/><span class="num">กด ${tr.cast}${p.reveal ? ' → พร้อม ' + C.exactReady(c).replace(/\.00$/, '') + ' · คอล ' + C.tacticalCall(c) : ''}</span></div>
     ${now != null && p.revealed ? html`<span class=${'chip ' + (ready ? 'bad' : 'ok')}>${ready ? 'พร้อมแล้ว' : 'ยังไม่พร้อม'}</span>` : null}</li>`; })}</ul>
   <p class="sub">เวลาทั้งหมดในฉากนี้เป็นสถานการณ์สมมติเพื่อฝึก ไม่ใช่เวลาเกิดจริงของมอนสเตอร์</p></div>`;
 }

 /* ---------- checkpoint ---------- */
 function newExample(ask){
  if(ask.kind === 'time'){
   var m = randInt(1, 14), s = randInt(0, 59);
   return Object.assign({}, ask, { cast: (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s, expect: null, explainTh: null });
  }
  if(ask.kind === 'ready'){
   var c0 = U.castOf({ spell: ask.spell, cast: ask.cast, pyt: ask.pyt });
   var now = c0.readyMs + randInt(-3, 2) * 1000;
   return Object.assign({}, ask, { now: C.formatClock(now), expect: null, explainTh: null });
  }
  return ask;
 }
 function judge(ask, value){
  if(ask.kind === 'entry'){ var r = C.parseClock(ask.expect); return { ok: value === r.ms, answer: ask.expect }; }
  if(ask.kind === 'time'){
   var c = U.castOf(ask), want = ask.precision === 'centisecond' ? c.readyMs : C.callSeconds(c) * 1000;
   return { ok: value === want, answer: ask.precision === 'centisecond' ? C.exactReady(c) : C.tacticalCall(c), cast: c };
  }
  if(ask.kind === 'ready'){ var c2 = U.castOf(ask), rd = C.isReady(c2, T(ask.now)); return { ok: value === rd, answer: rd ? 'พร้อม' : 'ยังไม่พร้อม', cast: c2 }; }
  if(ask.kind === 'choice') return { ok: value === ask.answer, answer: ask.options[ask.answer] };
  return { ok: false };
 }
 function autoExplain(ask, res){
  if(ask.explainTh) return ask.explainTh;
  var c = res.cast; if(!c) return '';
  var sp = S.get(c.spellId);
  if(ask.kind === 'ready') return 'พร้อมจริง ' + C.exactReady(c) + ' · ตอน ' + ask.now + (res.answer === 'พร้อม' ? ' ถึงเวลาแล้ว' : ' ยังไม่ถึง');
  if(!c.pyt){ var sc = C.shortcutFor(sp.base, (c.castMs / 1000) % 60); return sc.th + ': ' + C.formatClock(c.castMs) + ' → ' + C.tacticalCall(c); }
  return sp.base + ' × ' + (100 - c.reductionPct) + '% = ' + C.formatDuration(c.durationMs) + ' วินาที พร้อมจริง ' + C.exactReady(c) + ' คอล ' + C.tacticalCall(c);
 }
 function Checkpoint(p){
  var st = useState(p.ask), ask = st[0], setAsk = st[1];
  var rs = useState(null), res = rs[0], setRes = rs[1];
  var nk = useState(0), n = nk[0], setN = nk[1];
  function answer(v){ M.unlock(); var r = judge(ask, v); setRes(r); M.effect(r.ok ? 'correct' : 'wrong'); if(n === 0) p.onAnswered(r.ok); }
  function another(){ setAsk(newExample(p.ask)); setRes(null); setN(n + 1); }
  var prompt = ask.promptTh || (ask.kind === 'time' ? S.get(ask.spell).en + (ask.pyt ? ' (PYT ' + (ask.stacks || 0) + ' สแต็ก)' : '') + ' กดตอน ' + ask.cast + (ask.precision === 'centisecond' ? ' · พร้อมจริงเมื่อไร (ตอบ 6 หลัก)' : ' · คอลว่าอะไร')
   : ask.kind === 'ready' ? S.get(ask.spell).en + ' กด ' + ask.cast + ' · ตอน ' + ask.now + ' พร้อมหรือยัง' : '');
  return html`<div class="cp" role="group" aria-labelledby="cp-q">
   <div class="cp-tag">${n > 0 ? 'ตัวอย่างใหม่ · ไม่นับคะแนน' : 'ลองทายก่อน · ไม่นับคะแนน'}</div>
   <div class="cp-q" id="cp-q">${prompt}</div>
   ${res == null ? (
     ask.kind === 'choice' ? html`<div class="cp-opts">${ask.options.map(function(o, i){ return html`<button type="button" key=${i} class="opt" onClick=${function(){ answer(i); }}>${o}</button>`; })}</div>`
     : ask.kind === 'ready' ? html`<div class="cp-opts two"><button type="button" class="opt" onClick=${function(){ answer(true); }}>พร้อมแล้ว</button><button type="button" class="opt" onClick=${function(){ answer(false); }}>ยังไม่พร้อม</button></div>`
     : html`<${U.TimeAnswer} key=${n} id=${'cp-in-' + n} precision=${ask.precision} onSubmit=${answer} autoFocus=${true} label=${prompt} />`
    ) : html`<div class=${'cp-res ' + (res.ok ? 'ok' : 'bad')} role="status">
     <b>${res.ok ? '✓ ถูกต้อง' : '✗ ยังไม่ใช่'}</b> คำตอบ: <span class="num">${res.answer}</span>
     <p>${autoExplain(ask, res)}</p></div>`}
   <div class="cp-actions">
    ${res != null && !p.ask.noRetry && p.ask.kind !== 'choice' && p.ask.kind !== 'entry' ? html`<button type="button" class="btn ghost" onClick=${another}>ลองอีกตัวอย่าง</button>` : null}
    ${res != null && !res.ok && (p.ask.kind === 'choice' || p.ask.kind === 'entry' || p.ask.noRetry) ? html`<button type="button" class="btn ghost" onClick=${function(){ setRes(null); setN(n + 1); }}>ลองอีกครั้ง</button>` : null}
    <button type="button" class="btn" onClick=${p.onContinue}>${res == null ? 'ข้าม แล้วเล่นต่อ ▶' : 'เล่นต่อ ▶'}</button>
   </div></div>`;
 }

 /* ---------- player ---------- */
 function Player(p){
  var lesson = p.lesson, total = lesson.seconds;
  var ts = useState(0), t = ts[0], setT = ts[1];
  var ps = useState(false), playing = ps[0], setPlaying = ps[1];
  var ws = useState(null), waiting = ws[0], setWaiting = ws[1];        // beat index paused at its checkpoint
  var as = useState({}), answered = as[0], setAnswered = as[1];        // beat index -> true/false
  var pr = useState(M.prefs()), prefs = pr[0], setPrefsState = pr[1];
  // narr: 'loading' MP3 coming · 'ready' MP3 · 'checking' looking for a Thai voice · 'tts' browser voice
  //       'none' captions only · 'failed' MP3 broke, captions only · 'ttsfailed' voice broke, captions only
  var ns = useState(M.MANIFEST.narration[lesson.id].present ? 'loading' : 'checking'), narr = ns[0], setNarr = ns[1];
  var mp3Failed = useRef(false);
  var showSet = useState(false), settings = showSet[0], setSettings = showSet[1];
  var tr = useState(false), transcript = tr[0], setTranscript = tr[1];
  var tRef = useRef(0), raf = useRef(0), last = useRef(0), track = useRef(null), answeredRef = useRef({}), ended = useRef(false);

  useEffect(function(){ return M.onPrefs(function(x){ setPrefsState(Object.assign({}, x)); }); }, []);
  useEffect(function(){
   var stopLooking = function(){}, gone = false;
   function useSpeech(){                                  // no MP3 (or it failed): try the browser's Thai voice
    if(gone) return;
    setNarr('checking');
    stopLooking = M.findThaiVoice(function(v){
     if(gone) return;
     var tr = v ? M.speech(lesson, v, function(st){ if(st === 'ttsfailed' && !gone){ if(track.current) track.current.destroy(); track.current = null; setNarr('ttsfailed'); } }) : null;
     track.current = tr; setNarr(tr ? 'tts' : (mp3Failed.current ? 'failed' : 'none'));
    });
   }
   track.current = M.narration(lesson.id, function(state){
    if(state === 'failed'){ mp3Failed.current = true; if(track.current) track.current.destroy(); track.current = null; useSpeech(); }
    else setNarr(state);
   });
   if(!track.current) useSpeech();
   return function(){ gone = true; stopLooking(); cancelAnimationFrame(raf.current); if(track.current) track.current.destroy(); track.current = null; M.music(false); };
  }, [lesson.id]);
  useEffect(function(){ answeredRef.current = answered; }, [answered]);

  // atCheckpoint: the voice may finish the question line it is saying; any other stop silences it.
  var stop = useCallback(function(atCheckpoint){ cancelAnimationFrame(raf.current); raf.current = 0; setPlaying(false);
   if(track.current){ if(atCheckpoint === true && track.current.hold) track.current.hold(); else track.current.pause(); } M.music(false); }, []);
  var setTime = useCallback(function(x){ tRef.current = Math.max(0, Math.min(total, x)); setT(tRef.current); }, [total]);

  var tick = useCallback(function(now){
   var dt = Math.min(0.25, (now - last.current) / 1000); last.current = now;
   var prev = tRef.current, next = prev + dt * (M.prefs().rate || 1);
   for(var i = 0; i < lesson.beats.length; i++){        // pause at a checkpoint crossed while playing
    var b = lesson.beats[i]; if(!b.ask) continue;
    var at = b.t + (b.ask.at || 3);
    if(prev < at && next >= at && answeredRef.current[i] == null){ if(track.current && track.current.tick) track.current.tick(prev, at); setTime(at); stop(true); setWaiting(i); M.effect('marker'); return; }
   }
   if(next >= total){ setTime(total); stop(); if(!ended.current){ ended.current = true; markDone(lesson.id); } return; }
   setTime(next);
   if(track.current && track.current.tick) track.current.tick(prev, next);
   if(track.current && Math.abs(track.current.drift(next)) > 0.35) track.current.seek(next);
   raf.current = requestAnimationFrame(tick);
  }, [lesson, total, stop, setTime]);

  var play = useCallback(function(){
   M.unlock();
   if(tRef.current >= total){ setTime(0); ended.current = false; }
   setWaiting(null); setPlaying(true); last.current = performance.now();
   cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(tick);
   if(track.current) track.current.play(tRef.current, M.prefs().rate);
   M.music(true);
   if(tRef.current < 0.2) M.effect('scene');
  }, [tick, total, setTime]);

  function seek(x){ var was = playing; stop(); setWaiting(null); setTime(x); ended.current = x >= total; if(track.current) track.current.seek(x); if(was && x < total) setTimeout(play, 0); }
  function replay(){ stop(); setAnswered({}); answeredRef.current = {}; setWaiting(null); ended.current = false; setTime(0); if(track.current) track.current.seek(0); setTimeout(play, 0); }

  // Hidden page: pause (practice keeps no hidden time).
  useEffect(function(){
   function vis(){ if(document.hidden) stop(); }
   function hide(){ stop(); }
   document.addEventListener('visibilitychange', vis); g.addEventListener('pagehide', hide);
   return function(){ document.removeEventListener('visibilitychange', vis); g.removeEventListener('pagehide', hide); };
  }, [stop]);

  function onKey(e){
   var tag = (e.target.tagName || '').toLowerCase(); if(tag === 'input' || tag === 'select' || tag === 'textarea' || tag === 'button') return;
   if(e.key === ' ' || e.key === 'k'){ e.preventDefault(); playing ? stop() : (waiting == null && play()); }
   else if(e.key === 'ArrowRight'){ e.preventDefault(); seek(tRef.current + 5); }
   else if(e.key === 'ArrowLeft'){ e.preventDefault(); seek(tRef.current - 5); }
  }

  var voiced = narr === 'ready' || narr === 'loading' || narr === 'tts';
  var bi = beatAt(lesson, t), beat = lesson.beats[bi], local = Math.max(0, Math.min(1, (t - beat.t) / beat.d));
  var showCp = waiting != null ? waiting : null;
  var atEnd = t >= total && !playing;
  var next = LS.list[LS.list.indexOf(lesson) + 1];
  return html`<div class="player" onKeyDown=${onKey}>
   <div class="stage" aria-live="off">
    <div class="stage-top"><span class="lid">${lesson.id}</span><span class="ltitle">${lesson.th}</span>${lesson.optional ? html`<span class="chip warn">ไม่บังคับ</span>` : null}</div>
    ${beat.evidence && beat.evidence.length ? html`<div class="stage-ev">${beat.evidence.map(function(e){ return html`<${U.Evidence} key=${e} code=${e} />`; })}</div>` : null}
    <${Scene} beat=${beat} progress=${local} revealed=${answered[bi] != null} key=${lesson.id + ':' + bi} />
    ${showCp != null ? html`<div class="cp-layer"><${Checkpoint} key=${'cp' + showCp} ask=${lesson.beats[showCp].ask}
       onAnswered=${function(ok){ var a = Object.assign({}, answered); a[showCp] = ok; setAnswered(a); answeredRef.current = a; }}
       onContinue=${function(){ if(answeredRef.current[showCp] == null){ var a = Object.assign({}, answered); a[showCp] = 'skipped'; setAnswered(a); answeredRef.current = a; } play(); }} /></div>` : null}
    ${atEnd ? html`<div class="cp-layer"><div class="endcard" role="status"><b>จบบท ${lesson.id}</b><span>${lesson.goalTh}</span>
      <div class="cp-actions"><button type="button" class="btn ghost" onClick=${replay}>ดูซ้ำ ↺</button>
       ${next ? html`<button type="button" class="btn" onClick=${function(){ p.onPick(next.id); }}>บทถัดไป ${next.id} ›</button>` : null}
       <button type="button" class="btn ghost" onClick=${function(){ NS.practice.preset({ fromLesson: lesson.id }); g.location.hash = '#train'; }}>ตั้งค่าฝึกต่อ</button></div></div></div>` : null}
   </div>
   ${prefs.captions || !voiced || !prefs.tts && narr === 'tts' ? html`<p class="caption" lang="th">${beat.say}</p>` : null}
   ${narrNote(narr, prefs)}
   <div class="controls">
    <button type="button" class="btn play" onClick=${function(){ playing ? stop() : play(); }} disabled=${waiting != null} aria-label=${playing ? 'หยุดชั่วคราว' : 'เล่น'}>${playing ? '❚❚' : '▶'}</button>
    <button type="button" class="btn ghost" onClick=${function(){ seek(t - 5); }} aria-label="ย้อน 5 วินาที">−5</button>
    <button type="button" class="btn ghost" onClick=${function(){ seek(t + 5); }} aria-label="ข้าม 5 วินาที">+5</button>
    <button type="button" class="btn ghost" onClick=${replay} aria-label="เริ่มบทใหม่">↺</button>
    <span class="time num" aria-label=${'เวลา ' + mmss(t) + ' จาก ' + mmss(total)}>${mmss(t)} / ${mmss(total)}</span>
    <div class="seek"><input type="range" min="0" max=${total} step="0.5" value=${t} aria-label="เลื่อนตำแหน่งบทเรียน"
      onInput=${function(e){ seek(Number(e.target.value)); }} />
     <div class="ticks" aria-hidden="true">${lesson.beats.map(function(b, i){ return html`<i key=${i} class=${b.ask ? 'q' : null} style=${{ left: (b.t / total * 100) + '%' }}></i>`; })}</div></div>
    <select aria-label="ความเร็ว" value=${String(prefs.rate)} onChange=${function(e){ M.setPrefs({ rate: Number(e.target.value) }); if(playing && track.current) track.current.play(tRef.current, Number(e.target.value)); }}>
     ${[0.75, 1, 1.25, 1.5].map(function(r){ return html`<option key=${r} value=${String(r)}>${r}×</option>`; })}</select>
    <button type="button" class=${'btn ghost' + (prefs.captions ? ' on' : '')} aria-pressed=${prefs.captions ? 'true' : 'false'} onClick=${function(){ M.setPrefs({ captions: !prefs.captions }); }}>CC</button>
    <button type="button" class="btn ghost" aria-expanded=${settings ? 'true' : 'false'} onClick=${function(){ setSettings(!settings); }}>เสียง</button>
   </div>
   ${settings ? html`<${SoundSettings} prefs=${prefs} />` : null}
   <div class="beats-nav"><span class="muted">ข้ามไปช่วง:</span>${lesson.beats.map(function(b, i){ return html`<button type="button" key=${i} class=${'chip-btn' + (i === bi ? ' cur' : '') + (b.ask ? ' q' : '')} onClick=${function(){ seek(b.t); }}>${mmss(b.t)}${b.ask ? ' ?' : ''}</button>`; })}</div>
   <button type="button" class="linkish" aria-expanded=${transcript ? 'true' : 'false'} onClick=${function(){ setTranscript(!transcript); }}>${transcript ? 'ซ่อน' : 'แสดง'}คำบรรยายทั้งบท</button>
   ${transcript ? html`<ol class="transcript">${lesson.beats.map(function(b, i){ return html`<li key=${i}><span class="num">${mmss(b.t)}</span> ${b.say}</li>`; })}</ol>` : null}
  </div>`;
 }
 // One line under the caption saying where the voice comes from (null when the recorded MP3 plays).
 function narrNote(narr, prefs){
  var txt = null, warn = false;
  if(narr === 'tts') txt = prefs.tts ? 'เสียงอ่านอัตโนมัติจากเบราว์เซอร์ (ชั่วคราว ยังไม่ใช่เสียงพากย์จริง)' : 'ปิดเสียงอ่านอัตโนมัติอยู่ เล่นพร้อมคำบรรยายแทน';
  else if(narr === 'checking') txt = 'กำลังหาเสียงอ่านภาษาไทยในเครื่องนี้…';
  else if(narr === 'none') txt = 'เครื่องนี้ไม่มีเสียงอ่านภาษาไทย เล่นพร้อมคำบรรยายแทน';
  else if(narr === 'failed'){ txt = 'โหลดเสียงพากย์ไม่สำเร็จ เล่นต่อด้วยคำบรรยาย'; warn = true; }
  else if(narr === 'ttsfailed'){ txt = 'เสียงอ่านของเบราว์เซอร์ใช้ไม่ได้ เล่นต่อด้วยคำบรรยาย'; warn = true; }
  if(!txt) return null;
  return html`<p class=${'narr-note' + (warn ? ' warn' : '')} role=${warn ? 'status' : null} data-narr=${narr}>${txt}</p>`;
 }
 function SoundSettings(p){
  var pr = p.prefs;
  function slider(key, label){ return html`<label class="vol">${label}<input type="range" min="0" max="1" step="0.05" value=${pr[key]} onInput=${function(e){ var o = {}; o[key] = Number(e.target.value); M.setPrefs(o); }} /><span class="num">${Math.round(pr[key] * 100)}%</span></label>`; }
  return html`<div class="panel sound" role="group" aria-label="ตั้งค่าเสียง">
   ${slider('narration', 'เสียงพากย์')}${slider('music', 'เพลง')}${slider('effects', 'เอฟเฟกต์')}
   <label class="vol"><input type="checkbox" checked=${pr.muted} onChange=${function(e){ M.setPrefs({ muted: e.target.checked }); if(e.target.checked) M.music(false); }} /> ปิดเสียงทั้งหมด</label>
   <label class="vol"><input type="checkbox" checked=${pr.tts} onChange=${function(e){ M.setPrefs({ tts: e.target.checked }); }} /> ใช้เสียงอ่านอัตโนมัติภาษาไทยของเบราว์เซอร์ เมื่อยังไม่มีไฟล์เสียงพากย์</label>
   <p class="muted">เสียงเริ่มหลังกดเล่นเท่านั้น ลำดับเสียงพากย์: ไฟล์เสียงที่อัดไว้ → เสียงอ่านภาษาไทยของเบราว์เซอร์ (ถ้ามี) → คำบรรยายอย่างเดียว เสียงอ่านเป็นเสียงมาตรฐานของเครื่อง ไม่ได้เลียนเสียงใคร</p></div>`;
 }

 /* ---------- Lesson tab ---------- */
 function ChapterName(p){
  var l=p.lesson, ids=({V01:['flicker'],V02:['purify'],V03:['retribution'],V04:S.core,V06B:['execute','arrival'],V09:['flicker']})[l.id] || [];
  var reading=({V01:'ฟลิกเกอร์',V02:'เพียวริไฟ',V03:'รีทริบิวชัน',V06B:'เอ็กซิคิวต์ / อะไรเวิล',V07:'พูล ยัวร์เซลฟ์ ทูเก็ทเธอร์'})[l.id];
  return html`<span class="chapter-name"><span class="chapter-icons" aria-hidden="true">${ids.map(function(x){return html`<${U.SpellIcon} key=${x} id=${x} size=${23} decorative=${true} />`;})}${/^V0[78]/.test(l.id)?html`<${U.PytIcon} size=${23} />`:null}</span><span>${l.th}${reading?html` <span class="chapter-reading">(${reading})</span>`:null}</span></span>`;
 }
 function LessonView(p){
  var start = NS.storage.getJSON('lastlesson', 'V00');
  var st = useState(LS.get(start) ? start : 'V00'), id = st[0], setId = st[1];
  var done = progressStore();
  function pick(x){ setId(x); NS.storage.setJSON('lastlesson', x); var el = document.getElementById('player-top'); if(el) try{ el.scrollIntoView({ block: 'start' }); }catch(e){} }
  var total = LS.list.reduce(function(a, l){ return a + l.seconds; }, 0);
  return html`<section aria-labelledby="view-title">
   <div class="vhead"><h2 id="view-title" tabIndex="-1" ref=${p.titleRef}>บทเรียน <small lang="en">Lesson</small></h2>
    <p class="lead">ดูภาพ หยุดทาย แล้วดูเฉลย ${LS.list.length} บท รวม ${Math.floor(total / 60)} นาที ${total % 60} วินาที ดูข้ามบทได้</p></div>
   <div id="player-top"></div>
   <${Player} key=${id} lesson=${LS.get(id)} onPick=${pick} />
   <div class="panel">
    <h3>บทเรียนทั้งหมด <small lang="en">Chapters</small></h3>
    <ol class="chapters pick">${LS.list.map(function(l){ return html`<li key=${l.id}>
     <button type="button" class=${'chap' + (l.id === id ? ' cur' : '')} aria-current=${l.id === id ? 'true' : null} onClick=${function(){ pick(l.id); }}>
      <span class="cid">${l.id}</span><span class="ct"><${ChapterName} lesson=${l} /><small>${l.goalTh}</small></span>
      <span class="cs num">${mmss(l.seconds)}${done[l.id] ? html` <b class="ok" aria-label="ดูจบแล้ว">✓</b>` : null}${l.optional ? html` <em>ไม่บังคับ</em>` : null}</span></button></li>`; })}</ol>
   </div>
  </section>`;
 }

 NS.ui.LessonView = LessonView;
 NS.ui.ChapterName = ChapterName;   // ROUND 07: reused by the mastery panel
 NS.ui._lessonInternals = { judge: judge, newExample: newExample };
})(window);
