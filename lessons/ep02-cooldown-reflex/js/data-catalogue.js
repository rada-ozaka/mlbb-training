/* Radalibar EP.02 · what is planned, shown honestly as "not open yet" in round 01.
   `round` = the development round that is planned to open it. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var CHAPTERS = [
  ['V00', 45, 'ค่ายฝึกอ่านเวลา', 'Time Bootcamp'],
  ['V01', 60, 'Flicker · 120 วินาที', 'Flicker'],
  ['V02', 75, 'Purify · 90 วินาที', 'Purify'],
  ['V03', 60, 'Retribution · 35 วินาที', 'Retribution'],
  ['V04', 45, 'รวม 3 คาถาหลัก', 'Core Mix'],
  ['V05', 90, 'กลุ่ม 75 วินาที 7 คาถา', 'The 75s group'],
  ['V06', 90, 'จัด 12 คาถาเป็น 5 กลุ่มเวลา', 'Sort all twelve'],
  ['V06B', 30, 'กฎพิเศษ Execute และ Arrival (ไม่บังคับ)', 'Optional 06.1'],
  ['V07', 90, 'ตราสัญลักษณ์ Pull Yourself Together', 'PYT'],
  ['V08A', 45, 'อ่าน K/D/A เป็นสแต็ก', 'Read K/D/A'],
  ['V08B', 90, 'ทางลัดเวลาเมื่อมี PYT', 'Core shortcuts'],
  ['V08C', 60, 'ดู K/D/A ตอนกด แล้วคำนวณสแต็ก', 'Unknown window'],
  ['V09', 90, 'Snapshot เวลาที่ล็อกตอนกด', 'Snapshot'],
  ['V10', 60, 'สถานการณ์จริงในเกม', 'Match']
 ].map(function(r){ return Object.freeze({ id: r[0], seconds: r[1], th: r[2], en: r[3], round: 3 }); });

 var GROUPS = [
  { id: 'R', th: 'จำคาถา', en: 'Recognition', count: 7, round: 4, example: 'เห็นไอคอน แล้วเลือกคูลดาวน์พื้นฐาน' },
  { id: 'C', th: 'คำนวณเวลา', en: 'Calculation', count: 9, round: 4, example: 'กดตอน 02:34 → คอล 04:34' },
  { id: 'M', th: 'ความจำ', en: 'Memory', count: 8, round: 7, open: true, example: 'ติดตาม 2–5 คนพร้อมกัน แล้วตอบคนที่ถูกถาม' },
  { id: 'S', th: 'สถานการณ์', en: 'Situations', count: 8, round: 7, open: true, example: 'ก่อนตีเต่า เรทริฝั่งตรงข้ามพร้อมหรือยัง' },
  { id: 'H', th: 'ท้าทาย', en: 'Challenges', count: 5, round: 5, open: ['H01', 'H02', 'H03', 'H04', 'H05'], later: {}, example: '60 Second Reflex แข่งกับเวลา 60 วินาที' }
 ];
 GROUPS.forEach(Object.freeze);
 NS.catalogue = Object.freeze({ chapters: Object.freeze(CHAPTERS), groups: Object.freeze(GROUPS) });
})(window);
