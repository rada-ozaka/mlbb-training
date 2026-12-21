/* Radalibar EP.02 · H04 Friend Challenge and H05 Daily Challenge screens, sharing panel (ROUND 07).
   Rules live in js/match.js (plans, links, nicknames, comparison, first attempts) and js/challenge.js (scoring).
   Nicknames and every value read from a link are rendered as plain text (React text nodes, canvas fillText).
   Nothing leaves the device unless the player presses copy, download or share. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02, React = g.React;
 if(!NS || !React || !g.htm || !NS.ui || !NS.ui.training || !NS.match || !NS.challenge) return;
 var html = g.htm.bind(React.createElement);
 var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;
 var MT = NS.match, H = NS.challenge, Q = NS.questions, S = NS.spells, C = NS.clock, T = NS.ui.training, SH = NS.share;
 var MODE_TH = { H04: 'ท้าเพื่อน', H05: 'ท้าทายรายวัน' };
 function pct(x){ return x == null ? '—' : (100 * x).toFixed(1) + '%'; }
 function secs(ms){ return ms == null ? '—' : (ms / 1000).toFixed(2) + ' วินาที'; }
 function thDay(day){ var p = day.split('-'); return +p[2] + '/' + +p[1] + '/' + p[0]; }
 function untilTh(ms){ var m = Math.max(0, Math.ceil(ms / 60000)), h = Math.floor(m / 60); return (h ? h + ' ชม. ' : '') + (m % 60) + ' นาที'; }

 /* ---------- hub cards (inside the challenge hub) ---------- */
 function MatchHub(p){
  var reg = MT.loadReg(), now = Date.now(), day = MT.dayUTC7(now), dEntry = reg.daily[MT.dailyId(day)] || null;
  return html`<div class="chal-cards match-cards">
   <div class="ccard"><b>ท้าเพื่อน <small lang="en">Friend Challenge</small></b><span class="small">20 ข้อ (เลือก 10 หรือ 30 ได้) เพื่อนได้โจทย์ความยากเท่ากันทุกข้อ ตัวเลขส่วนใหญ่ต่างกัน (บางข้ออาจตรงกันเมื่อความยากนั้นมีคำตอบได้แบบเดียว) ส่งลิงก์ QR หรือรูปการ์ดให้เพื่อน</span>
    <span class="muted small">ไม่มีเซิร์ฟเวอร์ ผลที่ส่งกันเป็นผลที่รายงานเอง</span>
    <button type="button" class="btn" id="start-H04" onClick=${p.onFriend}>สร้างการท้าทาย</button></div>
   <div class="ccard"><b>ท้าทายรายวัน <small lang="en">Daily Challenge</small></b><span class="small">ชุดเดียวกันทุกคน 20 ข้อ วันที่ ${thDay(day)} (เวลาไทย UTC+7) ชุดใหม่ในอีก ${untilTh(MT.nextDayStartMs(now) - now)}</span>
    <span class="muted small" id="h05-status">${dEntry ? (dEntry.result ? 'วันนี้เล่นแล้ว: ' + dEntry.result.s + ' คะแนน · ถูก ' + dEntry.result.c + '/' + dEntry.result.a + ' (ครั้งแรกที่นับ) เล่นซ้ำได้เป็นการฝึก' : 'วันนี้เริ่มไปแล้วแต่ไม่จบ ครั้งต่อไปเป็นการฝึก') : 'วันนี้ยังไม่เล่น ครั้งแรกที่กดเริ่มคือครั้งที่นับ'}</span>
    <button type="button" class="btn" id="start-H05" onClick=${p.onDaily}>เล่นชุดวันนี้</button></div>
  </div>`;
 }

 /* ---------- nickname field ---------- */
 function NickField(p){
  var st = useState(p.value || ''), v = st[0], setV = st[1];
  var chk = v ? MT.checkNickname(v) : null;
  useEffect(function(){ p.onChange(chk && chk.ok ? chk.value : null); }, [v]);
  return html`<label class="nick">ชื่อเล่นของคุณ (1–16 ตัวอักษร ไทย ลาว อังกฤษ ตัวเลข ช่องว่าง _ - ต้องมีตัวอักษรหรือตัวเลข)
   <input id="nick" value=${v} maxLength="64" autocomplete="nickname" aria-invalid=${chk && !chk.ok ? 'true' : 'false'} onInput=${function(e){ setV(e.target.value); }} />
   <span class="err" aria-live="polite" id="nick-err">${chk && !chk.ok ? chk.th : ''}</span>
   <span class="muted small">ชื่อเล่นอยู่ในเครื่องนี้ และจะอยู่ในลิงก์หรือรูปเฉพาะเมื่อคุณกดแชร์เอง</span></label>`;
 }
 function ResultLine(p){ var r = p.r; return html`<span class="res-line"><b class="num">${r.s}</b> คะแนน · ถูก <b class="num">${r.c}/${r.a}</b> (${pct(r.a ? r.c / r.a : null)}) · เฉลี่ย ${secs(r.m)} · คอมโบ ${r.b}</span>`; }

 /* ---------- comparison ---------- */
 function Versus(p){
  var a = p.a, b = p.b, cmp = MT.compare(a.result, b.result);
  var rows = [['ความแม่นยำ', function(r){ return pct(r.a ? r.c / r.a : null); }, 'accuracy'], ['เวลาเฉลี่ยข้อที่ถูก', function(r){ return secs(r.m); }, 'mean'], ['ข้อที่ถูก', function(r){ return r.c + '/' + r.a; }, 'correct'], ['คอมโบสูงสุด', function(r){ return String(r.b); }, 'combo'], ['คะแนน', function(r){ return String(r.s); }, 'score']];
  return html`<div class="panel vs" id="vs">
   <h4>เทียบผล <span class="chip warn">ผลที่รายงานเอง ไม่ได้ยืนยัน</span></h4>
   <table class="vs-t"><thead><tr><th></th><th scope="col" class=${cmp.winner === 'a' ? 'win' : ''}>${a.nick}</th><th scope="col" class=${cmp.winner === 'b' ? 'win' : ''}>${b.nick}</th></tr></thead>
    <tbody>${rows.map(function(r){ return html`<tr key=${r[2]} class=${cmp.by === r[2] ? 'dec' : ''}><th scope="row">${r[0]}</th><td class="num">${r[1](a.result)}</td><td class="num">${r[1](b.result)}</td></tr>`; })}</tbody></table>
   <p class="verdict" id="vs-verdict">${cmp.winner ? (cmp.winner === 'a' ? a.nick : b.nick) + ' ชนะ ตัดสินด้วย' + MT.BY_TH[cmp.by] : 'เสมอ (' + MT.BY_TH.draw + ')'}</p>
   <p class="muted small">ลำดับการตัดสิน: ความแม่นยำ → เวลาเฉลี่ยข้อที่ถูก (ไม่มีข้อที่ถูก = แพ้คนที่มีเวลา) → จำนวนข้อที่ถูก → คอมโบสูงสุด → เสมอ · คะแนนไม่ใช้ตัดสิน</p>
  </div>`;
 }

 /* ---------- sharing ---------- */
 function SharePanel(p){
  var sz = useState('square'), size = sz[0], setSize = sz[1];
  var im = useState(null), img = im[0], setImg = im[1];
  var bz = useState(false), busy = bz[0], setBusy = bz[1];
  var ms = useState(''), msg = ms[0], setMsg = ms[1];
  var ENV = MT.shareEnv();
  var text = SH.resultText(Object.assign({}, p.textData, ENV.kind === 'local' || ENV.kind === 'insecure' ? { testNote: 'ลิงก์ทดสอบในเครื่อง ไม่ใช่ลิงก์สาธารณะ' } : {}));
  var qr = null; try{ qr = p.link ? SH.qrEncode(p.link) : null; }catch(e){ qr = null; }
  useEffect(function(){ return function(){ if(img && img.url && img.url.indexOf('blob:') === 0) try{ URL.revokeObjectURL(img.url); }catch(e){} }; }, [img]);
  function make(kind){
   setBusy(true); setMsg('');
   var d = Object.assign({}, kind === 'vs' ? p.vsData : p.cardData, ENV.kind === 'local' || ENV.kind === 'insecure' ? { testLink: true } : {});
   SH.render(kind, d, size).then(function(r){ setImg({ url: r.url, blob: r.blob, kind: kind, size: size, w: r.canvas.width, h: r.canvas.height, fonts: r.fontsReady }); setBusy(false); },
    function(){ setBusy(false); setMsg('สร้างรูปไม่สำเร็จ ใช้ข้อความหรือลิงก์แทนได้'); });
  }
  function copy(t, what){
   function done(ok){ setMsg(ok ? 'คัดลอก' + what + 'แล้ว' : 'คัดลอกไม่ได้ เลือกข้อความแล้วคัดลอกเองได้'); }
   try{ if(g.navigator.clipboard && g.isSecureContext){ g.navigator.clipboard.writeText(t).then(function(){ done(true); }, function(){ done(legacy(t)); }); return; } }catch(e){}
   done(legacy(t));
  }
  function legacy(t){ try{ var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); document.body.removeChild(ta); return ok; }catch(e){ return false; } }
  function shareFile(){
   if(!img || !img.blob) return;
   try{
    var f = new g.File([img.blob], 'radalibar-ep02-' + img.kind + '-' + img.size + '.png', { type: 'image/png' });
    if(g.navigator.canShare && g.navigator.canShare({ files: [f] })) g.navigator.share({ files: [f], text: text }).catch(function(){});
    else setMsg('อุปกรณ์นี้แชร์รูปตรงไม่ได้ กดค้างที่รูปเพื่อบันทึก หรือใช้ปุ่มดาวน์โหลด');
   }catch(e){ setMsg('แชร์ไม่สำเร็จ'); }
  }
  return html`<div class="panel share" id="share">
   <h4>แชร์ผล <small class="muted">ทุกอย่างสร้างในเครื่องนี้ ไม่มีการส่งข้อมูลจนกว่าคุณจะกดเอง</small></h4>
   ${ENV.kind !== 'public' ? html`<p class="notice warn small" role="note" id="share-env">${ENV.th}</p>` : null}
   <div class="row share-row">
    <label class="small">ขนาดรูป<select id="share-size" value=${size} onChange=${function(e){ setSize(e.target.value); setImg(null); }}>${Object.keys(SH.SIZES).map(function(k){ return html`<option key=${k} value=${k}>${SH.SIZES[k].th}</option>`; })}</select></label>
    <button type="button" class="btn" id="make-card" disabled=${busy} onClick=${function(){ make('result'); }}>${busy ? 'กำลังสร้าง…' : 'สร้างรูปผล'}</button>
    ${p.vsData ? html`<button type="button" class="btn" id="make-vs" disabled=${busy} onClick=${function(){ make('vs'); }}>สร้างรูป VS</button>` : null}
   </div>
   ${img ? html`<figure class="card-prev"><img id="card-img" src=${img.url} alt=${'รูปผล ' + img.w + '×' + img.h} width=${img.w} height=${img.h} />
     <figcaption class="row"><a class="btn ghost sm" id="card-dl" href=${img.url} download=${'radalibar-ep02-' + img.kind + '-' + img.size + '.png'}>ดาวน์โหลด PNG ${img.w}×${img.h}</a>
      <button type="button" class="btn ghost sm" onClick=${shareFile}>แชร์รูป</button><span class="muted small">บน iPhone กดค้างที่รูปแล้วเลือกบันทึกได้</span></figcaption></figure>` : null}
   ${p.link ? html`<div class="linkbox"><label class="small">ลิงก์ท้าทาย (มีชื่อเล่นและผลของคุณ)<input id="share-link" readOnly value=${p.link} onFocus=${function(e){ e.target.select(); }} /></label>
     <button type="button" class="btn ghost sm" id="copy-link" onClick=${function(){ copy(p.link, 'ลิงก์'); }}>คัดลอกลิงก์</button>
     ${qr ? html`<img class="qr" id="share-qr" alt="QR ของลิงก์ท้าทาย" width="180" height="180" src=${'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SH.qrSvg(qr))} />` : html`<p class="muted small">ลิงก์ยาวเกินกว่าจะทำ QR</p>`}</div>` : null}
   <label class="small">ข้อความแทนรูป<textarea id="share-text" readOnly rows="5" value=${text}></textarea></label>
   <button type="button" class="btn ghost sm" id="copy-text" onClick=${function(){ copy(text, 'ข้อความ'); }}>คัดลอกข้อความ</button>
   <p class="small" role="status" aria-live="polite" id="share-msg">${msg}</p>
  </div>`;
 }

 /* ---------- the whole flow ---------- */
 function MatchFlow(p){
  var start = p.start || {};
  var reg0 = MT.loadReg();
  var nk = useState(reg0.nick), nick = nk[0], setNick = nk[1];
  var cn = useState(MT.DEFAULT_COUNT), count = cn[0], setCount = cn[1];
  var link = start.link && start.link.ok ? start.link.link : null, linkErr = start.link && !start.link.ok ? start.link : null;
  var initial = linkErr ? 'error' : link ? 'preview' : start.daily ? 'daily' : 'create';
  var ph = useState({ step: initial }), s = ph[0], set = ph[1];
  var today = MT.dayUTC7(Date.now());
  useEffect(function(){ if(p.onPlaying) p.onPlaying(s.step === 'run'); return function(){ if(p.onPlaying) p.onPlaying(false); }; }, [s.step]);
  function begin(kind, opts){
   // freeze everything now (the day for H05 is taken at this moment and kept for the whole run)
   var mode = kind === 'friend' ? 'H04' : 'H05', n, code, variant, day, plan, qs, id, seed;
   // ROUND 08c: a link keeps its own plan version (plan-1.0.0 links replay exactly as before); new ones use CREATE_PLAN
   var pv = MT.knownPlan(opts.plan) ? opts.plan : MT.CREATE_PLAN;
   if(mode === 'H04'){
    code = opts.code || T.newCode(); n = opts.n; plan = MT.buildPlan(code, n, pv);
    do { variant = T.newCode(); } while(variant === opts.oppVariant);
    qs = MT.variantQuestions(plan, variant); id = MT.friendId(code, n, pv); seed = code + '-' + variant;
   } else {
    day = opts.day || MT.dayUTC7(Date.now()); plan = MT.dailyPlan(day, pv); qs = MT.variantQuestions(plan, null); id = MT.dailyId(day, pv); seed = day; n = plan.n;
   }
   if(nick) MT.setNick(nick);
   var prior = MT.entry(kind, id), replayOnly = mode === 'H05' && day !== MT.dayUTC7(Date.now());
   set({ step: 'run', kind: kind, mode: mode, code: code, n: n, day: day, variant: variant, plan: plan, qs: qs, id: id, seed: seed, prior: prior, replayOnly: replayOnly, opp: opts.opp || null, first: null, runKey: Date.now() });
  }
  function onBegin(){
   set(function(o){ if(o.mode === 'H05' && o.day !== MT.dayUTC7(Date.now())) o = Object.assign({}, o, { replayOnly: true });   // the day turned over (UTC+7) before Start: practice only
    if(o.replayOnly) return Object.assign({}, o, { first: false }); var m = MT.markStart(o.kind, o.id, { nick: nick || null, variant: o.variant || null }); return Object.assign({}, o, { first: m.first }); });
  }
  function onDone(run){
   var sm = H.summary(run), res = MT.resultOf(sm), o = s, first = !!o.first && sm.complete;
   if(o.first && sm.complete) MT.markResult(o.kind, o.id, res, { nick: nick || null, opp: o.opp || null });
   if(NS.progress) NS.progress.record({ kind: first ? (o.mode === 'H04' ? 'friend' : 'daily') : 'practice', mode: o.mode, preset: run.preset.id, key: run.key, seed: o.seed, scoring: H.SCORING_VERSION,
    source: first ? 'challenge' : 'replay', generator: o.plan && MT.PLANS[o.plan.version] && MT.PLANS[o.plan.version].gen === 2 ? NS.questions.GEN2_VERSION : NS.questions.GEN_VERSION, startedAt: run.startedAt, endedAt: run.endedAt, endReason: run.endReason, items: run.items,
    summary: { score: sm.score, bestCombo: sm.bestCombo } });
   set(Object.assign({}, o, { step: 'done', run: run, sum: sm, res: res, counted: first }));
  }
  var back = html`<button type="button" class="btn ghost" onClick=${p.onExit}>กลับ</button>`;
  var head = function(mode, sub){ return html`<div class="vhead"><h2 id="view-title" tabIndex="-1" ref=${p.titleRef}>${MODE_TH[mode]} <small lang="en">${mode === 'H04' ? 'Friend Challenge' : 'Daily Challenge'}</small></h2>${sub ? html`<p class="lead">${sub}</p>` : null}</div>`; };
  var unverified = html`<p class="notice small">ไม่มีเซิร์ฟเวอร์และไม่มีบัญชี ผลจากลิงก์หรือรูปเป็นผลที่ผู้เล่นรายงานเอง ไม่ได้ยืนยัน และไม่ใช่สถิติการแข่งขันอย่างเป็นทางการ · ครั้งแรกที่กดเริ่มในเบราว์เซอร์นี้คือครั้งที่นับ ถ้าล้างข้อมูลเบราว์เซอร์ ข้อจำกัดนี้ก็หายไปด้วย</p>`;

  if(s.step === 'error') return html`<section aria-labelledby="view-title">${head('H04', null)}<div class="panel notice warn" role="alert" id="link-error"><b>เปิดลิงก์ท้าทายนี้ไม่ได้</b><p>${linkErr.th}</p><p class="muted small">ลิงก์อาจถูกตัดหรือแก้ไข ขอลิงก์ใหม่จากเพื่อน หรือสร้างการท้าทายเอง</p><div class="row">${back}<button type="button" class="btn" onClick=${function(){ set({ step: 'create' }); }}>สร้างการท้าทายเอง</button></div></div></section>`;

  if(s.step === 'create') return html`<section aria-labelledby="view-title">${head('H04', 'สร้างชุดโจทย์ เล่นก่อน แล้วส่งลิงก์ QR หรือรูปให้เพื่อน เพื่อนได้โจทย์ความยากเท่ากันทุกข้อ ตัวเลขส่วนใหญ่ต่างกัน')}
   <div class="panel form" id="friend-create"><${NickField} value=${nick} onChange=${setNick} />
    <label>จำนวนข้อ<select id="friend-count" value=${String(count)} onChange=${function(e){ setCount(+e.target.value); }}>${MT.COUNTS.map(function(n){ return html`<option key=${n} value=${n}>${n} ข้อ${n === 20 ? ' (ค่าเริ่มต้น)' : ''}</option>`; })}</select></label>
    <ul class="small"><li>กติกาคะแนนเดียวกับท้าทายอื่น (${H.SCORING_VERSION}) · ชุดโจทย์ ${MT.CREATE_PLAN}</li><li>ไม่จับเวลาต่อข้อ ไม่เฉลยระหว่างเล่น</li><li>เทียบ: ความแม่นยำ → เวลาเฉลี่ยข้อที่ถูก → ข้อที่ถูก → คอมโบ → เสมอ</li></ul>
    ${unverified}
    <div class="row"><button type="button" class="btn big" id="friend-go" disabled=${!nick} onClick=${function(){ begin('friend', { n: count }); }}>สร้างและเริ่ม</button>${back}</div></div></section>`;

  if(s.step === 'preview' || s.step === 'daily'){
   var L = link || { mode: 'H05', day: today, n: 20, plan: MT.CREATE_PLAN }, isDaily = L.mode === 'H05';
   var id = isDaily ? MT.dailyId(L.day, L.plan) : MT.friendId(L.code, L.n, L.plan), mine = MT.entry(isDaily ? 'daily' : 'friend', id);
   var oldDay = isDaily && L.day !== today, cmpOk = L.result && mine && mine.result && L.sameScoring;
   return html`<section aria-labelledby="view-title">${head(L.mode, isDaily ? 'ชุดของวันที่ ' + thDay(L.day) + ' (เวลาไทย UTC+7) ทุกคนได้โจทย์เดียวกัน' : 'คุณได้รับคำท้า')}
    <div class="panel" id="match-preview">
     ${L.nick ? html`<p class="from-line">จาก <b id="opp-nick">${L.nick}</b>${L.result ? html`: <${ResultLine} r=${L.result} /> <span class="chip warn">รายงานเอง ไม่ได้ยืนยัน</span>` : null}</p>` : null}
     ${link && !L.sameScoring ? html`<p class="notice warn small" id="ver-warn">ลิงก์นี้ใช้กติกาคะแนน ${L.scoring} แต่หน้านี้ใช้ ${H.SCORING_VERSION}: เล่นได้ แต่จะไม่เทียบผลกัน</p>` : null}
     <ul class="small"><li>${L.n} ข้อ · ${isDaily ? 'ทุกคนได้ชุดเดียวกัน' : 'ความยากเท่ากับของเพื่อน ตัวเลขส่วนใหญ่ต่างกัน'} · กติกา ${H.SCORING_VERSION} · ชุดโจทย์ ${L.plan}${L.plan === MT.PLAN1 ? " (รุ่นเดิม เล่นได้เหมือนเดิม)" : ""}</li>
      <li>ไม่จับเวลาต่อข้อ ตอบผิดแล้วไปข้อต่อไป เฉลยหลังจบ · ระหว่างเล่นถ้าออกจากหน้า เวลายังเดินและกดตอบไม่ได้</li>
      <li id="first-status">${oldDay ? 'ชุดนี้ไม่ใช่ของวันนี้ เล่นได้เป็นการฝึกเท่านั้น' : mine ? (mine.result ? 'คุณเล่นชุดนี้แล้ว (' + mine.result.s + ' คะแนน) ครั้งนี้เป็นการฝึก ไม่นับ' : 'คุณเคยเริ่มชุดนี้แล้ว ครั้งนี้เป็นการฝึก ไม่นับ') : 'ครั้งแรกที่กดเริ่มคือครั้งที่นับ'}</li></ul>
     ${cmpOk ? html`<${Versus} a=${{ nick: mine.nick || nick || 'คุณ', result: mine.result }} b=${{ nick: L.nick, result: L.result }} />` : null}
     <${NickField} value=${nick} onChange=${setNick} />
     ${unverified}
     <div class="row"><button type="button" class="btn big" id="match-go" disabled=${!nick} onClick=${function(){ begin(isDaily ? 'daily' : 'friend', isDaily ? { day: link ? L.day : null, plan: L.plan } : { code: L.code, n: L.n, plan: L.plan, oppVariant: L.variant, opp: L.nick && L.result && L.sameScoring ? { nick: L.nick, result: L.result } : null }); }}>${mine || oldDay ? 'เล่นเป็นการฝึก' : 'เริ่ม'}</button>${back}</div>
    </div></section>`;
  }

  if(s.step === 'run') return html`<${T.ChallengeRun} key=${s.runKey} mode=${s.mode} preset=${s.mode === 'H04' ? 'friend' : 'daily'} seed=${s.seed} questions=${s.qs} planVersion=${s.plan.version}
    meta=${{ code: s.code || null, day: s.day || null }} onBegin=${onBegin} onExit=${p.onExit} onDone=${onDone}
    readyExtra=${html`<li id="run-first">${s.replayOnly || s.prior ? 'ครั้งนี้เป็นการฝึก (เคยเล่นหรือเริ่มชุดนี้แล้ว หรือไม่ใช่ชุดของวันนี้)' : 'ครั้งนี้เป็นครั้งแรก: นับผลเมื่อกดเริ่ม แม้ออกก่อนจบ'}</li>`} />`;

  // done
  var sm = s.sum, res = s.res, me = { nick: nick || 'คุณ', result: res };
  var lnk = sm.complete ? MT.linkFor(s.mode === 'H04' ? { mode: 'H04', code: s.code, n: s.n, plan: s.plan.version, nick: nick, result: res, variant: s.variant } : { mode: 'H05', day: s.day, plan: s.plan.version, nick: nick, result: res }) : null;
  var opp = s.opp && sm.complete ? s.opp : null;
  var title = s.mode === 'H04' ? 'รหัส ' + s.code + ' · ' + s.n + ' ข้อ' : 'วันที่ ' + thDay(s.day);
  var cardData = { mode: s.mode, title: title, sub: s.counted ? 'ครั้งแรกที่นับ · ' + MODE_TH[s.mode] : 'รอบฝึก (ไม่นับ) · ' + MODE_TH[s.mode], nick: me.nick, result: res, link: lnk,
   challenge: s.mode === 'H04' ? { mode: 'H04', code: s.code, n: s.n } : { mode: 'H05', day: s.day },
   qrNote: s.mode === 'H04' ? ['ความยากเท่ากัน โจทย์ส่วนใหญ่ต่างกัน', 'เปิดในเบราว์เซอร์ ไม่ต้องสมัคร'] : ['ชุดเดียวกันทุกคน เฉพาะวันนี้', 'เปิดในเบราว์เซอร์ ไม่ต้องสมัคร'] };
  var cmp = opp ? MT.compare(res, opp.result) : null;
  var vsData = opp ? { mode: s.mode, title: title, a: me, b: opp, cmp: cmp, link: lnk, challenge: cardData.challenge } : null;
  var textData = { mode: s.mode, title: title, sub: cardData.sub, nick: me.nick, result: res, link: lnk, vs: opp, verdict: cmp ? (cmp.winner ? (cmp.winner === 'a' ? me.nick : opp.nick) + ' ชนะ (' + MT.BY_TH[cmp.by] + ')' : 'เสมอ') : null };
  return html`<section aria-labelledby="view-title">${head(s.mode, title)}
   <div class="panel summary" id="match-sum">
    <p class=${'chip ' + (s.counted ? 'ok' : 'warn')} id="match-counted">${s.counted ? 'ครั้งแรกที่นับ' : sm.complete ? 'รอบฝึก ไม่นับ' : 'ออกก่อนจบ (ไม่มีผลให้แชร์)'}</p>
    <div class="sum-big"><div><b class="num" id="match-score">${sm.score}</b><small>คะแนน</small></div><div><b class="num">${sm.correct}<span class="of">/${sm.attempts}</span></b><small>ถูก</small></div>
     <div><b class="num">${pct(sm.accuracy)}</b><small>ความแม่นยำ</small></div><div><b class="num">${sm.meanCorrectMs == null ? '—' : (sm.meanCorrectMs / 1000).toFixed(2)}</b><small>วินาทีเฉลี่ย (ข้อที่ถูก)</small></div><div><b class="num">${sm.bestCombo}</b><small>คอมโบสูงสุด</small></div></div>
    ${opp ? html`<${Versus} a=${me} b=${opp} />` : null}
    ${s.run.items.length ? html`<details class="review"><summary>เฉลยทุกข้อ (${s.run.items.length})</summary><ol class="rev">${s.run.items.map(function(it, i){ return html`<li key=${i} class=${it.correct ? 'ok' : 'bad'}><span class="rv-q">${NS.questions.drill(it.q.drill).th} · ${it.q.promptTh}</span><span>${it.correct ? '✓' : '✗ → ' + T.correctLabel(it.q)}</span><span class="muted num">${(it.ms / 1000).toFixed(2)} s</span></li>`; })}</ol></details>` : null}
   </div>
   ${sm.complete ? html`<${SharePanel} cardData=${cardData} vsData=${vsData} textData=${textData} link=${lnk} />` : null}
   <div class="row"><button type="button" class="btn" id="match-again" onClick=${function(){ begin(s.kind, s.mode === 'H04' ? { code: s.code, n: s.n, opp: s.opp } : { day: s.day }); }}>เล่นชุดนี้อีกครั้ง (ฝึก)</button>${back}</div>
  </section>`;
 }

 NS.ui = Object.assign(NS.ui || {}, { MatchHub: MatchHub, MatchFlow: MatchFlow, match: Object.freeze({ SharePanel: SharePanel, Versus: Versus, NickField: NickField }) });
})(window);
