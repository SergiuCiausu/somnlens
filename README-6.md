# SomnLens, version 6

## Open it
- **Quickest:** double-click `6-somnlens.html` in Chrome or Edge. Everything works except the live AI model.
- **For the jury:** open `6-somnlens.html?demo`. It always starts from the same 14 simulated nights and saves nothing.

| Key in `?demo` | Does |
|---|---|
| → or Page Down | next step (a presentation clicker works) |
| ← or Page Up | previous step |
| R | start again |
| H | show or hide the step bar |

## Pages
The phone's bar and the desktop sidebar hold the same five items. *Profil* is at the top right of every page. Other pages open from these and have a link back.

| Page | Holds | Source in `src/v6/` |
|---|---|---|
| Somn | alarm wheel, start, countdown, recording | `pages-sleep.js` |
| Lens AI | the chatbot and its prepared questions | `assistant.js`, `pages-you.js` |
| Forum | example posts and what you write | `pages-forum.js`, `data/forum.json` |
| Jurnal | one night: oxygen, sounds, pulse, positions, the evening before. Opens *Noaptea*, with all signals | `pages-journal.js` |
| Statistici | sleep duration, schedule, trends, snoring, calendar. Opens *Poziții* and *Toate nopțile* | `pages-stats.js` |
| Profil | risk questions, report, device, Apple Health, your data | `pages-profile.js` |

Old addresses (`#azi`, `#sumar`, `#tendinte`) open the pages that replaced them. The list of five is `TABS`, in `app.js`. The state before this change is in `backup/6-inainte-de-navigare/`.

**The alarm** rings only while the page is open and the screen is on: this is a web page, not an app. With the sensor, *Blând* rings at the first movement in the last 30 minutes. Without the sensor it rings at the chosen time, and the night keeps only its start and end. A reload doesn't lose the countdown, but the screen has to be touched once before the alarm can make a sound.

**Not real yet, and the pages say so:** Apple Health is simulated, because a web page can't read it. Forum posts are invented and nothing is sent to a server. The sounds under *Înregistrări* are generated from the demo night's loudness.

## Landing layouts
Open `6-compara.html` to compare them. Each file is the full app with a different landing page, and `?demo` works in all of them.

| File | Landing page | Sources in `src/v6/` |
|---|---|---|
| `6-somnlens.html` | the 6c story, with its three chapters animated as you scroll | `land-6.*`, `land-c.css` |
| `6a-noapti.html` | the landing page version 6 had before | `land.html`, `land.css` |
| `6b-test.html` | the two-night test is the hero | `land-b.*` |
| `6c-poveste.html` | a story in three chapters | `land-c.*` |
| `6d-aplicatia.html` | the app on a phone, then its screens in tabs | `land-d.*`, `screens/` |

`land.css` is the base for all four. After changing how the app looks, run `python src/build.py`, `python src/shots6.py` (new screens for 6d), `python src/build.py` again, then `python src/compare6.py`. To test one layout: `python src/test6.py 6b-test.html`.

`npm start` and `npm run phone` serve only `6-somnlens.html`.

## Open it on a phone
Run `npm run phone` and open the address it prints, on the same Wi-Fi. Windows may ask to allow Node on private networks. It shares only the page, without the AI model. Stop it with Ctrl+C.

The sensor needs Chrome or Edge on a computer. On a phone you can explore the demo, import nights and read results. Nights recorded on the laptop don't appear on the phone: export and import them.

Check by hand, because a desktop browser can't imitate these: the bar above the home indicator, turning the alarm wheel, the alarm sound, the keyboard on *Lens AI*, pulling a sheet down, sliding along the charts, and smooth scrolling on the landing page.

## Connect the sensor
1. Close the Serial Monitor in the Arduino IDE, because only one program can use the port.
2. Open *Profil*, then *Dispozitiv*, press *Conectează senzorul* and pick the board.
3. With the sensor on your chest, lie on your back and press *Acum stau pe spate*. Then turn onto your left side and press *Acum stau pe stânga*. Repeat both if the sensor moves. Without the second step, left and right are shown together in profiles.

The board must print one line per sample, at 115200 baud and 50–100 lines a second, without units or labels:

    ms,red,ir,x,y,z
    10234,91250,120880,0.02,-0.05,0.99

`ms` is `millis()`, `red` and `ir` are the raw MAX30102 values, `x,y,z` are the GY-87 motion values in g, from -2 to 2 with two decimals. Lying on the back should print `z` near 1. Raw MPU6050 counts are accepted too. The motion sensor has to be on the chest. If the app says there is no finger although there is one, the infrared value is under 20000: raise the LED current, or lower `minIR` in `src/v6/core.js`.

Keep the laptop plugged in with the lid open. A recording is saved every 30 seconds.

## Turn on the AI model (optional)
1. `npm install`
2. Sign in with `ant auth login`, or put `ANTHROPIC_API_KEY=...` in a file named `.env` next to `server.mjs`. Never share or commit that file.
3. `npm start`, then open http://localhost:4173
4. In *Lens AI*, switch on *Folosește modelul AI*.

It uses Claude Opus 5.5 and each question is billed to your Anthropic account. If the model is slow, offline, or writes a number that no calculation produced, the app shows its prepared answer and says so.

Nights saved from the double-clicked file and nights saved from localhost are separate, because browsers store them per address. Use one of the two.

## Data
The 14 demo nights, their snoring and the nine one-minute signal samples are JSON files in `data/`. All of it is simulated, and the pages say so. After changing a file, run `python src/build.py`: the build packs the data into the page, so it still works offline with a double-click. `npm run data` writes the original files again and overwrites your changes.

*Jurnal* shows sleep duration, pulse, oxygen, snoring and positions for one night. The ring compares the duration with 8 hours. Sleep duration is the time spent lying down, because the sensors can't tell sleep from rest.

*Jurnal* also shows a sleeper profile: one position and one sound, such as "Pe stânga, cu sforăit", from the 7 evenings ending with the selected night. The limits are in `PROFILE`, in `src/v6/core.js`. They are product choices, not medical ones. The "i" button on the card explains why snoring changed and lists all the profiles. *Statistici* shows snoring and quiet time over the chosen nights. Snoring and talking exist only in the demo nights: nights from the board say that sound isn't measured.

`data/README.md` describes the formats, and how the page uses the 3D sleeping figure in `src/v6/sleep3d.js`.

## Change it
Sources are in `src/v6/`: `style.css` is written for phones first, and `land.*` is the landing page. The earlier build with the night landing is in `backup/6-landing-noapte/`. The charts and the animated story are React components in `src/ui/`: `charts.jsx` uses Recharts, `story.jsx` uses Remotion's Player. They are packed into `src/v6/ui.js`, so don't edit that file. `build.py` stores it compressed in the page, and `nights.js` unpacks it at startup.

The person asleep at the top of the landing page and in *Jurnal*, under *Poziții*, is drawn by `src/v6/sleep3d.js`, in plain WebGL with no library. It follows the `pos` list of the night's JSON, so editing a file in `data/nights/` and rebuilding changes what it does. The landing page plays the latest demo night in 45 seconds, and the sensors glow at each oxygen drop. Only the position and its times come from the data: the exact arms, legs and turning movement are illustrative. `ridicat` is drawn as sitting on the edge of the bed, and `necunoscut` as a grey figure. On a slow computer it lowers its sharpness, then shows one still picture per position. With reduced motion it stays still. Without WebGL the landing page shows only the painted mountains, and *Jurnal* says that 3D isn't available.

`npm run build` packs the charts and rebuilds the pages (run `npm install` once first). `python src/build.py` is enough when only `src/v6/` changed, `npm test` checks the calculations and the assistant rules, `python src/test6.py` checks the whole app with the network off.

## Background studies
`docs/` holds 17 checked studies on sleep and cancer, and what SomnLens may say about them. It is for questions from the jury and is not part of the app.
