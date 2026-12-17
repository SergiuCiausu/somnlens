# Version 6: day landing + phone-first app

The previous build (night landing 5) is kept in `backup/6-landing-noapte/`.

## 1. Landing 4, in the dashboard's look
Structure kept from landing 4: hero with the glass sphere, the two-night question, how it works, what you see in the morning, questions, closing panel.

| Landing 4 today | In version 6 | Why |
|---|---|---|
| Google Sans | Zalando Sans / Expanded, weight 500 titles | same fonts as the dashboard |
| White cards on off-white | the dashboard's translucent cards on its fixed sky gradient | one surface system, no seam when the app opens |
| Sphere on an empty sky | sphere above the dashboard's mountains | the mountains are the app's signature |
| Own closing landscape | the dashboard's mountains with the real oxygen ridge | shows the product, not a decoration |
| Typed-in numbers and charts | computed from the 14 demo nights by the app's own code | landing and app can't disagree |
| Snoring and breathing movement mentioned as measured | only oxygen, pulse and position | the prototype has no microphone and no breathing analysis |

Opening the app: the night-to-morning film is gone, because the landing is already day. The sphere flies into the dashboard's sky, the mountains settle and the ridge draws. Under 0.8 s, and the app is usable from the first frame.

## 2. Phone-first app
One stylesheet, written for a 320–430 px phone. Tablet (720 px) and laptop (1100 px) add to it.

| Page area | Phone | Laptop |
|---|---|---|
| Navigation | 4 fixed tabs (Azi, Noaptea, Poziții, Tendințe) + "Mai mult", a sheet with the rest | the same sidebar as now |
| A drop in the night | opens a sheet with the zoomed signals and the explanation | zooms the chart in place |
| Poziții | slider and verdict first, then the rates | side by side |
| Asistent | question box stays at the bottom, suggestions scroll sideways | as now |
| Raport | the options fold, the report is visible at once | options on the right |
| Dialogs | rise from the bottom edge, near the thumb | centred |
| First run | demo and import first when the phone can't reach the sensor | sensor first |

Touch rules: 44 px targets, 16 px inputs (no zoom on focus), hover only for a mouse, press feedback at once, charts read by sliding a finger while the page still scrolls, safe areas around notch and home bar.

Motion rules: none on tab changes (used constantly), 140 ms press, 300 ms in / 200 ms out for sheets, reduced motion respected.

## 3. Checks
All existing tests, plus: phone navigation, sheet open / drag / flick / spring back, touch reading on charts, target sizes, no sideways scroll at 320, 375, 430, 820 and 1440 px. Files 1–5 stay untouched.
