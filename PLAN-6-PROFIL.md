# Version 6: sleeper profiles, snoring and quiet time

Built on 17 December 2026. Testing *Acum stau pe stânga* with the real board is still open. Every figure below was calculated from the 14 demo nights with the app's own code.

## What the person will see

In Azi, under the four numbers: **"Pe stânga, cu sforăit"**, the time spent snoring and sleeping quietly last night and in the last 7 nights, and a button to the sleep history.

## 1. The list of profiles

A profile is one position plus one sound. The app combines two short lists, so there are 24 profiles and nobody writes 24 texts by hand.

| | În liniște | Cu sforăit | Cu vorbit în somn | Cu sforăit și vorbit |
|---|---|---|---|---|
| **Pe spate** | back, silent | back, snoring | back, vocal | back, both |
| **Pe stânga** | left, silent | left, snoring | left, vocal | left, both |
| **Pe dreapta** | right, silent | right, snoring | right, vocal | right, both |
| **Pe ambele părți** | sides, silent | sides, snoring | sides, vocal | sides, both |
| **Pe burtă** | front, silent | front, snoring | front, vocal | front, both |
| **În mai multe poziții** | mixed, silent | mixed, snoring | mixed, vocal | mixed, both |

A fifth sound state, **"sunet nemăsurat"**, covers nights without a microphone. They are never called silent.

### Rules

| Question | Rule |
|---|---|
| Main position | at least 55% of the time lying down: back, sides (left + right) or front. Otherwise "în mai multe poziții" |
| Left or right | one side has at least 55% of the side time. Otherwise "pe ambele părți" |
| Snoring | at least 10% of the time lying down |
| Vocal | on average at least 2 talking episodes a night. Counted, not timed, because episodes last seconds |
| Silent | sound was measured, and neither rule above applies |
| Enough data | at least 4 hours lying down with a known position. A 7-night profile needs 3 such nights, otherwise it is marked "provizoriu" |

These limits are product choices, not medical ones. They sit in one place in `core.js`, and the profile list in the app states them.

### What the demo nights give

| Nights | Position | Snoring | Profile |
|---|---|---|---|
| 2–8 Dec | back 61%, left 26%, right 13% | 54% of the time | Pe spate, cu sforăit |
| **9–15 Dec** | left 44%, back 34%, right 23% | 35% | **Pe stânga, cu sforăit** |
| 15 Dec alone | left 50%, right 33%, back 17% | 24% | Pe stânga, cu sforăit |

The profile shown is the one for the last 7 nights, because a single night jumps around. Last night is compared with it.

## 2. The trap this feature must avoid

Snoring fell from 54% to 35% of the time. It looks like progress, but on the back the person snored 77% of the time in the first week and 76% in the second. Only the position changed. It is the same story as 9 → 6 → 11,4, so the profile card says it:

> Sforăi mai puțin fiindcă stai mai puțin pe spate. Pe spate, sforăitul a rămas aproape la fel: 76% din timp, față de 77%.

**Quiet doesn't mean healthy.** On 15 December, 21 of the 36 oxygen drops came while there was no sound. Next to the quiet time: "Liniște înseamnă fără sunet, nu fără scăderi de oxigen." No profile is called good or bad.

## 3. Left and right

Possible now: the app already separates them, and the demo nights contain both. **With the real board it isn't reliable yet.** The button *Acum stau pe spate* only teaches the app where the back is. I tested the code with the board mounted differently:

| Board on the chest | What the app reads for left, back, right |
|---|---|
| as expected | left, back, right |
| upside down | **right**, back, **left** |
| turned a quarter | **upright**, back, **upright**: side sleep is lost |

Fix: a second button in Dispozitiv, *Acum stau pe stânga*. With both directions saved, any mounting works. Until it is pressed, sensor nights say "pe o parte", without left or right. The last case also affects today's oxygen rates by position, so this step is worth doing even without profiles.

## 4. Sound: what is real

| | Demo nights | Nights from the board |
|---|---|---|
| Position | simulated | measured |
| Snoring, quiet | simulated | **missing: the prototype has no microphone** |
| Talking | not in the data yet, will be simulated | missing |

- A few short talking episodes are added to 4 demo nights with their own random seed. Oxygen, pulse, positions and snoring stay identical, so 9 / 6 / 11,4 don't change.
- Night files get an optional `talk: { intervals: [{ from, to }] }`. Import, the browser's storage and `data/README.md` must all know it, or it is lost on save.
- Cards with sound say "Sunet simulat". Nights without sound say "Sunetul nu este măsurat", with no empty chart and no zero.

**Later, for real sound:** an INMP441 on the board, or the laptop's own microphone, since the laptop stays open next to the bed. Snoring can be found by its regular rhythm. Telling talking from snoring, a partner or a TV is harder and must be tested before it is shown. Only times and loudness would be kept, never audio or words. The landing page says "Prototipul nu are microfon" and must change on the same day.

## 5. Azi

One new row between the four numbers and "Scăderi pe oră". Three cards on a computer, stacked on a phone in this order.

| Card | Contents |
|---|---|
| **Profilul tău de somn** | Profile name, "din ultimele 7 nopți", the sentence from section 2, how last night compares. Buttons: **Vezi istoricul somnului** and *Toate profilurile* |
| **Noaptea trecută** | Donut: sforăit 1 h 27 min, vorbit, liniște 4 h 33 min. The total, 6 h, is in the middle |
| **Ultimele 7 nopți** | Sforăit 15 h 45 min (2 h 15 min pe noapte), liniște 28 h 39 min (4 h 6 min pe noapte). One stacked column per night |

- The talking time will come out of the quiet time, so quiet will be slightly lower than here.
- "Ultimele 7 nopți" means the 7 evenings ending with the selected one. With gaps it says "5 din 7 nopți înregistrate", and averages use only recorded nights.
- If an older night is selected, the card shows its date instead of "Noaptea trecută".
- *Toate profilurile* opens the table from section 1, with the person's profile marked and the number of nights in each.

## 6. The history page

The button opens **Nopțile mele** (`#nopti`), which already has the list and calendar. It gets, on top:

1. **Line chart, 14 nights:** share of time snoring, for the whole night (57% → 24%) and only on the back (78% → 76%). One line falls, the other stays flat.
2. **Stacked columns:** hours snoring, talking and quiet for each night. Pressing one opens that night.
3. The profile name under each night in the list.

## 7. Sumar

- The *Sforăit* card becomes **Sunetele nopții**, with the same donut.
- A donut for positions: spate, stânga, dreapta, burtă.
- **Position and sound together:** one horizontal bar per position. Its length is the time, its colours are snoring, talking and quiet. It replaces the two bars there now.

## 8. Charts

All built with Recharts in `src/ui/charts.jsx`, in the style of the existing ones. Three components: `Donut`, `SoundNights` (columns) and `Share` (lines).

- **Colours:** snoring `#7a4fd0`, talking `#c97a00`, quiet `#1f9aa8`. They passed the checks for colour blindness and contrast. Snoring takes the new violet in *Noaptea* too, so it has one colour everywhere. Pink and blue keep meaning back and side.
- **Donut:** at most 4 parts, each with its name, time and percent written beside it. Talking lasts seconds, so its slice gets a minimum width, while the text shows the true value.
- Tooltips on touch and mouse, a spoken description, and no entry animation, as in the other charts.

**Page size:** the page is 1528 KB and its check stops at 1536. Pie charts alone add 26 KB, so they don't fit today. Another session is already compressing the chart code inside the page (1068 KB becomes about 433 KB), for the 3D landscape. The charts here wait for that change. If it is dropped, raise the limit to 1.6 MB: nothing technical depends on it.

## 9. Order, so the demo works after every step

0. Wait until the 3D session has added its edits to `build.py`, `index.jsx`, `app.js` and `test6.py`. `Core.scene()` and `C.demo()` keep their current behaviour, because the landscape reads them.
1. Copy the current version to `backup/6-inainte-de-profil/`.
2. `Core.profile` and `Core.sounds` in `core.js`, with tests for all 24 profiles, missing sound, short nights and the exact limits.
3. Talking in the demo data, import and storage. Check that all other values are unchanged.
4. The charts and the row in Azi. **This is enough for a presentation.**
5. Nopțile mele, then Sumar.
6. *Acum stau pe stânga* in Dispozitiv. You test it with the real board.
7. Full checks on five widths, offline, first run and reduced motion.

Files changed: `core.js`, `core.test.js`, `base.js`, `pages-nights.js`, `pages-sum.js`, `pages-you.js`, `device.js`, `sum.css`, `style.css`, `charts.jsx`, `waves.jsx`, `index.jsx`, `make_data.mjs`, `data/`, `test6.py`, both READMEs. Layouts 6a to 6d share the app, so they get it too. If 6d stays, its screenshots need refreshing.

## Not included

- Linking a profile to apnea risk, or filling in the STOP-BANG snoring question automatically.
- Profiles in the doctor's report and the assistant. Both are easy to add once the rules are settled.
