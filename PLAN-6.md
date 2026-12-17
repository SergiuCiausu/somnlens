# Version 6: the full app

Landing page 5 (night) leads into dashboard 1 (morning). One product, real data in, real report out.

## 1. How the two designs become one

Landing 5 is dark with wide Zalando type. Dashboard 1 is pastel with Google Sans. Side by side they look like two companies, so the join is part of the story: **you fall asleep on the landing page and wake up in the app.**

| | Landing (night) | App (morning) |
|---|---|---|
| Background | indigo, as in 5 | pastel sky, as in 1 |
| Headings | Zalando Sans Expanded | Zalando Sans Expanded, app page titles at 28px |
| Body | Zalando Sans | Zalando Sans, replacing Google Sans |
| Blue / pink data colours | same two roles | same two roles, lighter-surface steps |
| Main button | light pill | coral |

- **The transition:** pressing *Deschide aplicația* lifts the planet like a sun, the sky goes indigo → violet → peach, and the mountains rise into the dashboard hero. About 1.2 s, skippable, replaced by a plain cut under reduced motion.
- **Shared objects:** the planet returns small as the assistant's avatar. The mountain ridge also closes the landing page, at night.
- **Evening mode:** the recording screen uses the dark palette, because it's opened in a dark bedroom.

## 2. What makes it "full"

| Today in files 1 and 5 | Version 6 |
|---|---|
| Two simulated nights | Any number of nights, stored on the device |
| Simulated pulse wave | Live signal from the ESP32 over USB |
| Detector runs on simulated data only | Same detector on live, imported and demo nights |
| Fixed 2 and 15 December everywhere | Every page reads the selected nights |
| Prepared assistant answers | Real model through tools, prepared answers as fallback |
| Report shows fixed numbers | Report built from the chosen date range |
| No way in for a new person | First-run setup |

## 3. Screens

**Landing**: page 5, with the guessing question from page 4 added as its first section. It is the strongest moment for the jury, so it shouldn't be lost.

**First run (new, 3 steps)**
1. What the app does and doesn't do
2. STOP-BANG, skippable
3. Choose: connect the sensor, import a night, or explore demo nights

**App**: the nine pages of dashboard 1, plus two new screens:
- **Înregistrare** (new): connect, contact check, live pulse and SpO₂, body position, big clock, stop and save. Opened from *Azi* and *Dispozitiv*.
- **Nopțile mele** (new, inside *Noaptea*): list and calendar, import, rename, delete with confirmation, *demo* label on simulated nights.

**Changes to existing pages**
- **Azi**: ridge drawn from the latest night. Separate empty, one-night and several-nights states, since one night can't show a change.
- **Poziții**: pick any two nights. Refuses to compare when a position has under 30 minutes of data, and says why.
- **Tendințe**: 7, 14 or 30 nights, unusable nights shown as gaps, journal notes on the timeline.
- **Rapoarte**: date range, the person's own notes, PDF through print.
- **Dispozitiv**: real connection state, packet loss, offset against a reference oximeter.

## 4. Data

```
ESP32 ── USB, Web Serial ──┐
CSV file ──────────────────┼─► signal worker ─► night record ─► IndexedDB ─► pages
Demo generator ────────────┘   filter, SpO₂, pulse,               │
                               position, events, quality          └─► summary only ─► assistant
```

**Line expected from the board:** `ms,red,ir,ax,ay,az` at 50–100 Hz. The parser is one small function, so a different format is a quick change.

**Night record:** id, start, source (`sensor`, `import`, `demo`), 1 Hz series, position segments, events, quality per minute, device offset, notes.

**Rules**
- Autosave every 30 s, so a closed lid doesn't lose the night.
- Poor contact is excluded from both the drop count and the hours.
- Under 4 usable hours: shown, not scored.
- Snoring stays empty for sensor nights until there is a microphone. Never filled with invented data.
- Everything stays in the browser. *Export* and *Delete everything* in the menu.

## 5. Assistant

- A small local server holds the API key; the page never sees it.
- The seven read and write tools from `PLAN.md` section 2e, minus `shareReport`. Writes always ask first.
- The model receives computed summaries, never raw signal or a name.
- Every number in an answer must come from a tool result. Otherwise the answer is dropped and the prepared one is shown.
- Emergency and diagnosis questions are answered by fixed text before the model is called.
- No key, no internet, or no answer in 8 s: prepared answers, with a visible label.

## 6. Stack

**Keep the current one:** plain JavaScript, one build script, no framework. It already has working charts, cards and pages, and runs offline.

- `6-somnlens.html`: landing and app in one file, opens by double-click
- `server.mjs`: serves the page on localhost and holds the key; needed only for the live assistant, and the safer way to use the sensor
- Sensor access needs Chrome or Edge on a computer. Phones and Safari get import and demo nights.

Moving to Next.js with accounts and a database makes sense after the hackathon. It would also let `/ai-layer` generate the tools. Doing it now would spend the remaining time rebuilding what works.

## 7. Build order

Each step leaves a version you can present.

| Step | Result | Checked by |
|---|---|---|
| 1. Merge | One file, shared type and colour, night-to-morning transition, guessing section | Screenshots at 3 widths, reduced motion |
| 2. Real state | Nights in storage, pages read any night, empty states, first run | Existing 16 checks plus 0, 1, 2 and 14 nights |
| 3. Import | CSV in, quality shown, damaged files explained | Good, cut-off, gappy and wrong files |
| 4. Sensor | Live connection and recording | A simulated board here; **your real board by you** |
| 5. Assistant | Server, tools, cards, fallback | Wrong-number, offline and diagnosis tests |
| 6. Rehearsal | `?demo` link that resets to a known state, presenter keys | Full run with the network off |

If time runs short, cut from the bottom, but always keep step 6. Steps 1, 2 and 6 are enough to win the room; step 4 is what makes it yours.

## 8. Risks

| Risk | Answer |
|---|---|
| Rules may forbid prepared work | Confirm before presenting; it decides whether any of this can be shown |
| Finger signal is noisy | Show quality honestly, keep a recorded night ready |
| I can't test your board | Parser and recorder tested against simulated lines; you need 10 minutes with the real one |
| SpO₂ formula isn't calibrated | Lead with drops, label values *estimat* |
| Live demo fails on stage | `?demo` and the backup video |

## 9. Not in this version
Accounts, cloud sync, sharing with a doctor online, Bluetooth, phone app, audio analysis, any diagnosis.
