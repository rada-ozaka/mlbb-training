/* Radalibar EP.02 · 14 timed visual lessons (spec V2.0 section 06). Content version below.
   One source for the player, the captions, the SRT files and the Audacity labels (tools/build-docs.js).
   Times are lesson seconds. Each beat: t (start), d (length), say (Thai narration = caption),
   note (screen direction for the storyboard), scene (what the player draws), ask (checkpoint, optional),
   evidence (round 03c, optional: EVIDENCE keys or 'CONVENTION' shown as labels on the stage).
   Checkpoint answers are never typed here as truth: the player and the tests compute them with RLB_EP02.clock.
   `expect` is a human-readable copy that tests compare against the engine. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 var CONTENT_VERSION = 'lessons-1.1.0';

 var L = [
 { id: 'V00', seconds: 45, th: 'ค่ายฝึกอ่านเวลา', en: 'Time Bootcamp', goalTh: 'พิมพ์เวลา 3 หรือ 4 หลัก ไม่ต้องใส่เครื่องหมายคั่น',
  beats: [
   { t: 0, d: 8, say: 'ก่อนจับคูลดาวน์ อ่านนาฬิกาเกมให้ไวก่อนครับ เลขซ้ายคือนาที เลขขวาคือวินาที',
    note: 'นาฬิกา 00:59 ป้ายนาที/วินาทีชี้ลงมา', scene: { type: 'clock', time: '00:59', labels: true } },
   { t: 8, d: 10, say: 'วินาทีไปได้สูงสุดแค่ห้าสิบเก้า บวกอีกหนึ่ง วินาทีกลับเป็นศูนย์ศูนย์ แล้วนาทีขึ้นหนึ่ง',
    note: 'ตัวเลขพลิกจาก 00:59 เป็น 01:00 ช้า ๆ', scene: { type: 'rollover', from: '00:59', to: '01:00' } },
   { t: 18, d: 12, say: 'สี่นาทีสามสิบสี่วินาที พิมพ์สี่ สาม สี่ ได้เลย ถ้าเป็นสี่นาทีห้าวินาที ให้พิมพ์สี่ ศูนย์ ห้า',
    note: 'พิมพ์ 4 3 4 แล้วแสดง 4:34', scene: { type: 'typing', digits: '434' } },
   { t: 30, d: 10, say: 'ตาคุณแล้ว ลองพิมพ์สี่นาทีสามสิบสี่วินาทีดูครับ',
    note: 'หยุดรอคำตอบ', scene: { type: 'clock', time: '--:--' },
    ask: { kind: 'entry', at: 3, promptTh: 'พิมพ์ 4 นาที 34 วินาที', expect: '04:34',
     explainTh: 'พิมพ์ 434 หรือ 0434 ก็ได้ สองหลักท้ายคือวินาที' } },
   { t: 40, d: 5, say: 'ไม่ต้องรีบครับ ความเร็วมาเองเมื่อมือจำได้',
    note: 'ปิดบท', scene: { type: 'title', kicker: 'V00', title: 'อ่านเวลาได้แล้ว', sub: 'ต่อไป: ฟลิกเกอร์' } }
  ] },

 { id: 'V01', seconds: 60, th: 'Flicker · 120 วินาที', en: 'Flicker', goalTh: 'บวก 2 นาที เลขวินาทีอยู่ที่เดิม',
  beats: [
   { t: 0, d: 10, say: 'เห็นเขากดฟลิกเกอร์ตอนสองนาทีสามสิบสี่ เก็บเลขสามสิบสี่ไว้ก่อนครับ',
    note: 'ไฮไลต์เลข 34', scene: { type: 'clock', time: '02:34', hl: 'sec', spell: 'flicker' } },
   { t: 10, d: 15, say: 'สองนาทีพอดี บวกแค่ข้างหน้า สองกลายเป็นสี่',
    note: 'แอนิเมชัน +2 ที่เลขนาที', scene: { type: 'calc', spell: 'flicker', cast: '02:34' } },
   { t: 25, d: 15, say: 'ลองคอลให้ทีมฟังครับ',
    note: 'หยุดรอ แล้วเฉลย “ฟลิกกลับสี่สามสี่”', scene: { type: 'clock', time: '02:34', hl: 'sec', spell: 'flicker' },
    ask: { kind: 'time', at: 2, spell: 'flicker', cast: '02:34', pyt: false, expect: '04:34',
     explainTh: '02:34 + 2 นาที = 04:34 คอลว่า “ฟลิกกลับสี่สามสี่”' } },
   { t: 40, d: 15, say: 'ถ้าเขากดตอนห้าห้าสิบแปดล่ะ',
    note: 'โจทย์ใหม่ 05:58', scene: { type: 'clock', time: '05:58', hl: 'sec', spell: 'flicker' },
    ask: { kind: 'time', at: 2, spell: 'flicker', cast: '05:58', pyt: false, expect: '07:58',
     explainTh: '05:58 + 2 นาที = 07:58 เลข 58 ไม่ขยับเลย' } },
   { t: 55, d: 5, say: 'เลขวินาทีอยู่ที่เดิม ไปลองเองเลยครับ',
    note: 'ปิดบท', scene: { type: 'title', kicker: 'V01', title: '+2:00 วินาทีเท่าเดิม', sub: 'Flicker 120 s' } }
  ] },

 { id: 'V02', seconds: 75, th: 'Purify · 90 วินาที', en: 'Purify', goalTh: 'หนึ่งนาทีครึ่ง และการทดเมื่อวินาทีถึง 30',
  beats: [
   { t: 0, d: 10, say: 'เพียวริไฟ เก้าสิบวินาที คือหนึ่งนาทีครึ่งครับ',
    note: 'การ์ด Purify + 1:30', scene: { type: 'clock', time: '02:29', spell: 'purify', hl: 'sec' } },
   { t: 10, d: 15, say: 'กดตอนสองนาทียี่สิบเก้า บวกหนึ่งนาทีครึ่ง ได้สามนาทีห้าสิบเก้า ยังไม่ข้ามนาที',
    note: 'คำนวณแบบตรง', scene: { type: 'calc', spell: 'purify', cast: '02:29' } },
   { t: 25, d: 15, say: 'ถ้าวินาทีตั้งแต่สามสิบขึ้นไป บวกสองนาทีแล้วลบสามสิบ ง่ายกว่ามานั่งทดเลข',
    note: 'คำนวณแบบทด 02:30', scene: { type: 'calc', spell: 'purify', cast: '02:30' } },
   { t: 40, d: 10, say: 'ต่างกันแค่วินาทีเดียว แต่ฝั่งขวาข้ามไปนาทีใหม่แล้ว',
    note: 'วางสองแถวเทียบกัน', scene: { type: 'compare', items: [
     { label: 'กด 02:29', spell: 'purify', cast: '02:29' }, { label: 'กด 02:30', spell: 'purify', cast: '02:30' } ] } },
   { t: 50, d: 18, say: 'ลองเลยครับ เขาเพียวริไฟตอนสามนาทีสี่สิบห้า',
    note: 'หยุดรอคำตอบ', scene: { type: 'clock', time: '03:45', spell: 'purify', hl: 'sec' },
    ask: { kind: 'time', at: 3, spell: 'purify', cast: '03:45', pyt: false, expect: '05:15',
     explainTh: '45 ถึง 30 แล้ว จึงบวก 2 นาทีแล้วลบ 30: 05:45 − 0:30 = 05:15' } },
   { t: 68, d: 7, say: 'เลขสามสิบคือเส้นแบ่ง จำไว้เส้นเดียวพอครับ',
    note: 'ปิดบท', scene: { type: 'rule', base: 90 } }
  ] },

 { id: 'V03', seconds: 60, th: 'Retribution · 35 วินาที', en: 'Retribution', goalTh: 'จับเวลาแย่งมอนสเตอร์ใหญ่',
  beats: [
   { t: 0, d: 10, say: 'เรทริ สามสิบห้าวินาที ตัวตัดสินตอนแย่งเต่ากับลอร์ดครับ',
    note: 'การ์ด Retribution', scene: { type: 'clock', time: '02:25', spell: 'retribution', hl: 'sec' } },
   { t: 10, d: 15, say: 'กดตอนสองนาทียี่สิบห้า วินาทีถึงยี่สิบห้าแล้ว บวกหนึ่งนาทีแล้วลบยี่สิบห้า ได้สามนาทีพอดี',
    note: 'คำนวณแบบทด', scene: { type: 'calc', spell: 'retribution', cast: '02:25' } },
   { t: 25, d: 15, say: 'ตอนสองนาทีห้าสิบเก้า เรทริของเขาพร้อมหรือยังครับ',
    note: 'หยุดรอ ใช่หรือไม่', scene: { type: 'timeline', spell: 'retribution', cast: '02:25', now: '02:59' },
    ask: { kind: 'ready', at: 3, spell: 'retribution', cast: '02:25', pyt: false, now: '02:59', expect: false,
     explainTh: 'พร้อมตอน 03:00 พอดี ตอน 02:59 ยังขาดอีก 1 วินาที' } },
   { t: 40, d: 12, say: 'ดูเส้นเวลานะครับ แถบยังไม่ถึงปลาย ถึงสามนาทีเมื่อไหร่ค่อยพร้อม',
    note: 'แถบเดินถึง 03:00', scene: { type: 'timeline', spell: 'retribution', cast: '02:25', now: '03:00' } },
   { t: 52, d: 8, say: 'หนึ่งวินาทีนี่แหละครับ ที่ทำให้เต่าเปลี่ยนเจ้าของได้',
    note: 'ปิดบท (มุกเบา ๆ)', scene: { type: 'rule', base: 35 } }
  ] },

 { id: 'V04', seconds: 45, th: 'รวม 3 คาถาหลัก', en: 'Core Mix', goalTh: 'เทียบสามคาถาที่กดพร้อมกัน',
  beats: [
   { t: 0, d: 10, say: 'สามคนกดพร้อมกันตอนหนึ่งนาทียี่สิบ ฟลิกเกอร์ เพียวริไฟ และเรทริ',
    note: 'สามการ์ดเรียงกัน', scene: { type: 'clock', time: '01:20', hl: 'sec' } },
   { t: 10, d: 15, say: 'คิดทีละตัวครับ ฟลิกสามยี่สิบ เพียวริไฟสองห้าสิบ เรทริหนึ่งห้าสิบห้า',
    note: 'ผลแต่ละแถวปรากฏทีละแถว', scene: { type: 'compare', items: [
     { label: 'Flicker', spell: 'flicker', cast: '01:20' }, { label: 'Purify', spell: 'purify', cast: '01:20' }, { label: 'Retribution', spell: 'retribution', cast: '01:20' } ] } },
   { t: 25, d: 13, say: 'ใครกลับมาก่อนครับ',
    note: 'หยุดรอเลือก', scene: { type: 'clock', time: '01:20', hl: 'sec' },
    ask: { kind: 'choice', at: 2, promptTh: 'กดพร้อมกันตอน 01:20 ใครพร้อมก่อน', options: ['Flicker', 'Purify', 'Retribution'], answer: 2,
     explainTh: 'เรทริสั้นสุด 35 วินาที พร้อม 01:55 ก่อน Purify 02:50 และ Flicker 03:20' } },
   { t: 38, d: 7, say: 'คูลดาวน์สั้นกว่า กลับมาก่อนเสมอ ถ้ากดพร้อมกันครับ',
    note: 'ปิดบท', scene: { type: 'title', kicker: 'V04', title: 'สั้นกว่า กลับก่อน', sub: '35 < 90 < 120' } }
  ] },

 { id: 'V05', seconds: 90, th: 'กลุ่ม 75 วินาที 7 คาถา', en: 'The 75s group', goalTh: 'จำเจ็ดคาถาที่ใช้ 1:15 และการทดที่ 45',
  beats: [
   { t: 0, d: 15, say: 'เจ็ดคาถานี้ใช้เวลาเท่ากัน หนึ่งนาทีสิบห้าวินาที รวมสปรินต์ที่หลายคนยังจำเป็นร้อยวินาทีอยู่ ค่านั้นเลิกใช้แล้วครับ',
    note: 'กลุ่ม 75 สว่าง Sprint มีป้าย “ค่าเก่า 100 เลิกใช้”', scene: { type: 'groups', focus: 75 } },
   { t: 15, d: 15, say: 'วินาทียังไม่ถึงสี่สิบห้า บวกหนึ่งนาทีสิบห้าตรง ๆ อีจิสกดสามยี่สิบ กลับสี่สามสิบห้า',
    note: 'คำนวณแบบตรง', scene: { type: 'calc', spell: 'aegis', cast: '03:20' } },
   { t: 30, d: 15, say: 'ถ้าวินาทีสี่สิบห้าขึ้นไป บวกสองนาทีแล้วลบสี่สิบห้า สามสี่สิบแปด กลายเป็นห้าศูนย์สาม',
    note: 'กฎสองฝั่งของ 75', scene: { type: 'rule', base: 75 } },
   { t: 45, d: 20, say: 'ลองครับ เขากดสปรินต์ตอนสี่นาทีสี่สิบห้า',
    note: 'หยุดรอคำตอบ', scene: { type: 'clock', time: '04:45', spell: 'sprint', hl: 'sec' },
    ask: { kind: 'time', at: 3, spell: 'sprint', cast: '04:45', pyt: false, expect: '06:00',
     explainTh: '45 ถึงเส้นแล้ว: 04:45 + 2 นาที = 06:45 แล้วลบ 45 = 06:00' } },
   { t: 65, d: 17, say: 'อีกข้อครับ เพทริฟายตอนหกนาทีห้าสิบ',
    note: 'หยุดรอคำตอบ', scene: { type: 'clock', time: '06:50', spell: 'petrify', hl: 'sec' },
    ask: { kind: 'time', at: 3, spell: 'petrify', cast: '06:50', pyt: false, expect: '08:05',
     explainTh: '50 เกิน 45: 06:50 + 2 นาที = 08:50 ลบ 45 = 08:05' } },
   { t: 82, d: 8, say: 'กลุ่มนี้ใหญ่สุด แต่สูตรเดียวใช้ได้ทั้งเจ็ดตัวครับ',
    note: 'ปิดบท', scene: { type: 'groups', focus: 75 } }
  ] },

 { id: 'V06', seconds: 90, th: 'จัด 12 คาถาเป็น 5 กลุ่มเวลา', en: 'Sort all twelve', goalTh: 'สิบสองคาถา แค่ห้าเวลา',
  beats: [
   { t: 0, d: 20, say: 'สิบสองคาถา แต่มีแค่ห้าเวลา ร้อยยี่สิบ เก้าสิบ เจ็ดสิบห้า ห้าสิบ และสามสิบห้า',
    note: 'ห้ากลุ่มเรียงจากยาวไปสั้น', scene: { type: 'groups', focus: null } },
   { t: 20, d: 15, say: 'เฟลมช็อตห้าสิบวินาที กดสามนาทีสิบ วินาทีถึงสิบแล้ว บวกหนึ่งนาทีแล้วลบสิบ ได้สี่นาทีพอดี',
    note: 'คำนวณแบบทด', scene: { type: 'calc', spell: 'flameshot', cast: '03:10' } },
   { t: 35, d: 20, say: 'ลองเองครับ เฟลมช็อตตอนสามนาทีสิบ',
    note: 'หยุดรอคำตอบ', scene: { type: 'clock', time: '03:10', spell: 'flameshot', hl: 'sec' },
    ask: { kind: 'time', at: 3, spell: 'flameshot', cast: '03:10', pyt: false, expect: '04:00',
     explainTh: '10 ถึงเส้นแล้ว: 03:10 + 1 นาที = 04:10 ลบ 10 = 04:00' } },
   { t: 55, d: 20, say: 'แล้วเอ็กซิคิวต์ อยู่กลุ่มไหนครับ',
    note: 'หยุดรอเลือก', scene: { type: 'groups', focus: null, hideValues: true },
    ask: { kind: 'choice', at: 2, promptTh: 'Execute คูลดาวน์พื้นฐานเท่าไร', options: ['120 วินาที', '90 วินาที', '75 วินาที', '50 วินาที'], answer: 1,
     explainTh: 'Execute 90 วินาที กลุ่มเดียวกับ Purify' } },
   { t: 75, d: 15, say: 'สีบอกว่าควรจำตัวไหนก่อน ไม่ได้บอกเวลานะครับ จำห้าตัวเลขนี้ไว้ก็พอ',
    note: 'สรุปห้ากลุ่ม', scene: { type: 'groups', focus: null } }
  ] },

 { id: 'V06B', seconds: 30, optional: true, th: 'Execute ปิดคิล และ Arrival ยกเลิก', en: 'Optional 06.1', goalTh: 'Arrival ยกเลิกยังนับจากตอนกดร่าย',
  beats: [
   { t: 0, d: 10, say: 'เอ็กซิคิวต์ปกติเก้าสิบวินาที ถ้าฆ่าเป้าหมายได้ ครั้งนั้นลดสี่สิบเปอร์เซ็นต์ เหลือห้าสิบสี่',
    note: 'เทียบ 90 / 54 / ปิดคิลพร้อม PYT 8', evidence: ['IN_GAME_DESCRIPTION'], scene: { type: 'compare', items: [
     { label: 'ไม่ได้คิล', spell: 'execute', cast: '05:00' }, { label: 'ปิดคิล', spell: 'execute', cast: '05:00', special: 'execute-lethal' },
     { label: 'ปิดคิล PYT 8', spell: 'execute', cast: '05:00', pyt: true, stacks: 8, special: 'execute-lethal' } ] } },
   { t: 10, d: 10, say: 'มีตราแปดสแต็ก คำนวณได้สี่สิบสามจุดสอง เกมแสดงสี่สิบสี่ ส่วนคอลเราบวกสี่สิบสาม',
    note: 'เวลาสามแบบ: 43.20 / 44 / +43', evidence: ['CALCULATED', 'OWNER_TESTED'],
    scene: { type: 'times', spell: 'execute', cast: '05:00', pyt: true, stacks: 8, special: 'execute-lethal', displayObserved: true } },
   { t: 20, d: 10, say: 'อะไรเวิลนับตั้งแต่กดร่าย กดห้านาที ยกเลิกพร้อมห้าสี่สิบห้า ไปถึงพร้อมหกสิบห้า',
    note: 'นับจากตอนกด: ยกเลิก 05:45 · ไปถึง 06:15 · มีตรา * สมมติฐาน', evidence: ['OWNER_TESTED', 'HYPOTHESIS'], scene: { type: 'compare', items: [
     { label: 'ไปถึงปกติ', spell: 'arrival', cast: '05:00' }, { label: 'ยกเลิก', spell: 'arrival', cast: '05:00', special: 'arrival-cancelled' },
     { label: 'ยกเลิก PYT 0', spell: 'arrival', cast: '05:00', pyt: true, stacks: 0, special: 'arrival-cancelled' } ] } }
  ] },

 { id: 'V07', seconds: 90, th: 'ตรา Pull Yourself Together', en: 'PYT', goalTh: 'แยกไม่มีตรา ศูนย์สแต็ก และเต็มสแต็ก',
  beats: [
   { t: 0, d: 15, say: 'ตรา Pull Yourself Together ลดคูลดาวน์คาถาสิบสองเปอร์เซ็นต์ตั้งแต่เริ่ม และเพิ่มอีกหนึ่งต่อคิลหรือแอสซิสต์ สูงสุดแปดครั้ง',
    note: 'สูตร 12% + 1% × (K+A) สูงสุด 20%', scene: { type: 'kda', k: 0, d: 0, a: 0 } },
   { t: 15, d: 20, say: 'ฟลิกเกอร์ที่กดตอนสองนาที ไม่มีตรากลับสี่นาที มีตราแต่ยังไม่มีสแต็กเหลือร้อยห้าจุดหก ถ้าเต็มแปดสแต็กเหลือเก้าสิบหก',
    note: 'สามแถว: ไม่มีตรา / 0 สแต็ก / 8 สแต็ก', scene: { type: 'compare', items: [
     { label: 'ไม่มี PYT', spell: 'flicker', cast: '02:00' }, { label: 'PYT 0 สแต็ก', spell: 'flicker', cast: '02:00', pyt: true, stacks: 0 },
     { label: 'PYT 8 สแต็ก', spell: 'flicker', cast: '02:00', pyt: true, stacks: 8 } ] } },
   { t: 35, d: 15, say: 'เวลาจริงมีเศษ แต่เวลาคอลเราปัดลง สามสี่สิบห้าจุดหก คอลว่าสามสี่สิบห้า แล้วรู้ไว้ว่าของจริงช้ากว่าเศษนิดเดียว',
    note: 'คอลกับเวลาจริงวางคู่กัน', scene: { type: 'calc', spell: 'flicker', cast: '02:00', pyt: true, stacks: 0 } },
   { t: 50, d: 20, say: 'ลองครับ ฟลิกเกอร์มีตรา ศูนย์สแต็ก กดตอนสองนาทีสามสิบสี่ คอลว่าอะไร',
    note: 'หยุดรอคำตอบ', scene: { type: 'clock', time: '02:34', spell: 'flicker', hl: 'sec' },
    ask: { kind: 'time', at: 3, spell: 'flicker', cast: '02:34', pyt: true, stacks: 0, expect: '04:19',
     explainTh: '120 ลด 12% เหลือ 105.60 วินาที พร้อมจริง 04:19.60 คอลปัดลงเป็น 04:19' } },
   { t: 70, d: 15, say: 'อีกข้อครับ เขาตายสี่ครั้ง ไม่มีคิล ไม่มีแอสซิสต์ แต่ใส่ตรา ลดกี่เปอร์เซ็นต์',
    note: 'K/D/A 0/4/0', scene: { type: 'kda', k: 0, d: 4, a: 0 },
    ask: { kind: 'choice', at: 3, promptTh: 'มี PYT, K/D/A 0/4/0 ลดคูลดาวน์กี่ %', options: ['0%', '12%', '16%', '20%'], answer: 1,
     explainTh: 'การตายไม่เพิ่มสแต็ก มีตราจึงได้ 12% ตั้งต้นเท่านั้น' } },
   { t: 85, d: 5, say: 'ตายเยอะไม่ได้ลดคูลดาวน์นะครับ อันนี้ยืนยันได้',
    note: 'ปิดบท (มุกเบา ๆ)', scene: { type: 'title', kicker: 'V07', title: '12% + 1 ต่อ K หรือ A', sub: 'สูงสุด 20%' } }
  ] },

 { id: 'V08A', seconds: 45, th: 'อ่าน K/D/A เป็นสแต็ก', en: 'Read K/D/A', goalTh: 'นับแค่ K กับ A',
  beats: [
   { t: 0, d: 12, say: 'สกอร์บอร์ดเขียนสามหกสี่ คือคิลสาม ตายหก แอสซิสต์สี่ นับแค่คิลกับแอสซิสต์ครับ',
    note: 'ขีดฆ่าเลข D', scene: { type: 'kda', k: 3, d: 6, a: 4 } },
   { t: 12, d: 13, say: 'สามบวกสี่ได้เจ็ดสแต็ก สิบสองบวกเจ็ด ลดสิบเก้าเปอร์เซ็นต์',
    note: 'สมการโผล่ทีละขั้น', scene: { type: 'kda', k: 3, d: 6, a: 4, showCalc: true } },
   { t: 25, d: 15, say: 'ลองครับ ห้าสองหก ลดกี่เปอร์เซ็นต์',
    note: 'หยุดรอเลือก', scene: { type: 'kda', k: 5, d: 2, a: 6 },
    ask: { kind: 'choice', at: 3, promptTh: 'มี PYT, K/D/A 5/2/6 ลดคูลดาวน์กี่ %', options: ['23%', '20%', '17%', '12%'], answer: 1,
     explainTh: '5 + 6 = 11 แต่สูงสุดนับแค่ 8 จึงได้ 12% + 8% = 20%' } },
   { t: 40, d: 5, say: 'เกินแปดแล้วก็หยุดที่ยี่สิบครับ',
    note: 'ปิดบท', scene: { type: 'title', kicker: 'V08A', title: 'K + A สูงสุด 8', sub: '12% → 20%' } }
  ] },

 { id: 'V08B', seconds: 90, th: 'ทางลัดเวลาเมื่อมี PYT', en: 'Core shortcuts', goalTh: 'จำ 105 · 79 · 30 สำหรับคอล',
  beats: [
   { t: 0, d: 15, say: 'มีตรา ศูนย์สแต็ก จำแค่สามเลขสำหรับคาถาหลัก ร้อยห้า เจ็ดสิบเก้า และสามสิบ',
    note: 'ตาราง คอลัมน์ 0 สแต็กสว่าง', scene: { type: 'table', focusCol: 0, focusRows: [120, 90, 35] } },
   { t: 15, d: 15, say: 'ฟลิกเกอร์ร้อยห้าวินาที คือหนึ่งนาทีสี่สิบห้า',
    note: 'คำนวณ', scene: { type: 'calc', spell: 'flicker', cast: '04:00', pyt: true, stacks: 0 } },
   { t: 30, d: 15, say: 'เพียวริไฟเจ็ดสิบเก้าวินาที คือหนึ่งนาทีสิบเก้า',
    note: 'คำนวณ', scene: { type: 'calc', spell: 'purify', cast: '04:00', pyt: true, stacks: 0 } },
   { t: 45, d: 10, say: 'เรทริเหลือสามสิบพอดีสำหรับคอล',
    note: 'คำนวณ', scene: { type: 'calc', spell: 'retribution', cast: '04:00', pyt: true, stacks: 0 } },
   { t: 55, d: 20, say: 'ลองครับ เพียวริไฟมีตรา ศูนย์สแต็ก กดตอนสามนาทีพอดี คอลว่าอะไร',
    note: 'หยุดรอคำตอบ', scene: { type: 'clock', time: '03:00', spell: 'purify', hl: 'sec' },
    ask: { kind: 'time', at: 3, spell: 'purify', cast: '03:00', pyt: true, stacks: 0, expect: '04:19',
     explainTh: '03:00 + 79 วินาที = 04:19 (ของจริง 79.20 วินาที พร้อม 04:19.20)' } },
   { t: 75, d: 15, say: 'แยกเวลาสามแบบ เวลาที่คำนวณได้มีเศษ ตัวเลขในเกมน่าจะปัดขึ้น ส่วนคอลเราปัดลง ใช้กับเวลากดวินาทีเต็มครับ',
    note: 'เวลาสามแบบของเพียวริไฟ PYT 0: 79.20 / 80 / +79', evidence: ['CALCULATED', 'HYPOTHESIS', 'CONVENTION'],
    scene: { type: 'times', spell: 'purify', cast: '03:00', pyt: true, stacks: 0 } }
  ] },

 { id: 'V08C', seconds: 60, th: 'ดู K/D/A ตอนกด แล้วคำนวณสแต็ก', en: 'Unknown window', goalTh: 'ใช้ Kill + Assist ตอนกด ประเมินเป็นช่วงเมื่อข้อมูลไม่ครบ',
  beats: [
   { t: 0, d: 15, say: 'เปิดสกอร์บอร์ดตอนเขากดคาถา ถ้ามีตรา ให้นับคิลบวกแอสซิสต์ สูงสุดแปดสแต็ก คิลสาม แอสซิสต์สี่ ก็เจ็ดสแต็กครับ',
    note: 'Flicker เวลา 5:00 มี PYT และ K/D/A 3/6/4 ตอนกด', scene: { type: 'window', scoreboard: [3,6,4], spell: 'flicker', cast: '05:00', pyt: true } },
   { t: 15, d: 15, say: 'ถ้าเปิดดูทีหลังแล้วแยกไม่ได้ว่าคิลหรือแอสซิสต์เกิดตอนไหน ให้ประเมินเป็นช่วง ก่อนแถบเหลืองยังไม่พร้อม ในแถบเหลืองอาจพร้อมแล้ว',
    note: 'สามโซนสี + ข้อความ', scene: { type: 'window', spell: 'flicker', cast: '05:00', pyt: true, zones: true } },
   { t: 30, d: 20, say: 'ถ้าพลาดสกอร์ตอนเขากดฟลิกเกอร์ตอนห้านาที รู้แค่ว่ามีตรา ตอนหกนาทีสี่สิบเขาพร้อมหรือยังครับ',
    note: 'หยุดรอเลือก', scene: { type: 'window', spell: 'flicker', cast: '05:00', pyt: true, now: '06:40' },
    ask: { kind: 'choice', at: 4, promptTh: 'มี PYT แต่ไม่ได้ดู K/D/A ตอนกด 5:00 ตอนนี้ 6:40', options: ['ยังไม่พร้อมแน่นอน', 'อาจพร้อมแล้ว', 'พร้อมแน่นอน'], answer: 1,
     explainTh: 'ไม่มีสกอร์ตอนกด จึงประเมินที่ 0–8 สแต็ก เวลาพร้อม 6:36 ถึง 6:45.60 ตอน 6:40 จึงอาจพร้อมแล้ว' } },
   { t: 50, d: 10, say: 'ถ้าไม่รู้แม้แต่ว่าใส่ตราไหม ช่วงจะกว้างถึงร้อยยี่สิบวินาที คอลให้ทีมเป็นช่วงครับ อย่าเดา',
    note: 'แถบช่วงกว้าง 96–120', scene: { type: 'window', spell: 'flicker', cast: '05:00', pyt: null } }
  ] },

 { id: 'V09', seconds: 90, th: 'Snapshot เวลาที่ล็อกตอนกด', en: 'Snapshot', goalTh: 'แอสซิสต์ใหม่มีผลกับการกดครั้งถัดไปเท่านั้น',
  beats: [
   { t: 0, d: 15, say: 'Snapshot คือคูลดาวน์ถูกล็อกตอนกด Rada ทดสอบในเกมยืนยันแล้ว แต่ไม่ใช่ข้อมูลทางการจากผู้พัฒนาเกมครับ',
    note: 'ป้าย “Rada ทดสอบในเกม”', evidence: ['OWNER_TESTED'], scene: { type: 'title', kicker: 'V09', title: 'ล็อกตอนกด', sub: 'Snapshot · Rada ทดสอบในเกมแล้ว' } },
   { t: 15, d: 25, say: 'ห้าสามสิบสี่ เขากดฟลิกเกอร์ มีตรา ศูนย์สแต็ก คอลเจ็ดสิบเก้า หกนาทีเขาได้แอสซิสต์ แต่ฟลิกที่เดินอยู่ไม่เปลี่ยน ยังพร้อมเจ็ดสิบเก้าจุดหกเหมือนเดิม',
    note: 'เส้นเวลาเล่นตามเหตุการณ์ ปักหมุดเวลาเดิม', scene: { type: 'replay', hidePinned: false } },
   { t: 40, d: 20, say: 'ทดสอบครับ หลังแอสซิสต์ ฟลิกลูกแรกพร้อมจริงเวลาไหน ตอบเป็นเศษวินาที',
    note: 'หยุดรอคำตอบแบบละเอียด', scene: { type: 'replay', hidePinned: true, upTo: 2 },
    ask: { kind: 'time', at: 4, spell: 'flicker', cast: '05:34', pyt: true, stacks: 0, precision: 'centisecond', expect: '07:19.60', noRetry: true,
     explainTh: 'ล็อกไว้ตอนกด 0 สแต็ก: 105.60 วินาที จึงพร้อม 07:19.60 แอสซิสต์ไม่ย้อนมาเปลี่ยน' } },
   { t: 60, d: 15, say: 'ดูอีกรอบโดยซ่อนคำตอบ เจ็ดสิบเก้าตรงยังไม่พร้อม เหลืออีกศูนย์จุดหกวินาที',
    note: 'เล่นซ้ำ ซ่อนหมุด', scene: { type: 'replay', hidePinned: true } },
   { t: 75, d: 15, say: 'เจ็ดยี่สิบ เขากดใหม่ ตอนนี้มีหนึ่งสแต็กแล้ว พร้อมจริงเวลาไหนครับ',
    note: 'หยุดรอเลือก', scene: { type: 'replay', hidePinned: false, upTo: 4 },
    ask: { kind: 'choice', at: 3, promptTh: 'กดใหม่ 07:20 มี PYT 1 สแต็ก พร้อมจริงเมื่อไร', options: ['09:05.60', '09:04.40', '09:20.00', '09:03.20'], answer: 1,
     explainTh: 'ครั้งใหม่ใช้ 1 สแต็ก: 120 × 87% = 104.40 วินาที 07:20 + 104.40 = 09:04.40' } }
  ] },

 { id: 'V10', seconds: 60, th: 'สถานการณ์จริงในเกม', en: 'Match', goalTh: 'ติดตามสองคน ตัดสินใจ และคอลสั้น ๆ',
  beats: [
   { t: 0, d: 15, say: 'สถานการณ์สมมติครับ ป่าศัตรูกดเรทริตอนสิบนาทีห้าวินาที เมจกลางกดฟลิกตอนเก้าสามสิบ มีตราสองสแต็ก',
    note: 'สองตัวติดตาม + เป้าหมายสมมติ 10:30', scene: { type: 'match', reveal: false } },
   { t: 15, d: 15, say: 'เรทริพร้อมสิบสี่สิบ ฟลิกกลางพร้อมสิบเอ็ดสิบสามจุดสอง',
    note: 'ผลสองแถว', scene: { type: 'match', reveal: true } },
   { t: 30, d: 15, say: 'ทีมอยากตีเต่าตอนสิบนาทีสามสิบ เรทริของเขาพร้อมไหมครับ',
    note: 'หยุดรอเลือก', scene: { type: 'match', reveal: true, now: '10:30' },
    ask: { kind: 'choice', at: 3, promptTh: 'ตีเต่า 10:30 เรทริศัตรู (กด 10:05) พร้อมไหม', options: ['พร้อมแล้ว อย่าตี', 'ยังไม่พร้อม ตีได้'], answer: 1,
     explainTh: 'เรทริพร้อม 10:40 ตอน 10:30 ยังขาด 10 วินาที ตีได้ แต่ต้องจบก่อน 10:40' } },
   { t: 45, d: 15, say: 'คอลสั้น ๆ พอครับ เรทริสิบสี่สิบ ฟลิกกลางสิบเอ็ดสิบสาม ตีเต่าเลย',
    note: 'กล่องคอลทีม', scene: { type: 'call', text: '“เรทริ 10:40 · ฟลิกกลาง 11:13 · ตีเต่าเลย”' } }
  ] }
 ];

 L.forEach(function(l){ l.beats.forEach(Object.freeze); Object.freeze(l.beats); Object.freeze(l); });
 NS.lessons = Object.freeze({ CONTENT_VERSION: CONTENT_VERSION, list: Object.freeze(L),
  get: function(id){ for(var i = 0; i < L.length; i++) if(L[i].id === id) return L[i]; return null; },
  // Scenario used by V10 (all times are hypothetical, for practice only).
  MATCH: Object.freeze({ objective: '10:30', objectiveTh: 'เต่า (สมมติ)', trackers: Object.freeze([
   Object.freeze({ who: 'ป่าศัตรู', spell: 'retribution', cast: '10:05', pyt: false }),
   Object.freeze({ who: 'เมจกลาง', spell: 'flicker', cast: '09:30', pyt: true, stacks: 2 }) ]) }),
  REPLAY: Object.freeze({ owner: 'E1', cast1: '05:34', assist: '06:00', check: '07:19', recast: '07:20' })
 });
})(window);
