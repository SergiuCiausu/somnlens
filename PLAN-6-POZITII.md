# Version 6: the Poziții page, redesigned

Built on 17 December 2026 (`src/v6/pages-pos.js`, `C1.positions` in `core.js`). Figures are calculated from the demo nights.

One change while building: the sentence about the average uses the same five-night groups as the table (9,2 → 7), not the first and last night (9 → 6).

## What is wrong today

- The page starts with a puzzle ("Tu te-ai schimbat sau doar poziția?") and answers it last.
- "9/h" never says what is counted.
- It compares two single nights, chosen by date. Two nights can differ by chance, and the page itself says so.
- The slider answers a question nobody asks: "what if both nights had 67% on the back?"
- The same result appears as 9, 6, 11,4, +25%, +40% and +27%, without saying which one matters.

## The new question

**În ce poziție respiri cel mai prost?** All usable nights together, instead of two dates.

### 1. The answer

> **Pe spate, oxigenul îți scade de 3,5 ori mai des**
> Din 13 nopți cu semnal bun

Two cards, worded as time instead of "/h":

| | Pe spate | Pe o parte |
|---|---|---|
| A drop about every | **4–5 minute** | **16 minute** |
| Drops per hour | 13,3 | 3,8 |
| Based on | 39,5 ore | 44,1 ore |

One line under them explains a drop: oxygen at least 3 points below its usual level, for at least 10 seconds.

### 2. Left, right or back

Three bars on one scale: spate 13,3, stânga 3,9, dreapta 3,5. The text says that left and right are about the same, so nobody reads meaning into a small gap.

### 3. Is it changing?

First 5 usable nights against the last 5, inside the same position:

- Pe spate: 12,6 → 14,5 pe oră
- Pe o parte: 3,3 → 4,1 pe oră

Then the point of the product, in one sentence: "Media pe noapte a scăzut de la 9 la 6 pentru că ai stat mai puțin pe spate, nu pentru că respiri mai bine."

This block appears only from 10 usable nights. Before that, the page says how many are missing.

### 4. What to do with it

One link to the doctor's report, which gets the same figures. No treatment advice: the page says what was measured and that a doctor decides.

## What happens to the old parts

- **Two-night comparison and slider:** moved to a closed section at the bottom, "Compară două nopți". The slider stays on the landing page, where it demonstrates the idea.
- **Two big date cards:** removed.

## When data is missing

- A position needs at least 2 hours in total. Below that it shows "prea puține date", not a number.
- Weak nights (8 December) are left out, and the page says so.
- If the two positions are close, the headline says there is no clear difference.

## Order

1. Add the calculation across nights to `core.js`, with tests.
2. Build the page, computer and phone.
3. Use the same figures and words in the assistant, the report and the link from Tendințe.
4. Check with the demo nights, one night, no nights and a missing position, then run the full checks.

The other Claude session has been editing these files, so agree on the order before starting.
