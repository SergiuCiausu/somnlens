# Data of SomnLens, version 6

Everything here is invented by `src/make_data.mjs`. No recording of a real person is used.

    node src/make_data.mjs      writes these files again (hand edits are lost)
    python src/build.py         packs them into the pages

A double-clicked HTML file can't read other files, so every change here needs a build.

## A night: `nights/<date>.json`

| Field | Meaning |
|---|---|
| `version` | `1` |
| `start` | local time when the recording starts, `2026-12-02T23:25:00` |
| `hz` | `1`: one value per second |
| `positions` | `{ "p", "from", "to" }` in seconds from the start, without holes. `p` is `spate` (back), `stânga` (left), `dreapta` (right), `față` (front), `ridicat` (upright) or `necunoscut` (unknown) |
| `x`, `y`, `z` in `positions` | average reading of the GY-87 in that position, see below |
| `spo2`, `hr` | percent and beats per minute, the same length. `null` means no signal |
| `snore` | optional. `level`: loudness from 0 to 1 for each second. `intervals`: from, to, average `intensity` and `breathsPerMin` |
| `talk` | optional. `intervals`: `from`, `to` of each episode of talking in sleep. No words are stored |

`0` in `snore.level` is silence. The scale is relative, not decibels: the prototype has no microphone.
Drops, averages and scores are never stored. The app calculates them.
`forum.json` is not a night: it holds the invented example posts of *Forum* (`ago` is the age in days, `likes` the starting count). `make_data.mjs` doesn't touch it.
A night in this format can also be added in the app, with *Importă un fișier*.

## A one-minute sample: `waves/<id>.json`

`kind: "sensor"` has `channels` (`red`, `ir`, `x`, `y`, `z`) at 50 values a second. `red` and `ir` are in the units of the MAX30102.
`kind: "audio"` has `samples` from -1 to 1 at 50 values a second: enough to draw the outline, not to listen to.

## Motion from the GY-87

`x`, `y` and `z` are in g, from -2 to 2 with two decimals. Lying still, the axis that points up or down reads about 1 or -1 and the others are near 0.

| Position | Largest reading |
|---|---|
| `spate` | `z` about 1 |
| `față` | `z` about -1 |
| `stânga` | `x` about -1 |
| `dreapta` | `x` about 1 |
| `ridicat` | `y` about 1 |

## The 3D simulation of sleeping positions

It is one file, `src/v6/sleep3d.js`, used by *Jurnal* and by the landing page. `build.py` adds it to the page. To replace it, keep this form:

```js
const Sleep3D = {
  mount(element, { positions, duration, start }) {
    // Fill `element`. Its size is set by the page: 280 px high on phones, 360 px from 720 px width.
    return {
      seek(second) {},   // show the position at this second; called once after mount, then when another position is chosen
      destroy() {}       // stop animation frames, free WebGL, remove listeners
    };
  }
};
```

- `positions` has the same form as in a night file. `duration` is in seconds, `start` is in milliseconds.
- The landing page also passes `drops` (seconds of the oxygen drops), `play` (how many seconds the whole night takes), `onTime(second, position)` and `fail()` (called if the graphics are lost), and uses `play()`, `pause()` and `state` from the result.
- `mount` throws an error when WebGL is missing, and the page then shows its own message.
- Plain JavaScript, no `import`, and everything inside the file: the page works offline. It must not contain a closing script tag.
- Define only `Sleep3D` at the top level.
- The page is limited to 1.5 MB in total, so check its size after the build.
- With `prefers-reduced-motion`, show a still pose. Also handle phones, a resized element and a browser without WebGL.
- Let the page scroll when a finger moves vertically (`touch-action: pan-y`).
- Match the page: light sky colours, `--s2` for the back, `--s1` for the sides.
