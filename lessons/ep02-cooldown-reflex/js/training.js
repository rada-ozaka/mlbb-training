/* Radalibar EP.02 · Training (round 05; ROUND 07 adds Memory M01–M08, Situations S01–S08, the chapter 10 stages and
   the final examination; H04/H05 screens live in js/match-ui.js): Core Quick Start, Guided and Normal practice for the
   Recognition (R01–R07) and Calculation (C01–C09) drills, plus the Reflex Challenges (H01–H03),
   the warm-up and chapter mastery. Scoring rules live in js/challenge.js (score-1.1.0).
   Stored: settings, weak-spell tally, mastery window, best scores, an unfinished-run marker.
   The accepted answer lives in memory only: no label, colour, attribute or order reveals it before submit.
   ROUND 08b: the drill catalogue is replaced by a small Training hub (Quick Start, four skills, three secondary
   screens). Every hub start uses gen-2.0.0 (cfg.gen = 2); ranked H01–H03, H04/H05 plan-1.0.0 and shared links are
   unchanged. After answering, the next-question button sits in a fixed bottom bar (.q-actions) so it never needs a
   scroll; countdowns use the shared ring (NS.ui.Countdown), whole seconds on screen, milliseconds inside. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02, React = g.React;
 if(!NS || !React || !g.htm || !NS.ui || !NS.questions || !NS.practice || !NS.challenge) return;
 var html = g.htm.bind(React.createElement);
 var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useCallback = React.useCallback;
 var C = NS.clock, S = NS.spells, Q = NS.questions, P = NS.practice, M = NS.media, U = NS.ui, H = NS.challenge;

 var SET_LABEL = { core: 'คาถาหลัก 3 ชนิด', all: 'ทั้ง 12 ชนิด', g120: 'กลุ่ม 120 วินาที', g90: 'กลุ่ม 90 วินาที', g75: 'กลุ่ม 75 วินาที', g50: 'กลุ่ม 50 วินาที', g35: 'กลุ่ม 35 วินาที', one: 'คาถาเดียว' };
 var MS = NS.questionsMatch || null;
 function now(){ return g.performance && g.performance.now ? g.performance.now() : 0; }
 function newCode(){
  var n = 0;
  try{ var a = new Uint32Array(1); g.crypto.getRandomValues(a); n = a[0]; }catch(e){ n = Math.floor(Math.random() * 4294967296); }
  return Q.codeFrom(n);
 }
 function fmtAuto(ms){ return (ms % 1000 === 0 ? C.formatClock(ms) : C.formatExact(ms)).replace(/^0(?=[0-9])/, ''); }
 // UX: minutes without a leading zero on screen (4:34); stored values and answers are unchanged
 function fmtC(ms){ return C.formatClock(ms).replace(/^0(?=[0-9])/, ''); }
 function fmtX(ms){ return C.formatExact(ms).replace(/^0(?=[0-9])/, ''); }
 // gen-2.0.0: when K/D/A is given, the stack count is never shown in the question (the player works it out)
 function stateTh(f){ return f.pyt ? (f.kda ? 'PYT · K/D/A ' + kdaTxt(f.kda) : 'PYT ' + f.stacks + ' สแต็ก') : 'ไม่มีตรา'; }
 function kdaTxt(x){ return x.k + '/' + x.d + '/' + x.a; }
 function Kda(p){ var x = p.x; return html`<span class="kda num" aria-label=${'คิล ' + x.k + ' ตาย ' + x.d + ' แอสซิสต์ ' + x.a}><small>K/D/A</small> <b>${x.k}</b>/<b class="kd-d">${x.d}</b>/<b>${x.a}</b></span>`; }
 function Who(p){ return p.who ? html`<p class="q-who"><b>${p.who}</b></p>` : null; }
 function specialTh(f){ return f.special ? S.SPECIAL_RULES[f.special].th : null; }
 function spellsOf(q){ return (q.media || []).filter(function(x){ return x !== 'pyt'; }); }
 function correctLabel(q){
  var a = q.answer;
  if(q.kind === 'choice' || q.kind === 'binary') return q.choices[a.index] || (q.choiceSpells ? S.get(q.choiceSpells[a.index]).en : '');
  if(q.kind === 'time') return a.precision === 'second' ? fmtC(a.ms) : fmtX(a.ms);
  if(q.kind === 'int') return q.drill === 'C04' ? ':' + (a.value < 10 ? '0' : '') + a.value : String(a.value) + (q.facts.ask === 'percent' ? '%' : q.facts.ask === 'stacks' ? ' สแต็ก' : '');
  if(q.kind === 'dec') return (a.centis / 100).toFixed(2) + ' วินาที';
  if(q.kind === 'sort') return q.facts.spells.map(function(id, i){ return S.get(id).en + ' ' + a.buckets[i]; }).join(' · ');
  if(q.kind === 'steps') return q.parts.map(function(pt){ return partLabel(pt, pt.answer.index); }).join(' · ');
  return '';
 }
 // UX: a time label is shown without a needless leading zero (08:44 → 8:44); the stored label and answer are unchanged
 function noLead(l){ return typeof l === 'string' ? l.replace(/^0(?=[0-9]:)/, '') : l; }
 function partLabel(pt, i){ return pt.choices[i] || (pt.choiceSpells && S.get(pt.choiceSpells[i]) ? S.get(pt.choiceSpells[i]).en : '');
 }

 // Preload the icons a question shows; resolves when each has loaded or failed (or after 2.5 s).
 // The response timer starts only after this, so a slow icon never costs time.
 function preload(q){
  var urls = (q.media || []).map(function(id){ return id === 'pyt' ? M.pytIconUrl() : M.iconUrl(id); }).filter(Boolean);
  if(!urls.length || typeof g.Image !== 'function') return Promise.resolve();
  return Promise.race([
   Promise.all(urls.map(function(u){ return new Promise(function(res){ var im = new g.Image(); im.onload = function(){ res(); }; im.onerror = function(){ M.markFailed(u); res(); }; im.src = u; }); })),
   new Promise(function(res){ setTimeout(res, 2500); })
  ]);
 }

 /* ---------- question visuals ---------- */
 function SpellBig(p){
  var sp = S.get(p.id);
  return html`<div class="q-spell"><${U.SpellIcon} id=${p.id} size=${p.size || 104} hideName=${p.hideName} />${p.hideName ? html`<b class="q-sname">?</b>` : html`<b class="q-sname">${sp.en}</b>`}</div>`;
 }
 function PytLine(p){
  var f = p.f; if(!f.pyt && !f.special) return html`<div class="q-pyt none"><${U.PytIcon} off=${true} size=${22} /> ไม่มีตรา PYT</div>`;
  return html`<div class="q-pyt">${f.pyt ? (f.kda ? html`<${U.PytIcon} size=${28} /><span>มี PYT</span><${Kda} x=${f.kda} />` : html`<${U.PytIcon} size=${28} /><span>PYT <b class="num">${f.stacks}</b> สแต็ก</span>`) : html`<span><${U.PytIcon} off=${true} size=${22} /> ไม่มีตรา PYT</span>`}${f.special ? html`<span class="chip">${specialTh(f)}</span>` : null}</div>`;
 }
 function CastTime(p){ return html`<div class="q-time"><span>${p.label || 'กดตอน'}</span><${U.Clock} time=${fmtAuto(p.ms)} size="lg" label=${(p.label || 'กดตอน') + ' ' + fmtAuto(p.ms)} /></div>`; }
 function Caster(p){
  var f = p.f;
  return html`<li class="q-caster"><b class="who">${p.label}</b><${U.SpellIcon} id=${f.spell} size=${40} decorative=${true} /><span class="nm">${S.get(f.spell).en}</span>
   <span class="st">${f.pyt ? html`<${U.PytIcon} size=${20} />` : html`<${U.PytIcon} size=${20} off=${true} />`}${stateTh(f)}</span><span class="num tm">กด ${fmtAuto(f.cast)}</span></li>`;
 }
 function Evidence(p){
  if(!p.q.castInfo || !p.q.castInfo.special) return null;
  return html`<p class="evrow">${p.q.evidence.map(function(e){ return html`<${U.Evidence} key=${e} code=${e} />`; })}</p>`;
 }
 /* ---------- ROUND 07 visuals: memory cards, scoreboards, event logs, situations ---------- */
 function MaskCard(p){ return html`<div class="q-memo masked" aria-label="ข้อมูลถูกปิดแล้ว"><span class="mask">?</span><b>${p.th || 'ถูกปิดแล้ว ตอบจากความจำ'}</b>${p.labels ? html`<span class="muted small">${p.labels.join(' · ')}</span>` : null}</div>`; }
 function MemoRows(p){
  return html`<ul class="q-casters memo">${p.rows.map(function(r, i){ return html`<li key=${i} class="q-caster"><b class="who">${r.label}</b><${U.SpellIcon} id=${r.spell} size=${40} decorative=${true} /><span class="nm">${S.get(r.spell).en}</span>
   <span class="st"><${U.PytIcon} size=${20} off=${!r.pyt} />${stateTh(r)}</span><span class="num tm">${r.pos ? r.pos + ' · ' : ''}กด ${fmtAuto(r.cast)}</span></li>`; })}</ul>`;
 }
 var PYT_TH = { yes: 'มี PYT', no: 'ไม่มีตรา', unknown: 'ไม่รู้' };
 function Board(p){
  return html`<table class="q-board"><caption class="muted small">สกอร์บอร์ดฝั่งศัตรู</caption><thead><tr><th scope="col">ผู้เล่น</th><th scope="col">K/D/A</th><th scope="col">ตรา</th></tr></thead>
   <tbody>${p.rows.map(function(r, i){ return html`<tr key=${i} class=${i === p.target && p.mark ? 'tgt' : ''}><th scope="row">${r.label}</th><td class="num">${r.k}/${r.d}/${r.a}</td><td class=${'pyt-' + r.pyt}>${r.pyt !== 'unknown' ? html`<${U.PytIcon} size=${18} off=${r.pyt === 'no'} /> ` : null}${PYT_TH[r.pyt]}</td></tr>`; })}</tbody></table>`;
 }
 var EV_TH = { kill: 'คิล', assist: 'แอสซิสต์', death: 'ตาย', cast: 'กด' };
 function EventLog(p){
  var L = p.log, rows = L.events.map(function(e){ return { at: e.at, th: e.label + ' ' + EV_TH[e.type] }; }).concat([{ at: L.cast.at, th: L.cast.label + ' กด ' + S.get(L.cast.spell).en, cast: true }])
   .sort(function(a, b){ return a.at - b.at || (a.cast ? 1 : 0) - (b.cast ? 1 : 0); });
  return html`<ol class="q-log" aria-label="บันทึกเหตุการณ์">${rows.map(function(r, i){ return html`<li key=${i} class=${r.cast ? 'cast' : ''}><span class="num">${fmtC(r.at)}</span> ${r.th}</li>`; })}</ol>`;
 }
 var INFO_TH = MS ? MS.INFO_TH : {};
 function sitLine(x){ return x.info === 'exact' ? (x.pyt ? 'PYT ' + x.stacks + ' สแต็ก' : 'ไม่มีตรา') : INFO_TH[x.info]; }
 function SitCard(p){ var x = p.x; return html`<div class="q-sit"><${U.SpellIcon} id=${x.spell} size=${56} decorative=${true} /><div><b>${x.label}</b> ใช้ <b>${S.get(x.spell).en}</b> ตอน <b class="num">${fmtC(x.cast)}</b><br /><span class=${'chip' + (x.info === 'exact' ? '' : ' warn')}>${x.info === 'exact' ? html`<${U.PytIcon} size=${18} off=${!x.pyt} /> ` : null}${sitLine(x)}</span></div></div>`; }
 function Timeline(p){
  var m = p.m;
  return html`<div class="q-match"><p class="small muted">${m.people.map(function(x){ return x.label + ': ' + S.get(x.spell).en + ' · ' + (x.pyt ? 'PYT (เริ่มที่ ' + x.start + ' สแต็ก)' : 'ไม่มีตรา'); }).join(' · ')}</p>
   <ol class="q-log">${m.timeline.map(function(e, i){ return html`<li key=${i} class=${e.type === 'cast' ? 'cast' : ''}><span class="num">${fmtC(e.at)}</span> ${e.label} ${e.type === 'cast' ? 'กด ' + S.get(e.spell).en + (e.pyt ? ' (PYT ' + e.stacks + ')' : '') : EV_TH[e.type]}${p.replay && e.type === 'cast' ? html` <b class="num ok-t">→ พร้อม ${fmtX(e.ready)}</b>` : null}</li>`; })}</ol></div>`;
 }
 function Scene(p){
  var x = p.x;
  return html`<div class="q-scene"><${U.SpellIcon} id=${x.spell} size=${72} decorative=${true} hideName=${p.hideName} />
   <p><b>${x.label}</b>${x.posEn ? html` ที่ <b>${x.posEn}</b>` : null}${x.cue ? html` ที่จุด <b class="cue">${x.cue}</b> <span class="muted small">(${x.cueTh})</span>` : null} ใช้ <b>${S.get(x.spell).en}</b> ตอน <b class="num">${fmtC(x.cast)}</b> · <${U.PytIcon} size=${18} off=${!x.pyt} /> ${x.pyt ? 'PYT ' + x.stacks + ' สแต็ก' : 'ไม่มีตรา'}</p></div>`;
 }
 function VisualMS(p){
  var q = p.q, f = q.facts, masked = p.masked;
  switch(q.drill){
   case 'M01': case 'M02': case 'M03': case 'M04':
    return masked ? html`<${MaskCard} labels=${f.memo.rows.length > 1 ? f.memo.rows.map(function(r){ return r.label; }) : null} />` : html`<${MemoRows} rows=${f.memo.rows} />`;
   case 'M05': return html`<${Board} rows=${f.board} target=${f.target} mark=${false} />`;
   case 'M06': return masked ? html`<${MaskCard} labels=${f.board.map(function(r){ return r.label; })} />` : html`<${Board} rows=${f.board} target=${f.target} mark=${false} />`;
   case 'M07': return masked ? html`<${MaskCard} th="บันทึกถูกปิดแล้ว" />` : html`<${EventLog} log=${f.log} />`;
   case 'M08': return null;   // the voice cue is rendered by QuestionView
   case 'S01': return html`<div class="q-sitwrap"><${SitCard} x=${f.sit} /><p class="q-now">เปิดไฟต์ <b class="num">${fmtC(f.engage)}</b></p></div>`;
   case 'S02': return html`<div class="q-sitwrap">${f.radar.map(function(x, i){ return html`<${SitCard} key=${i} x=${x} />`; })}<p class="q-now">ตอนนี้ <b class="num">${fmtC(f.now)}</b></p></div>`;
   case 'S03': return html`<div class="q-sitwrap"><${SitCard} x=${f.sit} /><p class="q-now">${f.objective}${f.fight != null ? html` · ตีตอน <b class="num">${fmtC(f.fight)}</b>` : ' · วางแผนล่วงหน้า'}</p></div>`;
   case 'S04': case 'S06': return masked ? html`<${MaskCard} />` : html`<${Scene} x=${f.scene} />`;
   case 'S05': return html`<div class="q-sitwrap"><div class="q-sit"><${U.SpellIcon} id=${f.fog.spell} size=${56} decorative=${true} /><div>${f.fog.line}</div></div></div>`;
   case 'S07': return html`<div class="q-sitwrap"><p class="q-scene-t"><b>${f.scene.label}</b> ใช้ <b>${S.get(f.scene.spell).en}</b> ตอน <b class="num">${fmtC(f.scene.cast)}</b> · <${U.PytIcon} size=${18} off=${!f.scene.pyt} /> ${f.scene.pyt ? 'PYT ' + f.scene.stacks + ' สแต็ก' : 'ไม่มีตรา'}</p><p class="muted small">คอลเงียบ: ปักไอคอน + เวลา (ไม่พิมพ์ชื่อ)</p></div>`;
   case 'S08': return html`<${Timeline} m=${f.match} replay=${!!p.result} />`;
  }
  return null;
 }
 function Visual(p){
  var q = p.q, f = q.facts;
  if(/^[MS]/.test(q.drill)) return html`<${VisualMS} q=${q} masked=${p.masked} result=${p.result} />`;
  switch(q.drill){
   case 'R01': return html`<${SpellBig} id=${f.spell} hideName=${f.hideName} />`;
   case 'R06': return p.masked ? html`<div class="q-spell masked" aria-label="คาถาถูกปิดแล้ว"><span class="mask">?</span><b class="q-sname">ถูกปิดแล้ว</b></div>` : html`<${SpellBig} id=${f.spell} hideName=${f.hideName} />`;
   case 'R04': return html`<${SpellBig} id=${f.spell} />`;
   case 'R02': return html`<div class="q-big num">${f.base} <small>วินาที</small></div>`;
   case 'R05': case 'R03': return null;
   case 'R07': return html`<div class="q-card">${f.pytIcon ? html`<${U.PytIcon} size=${56} />` : null}<p>${f.th}</p></div>`;
   case 'C01': case 'C04': case 'C05': return html`<div class="q-cast"><${Who} who=${f.who} /><${SpellBig} id=${f.spell} size=${88} /><${PytLine} f=${f} /><${CastTime} ms=${f.cast} />
     ${f.events ? html`<p class="q-event">${f.events.map(function(e, i){ return html`<span key=${i}>${fmtC(e.at)} ได้${e.type === 'kill' ? 'คิล' : 'แอสซิสต์'} 1 ครั้ง (หลังกด)</span>`; })}</p>` : null}</div>`;
   case 'C02': return html`<div class="q-cast"><${SpellBig} id=${f.spell} size=${88} /><${PytLine} f=${f} /><div class="q-dur">ใช้เวลา <b class="num">${C.formatDuration(f.durationMs)}</b> วินาที</div><${CastTime} ms=${f.readyExact} label="พร้อมจริง" /></div>`;
   case 'C03': return html`<div class="q-cast"><${SpellBig} id=${f.spell} size=${88} /><${PytLine} f=${f} /><${CastTime} ms=${f.cast} /><${CastTime} ms=${f.now} label="ตอนนี้" /></div>`;
   case 'C06': return html`<div class="q-cast"><${Who} who=${f.who} /><${SpellBig} id=${f.spell} size=${88} /><${PytLine} f=${f} /><div class="q-dur">คูลดาวน์พื้นฐาน <b class="num">${S.get(f.spell).base}</b> วินาที</div></div>`;
   case 'C07': return html`<div class="q-card"><${Who} who=${f.who} /><${U.PytIcon} size=${48} /><div class="q-kda" aria-label=${'คิล ' + f.kills + ' ตาย ' + f.deaths + ' แอสซิสต์ ' + f.assists}><span><b class="num">${f.kills}</b><small>K</small></span>/<span><b class="num">${f.deaths}</b><small>D</small></span>/<span><b class="num">${f.assists}</b><small>A</small></span></div></div>`;
   case 'C08': return html`<ul class="q-casters">${f.casters.map(function(c, i){ return html`<${Caster} key=${i} f=${c} label=${'ศัตรู ' + 'AB'[i]} />`; })}</ul>`;
   case 'C09': return html`<ul class="q-casters">${f.casters.map(function(c, i){ return html`<${Caster} key=${i} f=${c} label=${'ศัตรู ' + (i + 1)} />`; })}</ul>`;
  }
  return null;
 }

 /* ---------- answer inputs ---------- */
 // ROUND 05b: a 150 ms input guard after each question appears stops a double tap from answering the next one.
 // Timing is unchanged: response time still runs from when the question was shown.
 var GUARD_MS = 150;
 function Choices(p){
  var q = p.q;
  var ag = useState(false), armed = ag[0], setArmed = ag[1];
  useEffect(function(){ var t = setTimeout(function(){ setArmed(true); }, GUARD_MS); return function(){ clearTimeout(t); }; }, [q.id]);
  return html`<div class=${'answers n' + q.choices.length} role="group" aria-label="ตัวเลือก">${q.choices.map(function(l, i){
   var cls = 'ans';
   if(p.result){ if(i === q.answer.index) cls += ' right'; else if(i === p.result.resp) cls += ' wrong'; }
   var sp = q.choiceSpells ? q.choiceSpells[i] : null;
   return html`<button key=${i} type="button" class=${cls} data-i=${i} disabled=${!!p.result || p.locked || !armed} onClick=${function(){ if(armed) p.onAnswer(i); }}>
    ${sp ? html`<${U.SpellIcon} id=${sp} size=${44} hideName=${q.facts.hideName} decorative=${!q.facts.hideName && !!l} />` : null}<span>${l ? noLead(l) : 'คาถา ' + (i + 1)}</span></button>`; })}</div>`;
 }
 var KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];
 function maskTime(d, precision){
  var n = precision === 'centisecond' ? 6 : 4, s = d.length === n - 1 ? '0' + d : (d + '______').slice(0, n);
  return s.slice(0, 2).replace(/^0(?=[0-9])/, '') + ':' + s.slice(2, 4) + (n === 6 ? '.' + s.slice(4, 6) : '');
 }
 function Keypad(p){
  var q = p.q, st = useState(''), v = st[0], setV = st[1], er = useState(''), err = er[0], setErr = er[1];
  var max = q.kind === 'time' ? (q.answer.precision === 'centisecond' ? 6 : 4) : q.kind === 'int' ? 2 : 6;
  var dot = q.kind === 'dec';
  var vr = useRef(v); vr.current = v;
  function press(k){
   if(p.result || p.locked) return;
   setErr('');
   if(k === '⌫') return setV(function(x){ return x.slice(0, -1); });
   if(k === '.'){ if(dot) setV(function(x){ return x.indexOf('.') >= 0 || !x ? x : x + '.'; }); return; }
   setV(function(x){ if(dot){ var parts = x.split('.'); if(parts[1] != null ? parts[1].length >= 2 : parts[0].length >= 3) return x; return x + k; } return x.length >= max ? x : x + k; });
  }
  function submit(){
   if(p.result || p.locked) return;
   var prob = Q.inputProblem(q, vr.current);
   if(prob){ setErr(prob); return; }
   p.onAnswer(vr.current);
  }
  useEffect(function(){
   function onKey(e){
    if(e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if(/^[0-9]$/.test(e.key)) press(e.key); else if(e.key === 'Backspace') press('⌫'); else if(e.key === '.' || e.key === ',') press('.');
    else if(e.key === 'Enter'){ e.preventDefault(); submit(); } else return;
    e.preventDefault();
   }
   g.addEventListener('keydown', onKey);
   return function(){ g.removeEventListener('keydown', onKey); };
  });
  var shown = q.kind === 'time' ? maskTime(v, q.answer.precision) : (v || (q.kind === 'int' ? '__' : '__.__'));
  return html`<div class="keypad-wrap">
   <div class="kp-display num" role="status" aria-live="polite" aria-label=${'คำตอบที่พิมพ์ ' + (v || 'ยังว่าง')}>${shown}${q.kind === 'dec' ? html`<small> วินาที</small>` : q.kind === 'int' && q.facts.ask === 'percent' ? html`<small> %</small>` : null}</div>
   <div class="kp-hint muted small">${q.kind === 'time' ? (q.answer.precision === 'centisecond' ? 'พิมพ์ 5–6 หลัก เช่น 71960' : 'พิมพ์ 3–4 หลัก เช่น 434 หรือ 0434') : q.kind === 'int' ? 'พิมพ์ตัวเลข' : 'เช่น 105.60'}</div>
   <div class="keypad" role="group" aria-label="แป้นตัวเลข">${KEYS.map(function(k){
    var off = k === '.' && !dot;
    return html`<button key=${k} type="button" class="kp" disabled=${off || !!p.result || p.locked} aria-label=${k === '⌫' ? 'ลบ' : k === '.' ? 'จุดทศนิยม' : k} onClick=${function(){ press(k); }}>${off ? '' : k}</button>`; })}</div>
   <button type="button" class="btn kp-go" disabled=${!!p.result || p.locked || !v} onClick=${submit}>ตอบ</button>
   <p class="err" aria-live="polite">${err}</p>
  </div>`;
 }
 function Sorter(p){
  var q = p.q, ids = q.facts.spells;
  var st = useState(ids.map(function(){ return null; })), put = st[0], setPut = st[1];
  var sel = useState(0), cur = sel[0], setCur = sel[1];
  function place(b, idx){
   if(p.result || p.locked) return;
   var i = idx == null ? cur : idx; if(i == null) return;
   var nx = put.slice(); nx[i] = b; setPut(nx);
   var next = nx.indexOf(null); setCur(next >= 0 ? next : null);
  }
  var done = put.every(function(x){ return x != null; });
  return html`<div class="sorter">
   <div class="cards" role="group" aria-label="การ์ดคาถา">${ids.map(function(id, i){
    var cls = 'scard' + (cur === i ? ' cur' : '') + (put[i] != null ? ' placed' : '');
    if(p.result) cls += put[i] === q.answer.buckets[i] ? ' right' : ' wrong';
    return html`<button key=${id} type="button" class=${cls} draggable=${!p.result} aria-pressed=${cur === i ? 'true' : 'false'}
      onDragStart=${function(e){ try{ e.dataTransfer.setData('text/plain', String(i)); }catch(x){} setCur(i); }}
      disabled=${!!p.result} onClick=${function(){ setCur(i); }}><${U.SpellIcon} id=${id} size=${40} decorative=${true} /><span>${S.get(id).en}</span>${put[i] != null ? html`<b class="num">${put[i]}</b>` : null}</button>`; })}</div>
   <div class="buckets" role="group" aria-label="กลุ่มเวลา">${q.facts.buckets.map(function(b){
    return html`<button key=${b} type="button" class="bucket" disabled=${!!p.result || cur == null}
      onDragOver=${function(e){ e.preventDefault(); }} onDrop=${function(e){ e.preventDefault(); var i = +(e.dataTransfer && e.dataTransfer.getData('text/plain')); place(b, isNaN(i) ? null : i); }}
      onClick=${function(){ place(b); }}><b class="num">${b}</b><small>วินาที</small></button>`; })}</div>
   <button type="button" class="btn" disabled=${!done || !!p.result || p.locked} onClick=${function(){ p.onAnswer(put.slice()); }}>ส่งคำตอบ</button>
  </div>`;
 }

 // ROUND 07: several parts answered in order (S04 position → spell → time, M04 interruption → recall, …).
 function Steps(p){
  var q = p.q, st = useState([]), picks = st[0], setPicks = st[1];
  var ag = useState(false), armed = ag[0], setArmed = ag[1];
  var k = p.result ? q.parts.length : picks.length;
  useEffect(function(){ setArmed(false); var t = setTimeout(function(){ setArmed(true); }, GUARD_MS); return function(){ clearTimeout(t); }; }, [q.id, picks.length]);
  function pick(i){
   if(!armed || p.result || p.locked) return;
   var nx = picks.concat([i]); setPicks(nx);
   if(nx.length === q.parts.length) p.onAnswer(nx);
  }
  var done = q.parts.slice(0, k), cur = p.result ? null : q.parts[k], resp = p.result ? p.result.resp || [] : picks;
  return html`<div class="steps">
   <ol class="step-done">${done.map(function(pt, i){ var ok = p.result ? resp[i] === pt.answer.index : null;
    return html`<li key=${i} class=${ok == null ? '' : ok ? 'ok' : 'bad'}><span>${pt.promptTh}</span> <b>${pt.choiceSpells && !pt.choices[resp[i]] ? html`<${U.SpellIcon} id=${pt.choiceSpells[resp[i]]} size=${28} decorative=${true} />` : partLabel(pt, resp[i])}</b>${p.result && !ok ? html` <span class="muted small">→ ${partLabel(pt, pt.answer.index)}</span>` : null}</li>`; })}</ol>
   ${cur ? html`<div class="step-cur"><p class="step-q" id="step-q">${cur.promptTh} <span class="muted small">(${k + 1}/${q.parts.length})</span></p>
    <div class=${'answers n' + cur.choices.length} role="group" aria-label=${cur.promptTh}>${cur.choices.map(function(l, i){
     var sp = cur.choiceSpells ? cur.choiceSpells[i] : null;
     return html`<button key=${q.id + k + i} type="button" class="ans" data-i=${i} disabled=${p.locked || !armed} onClick=${function(){ pick(i); }}>${sp ? html`<${U.SpellIcon} id=${sp} size=${44} hideName=${!!cur.hideName} decorative=${!cur.hideName && !!l} />` : null}<span>${l || 'ไอคอน ' + (i + 1)}</span></button>`; })}</div></div>` : null}
  </div>`;
 }
 // ROUND 07 · M08: the cast is spoken by the browser's Thai voice. The text equivalent is always offered; once it is
 // shown, or if no Thai voice can speak, the question is not scored (voice memory was not exercised).
 function VoiceCue(p){
  var q = p.q, st = useState('wait'), state = st[0], setState = st[1];
  var said = useRef(false);
  useEffect(function(){
   var alive = true, stop = function(){};
   if(!M.speechSupported()){ setState('none'); p.onFallback('ไม่มีเสียงพูดในเบราว์เซอร์นี้ ใช้ข้อความแทน จึงไม่นับคะแนน'); return; }
   stop = M.findThaiVoice(function(v){
    if(!alive) return;
    if(!v){ setState('none'); p.onFallback('ไม่พบเสียงภาษาไทยในเครื่องนี้ ใช้ข้อความแทน จึงไม่นับคะแนน'); return; }
    var fail = function(){ if(!alive) return; setState('none'); p.onFallback('เสียงพูดทำงานไม่สำเร็จ ใช้ข้อความแทน จึงไม่นับคะแนน'); };
    var ok = M.sayLine(q.facts.voice.th, v, function(){ if(alive) setState('done'); }, fail);
    if(ok){ said.current = true; setState('speaking'); var safety = setTimeout(function(){ if(alive) setState(function(x){ return x === 'speaking' ? 'done' : x; }); }, 10000); var st0 = stop; stop = function(){ clearTimeout(safety); st0(); }; }   // some mobile browsers never fire onend else { setState('none'); p.onFallback('เสียงพูดปิดอยู่หรือใช้ไม่ได้ ใช้ข้อความแทน จึงไม่นับคะแนน'); }
   }, 1500);
   return function(){ alive = false; stop(); M.cancelSpeech(); };
  }, [q.id]);
  useEffect(function(){ if(state === 'done' || state === 'none' || state === 'text') p.onReady(); }, [state]);
  var showText = state === 'none' || state === 'text';
  return html`<div class="q-voice" role="group" aria-label="เสียงบอกการกด">
   <p class="vstate">${state === 'speaking' ? '🔊 กำลังพูด… ฟังให้ดี' : state === 'done' ? '🔊 พูดจบแล้ว ตอบจากความจำ' : state === 'wait' ? 'กำลังเตรียมเสียง…' : 'ข้อความแทนเสียง (ไม่นับคะแนน)'}</p>
   ${showText ? html`<p class="vtext" id="voice-text">${q.facts.voice.text}</p>` : !p.result ? html`<button type="button" class="btn ghost sm" id="voice-totext" onClick=${function(){ setState('text'); M.cancelSpeech(); p.onFallback('เลือกดูข้อความแทนเสียง จึงไม่นับคะแนน'); }}>แสดงเป็นข้อความแทน (ไม่นับคะแนน)</button>` : html`<p class="vtext">${q.facts.voice.text}</p>`}
  </div>`;
 }

 /* ---------- one question ---------- */
 // ROUND 08b · after answering, the verdict and the answer stay in view and the actions sit in a fixed bottom bar
 // (.q-actions): the next-question button never needs a scroll and keeps the same place on every question. The bar
 // arms after GUARD_MS so a double tap on an answer cannot skip the result; the next question's answers have their own guard.
 function Actions(p){
  var ag = useState(false), armed = ag[0], setArmed = ag[1];
  useEffect(function(){ var t = setTimeout(function(){ setArmed(true); }, GUARD_MS); return function(){ clearTimeout(t); }; }, []);
  return html`<div class="qa-space" aria-hidden="true"></div><div class="q-actions" role="group" aria-label="ไปต่อ"><div class="qa-in">
   ${p.onRetry ? html`<button type="button" class="btn ghost" id="q-retry" disabled=${!armed} onClick=${function(){ if(armed) p.onRetry(); }}>ลองอีกครั้ง</button>` : null}
   <button type="button" class="btn" id="q-next" disabled=${!armed} onClick=${function(){ if(armed) p.onNext(); }}>${p.label}</button></div></div>`;
 }
 function QuestionView(p){
  var q = p.q, cfg = p.cfg;
  var ld = useState(true), loading = ld[0], setLoading = ld[1];
  var mk = useState(false), masked = mk[0], setMasked = mk[1];
  var rs = useState(null), result = rs[0], setResult = rs[1];
  var tl = useState(null), left = tl[0], setLeft = tl[1];
  var hs = useState(false), hint = hs[0], setHint = hs[1];
  var ps = useState(false), paused = ps[0], setPaused = ps[1];
  var locked = useRef(false), shownAt = useRef(0), pausedAt = useRef(0), remain = useRef(null), iconFail = useRef(false), failWhy = useRef(null);
  var verdictRef = useRef(null);
  var vf = useState(null), setVoiceFail = vf[1];
  function onVoiceFallback(why){ if(!iconFail.current){ iconFail.current = true; failWhy.current = why; setVoiceFail(why); } }
  // M08: the answers appear once the line was spoken (or replaced by text); the response time starts then
  var vr = useState(false), voiceReady = vr[0], setVoiceReady = vr[1];
  useEffect(function(){ setVoiceReady(false); }, [q.id, p.attempt]);
  function onVoiceReady(){ if(!voiceReady){ shownAt.current = now(); setVoiceReady(true); } }
  var timed = cfg.timer > 0 && cfg.mode !== 'guided' && !p.retry;
  useEffect(function(){
   var alive = true;
   preload(q).then(function(){
    if(!alive) return;
    // An icon-only question whose icon did not load cannot count (the learner saw a stand-in).
    iconFail.current = !!q.facts.hideName && spellsOf(q).some(function(id){ return !M.iconUrl(id); });
    if(iconFail.current) failWhy.current = 'ไอคอนโหลดไม่สำเร็จ';
    shownAt.current = now(); setLoading(false);
   });
   return function(){ alive = false; };
  }, [q.id, p.attempt]);
  // Practice pauses while the page is hidden and waits for an explicit "เล่นต่อ"; hidden time is not response time.
  useEffect(function(){
   function vis(){ if(document.hidden && !locked.current && !paused){ pausedAt.current = now(); setPaused(true); } }
   document.addEventListener('visibilitychange', vis);
   return function(){ document.removeEventListener('visibilitychange', vis); };
  }, [paused]);
  function resume(){ shownAt.current += now() - pausedAt.current; setPaused(false); }
  // Lightning Recall: mask after the flash.
  useEffect(function(){
   if(loading || !q.facts.flashMs) return;   // R06 and the ROUND 07 memory drills
   var t = setTimeout(function(){ setMasked(true); }, q.facts.flashMs);
   return function(){ clearTimeout(t); };
  }, [loading, q.id, p.attempt]);
  var finish = useCallback(function(resp, timeout){
   if(locked.current) return;           // double taps and late timers are ignored
   locked.current = true;
   var ok = !timeout && Q.check(q, resp);
   var r = { resp: resp, correct: ok, timeout: !!timeout, ms: Math.max(0, now() - shownAt.current), unscored: iconFail.current };
   setResult(r); p.onResult(r);
  }, [q.id, p.attempt]);
  // The deadline is authoritative (performance.now); the ring only displays what is left (ms precision kept).
  useEffect(function(){
   if(!timed || loading || result || paused) return;
   if(remain.current == null) remain.current = cfg.timer * 1000;
   var end = now() + remain.current;
   setLeft(remain.current);
   var id = setInterval(function(){ var r = end - now(); remain.current = Math.max(0, r); setLeft(Math.max(0, r)); if(r <= 0){ clearInterval(id); finish(null, true); } }, 100);
   return function(){ clearInterval(id); };
  }, [timed, loading, result, paused, q.id]);
  // Brief feedback: a right answer moves on by itself.
  useEffect(function(){
   if(!result || !result.correct || cfg.feedback !== 'brief' || p.retry) return;
   var t = setTimeout(p.onNext, 900); return function(){ clearTimeout(t); };
  }, [result]);
  // The verdict (with the right answer) is brought into view when it is above or below the visible area.
  useEffect(function(){ if(result && verdictRef.current && verdictRef.current.scrollIntoView) try{ verdictRef.current.scrollIntoView({ block: 'nearest' }); }catch(e){} }, [result]);
  if(loading) return html`<div class="qv loading" role="status">กำลังโหลด…</div>`;
  if(paused) return html`<div class="qv paused" role="dialog" aria-labelledby="pause-h"><h3 id="pause-h">หยุดไว้ชั่วคราว</h3><p class="muted">ออกจากหน้านี้ระหว่างฝึก เวลาที่ไม่ได้อยู่ในหน้าไม่นับ</p><button type="button" class="btn big" id="resume" onClick=${resume}>เล่นต่อ</button></div>`;
  var showAnswers = (!q.facts.flashMs || masked) && (!q.facts.voice || voiceReady || !!result);
  var input = !showAnswers ? html`<div class="answers wait muted">จำไว้…</div>`
   : q.kind === 'steps' ? html`<${Steps} key=${q.id + p.attempt} q=${q} result=${result} locked=${locked.current} onAnswer=${finish} />`
   : q.kind === 'sort' ? html`<${Sorter} key=${q.id + p.attempt} q=${q} result=${result} locked=${locked.current} onAnswer=${finish} />`
   : (q.kind === 'time' || q.kind === 'int' || q.kind === 'dec') ? html`<${Keypad} key=${q.id + p.attempt} q=${q} result=${result} locked=${locked.current} onAnswer=${finish} />`
   : html`<${Choices} q=${q} result=${result} locked=${locked.current} onAnswer=${finish} />`;
  var full = cfg.feedback !== 'brief' || (result && !result.correct);
  var flashing = !!q.facts.flashMs && !masked && !result;
  return html`<div class=${'qv' + (result ? (result.correct ? ' is-right' : ' is-wrong') : '')} data-drill=${q.drill}>
   <div class="q-prompt">
    <div class="q-meta"><span class="chip">${Q.drill(q.drill).th}</span>${!q.scored || iconFail.current ? html`<span class="chip warn" id="q-unscored" title=${q.unscoredReasonTh || failWhy.current || 'ไอคอนโหลดไม่สำเร็จ'}>ไม่นับคะแนน</span>` : null}${p.retry ? html`<span class="chip">ลองอีกครั้ง ไม่นับ</span>` : null}
     ${flashing ? html`<${U.FlashMeter} key=${q.id + p.attempt} ms=${q.facts.flashMs} bar=${q.facts.flashMs < 2000} />` : null}
     ${timed && !result && left != null ? html`<${U.Countdown} id="q-timer" cls="q-timer" leftMs=${left} totalMs=${cfg.timer * 1000} size=${40} />` : null}</div>
    <${Visual} q=${q} masked=${masked} result=${result} />
    ${q.facts.voice ? html`<${VoiceCue} key=${q.id + p.attempt} q=${q} result=${result} onFallback=${onVoiceFallback} onReady=${onVoiceReady} />` : null}
    ${q.facts.cueMissing ? html`<p class="muted small" id="cue-missing">ไม่พบ cue จุดพุ่มจาก EP.01 ข้อนี้จึงถามแค่เวลา</p>` : null}
    <h3 class="q-ask" id="q-ask">${q.promptTh}</h3>
    ${q.hintTh && !result ? (hint ? html`<p class="hint" role="note">${q.hintTh}</p>` : html`<button type="button" class="btn ghost sm" onClick=${function(){ setHint(true); }}>ดูวิธีคิด</button>`) : null}
   </div>
   <div class="q-input">${input}
    ${result ? html`<div class="feedback" role="status" aria-live="assertive">
      <p class=${'verdict ' + (result.correct ? 'ok' : 'bad')} ref=${verdictRef}><span aria-hidden="true">${result.correct ? '✓' : '✗'}</span> ${result.correct ? 'ถูกต้อง' : result.timeout ? 'หมดเวลา' : 'ยังไม่ถูก'}${result.correct ? null : q.kind === 'steps' && Array.isArray(result.resp) ? html` · ถูก <b class="num">${result.resp.filter(function(x, i){ return x === q.parts[i].answer.index; }).length}/${q.parts.length}</b> ส่วน · คำตอบ <b class="num">${correctLabel(q)}</b>` : q.kind === 'sort' && Array.isArray(result.resp) ? html` · วางถูก <b class="num">${result.resp.filter(function(x, i){ return x === q.answer.buckets[i]; }).length}/${q.answer.buckets.length}</b> ใบ (ดูกรอบสี)` : html` · คำตอบ <b class="num">${correctLabel(q)}</b>`}${p.gain ? html` <span class="gain num" aria-label=${'ได้ ' + p.gain.points + ' คะแนน'}>+${p.gain.points}</span>` : null}</p>
      ${p.gain && p.gain.shotcaller ? html`<p class="muted small gain-line">คอลทีม: ตำแหน่ง/คาถา/เวลา ${p.gain.base} · ${p.gain.all ? 'ถูกครบ ความเร็ว +' + p.gain.speed : 'ไม่ครบ ไม่มีโบนัสความเร็ว'} · ไม่มีคอมโบ (เพดาน 1,000)</p>` : null}
      ${p.gain && !p.gain.shotcaller ? html`<p class="muted small gain-line">พื้นฐาน 500${p.gain.speed ? ' · เร็ว +' + p.gain.speed : ' · ความเร็วไม่ได้โบนัส'}${p.gain.combo ? ' · คอมโบ ' + p.gain.streak + ' +' + p.gain.combo : ''}${p.gain.exact ? ' · เวลาจริง +' + p.gain.exact : ''} · เวลา ${(p.gain.ms / 1000).toFixed(2)} วินาที (${H.PROFILE_TH[p.gain.profile]})</p>` : null}
      ${full ? html`<details class="explain-box" id="q-explain" open=${!result.correct}><summary>ดูคำอธิบาย</summary><p class="explain">${q.explainTh}</p>
       ${q.steps ? html`<ol class="qsteps">${q.steps.map(function(s, i){ return html`<li key=${i}><span>${s.th}</span><b class="num">${s.val}</b></li>`; })}</ol>` : null}
       <${Evidence} q=${q} /></details>` : null}
      </div>
      <${Actions} label=${p.last ? 'ดูสรุป' : 'ข้อต่อไป'} onNext=${p.onNext} onRetry=${p.onRetry} />` : null}
   </div>
  </div>`;
 }

 /* ---------- session ---------- */
 // ROUND 08c · unlimited sets keep a small copy of each answered question: what the summary, the statistics record
 // (progress.attemptRecord, challenge.mistakeTag) and the "missed" list read. The rest (scenario rows, player lists)
 // is dropped, so memory grows by a few hundred bytes per answer instead of a whole question.
 var SIG_KEEP = 300, KEEP_FULL = 30;   // the last 30 answers keep the whole question ("ทำซ้ำ" in the summary)
 function slimQ(q){
  if(!q) return q;
  var c = q.castInfo, f = q.facts || {};
  return { id: q.id, drill: q.drill, kind: q.kind, version: q.version, precision: q.precision, scored: q.scored, promptTh: q.promptTh,
   choices: q.choices ? q.choices.slice() : q.choices, answer: q.answer, media: q.media ? q.media.slice(0, 4) : q.media,
   evidence: Array.isArray(q.evidence) ? q.evidence.slice(0, 6) : q.evidence, scoring: q.scoring,
   castInfo: c ? { baseSeconds: c.baseSeconds, castMs: c.castMs, readyMs: c.readyMs, reductionPct: c.reductionPct, pyt: c.pyt } : c,
   facts: { spell: f.spell, events: f.events ? true : undefined }, answerLabel: correctLabel(q), slim: true };
 }
 function Session(p){
  var cfg = p.cfg, seed = p.seed;
  // Round 06: a planned set (cfg.plan, from Statistics) names each item's drill and spell and why it is there.
  var usedSig = useRef({}), sigCount = useRef(0);
  // ROUND 08b · R06 (gen-2.0.0): the exposure gets shorter after two right answers in a row (1.5 → 1.2 → 1.0 → 0.8 →
  // 0.6 s) and one step longer after a miss. The stage is part of the question (facts.stage), so a set code replays
  // the same way for the same answers.
  function qFor(plan, i, prevSig, r06){
   var base = cfg.gen === 2 ? Object.assign({}, cfg, { r06Stage: r06 ? r06.stage : 0 }) : cfg;
   if(!plan) return Q.sessionQuestion(base, seed, i, prevSig);
   var it = plan[i], c = Object.assign({}, base, { drills: [it.drill] }, it.cfg || {}, it.spell ? { spellSet: 'one', focusSpell: it.spell } : {});
   // round 06b: a fresh scenario each time a skill repeats; never the same question twice in a row, and not one
   // already seen in this set while another can be made
   var q = null, first = null;
   for(var k = 0; k < 8; k++){ q = Q.makeQuestion(it.drill, seed + '-p' + i + (k ? 'r' + k : ''), c); if(!first && q.signature !== prevSig) first = q; if(q.signature !== prevSig && !usedSig.current[q.signature]) break; }
   if(q.signature === prevSig || usedSig.current[q.signature]) q = first || q;
   // ROUND 08c: an unlimited set keeps only the most recent signatures (bounded memory)
   if(cfg.endless && ++sigCount.current > SIG_KEEP){ usedSig.current = {}; sigCount.current = 1; }
   usedSig.current[q.signature] = 1;
   return q;
  }
  var st = useState(function(){ var plan = cfg.plan ? cfg.plan.slice() : null; return { i: 0, plan: plan, q: qFor(plan, 0, null, null), results: [], attempt: 0, retry: false, answered: false, score: 0, streak: 0, best: 0, gain: null, r06: { stage: 0, run: 0 } }; }), s = st[0], set = st[1];
  var total = cfg.endless ? 0 : s.plan ? s.plan.length : (cfg.count || 0);
  var scoring = cfg.mode !== 'guided' && !!H;   // assisted practice is never scored
  var headRef = useRef(null);
  useEffect(function(){ if(headRef.current) try{ headRef.current.focus({ preventScroll: true }); }catch(e){} }, [s.i, s.attempt]);
  function onResult(r){
   var counts = s.q.scored && !r.unscored;
   set(function(o){
    if(o.answered) return o;   // one result per showing
    var gain = null, streak = o.streak;
    if(!o.retry && counts && scoring && o.q.scoring === 'shotcaller'){
     // ROUND 07 · S04: partial points, speed only when all three parts are right, no combo (streak unchanged)
     var okParts = o.q.parts.map(function(pt, j){ return Array.isArray(r.resp) && r.resp[j] === pt.answer.index; });
     gain = H.scoreShotcaller(okParts, r.ms, false); gain.ms = r.ms; gain.profile = 'multi';
    } else if(!o.retry && counts && scoring){
     if(r.correct){ gain = H.scoreCorrect({ ms: r.ms, profile: H.profileFor(o.q), streakBefore: o.streak, exact: false, noSpeed: H.profileFor(o.q) === 'none' }); gain.ms = r.ms; gain.profile = H.profileFor(o.q); streak = gain.streak; }
     else streak = 0;
    }
    var res = o.retry ? o.results : o.results.concat([{ id: o.q.id, drill: o.q.drill, q: o.q, resp: r.resp, correct: r.correct, ms: r.ms, timeout: r.timeout, scored: counts, points: gain ? gain.points : 0, block: o.plan && o.plan[o.i] ? o.plan[o.i].block || null : null }]);
    // ROUND 08c: in an unlimited set, answers older than the last KEEP_FULL keep only a small copy of the question
    if(!o.retry && (cfg.endless || !cfg.count && !o.plan) && res.length > KEEP_FULL){ var j = res.length - 1 - KEEP_FULL; if(!res[j].q.slim){ res[j] = Object.assign({}, res[j], { q: slimQ(res[j].q) }); } }
    // Planned sets repeat a missed item once, after two other items.
    var plan = o.plan;
    if(plan && !o.retry && !r.correct && !plan[o.i].repeat && !cfg.noRepeat){ plan = plan.slice(); var at = Math.min(plan.length, o.i + 3); plan.splice(at, 0, { drill: plan[o.i].drill, spell: plan[o.i].spell, why: 'repeat', repeat: true }); }
    var r06 = o.r06;
    if(!o.retry && o.q.drill === 'R06' && cfg.gen === 2){ r06 = r.correct ? (o.r06.run + 1 >= 2 ? { stage: Math.min(Q.R06_STAGES.length - 1, o.r06.stage + 1), run: 0 } : { stage: o.r06.stage, run: o.r06.run + 1 }) : { stage: Math.max(0, o.r06.stage - 1), run: 0 }; }
    return Object.assign({}, o, { plan: plan, results: res, answered: true, gain: gain, streak: streak, best: Math.max(o.best, streak), score: o.score + (gain ? gain.points : 0), r06: r06 });
   });
   if(!s.retry){ P.noteResult(spellsOf(s.q), r.correct); if(scoring && counts) H.recordMastery(s.q.drill, r.correct); }
  }
  var sRef = useRef(s); sRef.current = s;
  function next(){
   var o = sRef.current;
   if(!o.answered) return;
   var i = o.i + 1;
   var n = cfg.endless ? 0 : o.plan ? o.plan.length : (cfg.count || 0);
   if(n && i >= n){ p.onDone(o.results, false, { score: o.score, best: o.best, scoring: scoring }); return; }
   // ROUND 08c · unlimited Memory: the next item is made now, from its position (progressive ladder, P.memoryItem);
   // items already played are dropped from the plan so it never grows (the plan keeps a window of two).
   var plan = o.plan;
   if(cfg.endless && plan){ plan = plan.slice(); while(plan.length <= i) plan.push(P.memoryItem(cfg.memLevel || 'auto', plan.length, 0)); for(var k = 0; k < i - 1; k++) plan[k] = null; }
   set(Object.assign({}, o, { i: i, plan: plan, q: qFor(plan, i, o.q.signature, o.r06), attempt: 0, retry: false, answered: false, gain: null }));
  }
  function retry(){ set(function(o){ return Object.assign({}, o, { attempt: o.attempt + 1, retry: true, answered: false, gain: null }); }); }
  var right = s.results.filter(function(r){ return r.correct && r.scored; }).length, scoredN = s.results.filter(function(r){ return r.scored; }).length;
  // the set code and generator version stay on the element (for diagnostics and tests), not in the player-facing text
  return html`<section class="session" aria-label="กำลังฝึก" data-seed=${seed} data-gen=${s.q.version || Q.GEN_VERSION}>
   <div class="s-bar">
    <button type="button" class="btn ghost sm" onClick=${function(){ var o = sRef.current; p.onDone(o.results, true, { score: o.score, best: o.best, scoring: scoring }); }}>${total ? 'ออก' : 'จบ'}</button>
    <span class="s-prog" ref=${headRef} tabIndex="-1">ข้อ <b class="num">${s.i + 1}</b>${total ? html`/<span class="num">${total}</span>` : null}</span>
    <span class="s-score">ถูก <b class="num">${right}</b>/<span class="num">${scoredN}</span>${scoring ? html` · <b class="num" id="s-points">${s.score}</b> คะแนน${s.streak >= 2 ? html` · คอมโบ <b class="num">${s.streak}</b>` : null}` : null}</span>
    ${cfg.mode === 'guided' ? html`<span class="s-mode chip">มีตัวช่วย</span>` : null}
   </div>
   ${total ? html`<div class="s-track" aria-hidden="true"><i style=${{ width: (100 * (s.i + (s.answered ? 1 : 0)) / total) + '%' }}></i></div>` : null}
   ${s.plan ? html`<p class="small plan-why" id="plan-why">${WHY_TH[s.plan[s.i].why] || ''}${s.plan[s.i].block ? ' · ' + BLOCK_TH[s.plan[s.i].block] : ''}</p>` : null}
   <${QuestionView} key=${s.q.id + ':' + s.attempt} q=${s.q} cfg=${cfg} attempt=${s.attempt} retry=${s.retry} last=${!!total && s.i + 1 >= total} gain=${s.gain}
     onResult=${onResult} onNext=${next} onRetry=${retry} />
  </section>`;
 }

 var WHY_TH = { weak: 'ข้อนี้มาจาก: จุดอ่อน', due: 'ข้อนี้มาจาก: ถึงกำหนดทบทวน', mixed: 'ข้อนี้มาจาก: ผสมทั่วไป', check: 'ข้อนี้มาจาก: เช็กเรื่องที่ทำได้ดีแล้ว', repeat: 'ข้อนี้มาจาก: ทวนข้อที่เพิ่งพลาด', final: 'ข้อสอบรวม',
  'level-easy': 'ความจำ · ง่าย (เป้าเดียว ดูนาน)', 'level-normal': 'ความจำ · ปกติ (สองเป้า มี K/D/A)', 'level-hard': 'ความจำ · ยาก (หลายเป้า ดูสั้น)' };
 var BLOCK_TH = {}; (H.FINAL_BLOCKS || []).forEach(function(b, i){ BLOCK_TH[b.id] = 'ชุด ' + (i + 1) + '/5 · ' + b.th; });
 function Summary(p){
  var r = p.results, scored = r.filter(function(x){ return x.scored; }), right = scored.filter(function(x){ return x.correct; });
  var avg = scored.length ? Math.round(scored.reduce(function(a, x){ return a + x.ms; }, 0) / scored.length / 100) / 10 : null;
  var extra = p.extra || {};
  var missed = r.filter(function(x){ return !x.correct; });
  var st = useState(null), redo = st[0], setRedo = st[1];
  if(redo) return html`<section class="session"><div class="s-bar"><button type="button" class="btn ghost sm" onClick=${function(){ setRedo(null); }}>‹ กลับไปสรุป</button><span>ทำข้อที่พลาดซ้ำ (ไม่นับ)</span></div>
   <${QuestionView} key=${redo.id + ':redo'} q=${redo} cfg=${Object.assign({}, p.cfg, { timer: 0 })} attempt=${1} retry=${true} last=${true} onResult=${function(){}} onNext=${function(){ setRedo(null); }} onRetry=${function(){ setRedo(null); setTimeout(function(){ setRedo(redo); }, 0); }} /></section>`;
  var ex = extra.exam, fin = extra.final;
  return html`<section class="panel summary" aria-labelledby="sum-h">
   <h3 id="sum-h" tabIndex="-1">${fin ? 'ผลข้อสอบรวม 50 ข้อ (10.3)' : ex ? 'ผลทดสอบความชำนาญ ' + ex.id : 'สรุปการฝึก'}</h3>
   ${fin ? html`<div class="exam-res" id="final-res">${!fin.saved ? html`<p class="notice small">ออกก่อนครบ 50 ข้อ จึงไม่บันทึกผลข้อสอบรวม</p>`
     : html`<p><b class="stars-big">${fin.rank || 'ฝึกต่อ'}</b> ถูก <b class="num">${fin.correct}</b>/50${fin.rank ? '' : ' · ต้องถูกอย่างน้อย 30 ข้อจึงได้แรงก์ C'} · เฉลี่ย ${fin.meanCorrectMs == null ? '—' : (fin.meanCorrectMs / 1000).toFixed(2) + ' วินาที'}</p>
       <ul class="small blocks">${H.FINAL_BLOCKS.map(function(b){ var x = fin.blocks[b.id] || { n: 0, ok: 0 }; return html`<li key=${b.id}>${b.th}: ${x.ok}/${x.n}</li>`; })}</ul>
       <p class="muted small">ดีที่สุดในเครื่องนี้: ${fin.best.rank || 'ฝึกต่อ'} · ถูก ${fin.best.correct}/50 · แรงก์: S++ 49–50 · S+ 48 · S 45–47 · A 42–44 · B 38–41 · C 30–37</p>
       ${fin.legacy ? html`<p class="muted small" id="final-legacy">ผลข้อสอบรวมชุดเดิม (ก่อนปรับข้อสอบ) ยังเก็บไว้: ${fin.legacy.rank || 'ฝึกต่อ'} · ถูก ${fin.legacy.correct}/50 · ไม่นำมาเทียบกับชุดใหม่</p>` : null}`}</div>` : null}
   ${ex ? html`<div class="exam-res" id="exam-res">${ex.early || !ex.saved ? html`<p class="notice small">ออกก่อนครบ จึงไม่บันทึกผลทดสอบ</p>`
     : html`<p><b class="stars-big" aria-label=${ex.stars + ' ดาว'}>${starText(ex.stars)}</b> ${ex.stars ? ex.stars + ' ดาว' : 'ยังไม่ถึง 1 ดาว (ต้องถูก 80%)'} · ถูก ${(100 * ex.accuracy).toFixed(1)}% · เฉลี่ย ${ex.meanCorrectMs == null ? '—' : (ex.meanCorrectMs / 1000).toFixed(2) + ' วินาที'}</p>
       <p class="muted small">ผลดีที่สุดของบทนี้: ${starText(ex.best.stars)}</p>`}</div>` : null}
   ${scored.length ? html`<div class="sum-big"><div><b class="num">${right.length}<span class="of">/${scored.length}</span></b><small>ถูก (ข้อที่นับ)</small></div>
    <div><b class="num">${Math.round(100 * right.length / scored.length)}%</b><small>ความแม่นยำ</small></div>
    <div><b class="num">${avg}</b><small>วินาทีต่อข้อ (เฉลี่ย)</small></div>
    ${extra.scoring ? html`<div><b class="num" id="sum-points">${extra.score}</b><small>คะแนน · คอมโบสูงสุด ${extra.best}</small></div>` : null}</div>`
    : html`<div class="sum-big"><div><b class="num">${r.length}</b><small>ข้อที่ทำ</small></div><div><b id="sum-unscored">ไม่นับคะแนน</b><small>ไม่มีข้อที่นับคะแนนในชุดนี้</small></div></div>`}
   ${r.length !== scored.length ? html`<p class="muted small">มี ${r.length - scored.length} ข้อที่ไม่นับคะแนน (เช่น ซ่อนชื่อ = จำจากไอคอน)</p>` : null}
   ${missed.length ? html`<h4>ข้อที่พลาด</h4><ul class="missed">${missed.map(function(x, i){ return html`<li key=${i}><span>${Q.drill(x.drill).th} · ${x.q.promptTh}</span> <span class="muted">คำตอบ ${x.q.answerLabel || correctLabel(x.q)}</span> ${x.q.slim ? null : html`<button type="button" class="btn ghost sm" onClick=${function(){ setRedo(x.q); }}>ทำซ้ำ</button>`}</li>`; })}</ul>` : r.length ? html`<p class="ok-line">ไม่พลาดเลย</p>` : null}
   <div class="row">
    <button type="button" class="btn" onClick=${p.onSame}>เล่นชุดเดิมอีกครั้ง</button>
    <button type="button" class="btn ghost" onClick=${p.onNew}>ชุดใหม่</button>
    <button type="button" class="btn ghost" id="sum-hub" onClick=${p.onSetup}>กลับหน้าฝึก</button>
   </div>
   <p class="muted small">รหัสชุดโจทย์ <b class="num">${p.seed}</b> (ใส่ในตั้งค่าการฝึกเพื่อเล่นชุดเดิม) · ผลเก็บในหน้าสถิติ</p>
  </section>`;
 }

 /* ---------- ROUND 08b · settings screen (secondary): general options + an optional custom set ---------- */
 function Setup(p){
  var cfg = p.cfg, set = p.set;
  var focus = cfg.focusSpell ? S.get(cfg.focusSpell) : null;
  var cd = useState(''), code = cd[0], setCode = cd[1];
  function sel(k, label, opts, id){ return html`<label>${label}<select id=${id || ('tr-' + k)} value=${String(cfg[k])} onChange=${function(e){ var v = e.target.value; set(k, /^(count|timer)$/.test(k) ? Number(v) : v); }}>
   ${opts.map(function(o){ return html`<option key=${String(o[0])} value=${String(o[0])}>${o[1]}</option>`; })}</select></label>`; }
  function toggleDrill(id){ var d = cfg.drills.slice(), i = d.indexOf(id); if(i >= 0){ if(d.length > 1) d.splice(i, 1); } else d.push(id); set('drills', d); }
  function toggleFav(id){ var f = cfg.favs.slice(), i = f.indexOf(id); if(i >= 0) f.splice(i, 1); else f.push(id); set('favs', f); }
  var codeOk = !code || Q.validCode(code.toUpperCase());
  // Only active drills are offered; retired ones (Q.RETIRED) keep their history in Statistics.
  var drills = Q.DRILLS.filter(function(d){ return Q.isActive(d.id); }).sort(function(a, b){ var fa = cfg.favs.indexOf(a.id) >= 0, fb = cfg.favs.indexOf(b.id) >= 0; return fa === fb ? 0 : fa ? -1 : 1; });
  return html`<div class="setup">
   <div class="panel filters">
    <h3>ทุกโหมดฝึก</h3>
    <div class="form">
     ${sel('count', 'จำนวนข้อ', [[10, '10 ข้อ'], [20, '20 ข้อ'], [30, '30 ข้อ'], [50, '50 ข้อ'], [0, 'ไม่จำกัด']])}
     ${sel('input', 'วิธีตอบ', [['choices', '4 ตัวเลือก'], ['keypad', 'แป้นตัวเลข']])}
     ${sel('answer', 'ตอบแบบ', [['tactical', 'เวลาคอล (mm:ss)'], ['exact', 'เวลาจริง (mm:ss.xx)']])}
     ${sel('timer', 'จับเวลา', [[0, 'ไม่จับเวลา'], [20, '20 วินาทีต่อข้อ'], [10, '10 วินาทีต่อข้อ']])}
     ${sel('feedback', 'เฉลย', [['full', 'อธิบายทุกข้อ'], ['brief', 'สั้น (ถูกแล้วไปต่อเอง)']])}
     ${sel('mode', 'ตัวช่วย', [['normal', 'ปกติ'], ['guided', 'มีตัวช่วย (ไม่จับเวลา ไม่นับคะแนน)']])}
     <label class="tg"><input type="checkbox" checked=${cfg.hideName} onChange=${function(e){ set('hideName', e.target.checked); }} /> ซ่อนชื่อคาถา (จำจากไอคอน${M.iconScoringEnabled() ? '' : ' ไม่นับคะแนน'})</label>
    </div>
    <p class="muted small">เริ่มเร็วใช้ค่ามาตรฐานเสมอ ค่าที่ตั้งไว้ที่นี่ไม่ถูกเปลี่ยน</p>
   </div>
   <details class="panel custom" id="custom-drills" open=${p.openCustom}>
    <summary>สร้างชุดฝึกเอง</summary>
    <div class="form">
     ${sel('spellSet', 'คาถา', P.CHOICES.spellSet.filter(function(x){ return x !== 'one' || focus; }).map(function(x){ return [x, x === 'one' && focus ? 'คาถาเดียว: ' + focus.en : SET_LABEL[x]]; }))}
     ${sel('pyt', 'ตรา PYT', [['off', 'ไม่มี'], ['on', 'มี'], ['mixed', 'สุ่ม']])}
     ${sel('special', 'กรณีพิเศษ', [['off', 'ปิด'], ['on', 'เปิด (Execute ปิดคิล · Arrival ยกเลิก)']])}
     ${sel('snapshot', 'Snapshot', [['off', 'ปิด'], ['on', 'มีคิลหลังกด']])}
     ${sel('weights', 'สุ่มคาถา', [['priority', 'ตามความสำคัญ'], ['balanced', 'เท่ากันทุกตัว'], ['weak', 'เน้นตัวที่พลาดบ่อย']])}
    </div>
    <ul class="drill-list">${drills.map(function(d){
     var on = cfg.drills.indexOf(d.id) >= 0, fav = cfg.favs.indexOf(d.id) >= 0;
     return html`<li key=${d.id} class=${'drill' + (on ? ' on' : '')} data-drill=${d.id}>
      <label class="dpick"><input type="checkbox" checked=${on} onChange=${function(){ toggleDrill(d.id); }} /><span><b>${d.th}</b> <span class="muted small">${d.goalTh}</span></span></label>
      <div class="dact"><button type="button" class=${'btn ghost sm star' + (fav ? ' on' : '')} aria-pressed=${fav ? 'true' : 'false'} aria-label=${(fav ? 'เอาออกจากรายการโปรด ' : 'เพิ่มในรายการโปรด ') + d.th} onClick=${function(){ toggleFav(d.id); }}>${fav ? '★' : '☆'}</button>
       <button type="button" class="btn ghost sm" onClick=${function(){ p.onStart({ drills: [d.id] }); }}>เล่น</button></div></li>`; })}</ul>
    <div class="startbar">
     <label>รหัสชุดโจทย์ (ไม่ใส่ก็ได้)<input id="tr-code" value=${code} maxLength="6" autocomplete="off" autocapitalize="characters" aria-invalid=${codeOk ? 'false' : 'true'} onInput=${function(e){ setCode(e.target.value.replace(/[^0-9a-zA-Z]/g, '').slice(0, 6)); }} />
      <span class="err" aria-live="polite">${codeOk ? '' : 'รหัสมี 6 ตัว ใช้ A–Z (ไม่มี I O L) และ 2–9'}</span></label>
     <button type="button" class="btn big" id="tr-start" disabled=${!codeOk} onClick=${function(){ p.onStart({ code: code ? code.toUpperCase() : null }); }}>เริ่มชุดนี้ · ${cfg.count ? cfg.count + ' ข้อ' : 'ไม่จำกัด'}</button>
    </div>
   </details>
   <p class="muted small">ฝึกจุดพุ่มได้ที่ <a href="../ep01-bush-callouts/#train">EP.01 Bush Callout System › ฝึกจำ</a></p>
  </div>`;
 }

 /* ---------- Reflex Challenges (round 05): H01 60 Seconds, H02 Survival, H03 Perfect 30 ---------- */
 function wall(){ return Date.now(); }   // deadlines use wall-clock elapsed time (survives tab hiding and device sleep)
 function poolUrls(preset){ return Q.poolFor(preset).map(function(id){ return M.iconUrl(id); }).concat([M.pytIconUrl()]).filter(Boolean); }
 function preloadUrls(urls){
  if(!urls.length || typeof g.Image !== 'function') return Promise.resolve();
  return Promise.race([Promise.all(urls.map(function(u){ return new Promise(function(res){ var im = new g.Image(); im.onload = function(){ res(); }; im.onerror = function(){ M.markFailed(u); res(); }; im.src = u; }); })), new Promise(function(res){ setTimeout(res, 2500); })]);
 }
 function ChallengeRun(p){
  var mode = H.MODES[p.mode];
  var rs = useState(function(){ return H.start({ mode: p.mode, preset: p.preset, seed: p.seed, now: wall(), overrides: { iconScoring: M.iconScoringEnabled() }, questions: p.questions, planVersion: p.planVersion, meta: p.meta }); }), run = rs[0], setRun = rs[1];
  var runRef = useRef(run); runRef.current = run;
  var ph = useState('ready'), phase = ph[0], setPhase = ph[1];
  var fl = useState(null), flash = fl[0], setFlash = fl[1];
  var cf = useState(false), confirmExit = cf[0], setConfirmExit = cf[1];
  var tk = useState(0), setTick = tk[1];
  var doneRef = useRef(false);
  function apply(fn){ var nx = fn(runRef.current); if(nx !== runRef.current){ runRef.current = nx; setRun(nx); } return nx; }
  function begin(){
   if(p.onBegin) p.onBegin();   // ROUND 07: H04/H05 mark the first started attempt here
   setPhase('loading');
   preloadUrls(poolUrls(run.preset)).then(function(){
    NS.storage.setJSON('run', { mode: p.mode, preset: p.preset, seed: String(p.seed).slice(0, 40), at: wall() });   // cleared at the end; left behind = refresh or abandon
    setPhase('play');
   });
  }
  // Present each question once its icons are ready; response time and deadlines start here.
  useEffect(function(){
   if(phase !== 'play' || !run.q || run.presentedAt != null || run.ended) return;
   var alive = true, q = run.q;
   preload(q).then(function(){ if(alive) apply(function(st){ return H.present(st, q.id, wall()); }); });
   return function(){ alive = false; };
  }, [phase, run.q && run.q.id, run.presentedAt]);
  // Elapsed-time check (not tick counting): expiry and timeouts are decided by H.tick from the wall clock.
  useEffect(function(){
   if(phase !== 'play') return;
   var id = setInterval(function(){ apply(function(st){ return H.tick(st, wall()); }); setTick(function(x){ return x + 1; }); }, 100);
   function vis(){ apply(function(st){ return document.hidden ? H.hide(st, wall()) : H.show(st, wall()); }); }
   document.addEventListener('visibilitychange', vis);
   return function(){ clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, [phase]);
  useEffect(function(){
   if(!run.ended || doneRef.current) return;
   doneRef.current = true;
   NS.storage.setJSON('run', null);
   p.onDone(run);
  }, [run.ended]);
  useEffect(function(){ if(!flash) return; var t = setTimeout(function(){ setFlash(null); }, 650); return function(){ clearTimeout(t); }; }, [flash]);
  function answer(qid, resp){
   var before = runRef.current, n = before.items.length;
   var after = apply(function(st){ return H.submit(st, qid, resp, wall()); });
   if(after.items.length > n){
    var it = after.items[after.items.length - 1];
    setFlash(it.correct ? { ok: true, th: '+' + it.points } : { ok: false, th: p.mode === 'H01' ? '−3 วินาที' : p.mode === 'H02' ? 'เสียหนึ่งชีวิต' : p.mode === 'H03' ? 'พลาด' : 'ไม่ถูก' });
   }
  }
  function exit(){ if(!confirmExit){ setConfirmExit(true); setTimeout(function(){ setConfirmExit(false); }, 3000); return; } apply(function(st){ return H.abandon(st, wall()); }); }
  var nowMs = wall(), left = H.timeLeftMs(run, nowMs);
  if(phase === 'ready' || phase === 'loading') return html`<section class="panel chal-ready" aria-labelledby="ch-h">
   <h3 id="ch-h">${mode.th} <small lang="en">${mode.en}</small></h3>
   <p>${mode.goalTh}</p>
   <ul class="small"><li>${run.preset.th}</li>
    ${p.mode === 'H01' ? html`<li>เวลาเริ่มเมื่อโจทย์แรกขึ้น ตอบผิดหัก 3 วินาทีแล้วไปข้อต่อไปทันที (ไม่เฉลยระหว่างเล่น)</li>` : null}
    ${p.mode === 'H02' ? html`<li>มี 3 ชีวิต ตอบผิดหรือหมดเวลาเสีย 1 ชีวิต เวลาต่อข้อ 8 · 6 · 5 · 4 · 3 วินาที (ทุก 10 ข้อ) แล้ว 2 วินาที</li>` : null}
    ${p.mode === 'H03' ? html`<li>ผิดข้อเดียวจบ ถูกครบ 30 ข้อชนะ ไม่จับเวลาต่อข้อ</li>` : null}
    ${mode.list ? html`<li>${run.list.length} ข้อ ไม่จับเวลาต่อข้อ ตอบผิดแล้วไปข้อต่อไปทันที (ไม่เฉลยระหว่างเล่น) เฉลยทั้งหมดหลังจบ</li>` : null}
    ${p.readyExtra || null}
    <li>ถูก = 500 + ความเร็ว (สูงสุด 500) + คอมโบ (สูงสุด 300)${run.preset.pool === 'exact' ? ' + เวลาจริง 250' : ''} · ไม่มีหักคะแนน</li>
    <li>ระหว่างเล่น ถ้าสลับไปแอปอื่น เวลายังเดินต่อ</li></ul>
   <div class="row"><button type="button" class="btn big" id="ch-go" disabled=${phase === 'loading'} onClick=${begin}>${phase === 'loading' ? 'กำลังโหลด…' : 'เริ่ม'}</button>
    <button type="button" class="btn ghost" onClick=${p.onExit}>กลับ</button></div>
   <p class="muted small">รหัสรอบ <b class="num">${p.seed}</b></p>
  </section>`;
  var q = run.q;
  return html`<section class="session chal" aria-label=${'ท้าทาย ' + mode.th}>
   <div class="s-bar">
    <button type="button" class=${'btn ghost sm' + (confirmExit ? ' warnb' : '')} id="ch-exit" onClick=${exit}>${confirmExit ? 'แตะอีกครั้งเพื่อออก' : 'ออก'}</button>
    ${p.mode === 'H01' ? html`<${U.Countdown} id="ch-time" cls="ch-ring" leftMs=${left} totalMs=${H.H01_MS || 60000} size=${44} />` : null}
    ${p.mode === 'H02' ? html`<span class="ch-lives" id="ch-lives" aria-label=${'เหลือ ' + run.lives + ' ชีวิต'}>${[0, 1, 2].map(function(i){ return html`<i key=${i} class=${i < run.lives ? 'on' : ''} aria-hidden="true">♥</i>`; })}</span>` : null}
    ${p.mode === 'H03' ? html`<span class="ch-count num" id="ch-count">${run.correct}/${H.PERFECT}</span>` : null}
    ${mode.list ? html`<span class="ch-count num" id="ch-count">${Math.min(run.index + 1, run.list.length)}/${run.list.length}</span>` : null}
    <span class="s-score"><b class="num" id="ch-score">${run.score}</b> คะแนน${run.streak >= 2 ? html` · คอมโบ <b class="num">${run.streak}</b>` : null}</span>
    ${p.mode === 'H02' && run.deadlineAt != null && left != null ? html`<${U.Countdown} id="ch-deadline" cls="ch-ring" leftMs=${left} totalMs=${H.deadlineSeconds(run.index) * 1000} size=${44} />` : null}
   </div>
   ${flash ? html`<div class=${'ch-flash ' + (flash.ok ? 'ok' : 'bad')} role="status">${flash.ok ? '✓ ' : '✗ '}${flash.th}</div>` : html`<div class="ch-flash" aria-hidden="true"></div>`}
   ${q ? html`<div class="qv chal-q" key=${q.id}>
     <div class="q-prompt"><${Visual} q=${q} masked=${false} /><h3 class="q-ask" id="q-ask">${q.promptTh}</h3></div>
     <div class="q-input">${run.presentedAt == null ? html`<div class="answers wait muted">กำลังโหลด…</div>` : html`<${Choices} key=${q.id} q=${q} result=${null} locked=${false} onAnswer=${function(i){ answer(q.id, i); }} />`}</div>
    </div>` : null}
  </section>`;
 }

 var END_TH = { time: 'หมดเวลา', lives: 'ชีวิตหมด', miss: 'พลาดหนึ่งข้อ', perfect: 'ถูกครบ 30 ข้อ', abandon: 'ออกก่อนจบ (ไม่นับ)' };
 var FLAG_TH = { 'low-accuracy': 'ความแม่นยำต่ำกว่า 50% ลองฝึกแบบมีตัวช่วยก่อน', 'very-fast': 'มีหลายข้อที่ตอบเร็วกว่า 0.1 วินาที ลองอ่านโจทย์ให้ครบก่อนแตะ', hidden: 'มีช่วงที่ออกจากหน้านี้ระหว่างเล่น ข้อนั้นไม่ได้โบนัสความเร็ว' };
 function ChallengeResults(p){
  var run = p.run, s = H.summary(run), mode = H.MODES[run.mode];
  var best = useRef(null);
  if(best.current === null) best.current = H.saveBest(s) || false;
  var an = H.analysis(run.items);
  function respLabel(it){ if(it.timeout) return 'หมดเวลา'; var q = it.q; return typeof it.resp === 'number' && q.choices ? q.choices[it.resp] : String(it.resp); }
  return html`<section class="panel summary chal-sum" aria-labelledby="chs-h">
   <h3 id="chs-h" tabIndex="-1">${mode.th} · ผลรอบนี้</h3>
   <p class="muted">${END_TH[run.endReason] || ''} · ${run.preset.th}</p>
   ${s.ranked ? (s.rank ? html`<div class="rank" id="ch-rank"><b>${s.rank.id}</b><span>${s.rank.name}</span></div>` : html`<div class="rank none" id="ch-rank"><b>—</b><span>ยังไม่จัดแรงก์ (ตอบน้อยกว่า 5 ข้อ)</span></div>`) : null}
   <div class="sum-big">
    <div><b class="num" id="ch-final">${s.score}</b><small>คะแนน</small></div>
    <div><b class="num">${s.correct}<span class="of">/${s.attempts}</span></b><small>ถูก / ที่ตอบ</small></div>
    <div><b class="num">${s.accuracy == null ? '—' : (100 * s.accuracy).toFixed(1) + '%'}</b><small>ความแม่นยำ</small></div>
    <div><b class="num">${s.meanCorrectMs == null ? '—' : (s.meanCorrectMs / 1000).toFixed(2)}</b><small>วินาทีเฉลี่ย (ข้อที่ถูก)</small></div>
    <div><b class="num">${s.bestCombo}</b><small>คอมโบสูงสุด</small></div>
    ${run.mode === 'H01' ? html`<div><b class="num">${s.penalties}</b><small>ครั้งที่โดนหัก 3 วินาที</small></div>` : null}
   </div>
   <p class="small breakdown" id="ch-breakdown">พื้นฐาน ${s.points.base} + ความเร็ว ${s.points.speed} + คอมโบ ${s.points.combo}${s.points.exact ? ' + เวลาจริง ' + s.points.exact : ''} = <b>${s.score}</b></p>
   ${best.current && run.endReason !== 'abandon' ? html`<p class="muted small">สถิติดีที่สุดของแบบนี้ในเครื่องนี้: ${best.current.score} คะแนน (เทียบเฉพาะกติกาเดียวกัน)</p>` : null}
   ${s.flags.map(function(f){ return html`<p key=${f} class="notice small">${FLAG_TH[f]}</p>`; })}
   ${an.length ? html`<h4>จุดที่พลาด</h4><ul class="analysis">${an.map(function(a){ return html`<li key=${a.id}>${a.th} <b class="num">${a.n}</b> ครั้ง</li>`; })}</ul>` : null}
   ${run.items.length ? html`<details class="review" open=${run.items.length <= 12}><summary>ทบทวนทุกข้อ (${run.items.length})</summary>
    <ol class="rev">${run.items.map(function(it, i){ var tag = H.mistakeTag(it); return html`<li key=${i} class=${it.correct ? 'ok' : 'bad'}>
     <span class="rv-q">${S.get(it.q.facts.spell) ? S.get(it.q.facts.spell).en + ' ' + fmtC(it.q.facts.cast) : it.q.promptTh}</span>
     <span>${it.correct ? '✓' : '✗'} ${respLabel(it)}${it.correct ? '' : ' → ' + correctLabel(it.q)}</span>
     <span class="muted num">${it.timeout ? '' : (it.ms / 1000).toFixed(2) + ' s'} ${it.points ? '+' + it.points : ''}${tag ? ' · ' + tag.th : ''}${it.hidden ? ' · ออกจากหน้า' : ''}</span></li>`; })}</ol></details>` : null}
   <div class="row"><button type="button" class="btn" id="ch-again" onClick=${p.onAgain}>เล่นอีกครั้ง</button><button type="button" class="btn ghost" onClick=${p.onBack}>กลับ</button></div>
   <p class="muted small">ไม่มีลีดเดอร์บอร์ดหรือการยืนยันตัวตน ผลเก็บในเครื่องนี้เท่านั้น · รหัสรอบ <b class="num">${run.seed}</b></p>
  </section>`;
 }

 /* ---------- warm-up: five short blocks, practice feedback, unranked ---------- */
 function WarmUp(p){
  var blocks = H.WARMUP;
  var st = useState({ b: 0, i: 0, left: blocks[0].seconds * 1000, run: 0, stats: blocks.map(function(){ return { n: 0, ok: 0 }; }), done: false }), s = st[0], set = st[1];
  var fb = useState(null), feedback = fb[0], setFeedback = fb[1];
  var ps = useState(false), paused = ps[0], setPaused = ps[1];
  var qs = useState(null), setQ = qs[1];
  var ready = useState(false), shown = ready[0], setShown = ready[1];
  var sRef = useRef(s); sRef.current = s;
  // round 06b: warm-up history is saved on its own (kind 'warmup'): never in bests, mastery, weak areas or reviews
  var wuItems = useRef([]), wuShownAt = useRef(0), wuSaved = useRef(false), wuStart = useRef(Date.now());
  function saveWarmup(early){
   if(wuSaved.current || !wuItems.current.length || !NS.progress) return; wuSaved.current = true;
   NS.progress.record({ kind: 'warmup', mode: 'warmup', source: 'warmup', seed: p.seed, generator: Q.GEN2_VERSION, startedAt: wuStart.current, early: early, items: wuItems.current.slice(),
    summary: { score: 0, blocks: null } });
  }
  useEffect(function(){ if(s.done) saveWarmup(false); }, [s.done]);
  useEffect(function(){ return function(){ saveWarmup(true); }; }, []);
  var block = blocks[s.b], slot = s.b + '-' + s.i + '-' + s.run;
  // Only the question made for the current block, index and replay is shown (never the previous block's for a frame).
  var q = qs[0] && qs[0].at === slot ? qs[0].q : null; shown = shown === slot && !!q;
  var cfg = Object.assign({}, P.DEFAULTS, block.cfg, { input: 'choices', answer: 'tactical', mode: 'normal', iconScoring: false, weak: {} });
  useEffect(function(){
   if(s.done) return;
   var nq = Q.sessionQuestion(cfg, p.seed + '-' + block.id + '-' + s.run, s.i, qs[0] ? qs[0].q.signature : null);
   setQ({ q: nq, at: slot }); setShown(false);
   var alive = true; preload(nq).then(function(){ if(alive){ setShown(slot); wuShownAt.current = wall(); } });
   return function(){ alive = false; };
  }, [s.b, s.i, s.run, s.done]);
  // The block clock runs only while a question is on screen and the page is visible.
  useEffect(function(){
   if(s.done || paused || !shown) return;
   var last = wall();
   var id = setInterval(function(){ var t = wall(), d = t - last; last = t; set(function(o){ return Object.assign({}, o, { left: Math.max(0, o.left - d) }); }); }, 100);
   function vis(){ if(document.hidden) setPaused(true); }
   document.addEventListener('visibilitychange', vis);
   return function(){ clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, [s.done, paused, shown, s.b, s.run]);
  function nextBlock(o){ var b = o.b + 1; return b >= blocks.length ? Object.assign({}, o, { done: true }) : Object.assign({}, o, { b: b, i: 0, left: blocks[b].seconds * 1000, run: o.run + 1 }); }
  useEffect(function(){ if(!s.done && s.left <= 0 && !feedback) set(nextBlock); }, [s.left <= 0, feedback]);
  function answer(i){
   if(feedback || !q) return;
   var ok = Q.check(q, i);
   wuItems.current.push({ q: q, resp: i, correct: ok, ms: Math.max(0, wall() - wuShownAt.current), scored: false });
   setFeedback({ ok: ok, label: correctLabel(q) });
   set(function(o){ var stats = o.stats.slice(); stats[o.b] = { n: stats[o.b].n + 1, ok: stats[o.b].ok + (ok ? 1 : 0) }; return Object.assign({}, o, { stats: stats }); });
   setTimeout(function(){ setFeedback(null); set(function(o){ return o.left <= 0 ? nextBlock(o) : Object.assign({}, o, { i: o.i + 1 }); }); }, ok ? 450 : 1100);
  }
  if(s.done) return html`<section class="panel summary" aria-labelledby="wu-h"><h3 id="wu-h" tabIndex="-1">อุ่นเครื่องเสร็จแล้ว</h3>
   <ul class="wu-stats">${blocks.map(function(b, i){ return html`<li key=${b.id}>${b.th}: ถูก ${s.stats[i].ok}/${s.stats[i].n}</li>`; })}</ul>
   <p class="muted small">อุ่นเครื่องไม่มีแรงก์และไม่นับความชำนาญ</p>
   <div class="row"><button type="button" class="btn" onClick=${p.onAgain}>อุ่นเครื่องอีกครั้ง</button><button type="button" class="btn ghost" onClick=${p.onBack}>กลับ</button></div></section>`;
  return html`<section class="session warmup" aria-label="อุ่นเครื่อง">
   <div class="s-bar"><button type="button" class="btn ghost sm" onClick=${p.onBack}>ออก</button>
    <span class="s-prog">อุ่นเครื่อง ${s.b + 1}/${blocks.length}: <b id="wu-block">${block.th}</b></span>
    <${U.Countdown} id="wu-time" cls="ch-ring" leftMs=${s.left} totalMs=${block.seconds * 1000} size=${40} /></div>
   <div class="row wu-ctl"><button type="button" class="btn ghost sm" id="wu-skip" onClick=${function(){ setFeedback(null); set(nextBlock); }}>ข้ามช่วงนี้</button>
    <button type="button" class="btn ghost sm" id="wu-replay" onClick=${function(){ setFeedback(null); set(function(o){ var stats = o.stats.slice(); stats[o.b] = { n: 0, ok: 0 }; return Object.assign({}, o, { i: 0, left: blocks[o.b].seconds * 1000, run: o.run + 1, stats: stats }); }); }}>เริ่มช่วงนี้ใหม่</button></div>
   ${paused ? html`<div class="qv paused" role="dialog" aria-labelledby="wp-h"><h3 id="wp-h">หยุดไว้ชั่วคราว</h3><button type="button" class="btn big" id="resume" onClick=${function(){ setPaused(false); }}>เล่นต่อ</button></div>`
    : q && shown ? html`<div class=${'qv' + (feedback ? (feedback.ok ? ' is-right' : ' is-wrong') : '')} key=${q.id}>
     <div class="q-prompt"><${Visual} q=${q} masked=${false} /><h3 class="q-ask" id="q-ask">${q.drill === 'R06' ? 'คาถานี้คูลดาวน์พื้นฐานเท่าไร' : q.promptTh}</h3></div>
     <div class="q-input"><${Choices} key=${q.id} q=${q} result=${feedback ? { resp: -1 } : null} locked=${!!feedback} onAnswer=${answer} />
      ${feedback ? html`<p class=${'verdict ' + (feedback.ok ? 'ok' : 'bad')} role="status">${feedback.ok ? '✓ ถูก' : '✗ คำตอบ ' + feedback.label}</p>` : null}</div></div>`
    : html`<div class="qv loading" role="status">กำลังโหลด…</div>`}
  </section>`;
 }

 /* ---------- challenge hub and chapter mastery (setup screen) ---------- */
 function ChallengeHub(p){
  var bests = H.loadBest();
  var pr = useState('standard'), h01 = pr[0], setH01 = pr[1];
  function best(mode, preset){ var b = bests[H.presetKey(mode, H.PRESETS[preset])]; return b ? b.score + ' คะแนน' + (b.rank ? ' · ' + b.rank : '') : 'ยังไม่มี'; }
  return html`<div class="panel chal-hub" aria-labelledby="hub-h">
   <p class="muted small" id="hub-h">ไม่มีลีดเดอร์บอร์ด ผลเก็บในเครื่องนี้</p>
   <div class="chal-cards">
    <div class="ccard"><b>อุ่นเครื่อง 3 นาที</b><span class="small">จำคาถา 30 · บวกเวลา 60 · ทดนาที 30 · PYT 30 · จำแวบเดียว 30 วินาที ข้ามหรือเล่นซ้ำได้ ไม่มีแรงก์</span><button type="button" class="btn" id="wu-start" onClick=${p.onWarmup}>อุ่นเครื่อง</button></div>
    ${['H01', 'H02', 'H03'].map(function(id){ var m = H.MODES[id], preset = id === 'H01' ? h01 : 'standard';
     return html`<div class="ccard" key=${id}><b>${m.th} <small lang="en">${m.en}</small></b><span class="small">${m.goalTh}</span>
      ${id === 'H01' ? html`<label class="small">กติกา<select id="h01-preset" value=${h01} onChange=${function(e){ setH01(e.target.value); }}><option value="standard">มาตรฐาน (เวลาคอล)</option><option value="exact">เวลาจริง +250</option></select></label>` : null}
      <span class="muted small">ดีที่สุด: ${best(id, preset)}</span>
      <button type="button" class="btn" id=${'start-' + id} onClick=${function(){ p.onChallenge(id, preset); }}>เริ่ม</button></div>`; })}
    <div class="ccard" id="fun-card"><b>K/D/A หลอกตา <small lang="en">Fun</small></b><span class="small">20 ข้อ · มี PYT · ตัวเลขตายสุ่มถึง 1,000 แต่การตายไม่นับสแต็กเลย · เล่นสนุก ไม่มีแรงก์</span><button type="button" class="btn" id="fun-start" onClick=${p.onFun}>เล่นเลย</button></div>
   </div>
   ${NS.ui.MatchHub ? html`<${NS.ui.MatchHub} onFriend=${p.onFriend} onDaily=${p.onDaily} />` : html`<p class="muted small">โหลดท้าเพื่อนไม่สำเร็จ ลองโหลดหน้าใหม่</p>`}
  </div>`;
 }
 var STATUS_TH = { passed: 'ผ่าน', tried: 'ยังไม่ถึง 1 ดาว', 'new': 'ยังไม่ทดสอบ', reserved: 'ยังไม่เปิด' };
 function starText(n){ var t = ''; for(var i = 0; i < 4; i++) t += i < n ? '★' : '☆'; return t; }
 function MasteryPanel(p){
  var m = H.loadMastery(), chs = H.loadChapters();
  return html`<div class="panel mastery" id="mastery">
   <details class="mt-rules"><summary class="small">เกณฑ์ดาว</summary><p class="muted small">ทดสอบ 20 ข้อ (บท 06, 08, 09 ใช้ 30 ข้อ) ไม่มีตัวช่วย · ดาว 1 = ถูก 80% · 2 = 90% และเฉลี่ยไม่เกิน 5 วินาที · 3 = 95% และ 3 วินาที · 4 = 100% และ 2 วินาที · บท 10 ทำตามลำดับ 10.1 → 10.2 → 10.3 ข้อสอบรวม 50 ข้อ (จัดแรงก์ตามจำนวนข้อที่ถูก) · บท 06.1 ไม่บังคับ</p></details>
   <ul class="mlist">${NS.catalogue.chapters.map(function(ch){ var r = H.chapterMastery(ch.id, m, chs);
    if(r.stages) return html`<li key=${ch.id} class=${'m-' + r.status + ' ch10'} data-ch=${ch.id}><b>${ch.id}</b><span class="nm">${NS.ui.ChapterName ? html`<${NS.ui.ChapterName} lesson=${ch} />` : ch.th} · ทำตามลำดับ 10.1 → 10.2 → 10.3</span>
     <ol class="stages">${r.stages.map(function(x, i){ var def = H.CH10[i];
      return html`<li key=${x.id} data-stage=${x.id} class=${x.locked ? 'locked' : ''}><b>${def.th}</b>
       ${x.id === 'FINAL' ? (x.best ? html`<span class="chip ok">${x.best.rank || 'ฝึกต่อ'} · ${x.best.correct}/50</span>` : html`<span class="chip">${STATUS_TH[x.status]}</span>`)
        : x.best ? html`<span class=${'chip stars' + (x.best.stars ? ' ok' : '')}>${starText(x.best.stars)}</span>` : html`<span class="chip">${STATUS_TH[x.status]}</span>`}
       ${x.locked ? html`<span class="muted small">${i === 1 ? 'ผ่าน 10.1 (1 ดาว) ก่อน' : 'ผ่าน 10.2 (1 ดาว) ก่อน'}</span>`
        : x.id === 'FINAL' ? html`<button type="button" class="btn sm" id="mt-FINAL" onClick=${p.onFinal}>สอบ 50 ข้อ</button>`
        : html`<span class="row"><button type="button" class="btn ghost sm" onClick=${function(){ p.onChapter(x.id); }}>ฝึก</button><button type="button" class="btn sm" id=${'mt-' + x.id} onClick=${function(){ p.onExam(x.id); }}>ทดสอบ ${x.items} ข้อ</button></span>`}</li>`; })}</ol></li>`;
    return html`<li key=${ch.id} class=${'m-' + r.status} data-ch=${ch.id}><b>${ch.id}</b><span class="nm">${NS.ui.ChapterName ? html`<${NS.ui.ChapterName} lesson=${ch} />` : ch.th}${r.optional ? ' (ไม่บังคับ)' : ''}</span>
     ${r.best ? html`<span class=${'chip stars' + (r.best.stars ? ' ok' : '')} aria-label=${r.best.stars + ' ดาว'}>${starText(r.best.stars)}</span>` : html`<span class="chip">${STATUS_TH[r.status]}</span>`}
     ${r.practice && r.practice.answers ? html`<span class="muted small">ฝึกล่าสุด ${Math.round(100 * r.practice.accuracy)}% · ${r.practice.answers} ข้อ</span>` : null}
     ${r.status === 'reserved' ? html`<span class="muted small">ยังไม่เปิด</span>` : html`<span class="row"><button type="button" class="btn ghost sm" onClick=${function(){ p.onChapter(ch.id); }}>ฝึกบทนี้</button><button type="button" class="btn sm" id=${'mt-' + ch.id} onClick=${function(){ p.onExam(ch.id); }}>ทดสอบ ${r.items} ข้อ</button></span>`}</li>`; })}</ul>
  </div>`;
 }

 /* ---------- ROUND 08b · Training hub ---------- */
 // Small line icons (decorative). Spell icons stay reserved for the spells themselves.
 var GLYPH = {
  recognition: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  reflex: 'M12 7v5l3 2M9 2h6M12 4a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  memory: 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z',
  hard: 'M13 2 4 14h7l-1 8 9-12h-7z',
  challenges: 'M7 4h10v4a5 5 0 0 1-10 0zM4 5h3v2a3 3 0 0 1-3-2zM20 5h-3v2a3 3 0 0 0 3-2zM12 13v4M8 21h8M9 17h6',
  mastery: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 4v6M8 14v6',
  play: 'M8 5v14l11-7z'
 };
 function Glyph(p){ return html`<svg class="glyph" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d=${GLYPH[p.k]} /></svg>`; }
 function Row(p){
  return html`<li><button type="button" class=${'hub-row' + (p.open ? ' open' : '')} id=${p.id} aria-expanded=${p.sheet ? (p.open ? 'true' : 'false') : null} onClick=${p.onClick}>
   <${Glyph} k=${p.k} /><span class="hr-t"><b>${p.th}</b> <small lang="en">${p.en}</small></span>${p.note ? html`<span class="hr-n muted small">${p.note}</span>` : null}<span class="hr-go" aria-hidden="true">${p.sheet ? (p.open ? '▴' : '▾') : '›'}</span></button>${p.open ? p.children : null}</li>`;
 }
 function Chips(p){
  return html`<div class="chips" role="radiogroup" aria-label=${p.label}><span class="chips-l small muted">${p.label}</span>${p.opts.map(function(o){
   var on = p.value === o[0];
   return html`<button key=${o[0]} type="button" class=${'chip-btn' + (on ? ' on' : '')} role="radio" aria-checked=${on ? 'true' : 'false'} id=${p.idp + o[0]} onClick=${function(){ p.onPick(o[0]); }}>${o[1]}</button>`; })}</div>`;
 }
 function ReflexSheet(p){
  var cfg = p.cfg, list = cfg.spellList || [];
  // "เลือกเอง" stays open on screen until a spell is picked (an empty list is never saved)
  var ms = useState(cfg.rxSet), mode = ms[0], setMode = ms[1];
  function toggle(id){ var l = list.slice(), i = l.indexOf(id); if(i >= 0) l.splice(i, 1); else l.push(id); p.setMany({ spellList: l, rxSet: l.length ? 'list' : 'all' }); }
  function pick(v){ setMode(v); if(v !== 'list' || list.length) p.setMany({ rxSet: v }); }
  return html`<div class="hub-sheet" id="reflex-sheet">
   <${Chips} label="คาถา" idp="rx-set-" value=${mode} opts=${[['all', 'สุ่มทั้ง 12'], ['core', 'คาถาหลัก'], ['list', 'เลือกเอง']]} onPick=${pick} />
   ${mode === 'list' ? html`<div class="spell-pick" role="group" aria-label="เลือกคาถา">${S.list.map(function(sp){ var on = list.indexOf(sp.id) >= 0;
     return html`<button key=${sp.id} type="button" class=${'sp-btn' + (on ? ' on' : '')} aria-pressed=${on ? 'true' : 'false'} data-spell=${sp.id} onClick=${function(){ toggle(sp.id); }}><${U.SpellIcon} id=${sp.id} size=${28} decorative=${true} /><span>${sp.en}</span></button>`; })}</div>` : null}
   <${Chips} label="PYT" idp="rx-pyt-" value=${cfg.rxPyt} opts=${[['off', 'ไม่มี PYT'], ['on', 'มี PYT'], ['mixed', 'สุ่ม']]} onPick=${function(v){ p.setMany({ rxPyt: v }); }} />
   <button type="button" class="btn big" id="reflex-start" disabled=${mode === 'list' && !list.length} onClick=${p.onStart}>${mode === 'list' && !list.length ? 'เลือกคาถาอย่างน้อย 1 ชนิด' : 'เริ่มคิดเวลาคอล'}</button>
  </div>`;
 }
 function MemorySheet(p){
  var LV = [['auto', 'ไล่ระดับ', 'ง่าย → ยาก'], ['easy', 'ง่าย', 'เป้าเดียว ดูนาน'], ['normal', 'ปกติ', 'สองเป้า มี K/D/A'], ['hard', 'ยาก', 'หลายเป้า ดูสั้น']];
  return html`<div class="hub-sheet" id="memory-sheet"><div class="lv-grid">${LV.map(function(l){
   return html`<button key=${l[0]} type="button" class=${'lv-btn' + (p.cfg.memLevel === l[0] ? ' on' : '')} id=${'mem-' + l[0]} onClick=${function(){ p.onStart(l[0]); }}><b>${l[1]}</b><small class="muted">${l[2]}</small></button>`; })}</div></div>`;
 }
 function Hub(p){
  var cfg = p.cfg;
  var op = useState(null), open = op[0], setOpen = op[1];
  function toggle(k){ setOpen(open === k ? null : k); }
  var focus = cfg.focusSpell ? S.get(cfg.focusSpell) : null;
  var from = cfg.source === 'lesson' && cfg.fromLesson ? 'จากบทเรียน ' + cfg.fromLesson : cfg.source === 'study' && focus ? 'ฝึกคาถา ' + focus.en + ' (จากหน้าศึกษาคาถา)' : null;
  return html`<div class="hub">
   ${from ? html`<div class="panel hub-from" id="from-card"><span>${from}</span><div class="row"><button type="button" class="btn" id="from-start" onClick=${p.onFrom}>ฝึกชุดนี้</button><button type="button" class="btn ghost sm" id="from-dismiss" aria-label="ซ่อนชุดจากบทเรียน" onClick=${p.onFromDismiss}>✕</button></div></div>` : null}
   <button type="button" class="hub-primary" id="quick-start" onClick=${p.onQuick}><${Glyph} k="play" /><span><b>เริ่มเร็ว</b> <small lang="en">Quick Start</small><br /><span class="small">10 ข้อ · คาถาหลัก · เวลาคอล</span></span></button>
   <h3 class="hub-h">ฝึกทักษะ</h3>
   <ul class="hub-list">
    <${Row} id="go-recognition" k="recognition" th="จำคาถา" en="Recognition" onClick=${function(){ p.onCategory('recognition'); }} />
    <${Row} id="go-reflex" k="reflex" th="คิดเวลาคอล" en="Time Reflex" sheet=${true} open=${open === 'reflex'} onClick=${function(){ toggle('reflex'); }}>
     <${ReflexSheet} cfg=${cfg} setMany=${p.setMany} onStart=${function(){ p.onCategory('reflex'); }} /></${Row}>
    <${Row} id="go-memory" k="memory" th="ฝึกความจำ" en="Memory" sheet=${true} open=${open === 'memory'} onClick=${function(){ toggle('memory'); }}>
     <${MemorySheet} cfg=${cfg} onStart=${function(lv){ p.setMany({ memLevel: lv }); p.onCategory('memory', { memLevel: lv }); }} /></${Row}>
    <${Row} id="go-hard" k="hard" th="โหมดยาก" en="Hard Mode" onClick=${function(){ p.onCategory('hard'); }} />
   </ul>
   <h3 class="hub-h">เพิ่มเติม</h3>
   <ul class="hub-list">
    <${Row} id="go-challenges" k="challenges" th="ท้าทาย" en="Challenges" onClick=${function(){ p.onScreen('challenges'); }} />
    <${Row} id="go-mastery" k="mastery" th="ทดสอบความชำนาญรายบท" en="Mastery" onClick=${function(){ p.onScreen('mastery'); }} />
    <${Row} id="go-settings" k="settings" th="ตั้งค่าการฝึก" en="Settings" onClick=${function(){ p.onScreen('settings'); }} />
   </ul>
  </div>`;
 }
 var SCREEN_TH = { challenges: ['ท้าทาย', 'Challenges'], mastery: ['ทดสอบความชำนาญรายบท', 'Mastery'], settings: ['ตั้งค่าการฝึก', 'Settings'] };

 function TrainView(props){
  var st = useState(function(){ return P.load(); }), cfg = st[0], setCfg = st[1];
  // Round 06: Statistics can hand over a one-tap set (a planned review or one drill); it starts at once.
  var ph = useState(function(){
   var pend = NS.progress ? NS.progress.takePending() : null;
   if(!pend) return { phase: 'setup' };
   var c = Object.assign({}, P.DEFAULTS, P.load(), { mode: 'normal', timer: 0, weak: {}, iconScoring: M.iconScoringEnabled(), gen: 2 });
   if(pend.plan) c = Object.assign(c, { plan: pend.plan, count: pend.plan.length, drills: pend.plan.map(function(x){ return x.drill; }).filter(function(d, i, a){ return a.indexOf(d) === i; }) });
   else c = Object.assign(c, { drills: [pend.drill], count: 10 }, pend.spell && NS.progress.FOCUS_OK.indexOf(pend.drill) >= 0 ? { spellSet: 'one', focusSpell: pend.spell } : {});
   return { phase: 'play', cfg: c, seed: newCode(), run: Date.now() };
  }), phase = ph[0], setPhase = ph[1];
  // ROUND 08b · secondary screens of the hub (challenges, mastery, settings); null = the hub itself
  var sc = useState(null), screen = sc[0], setScreen = sc[1];
  // A challenge left without finishing (refresh, closed tab) is reported once and never counted.
  var ab = useState(function(){ var r = NS.storage.getJSON('run', null); return r && typeof r === 'object' && r.mode ? r : null; }), abandoned = ab[0], setAbandoned = ab[1];
  function dismiss(){ NS.storage.setJSON('run', null); setAbandoned(null); }
  function set(k, v){ var o = Object.assign({}, cfg); o[k] = v; if(k === 'spellSet' && v !== 'one') o.focusSpell = null; if(k !== 'favs') o.source = 'train'; setCfg(P.save(o)); }
  // hub choices (Time Reflex spells/PYT, memory level) are remembered without touching the custom set's source
  function setMany(patch){ setCfg(P.save(Object.assign({}, cfg, patch))); }
  useEffect(function(){
   var on = phase.phase === 'play' || phase.phase === 'challenge' || phase.phase === 'warmup';
   document.body.classList.toggle('playing', on);
   return function(){ document.body.classList.remove('playing'); };
  }, [phase.phase]);
  function top(){ try{ g.scrollTo(0, 0); }catch(e){} }
  function go(c, extra){
   c.weak = c.weights === 'weak' ? P.loadWeak() : {};
   c.iconScoring = M.iconScoringEnabled();   // frozen for the whole set
   setPhase(Object.assign({ phase: 'play', cfg: c, seed: newCode(), run: Date.now() }, extra || {})); top();
  }
  function start(over){
   var c = Object.assign({}, over && over.cfgOverride ? over.cfgOverride : cfg, over && over.drills ? { drills: over.drills } : {}, { gen: 2 });
   go(c, over && over.code ? { seed: over.code } : null);
  }
  // Quick Start never saves: the player's own settings stay as they were.
  function quick(){ go(Object.assign({}, P.quickStart())); }
  function category(id, over){ var c = P.category(id, over); if(c) go(c); }
  function fromCard(){ start({ cfgOverride: cfg }); }
  function fromDismiss(){ setCfg(P.save(Object.assign({}, cfg, { source: 'train', fromLesson: null }))); }
  function back(){ setScreen(null); top(); }
  function challenge(mode, preset){ dismiss(); setPhase({ phase: 'challenge', mode: mode, preset: preset, seed: newCode(), run: Date.now() }); top(); }
  function chapter(id){ var keep = P.load(), c = Object.assign({}, P.preset({ fromLesson: id }), { gen: 2 }); setCfg(P.save(keep)); go(c); }
  // ROUND 07 · 10.3 final examination: 50 fixed-plan items in five blocks, no assistance, no per-question timer, no repeats.
  function finalExam(){
   var c = Object.assign({}, P.DEFAULTS, { mode: 'normal', timer: 0, feedback: 'brief', answer: 'tactical', input: 'choices', spellSet: 'all', pyt: 'mixed', special: 'off', snapshot: 'off', hideName: false, weights: 'balanced', ep01Cue: 'on',
    plan: H.finalPlan(), count: 50, noRepeat: true, gen: 2 });
   go(c, { final: true });
  }
  // ROUND 07 · H04/H05 (js/match-ui.js). An incoming challenge link opens here.
  function match(start){ dismiss(); setPhase({ phase: 'match', start: start, run: Date.now() }); top(); }
  useEffect(function(){
   function take(){ var l = NS.match ? NS.match.takeLink() : null; if(l && l.code !== 'none') match({ link: l }); }
   take(); g.addEventListener('rlb-link', take);
   return function(){ g.removeEventListener('rlb-link', take); };
  }, []);
  // Mastery test: the chapter's drills, no assistance, no per-question timer, fixed length; the result is stored apart.
  function exam(id){
   var keep = P.load();   // the test borrows the chapter preset without changing the learner's own settings
   var c = Object.assign({}, P.preset({ fromLesson: id }), { count: H.masteryItems(id), mode: 'normal', timer: 0, feedback: 'brief', weights: 'balanced', gen: 2 });
   setCfg(P.save(keep));
   go(c, { exam: id });
  }
  function toHub(){ setPhase({ phase: 'setup' }); }
  if(phase.phase === 'challenge') return html`<${ChallengeRun} key=${phase.seed + phase.run} mode=${phase.mode} preset=${phase.preset} seed=${phase.seed}
    onExit=${toHub} onDone=${function(run){
     if(NS.progress){ var sm = H.summary(run);
      NS.progress.record({ kind: run.mode === 'H01' && run.preset.ranked ? 'ranked' : 'challenge', mode: run.mode, preset: run.preset.id, key: run.key, seed: run.seed, scoring: H.SCORING_VERSION,
       startedAt: run.startedAt, endedAt: run.endedAt, endReason: run.endReason, items: run.items,
       summary: { score: sm.score, bestCombo: sm.bestCombo, penalties: run.mode === 'H01' ? sm.penalties : null, rank: sm.rank ? sm.rank.id : null } }); }
     setPhase({ phase: 'chal-done', run: run, mode: phase.mode, preset: phase.preset }); }} />`;
  if(phase.phase === 'match') return NS.ui.MatchFlow ? html`<${NS.ui.MatchFlow} key=${phase.run} start=${phase.start} titleRef=${props.titleRef}
    onPlaying=${function(on){ document.body.classList.toggle('playing', !!on); }} onExit=${toHub} />` : html`<div class="panel recover" role="alert">โหลดท้าเพื่อนไม่สำเร็จ ลองโหลดหน้าใหม่</div>`;
  if(phase.phase === 'warmup') return html`<${WarmUp} key=${phase.seed + phase.run} seed=${phase.seed} onBack=${toHub} onAgain=${function(){ setPhase({ phase: 'warmup', seed: newCode(), run: Date.now() }); }} />`;
  if(phase.phase === 'play') return html`<${Session} key=${phase.seed + phase.run} cfg=${phase.cfg} seed=${phase.seed}
    onDone=${function(results, early, extra){
     if(phase.exam) extra = Object.assign({}, extra, { exam: early ? { id: phase.exam, saved: false, early: true } : H.saveChapterResult(phase.exam, results) });
     if(phase.final) extra = Object.assign({}, extra, { final: H.saveFinal(results, early) });
     var src = phase.final ? 'final' : phase.cfg.plan && phase.cfg.source !== 'memory' ? 'plan' : /^(quick|recognition|reflex|memory|hard|fun)$/.test(phase.cfg.source) ? phase.cfg.source : 'train';
     if(NS.progress && results.length) NS.progress.record({ kind: phase.cfg.mode === 'guided' ? 'assisted' : phase.exam || phase.final ? 'exam' : 'practice', mode: phase.exam || phase.final ? 'exam' : 'practice', chapter: phase.final ? 'FINAL' : phase.exam || null,
      source: src, seed: phase.seed, startedAt: phase.run, early: early, items: results, generator: Q.isGen2(phase.cfg) ? Q.GEN2_VERSION : Q.GEN_VERSION,
      summary: { score: extra && extra.scoring ? extra.score : 0, bestCombo: extra && extra.scoring ? extra.best : null, stars: extra && extra.exam && extra.exam.saved ? extra.exam.stars : null, rank: extra && extra.final && extra.final.saved ? extra.final.rank : null } });
     setPhase({ phase: 'done', cfg: phase.cfg, seed: phase.seed, results: results, extra: extra, exam: phase.exam, final: phase.final }); }} />`;
  var inScreen = phase.phase === 'setup' && screen;
  return html`<section aria-labelledby="view-title" class="train-view">
   <div class="vhead">${inScreen ? html`<button type="button" class="btn ghost sm back-btn" id="hub-back" onClick=${back}>‹ กลับ</button>` : null}
    <h2 id="view-title" tabIndex="-1" ref=${props.titleRef}>${inScreen ? SCREEN_TH[screen][0] : 'ฝึกฝน'} <small lang="en">${inScreen ? SCREEN_TH[screen][1] : 'Training'}</small></h2></div>
   ${abandoned ? html`<div class="panel notice warn" role="status" id="abandoned">รอบ ${H.MODES[abandoned.mode] ? H.MODES[abandoned.mode].th : 'ท้าทาย'} ก่อนหน้าไม่จบ จึงไม่นับผล <button type="button" class="btn ghost sm" onClick=${dismiss}>รับทราบ</button></div>` : null}
   ${phase.phase === 'chal-done' ? html`<${ChallengeResults} run=${phase.run} onAgain=${function(){ challenge(phase.mode, phase.preset); }} onBack=${toHub} />` : null}
   ${phase.phase === 'done' ? html`<${Summary} results=${phase.results} extra=${phase.extra} seed=${phase.seed} cfg=${phase.cfg}
     onSame=${function(){ setPhase({ phase: 'play', cfg: phase.cfg, seed: phase.seed, run: Date.now(), exam: phase.exam, final: phase.final }); }}
     onNew=${function(){ setPhase({ phase: 'play', cfg: phase.cfg, seed: newCode(), run: Date.now(), exam: phase.exam, final: phase.final }); }}
     onSetup=${toHub} />` : null}
   ${phase.phase === 'setup' && !screen ? html`<${Hub} cfg=${cfg} setMany=${setMany} onQuick=${quick} onCategory=${category} onScreen=${function(k){ setScreen(k); top(); }} onFrom=${fromCard} onFromDismiss=${fromDismiss} />` : null}
   ${inScreen && screen === 'challenges' ? html`<${ChallengeHub} onChallenge=${challenge} onWarmup=${function(){ setPhase({ phase: 'warmup', seed: newCode(), run: Date.now() }); }} onFun=${function(){ category('fun'); }}
     onFriend=${function(){ match({ create: true }); }} onDaily=${function(){ match({ daily: true }); }} />` : null}
   ${inScreen && screen === 'mastery' ? html`<${MasteryPanel} open=${true} onChapter=${chapter} onExam=${exam} onFinal=${finalExam} />` : null}
   ${inScreen && screen === 'settings' ? html`<${Setup} cfg=${cfg} set=${set} onStart=${start} openCustom=${false} />` : null}
  </section>`;
 }

 NS.ui = Object.assign(NS.ui || {}, { TrainView: TrainView, training: Object.freeze({ correctLabel: correctLabel, maskTime: maskTime, partLabel: partLabel, ChallengeRun: ChallengeRun, Visual: Visual, newCode: newCode, wall: wall }) });
})(window);
