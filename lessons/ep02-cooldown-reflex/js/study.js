/* Radalibar EP.02 · Study tab: 12 spell cards, five duration groups and shortcuts, PYT calculator,
   interactive timeline with snapshot events, printable sheets. Every number comes from RLB_EP02.clock. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02, React = g.React;
 if(!NS || !React || !NS.ui) return;
 var U = NS.ui, html = U.html, C = NS.clock, S = NS.spells, M = NS.media;
 var useState = React.useState, useRef = React.useRef, useEffect = React.useEffect;
 var fmtAuto = U.fmtAuto;
 function randInt(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
 function groupOf(base){ return S.DURATIONS.filter(function(d){ return d.seconds === base; })[0]; }
 function exampleFor(sp){ var d = groupOf(sp.base), r = C.parseClock(d.example.cast); return { cast: d.example.cast, call: C.tacticalCall(C.createCast({ spellId: sp.id, castMs: r.ms, pyt: false })) }; }

 /* ---------- quick self-check on a card (unscored) ---------- */
 function QuickCheck(p){
  function make(){ return (randInt(1, 14) * 60 + randInt(0, 59)) * 1000; }
  var st = useState(make), cast = st[0], setCast = st[1];
  var rs = useState(null), res = rs[0], setRes = rs[1];
  var n = useState(0), k = n[0], setK = n[1];
  var c = C.createCast({ spellId: p.spell.id, castMs: cast, pyt: false });
  function answer(ms){ M.unlock(); var ok = ms === C.callSeconds(c) * 1000; setRes(ok); M.effect(ok ? 'correct' : 'wrong'); }
  var sc = C.shortcutFor(p.spell.base, (cast / 1000) % 60);
  return html`<div class="qc" role="group" aria-label="ลองคิดเวลา ไม่นับคะแนน">
   <div class="qc-q">${p.hideName ? 'คาถานี้' : p.spell.en} กดตอน <b class="num">${C.formatClock(cast)}</b> คอลว่าอะไร</div>
   ${res == null ? html`<${U.TimeAnswer} key=${k} id=${'qc-' + p.spell.id + '-' + k} onSubmit=${answer} autoFocus=${true} label="คำตอบ" />`
    : html`<div class=${'cp-res ' + (res ? 'ok' : 'bad')} role="status"><b>${res ? '✓ ถูกต้อง' : '✗ ยังไม่ใช่'}</b> คำตอบ <span class="num">${C.tacticalCall(c)}</span><p>${p.hideCD ? '' : sc.th}</p></div>`}
   <div class="cp-actions">${res != null ? html`<button type="button" class="btn ghost" onClick=${function(){ setCast(make()); setRes(null); setK(k + 1); }}>ข้อใหม่</button>` : null}
    <button type="button" class="btn ghost" onClick=${p.onClose}>ปิด</button></div></div>`;
 }

 /* ---------- one card ---------- */
 function SpellCard(p){
  var sp = p.spell, pr = S.PRIORITY[sp.priority];
  var rn = useState(false), showName = rn[0], setShowName = rn[1];
  var rc = useState(false), showCD = rc[0], setShowCD = rc[1];
  var fl = useState(false), flipped = fl[0], setFlipped = fl[1];
  var qc = useState(false), check = qc[0], setCheck = qc[1];
  var nameHidden = p.hideNames && !showName, cdHidden = p.hideCD && !showCD;
  useEffect(function(){ setShowName(false); setShowCD(false); }, [p.hideNames, p.hideCD]);
  useEffect(function(){ setFlipped(false); }, [p.flip]);
  var d = groupOf(sp.base), ex = exampleFor(sp), showBack = !p.flip || flipped;
  var pron = M.url(M.MANIFEST.pronunciation[sp.id]);
  return html`<article class=${'card pr-' + sp.priority} aria-label=${nameHidden ? 'การ์ดคาถา (ซ่อนชื่อ)' : 'การ์ด ' + sp.en}>
   <div class="card-front">
    <${U.SpellIcon} id=${sp.id} size=${72} hideName=${nameHidden} />
    <div class="cf-text">
     ${nameHidden ? html`<div class="nm hidden">??? <button type="button" class="chip-btn" onClick=${function(){ setShowName(true); }}>ดูชื่อ</button></div>`
      : html`<div class="nm"><b lang="en">${sp.en}</b><span>${sp.th}</span></div>`}
     ${cdHidden ? html`<div class="cd hidden">?? วินาที <button type="button" class="chip-btn" onClick=${function(){ setShowCD(true); }}>ดูคูลดาวน์</button></div>`
      : html`<div class="cd"><b class="num">${sp.base}</b> วินาที <span class="muted num">(${d.label})</span></div>`}
     <div class="prio"><span class=${'pr pr-' + sp.priority} aria-hidden="true">${pr.mark}</span> ${pr.th}</div>
    </div>
   </div>
   ${p.flip ? html`<button type="button" class="btn ghost flipbtn" aria-expanded=${flipped ? 'true' : 'false'} onClick=${function(){ setFlipped(!flipped); }}>${flipped ? 'พลิกกลับ' : 'พลิกการ์ด'}</button>` : null}
   ${showBack ? html`<dl class="card-back">
    <dt>บทบาท</dt><dd>${sp.roleTh}</dd>
    <dt>ผล</dt><dd>${sp.effectTh}</dd>
    <dt>ดูอะไร</dt><dd>${sp.noticeTh}</dd>
    ${sp.exceptionTh ? html`<dt>ข้อยกเว้น</dt><dd>${sp.exceptionTh}</dd>` : null}
    ${sp.studyNoteTh ? html`<dt>หมายเหตุ</dt><dd>${sp.studyNoteTh}</dd>` : null}
    ${cdHidden ? null : html`<dt>ทางลัด</dt><dd>${d.shortcutTh}${d.carryTh ? html`<br/>${d.carryTh}` : null}</dd>
    <dt>ตัวอย่าง</dt><dd class="num">กด ${ex.cast} → คอล ${ex.call}</dd>`}
    ${sp.retired ? html`<dt>ค่าเก่า</dt><dd>${sp.retired.base} วินาที เลิกใช้แล้ว</dd>` : null}
    <dt>ที่มา</dt><dd class="muted">ชุดข้อมูลของ Rada ${S.PROFILE.date} · ${sp.evidence === 'owner-profile' ? 'ข้อมูลเจ้าของโปรเจกต์' : sp.evidence}</dd>
    ${pron ? html`<dt>ออกเสียง</dt><dd><button type="button" class="chip-btn" onClick=${function(){ M.unlock(); try{ var a = new Audio(pron); a.addEventListener('error', function(){ M.markFailed(pron); }); a.play().catch(function(){}); }catch(e){} }}>▶ ฟัง</button></dd>` : null}
   </dl>` : null}
   <div class="card-actions">
    <button type="button" class="btn" onClick=${function(){ setCheck(!check); }} aria-expanded=${check ? 'true' : 'false'}>ลองคิดเวลา</button>
    <button type="button" class="btn ghost" onClick=${function(){ NS.practice.preset({ focusSpell: sp.id }); g.location.hash = '#train'; }}>ตั้งค่าฝึกคาถานี้</button>
   </div>
   ${check ? html`<${QuickCheck} spell=${sp} hideName=${nameHidden} hideCD=${cdHidden} onClose=${function(){ setCheck(false); }} />` : null}
  </article>`;
 }


 /* ---------- ROUND 08b · PYT study card (an emblem talent, shown beside the 12 spell cards, not as a 13th spell) ---------- */
 function PytCard(){
  var ex = { k: 3, d: 5, a: 4 }, st = Math.min(8, ex.k + ex.a), pct = 12 + st;
  return html`<article class="card pyt-card" id="pyt-card" aria-label="การ์ด Pull Yourself Together">
   <div class="card-front">
    <${U.PytIcon} size=${72} />
    <div class="cf-text">
     <div class="nm"><b lang="en">Pull Yourself Together</b><span>PYT · ตราสัญลักษณ์ (Emblem talent)</span></div>
     <div class="cd"><b class="num">12%</b> + <b class="num">1%</b> ต่อคิลหรือแอสซิสต์ · สูงสุด <b class="num">8</b> สแต็ก = <b class="num">20%</b></div>
     <div class="prio muted small">ไม่ใช่คาถาตัวที่ 13 เป็นทาเลนต์ในตรา ลดคูลดาวน์ของคาถา</div>
    </div>
   </div>
   <dl class="card-back">
    <dt>นับอะไร</dt><dd>คิล + แอสซิสต์ เท่านั้น การตายไม่นับ และไม่ลดสแต็ก</dd>
    <dt>ตัวอย่าง</dt><dd class="num">K/D/A ${ex.k}/${ex.d}/${ex.a} → ${ex.k} + ${ex.a} = ${st} สแต็ก → 12% + ${st}% = ${pct}%</dd>
    <dt>เกิน 8</dt><dd>คิล + แอสซิสต์ เกิน 8 ก็นับแค่ 8 สแต็ก (ลด 20%)</dd>
    <dt>Snapshot</dt><dd>นับคิลและแอสซิสต์ ณ ตอนที่กดคาถา คูลดาวน์ที่เริ่มนับแล้วไม่เปลี่ยน แม้ได้คิลเพิ่มทีหลัง คิลใหม่มีผลกับการกดครั้งถัดไป (Rada ทดสอบในเกม ไม่ใช่ข้อมูลจากผู้พัฒนาเกม)</dd>
    <dt>สูตร</dt><dd class="num">คูลดาวน์จริง = คูลดาวน์พื้นฐาน × (100 − ลด%)</dd>
   </dl>
  </article>`;
 }

 function Cards(){
  var f = useState('all'), prio = f[0], setPrio = f[1];
  var dsel = useState('all'), dur = dsel[0], setDur = dsel[1];
  var hn = useState(false), hideNames = hn[0], setHideNames = hn[1];
  var hc = useState(false), hideCD = hc[0], setHideCD = hc[1];
  var fp = useState(false), flip = fp[0], setFlip = fp[1];
  var list = S.list.filter(function(s){ return (prio === 'all' || s.priority === prio) && (dur === 'all' || String(s.base) === dur); });
  return html`<div>
   <div class="toolbar" role="group" aria-label="ตัวกรองการ์ด">
    <label>ความสำคัญ<select value=${prio} onChange=${function(e){ setPrio(e.target.value); }}>
     <option value="all">ทั้งหมด</option><option value="green">● สำคัญมาก</option><option value="yellow">▲ ควรจำ</option><option value="red">■ เสริม</option></select></label>
    <label>คูลดาวน์<select value=${dur} onChange=${function(e){ setDur(e.target.value); }}>
     <option value="all">ทั้งหมด</option>${S.durations.map(function(d){ return html`<option key=${d} value=${String(d)}>${d} วินาที</option>`; })}</select></label>
    <label class="tg"><input type="checkbox" checked=${hideNames} onChange=${function(e){ setHideNames(e.target.checked); }} /> ซ่อนชื่อ</label>
    <label class="tg"><input type="checkbox" checked=${hideCD} onChange=${function(e){ setHideCD(e.target.checked); }} /> ซ่อนคูลดาวน์</label>
    <label class="tg"><input type="checkbox" checked=${flip} onChange=${function(e){ setFlip(e.target.checked); }} /> โหมดพลิกการ์ด</label>
   </div>
   <p class="muted small">แสดง ${list.length} จาก ${S.list.length} คาถา · ${M.iconScoringEnabled() ? 'ไอคอนจริงครบ 12 อัน Rada ตรวจแล้ว ใช้นับคะแนนจำไอคอนได้' : M.SPELL_IDS.every(function(id){ return M.MANIFEST.icons[id].present; }) ? 'ใช้ไอคอนจริงแล้ว การให้คะแนนจำไอคอนยังปิดอยู่จนกว่า Rada จะตรวจไอคอนครบ 12 อัน' : 'ไอคอนบางอันยังเป็นสัญลักษณ์ชั่วคราว จึงยังไม่มีการให้คะแนนจำไอคอน'}</p>
   <div class="cards" aria-live="polite">${list.map(function(s){ return html`<${SpellCard} key=${s.id} spell=${s} hideNames=${hideNames} hideCD=${hideCD} flip=${flip} />`; })}</div>
   <h4 class="pyt-h">ตรา PYT <small class="muted">ไม่ใช่คาถา แต่ช่วยลดคูลดาวน์คาถา</small></h4>
   <div class="pyt-cards"><${PytCard} /></div>
  </div>`;
 }

 /* ---------- five groups and shortcuts ---------- */
 function Shortcuts(){
  return html`<div class="rules">${S.DURATIONS.map(function(d){
   var list = S.list.filter(function(s){ return s.base === d.seconds; });
   var sp = list[0];
   function ex(sec){ var c = C.createCast({ spellId: sp.id, castMs: (3 * 60 + sec) * 1000, pyt: false }); return '03:' + (sec < 10 ? '0' : '') + sec + ' → ' + C.tacticalCall(c); }
   return html`<div class="panel rule-card" key=${d.seconds}>
    <div class="rule-h"><b class="num">${d.seconds}</b> วินาที <small>(${d.label}) · ${list.length} คาถา</small></div>
    <div class="chips">${list.map(function(s){ return html`<span key=${s.id} class="chip"><span class=${'pr pr-' + s.priority} aria-hidden="true">${S.PRIORITY[s.priority].mark}</span> ${s.en}</span>`; })}</div>
    <div class="rule-row"><b>${d.shortcutTh}</b><span class="num">${ex(d.carryFrom ? d.carryFrom - 1 : 34)}</span></div>
    ${d.carryTh ? html`<div class="rule-row carry"><b>${d.carryTh}</b><span class="num">${ex(d.carryFrom)}</span></div>` : null}
    <div class="muted small">มี PYT 0 สแต็ก: คอลบวก ${d.seconds - d.zeroStackDeduction} วินาที (ลบ ${d.zeroStackDeduction})</div>
   </div>`; })}</div>`;
 }

 /* ---------- calculator ---------- */
 function Calculator(){
  var sp = useState('flicker'), spell = sp[0], setSpell = sp[1];
  var ct = useState('02:34'), castTxt = ct[0], setCastTxt = ct[1];
  var py = useState(false), pyt = py[0], setPyt = py[1];
  var sk = useState(0), stacks = sk[0], setStacks = sk[1];
  var ka = useState({ k: '', a: '' }), kda = ka[0], setKda = ka[1];
  var spc = useState(''), special = spc[0], setSpecial = spc[1];
  var prev = useRef(null), last = useRef(null);
  var rules = Object.keys(S.SPECIAL_RULES).filter(function(id){ return S.SPECIAL_RULES[id].spell === spell; });
  if(special && rules.indexOf(special) < 0) special = '';
  var parsed = C.parseClock(castTxt), cast = null, err = parsed.ok ? '' : parsed.th;
  if(parsed.ok){ try{ cast = C.createCast({ spellId: spell, castMs: parsed.ms, pyt: pyt, stacks: pyt ? stacks : undefined, special: special || null }); }catch(e){ err = 'คำนวณไม่ได้'; } }
  var key = cast ? [spell, cast.castMs, pyt, stacks, special].join('|') : null;
  var rule = cast && cast.special ? S.SPECIAL_RULES[cast.special] : null, durOnly = !!(rule && cast.anchorKnown === false);   // interrupted Arrival: start point not verified
  if(key && last.current && last.current.key !== key) prev.current = last.current;
  if(key && (!last.current || last.current.key !== key)) last.current = { key: key, cast: cast, spell: spell, pyt: pyt, stacks: stacks };
  var diff = null;
  if(cast && prev.current && prev.current.cast.castMs === cast.castMs && prev.current.spell === spell){
   var a = prev.current.cast, delta = a.durationMs - cast.durationMs;
   if(delta !== 0){
    var why = a.special !== cast.special ? (cast.special ? 'เปิดกรณี ' + U.specialLabel(cast) : 'ปิดกรณีพิเศษ') : a.pyt !== cast.pyt ? (cast.pyt ? 'เปิด PYT' : 'ปิด PYT') : 'สแต็กเปลี่ยนจาก ' + a.stacks + ' เป็น ' + cast.stacks;
    diff = why + ': ใช้เวลา' + (delta > 0 ? 'น้อยลง ' : 'มากขึ้น ') + C.formatDuration(Math.abs(delta)) + ' วินาที · พร้อมจริง ' + C.exactReady(a) + ' → ' + C.exactReady(cast) + ' · คอล ' + C.tacticalCall(a) + ' → ' + C.tacticalCall(cast);
   }
  }
  function fromKA(k, a){ setKda({ k: k, a: a }); var kk = /^\d{1,3}$/.test(k) ? +k : 0, aa = /^\d{1,3}$/.test(a) ? +a : 0; setStacks(Math.min(8, kk + aa)); if(!pyt) setPyt(true); }
  return html`<div class="panel calcbox">
   <div class="form">
    <label>คาถา<select value=${spell} onChange=${function(e){ setSpell(e.target.value); setSpecial(''); }}>${S.list.map(function(s){ return html`<option key=${s.id} value=${s.id}>${s.en} · ${s.base} s</option>`; })}</select></label>
    <label>เวลาที่กด<input value=${castTxt} inputmode="numeric" autocomplete="off" aria-invalid=${err ? 'true' : 'false'} onInput=${function(e){ setCastTxt(e.target.value.slice(0, 9)); }} /><span class="err" aria-live="polite">${err}</span></label>
    <label class="tg"><input type="checkbox" checked=${pyt} onChange=${function(e){ setPyt(e.target.checked); }} /> <${U.PytIcon} size=${24} off=${!pyt} /> มีตรา PYT</label>
    <label>สแต็ก: <b class="num">${stacks}</b> → ลด ${pyt ? 12 + stacks : 0}%<input type="range" min="0" max="8" step="1" value=${stacks} disabled=${!pyt} aria-label="จำนวนสแต็ก 0 ถึง 8" onInput=${function(e){ setStacks(Number(e.target.value)); setKda({ k: '', a: '' }); }} /></label>
    <label>หรือใส่ K<input class="short" value=${kda.k} inputmode="numeric" aria-label="จำนวนคิล" onInput=${function(e){ fromKA(e.target.value.replace(/\D/g, '').slice(0, 3), kda.a); }} /></label>
    <label>A<input class="short" value=${kda.a} inputmode="numeric" aria-label="จำนวนแอสซิสต์" onInput=${function(e){ fromKA(kda.k, e.target.value.replace(/\D/g, '').slice(0, 3)); }} /></label>
    ${rules.length ? html`<label>กรณีพิเศษ<select id="calc-special" value=${special} onChange=${function(e){ setSpecial(e.target.value); }}>
      <option value="">ปกติ</option>${rules.map(function(id){ return html`<option key=${id} value=${id}>${S.SPECIAL_RULES[id].th}${S.SPECIAL_RULES[id].scoredAllowed ? '' : ' (ศึกษาเท่านั้น)'}</option>`; })}</select></label>` : null}
   </div>
   ${cast ? html`<div class="out">
    <div><span>ใช้เวลา</span><b class="num">${C.formatDuration(cast.durationMs)} s</b></div>
    ${durOnly ? html`<div class="muted small">กรณีถูกขัดยังไม่ได้ทดสอบแยก จึงไม่บอกเวลาพร้อมและเวลาคอล</div>` : html`
    <div><span>พร้อมจริง</span><b class="num">${C.exactReady(cast)}</b></div>
    <div class="call"><span>คอลให้ทีม</span><b class="num">${C.tacticalCall(cast)}</b></div>`}</div>
    <p class="why">${S.get(spell).base} × (100 − ${cast.reductionPct})% = ${C.formatDuration(cast.normalMs)} วินาที${rule ? (rule.kind === 'scale' ? ' · ปิดคิล × 0.60 = ' : ' · ลบ 30 แต่ไม่ต่ำกว่า 40 = ') + C.formatDuration(cast.durationMs) + ' วินาที' : ''}${durOnly ? '' : ' · คอลปัดลงหลังบวกเวลาที่กดแล้ว ไม่ใช่เวลาที่พร้อมจริง'}${(kda.k || kda.a) && (+kda.k || 0) + (+kda.a || 0) > 8 ? ' · K+A เกิน 8 นับแค่ 8' : ''}</p>
    ${rule ? html`<p class="evrow"><${U.Evidence} code=${rule.evidence} prefix=${rule.kind === 'scale' ? 'ลด 40%: ' : 'คืน 30 วินาที: '} />
      ${cast.pyt && rule.pytEvidence ? html`<${U.Evidence} code=${rule.pytEvidence} prefix="รวมกับ PYT: " />` : null}
      ${rule.anchorEvidence ? html`<${U.Evidence} code=${rule.anchorEvidence} prefix="นับจากตอนกดร่าย: " />` : null}
      ${rule.floorEvidence && cast.floorApplied ? html`<${U.Evidence} code=${rule.floorEvidence} prefix="ต่ำสุด 40: " />` : null}
      ${rule.stackOrderEvidence && cast.pyt ? html`<${U.Evidence} code=${rule.stackOrderEvidence} prefix="ใช้สแต็กก่อนกด: " />` : null}</p>` : null}
    ${rule ? html`<p class="muted small" data-scored=${C.scoredEligible(cast) ? 'yes' : 'no'}>${C.scoredEligible(cast) ? 'กรณีนี้ใช้ในโหมดที่มีคะแนนได้' : 'กรณีนี้ใช้ศึกษาเท่านั้น ยังไม่ใช้ในโหมดที่มีคะแนน'}</p>` : null}
    <${U.ThreeTimes} cast=${cast} />
    ${diff ? html`<p class="diff" role="status">เปลี่ยนจากเดิม: ${diff}</p>` : null}` : null}
  </div>`;
 }

 /* ---------- interactive timeline with snapshot events ---------- */
 var OWNERS = ['ศัตรู 1', 'ศัตรู 2', 'ศัตรู 3', 'ศัตรู 4', 'ศัตรู 5'];
 function TimelineTool(){
  var ns = useState(5 * 60000), now = ns[0], setNow = ns[1];
  var sp = useState(0), speed = sp[0], setSpeed = sp[1];
  var cs = useState([]), casts = cs[0], setCasts = cs[1];
  var es = useState([]), events = es[0], setEvents = es[1];
  var os = useState(0), owner = os[0], setOwner = os[1];
  var ss = useState('flicker'), spell = ss[0], setSpell = ss[1];
  var ps = useState({}), pytOf = ps[0], setPytOf = ps[1];
  var ms = useState(''), msg = ms[0], setMsg = ms[1];
  var nowRef = useRef(now), raf = useRef(0), lastT = useRef(0);
  useEffect(function(){ nowRef.current = now; }, [now]);
  useEffect(function(){
   if(!speed) return;
   lastT.current = performance.now();
   function step(t){ var dt = Math.min(250, t - lastT.current); lastT.current = t; var n = nowRef.current + Math.round(dt * speed / 10) * 10; nowRef.current = n; setNow(n); raf.current = requestAnimationFrame(step); }
   raf.current = requestAnimationFrame(step);
   function vis(){ if(document.hidden) setSpeed(0); }
   document.addEventListener('visibilitychange', vis);
   return function(){ cancelAnimationFrame(raf.current); document.removeEventListener('visibilitychange', vis); };
  }, [speed]);
  function stepBy(d){ setSpeed(0); var n = Math.max(0, Math.min(C.MAX_MS, now + d)); n -= n % 10; setNow(n); }
  var ownerId = 'E' + (owner + 1), pytOn = !!pytOf[ownerId];
  function addCast(){
   var k = C.stacksAtCast(events, ownerId, now);
   if(k.ambiguous){ setMsg('มีคิลหรือแอสซิสต์ที่เวลาเดียวกันพอดี ลำดับไม่ชัด เลื่อนเวลาก่อนแล้วค่อยกด'); return; }
   var c = C.createCast({ id: 'c' + (casts.length + 1), spellId: spell, ownerId: ownerId, castMs: now, pyt: pytOn, stacks: pytOn ? k.stacks : undefined });
   setCasts(casts.concat([c])); setMsg(OWNERS[owner] + ' กด ' + S.get(spell).en + (pytOn ? ' ด้วย ' + k.stacks + ' สแต็ก' : '') + ' → พร้อม ' + C.exactReady(c));
  }
  function addKA(){
   var id = 'ev' + (events.length + 1);
   setEvents(events.concat([{ id: id, ownerId: ownerId, type: 'assist', atMs: now }]));
   var k = C.stacksAtCast(events.concat([{ id: id, ownerId: ownerId, type: 'assist', atMs: now }]), ownerId, now + 10);
   setMsg(OWNERS[owner] + ' ได้คิลหรือแอสซิสต์ → ' + (pytOn ? 'สแต็กเป็น ' + k.stacks + ' (มีผลกับการกดครั้งถัดไปเท่านั้น)' : 'ไม่มี PYT จึงไม่เปลี่ยนอะไร'));
  }
  function loadReplay(){
   var R = NS.lessons.REPLAY, T = U.T, ev = [{ id: 'as1', ownerId: 'E1', type: 'assist', atMs: T(R.assist) }];
   var c1 = C.createCast({ id: 'c1', spellId: 'flicker', ownerId: 'E1', castMs: T(R.cast1), pyt: true, stacks: 0 });
   setSpeed(0); setPytOf({ E1: true }); setOwner(0); setSpell('flicker'); setEvents(ev); setCasts([c1]); setNow(T(R.check));
   setMsg('ตัวอย่าง: ' + R.cast1 + ' กด Flicker (PYT 0 สแต็ก) แล้วได้แอสซิสต์ ' + R.assist + ' ตอนนี้ ' + R.check + ' ลองเลื่อนเวลาไปที่ ' + C.exactReady(c1) + ' แล้วกดใหม่ที่ ' + R.recast);
  }
  var lo = casts.length ? Math.min.apply(null, casts.map(function(c){ return c.castMs; })) - 5000 : now - 5000;
  var hi = Math.max(now + 5000, casts.length ? Math.max.apply(null, casts.map(function(c){ return c.readyMs; })) + 5000 : now + 120000);
  return html`<div class="panel tltool">
   <div class="tl-clock"><${U.Clock} time=${fmtAuto(now)} size="lg" label=${'เวลาเกม ' + fmtAuto(now)} />
    <div class="row">
     <button type="button" class="btn ghost" onClick=${function(){ stepBy(-1000); }}>−1 s</button>
     <button type="button" class="btn ghost" onClick=${function(){ stepBy(1000); }}>+1 s</button>
     <button type="button" class="btn ghost" onClick=${function(){ stepBy(10000); }}>+10 s</button>
     ${[0, 1, 2, 4, 8].map(function(x){ return html`<button type="button" key=${x} class=${'btn ghost' + (speed === x ? ' on' : '')} aria-pressed=${speed === x ? 'true' : 'false'} onClick=${function(){ setSpeed(x); }}>${x === 0 ? '❚❚' : x + '×'}</button>`; })}
    </div></div>
   <div class="form">
    <label>ใคร<select value=${String(owner)} onChange=${function(e){ setOwner(Number(e.target.value)); }}>${OWNERS.map(function(o, i){ return html`<option key=${i} value=${String(i)}>${o}${pytOf['E' + (i + 1)] ? ' · PYT' : ''}</option>`; })}</select></label>
    <label>คาถา<select value=${spell} onChange=${function(e){ setSpell(e.target.value); }}>${S.list.map(function(s){ return html`<option key=${s.id} value=${s.id}>${s.en}</option>`; })}</select></label>
    <label class="tg"><input type="checkbox" checked=${pytOn} onChange=${function(e){ var o = Object.assign({}, pytOf); o[ownerId] = e.target.checked; setPytOf(o); }} /> <${U.PytIcon} size=${22} off=${!pytOn} /> คนนี้มี PYT</label>
   </div>
   <div class="row">
    <button type="button" class="btn" onClick=${addCast}>กดคาถาตอนนี้</button>
    <button type="button" class="btn ghost" onClick=${addKA}>+ คิล/แอสซิสต์</button>
    <button type="button" class="btn ghost" onClick=${loadReplay}>โหลดตัวอย่าง Snapshot</button>
    <button type="button" class="btn ghost" onClick=${function(){ setCasts([]); setEvents([]); setMsg(''); setSpeed(0); }}>ล้าง</button>
   </div>
   <p class="why" role="status">${msg}</p>
   ${casts.length === 0 ? html`<p class="muted">ยังไม่มีคาถาบนเส้นเวลา เลือกคนและคาถา แล้วกด “กดคาถาตอนนี้”</p>` : html`<ul class="tl-list">${casts.map(function(c){
    var ready = C.isReady(c, now), oi = Number(c.ownerId.slice(1)) - 1;
    return html`<li key=${c.id}><div class="tl-row-h"><${U.SpellIcon} id=${c.spellId} size=${28} decorative=${true} /><b>${OWNERS[oi]}</b> ${S.get(c.spellId).en}
      ${c.pyt ? html`<span class="chip">PYT ${c.stacks} สแต็ก (ล็อกตอนกด)</span>` : null}
      <span class=${'chip ' + (ready ? 'ok' : 'bad')}>${ready ? 'พร้อม' : 'เหลือ ' + C.formatDuration(C.remainingMs(c, now)) + ' s'}</span></div>
     <${U.TimelineBar} cast=${c} from=${lo} to=${hi} now=${now} showCall=${true} /></li>`; })}</ul>`}
   ${events.length ? html`<p class="muted small">เหตุการณ์: ${events.map(function(e){ return OWNERS[Number(e.ownerId.slice(1)) - 1] + ' +K/A ' + fmtAuto(e.atMs); }).join(' · ')}</p>` : null}
  </div>`;
 }

 /* ---------- printable sheets ---------- */
 function ShortcutSheet(){
  return html`<div class="sheet"><h3>Radalibar EP.02 · แผ่นทางลัดคูลดาวน์</h3>
   <p>อ่านเวลา: พิมพ์ 434 หรือ 0434 = 4:34 · ข้อมูลชุดฝึก ${S.PROFILE.date} (ไม่ใช่ค่าแพตช์ปัจจุบันโดยอัตโนมัติ)</p>
   <table><thead><tr><th>คูลดาวน์</th><th>คาถา</th><th>วิธีบวก</th><th>ตัวอย่าง</th></tr></thead><tbody>
   ${S.DURATIONS.map(function(d){ var list = S.list.filter(function(s){ return s.base === d.seconds; }), ex = exampleFor(list[0]);
    return html`<tr key=${d.seconds}><td><b>${d.seconds} s</b> (${d.label})</td><td>${list.map(function(s){ return s.en + ' ' + S.PRIORITY[s.priority].mark; }).join(', ')}</td>
     <td>${d.shortcutTh}${d.carryTh ? html`<br/>${d.carryTh}` : null}</td><td>${ex.cast} → ${ex.call}</td></tr>`; })}</tbody></table>
   <p>● สำคัญมาก ▲ ควรจำ ■ เสริม · Sprint 75 วินาที (ค่าเก่า 100 เลิกใช้) · Independent fan-made educational project.</p></div>`;
 }
 function StackSheet(){
  var t = C.tacticalTable(), bases = Object.keys(t).map(Number).sort(function(a, b){ return b - a; });
  return html`<div class="sheet"><h3>Radalibar EP.02 · แผ่นสแต็ก PYT</h3>
   <p>PYT = 12% + 1% ต่อคิลหรือแอสซิสต์ สูงสุด 8 ครั้ง (20%) · การตาย ครีป เลเวล ไม่นับ · ไม่มี PYT = 0%</p>
   <table><caption>วินาทีที่บวกเพื่อคอล (กดตอนวินาทีเต็ม ปัดลงหลังบวกแล้ว)</caption><thead><tr><th>คูลดาวน์</th>${[0,1,2,3,4,5,6,7,8].map(function(k){ return html`<th key=${k}>${k}</th>`; })}</tr></thead>
    <tbody>${bases.map(function(b){ return html`<tr key=${b}><th>${b} s</th>${t[b].map(function(v, k){ return html`<td key=${k}>${v}</td>`; })}</tr>`; })}</tbody></table>
   <table><caption>เวลาจริง (วินาที)</caption><thead><tr><th>คูลดาวน์</th>${[0,1,2,3,4,5,6,7,8].map(function(k){ return html`<th key=${k}>${k}</th>`; })}</tr></thead>
    <tbody>${bases.map(function(b){ return html`<tr key=${b}><th>${b} s</th>${[0,1,2,3,4,5,6,7,8].map(function(k){ return html`<td key=${k}>${C.formatDuration(C.durationMs(b, 12 + k))}</td>`; })}</tr>`; })}</tbody></table>
   <p>คอลใช้สื่อสารเท่านั้น เวลาพร้อมจริงดูจากค่าที่มีเศษ · Snapshot: สแต็กล็อกตอนกด (ผลทดสอบของ Rada)</p></div>`;
 }
 function PrintSheets(){
  var st = useState(null), which = st[0], setWhich = st[1];
  useEffect(function(){
   if(!which) return;
   document.body.classList.add('printing');
   function done(){ document.body.classList.remove('printing'); setWhich(null); }
   g.addEventListener('afterprint', done);
   var id = setTimeout(function(){ try{ g.print(); }catch(e){} }, 50);
   return function(){ clearTimeout(id); g.removeEventListener('afterprint', done); document.body.classList.remove('printing'); };
  }, [which]);
  var pv = useState('shortcut'), preview = pv[0], setPreview = pv[1];
  return html`<div class="panel">
   <div class="row">
    <button type="button" class=${'btn ghost' + (preview === 'shortcut' ? ' on' : '')} aria-pressed=${preview === 'shortcut' ? 'true' : 'false'} onClick=${function(){ setPreview('shortcut'); }}>แผ่นทางลัด</button>
    <button type="button" class=${'btn ghost' + (preview === 'stack' ? ' on' : '')} aria-pressed=${preview === 'stack' ? 'true' : 'false'} onClick=${function(){ setPreview('stack'); }}>แผ่นสแต็ก PYT</button>
    <button type="button" class="btn" onClick=${function(){ setWhich(preview); }}>พิมพ์ / บันทึก PDF</button>
   </div>
   <div class=${'print-sheet' + (which ? ' active' : '')} data-sheet=${preview}>${preview === 'shortcut' ? html`<${ShortcutSheet} />` : html`<${StackSheet} />`}</div>
  </div>`;
 }

 /* ---------- special mechanics and evidence (round 03c) ---------- */
 var KIND_TH = [['observed', 'สิ่งที่เห็นในเกม'], ['derived', 'คำนวณต่อจากสูตร'], ['convention', 'ข้อตกลงการฝึก'], ['assumption', 'สมมติฐานและสิ่งที่ยังไม่ตรวจ']];
 function EvidenceLegend(){
  return html`<div class="evrow" aria-label="ความหมายของป้ายหลักฐาน">${Object.keys(S.EVIDENCE).map(function(k){ return html`<${U.Evidence} key=${k} code=${k} />`; })}<${U.Evidence} code="CONVENTION" /></div>`;
 }
 function stackRows(){ var rows = [{ pyt: false, label: 'ไม่มีตรา' }]; for(var k = 0; k <= 8; k++) rows.push({ pyt: true, stacks: k, label: 'PYT ' + k + ' สแต็ก' }); return rows; }
 function obsFor(list, r){ return list.filter(function(x){ return x.pyt === r.pyt && (x.stacks == null || x.stacks === r.stacks); })[0] || null; }
 function mk(spell, r, special){ return C.createCast({ spellId: spell, castMs: 0, pyt: r.pyt, stacks: r.pyt ? r.stacks : undefined, special: special || null }); }
 function ExecuteTable(){
  var obs = S.OBSERVATIONS.execute;
  return html`<div class="tbl-wrap"><table class="mech-table" id="exec-table"><caption class="cap-note">ทุกช่องคำนวณจากสูตร ยกเว้นช่อง “เห็นในเกม” ซึ่งเป็นค่าที่ Rada สังเกตเอง</caption>
   <thead><tr><th>กรณี</th><th class="num">ปกติ</th><th class="num">ปิดคิล</th><th class="num">ในเกมน่าจะแสดง</th><th class="num">คอล +</th><th>เห็นในเกม</th><th>โหมดคะแนน</th></tr></thead>
   <tbody>${stackRows().map(function(r, i){
    var n = mk('execute', r), l = mk('execute', r, 'execute-lethal'), o = obsFor(obs, r);
    return html`<tr key=${i}><th scope="row">${r.label}</th><td class="num">${C.formatDuration(n.durationMs)}</td><td class="num"><b>${C.formatDuration(l.durationMs)}</b></td>
     <td class="num">${C.initialDisplay(l)}</td><td class="num">${C.tacticalOffset(l)}</td>
     <td>${o ? html`<b class="num">${o.displayedSeconds}</b> <${U.Evidence} code=${o.evidence} />` : html`<span class="muted">—</span>`}</td>
     <td>${C.scoredEligible(l) ? 'ใช้ได้' : html`<span class="muted">ศึกษาเท่านั้น</span>`}</td></tr>`; })}</tbody></table></div>`;
 }
 function ArrivalTables(){
  var obs = S.OBSERVATIONS.arrival;
  return html`<div>
   <h4>เริ่มนับตั้งแต่กดร่าย <${U.Evidence} code="OWNER_TESTED" /></h4>
   <p class="small" id="arrival-anchor">คูลดาวน์ Arrival เริ่มนับทันทีตอนกดร่าย ไม่ใช่ตอนร่ายเสร็จหรือตอนยกเลิก การยกเลิกไม่ย้ายจุดเริ่มนับ (Rada ทดสอบในเกม)</p>
   <div class="tbl-wrap"><table class="mech-table" id="arrival-anchor-table"><caption class="cap-note">ตัวอย่างที่ Rada ทดสอบ ไม่มีตรา</caption><thead><tr><th>กรณี</th><th class="num">กด</th><th class="num">ยกเลิก</th><th class="num">พร้อม</th></tr></thead>
    <tbody>${S.OBSERVATIONS.arrivalAnchor.map(function(o, i){ return html`<tr key=${i}><th scope="row">${o.cancel ? 'กดยกเลิกเอง' : 'ร่ายสำเร็จ'}</th><td class="num">${o.cast}</td><td class="num">${o.cancel || '—'}</td><td class="num"><b>${o.readyAfterCancel || o.readyAfterChannel}</b></td></tr>`; })}</tbody></table></div>
   <h4>ค่าที่ Rada เห็นในเกม (กดยกเลิกเอง) <${U.Evidence} code="OWNER_TESTED" /></h4>
   <div class="tbl-wrap"><table class="mech-table" id="arrival-observed"><thead><tr><th>กรณี</th><th class="num">ปกติ</th><th class="num">หลังยกเลิก (เกมแสดง)</th></tr></thead>
    <tbody>${obs.map(function(o, i){ return html`<tr key=${i}><th scope="row">${o.pyt ? 'PYT ' + o.stacks + ' สแต็ก' : 'ไม่มีตรา'}</th><td class="num">${o.normalSeconds}</td><td class="num"><b>${o.cancelledDisplayedSeconds}</b></td></tr>`; })}</tbody></table></div>
   <h4>สูตรชั่วคราว: มากกว่าระหว่าง 40 กับ (ปกติ − 30) <${U.Evidence} code="HYPOTHESIS" /></h4>
   <p class="muted small">ตรงกับ 3 กรณีข้างบน แต่ยังไม่ยืนยันว่าเกมมีค่าต่ำสุด 40 จริง ไม่มีตรา 75 − 30 = 45 ไม่ถึงค่าต่ำสุด จึงไม่ขึ้นกับสมมติฐานนี้ แถวที่มีตราใช้ศึกษาเท่านั้น</p>
   <div class="tbl-wrap"><table class="mech-table" id="arrival-formula"><thead><tr><th>กรณี</th><th class="num">ปกติ</th><th class="num">ยกเลิก</th><th>วัดแล้ว?</th><th>โหมดคะแนน</th></tr></thead>
    <tbody>${stackRows().map(function(r, i){
     var n = mk('arrival', r), c = mk('arrival', r, 'arrival-cancelled'), o = obsFor(obs, r);
     return html`<tr key=${i}><th scope="row">${r.label}</th><td class="num">${C.formatDuration(n.durationMs)}</td><td class="num">${C.formatDuration(c.durationMs)}</td>
      <td>${o ? 'วัดแล้ว' : html`<span class="muted">ยังไม่วัด</span>`}</td><td>${C.scoredEligible(c) ? 'ใช้ได้' : html`<span class="muted">ศึกษาเท่านั้น</span>`}</td></tr>`; })}</tbody></table></div>
   <p class="muted small">ถูกขัดระหว่างร่าย: อิงคำอธิบายในเกม (คืน 30 วินาที) ยังไม่ได้ทดสอบแยกจากการกดยกเลิกเอง จึงใช้ศึกษาเท่านั้น และยังไม่บอกเวลาพร้อม</p>
  </div>`;
 }
 function Mechanics(){
  // Same worked replay as V09; falls back to the spec values so Study still works if lesson data fails to load.
  var R = (NS.lessons && NS.lessons.REPLAY) || { owner: 'E1', cast1: '05:34', assist: '06:00', recast: '07:20' }, ev = [{ id: 'a1', ownerId: R.owner, type: 'assist', atMs: U.T(R.assist) }];
  var c1 = C.createCast({ spellId: 'flicker', ownerId: R.owner, castMs: U.T(R.cast1), pyt: true, stacks: C.stacksAtCast(ev, R.owner, U.T(R.cast1)).stacks });
  var c2 = C.createCast({ spellId: 'flicker', ownerId: R.owner, castMs: U.T(R.recast), pyt: true, stacks: C.stacksAtCast(ev, R.owner, U.T(R.recast)).stacks });
  var ex8 = mk('execute', { pyt: true, stacks: 8 }, 'execute-lethal');
  return html`<div class="mech">
   <p class="small">ป้ายบอกที่มาของแต่ละข้อ สมมติฐานยังไม่ใช่ความจริงที่ยืนยันแล้ว</p><${EvidenceLegend} />
   <h4>Snapshot: คูลดาวน์ล็อกตอนกด <${U.Evidence} code="OWNER_TESTED" /></h4>
   <p>Rada ทดสอบในเกมและยืนยันแล้ว (ไม่ใช่ข้อมูลทางการจากผู้พัฒนาเกม) คิลหรือแอสซิสต์ระหว่างคูลดาวน์ไม่เปลี่ยนคูลดาวน์ที่เดินอยู่ สแต็กใหม่ใช้กับการกดครั้งถัดไป</p>
   <ol class="claims" id="snapshot-replay">
    <li>${R.cast1} กด Flicker มี PYT ${c1.stacks} สแต็ก → ${C.formatDuration(c1.durationMs)} วินาที</li>
    <li>${R.assist} ได้แอสซิสต์ 1 ครั้ง → ลูกที่เดินอยู่ไม่เปลี่ยน</li>
    <li>คอล ${C.tacticalCall(c1)} · พร้อมจริง ${C.exactReady(c1)}</li>
    <li>${R.recast} กดใหม่ มี ${c2.stacks} สแต็ก → ${C.formatDuration(c2.durationMs)} วินาที พร้อมจริง ${C.exactReady(c2)}</li></ol>
   <h4>เวลาสามแบบ อย่าปนกัน</h4>
   <p class="small">ตัวอย่าง Execute ปิดคิล PYT 8 สแต็ก: ตัดสินว่าพร้อมด้วยเวลาที่คำนวณได้เสมอ ตัวเลขในเกมเป็นค่าประมาณ ส่วนคอลเป็นข้อตกลงของทีม</p>
   <${U.ThreeTimes} cast=${ex8} />
   <h4>Execute ปิดคิล + PYT</h4>
   <p class="small">ทางลัด: ปิดคิล = คูลดาวน์ปกติ × 0.6 · ไม่มีตรา 54 · ตราศูนย์สแต็ก 47.52 (คอล +47) · เต็มตรา 43.20 (คอล +43)</p>
   <p class="evrow"><${U.Evidence} code="UNVERIFIED" prefix="ใช้สแต็กก่อนกด: " /><span class="muted small">ยังไม่รู้ว่าคิลจาก Execute ครั้งนั้นนับสแต็กก่อนหรือหลัง</span></p>
   <p class="muted small">โหมดที่มีคะแนน: ใช้ได้เมื่อไม่มีตรา และ PYT 8 สแต็ก ส่วน PYT 0–7 สแต็กใช้ศึกษาเท่านั้นจนกว่าจะยืนยันลำดับสแต็กของคิลนั้น · Arrival ร่ายสำเร็จ และกดยกเลิกเองแบบไม่มีตรา (45 วินาทีจากตอนกด) ใช้ได้ · Arrival ยกเลิกแบบมีตรา และถูกขัด ใช้ศึกษาเท่านั้น</p>
   <${ExecuteTable} />
   <h4>Arrival ไปถึง เทียบกับยกเลิก</h4>
   <${ArrivalTables} />
   <h4>ทุกข้อพร้อมที่มา</h4>
   ${KIND_TH.map(function(k){ var list = S.MECHANICS.filter(function(m){ return m.kind === k[0]; }); return html`<div key=${k[0]}><h5>${k[1]}</h5>
    <ul class="claims">${list.map(function(m){ return html`<li key=${m.id} data-claim=${m.id}><${U.Evidence} code=${m.convention ? 'CONVENTION' : m.evidence} /> ${m.th}<small>${m.source}</small></li>`; })}</ul></div>`; })}
  </div>`;
 }

 /* ---------- Study tab ---------- */
 var SECTIONS = [['st-cards', 'การ์ดคาถา'], ['st-groups', 'ทางลัด 5 กลุ่ม'], ['st-calc', 'เครื่องคิดเลข PYT'], ['st-mech', 'กลไกพิเศษและหลักฐาน'], ['st-tl', 'ไทม์ไลน์'], ['st-print', 'แผ่นสรุป']];
 function StudyView(p){
  function jump(id){ var el = document.getElementById(id); if(el){ try{ el.scrollIntoView({ block: 'start' }); }catch(e){} var h = el.querySelector('h3'); if(h){ h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } } }
  return html`<section aria-labelledby="view-title">
   <div class="vhead"><h2 id="view-title" tabIndex="-1" ref=${p.titleRef}>ศึกษาคาถา <small lang="en">Study</small></h2>
    <p class="lead">คาถา 12 ชนิด แต่มีเวลาคูลดาวน์แค่ 5 แบบ: 120 · 90 · 75 · 50 · 35 วินาที</p></div>
   <p class="profile">${S.PROFILE.sourceTh} · ข้อมูล ${S.PROFILE.dataVersion} · สูตร ${C.RULES_VERSION}</p>
   <nav class="subnav" aria-label="ส่วนของหน้าศึกษา">${SECTIONS.map(function(s){ return html`<button type="button" key=${s[0]} class="chip-btn" onClick=${function(){ jump(s[0]); }}>${s[1]}</button>`; })}</nav>
   <div id="st-cards" class="sect"><h3>การ์ดคาถา 12 ชนิด</h3><${Cards} /></div>
   <div id="st-groups" class="sect"><h3>ห้ากลุ่มเวลาและทางลัด</h3><p class="muted small">สีบอกลำดับการเรียนเท่านั้น ดูรูปทรงและข้อความประกอบเสมอ</p><${Shortcuts} /></div>
   <div id="st-calc" class="sect"><h3>เครื่องคิดเลข PYT และสแต็ก</h3><${Calculator} /></div>
   <div id="st-mech" class="sect"><h3>กลไกพิเศษและหลักฐาน</h3><${Mechanics} /></div>
   <div id="st-tl" class="sect"><h3>ไทม์ไลน์คูลดาวน์</h3><p class="muted small">เลื่อนเวลา ให้คนกดคาถา เพิ่มคิลหรือแอสซิสต์ แล้วดูว่าเวลาที่ล็อกไว้ไม่เปลี่ยน (Snapshot: Rada ทดสอบในเกมยืนยันแล้ว)</p><${TimelineTool} /></div>
   <div id="st-print" class="sect"><h3>แผ่นสรุปสำหรับพิมพ์</h3><${PrintSheets} /></div>
   <p class="muted small">ต้องการตรวจสูตรละเอียด เปิด <a href="diagnostic.html">หน้าตรวจสูตรเวลา</a></p>
  </section>`;
 }
 NS.ui.StudyView = StudyView;
})(window);
