/* Radalibar EP.02 · spell data, owner's training profile dated 2026-12-16 (spec V2.0 section 04).
   This is a dated training profile, not live patch data. Change values only through a new profile version.
   Effects are copied from the owner's data set; "evidence" says where each fact comes from.
   Special rules (spec optional 06.1) live in SPECIAL_RULES and are OFF by default (a caller must name one).
   Round 03c: every mechanic claim carries an evidence class (EVIDENCE) and observed values are kept
   apart from calculated ones (OBSERVATIONS). A hypothesis is never shown as a confirmed fact. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};

 var PROFILE = Object.freeze({
  id: 'owner-2026-12-16',
  dataVersion: 'spells-1.2.0',
  date: '2026-12-16',
  sourceTh: 'ชุดข้อมูลของ Rada วันที่ 16 ธ.ค. 2026 (ค่าสำหรับฝึก ไม่ยืนยันว่าตรงกับแพตช์ปัจจุบัน)',
  sourceEn: "Owner's data set, 16 Dec 2026. Training profile; live patch parity is not claimed."
 });

 // Study priority only. Always shown with text and a shape, never color alone.
 var PRIORITY = Object.freeze({
  green:  Object.freeze({ th: 'สำคัญมาก', en: 'Core',   mark: '●', order: 1 }),
  yellow: Object.freeze({ th: 'ควรจำ',   en: 'Common', mark: '▲', order: 2 }),
  red:    Object.freeze({ th: 'เสริม',    en: 'Extra',  mark: '■', order: 3 })
 });

 // The five base durations and how to add them in your head (section 05). Both sides of each carry.
 var DURATIONS = Object.freeze([
  Object.freeze({ seconds: 120, label: '2:00', zeroStackDeduction: 15, carryFrom: null,
   shortcutTh: 'บวก 2 นาที เลขวินาทีเท่าเดิม', carryTh: null,
   example: Object.freeze({ cast: '02:34', ready: '04:34' }) }),
  Object.freeze({ seconds: 90, label: '1:30', zeroStackDeduction: 11, carryFrom: 30,
   shortcutTh: 'วินาที 00–29: บวก 1 นาที 30 วินาที', carryTh: 'วินาที 30–59: บวก 2 นาที แล้วลบ 30 วินาที',
   example: Object.freeze({ cast: '02:30', ready: '04:00' }) }),
  Object.freeze({ seconds: 75, label: '1:15', zeroStackDeduction: 9, carryFrom: 45,
   shortcutTh: 'วินาที 00–44: บวก 1 นาที 15 วินาที', carryTh: 'วินาที 45–59: บวก 2 นาที แล้วลบ 45 วินาที',
   example: Object.freeze({ cast: '03:48', ready: '05:03' }) }),
  Object.freeze({ seconds: 50, label: '0:50', zeroStackDeduction: 6, carryFrom: 10,
   shortcutTh: 'วินาที 00–09: บวก 50 วินาที', carryTh: 'วินาที 10–59: บวก 1 นาที แล้วลบ 10 วินาที',
   example: Object.freeze({ cast: '03:10', ready: '04:00' }) }),
  Object.freeze({ seconds: 35, label: '0:35', zeroStackDeduction: 5, carryFrom: 25,
   shortcutTh: 'วินาที 00–24: บวก 35 วินาที', carryTh: 'วินาที 25–59: บวก 1 นาที แล้วลบ 25 วินาที',
   example: Object.freeze({ cast: '02:25', ready: '03:00' }) })
 ]);

 function S(o){ o.evidence = o.evidence || 'owner-profile'; return Object.freeze(o); }
 var SPELLS = [
  S({ id: 'flicker', en: 'Flicker', th: 'ฟลิกเกอร์', priority: 'green', base: 120, glyph: 'FL',
   roleTh: 'หนีหรือไล่ตามแบบพริบตา', effectTh: 'วาร์ประยะสั้น แล้วเพิ่มพลังป้องกัน 5 + เลเวลฮีโร่ เป็นเวลา 1 วินาที',
   noticeTh: 'ติดตามช่วงที่เขาไม่มีทางหนี', exceptionTh: null }),
  S({ id: 'purify', en: 'Purify', th: 'เพียวริไฟ', priority: 'green', base: 90, glyph: 'PU',
   roleTh: 'ล้างสถานะควบคุม', effectTh: 'ล้างดีบัฟทั้งหมด ยกเว้น Suppression ได้ภูมิคุ้มกันการควบคุมและความเร็ว +15% นาน 1.2 วินาที',
   noticeTh: 'ถ้ายังไม่พร้อม การควบคุมของทีมเราจะติดเต็ม', exceptionTh: 'ไม่ล้าง Suppression' }),
  S({ id: 'retribution', en: 'Retribution', th: 'รีทริบิวชัน / เรทริ', priority: 'green', base: 35, glyph: 'RT',
   roleTh: 'แย่งมอนสเตอร์ใหญ่และป่า', effectTh: 'ดาเมจจริงใส่ครีปและมินเนียน 1,000 + 200 × นาทีที่เล่น',
   noticeTh: 'จับเวลาแย่งเต่าและลอร์ดแยกจากดาเมจ', exceptionTh: 'นับสแต็กรองเท้าป่าแยกจาก PYT เสมอ',
   studyNoteTh: 'รองเท้าอัปเกรดเมื่อฆ่าครีป ฆ่าฮีโร่ และแอสซิสต์รวมครบ 5 ครั้ง และมีโบนัสแยกได้สูงสุด 40 สแต็ก (+2 Adaptive Attack หรือ +25 HP สูงสุดสำหรับ Tank/Support) ไม่สร้างค่าระหว่างกลางหรือเพดานที่ไม่มีในข้อมูล' }),
  S({ id: 'flameshot', en: 'Flameshot', th: 'เฟลมช็อต', priority: 'yellow', base: 50, glyph: 'FS',
   roleTh: 'ผลักศัตรูและเก็บคิล', effectTh: 'ผลักศัตรูที่อยู่ใกล้ และดาเมจเวทขึ้นกับระยะ',
   noticeTh: 'ระวังตอนเลือดน้อย ใช้ปิดคิลได้', exceptionTh: null }),
  S({ id: 'execute', en: 'Execute', th: 'เอ็กซิคิวต์', priority: 'yellow', base: 90, glyph: 'EX',
   roleTh: 'เก็บคิล', effectTh: 'ดาเมจจริงทะลุโล่ 100 + 10 × เลเวล + 13% ของเลือดที่เสียไปของเป้าหมาย',
   noticeTh: 'ดูว่าเป้าหมายเลือดพอให้ปิดคิลหรือไม่', exceptionTh: 'ถ้าปิดคิลได้โดยตรง คูลดาวน์ลด 40%: ไม่มีตรา 54 วินาที มีตราคิด 60% ของค่าที่ลดจากตราแล้ว (เปิดเองในเครื่องคิดเลข)' }),
  S({ id: 'sprint', en: 'Sprint', th: 'สปรินต์', priority: 'yellow', base: 75, glyph: 'SP',
   roleTh: 'วิ่งเข้าออกไฟต์', effectTh: 'ความเร็ว +50% และไม่โดนสโลว์ นาน 6 วินาที',
   noticeTh: 'ค่าเก่า 100 วินาทีเลิกใช้แล้ว', exceptionTh: null, retired: Object.freeze({ base: 100 }) }),
  S({ id: 'revitalize', en: 'Revitalize', th: 'รีไวทาไลซ์', priority: 'red', base: 75, glyph: 'RV',
   roleTh: 'ฮีลเป็นพื้นที่', effectTh: 'วงฟื้นฟู 4 วินาที ฟื้น 2.5% ของ HP สูงสุดทุก 0.4 วินาที เพิ่มผลโล่และฟื้นฟู 20% ไม่ซ้อนกัน',
   noticeTh: 'ไฟต์ยืดยาวขึ้นเมื่อพร้อม', exceptionTh: 'หลายวงไม่ซ้อนกัน' }),
  S({ id: 'inspire', en: 'Inspire', th: 'อินสไปร์', priority: 'red', base: 75, glyph: 'IN',
   roleTh: 'เร่งดาเมจ', effectTh: 'โจมตี 6 ครั้งภายใน 5 วินาที ความเร็วโจมตี ×1.5 สูงสุด 500%',
   noticeTh: 'ระวังช่วงที่เขาโจมตีต่อเนื่อง', exceptionTh: null }),
  S({ id: 'vengeance', en: 'Vengeance', th: 'เวนเจนซ์', priority: 'red', base: 75, glyph: 'VG',
   roleTh: 'สะท้อนดาเมจ', effectTh: '3 วินาที ลดดาเมจ 35% และสะท้อน 25% ของดาเมจก่อนลด เป็นดาเมจเวท',
   noticeTh: 'อย่ารุมตีตอนเปิดอยู่', exceptionTh: null }),
  S({ id: 'petrify', en: 'Petrify', th: 'เพทริฟาย', priority: 'red', base: 75, glyph: 'PT',
   roleTh: 'ทำให้ศัตรูหยุดนิ่ง', effectTh: 'กลายเป็นหิน 0.8 วินาที ตามด้วยสโลว์ 50% อีก 0.8 วินาที',
   noticeTh: 'เผื่อเวลาโดนหยุด 0.8 วินาทีก่อนเข้าไฟต์', exceptionTh: null }),
  S({ id: 'aegis', en: 'Aegis', th: 'อีจิส', priority: 'red', base: 75, glyph: 'AG',
   roleTh: 'โล่ป้องกัน', effectTh: 'โล่ 5 วินาที เท่ากับ 750 + 90 × เลเวล',
   noticeTh: 'คำนวณดาเมจเผื่อโล่', exceptionTh: null }),
  S({ id: 'arrival', en: 'Arrival', th: 'อะไรเวิล', priority: 'red', base: 75, glyph: 'AR',
   roleTh: 'เคลื่อนย้ายไปจุดอื่นของแผนที่', effectTh: 'ร่าย 3 วินาที เมื่อถึงได้ความเร็ว +60% ที่ลดลงภายใน 3 วินาที',
   noticeTh: 'ดูว่าใครหายจากเลน', exceptionTh: 'คูลดาวน์เริ่มนับตั้งแต่กดร่าย กดยกเลิกเองระหว่างร่าย คืน 30 วินาที: ไม่มีตราเหลือ 45 วินาทีนับจากตอนกด (มีในโหมดฝึก) กรณีมีตราและกรณีถูกขัดใช้ศึกษาเท่านั้น' })
 ];

 /* Evidence classes (round 03c). Thai labels are what learners see. */
 var EVIDENCE = Object.freeze({
  IN_GAME_DESCRIPTION: Object.freeze({ th: 'คำอธิบายในเกม', en: 'In-game description', tone: 'info' }),
  OWNER_TESTED:        Object.freeze({ th: 'Rada ทดสอบในเกม', en: 'Owner-tested', tone: 'ok' }),
  CALCULATED:          Object.freeze({ th: 'คำนวณจากสูตร', en: 'Calculated', tone: 'calc' }),
  HYPOTHESIS:          Object.freeze({ th: 'สมมติฐาน ยังไม่ยืนยัน', en: 'Hypothesis', tone: 'warn' }),
  UNVERIFIED:          Object.freeze({ th: 'ยังไม่ได้ตรวจสอบ', en: 'Unverified', tone: 'bad' })
 });
 // Not evidence about the game: a rule this trainer chose so a team calls the same number.
 var CONVENTION = Object.freeze({ th: 'ข้อตกลงการฝึก', en: 'Training convention', tone: 'conv' });

 /* Mechanic claims. kind: observed (seen in game) · derived (maths from other claims) ·
    convention (how we train) · assumption (working model or guess, may change). */
 var MECHANICS = Object.freeze([
  { id: 'pyt-formula', evidence: 'IN_GAME_DESCRIPTION', kind: 'observed',
   th: 'ตรา PYT ลดคูลดาวน์คาถา 12% และ +1% ต่อคิลหรือแอสซิสต์ สูงสุด 8 ครั้ง (20%)', source: 'ภาพ Talent ของ Rada' },
  { id: 'snapshot', evidence: 'OWNER_TESTED', kind: 'observed',
   th: 'คูลดาวน์ล็อกตอนกด คิลหรือแอสซิสต์ที่ได้ระหว่างคูลดาวน์ไม่ย้อนไปเปลี่ยนคูลดาวน์ที่เดินอยู่ สแต็กใหม่มีผลกับการกดครั้งถัดไปเท่านั้น',
   source: 'Rada ทดสอบในเกมและยืนยันแล้ว (ไม่ใช่ข้อมูลทางการจากผู้พัฒนาเกม)' },
  { id: 'execute-lethal-40', evidence: 'IN_GAME_DESCRIPTION', kind: 'observed',
   th: 'Execute ที่ฆ่าเป้าหมายได้โดยตรง ลดคูลดาวน์ของครั้งนั้น 40% (90 → 54 วินาทีเมื่อไม่มีตรา)', source: 'คำอธิบาย Execute ในเกม (Rada ยืนยันว่ามาจากคำอธิบายทางการในเกม 18 ธ.ค. 2026)' },
  { id: 'execute-pyt-model', evidence: 'CALCULATED', kind: 'derived',
   th: 'Execute ปิดคิล + PYT = 90 × (1 − ส่วนลดจากตรา) × 0.60', source: 'โมเดลที่ Rada ทดสอบและใช้อยู่' },
  { id: 'execute-pyt-observed', evidence: 'OWNER_TESTED', kind: 'observed',
   th: 'PYT 8 สแต็ก ปิดคิลด้วย Execute แล้วเกมแสดงตัวเลข 44 (สูตรได้ 43.20 สอดคล้องกับการปัดขึ้นตอนแสดง)', source: 'Rada สังเกตในเกม 1 ครั้ง' },
  { id: 'execute-stack-order', evidence: 'UNVERIFIED', kind: 'assumption',
   th: 'ใช้สแต็กก่อนกด Execute เสมอ ยังไม่รู้ว่าคิลจาก Execute ครั้งนั้นนับสแต็กก่อนหรือหลังคิดคูลดาวน์', source: 'โมเดลทำงานชั่วคราว' },
  { id: 'arrival-refund-30', evidence: 'IN_GAME_DESCRIPTION', kind: 'observed',
   th: 'Arrival ที่ถูกยกเลิกหรือถูกขัดระหว่างร่าย คืนคูลดาวน์ 30 วินาที', source: 'คำอธิบาย Arrival ในเกม ตามที่ Rada ให้มา' },
  { id: 'arrival-cancel-observed', evidence: 'OWNER_TESTED', kind: 'observed',
   th: 'Rada กดยกเลิกเองในเกม: ไม่มีตรา 75 → 45 · PYT 0 สแต็ก 66 → 40 · PYT 8 สแต็ก 60 → 40', source: 'ค่าที่เกมแสดง 3 กรณี' },
  { id: 'arrival-floor-40', evidence: 'HYPOTHESIS', kind: 'assumption',
   th: 'คูลดาวน์หลังยกเลิก = มากกว่าระหว่าง 40 กับ (คูลดาวน์ปกติ − 30) สอดคล้องกับ 3 กรณีที่วัดได้ แต่ยังไม่ยืนยันว่าเกมมีค่าต่ำสุด 40 จริง', source: 'สมมติฐานจากผลทดสอบ' },
  { id: 'arrival-interrupt', evidence: 'IN_GAME_DESCRIPTION', kind: 'observed',
   th: 'การถูกขัดใช้คำอธิบายในเกมเป็นหลัก ยังไม่ได้ทดสอบแยกจากการกดยกเลิกเอง', source: 'คำอธิบายในเกม' },
  { id: 'arrival-anchor', evidence: 'OWNER_TESTED', kind: 'observed',
   th: 'คูลดาวน์ Arrival เริ่มนับทันทีตอนกดร่าย ไม่ใช่ตอนร่ายเสร็จหรือตอนยกเลิก การยกเลิกไม่ย้ายจุดเริ่มนับ ตัวอย่างไม่มีตรา: กด 05:00 ยกเลิก 05:02 พร้อม 05:45 · ร่ายสำเร็จพร้อม 06:15',
   source: 'Rada ทดสอบในเกมและยืนยันแล้ว (18 ธ.ค. 2026)' },
  { id: 'arrival-interrupt-anchor', evidence: 'UNVERIFIED', kind: 'assumption',
   th: 'กรณีถูกศัตรูขัด ยังไม่ได้ทดสอบแยก จึงยังไม่ใช้ในโหมดที่มีคะแนน', source: 'ยังไม่ได้ทดสอบ' },
  { id: 'display-ceil', evidence: 'HYPOTHESIS', kind: 'assumption',
   th: 'ตัวเลขนับถอยหลังในเกมน่าจะปัดขึ้นเป็นวินาทีเต็ม (เช่น 43.20 แสดง 44) มีหลักฐาน 1 ครั้ง ยังไม่ถือว่ายืนยันทุกกรณี', source: 'สอดคล้องกับค่าที่ Rada เห็น' },
  { id: 'tactical-floor', evidence: null, convention: true, kind: 'convention',
   th: 'เวลาคอลให้ทีมปัดลงเป็นวินาทีเต็ม ส่วนการตัดสินว่าพร้อมหรือยังใช้เวลาที่คำนวณได้จริงเสมอ', source: 'ข้อตกลงของ Radalibar' }
 ].map(Object.freeze));

 // Values seen in game, kept apart from formulas. Never filled in by calculation.
 var OBSERVATIONS = Object.freeze({
  execute: Object.freeze([
   Object.freeze({ pyt: true, stacks: 8, lethal: true, displayedSeconds: 44, evidence: 'OWNER_TESTED' })
  ]),
  arrival: Object.freeze([
   Object.freeze({ pyt: false, stacks: null, normalSeconds: 75, cancelledDisplayedSeconds: 45, how: 'manual-cancel', evidence: 'OWNER_TESTED' }),
   Object.freeze({ pyt: true, stacks: 0, normalSeconds: 66, cancelledDisplayedSeconds: 40, how: 'manual-cancel', evidence: 'OWNER_TESTED' }),
   Object.freeze({ pyt: true, stacks: 8, normalSeconds: 60, cancelledDisplayedSeconds: 40, how: 'manual-cancel', evidence: 'OWNER_TESTED' })
  ]),
  // Rada's anchor test, no PYT (round 04): the cooldown counts from the initial cast in both outcomes.
  arrivalAnchor: Object.freeze([
   Object.freeze({ pyt: false, cast: '05:00', cancel: '05:02', readyAfterCancel: '05:45', how: 'manual-cancel', evidence: 'OWNER_TESTED' }),
   Object.freeze({ pyt: false, cast: '05:00', cancel: null, readyAfterChannel: '06:15', how: 'channel-complete', evidence: 'OWNER_TESTED' })
  ])
 });

 /* Optional 06.1 special rules. Used only when a caller names the rule explicitly (never by default).
    kind 'scale': duration = normal duration × num / den (integer ms, no intermediate rounding).
    kind 'refund-floor': duration = max(floorMs, normal duration − refundMs).
    scoredAllowed: whether round 04+ may put it in scored pools; scored names the allowed states.
    anchor / anchorEvidence: where the cooldown starts counting. floorEvidence HYPOTHESIS: a result that
    lands on the floor (normal − refund < floor) is provisional and never scored. */
 var SPECIAL_RULES = Object.freeze({
  'execute-lethal': Object.freeze({ spell: 'execute', kind: 'scale', num: 6, den: 10, defaultOn: false, provisional: false,
   evidence: 'IN_GAME_DESCRIPTION', pytEvidence: 'CALCULATED', stackOrder: 'pre-cast', stackOrderEvidence: 'UNVERIFIED', scoredAllowed: true,
   // Rada's decision, 18 Dec 2026: scored without PYT and at PYT 8 stacks (calculated model);
   // PYT 0–7 stays Study-only until the lethal hit's stack ordering is independently confirmed.
   scored: Object.freeze({ noPyt: true, pytStacks: Object.freeze([8]) }),
   th: 'Execute ปิดคิลได้โดยตรง (−40%)', en: 'Execute that directly kills (−40%)' }),
  'arrival-cancelled': Object.freeze({ spell: 'arrival', kind: 'refund-floor', refundMs: 30000, floorMs: 40000, defaultOn: false, provisional: false,
   evidence: 'OWNER_TESTED', floorEvidence: 'HYPOTHESIS', anchor: 'initial-cast', anchorEvidence: 'OWNER_TESTED', scoredAllowed: true,
   // Rada's decision, round 04: without PYT scored (45 s from the initial cast); with PYT Study-only while the 40 s floor is a hypothesis.
   scored: Object.freeze({ noPyt: true, pytStacks: Object.freeze([]) }),
   th: 'Arrival กดยกเลิกเองระหว่างร่าย', en: 'Arrival cancelled by the player',
   noteTh: 'นับจากตอนกดร่าย (Rada ทดสอบแล้ว) ไม่มีตรา = 45 วินาที · มีตรา ค่าต่ำสุด 40 วินาทียังเป็นสมมติฐาน' }),
  'arrival-interrupted': Object.freeze({ spell: 'arrival', kind: 'refund-floor', refundMs: 30000, floorMs: 40000, defaultOn: false, provisional: true,
   evidence: 'IN_GAME_DESCRIPTION', floorEvidence: 'HYPOTHESIS', anchor: null, anchorEvidence: 'UNVERIFIED', scoredAllowed: false,
   scored: Object.freeze({ noPyt: false, pytStacks: Object.freeze([]) }),
   th: 'Arrival ถูกขัดระหว่างร่าย', en: 'Arrival interrupted by an enemy',
   noteTh: 'อิงคำอธิบายในเกม ยังไม่ได้ทดสอบแยกจากการกดยกเลิกเอง ใช้ศึกษาเท่านั้น ค่าต่ำสุด 40 วินาทีเป็นสมมติฐาน' })
 });

 var bases = DURATIONS.map(function(d){ return d.seconds; });
 var byId = Object.create(null);
 SPELLS.forEach(function(s){
  if(bases.indexOf(s.base) < 0) throw new Error('spell ' + s.id + ' has unknown base ' + s.base);
  if(byId[s.id]) throw new Error('duplicate spell ' + s.id);
  byId[s.id] = s;
 });

 NS.spells = Object.freeze({
  profile: PROFILE.date,          // kept for round 01 views
  PROFILE: PROFILE,
  PRIORITY: PRIORITY,
  DURATIONS: DURATIONS,
  durations: Object.freeze(bases.slice()),
  list: Object.freeze(SPELLS),
  core: Object.freeze(['flicker', 'purify', 'retribution']),
  SPECIAL_RULES: SPECIAL_RULES, EVIDENCE: EVIDENCE, CONVENTION: CONVENTION, MECHANICS: MECHANICS, OBSERVATIONS: OBSERVATIONS,
  get: function(id){ return Object.prototype.hasOwnProperty.call(byId, id) ? byId[id] : null; }
 });
})(window);
