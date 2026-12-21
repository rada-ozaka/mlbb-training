/* Radalibar EP.02 Cooldown Reflex · app shell (round 01, Training wired in round 04).
   Header, four tabs with hash routes, recovery panels and honest "not open yet" states. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02;
 var React = g.React, ReactDOM = g.ReactDOM;
 if(!NS || !React || !ReactDOM || !g.htm || !NS.ui || !NS.ui.LessonView || !NS.ui.StudyView) return; // index.html shows the reload message
 var html = g.htm.bind(React.createElement);
 var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useCallback = React.useCallback;
 var router = NS.router, storage = NS.storage;

 var TABS = [
  { id: 'lesson', th: 'บทเรียน', en: 'Lesson' },
  { id: 'study', th: 'ศึกษาคาถา', en: 'Study' },
  { id: 'train', th: 'ฝึกฝน', en: 'Training' },
  { id: 'stats', th: 'สถิติ', en: 'Statistics' }
 ];
 function tabOf(id){ for(var i = 0; i < TABS.length; i++) if(TABS[i].id === id) return TABS[i]; return TABS[0]; }
 function mmss(sec){ var m = Math.floor(sec / 60), s = sec % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }

 /* ---------- recovery ---------- */
 class Boundary extends React.Component {
  constructor(p){ super(p); this.state = { err: null }; this.retry = this.retry.bind(this); }
  static getDerivedStateFromError(err){ return { err: err }; }
  componentDidCatch(err){ try{ console.error('[EP.02]', err); }catch(e){} }
  retry(){ this.setState({ err: null }); }
  render(){
   if(!this.state.err) return this.props.children;
   return html`<div class="panel recover" role="alert">
    <h3>ส่วนนี้แสดงผลไม่สำเร็จ</h3>
    <p>ข้อมูลที่บันทึกไว้ยังอยู่ครบ กดลองใหม่เพื่อเปิดส่วนนี้อีกครั้ง หรือเปลี่ยนแท็บได้ตามปกติ</p>
    <p class="en">This part failed to display. Your saved data is untouched.</p>
    <div class="row"><button type="button" class="btn" onClick=${this.retry}>ลองใหม่ · Retry</button>
    <a class="btn ghost" href="../../">กลับหน้าแรก · Home</a></div>
   </div>`;
  }
 }

 /* ---------- small pieces ---------- */
 function Soon(props){
  return html`<span class="soon-badge">${props.children || 'ยังไม่เปิด'}<span class="en"> · ${props.en || 'Not open yet'}</span></span>`;
 }
 function ViewHead(props){
  return html`<div class="vhead">
   <h2 id="view-title" tabIndex="-1" ref=${props.titleRef}>${props.th} <small lang="en">${props.en}</small></h2>
   ${props.lead ? html`<p class="lead">${props.lead}</p>` : null}
  </div>`;
 }

 /* ---------- views ---------- */
 // Round 04: the real training lives in js/training.js. If it failed to load, say so plainly.
 function TrainFallback(props){
  return html`<section aria-labelledby="view-title"><${ViewHead} titleRef=${props.titleRef} th="ฝึกฝน" en="Training" />
   <div class="panel recover" role="alert"><p>โหลดโหมดฝึกไม่สำเร็จ ลองโหลดหน้าใหม่อีกครั้ง บทเรียนและหน้าศึกษาคาถายังใช้ได้</p></div></section>`;
 }

 function StatsView(props){
  var session = storage.mode() !== 'local';
  return html`<section aria-labelledby="view-title">
   <${ViewHead} titleRef=${props.titleRef} th="สถิติ" en="Statistics" />
   <div class="panel empty">
    <h3>ยังไม่มีสถิติ EP.02</h3>
    <p>สถิติจะเปิดในรุ่นถัดไป ตอนนี้ผลฝึกแสดงเฉพาะในสรุปท้ายชุด เมื่อเปิดแล้ว ผลจะถูกเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น แยกจากสถิติ EP.01 ซึ่งไม่ถูกแตะต้อง</p>
    <p class="en">No EP.02 statistics yet. Training shows a summary after each set; stored statistics come in a later round.</p>
   </div>
   ${session ? html`<div class="panel notice warn" role="status">เบราว์เซอร์นี้ไม่อนุญาตให้บันทึกข้อมูล การตั้งค่าจะอยู่แค่ระหว่างเปิดหน้านี้ <span lang="en">Storage is blocked: settings last for this visit only.</span></div>` : null}
  </section>`;
 }

 var VIEWS = { lesson: NS.ui.LessonView, study: NS.ui.StudyView, train: NS.ui.TrainView || TrainFallback, stats: NS.ui.StatsView || StatsView };   // round 06: js/stats.js; the old panel stays as fallback

 /* ---------- app ---------- */
 function readPrefs(){ var p = storage.getJSON('prefs', null); return (p && typeof p === 'object') ? p : {}; }

 function App(){
  var start = useRef(null);
  if(start.current === null){
   start.current = router.initialView(g.location.hash, readPrefs().lastView);
  }
  var st = useState(start.current.view), view = st[0], setView = st[1];
  var un = useState(start.current.unknown), unknown = un[0], setUnknown = un[1];
  var titleRef = useRef(null);
  var moved = useRef(false); // focus moves only after the reader navigates, never on first load

  // Put the canonical hash in the address without adding a history entry.
  useEffect(function(){
   if(start.current.rewrite){
    try{ g.history.replaceState(g.history.state, '', g.location.pathname + g.location.search + '#' + start.current.view); }catch(e){}
   }
  }, []);

  var sync = useCallback(function(){
   var p = router.parseHash(g.location.hash);
   var next = p.view || router.DEFAULT_VIEW;
   setUnknown(p.view ? null : (p.known ? null : p.raw));
   if(!p.canonical){ try{ g.history.replaceState(g.history.state, '', g.location.pathname + g.location.search + '#' + next); }catch(e){} }
   moved.current = true;
   if(NS.media) NS.media.stopAll();
   setView(next);
  }, []);

  useEffect(function(){
   function onShow(e){ if(e.persisted) sync(); }
   g.addEventListener('hashchange', sync);
   g.addEventListener('pageshow', onShow);
   return function(){ g.removeEventListener('hashchange', sync); g.removeEventListener('pageshow', onShow); };
  }, [sync]);

  // ROUND 08 · when an on-screen keyboard shrinks the visible area, keep the focused field in view (iOS does not always).
  useEffect(function(){
   var vv = g.visualViewport, t = 0;
   function keep(){
    clearTimeout(t);
    t = setTimeout(function(){
     var el = document.activeElement;
     if(!el || !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) || !el.getBoundingClientRect) return;
     var r = el.getBoundingClientRect(), top = vv ? vv.offsetTop : 0, h = vv ? vv.height : g.innerHeight;
     if(r.top < top || r.bottom > top + h){ try{ el.scrollIntoView({ block: 'center' }); }catch(e){} }
    }, 120);
   }
   g.addEventListener('resize', keep);
   if(vv && vv.addEventListener) vv.addEventListener('resize', keep);
   return function(){ clearTimeout(t); g.removeEventListener('resize', keep); if(vv && vv.removeEventListener) vv.removeEventListener('resize', keep); };
  }, []);

  useEffect(function(){
   var t = tabOf(view);
   document.title = 'Radalibar — EP.02 Cooldown Reflex · ' + t.th;
   var p = readPrefs(); if(p.lastView !== view){ p.lastView = view; storage.setJSON('prefs', p); }
   if(moved.current && titleRef.current){ try{ titleRef.current.focus({ preventScroll: false }); }catch(e){ titleRef.current.focus(); } }
  }, [view]);

  var View = VIEWS[view] || VIEWS.lesson;
  var shownUnknown = unknown ? String(unknown).slice(0, 40) : null;
  return html`<div class="app">
   <header class="top">
    <a class="home" href="../../" aria-label="Radalibar หน้าแรก · Home">
     <span class="logo" aria-hidden="true"><img src="../../assets/brand/rada-libar-icon.png" alt="" /></span>
     <span class="bt">Radalibar<small>TACTICAL TRAINING CENTER</small></span>
    </a>
    <div class="ep"><span class="epn">EP.02</span><h1>Cooldown Reflex</h1></div>
    <nav class="tabs" aria-label="เมนู EP.02">
     ${TABS.map(function(t){ return html`<a key=${t.id} href=${'#' + t.id} aria-current=${t.id === view ? 'page' : null}>${t.th}<small lang="en">${t.en}</small></a>`; })}
    </nav>
   </header>
   <main id="main" tabIndex="-1">
    ${shownUnknown ? html`<div class="panel notice warn" role="status">ไม่พบหน้า “#${shownUnknown}” จึงเปิดหน้าบทเรียนแทน <span lang="en">Unknown link, showing Lesson.</span></div>` : null}
    <${Boundary} key=${view}>
     <${View} titleRef=${titleRef} />
    </${Boundary}>
   </main>
   <p class="back"><a href="../../">‹ กลับไปหน้าบทเรียนทั้งหมด</a></p>
  </div>`;
 }

 class Root extends React.Component {
  constructor(p){ super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err){ return { err: err }; }
  render(){
   if(!this.state.err) return html`<${App} />`;
   return html`<div class="boot" role="alert"><p>หน้านี้แสดงผลไม่สำเร็จ ข้อมูลที่บันทึกไว้ยังอยู่ครบ</p>
    <p><button type="button" class="btn" onClick=${function(){ g.location.reload(); }}>โหลดใหม่ · Reload</button></p>
    <p><a href="../../">‹ กลับไปหน้าบทเรียนทั้งหมด</a></p></div>`;
  }
 }

 ReactDOM.createRoot(document.getElementById('root')).render(html`<${Root} />`);
 g.RLB_EP02_STARTED = true;
})(window);
