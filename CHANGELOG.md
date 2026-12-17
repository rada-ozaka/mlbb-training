# Changelog — Radalibar · EP.01 Bush Callout System

## V1.3.1 — Brand Refresh (2026-12-17)

- Added the approved Rada Libar open-book/game-controller logo as transparent PNG, with a symbol-only web icon and a high-contrast favicon.
- Replaced the old R badge on the hub, both lesson pages, shared footers, result cards and map PNG exports. Existing site name and game theme are unchanged.
- Removed duplicate "By Rada_Ozaka" from page intro and Tactical Training Center labels. Kept "Designed & Developed by Rada_Ozaka" and existing copyright/contact details in the footer.
- Lesson mechanics, maps, audio, statistics, saved browser data and URLs remain V1.3.

## V1.3 — Stability & User Experience Update (2026-12-17)

**Naming**
- Callout rename: LM1 → **LM**, RM1 → **RM** (LM2 and RM2 unchanged). Mirror pairs: LM ↔ RM, LM2 ↔ RM2. Applied to markers, video, subtitles, narration script, pronunciation (แอล เอ็ม / แอล เอ็ม สอง / อาร์ เอ็ม / อาร์ เอ็ม สอง), Study Map, all training modes, statistics, result cards and docs.
- Coordinates, geometry, other zone numbering and the total of 36 positions are unchanged.
- Saved records containing LM1/RM1 are migrated to LM/RM on first load, keeping all scores.

**Branding**
- Site renamed **Radalibar — TACTICAL TRAINING CENTER**, By Rada_Ozaka, tagline “Don't just play. Train to compete.”
- Original “R” monogram favicon and logo, branded headers, tab titles, result cards.
- Official footer on the hub and every lesson page, with a clickable mailto contact.

**Stability fixes (root causes found by reproduction on V1.2)**
- *Map sometimes missing*: the map size came from a ResizeObserver attached once to the first map container. After switching tabs the container was replaced, the observer kept watching the removed element, reported 0×0, and the map was not rendered. V1.3 sizes the map with CSS (`aspect-ratio` + container queries) and always renders it; a JS fallback re-attaches to the current container, listens to resize, rotation and `pageshow`, and ignores zero readings.
- *Training screen sometimes blank*: switching from Code → Point to Point → Code or Mirror rendered the new mode with the previous question (which had no answer choices) for one render, which threw and unmounted the whole app. V1.3 stores mode and question as one atomic state, validates every question (including that a mirror partner exists) and regenerates invalid ones.
- Error boundaries around each tab show a Thai “ลองใหม่” recovery panel instead of a blank page (no automatic reload).
- All timers, animation frames and listeners are cleaned up; audio errors never affect rendering; the video pauses when the page is hidden and restores correctly from the back/forward cache.
- The video now shows the map with a play button before the first play (previously the first frame was an intentionally dark fade-in that could look like a missing map).

**Features**
- Zone letters A–D are bolder, with a dark outline; active zones near full opacity, inactive ones dimmer but visible.
- New **Study Map** tab (filters, highlight, list with names and partners, zoom/pan/reset, labels, fullscreen, PNG download).
- Training layout reordered for mobile: question number + mode → question → timer → map → answers → feedback. Settings collapse during a Speed run, with restart and exit buttons.
- New **Statistics** tab with totals, streaks, average response time, 9 Speed bests (ranked by correct answers, then faster average), by-mode results, recent sessions, most-missed positions and reset with confirmation.
- Shareable **result card** after Speed Challenge: native share (with image where supported), 1080×1080 PNG download, copy as text; each has a fallback.

**Not included**
- High-quality Thai narration MP3 (`assets/audio/ep01-narration.mp3`). It must be recorded externally from `docs/ep01-narration-script.md`.

## V1.2 (2026-12-16)
- Audio engine: narration MP3 as primary source, Web Speech fallback, subtitles-only last resort; original synthesized background music and sound effects; per-channel volume and mute; timestamped narration script, SRT and Audacity labels.

## V1.1 (2026-12-16)
- Speed Challenge question types (Point → Code, Code → Point, Mixed 5+5), no repeated locations per run, separate personal bests per type × time, remembered last choice.
- GitHub Pages export with a lesson hub and EP.02 placeholder.

## V1.0 (2026-12-16)
- Interactive 2-minute EP.01 lesson (8 scenes, Thai subtitles, 36 callout positions, 3 rules) with four training modes.
