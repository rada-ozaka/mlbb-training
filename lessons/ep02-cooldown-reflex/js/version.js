/* Radalibar EP.02 · versions. Each part has its own version so later rounds can change one without the others. */
(function(g){
 'use strict';
 var NS = g.RLB_EP02 = g.RLB_EP02 || {};
 NS.VERSION = Object.freeze({
  site: 'V2.0.0',                    // hub/site package: official release (from V2.0.0-rc3; rc1 18 Dec, rc2 20 Dec, rc3 21 Dec 2026)
  lesson: 'EP.02 V2.0.0 (Lesson + Study + Training hub + Challenges + Statistics)',         // this page (round 01: shell only, nothing scored)
  content: 'lessons-1.1.1',          // js/data-lessons.js (14 lessons, 930 s)
  rules: 'clock-1.2.0',              // clock rules (js/clock.js) incl. scored eligibility
  generator: 'gen-1.1.0',            // question generator (js/questions.js) for R01–R07, C01–C09: ranked H01–H03, H04/H05 plan-1.0.0, old codes
  generator2: 'gen-2.0.0',           // ROUND 08b: Training hub, lessons, mastery, final, warm-up (K/D/A, names, dynamic R04, R06 stages)
  match: 'match-1.0.0',              // ROUND 07: M01–M08, S01–S08 (js/questions-match.js)
  plan: 'plan-2.0.0',                // ROUND 08c: new H04/H05 challenges (gen-2.0.0); plan-1.0.0 links/results replay read-only (js/match.js)
  final: 'final-1.1.0',              // 10.3 final examination (js/challenge.js); 08b replaced retired drills, final-1.0.0 bests kept as legacy
  names: 'names-1.0.0',              // ROUND 07: flavor names and EP.01 cue codes (js/data-names.js)
  storage: 2,                        // 1 = localStorage radalibar.ep02.* only · 2 = + IndexedDB radalibar-ep02 (round 06)
  profile: '2026-12-16',             // owner's spell data profile (dated, not live patch)
  data: 'spells-1.2.0',              // js/data-spells.js
  media: 'media-1.2.0',              // js/media.js (icons approved for scoring by Rada)
  scoring: 'score-1.1.0',            // js/challenge.js (section 08 scoring, ranks, H01–H05, S04 ceiling)
  progress: 'prog-1.2.0',            // js/progress.js (IndexedDB radalibar-ep02 schema 1, backup format 1; 06b limits; 07: kinds friend/daily, keys challenges/final)
 });
})(window);
