# Radalibar — TACTICAL TRAINING CENTER

*Don't just play. Train to compete.*

Version **V2.0.0** (EP.01 V1.3.1 unchanged + EP.02 Cooldown Reflex) · Developer: Rada_Ozaka · Contact: rada.ozaka@gmail.com

Independent fan-made educational project. Not affiliated with or endorsed by Moonton, Mobile Legends: Bang Bang, or MPL.
The callout system in these lessons is a custom team system, not an official standard.
© 2026 Rada_Ozaka. All rights reserved. Copyright applies to original project content, code and designs, subject to third-party rights and licenses (see `THIRD_PARTY_NOTICES.txt`).

Live site (URL unchanged): **https://rada-ozaka.github.io/mlbb-training/**

> **V2.0.0** is the official release. Release notes, test report, checksums and the Thai GitHub Pages update and rollback guides are delivered next to the website ZIP (not inside it).

> **Thai narration is NOT included in V1.3.** `assets/audio/ep01-narration.mp3` must still be recorded and added (see "Adding the Thai narration"). Until then the lesson uses the browser's Thai voice when available, otherwise Thai subtitles only.

## What is inside

```
index.html                               Lesson hub (the home page)
lessons/ep01-bush-callouts/index.html    EP.01 Bush Callout System (V1.3): Video, Study Map, Training, Statistics
lessons/ep02-cooldown-reflex/index.html  EP.02 Cooldown Reflex (V2.0.0): Lesson, Study, Training hub (Quick Start, Recognition, Time Reflex, Memory, Hard Mode; Challenges H01–H05 + fun; Mastery), Statistics & Backup (match practice, friend/daily challenges, final exam, sharing with public links and QR result cards)
lessons/ep02-flicker-tracking/index.html Old EP.02 address: redirects to ep02-cooldown-reflex
assets/brand/rada-libar-logo.png         Approved transparent full logo
assets/brand/rada-libar-icon.png         Transparent symbol-only logo
assets/brand/favicon.png                 Browser tab icon
assets/audio/background.mp3              Original background music loop (32 s)
assets/audio/effects/*.mp3               Original sound effects: scene, marker, tick, correct, wrong
assets/audio/ep01-narration.mp3          NOT INCLUDED: Thai narration, add it after recording
assets/audio/AUDIO-LICENSE.txt           Where the audio came from and how it may be used
docs/ep01-narration-script.md            Thai narration script by scene, with timestamps
docs/ep01-narration-cues.srt             Same lines as subtitles (for video editors)
docs/ep01-narration-audacity-labels.txt  Same lines as Audacity labels (for placing recordings)
.nojekyll                                Tells GitHub Pages to serve files as they are
THIRD_PARTY_NOTICES.txt                  Licenses of the bundled libraries
README.md                                This file
CHANGELOG.md                             Version history V1.0 → V2.0.0
```

- No build step. These are the final production files.
- Each lesson is one self-contained `index.html`. React and htm are bundled inside it, so it needs no CDN, no backend, no Claude and no paid API.
- Every link is a relative path, so the site works under `/mlbb-training/` and also from any other folder.
- Personal statistics (answers, accuracy, streaks, 9 Speed Challenge bests, recent sessions, last chosen settings) are stored only in the visitor's browser with `localStorage` (key `radalibar.ep01.stats`). Older V1.0–V1.2 records are imported automatically, and saved LM1/RM1 entries are renamed to LM/RM without losing scores.
- Fonts load from Google Fonts. Offline, the pages fall back to system fonts and keep working.
- Audio (V1.2): narration plays from `assets/audio/ep01-narration.mp3` when that file exists. If it is missing, the lesson falls back to the browser's Thai speech voice when the device has one, and otherwise plays with Thai subtitles only. Music and sound effects load from `assets/audio/`. No sound starts before the visitor presses a button.

## Deploy to GitHub Pages (step by step, no command line needed)

1. **Unzip** `radalibar-training-v1.3.1.zip` on your computer. Open the unzipped folder. You should see `index.html`, the `lessons` folder, `README.md` and `THIRD_PARTY_NOTICES.txt`.
2. **Sign in** at https://github.com as `rada-ozaka`.
3. **Create the repository** (skip if it already exists): click **+** (top right) → **New repository**.
   - Repository name: `mlbb-training`
   - Visibility: **Public** (GitHub Pages on a free account needs a public repository)
   - Leave "Add a README" unticked → **Create repository**.
4. **Upload the files**: on the new repository page click **uploading an existing file** (or **Add file → Upload files**).
   - Drag **everything inside** the unzipped folder into the browser window: `index.html`, the whole `lessons` folder, `README.md`, `THIRD_PARTY_NOTICES.txt`.
   - Important: drag the *contents*, not the outer folder. `index.html` must end up at the top level of the repository.
   - The hidden `.nojekyll` file may not be visible on your computer. That is fine; the site works without it. To add it anyway, use **Add file → Create new file**, name it `.nojekyll`, leave it empty and commit.
   - Scroll down and click **Commit changes**.
5. **Turn on Pages**: in the repository go to **Settings → Pages**.
   - Source: **Deploy from a branch**
   - Branch: **main**, folder: **/ (root)** → **Save**.
6. **Wait 1–2 minutes**, then refresh the Pages settings page. It shows "Your site is live at https://rada-ozaka.github.io/mlbb-training/". Open it.
7. **Check** on your phone and computer: the hub opens, EP.01 plays, and the training modes work.

### Command line alternative

```bash
cd mlbb-training            # the unzipped folder
git init -b main
git add -A
git commit -m "Deploy Radalibar V1.3"
git remote add origin https://github.com/rada-ozaka/mlbb-training.git
git push -u origin main
```
Then do step 5.

### Updating later

Upload the changed file again with **Add file → Upload files** (same name, same folder) and commit. The site refreshes within a minute or two. If you still see the old version, hard-refresh (Ctrl+F5, or Cmd+Shift+R on Mac).

## V1.3.1 update: branding only (existing repository)

Keep the existing GitHub Pages URL and repository. Upload (with their folder paths) only these files from the new ZIP:
- Replace `index.html`
- Replace `lessons/ep01-bush-callouts/index.html`
- Replace `lessons/ep02-flicker-tracking/index.html`
- Add the new `assets/brand/` folder with its three PNGs
- Replace `README.md` and `CHANGELOG.md` (optional documentation).

Do not delete other files or audio already uploaded to the live repository. In particular, retain `assets/audio/ep01-narration.mp3` if you have added it. A new repository or new GitHub Pages setup is not needed. Commit, wait for Pages deployment, then refresh and check the three pages.

## V1.3 update: files to add, replace or keep in your existing repository

Easiest: drag **all contents** of the unzipped folder into **Add file → Upload files** and commit. GitHub replaces files with the same name and adds the new ones. Nothing has to be deleted.

| Action | File | Why |
|---|---|---|
| Replace | `index.html` | Radalibar hub, footer, favicon, EP.01 · V1.3 card |
| Replace | `lessons/ep01-bush-callouts/index.html` | All V1.3 changes (stability, Study Map, Statistics, result card, LM/RM rename, branding) |
| Replace | `lessons/ep02-flicker-tracking/index.html` | Radalibar branding + footer (still a placeholder) |
| Replace | `README.md` | This file |
| Replace | `docs/ep01-narration-script.md`, `docs/ep01-narration-cues.srt`, `docs/ep01-narration-audacity-labels.txt` | LM/RM wording and pronunciation |
| Replace | `assets/audio/AUDIO-LICENSE.txt` | Branding text only |
| Add | `CHANGELOG.md` | Version history |
| Keep | `assets/audio/background.mp3`, `assets/audio/effects/*.mp3` | Unchanged since V1.2 |
| Keep | `.nojekyll`, `THIRD_PARTY_NOTICES.txt` | Unchanged |
| Add later | `assets/audio/ep01-narration.mp3` | Not included: record it from the script |

The repository name and the URL stay the same: `rada-ozaka/mlbb-training` → https://rada-ozaka.github.io/mlbb-training/

## EP.01 tabs (V1.3)

- **วิดีโอ · Video**: the 2-minute lesson with player controls, subtitles, audio settings and presentation mode.
- **ศึกษาแผนที่ · Study Map**: filters ALL 36 / A6 / B5 / C5 / D6 / L5 / R5 / LM2 / RM2, highlighted zone with its codes, names and mirror partners, zoom (buttons, wheel, pinch), drag to pan, reset, label toggle, fullscreen and map image download (PNG).
- **ฝึกจำ · Training**: Point → Code, Code → Point, Mirror, and Speed Challenge (3 question types × 2/3/5 s × 10 questions). The question and timer sit above the map. After a Speed run a result card can be shared, downloaded as a 1080×1080 PNG or copied as text.
- **สถิติ · Statistics**: totals, accuracy, streaks, average response time, the 3×3 Speed bests table, results by mode, recent sessions, most-missed positions, and a reset with confirmation.

Each tab has its own address (`#video`, `#study`, `#train`, `#stats`), so you can link directly to it.

## Adding the Thai narration

1. Record from `docs/ep01-narration-script.md`: one MP3 file, 2:01 long, where second 0 is the start of the video. The script lists when each line starts.
2. Test it before uploading: open EP.01 → settings (sliders icon) → **เลือกไฟล์ MP3 / WAV** → play. It syncs to the video right away.
3. Name it exactly `ep01-narration.mp3` and upload it to `assets/audio/`.
4. Reload the site. Settings show "ไฟล์ ep01-narration.mp3: พร้อม", and narration plays in sync with play, pause, seek, restart and every playback speed.

Volumes (narration 100%, music 15%, effects 40%) and their mute buttons are in the same settings panel and are remembered per browser. On iPhone and iPad the system does not let a web page change narration volume, so only its mute button works there.

## Adding a new lesson (for example EP.02 Flicker Tracking)

1. Put the lesson's single `index.html` in `lessons/ep02-flicker-tracking/` (replacing the placeholder).
2. Inside the lesson, link back to the hub with `href="../../"`.
3. Use your own `localStorage` key prefix per episode (EP.01 uses `radalibar.ep01.`), so statistics never mix between lessons.
4. Copy the Radalibar footer block (marked with a comment in the EP.02 placeholder) so every page carries the same credits.
5. On the hub (`index.html`), remove `soon` from the EP.02 card's `class` and update its text. For a new episode, copy a card and change its `href` to `lessons/<folder>/`.

## Troubleshooting

- **404 page**: wait a few minutes after enabling Pages, and check `index.html` is at the top level of the repository, not inside another folder.
- **Blank page or missing map**: make sure you uploaded the files unchanged and hard-refresh. V1.3 shows a “ลองใหม่” (retry) panel instead of a blank screen if one part fails; press it to reopen that part without reloading. Open the browser console (F12) to see the error.
- **No narration**: `assets/audio/ep01-narration.mp3` is not uploaded yet (settings show "ยังไม่มีไฟล์"). Until then the lesson uses a Thai browser voice if the device has one, or subtitles only. Check the file name is exactly `ep01-narration.mp3` (lowercase) in `assets/audio/`.
- **No music or effects**: check `assets/audio/background.mp3` and `assets/audio/effects/` were uploaded, then press play once (browsers only allow sound after a tap or click).
- **Statistics disappeared**: they live in that one browser. Private/incognito windows and clearing site data remove them.

## Keyboard shortcuts (EP.01 video)

Space play/pause · ← → seek 5 s · N / B next / previous scene · C subtitles · M sound · P presentation mode (for screen recording) · F fullscreen · Esc exit presentation mode
