# MLBB Tactical Training

Unofficial fan-made training project for Mobile Legends: Bang Bang team communication.
Not affiliated with or endorsed by Moonton, Mobile Legends: Bang Bang or MPL.
The callout system in these lessons is a custom team system, not an official standard.

Live site (after you deploy): **https://rada-ozaka.github.io/mlbb-training/**

## What is inside

```
index.html                               Lesson hub (the home page)
lessons/ep01-bush-callouts/index.html    EP.01 Remember 36 Bushes with 3 Simple Rules (V1.2)
lessons/ep02-flicker-tracking/index.html EP.02 Flicker Tracking (placeholder)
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
```

- No build step. These are the final production files.
- Each lesson is one self-contained `index.html`. React and htm are bundled inside it, so it needs no CDN, no backend, no Claude and no paid API.
- Every link is a relative path, so the site works under `/mlbb-training/` and also from any other folder.
- Personal statistics (Speed Challenge bests, last chosen question type and time) are stored only in the visitor's browser with `localStorage`.
- Fonts load from Google Fonts. Offline, the pages fall back to system fonts and keep working.
- Audio (V1.2): narration plays from `assets/audio/ep01-narration.mp3` when that file exists. If it is missing, the lesson falls back to the browser's Thai speech voice when the device has one, and otherwise plays with Thai subtitles only. Music and sound effects load from `assets/audio/`. No sound starts before the visitor presses a button.

## Deploy to GitHub Pages (step by step, no command line needed)

1. **Unzip** `mlbb-training.zip` on your computer. Open the unzipped folder. You should see `index.html`, the `lessons` folder, `README.md` and `THIRD_PARTY_NOTICES.txt`.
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
git commit -m "Deploy MLBB Tactical Training"
git remote add origin https://github.com/rada-ozaka/mlbb-training.git
git push -u origin main
```
Then do step 5.

### Updating later

Upload the changed file again with **Add file → Upload files** (same name, same folder) and commit. The site refreshes within a minute or two. If you still see the old version, hard-refresh (Ctrl+F5, or Cmd+Shift+R on Mac).

## V1.2 update: files to add or replace in your existing repository

Upload these with **Add file → Upload files**, keeping the same folders. You can drag the whole unzipped folder contents again: GitHub replaces files with the same name and adds the new ones.

| Action | File |
|---|---|
| Replace | `index.html` (hub, version label) |
| Replace | `lessons/ep01-bush-callouts/index.html` |
| Replace | `README.md` |
| Add | `assets/audio/background.mp3` |
| Add | `assets/audio/effects/scene.mp3`, `marker.mp3`, `tick.mp3`, `correct.mp3`, `wrong.mp3` |
| Add | `assets/audio/AUDIO-LICENSE.txt` |
| Add | `docs/ep01-narration-script.md`, `docs/ep01-narration-cues.srt`, `docs/ep01-narration-audacity-labels.txt` |
| Add later | `assets/audio/ep01-narration.mp3` (after you record it) |
| Keep | `lessons/ep02-flicker-tracking/index.html`, `.nojekyll`, `THIRD_PARTY_NOTICES.txt` |

To upload into a folder that does not exist yet (`assets/audio/effects`), drag the folder itself from your computer into the upload page; GitHub creates the folders for you.

## Adding the Thai narration

1. Record from `docs/ep01-narration-script.md`: one MP3 file, 2:01 long, where second 0 is the start of the video. The script lists when each line starts.
2. Test it before uploading: open EP.01 → settings (sliders icon) → **เลือกไฟล์ MP3 / WAV** → play. It syncs to the video right away.
3. Name it exactly `ep01-narration.mp3` and upload it to `assets/audio/`.
4. Reload the site. Settings show "ไฟล์ ep01-narration.mp3: พร้อม", and narration plays in sync with play, pause, seek, restart and every playback speed.

Volumes (narration 100%, music 15%, effects 40%) and their mute buttons are in the same settings panel and are remembered per browser. On iPhone and iPad the system does not let a web page change narration volume, so only its mute button works there.

## Adding a new lesson (for example EP.02 Flicker Tracking)

1. Put the lesson's single `index.html` in `lessons/ep02-flicker-tracking/` (replacing the placeholder).
2. Inside the lesson, link back to the hub with `href="../../"`.
3. Use your own `localStorage` key prefix per episode (EP.01 uses `mlbbEp01.`), so statistics never mix between lessons.
4. On the hub (`index.html`), remove `soon` from the EP.02 card's `class` and update its text. For a new episode, copy a card and change its `href` to `lessons/<folder>/`.

## Troubleshooting

- **404 page**: wait a few minutes after enabling Pages, and check `index.html` is at the top level of the repository, not inside another folder.
- **Blank page**: make sure you uploaded the files unchanged. Open the browser console (F12) to see errors.
- **No narration**: `assets/audio/ep01-narration.mp3` is not uploaded yet (settings show "ยังไม่มีไฟล์"). Until then the lesson uses a Thai browser voice if the device has one, or subtitles only. Check the file name is exactly `ep01-narration.mp3` (lowercase) in `assets/audio/`.
- **No music or effects**: check `assets/audio/background.mp3` and `assets/audio/effects/` were uploaded, then press play once (browsers only allow sound after a tap or click).
- **Personal bests disappeared**: they live in that one browser. Private/incognito windows and clearing site data remove them.

## Keyboard shortcuts (EP.01 video)

Space play/pause · ← → seek 5 s · N / B next / previous scene · C subtitles · M sound · P presentation mode (for screen recording) · F fullscreen · Esc exit presentation mode
