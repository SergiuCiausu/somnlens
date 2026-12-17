# Version 6: the nights as a 3D landscape

**Replaced on 17 December 2026.** The mountains were built, but the request was for a person sleeping in different positions. That figure is now in `src/v6/sleep3d.js` (see `README-6.md`), and the mountains' code was removed. A copy is in `backup/6-inainte-de-figura/`. The rest of this file is kept only as a record.

**Status, 17 December 2026:** steps 1 to 4 are built: the landscape is the landing page's hero. Azi keeps its 2D chart, by choice, so step 5 is not built. `3d-test.html` shows the scene alone, including the version made for Azi.

What changed while building, and replaces the text below:
- **Data:** the nights now live in `data/nights/<date>.json`, one value per second, for the whole app. `Core.scene()` reduces them for the landscape in the browser, so `data/nights.json` and `src/seed.mjs` are not needed.
- **Size:** other work brought the page to 1,566 KB, with no room for the landscape. `ui.js` is now packed the way the nights are, and the page is about 918 KB with the landscape included.
- **Choosing an older night** brings it to the front and hides the newer ones.
- **Phones** show the last 7 nights, with wider and lower peaks.
- **Azi:** PLAN-6-GRAFIC.md was built there in the meantime.

## The idea

The mountains on the landing page and in Azi are decoration today. They become the data: **each night is one mountain ridge, and each oxygen drop is a peak.** Same colours and the same sphere behind them, but every peak is a real moment in a night.

| In the scene | Means |
|---|---|
| Left to right | clock time, so 02:00 lines up on every night |
| Back to front | oldest night to newest, up to 14 |
| Height of a peak | how far oxygen fell below that night's usual level |
| Violet ground | lying on the back |
| Pale blue ground | lying on a side |
| Coral peak | a drop the algorithm counted |
| Gap in the ridge, with mist | no signal. It is never filled in |

Peaks go up, although oxygen goes down, because valleys would be hidden behind the ridges in front of them. The caption says it: "Fiecare vârf este o scădere de oxigen."

**Two honesty rules**
- Nights stay separate ridges. One continuous surface would invent values between two nights.
- A real drop lasts about 30 seconds and would look like a needle. Peaks are drawn about 5 minutes wide, but their height and time are exact. The caption says the width is illustrative.

**One risk:** the newest night has fewer peaks (36, against 54 on the first), so the landscape alone looks like an improvement. That is the mistake SomnLens warns about. The violet ground shows why (less time on the back), and in Azi the adjusted 11,4 stays next to it.

## Technology: OGL, not three.js

Measured with the project's own esbuild, using only the parts this scene needs:

| | Adds to the page | Page after (1.39 MB now, limit 1.5 MB) |
|---|---|---|
| three.js | 533 KB | 1.92 MB, over the limit |
| **OGL** | **47 KB** | **about 1.49 MB, with the JSON and the scene's code** |
| WebGL by hand | about 0 | smallest, but camera and geometry code to write and maintain |

OGL is a small WebGL library. The scene is one mesh, one shader and one camera, so three.js's materials, shadows and model loaders would go unused. It is packed into `ui.js` like Recharts, so the result is still one HTML file that works offline.

The margin is thin, about 15 KB. If the page goes over, the first cut is the minute values in the JSON, at one every 2 minutes.

## The JSON

A new file, `data/nights.json`. The build puts it inside the page as `<script type="application/json" id="nights">`, because a double-clicked HTML file isn't allowed to load a separate JSON. The 14 demo nights take 38 KB.

```json
{ "version": 1, "stepSeconds": 60, "nights": [{
  "id": "demo-13",
  "start": "2026-12-15T23:40:00",
  "source": "demo",
  "scored": true,
  "usableHours": 6,
  "usual": 95.9,
  "spo2": [95.5, 95.6, 95.5, 95.6, 95.6, 88.7, null],
  "pos": [[0, 90, "stânga"], [90, 120, "spate"]],
  "drops": [[348, 30, 88.7]]
}] }
```

- `spo2`: the lowest value in each minute, `null` when there is no signal.
- `usual`: the night's median oxygen. Peaks are measured from it.
- `pos`: from minute, to minute, position.
- `drops`: second of the lowest point, length in seconds, lowest value.

**One format, two sources.** A new `Core.scene(night)` produces it.
- **Landing page:** reads the JSON inside the page. Replace the file, run `npm run build`, and the hero shows those nights.
- **Dashboard:** makes the same JSON in the browser from the person's nights, so recorded and imported nights work too.

The JSON feeds only the 3D scene. Rates and comparisons still come from one value per second, which for 14 nights would be about 1.5 MB of oxygen alone. A test checks that the JSON and the app agree on the number of drops and the lowest value of every night.

## Where it goes

### Landing page, hero (`6-somnlens.html`)
- Replaces the painted mountains. Text, buttons and the sphere rising behind the ridges stay.
- The ridges rise once, from back to front, in under a second. Then they tilt slightly with the mouse. Nothing rotates by itself.
- It is an image there: no tooltips or controls competing with the buttons. A short caption explains the peaks.

### Dashboard, Azi
- Replaces both the painted mountains and the white oxygen chart. The title, the 11,4 card and the numbers below stay.
- The selected night is in front, in full colour, with hour labels and its deepest drop written: "86% la 01:33". Earlier nights fade into mist behind it.
- Mouse or finger on a ridge shows date, time, oxygen and position. Choosing another night updates the page. Previous and next buttons do the same from the keyboard.
- Dragging sideways turns the view by up to 20°. Dragging vertically still scrolls the page.
- One night gives one ridge. With no nights, the painted mountains stay.

Exact reading stays in *Noaptea*, where the 2D charts don't change.

## Colours

Taken from the current mountains and interface: lit side `#ffb2ac`, violet `#9e74d2`, shadow `#3e3a94`, mist `#cec0f4`, counted drops `#dc3f64`. The sky stays the page's own gradient, seen through a transparent canvas.

## If 3D isn't available

- **No WebGL:** painted mountains on the landing page, the current 2D chart in Azi.
- **Reduced motion:** the finished scene, without the rise or the tilt.
- **Screen readers:** one sentence describing the selected night, as the chart has now.
- **Speed:** it draws only when something changes, and stops when it is off screen. On phones it uses half the points and a lower resolution.

## Relation to PLAN-6-GRAFIC.md

That plan redesigns the 2D chart in Azi, which this replaces. What remains of it is the chart in the landing page's closing section and the no-WebGL version. Its argument against 3D, that values are harder to read, is why only the front night has labels and *Noaptea* stays 2D.

## Order, so the demo works after every step

1. Copy the current version to `backup/6-inainte-de-3d/`.
2. `Core.scene`, `src/seed.mjs`, `data/nights.json` and the test that compares them with the app.
3. The scene, in `src/ui/terrain.js`, on a test page with the 14 nights. **Stop here and look at it:** if it doesn't read as mountains and as nights, change the camera and peak width before touching the pages.
4. The landing hero, at 1440 and 375 px.
5. Azi: selecting nights, tooltip, labels, and the transition from the landing page, which now animates the old chart.
6. Fallbacks, then the full checks. Two checks in `src/test6.py` look for the old chart and need updating. New ones: a night with a gap, a single night, no WebGL, page under 1.5 MB, and smooth scrolling on a real phone.

Files changed: `core.js`, `core.test.js`, `app.js`, `pages-nights.js`, `style.css`, `land-6.html`, `land-6.css`, `index.jsx`, `build.py`, `package.json`, `test6.py`. Azi is shared, so layouts 6a to 6d also get the new Azi, but keep their own hero.

**For today's presentation:** steps 1 to 4 already give a complete landing page. Azi can keep its current chart if time runs out.
