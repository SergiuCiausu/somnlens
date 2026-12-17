# Version 6: the mountain chart, redesigned

Built on 17 December 2026.

## Where it appears

1. **Azi**, the top of the page, on computer and phone.
2. **Landing page**, the closing section "Uită-te la o noapte întreagă".
3. **Opening the app**, where the same chart draws itself during the transition.

All three use one component (`Ridge` in `src/ui/charts.jsx`), so one change reaches every place. The first-run screen and the top of the landing page show the mountain without a chart; they keep it as it is.

## What is wrong today

- The white body is the brightest area on the page and looks cut out of the scene.
- There is no oxygen scale, so nobody can tell how deep a drop is.
- The line is smoothed. The label says 86%, but the line itself doesn't go down that far.
- All drops look alike. Nothing shows that most deep ones happen on the back.

## The new look

Taken from the inspiration image: a dark surface, a glowing line, colour that fades under it, and a faint grid.

- **Body:** deep indigo to violet instead of white, matching the mountain's shadows. Not black, because the app around it is light.
- **Line:** light blue at normal oxygen, violet, then pink in the drops, with a soft glow.
- **Under the line:** the same colours fading down to nothing. Drops get a brighter pink.
- **Grid:** three faint lines labelled 96, 92 and 88%, plus a dashed one at 90%.
- **Mountain:** sharper than now, but still pale, with a band of mist between it and the line.
- **Deepest drop:** a glowing point with a light label, "86% la 01:33".

Not taken: tilted 3D panels, neon frames and gauges. They make values harder to read and don't suit a health report.

## What it will show better

- **True depth:** the line uses the lowest value in each time step, so the 86% point really sits at 86% on the scale.
- **Position:** a thin strip under the line shows left, back and right through the night, with the back highlighted.
- **Missing signal** stays a visible gap.
- **Reading a moment:** mouse or finger shows time, oxygen and position, as now.

## Phone

Same chart, with two grid labels, fewer hours and a smaller glow. Page scrolling over it keeps working.

## Motion

The line draws once when the app opens from the landing page. The glow doesn't pulse. With reduced motion, the finished chart appears at once.

## Order

1. Draw the true values with the scale and the position strip.
2. Apply the dark body, the glowing line and the fading colour.
3. Adjust the mountain and the mist.
4. Check Azi, the landing page and the transition, at 1440 and 375 px.
5. Check text contrast (at least 4.5:1), scroll speed and page size (under 1.5 MB), then run the full checks.

The current version is copied to `backup/6-inainte-de-grafic/` first.
