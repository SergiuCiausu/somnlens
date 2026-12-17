# CLAUDE.md — SomnLens

## What this repo is
SomnLens is a phone-first web app about sleep. It records oxygen (SpO₂), pulse and sleeping position during the night, then explains the night in the morning: drops in oxygen, how they relate to lying on your back, and trends across nights.

- **UI language:** Romanian. Keep all user-facing text in Romanian (tabs: *Azi, Noaptea, Poziții, Tendințe, Mai mult, Asistent*).
- **Sources:** `src/v6/` contains vanilla JS and CSS, with no framework in the app itself. `python src/build.py` bundles them into the single file `6-somnlens.html`.
- **Engine:** `src/v6/core.js` has no DOM. **Every medical number comes from here**, never from the UI or the AI model. Detection rule: a drop of ≥3 points below a 120 s baseline, lasting ≥10 s.
- **Storage:** IndexedDB (`somnlens` DB, `nights` + `meta` stores), only in the browser. There is no backend database. *Exportă tot* downloads `somnlens-export-<date>.json`.
- **Sensor:** Arduino with a MAX30102 (red/IR) and an MPU6050 on the chest. It sends serial data at 115200 baud as `ms,red,ir,ax,ay,az`, read through Web Serial in Chrome or Edge on a computer. This is the old bench prototype: see the plan below for the current hardware.
- **Server:** `server.mjs` serves the page and the optional AI assistant (`/api/ask`, `/api/health`). `.env` holds the API key: **never commit it.**
- **Demo:** `6-somnlens.html?demo` always starts from the same 14 simulated nights (`src/v6/data.js`) and saves nothing.
- **Do not touch:** `backup/` and the numbered files 1–5. They are earlier versions kept on purpose.

Commands:
```bash
npm install
npm start            # http://localhost:4173 (with AI if a key is set)
npm run phone        # serve on the local network for a phone
npm test             # engine + assistant rule tests
python src/build.py  # rebuild 6-somnlens.html after changing src/v6
python src/test6.py  # full-app check with network off
```

## The plan: Galaxy Watch8, Android phone and chest module
Source: the team's AGENTS.md, WATCH8.md, STARTER_PROMPT.md and exemple-test.json (December 2026). Where an older note disagrees, this section wins.

### The product now
- **The finger sensor (MAX30102) is out of the product.** The web app still contains its code and demo nights. Leave them as they are.
- **Watch (Galaxy Watch8):** pulse and the intervals between beats (IBI) during the night.
- **Phone (Android):** local audio analysis, which is free and works with no other device. It also imports overnight SpO₂ from Samsung Health.
- **Chest module (ESP32 + GY, MPU6050):** body position, sent over BLE straight to the phone.
- Each signal stays a separate track, with its own source and real times.

| Part | Where | State |
|---|---|---|
| Web dashboard | `src/v6/` | working |
| Phone audio | `mobile/android`, branch `feat/somnlens-audio-android` | built, not tested on a real phone |
| Watch: last night, positions, night list | `wear/` | working with the 14 demo nights |
| Watch: session screen | `wear/` | working with **simulated** pulse only |
| Watch: real pulse, screen-off recording, local storage, phone sync | – | not started |
| Samsung Health import on the phone | – | not started |
| ESP32 + GY firmware and BLE | – | not started |

### Stack
- **Watch:** Kotlin + **Compose for Wear OS** (`androidx.wear.compose`), Gradle Kotlin DSL. Do not use phone Compose Material. Wear OS can't install PWAs and WebView isn't reliable there, so this is a native app.
- **Location:** `wear/` has its own Gradle project. **Decided by the user:** it stays separate from `mobile/android`, even though AGENTS.md suggests a `:wear` module there.
- To sync through the Wearable Data Layer, both apps need the **same applicationId (`ro.somnlens`) and the same signing key**. Do not change the ID in only one of them.

### Rules for the watch app
- **No new medical math in Kotlin.** Night results come from `core.js`, through `wear/tools/export-demo.cjs`. Ask before porting anything.
- The main number on *Azi* is the **ODI**: oxygen drops per hour of good signal, `n.odi` from `core.js`. It is not the AHI. Never label it as apnea.
- No diagnosis, AHI, apnea events or alerts. No HRV computed from the average pulse.
- Simulated data is always marked **DEMO · date simulate** and is never mixed with a real session.
- Copy the visual identity from `src/v6/style.css`: night colours, Zalando Sans, mountains. Romanian text with diacritics, same wording as the web app.
- Touch targets at least 48 dp, content inside the round safe area, `TimeText` at the top.

### Rules for a watch session
- Starts only from the visible app, after the user taps. Never on boot or from a background message. A double tap makes one session. Stop always works on the watch, even without the phone.
- Show: connection, session state, last valid pulse **and its age**, time, sync state, Stop. Do not keep the screen on.
- `PulseSource` separates the sensor from the rest. `SimulatedPulse` is the only implementation today. The real one uses `HEART_RATE_CONTINUOUS` from the Samsung Health Sensor SDK, nominally 1 Hz and delivered in batches.
- Use the time of each measurement, not the time the batch arrived. Use monotonic time for durations and UTC to line up devices.
- Take the IBI list and its statuses **once per batch, from the first point**. Keep their order. Check that the lengths match. A batch delivered twice must not count twice.
- The real sensor needs a foreground service of type `health`, with a notification and Stop. Check the permissions for the target SDK.
- Never repeat `SPO2_ON_DEMAND` during the night, and never compute SpO₂ from raw PPG.
- Do not write health data to logs or public notifications. Do not send audio to the watch.

### Rules for SpO₂ from Samsung Health (phone)
- Show the reported intervals at their real length, with coverage and gaps. Do not interpolate or stretch them to 1 Hz.
- **Do not feed this data to `core.js` automatically:** it needs one real value per second. If there is only a summary, show only the summary.

### Next steps
1. Phone: open an existing Samsung Health night and check whether it gives an SpO₂ series or only a summary. This needs a Galaxy phone with a recorded night.
2. Watch: real pulse adapter and foreground service, then 10 minutes with the screen off on a real Watch8.
3. Watch: save batches locally, then sync to the phone with confirmation and no duplicates.
4. Chest module: firmware without the optical sensor, then BLE to the phone.

### Open decisions (ask before choosing)
1. **What replaces the ODI (oxygen drops per hour) on the watch's *Azi* screen for real nights.** It needs SpO₂ every second, which no device in the new plan is known to provide. It stays for the demo nights only.
2. **The shared signing key** for `wear/` and `mobile/android`.
3. **Samsung partner approval** for public release. Developer mode is enough for local tests.

An emulator run is not a check on a physical watch. Always say which one was done.

### Build and run the watch app
```bash
node wear/tools/export-demo.cjs          # rebuild the demo data after changing core.js, data.js or base.js
node wear/tools/export-demo.cjs --check  # check that the data still matches core.js
cd wear                      # needs JDK 17 and the Android SDK (path in wear/local.properties)
./gradlew testDebugUnitTest  # tests
./gradlew assembleDebug      # build
./gradlew installDebug       # install on emulator or connected watch
adb logcat                   # logs
```
Real watch: enable Developer options (Settings → About watch → Software info → tap Software version 5×), then turn on ADB debugging and Wireless debugging, `adb pair <ip>:<port>` and `adb connect <ip>:<port>`. The laptop and watch must be on the same Wi-Fi.

Run `./gradlew assembleDebug` after every change and fix the errors before moving on.
