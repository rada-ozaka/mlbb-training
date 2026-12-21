/* Radalibar EP.02 · flavor names, positions and the optional EP.01 cues (ROUND 07, spec V2.0 section 07).
   ── HOW TO EDIT (for Rada) ───────────────────────────────────────────────────
   HEROES is the owner-editable pool of familiar hero names. Add or remove names freely (Latin letters,
   digits, space, dot, apostrophe or hyphen; at most 16 characters each). Keep at least 6 names.
   Names are labels only: no endorsement, no statement about any player's skill or results is made or implied.
   ─────────────────────────────────────────────────────────────────────────────
   Mix per label: 50 % HEROES · 40 % THAI_LAO · 10 % GLOBAL. Labels inside one question are unique.
   Guided (tutorial) questions use ENEMY / ENEMY 1, ENEMY 2… instead of names. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var HEROES = ['Layla', 'Miya', 'Tigreal', 'Alucard', 'Zilong', 'Franco', 'Eudora', 'Nana', 'Saber', 'Balmond', 'Clint', 'Gusion',
  'Lancelot', 'Fanny', 'Ling', 'Kagura', 'Chou', 'Estes', 'Angela', 'Granger', 'Khufra', 'Atlas', 'Valentina', 'Beatrix', 'Paquito', 'Mathilda'];
 var THAI_LAO = ['GuyNgid', 'Bboss', '33RD', 'Water', 'Doyser', 'THE PED', 'DrMarkZ', 'Juviana'];   // spec V2.0 section 07
 var GLOBAL = ['Kairi', 'Kiboy', 'Sanford', 'Sanji'];                                               // spec V2.0 section 07
 var MIX = Object.freeze([['heroes', 50], ['thaiLao', 40], ['global', 10]]);
 var RE_NAME = /^[A-Za-z0-9][A-Za-z0-9 .'-]{0,15}$/;
 function clean(list){ return list.filter(function(n, i){ return typeof n === 'string' && RE_NAME.test(n) && list.indexOf(n) === i; }); }

 // Lanes and roles for Shotcaller questions (generic team-call words, no map coordinates).
 var POSITIONS = Object.freeze([
  Object.freeze({ id: 'gold', en: 'Gold Lane', th: 'เลนทอง' }), Object.freeze({ id: 'exp', en: 'EXP Lane', th: 'เลน EXP' }),
  Object.freeze({ id: 'mid', en: 'Mid Lane', th: 'เลนกลาง' }), Object.freeze({ id: 'jungle', en: 'Jungle', th: 'ป่า' }), Object.freeze({ id: 'roam', en: 'Roam', th: 'โรม' })
 ]);
 // EP.01 cue codes used by S06 (text cues only; EP.01 itself is never read or changed). Descriptions follow EP.01's own words.
 var EP01_CUES = Object.freeze([
  Object.freeze({ code: 'LM', th: 'กลางซ้าย · พุ่มที่ติดเลนกลางฝั่งซ้าย', pair: 'RM' }),
  Object.freeze({ code: 'RM', th: 'กลางขวา · พุ่มที่ติดเลนกลางฝั่งขวา', pair: 'LM' }),
  Object.freeze({ code: 'LM2', th: 'พุ่มถัดออกไปจาก LM', pair: 'RM2' }),
  Object.freeze({ code: 'RM2', th: 'พุ่มถัดออกไปจาก RM', pair: 'LM2' })
 ]);
 // Objectives are named only; their spawn times are never stated (the question gives the planned fight time).
 var OBJECTIVES = Object.freeze([Object.freeze({ id: 'turtle', th: 'เต่า', en: 'Turtle' }), Object.freeze({ id: 'lord', th: 'ลอร์ด', en: 'Lord' })]);

 NS.names = Object.freeze({
  VERSION: 'names-1.0.0', MIX: MIX, RE_NAME: RE_NAME,
  pools: Object.freeze({ heroes: Object.freeze(clean(HEROES)), thaiLao: Object.freeze(clean(THAI_LAO)), global: Object.freeze(clean(GLOBAL)) }),
  POSITIONS: POSITIONS, EP01_CUES: EP01_CUES, OBJECTIVES: OBJECTIVES
 });
})(window);
