# Version 6: the trailer

**Status, 17 December 2026:** plan only, waiting for approval. Nothing is built.

## Result

`somnlens-trailer.mp4`: 45 seconds, 1920×1080, 60 fps, no audio track, on-screen text in Romanian. It is made with Remotion from the app's own charts, screens, fonts and demo data. It plays from a file, without internet.

## The idea

One story: **the average says better, the same position says worse.** The first half shows the problem in a single chart. The second half shows the app that finds it. With no sound, every scene has one short line of text and one thing to look at.

## Storyboard

| Time | On screen | Text | Movement |
|---|---|---|---|
| **0–5 s** | The 3D sleeper over the landing page's violet mountains | **Noaptea, nu vezi cum respiri.** | Slow push in. The person turns from back to side, and the sensors glow at an oxygen drop |
| **5–11 s** | The story chart, full width | **9 → 6 scăderi pe oră. Pare mai bine.** | The blue line draws itself down across 14 nights |
| **11–16 s** | Same chart, bars appear below | **Dar a stat mai puțin pe spate.** | Purple bars shrink from 67% to 17% |
| **16–23 s** | Same chart | **La aceeași poziție, e mai rău: 9 → 11,4.** | The red line peels away from the blue one. Then 2 seconds without movement: this is the key moment |
| **23–30 s** | *Azi*, whole app on a computer | **Vezi fiecare scădere din noapte.** | The app rises into view, the oxygen graph draws itself, then the camera moves in on "86% la 01:33" |
| **30–35 s** | *Poziții*, the two cards | **Afli în ce poziție respiri cel mai prost.** | "4–5 min" and "16 min" arrive one after the other, with their drop patterns |
| **35–41 s** | *Asistent* on a phone, then the medical report beside it | **Primești o explicație. Și un raport pentru medic.** | The question "Chiar dorm mai bine?" appears, then the answer. The report slides in |
| **41–45 s** | Logo over the mountains | **SomnLens. Vezi ce ascunde media.** | Everything settles, the last 2 seconds are still |

Seconds 5 to 23 are one continuous shot with no cuts. Everywhere else, scenes change with a short fade and a small shift in the same direction. No spins, flashes or glitch effects.

## What it must say honestly

- "Date simulate" stays in a corner in every scene with a number.
- The end card says: "Instrument de screening, nu de diagnostic. Prototip, HealthON 2026."
- Every number comes from `core.js` when the video is built. None is typed by hand, so the video can't disagree with the app.
- **Left out:** snoring (the prototype has no microphone), the live sensor (not yet tested with the real board), the price, and any figure from outside studies.
- The sleeper is an illustration, not a recording of a person.

## Look

- The app's own colours, backgrounds and fonts: Zalando Sans Expanded for titles, Zalando Sans for the rest.
- Titles are at least 100 px high and other essential text at least 44 px, so it reads from the back of a room. App screens are enlarged until the part that matters is readable.
- Each line of text stays for at least 2.5 seconds.

## How each part is made

| Part | Method | Why |
|---|---|---|
| Story chart | Reuse `Story` from `src/ui/story.jsx` | It is already a Remotion animation, 600 frames at 60 fps. Its three steps are retimed to 18 seconds |
| Oxygen graph, position cards | The real app components, revealed from left to right | Sharp at any zoom |
| Rest of the app screens | High-resolution pictures of the built page, taken by a script | Exactly what the jury will see in the app |
| 3D sleeper | Saved as transparent frames, with a clock that the script moves step by step | The figure runs on real time, which Remotion can't control |

The 3D method was tested: 16 of 16 frames were identical in two runs, at about half a second per frame. The 5-second scene needs 300 frames, so about 3 minutes. `sleep3d.js` doesn't change.

## Files

```
src/video/
  index.jsx        registers the trailer
  Trailer.jsx      scene order and timing
  scenes/          one file per scene
  data.js          numbers from core.js
  capture.py       app screens and 3D frames
  public/          what capture.py saves (not committed)
```

Two commands are added to `package.json`: `npm run video` opens the preview, `npm run video:render` writes the MP4. One new package is needed, `@remotion/cli` 4.0.550, the version already used. The app's pages and their build don't change.

## Order

1. Set up, plus the story chart (5–23 s). **This alone is a usable 18-second clip.**
2. Capture the app screens, then build *Azi* and *Poziții* (23–35 s).
3. End card.
4. 3D opening (0–5 s).
5. Assistant and report (35–41 s).
6. You watch the preview. Change texts and timing.
7. Render and check.

If time runs out, scene 35–41 s goes first. Without it the trailer lasts 39 seconds and still makes sense.

## Checks before it is done

- One still per scene, checked for cut text, diacritics and overlaps.
- Numbers compared with the app: 9, 6, 67%, 17%, 11,4, 86% at 01:33, 4–5 min, 16 min.
- The file is under 60 seconds and has no audio track.
- Played once from the presentation laptop, on the projector if possible.

## To decide

1. **Language:** Romanian, because the app and the jury are. English subtitles would compete with the titles, so an English version would be a separate file.
2. **Remotion licence:** free for individuals and for companies of up to 3 people. Confirm how this applies to the team.
3. **Vertical version** for social media: not included. It needs its own layout, not a crop.
