/* Radalibar EP.02 · shared UI pieces (React + htm): spell icon, game clock, step-by-step calculation,
   timeline bar, time answer box. All numbers come from RLB_EP02.clock. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02, React = g.React;
 if(!NS || !React || !g.htm) return;
 var html = g.htm.bind(React.createElement);
 var useState = React.useState, useRef = React.useRef, useEffect = React.useEffect;
 var C = NS.clock, S = NS.spells, M = NS.media;

 function T(text){ var r = C.parseClock(text); if(!r.ok) throw new Error('bad time ' + text); return r.ms; }
 function fmtAuto(ms){ return ms % 1000 === 0 ? C.formatClock(ms) : C.formatExact(ms); }
 function castOf(o){
  return C.createCast({ spellId: o.spell, castMs: typeof o.cast === 'number' ? o.cast : T(o.cast), pyt: !!o.pyt,
   stacks: o.pyt ? (o.stacks || 0) : undefined, special: o.special || null });
 }

 /* Evidence label (round 03c). code: an EVIDENCE key, or 'CONVENTION'. Text always, colour is extra. */
 function Evidence(p){
  var e = p.code === 'CONVENTION' ? S.CONVENTION : S.EVIDENCE[p.code];
  if(!e) return null;
  return html`<span class=${'chip evid ev-' + e.tone} data-ev=${p.code} title=${e.en}>${p.prefix || ''}${e.th}</span>`;
 }
 // Short Thai name of a special rule case for chips and tables.
 function specialLabel(c){
  if(!c || !c.special) return null;
  return c.special === 'execute-lethal' ? 'ปิดคิล −40%' : c.special === 'arrival-cancelled' ? 'ยกเลิกเอง' : 'ถูกขัด';
 }
 // Exact / estimated in-game display / tactical call, side by side.
 function ThreeTimes(p){
  var t = C.threeTimes(p.cast);
  return html`<div class="three" role="group" aria-label="เวลาสามแบบ">
   <div class="t3"><span>เวลาที่คำนวณได้</span><b class="num">${t.exact} วินาที</b><${Evidence} code=${p.exactEvidence || 'CALCULATED'} /><small>ใช้ตัดสินว่าพร้อมหรือยัง</small></div>
   <div class="t3"><span>ตัวเลขในเกม (ประมาณ)</span><b class="num">${t.display}</b><${Evidence} code="HYPOTHESIS" /><small>ปัดขึ้นเป็นวินาทีเต็ม</small></div>
   <div class="t3 call"><span>คอลให้ทีม</span><b class="num">+${t.callOffset}</b><${Evidence} code="CONVENTION" /><small>กดวินาทีเต็ม บวก ${t.callOffset} แล้วปัดลง</small></div>
  </div>`;
 }

 /* Spell icon: the real PNG when the manifest has it, otherwise a clearly marked temporary symbol.
    hideName: no letters, no name in labels (for hidden-name study). */
 function SpellIcon(p){
  var sp = S.get(p.id), size = p.size || 56;
  var u = M.iconUrl(p.id);
  var st = useState(false), broken = st[0], setBroken = st[1];
  var label = p.hideName ? 'คาถาที่ซ่อนชื่อ' : (sp.en + ' · ' + sp.th);
  if(u && !broken){
   return html`<img class="sicon" src=${u} width=${size} height=${size} alt=${p.decorative ? '' : label}
     onError=${function(){ M.markFailed(u); setBroken(true); }} />`;
  }
  var pr = sp.priority, shape = pr === 'green' ? html`<circle cx="32" cy="32" r="25" />`
   : pr === 'yellow' ? html`<path d="M32 6 L58 54 H6 Z" />` : html`<rect x="8" y="8" width="48" height="48" rx="6" />`;
  return html`<span class=${'sicon temp pr-' + pr} style=${{ width: size + 'px', height: size + 'px' }}
    role=${p.decorative ? null : 'img'} aria-label=${p.decorative ? null : label + ' (สัญลักษณ์ชั่วคราว)'} aria-hidden=${p.decorative ? 'true' : null}
    title=${p.hideName ? 'สัญลักษณ์ชั่วคราว' : sp.en + ' · สัญลักษณ์ชั่วคราว ไม่ใช่ไอคอนจริง'}>
   <svg viewBox="0 0 64 64" aria-hidden="true">${shape}<text x="32" y=${pr === 'yellow' ? 44 : 39} text-anchor="middle">${p.hideName ? '?' : sp.glyph}</text></svg>
   <i aria-hidden="true">ชั่วคราว</i>
  </span>`;
 }

 /* PYT emblem icon (Rada's PNG). Shows nothing if the file is missing or fails: the text next to it already says PYT. */
 function PytIcon(p){
  var u = M.pytIconUrl(), size = p.size || 28;
  var st = useState(false), broken = st[0], setBroken = st[1];
  if(!u || broken) return null;
  return html`<img class=${p.off ? 'pyticon pyt-off' : 'pyticon'} title="Pull Yourself Together (PYT)"  src=${u} width=${size} height=${size} alt=${p.decorative === false ? 'ตรา Pull Yourself Together (PYT)' : ''}
    onError=${function(){ M.markFailed(u); setBroken(true); }} />`;
 }

 /* Big game clock with highlighted minutes or seconds. `k` changes the key so numbers re-animate. */
 function Clock(p){
  var t = p.time || '--:--', parts = t.split(':'), mm = parts[0].replace(/^0(?=[0-9])/, ''), rest = parts[1] || '--';
  var sec = rest.split('.')[0], cs = rest.split('.')[1];
  return html`<div class=${'gclock ' + (p.size || '')} aria-label=${p.label || ('เวลาเกม ' + mm + ':' + rest)} role="img">
   <span class=${'d min' + (p.hl === 'min' ? ' hl' : '')} key=${'m' + mm}>${mm}</span><span class="colon">:</span><span class=${'d sec' + (p.hl === 'sec' ? ' hl' : '')} key=${'s' + sec}>${sec}</span>${cs != null ? html`<span class="cs">.${cs}</span>` : null}
   ${p.labels ? html`<div class="glabels" aria-hidden="true"><span>นาที</span><span>วินาที</span></div>` : null}
  </div>`;
 }

 /* Step-by-step calculation. progress 0..1 reveals steps in order (deterministic for seek). */
 function calcSteps(o){
  var c = castOf(o), sp = S.get(o.spell), steps = [];
  var castMs = c.castMs, castTxt = fmtAuto(castMs);
  steps.push({ k: 'cast', th: 'กดตอน', val: castTxt, hl: !c.pyt && !c.special && sp.base % 60 === 0 ? 'min' : 'sec' });
  if(c.special){
   var R = S.SPECIAL_RULES[c.special];
   steps.push({ k: 'norm', th: c.pyt ? sp.base + ' × ' + (100 - c.reductionPct) + '%' : 'ปกติ', val: C.formatDuration(c.normalMs) + ' วินาที', text: true });
   steps.push({ k: 'dur', th: R.kind === 'scale' ? 'ปิดคิล × 0.60' : '− 30 (ไม่ต่ำกว่า 40)', val: C.formatDuration(c.durationMs) + ' วินาที', text: true, provisional: c.provisional });
   steps.push({ k: 'exact', th: 'พร้อมจริง', val: C.exactReady(c) });
   steps.push({ k: 'call', th: 'คอล (ปัดลง)', val: C.tacticalCall(c), final: true });
   return { cast: c, steps: steps };
  }
  if(!c.pyt && castMs % 1000 === 0){
   var sec = (castMs / 1000) % 60, sc = C.shortcutFor(sp.base, sec);
   steps.push({ k: 'rule', th: 'ทางลัด', val: sc.th, text: true });
   if(sc.carry){
    var up = Math.ceil(sp.base / 60), back = up * 60 - sp.base;
    steps.push({ k: 'up', th: '+' + up + ' นาที', val: C.formatClock(castMs + up * 60000), hl: 'min' });
    steps.push({ k: 'back', th: '−' + back + ' วินาที', val: C.tacticalCall(c), hl: 'sec', final: true });
   }else{
    steps.push({ k: 'add', th: '+' + C.formatClock(sp.base * 1000).replace(/^0/, ''), val: C.tacticalCall(c), hl: sp.base % 60 === 0 ? 'min' : 'sec', final: true });
   }
   return { cast: c, steps: steps };
  }
  steps.push({ k: 'dur', th: sp.base + ' × ' + (100 - c.reductionPct) + '%', val: C.formatDuration(c.durationMs) + ' วินาที' });
  steps.push({ k: 'exact', th: 'พร้อมจริง', val: C.exactReady(c) });
  steps.push({ k: 'call', th: 'คอล (ปัดลง)', val: C.tacticalCall(c), final: true });
  return { cast: c, steps: steps };
 }
 function CalcSteps(p){
  var r = calcSteps(p.o), n = r.steps.length, prog = p.progress == null ? 1 : p.progress;
  var shown = Math.max(1, Math.min(n, Math.floor(prog * (n + 0.6)) + 1));
  var sp = S.get(p.o.spell);
  return html`<div class="calc">
   <div class="calc-head"><${SpellIcon} id=${sp.id} size=${44} decorative=${true} /><b>${sp.en}</b><span>${sp.th}</span>
    ${p.o.pyt ? html`<span class="chip"><${PytIcon} size=${20} /> PYT ${p.o.stacks || 0} สแต็ก</span>` : null}${r.cast.special ? html`<span class="chip">${specialLabel(r.cast)}</span>` : null}</div>
   <ol class="steps">${r.steps.map(function(s, i){
    var vis = i < shown;
    return html`<li key=${s.k} class=${(vis ? 'on' : 'off') + (s.final ? ' final' : '')} aria-hidden=${vis ? null : 'true'}>
     <span class="sk">${s.th}${s.provisional ? html` <${Evidence} code="HYPOTHESIS" />` : null}</span>${s.text ? html`<span class="sv txt">${s.val}</span>` : html`<${Clock} time=${s.val} hl=${s.hl} size="sm" />`}</li>`; })}
   </ol></div>`;
 }

 /* Timeline bar from cast to ready with markers. */
 function TimelineBar(p){
  var from = p.from, to = p.to, span = Math.max(1, to - from);
  function pos(ms){ return Math.max(0, Math.min(100, (ms - from) / span * 100)) + '%'; }
  var c = p.cast, callMs = C.callSeconds(c) * 1000, now = p.now;
  var ready = now != null && C.isReady(c, now);
  return html`<div class="tl" role="img" aria-label=${'กด ' + fmtAuto(c.castMs) + ' พร้อม ' + C.exactReady(c) + (now != null ? ' ตอนนี้ ' + fmtAuto(now) + (ready ? ' พร้อมแล้ว' : ' ยังไม่พร้อม') : '')}>
   <div class="tl-track"><div class=${'tl-fill' + (ready ? ' done' : '')} style=${{ left: pos(c.castMs), width: 'calc(' + pos(Math.min(now == null ? c.readyMs : now, c.readyMs)) + ' - ' + pos(c.castMs) + ')' }}></div>
    <span class="mk cast" style=${{ left: pos(c.castMs) }}><i>${fmtAuto(c.castMs)}</i></span>
    ${p.hidePinned ? null : html`<span class="mk ready" style=${{ left: pos(c.readyMs) }}><i>${C.exactReady(c)}</i></span>`}
    ${p.showCall && callMs !== c.readyMs ? html`<span class="mk call" style=${{ left: pos(callMs) }}><i>คอล ${C.tacticalCall(c)}</i></span>` : null}
    ${now != null ? html`<span class=${'mk now' + (ready ? ' ok' : '')} style=${{ left: pos(now) }}><i>${fmtAuto(now)}</i></span>` : null}
   </div></div>`;
 }

 /* Time answer: 3–4 digits (434 or 0434) or 5–6 digits for hundredths (071960); "4:34" also works. */
 function TimeAnswer(p){
  var st = useState(''), v = st[0], setV = st[1];
  var er = useState(''), err = er[0], setErr = er[1];
  var ref = useRef(null);
  useEffect(function(){ if(p.autoFocus && ref.current) try{ ref.current.focus({ preventScroll: true }); }catch(e){} }, []);
  function submit(e){
   if(e) e.preventDefault();
   var r = C.parseClock(v);
   if(!r.ok){ setErr(r.th); return; }
   if(p.precision === 'centisecond' && r.precision !== 'centisecond'){ setErr('ตอบเป็นเศษวินาที เช่น 071960'); return; }
   setErr(''); p.onSubmit(r.ms, r.precision);
  }
  return html`<form class="tanswer" onSubmit=${submit}>
   <label class="sr" for=${p.id || 'ta'}>${p.label || 'คำตอบ'}</label>
   <input id=${p.id || 'ta'} ref=${ref} value=${v} inputmode="numeric" autocomplete="off" enterkeyhint="done"
     placeholder=${p.precision === 'centisecond' ? '71960' : '434'} aria-invalid=${err ? 'true' : 'false'} aria-describedby=${(p.id || 'ta') + '-err'}
     onInput=${function(e){ setV(e.target.value.replace(/[^0-9:.,]/g, '').slice(0, 9)); if(err) setErr(''); }} disabled=${p.disabled} />
   <button type="submit" class="btn" disabled=${p.disabled}>ตอบ</button>
   <span class="err" id=${(p.id || 'ta') + '-err'} aria-live="polite">${err}</span>
  </form>`;
 }

 /* ROUND 08b · countdown display. Shows only what the caller's authoritative timer says (leftMs / totalMs); it never
    keeps game time itself. The number is whole seconds (Math.ceil), the thin ring shrinks with the remaining share:
    above 50 % accent · 20–50 % soft warning · below 20 % urgent. number=false gives the ring alone. */
 function Countdown(p){
  var total = Math.max(1, p.totalMs || 1), left = Math.max(0, Math.min(total, p.leftMs || 0)), frac = left / total;
  var size = p.size || 44, r = 20, circ = 2 * Math.PI * r, secs = Math.ceil(left / 1000);
  var tone = frac > 0.5 ? 'ok' : frac > 0.2 ? 'warn' : 'low';
  return html`<span class=${'cd-ring ' + tone + (p.cls ? ' ' + p.cls : '')} id=${p.id || null} data-ms=${Math.round(left)} role="timer" aria-live="off" aria-label=${p.label || ('เหลือ ' + secs + ' วินาที')} style=${{ width: size + 'px', height: size + 'px' }}>
   <svg viewBox="0 0 48 48" aria-hidden="true"><circle class="trk" cx="24" cy="24" r=${r} /><circle class="arc" cx="24" cy="24" r=${r} style=${{ strokeDasharray: circ.toFixed(2), strokeDashoffset: (circ * (1 - frac)).toFixed(2) }} /></svg>
   ${p.number === false ? null : html`<b class="num">${secs}</b>`}</span>`;
 }
 // Exposure meter for memory phases: display only (the question's own timer hides the information). A thin bar for very
 // short exposures (R06), a ring with whole seconds for longer ones.
 function now(){ return g.performance && g.performance.now ? g.performance.now() : Date.now(); }
 function FlashMeter(p){
  var st = useState(p.ms), left = st[0], setLeft = st[1];
  useEffect(function(){
   var t0 = now(), id = setInterval(function(){ var l = Math.max(0, p.ms - (now() - t0)); setLeft(l); if(l <= 0) clearInterval(id); }, 50);
   return function(){ clearInterval(id); };
  }, [p.ms]);
  if(p.bar) return html`<div class="cd-bar" id="flash-meter" role="timer" aria-label="กำลังจะปิด"><i style=${{ width: (100 * left / p.ms).toFixed(1) + '%' }}></i></div>`;
  return html`<${Countdown} id="flash-meter" leftMs=${left} totalMs=${p.ms} size=${40} label="ข้อมูลจะถูกปิด" />`;
 }

 NS.ui = Object.assign(NS.ui || {}, { Countdown: Countdown, FlashMeter: FlashMeter, html: html, T: T, fmtAuto: fmtAuto, castOf: castOf, Evidence: Evidence, specialLabel: specialLabel, ThreeTimes: ThreeTimes, SpellIcon: SpellIcon, PytIcon: PytIcon, Clock: Clock,
  calcSteps: calcSteps, CalcSteps: CalcSteps, TimelineBar: TimelineBar, TimeAnswer: TimeAnswer });
})(window);
