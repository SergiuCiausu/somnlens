# Version 6: new navigation, sleep timer, Jurnal, Forum and Profil

Status: built on 17 December 2026. The state before it is in `backup/6-inainte-de-navigare/`.

Changes while building: the list of nights has its own page, *Toate nopțile*, opened from Statistici. Lens AI has eight prepared questions, not seven. Recordings play the loudest ten seconds.

## 1. Navigation

The same five items, in the same order, in the phone bar and in the desktop sidebar. *Mai mult* and the group titles disappear.

| # | Label | Key | What it is |
|---|---|---|---|
| 1 | Somn | `somn` | alarm, start, countdown |
| 2 | Lens AI | `asistent` | the chatbot with its prepared questions |
| 3 | Forum | `forum` | community posts |
| 4 | Jurnal | `jurnal` | last night, in full |
| 5 | Statistici | `statistici` | sleep history |
| top right | Profil | `profil` | everything else |

- **Phone:** the floating bar stays, with icon and label. It hides on the countdown screen and in onboarding.
- **Desktop:** 232 px sidebar from 1100 px, 76 px icon rail from 720 px. The note "Nopți demo, simulate. Nu este un diagnostic." stays at the bottom.
- **Profil:** a 44 px round button at the top right of every page, at every width. It is not repeated in the sidebar. Pages with a night picker in that corner leave room for it.
- **The app opens on Somn.** In `?demo`, the presenter's "Dimineața" step opens Jurnal.

### Where every current page goes

| Today | New place |
|---|---|
| Azi, Sumar | merged into **Jurnal** |
| Noaptea (all signals) | opened from Jurnal, with a back button |
| Jurnal (tags and tiredness) | the card *Seara dinainte* in **Jurnal**. Saved entries are kept |
| Tendințe | **Statistici** |
| Poziții | opened from Statistici |
| Nopțile mele | the calendar and list go to **Statistici**; import, export and delete go to **Profil** |
| Asistent | **Lens AI** |
| Înregistrare | becomes the countdown screen of **Somn** |
| Rapoarte, Profil de risc, Dispozitiv | **Profil** |

Old links (`#azi`, `#sumar`, `#tendinte`) redirect, so links inside the app, the assistant and the landing pages keep working.

## 2. Somn

Inspired by your image 5, always dark.

- A two-column time wheel: hours, and minutes in steps of 5. It follows the finger and settles on a value. On a computer: mouse wheel, arrow keys or typing.
- Under it: "Te trezim blând între 06:30 și 07:00".
- Three modes, swiped or tapped: **Blând**, **La oră fixă**, **Fără alarmă**.
- The button **Pornește**, and a small line with the sensor state that opens Dispozitiv.
- The last alarm is remembered. The "50% off Premium" banner is left out: our price has no subscription.

### The countdown screen

Inspired by your image 7.

- Moon in its real phase, large clock, the wake-up window.
- **Countdown:** "7 h 42 min până la alarmă".
- The moving wave follows the pulse signal when the sensor is connected. Otherwise it is a slow decorative wave. It stays still with reduced motion.
- Sensor values in one small row, only when a sensor is connected.
- **Oprește:** swipe up or press, then confirm.
- After 30 seconds the screen dims. A touch brings it back.
- When the alarm rings: **Oprește** and **Amână 9 minute**. Stopping opens Jurnal.

### What it can really do

| Situation | Behaviour |
|---|---|
| With the sensor | records as today. *Blând* rings at the first movement in the last 30 minutes, at the latest at the chosen time |
| Without the sensor | keeps only the bedtime and wake-up time. *Blând* is unavailable and says why |
| `?demo` | starts the labelled simulation. Stopping opens the latest demo night |
| Page reloaded at night | the countdown continues, because the start and alarm times are saved. The sensor has to be connected again |

**Main limit:** this is a web page. The alarm rings only while the page is open and the screen is on, so the screen says "Ține ecranul pornit și telefonul la încărcat". A dependable alarm needs a native app.

## 3. Lens AI

- New name and header. Same engine, safety answers and number check.
- The seven prepared questions come first as large buttons, then move above the text box once a conversation starts.
- Jurnal and Statistici each get one link with a suitable question, replacing the small chat in Azi.

## 4. Forum

Inspired by your image 8, in our colours.

- Search, then *Populare*, *Noi*, *Salvate*, *Postările mele*.
- Each post: drawn avatar, invented nickname, date, text, topic, likes, comments, save.
- Opening a post shows its comments and a reply box.
- **Postare nouă**: text and topic. Topics: Prima noapte, Mască și CPAP, Poziții, Partener, Diagnostic, Oboseală.
- A post that mentions a danger sign, such as falling asleep at the wheel, gets the same safety message as in Lens AI.
- There is no server: your posts, likes and replies stay in this browser, and the page says so.

### Reddit posts

Reddit blocks my tools, so I couldn't read r/SleepApnea. I also advise against copying posts: they are health stories from real people, who didn't agree to appear in our app.

The drafts below are **written by me** around common sleep apnea topics. They don't quote anyone. The page labels them "Postări exemplu". They go in `data/forum.json`, so you can edit them.

1. **Prima noapte** · „Prima noapte cu masca: am rezistat trei ore, apoi am dat-o jos fără să-mi dau seama. Vouă cât v-a luat până v-ați obișnuit?”
2. **Partener** · „Soția mă filmează când sforăi. Aseară se aude cum tac câteva secunde, apoi trag aer tare. I-ați arătat medicului astfel de filmări?”
3. **Poziții** · „Pe spate sforăi, pe o parte aproape deloc. Dorm cu o pernă la spate ca să nu mă întorc. Altceva a mers la voi?”
4. **Mască și CPAP** · „Îmi scapă aer pe lângă nas de fiecare dată când mă întorc. E mărimea greșită sau o strâng prost?”
5. **Diagnostic** · „Am programare la poligrafie săptămâna viitoare. Cum se doarme cu atâtea fire pe tine?”
6. **Oboseală** · „Dorm opt ore și tot obosit mă trezesc. Analizele sunt bune. De unde ați început?”
7. **Diagnostic** · „Am 29 de ani și sunt slab, așa că nimeni nu s-a gândit la apnee. Mai e cineva în situația asta?”
8. **Mască și CPAP** · „Două luni cu aparatul. Azi am văzut un film până la capăt fără să adorm. Atât am vrut să spun.”

Each gets one to three short replies, also written by me, with no treatment advice.

## 5. Jurnal

Inspired by your image 6. One night, newest first, with a calendar button and previous/next arrows.

1. **Dark header:** a ring with time in bed compared with a goal of 8 hours. Next to it, time lying down and the number of oxygen drops.
2. **The night's graph:** the existing oxygen graph with positions under it.
3. **Views:** Oxigen, Sunete, Puls, Poziții. Poziții holds the 3D figure.
4. **Time in each position,** where Sleep Cycle shows sleep stages.
5. **Tiles:** La culcare, Trezire, Ridicat din pat, Cel mai mic oxigen, Puls mediu, Sforăit.
6. **Înregistrări:** the loudest moments, with time, length, waveform and a play button.
7. **What the night means:** today's conclusion from Azi.
8. **Seara dinainte:** tags and tiredness, saved on tap.
9. **Vezi toate semnalele:** today's Noaptea page.

Three differences from Sleep Cycle, because our sensors don't measure these things:

- **No sleep stages** (awake, dream, light, deep) and no "asleep after".
- **No "Quality 78%".** Any formula would be invented. The ring shows time, which we do measure.
- **Recordings are generated sound** that follows the demo night's loudness, labelled "Sunet simulat". The prototype has no microphone, and the landing page says so.

A night with only the timer shows bedtime, wake-up time, duration and *Seara dinainte*.

## 6. Statistici

A switch for 7, 14 or 30 nights, then:

1. Sleep duration per night. Pressing a bar opens that night in Jurnal.
2. Bedtime and wake-up time, with regularity written as "te culci de obicei la 23:20, ± 35 min".
3. Drops per hour, observed and at the same position, with today's conclusion.
4. Snoring and quiet time.
5. Positions: one sentence and a link to the full Poziții page.
6. The calendar and the list of nights.

## 7. Profil

- **Sănătate:** Profil de risc, Raport pentru medic.
- **Conexiuni:** Dispozitiv, Apple Health.
- **Datele mele:** own or demo nights, import, export, delete everything.
- **Despre:** the presentation page, and what SomnLens does and doesn't do.

## 8. Apple Health in onboarding

Inspired by your image 4. Onboarding goes from three steps to four: what it does, risk questions, **Apple Health**, how to start.

- A drawn phone with three switches: Somn, Puls, Oxigen în sânge. Then title, one sentence, **Activează** and **Sari peste**.
- *Activează* turns the switches on one by one and moves on.
- A web page **can't** read Apple Health; only an iPhone app can. The screen therefore says: "Prototip: conectarea este simulată. Nu citim date din Apple Health."
- `?demo` skips onboarding, so the presenter gets a step that opens this screen.

## 9. Files

| File | Change |
|---|---|
| `src/v6/app.js` | five items, Profil button, redirects, back button, presenter steps. *Mai mult* removed |
| `src/v6/pages-sleep.js`, `sleep.css` | new: wheel, countdown, alarm |
| `src/v6/pages-journal.js` | new: Jurnal, built from the parts of Azi and Sumar |
| `src/v6/pages-stats.js` | new: Statistici |
| `src/v6/pages-forum.js`, `forum.css`, `data/forum.json` | new |
| `src/v6/pages-profile.js` | new |
| `src/v6/pages-you.js` | onboarding step; the old recording and journal pages leave |
| `src/v6/pages-nights.js`, `pages-sum.js` | Azi, Sumar and Tendințe leave; shared parts stay |
| `src/v6/core.js`, `core.test.js` | regularity and alarm times, including past midnight |
| `src/v6/base.js`, `device.js`, `kit.js`, `style.css` | saved timer, timer-only nights, icons, bar and sidebar |
| `src/build.py`, `src/test6.py`, `src/shots6.py` | new files, updated checks and screens |
| `README-6.md`, landing FAQ | new page names |

The page is 985 KB now and its limit is 1.5 MB, so this fits. All five landing variants share the app, so all of them get the new navigation.

## 10. Order

Each step leaves a working app, so we can stop after any of them.

1. Copy the current state to `backup/6-inainte-de-navigare/`.
2. Navigation, Profil and redirects, with existing pages in their new places.
3. Somn and the countdown.
4. Jurnal.
5. Forum.
6. Apple Health step.
7. Statistici, Lens AI header.
8. Presenter steps, README, screenshots, full checks.

If time runs short today, leave out in this order: sound playback, bedtime regularity, forum replies, moon phase.

Other Claude sessions have been editing the same files, so they must pause before step 1.

## 11. Done when

- Bar and sidebar show the same five items at 320, 375, 720, 1100 and 1440 px, with no sideways scrolling.
- Every page that exists today is reachable in at most two taps from the bar or Profil.
- A countdown set past midnight shows the right time left, survives a reload and rings.
- A recording with the simulated board still starts, saves and opens in Jurnal.
- Existing nights and journal entries are still there after the update.
- The presenter steps work forwards and backwards, and all checks pass offline.
