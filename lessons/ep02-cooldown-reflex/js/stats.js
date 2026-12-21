/* Radalibar EP.02 · Statistics view (round 06): progress, history, bests, weak areas, due reviews, backup.
   Reads NS.progress (IndexedDB copy kept in memory) and the small EP.02 localStorage indexes. Practice, assisted,
   exam and competitive results are shown apart; competitive results are grouped by preset key, which includes the
   scoring, generator and clock versions, so unlike versions are never compared. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02, React = g.React;
 if(!NS || !React || !g.htm || !NS.progress || !NS.ui) return;
 var html = g.htm.bind(React.createElement);
 var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;
 var PG = NS.progress, H = NS.challenge, Q = NS.questions, S = NS.spells;

 function pad(n){ return (n < 10 ? '0' : '') + n; }
 function when(ms){ if(!ms) return '—'; var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
 function pct(x){ return x == null ? '—' : (100 * x).toFixed(0) + '%'; }
 function sec(ms){ return ms == null ? '—' : (ms / 1000).toFixed(2) + ' วิ'; }
 function sname(id){ var s = id ? S.get(id) : null; return s ? s.en : '—'; }
 function dname(id){ var d = Q.drill(id); return d ? id + ' ' + d.th + (Q.isActive(id) ? '' : ' (เลิกใช้แล้ว)') : id; }
 var REASON_TH = { denied: 'เบราว์เซอร์ไม่อนุญาตให้บันทึก (เช่นโหมดส่วนตัวหรือปิดการเก็บข้อมูล)', unavailable: 'เบราว์เซอร์นี้ไม่มีที่เก็บข้อมูลแบบ IndexedDB', quota: 'พื้นที่เก็บข้อมูลเต็ม', timeout: 'เปิดที่เก็บข้อมูลไม่ทันเวลา', error: 'บันทึกไม่สำเร็จ' };
 var GROUPS = [
  { id: 'practice', th: 'ฝึก', kinds: ['practice'] },
  { id: 'competitive', th: 'ท้าทาย', kinds: ['ranked', 'challenge'] },
  { id: 'exam', th: 'ทดสอบบท', kinds: ['exam'] },
  { id: 'assisted', th: 'มีตัวช่วย', kinds: ['assisted'] },
  { id: 'warmup', th: 'อุ่นเครื่อง', kinds: ['warmup'] },   // round 06b: saved apart; never in bests, mastery, weak areas or reviews
  { id: 'friend', th: 'ท้าเพื่อน', kinds: ['friend'] },     // ROUND 07: H04 first attempts (replays are practice)
  { id: 'daily', th: 'รายวัน', kinds: ['daily'] }           // ROUND 07: H05 first attempts (replays are practice)
 ];
 var MODE_TH = { practice: 'ฝึก', exam: 'ทดสอบบท', warmup: 'อุ่นเครื่อง 3 นาที', H01: 'H01 60 วินาที', H02: 'H02 เอาตัวรอด', H03: 'H03 สมบูรณ์แบบ 30', H04: 'H04 ท้าเพื่อน', H05: 'H05 รายวัน' };

 function useProgress(){
  var s = useState(PG.status()), set = s[1];
  var t = useState(0), setT = t[1];
  useEffect(function(){
   var off = PG.subscribe(function(x){ set(x); setT(function(n){ return n + 1; }); });
   PG.init().then(function(){ set(PG.status()); });
   var id = setInterval(function(){ setT(function(n){ return n + 1; }); }, 60000);   // day rollover: due reviews re-checked every minute
   return function(){ off(); clearInterval(id); };
  }, []);
  return s[0];
 }
 function download(text, name){
  try{
   var url = g.URL.createObjectURL(new g.Blob([text], { type: 'application/json' }));
   var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
   setTimeout(function(){ g.URL.revokeObjectURL(url); }, 2000); return true;
  }catch(e){ return false; }
 }
 function sizeTh(b){ return b == null ? '' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1) + ' MB'; }
 // Copy where the browser allows it; otherwise the text stays selected for a manual copy.
 function copyText(text, el){
  try{ if(g.navigator && g.navigator.clipboard && g.isSecureContext) return g.navigator.clipboard.writeText(text).then(function(){ return true; }, function(){ return legacyCopy(el); }); }catch(e){}
  return Promise.resolve(legacyCopy(el));
 }
 function legacyCopy(el){ try{ if(!el) return false; el.focus(); el.select(); return !!(document.execCommand && document.execCommand('copy')); }catch(e){ return false; } }
 function fileName(){ return 'radalibar-ep02-backup-' + PG.dayKey(Date.now()) + '.json'; }
 function go(p){ PG.setPending(p); g.location.hash = '#train'; }

 function Banner(p){
  var s = p.st;
  var session = s.mode === 'session', localSession = s.local === 'session';
  return html`<div>
   ${session || localSession ? html`<div class="panel notice warn" role="alert" id="st-session">
     <b>บันทึกเฉพาะรอบนี้ (session-only)</b>
     <p>${session ? (REASON_TH[s.reason] || REASON_TH.error) : 'เบราว์เซอร์ไม่อนุญาตให้บันทึกการตั้งค่า'} ผลฝึกตอนนี้อยู่ในหน้านี้เท่านั้น ปิดหน้าแล้วจะหาย ส่งออกเป็นไฟล์ JSON เก็บไว้ได้</p>
     ${s.unsaved ? html`<p class="small">มีการบันทึกที่ยังไม่ถึงที่เก็บถาวร ${s.unsaved} ครั้ง</p>` : null}
     <div class="row"><button type="button" class="btn sm" id="st-export2" onClick=${p.onExport}>ส่งออก JSON</button>${session ? html`<button type="button" class="btn ghost sm" id="st-retry" onClick=${p.onRetry}>ลองบันทึกอีกครั้ง</button>` : null}</div>
    </div>` : null}
   ${s.local === 'partial' ? html`<div class="panel notice warn" role="status" id="st-localpartial">บันทึกการตั้งค่าบางรายการไม่สำเร็จ (${(s.localUnsaved || []).join(', ')}) ค่าเหล่านี้ใช้ได้ถึงปิดหน้าเท่านั้น ประวัติไม่ได้รับผลกระทบ</div>` : null}
   ${s.pendingLocal ? html`<div class="panel notice warn" role="alert" id="st-pendinglocal">
     <b>บันทึกไม่ครบ</b>
     <p>${s.pendingLocal.reason === 'merge' ? 'รวมประวัติแล้ว' : s.pendingLocal.reason === 'restore' ? 'กู้คืนประวัติแล้ว' : 'แทนที่ประวัติแล้ว'} แต่บันทึกการตั้งค่า สถิติดีที่สุด และดาว (${s.pendingLocal.keys.join(', ') || '—'}) ไม่สำเร็จ ส่วนนี้ยังเป็นค่าเดิมของเครื่องนี้ ไม่มีการเขียนครึ่ง ๆ กลาง ๆ</p>
     <div class="row"><button type="button" class="btn sm" id="st-retrylocal" onClick=${p.onRetryLocal}>ลองบันทึกส่วนที่เหลืออีกครั้ง</button>
      ${s.pendingLocal.backup ? html`<button type="button" class="btn ghost sm" id="st-undo" onClick=${function(){ p.onUndo(s.pendingLocal.backup); }}>ย้อนกลับจากสำรองก่อนหน้า</button>` : null}
      <button type="button" class="btn ghost sm" id="st-keeplocal" onClick=${p.onKeepLocal}>ใช้ค่าตั้งเดิมต่อ</button></div>
    </div>` : null}
   ${p.retryMsg ? html`<p class=${'notice small ' + (p.retryMsg.ok ? '' : 'warn')} role="status" id="st-retrymsg">${p.retryMsg.th}</p>` : null}
   ${s.migration && !s.migration.ok ? html`<div class="panel notice warn" role="status" id="st-migfail">ย้ายข้อมูลรุ่นเก่าเข้าประวัติยังไม่สำเร็จ ข้อมูลเดิมยังอยู่ครบ จะลองใหม่เมื่อเปิดหน้าครั้งถัดไป</div>` : null}
   <p class="muted small">ข้อมูลทั้งหมดอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น ไม่ส่งออกไปที่ไหน ถ้าล้างข้อมูลเบราว์เซอร์ (cookies/site data) สถิติจะหายไปด้วย ควรส่งออก JSON เก็บไว้เป็นระยะ</p>
  </div>`;
 }

 function NextPanel(p){
  var nx = PG.nextDrill(), d = PG.due().filter(function(r){ return Q.isActive(r.drill); }), up = PG.upcoming().filter(function(r){ return Q.isActive(r.drill); });
  var pl = PG.plan(20, 'plan-' + PG.dayKey(Date.now()));
  return html`<div class="panel next" aria-labelledby="nx-h">
   <h3 id="nx-h">ฝึกอะไรต่อดี</h3>
   ${nx ? html`<p id="next-why">${nx.whyTh}</p><button type="button" class="btn" id="next-go" onClick=${function(){ go({ drill: nx.drill, spell: nx.spell }); }}>ฝึก ${dname(nx.drill)}${nx.spell ? ' · ' + sname(nx.spell) : ''} 10 ข้อ</button>`
    : html`<p class="muted" id="next-none">ยังไม่มีข้อมูลพอจะชี้จุดอ่อน (ต้องตอบเรื่องเดียวกันอย่างน้อย 5 ข้อ) ลองฝึกต่ออีกสักชุด</p>`}
   <div class="plan-box">
    <p><b>ชุดแนะนำ 20 ข้อ</b> ${pl.empty ? 'ยังไม่มีประวัติพอ จึงเป็นชุดผสมทั่วไป' : html`จุดอ่อน <b>${pl.counts.weak}</b> · ถึงกำหนดทบทวน <b>${pl.counts.due}</b> · ผสม <b>${pl.counts.mixed}</b> · เช็กเรื่องที่ทำได้ดี <b>${pl.counts.check}</b>`}</p>
    <p class="muted small">สัดส่วนตั้งต้น 50% จุดอ่อน · 25% ถึงกำหนดทบทวน · 15% ผสม · 10% เช็กเรื่องที่ทำได้ดี กลุ่มไหนไม่มีข้อ ที่ว่างจะไปให้กลุ่มอื่น ข้อที่พลาดจะวนกลับมาอีกครั้งหลังข้ออื่นสองข้อ ทุกข้อบอกเหตุผลบนจอ เลือกฝึกเองได้ที่หน้าฝึกฝน</p>
    <button type="button" class="btn ghost" id="plan-go" onClick=${function(){ go({ plan: pl.items }); }}>เริ่มชุดแนะนำ</button>
   </div>
   <div class="due-box" id="due-box">
    <p><b>ทบทวนวันนี้ ${d.length} เรื่อง</b>${up.length ? html` · ถัดไป ${up[0].dueDay} (${up.length} เรื่อง)` : null}</p>
    ${d.length ? html`<ul class="small due-list">${d.slice(0, 8).map(function(r){ return html`<li key=${r.key}>${PG.itemTh(r)} <span class="muted">กำหนด ${r.dueDay}</span></li>`; })}</ul>` : html`<p class="muted small">ไม่มีเรื่องที่ถึงกำหนด เรื่องที่เคยพลาดจะกลับมาให้ทบทวนหลัง 1, 3 และ 7 วันเมื่อตอบถูก</p>`}
   </div>
  </div>`;
 }

 function trend(list){
  var acc = function(l){ var n = 0, c = 0; l.forEach(function(r){ n += r.summary.attempts; c += r.summary.correct; }); return n ? c / n : null; };
  if(list.length < 4) return null;
  var a = acc(list.slice(0, Math.min(5, Math.floor(list.length / 2)))), b = acc(list.slice(Math.min(5, Math.floor(list.length / 2)), 10));
  if(a == null || b == null) return null;
  var d = a - b; return { now: a, before: b, th: Math.abs(d) < 0.02 ? 'ทรงตัว' : d > 0 ? 'ดีขึ้น' : 'ลดลง' };
 }
 function Table(p){
  return html`<table class="st-table"><thead><tr>${p.head.map(function(h, i){ return html`<th key=${i} scope="col">${h}</th>`; })}</tr></thead>
   <tbody>${p.rows.map(function(r, i){ return html`<tr key=${i}>${r.map(function(c, j){ return j ? html`<td key=${j} class="num">${c}</td>` : html`<th key=${j} scope="row">${c}</th>`; })}</tr>`; })}</tbody></table>`;
 }
 function GroupPanel(p){
  var grp = GROUPS.filter(function(x){ return x.id === p.group; })[0];
  var list = PG.runs(function(r){ return grp.kinds.indexOf(r.kind) >= 0 && r.source !== 'migrated-best'; });
  var an = PG.analysis(grp.kinds), tr = trend(list);
  if(!list.length) return html`<div class="panel empty" id="grp-empty"><p>ยังไม่มีผลใน “${grp.th}” ${p.group === 'competitive' ? 'ลองเล่น H01–H03 ที่หน้าฝึกฝน' : p.group === 'friend' ? 'ลองท้าเพื่อน (H04) ที่หน้าฝึกฝน' : p.group === 'daily' ? 'ลองท้าทายรายวัน (H05) ที่หน้าฝึกฝน' : p.group === 'exam' ? 'ลองทดสอบความชำนาญรายบทที่หน้าฝึกฝน' : 'ลองฝึกสักชุดที่หน้าฝึกฝน'}</p></div>`;
  var keys = {};
  if(p.group === 'competitive') list.forEach(function(r){ (keys[r.key] = keys[r.key] || []).push(r); });
  return html`<div class="grp">
   <div class="panel"><div class="sum-big">
    <div><b class="num" id="grp-runs">${list.length}</b><small>รอบ</small></div>
    <div><b class="num">${an.total.n}</b><small>ข้อที่นับ</small></div>
    <div><b class="num" id="grp-acc">${pct(an.total.accuracy)}</b><small>ความแม่นยำ</small></div>
    <div><b class="num">${sec(an.total.meanMs)}</b><small>เฉลี่ยข้อที่ถูก</small></div></div>
    ${tr ? html`<p class="small" id="grp-trend">แนวโน้ม: ${tr.th} (5 รอบล่าสุด ${pct(tr.now)} เทียบก่อนหน้า ${pct(tr.before)})</p>` : html`<p class="muted small">ต้องมีอย่างน้อย 4 รอบจึงดูแนวโน้มได้</p>`}
   </div>
   ${p.group === 'competitive' ? html`<div class="panel"><h4>แยกตามโหมดและกติกา</h4><p class="muted small">เทียบกันเฉพาะกติกาและรุ่นคะแนนเดียวกัน</p>
    ${Object.keys(keys).map(function(k){ var l = keys[k], b = l.filter(function(r){ return r.endReason !== 'abandon'; }).sort(function(x, y){ return y.summary.score - x.summary.score; })[0], r0 = l[0];
     return html`<div class="keyrow" key=${k}><b>${MODE_TH[r0.mode] || r0.mode} · ${r0.preset}</b> <span class="chip">${r0.scoring}</span> <span class="muted small">${l.length} รอบ · ดีที่สุด ${b ? b.summary.score + (b.summary.rank ? ' ' + b.summary.rank : '') : '—'}</span></div>`; })}</div>` : null}
   <div class="panel"><h4>รอบล่าสุด</h4>
    <${Table} head=${['เวลา', 'แบบ', 'ถูก', 'แม่นยำ', 'คะแนน']} rows=${list.slice(0, 10).map(function(r){ var s = r.summary; return [when(r.at), (MODE_TH[r.mode] || r.mode) + (r.chapter ? ' ' + r.chapter : '') + (r.endReason === 'abandon' ? ' (ออกก่อน)' : '') + (r.source === 'plan' ? ' (ชุดแนะนำ)' : ''), s.correct + '/' + s.attempts, pct(s.accuracy), s.score + (s.rank ? ' ' + s.rank : '') + (s.stars != null ? ' ' + s.stars + '★' : '')]; })} /></div>
   <div class="panel"><h4>แยกตามคาถา</h4>
    <${Table} head=${['คาถา', 'ข้อ', 'แม่นยำ', 'เฉลี่ย']} rows=${an.spells.map(function(x){ return [sname(x.id), x.n, pct(x.accuracy), sec(x.meanMs)]; })} /></div>
   <div class="panel"><h4>ทดนาที · สแต็ก · Snapshot</h4>
    <${Table} head=${['เรื่อง', 'ข้อ', 'แม่นยำ', 'เฉลี่ย']} rows=${an.cats.map(function(x){ return [x.th, x.n, pct(x.accuracy), sec(x.meanMs)]; })} /></div>
   <div class="panel"><h4>ความเร็วกับความแม่นยำ</h4><p class="muted small">ตอบเร็วแค่ไหน และในช่วงเวลานั้นถูกกี่เปอร์เซ็นต์</p>
    <${Table} head=${['เวลาตอบ', 'ข้อ', 'แม่นยำ']} rows=${an.speed.filter(function(x){ return x.n; }).map(function(x){ return [x.id, x.n, pct(x.accuracy)]; })} /></div>
   <div class="panel"><h4>แยกตามแบบฝึก</h4>
    <${Table} head=${['แบบฝึก', 'ข้อ', 'แม่นยำ', 'เฉลี่ย']} rows=${an.drills.map(function(x){ return [dname(x.id), x.n, pct(x.accuracy), sec(x.meanMs)]; })} /></div>
  </div>`;
 }

 function Bests(){
  var best = NS.storage.getJSON('best', null) || {}, ch = H ? H.loadChapters() : {};
  var cur = H ? H.SCORING_VERSION : '', now = [], old = {};
  Object.keys(best).forEach(function(k){ var p = k.split('|'), b = best[k]; if(!b || typeof b.score !== 'number') return; var row = { k: k, mode: p[0], preset: p[1], scoring: p[3] || '?', b: b }; if(row.scoring === cur) now.push(row); else (old[row.scoring] = old[row.scoring] || []).push(row); });
  var chs = Object.keys(ch);
  return html`<div class="panel bests" aria-labelledby="best-h"><h3 id="best-h">สถิติดีที่สุด</h3>
   ${now.length ? html`<ul class="best-list" id="best-now">${now.map(function(r){ return html`<li key=${r.k}><b>${MODE_TH[r.mode] || r.mode} · ${r.preset}</b> <span class="num">${r.b.score}</span> คะแนน ${r.b.rank ? html`<span class="chip">${r.b.rank}</span>` : null} <span class="muted small">${r.b.correct}/${r.b.attempts} · ${r.scoring}</span></li>`; })}</ul>`
    : html`<p class="muted" id="best-empty">ยังไม่มีสถิติดีที่สุดของกติกาปัจจุบัน (${cur})</p>`}
   ${Object.keys(old).map(function(v){ return html`<div class="legacy" key=${v} data-scoring=${v}><p class="small"><b>ผลรุ่นเก่า ${v}${v === 'score-1.0.0' ? ' (ROUND 05)' : ''}</b> เก็บไว้แยก ไม่เทียบกับรุ่นปัจจุบัน</p>
     <ul class="best-list">${old[v].map(function(r){ return html`<li key=${r.k}>${MODE_TH[r.mode] || r.mode} · ${r.preset}: <span class="num">${r.b.score}</span>${r.b.rank ? ' ' + r.b.rank : ''}</li>`; })}</ul></div>`; })}
   <h4>ดาวทดสอบความชำนาญ</h4>
   ${chs.length ? html`<p class="small" id="best-stars">${chs.sort().map(function(id){ return id + ' ' + ch[id].stars + '★'; }).join(' · ')}</p>` : html`<p class="muted small">ยังไม่มีผลทดสอบรายบท</p>`}
  </div>`;
 }

 function History(){
  var list = PG.runs(function(r){ return r.source !== 'migrated-best'; }).slice(0, 30);
  return html`<details class="panel history"><summary>ประวัติทั้งหมด (${PG.runs(function(r){ return r.source !== 'migrated-best'; }).length} รอบ)</summary>
   <ol class="hist">${list.map(function(r){ var s = r.summary; return html`<li key=${r.id} data-kind=${r.kind}><span class="chip">${PG.KIND_TH[r.kind]}</span> ${MODE_TH[r.mode] || r.mode}${r.chapter ? ' ' + r.chapter : ''} · ${when(r.at)} · ถูก ${s.correct}/${s.attempts}${r.kind === 'ranked' || r.kind === 'challenge' || r.kind === 'friend' || r.kind === 'daily' ? ' · ' + s.score + ' คะแนน' : ''}${r.endReason === 'abandon' ? ' · ออกก่อนจบ' : ''}</li>`; })}</ol>
  </details>`;
 }

 function Backup(p){
  var t = useState(''), text = t[0], setText = t[1];
  var r = useState(null), res = r[0], setRes = r[1];
  var c = useState(false), confirm = c[0], setConfirm = c[1];
  var m = useState(null), msg = m[0], setMsg = m[1];
  var sh = useState(null), show = sh[0], setShow = sh[1];   // { text, bytes } made once when shown, not on every render
  var pc = useState(false), pruneOk = pc[0], setPruneOk = pc[1];
  var cm = useState(null), copyMsg = cm[0], setCopyMsg = cm[1];
  var jsonRef = useRef(null);
  var busy = useState(false), working = busy[0], setWorking = busy[1];
  var fileRef = useRef(null), alive = useRef(true);
  useEffect(function(){ return function(){ alive.current = false; }; }, []);
  function check(src){ var out = PG.inspect(src); setRes(out); setConfirm(false); setPruneOk(false); setMsg(null); }
  function onFile(e){
   var f = e.target.files && e.target.files[0]; if(!f) return;
   if(f.size > PG.LIMITS.importBytes){ setRes({ ok: false, errors: ['ไฟล์ใหญ่เกิน ' + sizeTh(PG.LIMITS.importBytes) + ' (ไฟล์นี้ ' + sizeTh(f.size) + ') ยังไม่ได้อ่านไฟล์'], warnings: [] }); return; }
   var rd = new g.FileReader(); rd.onload = function(){ if(alive.current){ setText(String(rd.result || '')); check(String(rd.result || '')); } };
   rd.onerror = function(){ if(alive.current) setRes({ ok: false, errors: ['อ่านไฟล์ไม่สำเร็จ'], warnings: [] }); };
   rd.readAsText(f);
  }
  function done(x){ if(!alive.current) return; setWorking(false); setMsg(x); setRes(null); setConfirm(false); setPruneOk(false); }
  function mergeTh(o){
   if(o.error === 'needs-confirm') return { ok: false, th: 'ยังไม่ได้รวม: ต้องลบรายการเก่าที่สุด ' + o.merge.prune.total + ' รายการ (ข้อมูลเปลี่ยนหลังตรวจ) ตรวจไฟล์อีกครั้งแล้วยืนยัน ไม่มีอะไรถูกเขียน' };
   if(o.error === 'limit') return { ok: false, th: 'ยังไม่ได้รวม: เกินขีดจำกัดแม้ลบรายการเก่าที่ลบได้หมดแล้ว (รายการที่เก็บสถิติดีที่สุดไม่ถูกลบ) ไม่มีอะไรถูกเขียน' };
   if(!o.historySaved) return { ok: false, th: 'รวมไม่สำเร็จ (' + o.error + ') ไม่มีอะไรถูกเขียน ข้อมูลเดิมยังอยู่ครบ' };
   var t = 'เพิ่ม ' + o.added.runs + ' รอบ ' + o.added.attempts + ' คำตอบ ' + o.added.reviews + ' เรื่องทบทวน' + (o.pruned.total ? ' · ลบรายการเก่าที่สุด ' + o.pruned.runs + ' รอบ ' + o.pruned.attempts + ' คำตอบ ' + o.pruned.reviews + ' เรื่องทบทวน ตามที่ยืนยัน' : '') + (o.kept ? ' · เก็บของเดิม ' + o.kept + ' รายการที่ id ชน' : '');
   if(o.sessionOnly) return { ok: false, th: 'รวมแล้วเฉพาะในหน้านี้ (session-only) ยังไม่ได้บันทึกถาวร: ' + t + ' ส่งออก JSON เก็บไว้ หรือกด “ลองบันทึกอีกครั้ง”' };
   if(!o.localSaved) return { ok: false, th: 'รวมประวัติแล้ว: ' + t + ' · แต่บันทึกการตั้งค่า/สถิติดีที่สุดไม่สำเร็จ (ยังเป็นค่าเดิม) ดูแถบด้านบน' };
   return { ok: true, th: 'รวมข้อมูลแล้ว: ' + t + (o.local.length ? ' · อัปเดต ' + o.local.join(', ') : '') };
  }
  function replaceTh(o, what){
   if(!o.historySaved) return { ok: false, th: what + 'ไม่สำเร็จ (' + o.error + ') ไม่มีอะไรถูกเขียน ข้อมูลเดิมยังอยู่ครบ' };
   if(o.sessionOnly) return { ok: false, th: what + 'แล้วเฉพาะในหน้านี้ (session-only) ยังไม่ได้บันทึกถาวร สำรองไว้ที่ ' + o.backup };
   if(!o.localSaved) return { ok: false, th: what + 'ประวัติแล้ว แต่บันทึกการตั้งค่า/สถิติดีที่สุดไม่สำเร็จ (ยังเป็นค่าเดิม) ข้อมูลก่อนหน้าสำรองไว้ที่ ' + o.backup + ' ดูแถบด้านบน' };
   return { ok: true, th: what + 'แล้ว ข้อมูลก่อนหน้าสำรองไว้ที่ ' + o.backup };
  }
  function doMerge(){ var mg = res.preview.merge; setWorking(true); PG.merge(res.data, { allowPrune: pruneOk ? mg.prune.total : 0 }).then(function(o){ done(mergeTh(o)); }); }
  function doReplace(){ setWorking(true); PG.replace(res.data, 'replace').then(function(o){ done(replaceTh(o, 'แทนที่ข้อมูล EP.02 ')); }); }
  function doRestore(id){ if(!g.confirm || g.confirm('กู้คืนจากสำรอง ' + id + '? ข้อมูล EP.02 ปัจจุบันจะถูกสำรองก่อน แล้วแทนที่')){ setWorking(true); PG.restore(id).then(function(o){ done(o.historySaved === undefined && !o.ok ? { ok: false, th: 'กู้คืนไม่สำเร็จ (' + o.error + ') ไม่มีอะไรถูกเขียน ข้อมูลเดิมยังอยู่ครบ' } : replaceTh(o, 'กู้คืน')); }); } }
  p.undoRef.current = doRestore;
  function dl(id){ PG.backupText(id).then(function(t){ if(!alive.current) return; if(!t){ setMsg({ ok: false, th: 'อ่านสำรอง ' + id + ' ไม่ได้' }); return; } if(!download(t, 'radalibar-ep02-' + id + '.json')) setMsg({ ok: false, th: 'ดาวน์โหลดไม่ได้ในหน้านี้' }); }); }
  function toggleShow(){ if(show){ setShow(null); setCopyMsg(null); return; } var info = PG.exportInfo(); setShow({ text: info.text, bytes: info.bytes }); }
  function doCopy(){ if(!show) return; copyText(show.text, jsonRef.current).then(function(ok){ if(alive.current) setCopyMsg(ok ? 'คัดลอกแล้ว (' + sizeTh(show.bytes) + ')' : 'คัดลอกอัตโนมัติไม่ได้ในเบราว์เซอร์นี้ เลือกข้อความแล้วคัดลอกเอง'); }); }
  var pv = res && res.ok ? res.preview : null, bks = PG.backups(), mg = pv ? pv.merge : null, needPrune = !!(mg && mg.prune.total);
  return html`<div class="panel backup" aria-labelledby="bk-h" id="backup">
   <h3 id="bk-h">สำรองและย้ายข้อมูล <small lang="en">Backup</small></h3>
   <p class="small">ไฟล์ JSON มีเฉพาะข้อมูล EP.02 (ไม่มีข้อมูล EP.01 และไม่มีเสียง)</p>
   <div class="row"><button type="button" class="btn" id="st-export" onClick=${p.onExport}>ส่งออก JSON</button>
    <button type="button" class="btn ghost" id="st-show" onClick=${toggleShow}>${show ? 'ซ่อนข้อความ' : 'แสดงข้อความสำหรับคัดลอก'}</button></div>
   ${show ? html`<div><textarea class="json" id="st-json" ref=${jsonRef} readOnly rows="4" value=${show.text} onFocus=${function(e){ e.target.select(); }}></textarea>
     <div class="row"><button type="button" class="btn ghost sm" id="st-copy" onClick=${doCopy}>คัดลอก</button><span class="muted small">${sizeTh(show.bytes)}</span>${copyMsg ? html`<span class="small" role="status" id="st-copymsg">${copyMsg}</span>` : null}</div></div>` : null}
   <h4>นำเข้า</h4>
   <div class="row"><input type="file" accept="application/json,.json" id="st-file" ref=${fileRef} onChange=${onFile} /></div>
   <textarea class="json" id="st-paste" rows="3" placeholder="หรือวางข้อความ JSON ที่นี่" value=${text} onInput=${function(e){ setText(e.target.value); setRes(null); }}></textarea>
   <div class="row"><button type="button" class="btn ghost sm" id="st-check" disabled=${!text.trim()} onClick=${function(){ check(text); }}>ตรวจข้อมูล</button></div>
   ${res && !res.ok ? html`<div class="notice warn" role="alert" id="imp-err"><b>นำเข้าไม่ได้ ยังไม่มีอะไรถูกเขียน</b><ul class="small">${res.errors.map(function(e, i){ return html`<li key=${i}>${e}</li>`; })}</ul></div>` : null}
   ${pv ? html`<div class="imp-preview" id="imp-preview" role="status">
     <p><b>ตัวอย่างก่อนนำเข้า</b>${pv.from ? ' · จาก ' + pv.from : ''}${pv.exportedAt ? ' · ส่งออกเมื่อ ' + when(pv.exportedAt) : ''}</p>
     <${Table} head=${['ข้อมูล', 'ใหม่', 'ซ้ำ (เหมือนเดิม)', 'ชน (id เดียวกันแต่ต่าง)']} rows=${[['รอบ', pv.runs.add, pv.runs.same, pv.runs.collide], ['คำตอบ', pv.attempts.add, pv.attempts.same, pv.attempts.collide], ['ทบทวน', pv.reviews.add, pv.reviews.same, pv.reviews.collide]]} />
     ${pv.collisionCount ? html`<p class="notice warn small" id="imp-collide">พบ ${pv.collisionCount} รายการที่ id ชนกับข้อมูลเดิม ถ้ารวมข้อมูล จะเก็บของเดิมไว้และข้ามรายการเหล่านี้: ${pv.collisions.slice(0, 5).join(', ')}${pv.collisionCount > 5 ? ' …' : ''}</p>` : null}
     ${res.warnings.length ? html`<ul class="small muted">${res.warnings.map(function(w, i){ return html`<li key=${i}>${w}</li>`; })}</ul>` : null}
     <p class="small">การตั้งค่าในไฟล์: ${pv.local.length ? pv.local.join(', ') : 'ไม่มี'}${pv.localChanged.length ? ' · ต่างจากเครื่องนี้: ' + pv.localChanged.join(', ') : ''} (รวมข้อมูลจะเก็บค่าตั้งของเครื่องนี้ไว้ สถิติดีที่สุดและดาวเลือกค่าที่ดีกว่าในกติการุ่นเดียวกัน)</p>
     <p class="small muted">ขนาดไฟล์ ${sizeTh(pv.bytes)}</p>
     <div class="merge-plan" id="imp-plan"><${Table} head=${['ถ้ารวม', 'ตอนนี้', 'หลังรวม', 'ขีดจำกัด']} rows=${[['รอบ', mg.before.runs, mg.projected.runs, mg.limits.runs], ['คำตอบ', mg.before.attempts, mg.projected.attempts, mg.limits.attempts], ['ทบทวน', mg.before.reviews, mg.projected.reviews, mg.limits.reviews]]} />
      ${mg.skippedAttempts ? html`<p class="small muted">ข้าม ${mg.skippedAttempts} คำตอบ เพราะรอบของคำตอบเหล่านั้นชนกับรอบในเครื่องนี้ (กันข้อมูลไม่ตรงกัน)</p>` : null}</div>
     ${!pv.mergeOk ? html`<p class="notice warn small" id="imp-limit">รวมไม่ได้: แม้ลบรายการเก่าที่ลบได้ทั้งหมดก็ยังเกินขีดจำกัด (รายการที่ย้ายมาและรายการที่เก็บสถิติดีที่สุด/ดาวจะไม่ถูกลบ) ใช้ “แทนที่” หรือเลือกไฟล์ที่เล็กลง</p>`
      : needPrune ? html`<div class="notice warn small" id="imp-prune"><p><b>ถ้ารวม จะเกินขีดจำกัด</b> ต้องลบรายการเก่าที่สุด ${mg.prune.runs} รอบ (ในเครื่อง ${mg.prune.existingRuns} · จากไฟล์ ${mg.prune.importedRuns}) พร้อมคำตอบของรอบนั้น ${mg.prune.attempts} คำตอบ และเรื่องทบทวน ${mg.prune.reviews} เรื่อง${mg.prune.oldestAt ? ' (เก่าสุดตั้งแต่ ' + when(mg.prune.oldestAt) + ')' : ''} รายการที่เก็บสถิติดีที่สุด ดาว และรายการที่ย้ายมาจะไม่ถูกลบ</p>
        <label class="tg"><input type="checkbox" id="imp-pruneok" checked=${pruneOk} onChange=${function(e){ setPruneOk(e.target.checked); }} /> ยอมให้ลบรายการเก่าที่สุด: ${mg.prune.runs} รอบ · ${mg.prune.attempts} คำตอบ · ${mg.prune.reviews} เรื่องทบทวน (ส่งออก JSON เก็บไว้ก่อนได้)</label></div>` : null}
     <div class="row"><button type="button" class="btn" id="imp-merge" disabled=${working || !pv.mergeOk || (needPrune && !pruneOk)} onClick=${doMerge}>รวมข้อมูล (ข้ามรายการซ้ำ)</button></div>
     <label class="tg small"><input type="checkbox" id="imp-confirm" checked=${confirm} onChange=${function(e){ setConfirm(e.target.checked); }} /> ฉันเข้าใจว่าการแทนที่จะลบข้อมูล EP.02 ในเครื่องนี้ทั้งหมดแล้วใช้ข้อมูลจากไฟล์แทน (สำรองข้อมูลเดิมอัตโนมัติก่อน · EP.01 ไม่ถูกแตะ)</label>
     <div class="row"><button type="button" class="btn ghost warnb" id="imp-replace" disabled=${!confirm || working} onClick=${doReplace}>แทนที่ข้อมูล EP.02</button></div>
    </div>` : null}
   ${msg ? html`<p class=${'notice small ' + (msg.ok ? '' : 'warn')} role="status" id="imp-msg">${msg.th}</p>` : null}
   <h4>สำรองอัตโนมัติ</h4>
   ${bks.length ? html`<ul class="small bk-list" id="bk-list">${bks.map(function(b){ return html`<li key=${b.id} data-id=${b.id}>${when(b.at)} · ${({ migration: 'ก่อนย้ายข้อมูล', replace: 'ก่อนแทนที่', restore: 'ก่อนกู้คืน', retry: 'ก่อนบันทึกซ้ำ' })[b.reason] || b.reason}${b.runs != null ? ' · ' + b.runs + ' รอบ ' + b.attempts + ' คำตอบ' : ''}${b.bytes ? ' · ' + sizeTh(b.bytes) : ''}${b.session ? ' · เฉพาะหน้านี้' : ''}
     <button type="button" class="btn ghost sm" onClick=${function(){ dl(b.id); }}>ดาวน์โหลด</button>
     <button type="button" class="btn ghost sm" disabled=${working} onClick=${function(){ doRestore(b.id); }}>กู้คืน</button></li>`; })}</ul>`
    : html`<p class="muted small">ยังไม่มี ระบบจะสำรองให้เองก่อนย้ายข้อมูล แทนที่ หรือกู้คืน (เก็บ ${PG.LIMITS.backups} ชุดล่าสุด)</p>`}
  </div>`;
 }

 function StatsView(props){
  var st = useProgress();
  var gs = useState('practice'), group = gs[0], setGroup = gs[1];
  var ex = useState(null), exMsg = ex[0], setExMsg = ex[1];
  var rm = useState(null), retryMsg = rm[0], setRetryMsg = rm[1];
  var undoRef = useRef(function(){});
  function onExport(){ var info = PG.exportInfo(), ok = download(info.text, fileName()); setExMsg(ok ? 'สร้างไฟล์ ' + fileName() + ' แล้ว (' + sizeTh(info.bytes) + ' · ' + info.runs + ' รอบ ' + info.attempts + ' คำตอบ) ถ้าไม่ดาวน์โหลด ใช้ “แสดงข้อความสำหรับคัดลอก”' : 'ดาวน์โหลดไม่ได้ในหน้านี้ ใช้ “แสดงข้อความสำหรับคัดลอก” แทน'); }
  function onRetry(){ PG.retry().then(function(o){ setRetryMsg(o.ok ? { ok: true, th: 'บันทึกถาวรแล้ว รวมกับข้อมูลที่มีอยู่โดยไม่ทับของเดิม' + (o.kept ? ' (เก็บของเดิม ' + o.kept + ' รายการที่ id ชน)' : '') + (o.backup ? ' · สำรองข้อมูลที่เคยบันทึกไว้ที่ ' + o.backup : '') } : { ok: false, th: 'ยังบันทึกไม่ได้ (' + (o.error || 'error') + ') ข้อมูลในหน้านี้ยังอยู่ ข้อมูลที่เคยบันทึกไว้ไม่ถูกแตะ' }); }); }
  function onRetryLocal(){ PG.retryLocal().then(function(o){ setRetryMsg(o.ok ? { ok: true, th: 'บันทึกการตั้งค่าและสถิติดีที่สุดแล้ว' } : { ok: false, th: 'ยังบันทึกการตั้งค่าไม่ได้ (' + ((o.localError && o.localError.error) || 'error') + ') ค่าเดิมยังอยู่' }); }); }
  function onKeepLocal(){ PG.dropPendingLocal(); setRetryMsg({ ok: true, th: 'ใช้การตั้งค่าเดิมของเครื่องนี้ต่อ' }); }
  function onUndo(id){ undoRef.current(id); }
  var head = html`<div class="vhead"><h2 id="view-title" tabIndex="-1" ref=${props.titleRef}>สถิติ <small lang="en">Statistics</small></h2>
   <p class="lead">ความคืบหน้า ประวัติ จุดอ่อน เรื่องที่ต้องทบทวน และสำรองข้อมูล</p></div>`;
  if(!st.ready) return html`<section aria-labelledby="view-title">${head}<div class="panel" role="status" id="st-loading">กำลังโหลดสถิติ…</div></section>`;
  var all = PG.runs(function(r){ return r.source !== 'migrated-best'; });
  return html`<section aria-labelledby="view-title" class="stats">
   ${head}
   <${Banner} st=${st} onExport=${onExport} onRetry=${onRetry} onRetryLocal=${onRetryLocal} onKeepLocal=${onKeepLocal} onUndo=${onUndo} retryMsg=${retryMsg} />
   ${exMsg ? html`<p class="notice small" role="status" id="st-exmsg">${exMsg}</p>` : null}
   ${!all.length ? html`<div class="panel empty" id="st-empty"><h3>ยังไม่มีประวัติ EP.02</h3>
     <p>เมื่อฝึก ทดสอบบท หรือเล่นท้าทาย ผลจะมาอยู่ที่นี่ แยกโหมดฝึกกับโหมดท้าทายไว้ไม่ปนกัน ยังไม่มีตัวเลขใดที่แต่งขึ้น</p>
     <a class="btn" href="#train">ไปหน้าฝึกฝน</a></div>`
    : html`<${NextPanel} />
     <div class="tabs-inline" role="tablist" aria-label="กลุ่มสถิติ">${GROUPS.map(function(x){ return html`<button key=${x.id} type="button" role="tab" id=${'grp-' + x.id} aria-selected=${group === x.id} class=${'chip-btn' + (group === x.id ? ' cur' : '')} onClick=${function(){ setGroup(x.id); }}>${x.th}</button>`; })}</div>
     <${GroupPanel} group=${group} />`}
   <${Bests} />
   ${all.length ? html`<${History} />` : null}
   <${Backup} onExport=${onExport} undoRef=${undoRef} />
  </section>`;
 }

 NS.ui = Object.assign(NS.ui || {}, { StatsView: StatsView });
})(window);
