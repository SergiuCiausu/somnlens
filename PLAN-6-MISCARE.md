# Version 6: story animation (Remotion) and new charts (Recharts)

**Built on 17 December 2026.** Two things changed while building. The bars don't turn into points: they rise under the line on the same nights, which shows the cause more directly. Charts don't animate when they appear, so reading them is always instant.

Version 6 now uses the 6c landing page. The page it had before is `6a-noapti.html`. A full copy from before this work is in `backup/6-inainte-de-remotion/`.

## 1. The story, animated with Remotion

The three chapters (9 → 6, 67% → 17%, 9 → 11,4) become one scene that stays on screen while you scroll. Scrolling moves the animation forward and back, so the presenter controls the pace. The page scrolls normally and nothing plays by itself.

| Part | What you see | What it proves |
|---|---|---|
| 1 | Two nights appear. The number counts from 9 down to 6 | The average looks better |
| 2 | 14 bars rise, one per night, then shrink from 67% to 17% | Less time was spent on the back |
| 3 | The bars settle into 14 points on a time axis. The blue line falls to 6 | Same nights, same average |
| 4 | The pink line separates from the blue one and climbs to 11,4. The space between them fills in | At the same position, it is worse |

- **Numbers:** they come from the app's own calculation, never typed into the animation.
- **Text:** headings and paragraphs stay real page text next to the scene, so they can be read aloud, selected and translated.
- **Phone:** a separate upright layout, with the scene on top and the text below it.
- **Reduced motion:** each chapter shows its finished picture, without movement.
- **How:** Remotion's Player is built into the page, paused, and scrolling sets the frame. No video file, so it stays sharp and works offline.
- **Optional later:** the same scene can be exported as an MP4 for slides or social media.

## 2. The charts, rebuilt with Recharts

All charts share one style: the same thin grid, round line ends, label style, tooltip and the two colours for the two nights.

| Chart | Where | What improves |
|---|---|---|
| Trend over nights | Landing, Azi, Tendințe, Jurnal, report | Gradient between the lines, larger end values, tooltip with both values and the difference, weak night shown as a gap |
| The night's signals | Noaptea, landing | Oxygen, pulse and position as linked charts with one shared cursor. A shaded band below 90% and clearer drops |
| Oxygen graph on the mountain | Azi, landing | Same white look and gradient outline, now with the shared tooltip |
| Rate by position | Azi, Poziții, assistant | The two nights side by side, with the change written at the end of the bar |
| "Dacă ai fi dormit la fel" | Poziții, landing | Bars follow the slider directly, with a mark at the measured value |
| Time on the back | Landing, Tendințe | One bar per night, first and last labelled, tooltip on each |

- **Kept as they are:** missing signal stays a gap, a night under 4 usable hours has no score, and simulated data is labelled.
- **Motion:** charts appear at once. Changing tabs, hovering and moving the slider are instant.
- **Phone:** slide a finger to read values, as now. The page still scrolls vertically over a chart.
- **Report:** charts are printed without animation.

## 3. What it adds

- React, Remotion, its Player and Recharts, plus esbuild to pack them: 44 packages from npm. They are used only when building. The result is still one file that works offline.
- The page will grow, because React and both libraries go inside it. Limit: 1,5 MB, and the first screen must appear without waiting for the charts.
- Remotion is free for individuals and companies of up to 3 people. Recharts and React are free (MIT).

## 4. Order, so the demo works after every step

1. Packages and a build step. The page must look the same as before.
2. Trend chart and bars, then run the checks.
3. The night's signals and the oxygen graph, then run the checks.
4. The animated story: computer, then phone, then reduced motion.
5. Full checks on five widths, offline, first run, printed report, page size and scroll smoothness.

If a step fails its checks, the page goes back to the previous step.
