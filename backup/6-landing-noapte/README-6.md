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

## Connect the sensor
1. Close the Serial Monitor in the Arduino IDE, because only one program can use the port.
2. Open *Dispozitiv*, press *Conectează senzorul* and pick the board.
3. Lie on your back and press *Acum stau pe spate* once.

The board must print one line per sample, at 115200 baud and 50–100 lines a second, without units or labels:

    ms,red,ir,ax,ay,az
    10234,91250,120880,120,-310,16290

`ms` is `millis()`, `red` and `ir` are the raw MAX30102 values, `ax,ay,az` are the raw MPU6050 values. The motion sensor has to be on the chest. If the app says there is no finger although there is one, the infrared value is under 20000: raise the LED current, or lower `minIR` in `src/v6/core.js`.

Keep the laptop plugged in with the lid open. A recording is saved every 30 seconds.

## Turn on the AI model (optional)
1. `npm install`
2. Sign in with `ant auth login`, or put `ANTHROPIC_API_KEY=...` in a file named `.env` next to `server.mjs`. Never share or commit that file.
3. `npm start`, then open http://localhost:4173
4. In *Asistent*, switch on *Folosește modelul AI*.

It uses Claude Opus 5.5 and each question is billed to your Anthropic account. If the model is slow, offline, or writes a number that no calculation produced, the app shows its prepared answer and says so.

Nights saved from the double-clicked file and nights saved from localhost are separate, because browsers store them per address. Use one of the two.

## Change it
Sources are in `src/v6/`. `python src/build.py` rebuilds the page, `npm test` checks the calculations and the assistant rules, `python src/test6.py` checks the whole app with the network off.
