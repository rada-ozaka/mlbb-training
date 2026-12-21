/* Radalibar EP.02 · sharing (ROUND 07, spec V2.0 section 08 / ROUND 07 PART F).
   Everything is made on this device: a QR encoder (byte mode, error correction M, versions 1–40, no library, no
   network), result cards drawn on a canvas (square 1080×1080, portrait 1080×1350, story 1080×1920), a friend VS card,
   and a plain-text fallback. Nothing is sent anywhere: sharing happens only when the player presses a button
   (download, copy, or the device's own share sheet). Cards and texts never contain run ids, device data or timestamps
   beyond the challenge day; every card says the result is self-reported and not verified.
   ROUND 07b: QR drawn on whole pixels (origin and module size), solid black on white, 4-module quiet zone plus a white
   margin, never overlapped by text; every card size (result and VS) carries a QR; masks with fewer finder-pattern
   look-alikes are preferred (all 8 masks are valid QR; this only helps weaker camera decoders); cards made from a
   local/test address carry a "local test link" warning; layout refreshed (dark tactical, larger nickname and score). */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};

 /* ================= QR code (ISO/IEC 18004), byte mode, ECC level M ================= */
 var ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
 var BLOCKS_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
 function rawModules(ver){ var r = (16 * ver + 128) * ver + 64; if(ver >= 2){ var na = Math.floor(ver / 7) + 2; r -= (25 * na - 10) * na - 55; if(ver >= 7) r -= 36; } return r; }
 function dataCodewords(ver){ return Math.floor(rawModules(ver) / 8) - ECC_M[ver] * BLOCKS_M[ver]; }
 function gfMul(x, y){ var z = 0; for(var i = 7; i >= 0; i--){ z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; }
 function rsDivisor(deg){ var r = []; for(var i = 0; i < deg - 1; i++) r.push(0); r.push(1); var root = 1; for(i = 0; i < deg; i++){ for(var j = 0; j < r.length; j++){ r[j] = gfMul(r[j], root); if(j + 1 < r.length) r[j] ^= r[j + 1]; } root = gfMul(root, 0x02); } return r; }
 function rsRemainder(data, div){ var r = div.map(function(){ return 0; }); data.forEach(function(b){ var f = b ^ r.shift(); r.push(0); div.forEach(function(c, i){ r[i] ^= gfMul(c, f); }); }); return r; }
 function utf8(s){ var out = [], e = unescape(encodeURIComponent(s)); for(var i = 0; i < e.length; i++) out.push(e.charCodeAt(i)); return out; }
 function qrEncode(text, forceMask){
  var bytes = utf8(String(text)), ver;
  for(ver = 1; ver <= 40; ver++){ var cc = ver < 10 ? 8 : 16; if(4 + cc + bytes.length * 8 <= dataCodewords(ver) * 8) break; }
  if(ver > 40) throw new RangeError('qr-too-long');
  var bits = [], cap = dataCodewords(ver) * 8;
  function put(v, n){ for(var i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); }
  put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function(b){ put(b, 8); });
  put(0, Math.min(4, cap - bits.length)); while(bits.length % 8) bits.push(0);
  for(var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
  var data = []; for(var i = 0; i < bits.length; i += 8){ var b = 0; for(var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
  // error correction blocks, interleaved
  var nb = BLOCKS_M[ver], el = ECC_M[ver], raw = Math.floor(rawModules(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(el), blocks = [], k = 0;
  for(i = 0; i < nb; i++){ var dat = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1)); k += dat.length; var ecc = rsRemainder(dat, div); if(i < nShort) dat.push(0); blocks.push(dat.concat(ecc)); }
  var cw = []; for(i = 0; i < blocks[0].length; i++) blocks.forEach(function(bl, j){ if(i !== shortLen - el || j >= nShort) cw.push(bl[i]); });
  // matrix
  var size = ver * 4 + 17, mod = [], fn = [];
  for(i = 0; i < size; i++){ mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
  function setF(x, y, d){ mod[y][x] = d; fn[y][x] = true; }
  for(i = 0; i < size; i++){ setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  function finder(x, y){ for(var dy = -4; dy <= 4; dy++) for(var dx = -4; dx <= 4; dx++){ var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if(xx >= 0 && xx < size && yy >= 0 && yy < size) setF(xx, yy, d !== 2 && d !== 4); } }
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  var al = []; if(ver > 1){ var na = Math.floor(ver / 7) + 2, step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2; al = [6]; for(var pos = size - 7; al.length < na; pos -= step) al.splice(1, 0, pos); }
  al.forEach(function(ax, ai){ al.forEach(function(ay, aj){ if((ai === 0 && aj === 0) || (ai === 0 && aj === al.length - 1) || (ai === al.length - 1 && aj === 0)) return; for(var dy = -2; dy <= 2; dy++) for(var dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
  function format(mask){
   var d = (0 << 3) | mask, rem = d; for(var q = 0; q < 10; q++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
   var fb = ((d << 10) | rem) ^ 0x5412; function bit(n){ return ((fb >>> n) & 1) !== 0; }
   for(q = 0; q <= 5; q++) setF(8, q, bit(q)); setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
   for(q = 9; q < 15; q++) setF(14 - q, 8, bit(q));
   for(q = 0; q < 8; q++) setF(size - 1 - q, 8, bit(q));
   for(q = 8; q < 15; q++) setF(8, size - 15 + q, bit(q));
   setF(8, size - 8, true);
  }
  format(0);
  if(ver >= 7){ var rem = ver; for(i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25); var vb = (ver << 12) | rem; for(i = 0; i < 18; i++){ var bt = ((vb >>> i) & 1) !== 0, a = size - 11 + i % 3, bb = Math.floor(i / 3); setF(a, bb, bt); setF(bb, a, bt); } }
  // data, zigzag
  var bi = 0;
  for(var right = size - 1; right >= 1; right -= 2){
   if(right === 6) right = 5;
   for(var vert = 0; vert < size; vert++) for(j = 0; j < 2; j++){
    var x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
    if(!fn[y][x] && bi < cw.length * 8){ mod[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; }
   }
  }
  var MASKS = [function(x, y){ return (x + y) % 2 === 0; }, function(x, y){ return y % 2 === 0; }, function(x){ return x % 3 === 0; }, function(x, y){ return (x + y) % 3 === 0; },
   function(x, y){ return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function(x, y){ return x * y % 2 + x * y % 3 === 0; }, function(x, y){ return (x * y % 2 + x * y % 3) % 2 === 0; }, function(x, y){ return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
  function applyMask(m){ for(var yy = 0; yy < size; yy++) for(var xx = 0; xx < size; xx++) if(!fn[yy][xx] && MASKS[m](xx, yy)) mod[yy][xx] = !mod[yy][xx]; }
  function penalty(){
   var p = 0, dark = 0, yy, xx, run, c;
   for(yy = 0; yy < size; yy++){ run = 1; for(xx = 1; xx <= size; xx++){ if(xx < size && mod[yy][xx] === mod[yy][xx - 1]) run++; else { if(run >= 5) p += run - 2; run = 1; } } }
   for(xx = 0; xx < size; xx++){ run = 1; for(yy = 1; yy <= size; yy++){ if(yy < size && mod[yy][xx] === mod[yy - 1][xx]) run++; else { if(run >= 5) p += run - 2; run = 1; } } }
   for(yy = 0; yy < size - 1; yy++) for(xx = 0; xx < size - 1; xx++){ c = mod[yy][xx]; if(c === mod[yy][xx + 1] && c === mod[yy + 1][xx] && c === mod[yy + 1][xx + 1]) p += 3; }
   // rule 3 (07b): finder-like 1:1:3:1:1 runs with 4 light modules on either side, outside the symbol counts as light
   function at(y2, x2){ return y2 >= 0 && y2 < size && x2 >= 0 && x2 < size && mod[y2][x2]; }
   var F1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], F2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
   function finderLike(get){ var a = true, b = true; for(var k = 0; k < 11 && (a || b); k++){ var v = get(k) ? 1 : 0; if(v !== F1[k]) a = false; if(v !== F2[k]) b = false; } return (a ? 40 : 0) + (b ? 40 : 0); }
   for(yy = 0; yy < size; yy++) for(xx = -10; xx < size; xx++){ p += finderLike(function(k){ return at(yy, xx + k); }); p += finderLike(function(k){ return at(xx + k, yy); }); }
   for(yy = 0; yy < size; yy++) for(xx = 0; xx < size; xx++) if(mod[yy][xx]) dark++;
   p += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
   return p;
  }
  // 07b: finder-pattern look-alikes. Camera scanners look for dark-light-dark-light-dark runs in the ratio
  // 1:1:3:1:1 (with about half a module of slack) both across and down. A data module that passes both checks
  // outside the three real finders can be taken for a finder, so masks with fewer such spots are chosen first.
  function cross(get){ // run lengths through a dark centre along one line; outside the symbol is light
   if(!get(0)) return null; var c = [0, 0, 1, 0, 0], k = -1;
   while(get(k)){ c[2]++; k--; } while(k > -size && !get(k)){ c[1]++; k--; if(k <= -size) return null; } while(k > -size - 1 && get(k)){ c[0]++; k--; }
   k = 1; while(get(k)){ c[2]++; k++; } while(k < size && !get(k)){ c[3]++; k++; if(k >= size) return null; } while(k < size + 1 && get(k)){ c[4]++; k++; }
   if(!c[0] || !c[1] || !c[3] || !c[4]) return null;
   var tot = c[0] + c[1] + c[2] + c[3] + c[4], ms = tot / 7, mv = ms / 2;
   if(Math.abs(ms - c[0]) < mv && Math.abs(ms - c[1]) < mv && Math.abs(3 * ms - c[2]) < 3 * mv && Math.abs(ms - c[3]) < mv && Math.abs(ms - c[4]) < mv) return tot;
   return null;
  }
  function decoys(){
   var n = 0; function at(y2, x2){ return y2 >= 0 && y2 < size && x2 >= 0 && x2 < size && mod[y2][x2]; }
   for(var yy = 0; yy < size; yy++) for(var xx = 0; xx < size; xx++){
    if((yy < 9 && xx < 9) || (yy < 9 && xx >= size - 9) || (yy >= size - 9 && xx < 9) || !mod[yy][xx]) continue;
    var h = cross(function(k){ return at(yy, xx + k); }); if(!h) continue;
    var v = cross(function(k){ return at(yy + k, xx); }); if(v && 5 * Math.abs(v - h) < 2 * h) n++;
   }
   return n;
  }
  var best = 0, bestP = Infinity, bestD = Infinity;
  for(var m = 0; m < 8; m++){ applyMask(m); format(m); var pp = penalty(), dd = decoys(); if(dd < bestD || (dd === bestD && pp < bestP)){ bestD = dd; bestP = pp; best = m; } applyMask(m); }
  if(forceMask >= 0 && forceMask < 8) best = forceMask;   // tests only
  applyMask(best); format(best);
  return { version: ver, size: size, mask: best, modules: mod.map(function(r){ return r.slice(); }), bytes: bytes.length };
 }
 function qrDraw(ctx, qr, x, y, px, light, dark){
  // whole-pixel origin and module size, solid colours, 4-module quiet zone
  x = Math.round(x); y = Math.round(y); px = Math.max(1, Math.floor(px));
  var q = 4, full = (qr.size + 2 * q) * px;
  ctx.fillStyle = light || '#fff'; ctx.fillRect(x, y, full, full);
  ctx.fillStyle = dark || '#000';
  for(var r = 0; r < qr.size; r++) for(var c = 0; c < qr.size; c++) if(qr.modules[r][c]) ctx.fillRect(x + (c + q) * px, y + (r + q) * px, px, px);
  return full;
 }
 function qrSvg(qr){
  var q = 4, n = qr.size + 2 * q, d = '';
  for(var r = 0; r < qr.size; r++) for(var c = 0; c < qr.size; c++) if(qr.modules[r][c]) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
 }

 /* ================= cards ================= */
 var SIZES = Object.freeze({ square: Object.freeze({ w: 1080, h: 1080, th: 'สี่เหลี่ยม 1080×1080' }), portrait: Object.freeze({ w: 1080, h: 1350, th: 'แนวตั้ง 1080×1350' }), story: Object.freeze({ w: 1080, h: 1920, th: 'สตอรี่ 1080×1920' }) });
 var FONT = '"Noto Sans Thai","Noto Sans Lao","Leelawadee UI","Thonburi","Lao Sangam MN","Phetsarath OT","Loma","DejaVu Sans",Inter,system-ui,sans-serif';
 var NUMF = 'Inter,"Noto Sans Thai",system-ui,sans-serif';
 var COL = { bg: '#0B1218', panel: '#0E1820', ln: '#22313C', pri: '#82C3FF', hi: '#B1E9FF', ok: '#A5EC99', bad: '#FF9696', streak: '#FFDB7B', sub: '#A1AFBD', mint: '#79DFC4', lav: '#C4A7FF', text: '#E8F1F8' };
 var SAMPLE = 'กขคงก้ำ ສະບາຍດີ Aa09';
 // Waits for the fonts the card uses (web fonts if any; system fonts resolve at once), at most 2.5 s.
 function fontsReady(){
  var d = g.document; if(!d || !d.fonts) return Promise.resolve(false);
  var loads = ['700 64px ' + FONT, '400 32px ' + FONT, '700 64px ' + NUMF].map(function(f){ try{ return d.fonts.load(f, SAMPLE); }catch(e){ return Promise.resolve(); } });
  return Promise.race([Promise.all(loads).then(function(){ return d.fonts.ready; }).then(function(){ return true; }), new Promise(function(res){ setTimeout(function(){ res(false); }, 2500); })]);
 }
 var logoImg = null;
 function logo(){
  if(logoImg) return logoImg;
  logoImg = new Promise(function(res){ if(typeof g.Image !== 'function') return res(null); var im = new g.Image(); im.onload = function(){ res(im); }; im.onerror = function(){ res(null); }; im.src = '../../assets/brand/rada-libar-icon.png'; setTimeout(function(){ res(null); }, 2500); });
  return logoImg;
 }
 function fit(ctx, text, maxW, weight, size, family){ var s = size; do { ctx.font = weight + ' ' + s + 'px ' + (family || FONT); if(ctx.measureText(text).width <= maxW) break; s -= 2; } while(s > 14); return s; }
 function rr(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
 function background(ctx, W, H){
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  var gr = ctx.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'rgba(130,195,255,0.10)'); gr.addColorStop(1, 'rgba(121,223,196,0.04)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(130,195,255,0.08)'; ctx.lineWidth = 2; for(var x = -H; x < W; x += 72){ ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke(); }
 }
 function header(ctx, W, img, y){
  var x = 64;
  if(img){ ctx.drawImage(img, x, y, 84, 84); x += 104; }
  ctx.fillStyle = COL.text; ctx.font = '700 44px ' + FONT; ctx.textBaseline = 'alphabetic'; ctx.fillText('Radalibar', x, y + 44);
  ctx.fillStyle = COL.sub; ctx.font = '600 22px ' + NUMF; ctx.fillText('TACTICAL TRAINING CENTER', x, y + 78);
  ctx.textAlign = 'right'; ctx.fillStyle = COL.pri; ctx.font = '700 30px ' + NUMF; ctx.fillText('EP.02', W - 64, y + 40);
  ctx.fillStyle = COL.hi; ctx.font = '600 26px ' + NUMF; ctx.fillText('Cooldown Reflex', W - 64, y + 76); ctx.textAlign = 'left';
  return y + 120;
 }
 function I(v){ return Math.round(v); }
 function box(ctx, x, y, w, h, r, fill, stroke, lw){ rr(ctx, I(x), I(y), I(w), I(h), r); ctx.fillStyle = fill; ctx.fill(); if(stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); } }
 function caps(ctx, text, x, y, color, size, align){ ctx.fillStyle = color || COL.sub; ctx.font = '700 ' + (size || 20) + 'px ' + NUMF; ctx.textAlign = align || 'left'; var ls = 'letterSpacing' in ctx; if(ls) ctx.letterSpacing = '3px'; ctx.fillText(text, I(x), I(y)); if(ls) ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; }
 function badge(ctx, text, x, y, color){ ctx.font = '700 26px ' + NUMF; var w = I(ctx.measureText(text).width + 36); box(ctx, x, y, w, 48, 24, 'rgba(0,0,0,0.35)', color, 2); ctx.fillStyle = color; ctx.fillText(text, I(x + 18), I(y + 34)); return w; }
 function footer(ctx, W, H){
  ctx.textAlign = 'left';
  ctx.strokeStyle = COL.ln; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(64, H - 128); ctx.lineTo(W - 64, H - 128); ctx.stroke();
  ctx.fillStyle = COL.sub; var t1 = 'ผลที่รายงานเอง · ไม่ได้ยืนยันกับเซิร์ฟเวอร์ · Self-reported, not verified'; fit(ctx, t1, W - 128, '500', 24); ctx.fillText(t1, 64, H - 84);
  ctx.fillStyle = 'rgba(161,175,189,0.8)'; var t2 = 'By Rada_Ozaka · Don\u2019t just play. Train to compete. · แฟนเมด ไม่เกี่ยวข้องกับผู้พัฒนาเกม'; fit(ctx, t2, W - 128, '500', 22); ctx.fillText(t2, 64, H - 48);
 }
 function pct(x){ return x == null ? '—' : (100 * x).toFixed(1) + '%'; }
 function secs(ms){ return ms == null ? '—' : (ms / 1000).toFixed(2) + ' s'; }
 var FOOT_GAP = 150;   // content stays above H - FOOT_GAP; the footer rule sits at H - 128
 // QR on a white tile. All positions and the module size are whole pixels; the white area around the code is
 // the 4-module quiet zone drawn by qrDraw plus `pad` px. Returns the tile size.
 function qrTile(ctx, qr, x, y, px, pad){ var full = (qr.size + 8) * px, t = full + 2 * pad; x = I(x); y = I(y); box(ctx, x, y, t, t, 14, '#fff'); qrDraw(ctx, qr, x + pad, y + pad, px); return t; }
 function qrPx(qr, maxW, lo, hi){ return Math.max(lo, Math.min(hi, Math.floor(maxW / (qr.size + 8)))); }
 // caption under a QR, centred on cx; returns the y after it. testLink replaces the notes with a warning box.
 function qrCaption(ctx, data, cx, y, w, notes){
  var head = data.qrTitle || 'สแกนเพื่อเล่นชุดเดียวกัน';
  ctx.textAlign = 'center'; ctx.fillStyle = COL.text; var s = fit(ctx, head, w, '700', 28); ctx.fillText(head, I(cx), I(y + s + 6)); y += s + 18;
  if(data.testLink && data.compactWarn){   // one-line warning where the column is short (square VS)
   y += 10; var c1 = 'ลิงก์ทดสอบในเครื่อง · ไม่ใช่ลิงก์สาธารณะ';
   box(ctx, cx - w / 2, y, w, 48, 14, 'rgba(255,150,150,0.12)', COL.bad, 3);
   ctx.fillStyle = COL.bad; fit(ctx, c1, w - 24, '800', 22); ctx.fillText(c1, I(cx), I(y + 32));
   ctx.textAlign = 'left'; return y + 48;
  }
  if(data.testLink){
   y += 10; var t1 = 'ลิงก์ทดสอบในเครื่อง', t2 = 'ไม่ใช่ลิงก์สาธารณะ เพื่อนเปิดไม่ได้';
   box(ctx, cx - w / 2, y, w, 92, 16, 'rgba(255,150,150,0.12)', COL.bad, 3);
   ctx.fillStyle = COL.bad; fit(ctx, t1, w - 28, '800', 28); ctx.fillText(t1, I(cx), I(y + 40)); fit(ctx, t2, w - 28, '600', 22); ctx.fillText(t2, I(cx), I(y + 76));
   ctx.textAlign = 'left'; return y + 92;
  }
  ctx.fillStyle = COL.sub; (notes || []).forEach(function(t){ var z = fit(ctx, t, w, '500', 22); ctx.fillText(t, I(cx), I(y + z + 8)); y += z + 12; });
  ctx.textAlign = 'left'; return y + 8;
 }
 function qrCaptionH(data, notes){ return 46 + (data.testLink ? (data.compactWarn ? 58 : 102) : (notes || []).length * 34) + 8; }
 var NOTES = ['ความยากเท่ากัน โจทย์ส่วนใหญ่ต่างกัน', 'เปิดในเบราว์เซอร์ ไม่ต้องสมัคร'];
 // lays blocks top-down between top and bottom with an even gap; each block is [height, draw(y)]
 function stack(blocks, top, bottom, lo, hi){ var sum = blocks.reduce(function(s, b){ return s + b[0]; }, 0), g = Math.max(lo, Math.min(hi, Math.floor((bottom - top - sum) / Math.max(1, blocks.length - 1)))), y = top; blocks.forEach(function(b){ b[1](I(y)); y += b[0] + g; }); return y - g; }
 function playerName(ctx, nick, x, y, w, size, color){ caps(ctx, 'PLAYER · ผู้เล่น', x, y + 22, COL.sub, 20); ctx.fillStyle = color || COL.text; var s = fit(ctx, nick, w, '800', size); ctx.fillText(nick, I(x), I(y + 40 + s * 0.92)); return s; }
 function scorePanel(ctx, x, y, w, h, s){
  box(ctx, x, y, w, h, 24, 'rgba(14,24,32,0.9)', COL.ln, 2); box(ctx, x, y + 20, 6, h - 40, 3, COL.streak);
  caps(ctx, 'SCORE · คะแนน', x + 36, y + 46, COL.sub, 22);
  ctx.fillStyle = COL.streak; fit(ctx, String(s), w - 72, '800', Math.floor(h * 0.62), NUMF); ctx.fillText(String(s), I(x + 34), I(y + h - 26));
 }
 function statRows(ctx, x, y, w, rh, r){
  var acc = r.a ? r.c / r.a : null, rows = [['ความแม่นยำ', pct(acc), 'ถูก ' + r.c + '/' + r.a], ['เวลาเฉลี่ยข้อที่ถูก', secs(r.m), ''], ['คอมโบสูงสุด', String(r.b), '']];
  rows.forEach(function(row, i){
   var cy = I(y + i * (rh + 10)); box(ctx, x, cy, w, rh, 18, 'rgba(14,24,32,0.82)', COL.ln, 2);
   ctx.fillStyle = COL.sub; fit(ctx, row[0], w * 0.48, '600', row[2] ? 24 : 26); ctx.fillText(row[0], I(x + 24), I(row[2] ? cy + rh / 2 - 4 : cy + rh / 2 + 10));
   if(row[2]){ ctx.fillStyle = 'rgba(161,175,189,0.85)'; ctx.font = '600 20px ' + FONT; ctx.fillText(row[2], I(x + 24), I(cy + rh - 14)); }
   ctx.textAlign = 'right'; ctx.fillStyle = COL.text; fit(ctx, row[1], w * 0.46, '800', Math.min(56, rh - 22), NUMF); ctx.fillText(row[1], I(x + w - 24), I(cy + rh / 2 + 18)); ctx.textAlign = 'left';
   if(i === 0 && acc != null){ box(ctx, x + 2, cy + rh - 6, Math.max(8, (w - 4) * acc), 4, 2, 'rgba(165,236,153,0.75)'); }
  });
  return 3 * rh + 20;
 }
 function statCells(ctx, x, y, w, h, r){
  var acc = r.a ? r.c / r.a : null, cells = [['ความแม่นยำ', pct(acc), 'ถูก ' + r.c + '/' + r.a], ['เวลาเฉลี่ย', secs(r.m), 'ข้อที่ถูก'], ['คอมโบสูงสุด', String(r.b), 'ต่อเนื่อง']], cg = 16, cw = Math.floor((w - 2 * cg) / 3);
  cells.forEach(function(c, i){
   var cx = x + i * (cw + cg); box(ctx, cx, y, cw, h, 20, 'rgba(14,24,32,0.82)', COL.ln, 2);
   ctx.fillStyle = COL.sub; fit(ctx, c[0], cw - 40, '600', 26); ctx.fillText(c[0], cx + 24, y + 46);
   ctx.fillStyle = COL.text; fit(ctx, c[1], cw - 44, '800', 64, NUMF); ctx.fillText(c[1], cx + 24, I(y + h - 54));
   ctx.fillStyle = 'rgba(161,175,189,0.85)'; ctx.font = '600 22px ' + FONT; ctx.fillText(c[2], cx + 24, I(y + h - 20));
   if(i === 0 && acc != null) box(ctx, cx + 2, y + h - 6, Math.max(8, (cw - 4) * acc), 4, 2, 'rgba(165,236,153,0.75)');
  });
 }
 function titleRow(ctx, data, x, y, w, color){ var bw = badge(ctx, data.mode, x, y, color); ctx.fillStyle = COL.text; fit(ctx, data.title, w - bw - 20, '700', 36); ctx.fillText(data.title, x + bw + 20, y + 36); }
 // data: { mode, title, sub, nick, result:{c,a,m,b,s}, link, qrNote?, testLink? }
 function drawResult(canvas, data, sizeId, img){
  var sz = SIZES[sizeId] || SIZES.square, W = sz.w, H = sz.h; canvas.width = W; canvas.height = H;
  var ctx = canvas.getContext('2d'); background(ctx, W, H);
  var story = H / W > 1.5, tall = H / W > 1.1, top = header(ctx, W, img, story ? 72 : 48) + (story ? 36 : 16), bottom = H - FOOT_GAP;
  var r = data.result, nick = data.nick || 'Player', qr = data.link ? qrEncode(data.link) : null, notes = data.qrNote || NOTES;
  if(!story){
   // square and 4:5: content on the left, the QR in its own column on the right
   var px = qr ? qrPx(qr, tall ? 400 : 344, 4, 8) : 0, tile = qr ? (qr.size + 8) * px + 24 : 0, QW = qr ? tile + 28 : 0, LW = W - 128 - (qr ? QW + 28 : 0);
   var rh = tall ? 104 : 76, end = stack([
    [48, function(y){ titleRow(ctx, data, 64, y, LW, COL.mint); }],
    data.sub ? [30, function(y){ ctx.fillStyle = COL.sub; fit(ctx, data.sub, LW, '500', 26); ctx.fillText(data.sub, 64, y + 26); }] : [0, function(){}],
    [tall ? 160 : 124, function(y){ playerName(ctx, nick, 64, y, LW, tall ? 104 : 78, COL.hi); }],
    [tall ? 230 : 168, function(y){ scorePanel(ctx, 64, y, LW, tall ? 230 : 168, r.s); }],
    [3 * rh + 20, function(y){ statRows(ctx, 64, y, LW, rh, r); }]
   ], top, bottom, 14, tall ? 56 : 26);
   if(qr){
    // ROUND 08: shrink the module size (whole pixels, never below 4) until the column ends above the footer
    while(px > 4 && top + 14 + tile + 14 + qrCaptionH(data, notes) > bottom){ px--; tile = (qr.size + 8) * px + 24; }
    if(top + 14 + tile + 14 + qrCaptionH(data, notes) > bottom && data.testLink) data = Object.assign({}, data, { compactWarn: true });
    var qx = W - 64 - QW, need = 14 + tile + 14 + qrCaptionH(data, notes);
    canvas.rlbBottom = Math.max(end, top + need); box(ctx, qx, top, QW, Math.max(end, top + need) - top, 24, 'rgba(14,24,32,0.9)', COL.ln, 2);
    qrTile(ctx, qr, qx + Math.floor((QW - tile) / 2), top + 14, px, 12);
    qrCaption(ctx, data, qx + QW / 2, top + 14 + tile + 10, QW - 28, notes);
   }
   canvas.rlbBottom = Math.max(canvas.rlbBottom || 0, end); footer(ctx, W, H); return canvas;
  }
  // story: one centred column, large QR at the bottom
  var spx = qr ? qrPx(qr, 560, 5, 10) : 0, stile = qr ? (qr.size + 8) * spx + 32 : 0;
  canvas.rlbBottom = stack([
   [48, function(y){ titleRow(ctx, data, 64, y, W - 128, COL.mint); }],
   data.sub ? [32, function(y){ ctx.fillStyle = COL.sub; fit(ctx, data.sub, W - 128, '500', 28); ctx.fillText(data.sub, 64, y + 28); }] : [0, function(){}],
   [170, function(y){ playerName(ctx, nick, 64, y, W - 128, 112, COL.hi); }],
   [230, function(y){ scorePanel(ctx, 64, y, W - 128, 230, r.s); }],
   [190, function(y){ statCells(ctx, 64, y, W - 128, 190, r); }],
   qr ? [stile + 10 + qrCaptionH(data, notes), function(y){ qrTile(ctx, qr, Math.floor((W - stile) / 2), y, spx, 16); qrCaption(ctx, data, W / 2, y + stile + 10, 640, notes); }] : [0, function(){}]
  ], top, bottom, 20, 64);
  footer(ctx, W, H); return canvas;
 }
 // data: { mode, title, a:{nick,result}, b:{nick,result}, cmp:{winner,by}, link?, testLink? }
 function drawVs(canvas, data, sizeId, img){
  var sz = SIZES[sizeId] || SIZES.square, W = sz.w, H = sz.h; canvas.width = W; canvas.height = H;
  var ctx = canvas.getContext('2d'); background(ctx, W, H);
  var story = H / W > 1.5, tall = H / W > 1.1, top = header(ctx, W, img, story ? 72 : 48) + (story ? 36 : 16), bottom = H - FOOT_GAP;
  var A = data.a, B = data.b, win = data.cmp.winner, by = data.cmp.by, M = NS.match, qr = data.link ? qrEncode(data.link) : null, notes = H / W < 1.1 ? ['เจ้าของการ์ด: ' + A.nick] : ['เจ้าของการ์ด: ' + A.nick, 'เปิดในเบราว์เซอร์ ไม่ต้องสมัคร'];   // square: one line, so the QR column stays above the footer
  // ROUND 08: the link (and QR) carries only the card owner's result (A, left), so the QR challenges the owner
  data = Object.assign({}, data, { qrTitle: 'สแกนเพื่อท้าทายเจ้าของการ์ด' });
  var VSW = 96, colW = Math.floor((W - 128 - VSW) / 2), bh = story ? 220 : tall ? 190 : 164;
  function player(p, x, y, on, off){
   box(ctx, x, y, colW, bh, 24, on ? 'rgba(165,236,153,0.10)' : 'rgba(14,24,32,0.88)', on ? COL.ok : COL.ln, on ? 4 : 2);
   var tw = 0; if(on){ ctx.font = '800 20px ' + NUMF; tw = I(ctx.measureText('WINNER · ชนะ').width + 60); box(ctx, x + 20, y + 18, tw, 36, 18, COL.ok); caps(ctx, 'WINNER · ชนะ', x + 38, y + 43, COL.bg, 20); }
   else if(!win) caps(ctx, 'DRAW · เสมอ', x + 24, y + 43, COL.streak, 20);
   // score top-right, nickname large along the bottom of the box
   ctx.textAlign = 'right'; ctx.fillStyle = off ? 'rgba(255,219,123,0.6)' : COL.streak; ctx.font = '800 ' + (story ? 44 : 38) + 'px ' + NUMF; var sw = ctx.measureText(String(p.result.s)).width; ctx.fillText(String(p.result.s), x + colW - 24, y + 52);
   ctx.font = '700 16px ' + NUMF; var lw = ctx.measureText('SCORE').width + 16, chipEnd = on ? x + 20 + tw + 12 : x + 24;
   if(x + colW - 34 - sw - lw > chipEnd) caps(ctx, 'SCORE', x + colW - 34 - sw, y + 50, COL.sub, 16, 'right');
   ctx.textAlign = 'left'; ctx.fillStyle = off ? COL.sub : COL.text; fit(ctx, p.nick, colW - 48, '800', story ? 80 : tall ? 68 : 60); ctx.fillText(p.nick, x + 24, y + bh - (story ? 40 : 32));
  }
  var PL = 34;   // label row above the two boxes: who owns the card, who is the opponent
  function players(y){
   caps(ctx, 'เจ้าของการ์ด · CARD OWNER', 64 + 4, y + 22, COL.mint, 18); caps(ctx, 'คู่แข่ง · OPPONENT', W - 64 - colW + 4, y + 22, COL.sub, 18);
   y += PL;
   player(A, 64, y, win === 'a', win === 'b'); player(B, W - 64 - colW, y, win === 'b', win === 'a');
   ctx.fillStyle = COL.text; ctx.font = '900 44px ' + NUMF; ctx.textAlign = 'center'; ctx.fillText('VS', W / 2, I(y + bh / 2 + 16)); ctx.textAlign = 'left';
  }
  var rows = [['ความแม่นยำ', function(r){ return pct(r.a ? r.c / r.a : null); }, 'accuracy', function(r){ return r.a ? r.c / r.a : 0; }, 1],
   ['เวลาเฉลี่ยข้อที่ถูก', function(r){ return secs(r.m); }, 'mean', function(r){ return r.m == null ? Infinity : r.m; }, -1],
   ['ข้อที่ถูก', function(r){ return r.c + '/' + r.a; }, 'correct', function(r){ return r.c; }, 1],
   ['คอมโบสูงสุด', function(r){ return String(r.b); }, 'combo', function(r){ return r.b; }, 1]];
  // compare table: label | A | B; the better value of each row in green, the deciding row outlined in gold
  function table(x, y, w, rh){
   var lw = Math.floor(w * 0.36), vw = Math.floor((w - lw) / 2);
   ctx.fillStyle = COL.sub; ctx.textAlign = 'center'; fit(ctx, A.nick, vw - 16, '700', 22); ctx.fillText(A.nick, I(x + lw + vw / 2), y + 22); fit(ctx, B.nick, vw - 16, '700', 22); ctx.fillText(B.nick, I(x + lw + vw * 1.5), y + 22); ctx.textAlign = 'left';
   y += 36;
   rows.forEach(function(rw, i){
    var cy = y + i * (rh + 8), dec = by === rw[2], va = rw[3](A.result) * rw[4], vb = rw[3](B.result) * rw[4];
    box(ctx, x, cy, w, rh, 16, dec ? 'rgba(255,219,123,0.10)' : 'rgba(14,24,32,0.8)', dec ? COL.streak : COL.ln, 2);
    ctx.fillStyle = dec ? COL.streak : COL.sub; fit(ctx, rw[0], lw - 28, '600', 24); ctx.fillText(rw[0], x + 20, I(cy + rh / 2 + (dec ? 0 : 9)));
    if(dec){ ctx.font = '700 18px ' + FONT; ctx.fillText('ตัดสินที่นี่', x + 20, I(cy + rh / 2 + 26)); }
    ctx.textAlign = 'center';
    [[A, va > vb], [B, vb > va]].forEach(function(p, k){ ctx.fillStyle = p[1] ? COL.ok : COL.text; fit(ctx, rw[1](p[0].result), vw - 20, '800', Math.min(46, rh - 22), NUMF); ctx.fillText(rw[1](p[0].result), I(x + lw + vw * (k + 0.5)), I(cy + rh / 2 + 15)); });
    ctx.textAlign = 'left';
   });
   return 36 + 4 * rh + 24;
  }
  var verdict = win ? (win === 'a' ? A.nick : B.nick) + ' ชนะ · ตัดสินด้วย' + (M ? M.BY_TH[by] : by) : 'เสมอ · ' + (M ? M.BY_TH.draw : 'draw');
  function verdictBlock(x, y, w){ ctx.fillStyle = win ? COL.ok : COL.streak; var s = fit(ctx, verdict, w, '800', 40); ctx.fillText(verdict, x, y + s); ctx.fillStyle = COL.sub; fit(ctx, 'ลำดับ: แม่นยำ → เวลาเฉลี่ย → ข้อที่ถูก → คอมโบ → เสมอ', w, '500', 22); ctx.fillText('ลำดับ: แม่นยำ → เวลาเฉลี่ย → ข้อที่ถูก → คอมโบ → เสมอ', x, y + s + 38); }
  if(!story){
   var px = qr ? qrPx(qr, tall ? 380 : 330, 4, 8) : 0, tile = qr ? (qr.size + 8) * px + 24 : 0, QW = qr ? tile + 28 : 0, LW = W - 128 - (qr ? QW + 24 : 0), rh = tall ? 92 : 64;
   var mid = 0, end = stack([
    [48, function(y){ titleRow(ctx, data, 64, y, W - 128, COL.lav); }],
    [bh + PL, function(y){ players(y); }],
    [36 + 4 * rh + 24 + (tall ? 0 : -8), function(y){ mid = y; table(64, y, LW, rh); }],
    [86, function(y){ verdictBlock(64, y, LW); }]
   ], top, bottom, 12, tall ? 72 : 24);
   if(qr){
    while(px > 4 && mid + 14 + tile + 14 + qrCaptionH(data, notes) > bottom){ px--; tile = (qr.size + 8) * px + 24; }   // ROUND 08: keep above the footer
    if(mid + 14 + tile + 14 + qrCaptionH(data, notes) > bottom && data.testLink) data = Object.assign({}, data, { compactWarn: true });
    var qx = W - 64 - QW;
    canvas.rlbBottom = Math.max(end, mid + 14 + tile + 14 + qrCaptionH(data, notes)); box(ctx, qx, mid, QW, Math.max(end, mid + 14 + tile + 14 + qrCaptionH(data, notes)) - mid, 24, 'rgba(14,24,32,0.9)', COL.ln, 2);
    qrTile(ctx, qr, qx + Math.floor((QW - tile) / 2), mid + 14, px, 12);
    qrCaption(ctx, data, qx + QW / 2, mid + 14 + tile + 10, QW - 28, notes);
   }
   canvas.rlbBottom = Math.max(canvas.rlbBottom || 0, end); footer(ctx, W, H); return canvas;
  }
  var spx = qr ? qrPx(qr, 460, 5, 9) : 0, stile = qr ? (qr.size + 8) * spx + 32 : 0;
  canvas.rlbBottom = stack([
   [48, function(y){ titleRow(ctx, data, 64, y, W - 128, COL.lav); }],
   [bh + PL, function(y){ players(y); }],
   [36 + 4 * 96 + 24, function(y){ table(64, y, W - 128, 96); }],
   [90, function(y){ verdictBlock(64, y, W - 128); }],
   qr ? [stile + 10 + qrCaptionH(data, notes), function(y){ qrTile(ctx, qr, Math.floor((W - stile) / 2), y, spx, 16); qrCaption(ctx, data, W / 2, y + stile + 10, 640, notes); }] : [0, function(){}]
  ], top, bottom, 16, 56);
  footer(ctx, W, H); return canvas;
 }
 // Returns a Promise of { canvas, blob, url } once fonts and the logo are ready.
 // ROUND 08: what a card shows for its owner (the player whose result is in the link). Same formatting as the drawing.
 function cardFacts(kind, data){
  var o = kind === 'vs' ? data.a : { nick: data.nick, result: data.result }, r = o.result || {};
  return { kind: kind, mode: data.mode, challenge: data.challenge || null, owner: { nick: o.nick, score: String(r.s), accuracy: pct(r.a ? r.c / r.a : null), correct: r.c + '/' + r.a, mean: secs(r.m), combo: String(r.b) },
   opponent: kind === 'vs' ? { nick: data.b.nick, score: String(data.b.result.s) } : null, link: data.link || null, testLink: !!data.testLink };
 }
 // A card's QR must describe the same player, result and challenge as the card. Refuses to draw otherwise.
 function checkCard(kind, data){
  if(!data.link) return { ok: true };
  var M = NS.match; if(!M || !M.parseLink) return { ok: true };
  var L = M.parseLink(String(data.link).slice(String(data.link).indexOf('#')));
  if(!L.ok) return { ok: false, why: 'link ' + L.code };
  var k = L.link, o = kind === 'vs' ? data.a : { nick: data.nick, result: data.result }, r = o.result || {}, lr = k.result || {};
  if(k.nick !== o.nick) return { ok: false, why: 'nick' };
  if(['c', 'a', 'm', 'b', 's'].some(function(x){ return (lr[x] == null ? null : lr[x]) !== (r[x] == null ? null : r[x]); })) return { ok: false, why: 'result' };
  if(k.mode !== data.mode) return { ok: false, why: 'mode' };
  var ch = data.challenge; if(ch){ if(ch.mode !== k.mode || (k.mode === 'H04' ? (ch.code !== k.code || ch.n !== k.n) : ch.day !== k.day)) return { ok: false, why: 'challenge' }; }
  return { ok: true };
 }
 function render(kind, data, sizeId){
  if(!g.document) return Promise.reject(new Error('no-document'));
  return Promise.all([fontsReady(), logo()]).then(function(v){
   var chk = checkCard(kind, data); if(!chk.ok) throw new Error('card-qr-mismatch: ' + chk.why);
   var c = g.document.createElement('canvas');
   (kind === 'vs' ? drawVs : drawResult)(c, data, sizeId, v[1]);
   var drawn = cardFacts(kind, data); drawn.contentBottom = c.rlbBottom || null; drawn.footerTop = c.height - 128;   // content must end above the footer rule
   return new Promise(function(res){ if(c.toBlob) c.toBlob(function(b){ res({ canvas: c, blob: b, url: b ? URL.createObjectURL(b) : c.toDataURL('image/png'), fontsReady: v[0], drawn: drawn }); }, 'image/png'); else res({ canvas: c, blob: null, url: c.toDataURL('image/png'), fontsReady: v[0], drawn: drawn }); });
  });
 }

 /* ================= text fallback ================= */
 function resultText(o){
  var r = o.result, lines = ['Radalibar EP.02 Cooldown Reflex · ' + o.mode + ' ' + o.title];
  if(o.sub) lines.push(o.sub);
  lines.push(o.nick + ': ' + r.s + ' คะแนน · ถูก ' + r.c + '/' + r.a + ' (' + pct(r.a ? r.c / r.a : null) + ') · เฉลี่ย ' + secs(r.m) + ' · คอมโบ ' + r.b);
  if(o.vs) lines.push('VS ' + o.vs.nick + ': ' + o.vs.result.s + ' คะแนน · ถูก ' + o.vs.result.c + '/' + o.vs.result.a + ' · ' + o.verdict);
  lines.push('ผลที่รายงานเอง ไม่ได้ยืนยันกับเซิร์ฟเวอร์ (self-reported, not verified)');
  if(o.link) lines.push(o.link + (o.testNote ? ' (' + o.testNote + ')' : ''));
  return lines.join('\n');
 }

 NS.share = Object.freeze({ SIZES: SIZES, FONT: FONT, qrEncode: qrEncode, qrDraw: qrDraw, qrSvg: qrSvg, fontsReady: fontsReady, drawResult: drawResult, drawVs: drawVs, render: render, cardFacts: cardFacts, checkCard: checkCard, resultText: resultText });
})(window);
