# Version 6: less text in the app

Built so far: the single sleeper profile card, the comparison card, the "i" button and the lower part of *Azi*. The other pages wait for approval. *Poziții* keeps its wording, which was approved separately. Word counts were measured on the demo, at phone width.

## What is wrong

- **Explanations are always visible.** Method, limits and definitions sit next to the result, although they are read once.
- **Azi tells the same story three times:** "less time on the back changed the average" is in the top card, the profile and the positions card.
- **The chart is repeated in words.** The bars show 9 and 11,4, then two paragraphs describe them.
- **"Simulat" appears up to three times on a page.**

## The rules

1. **One card, one answer.** The result is a number or a title, not a paragraph.
2. **At most one line under it,** of about 8 words, and only if it changes what the person understands.
3. **Everything else goes behind an "i" button** in the card's corner. It opens the panel the app already has: from the bottom on a phone, in the middle on a computer.
4. **Say it once per page.** Each fact belongs to one card.
5. **Sentences become labels** when a label is enough: "13 nopți" instead of "Aceeași direcție apare în 13 nopți."

### What must stay visible

- "Date simulate", once per page, next to the title. On a computer it is only in the sidebar today, so it moves to the title there too.
- "Sunet simulat", as a small label on cards with sound.
- "Estimat" on oxygen values, and "Nu este un diagnostic".
- "Merită discutat cu un medic" when the rate is rising, and "Un scor mic nu exclude apneea".
- The reason, whenever something can't be calculated.

## Your example: "Dacă ai fi dormit la fel"

About 45 words become about 15.

```
La aceeași poziție                  (i)
+27%          ● Tendință în 13 nopți

 2 dec.  ████████████|        9
15 dec.  ███████|███████      11,4
                        scăderi pe oră

Pe spate                          67%
━━━━━━━━━━━━━━━━━━━●──────────
[ ca pe 2 dec. | ca pe 15 dec. ]
```

| Now | After |
|---|---|
| Title and a 13-word verdict | "La aceeași poziție" and **+27%** |
| "Din două nopți, diferența poate fi întâmplătoare. Dar aceeași direcție apare în 13 nopți." | Label: "Tendință în 13 nopți". Without a trend: "Doar 2 nopți, nesigur" |
| "măsurat în acea noapte" | Behind "i". Pressing a bar shows the measured value |
| Three buttons on two rows | One switch with two choices. "Jumătate" goes, the slider does the same |

If the difference is under 10%, the big number becomes "La fel".

Another session is rebuilding *Poziții* and moves this comparison into a closed section, "Compară două nopți". The landing page uses the same card, so it gets shorter there too.

## Every page

"Words" counts full sentences only, not labels and numbers.

| Page | Words now | Target | What changes |
|---|---|---|---|
| **Azi** | 97 | 35 | Below |
| **Sumar** | 42 | 12 | Sleep duration: label "estimată". Loudest snoring: "Cel mai tare: 03:46". Notes about quiet, the microphone and bar length behind "i" |
| **Noaptea** | 35 | 12 | Subtitle: "36 scăderi · 6 ore utile". *Exemple de semnal* starts closed |
| **Nopțile mele** | 52 | 20 | Chart title becomes the conclusion: "Pe spate, la fel de mult sforăit". The note about stored data becomes "Doar în acest browser" |
| **Poziții** | 54 | 20 | With the other session, as above |
| **Tendințe** | 42 | 18 | "La aceeași poziție: 9 → 11,4" and "Merită discutat cu un medic". Skipped night: a label on the chart, already there |
| **Asistent** | 51 | 25 | First line answers, the rest opens with "De ce?". Source note becomes "Răspuns pregătit, fără AI" |
| **Jurnal** | 20 | 8 | Subtitle goes. "Arată ce coincide, nu cauza" stays |
| **Profil de risc** | 22 | 14 | Shorter subtitle: "Chestionar STOP-BANG" |
| **Dispozitiv** | 46 | 22 | Each calibration step is one line with its button. The rest behind "i" |
| **Înregistrare** | 15 | 15 | Instructions, unchanged |
| **Total** | **476** | **about 200** | |

The doctor's report keeps its full text: there, method and limits are the content.

### Azi, card by card

| Card | Now | After |
|---|---|---|
| Top card | "Media arată 6 pe oră, față de 9. La aceeași poziție, rata este cu 27% mai mare. Aceeași direcție apare în 13 nopți." | Another session is already turning this into one result line under the graph. This plan leaves it alone |
| Profile | 20-word reason, dates, match with last night | "Pe stânga, cu sforăit" and "Pe spate sforăi la fel: **76%**". Last night appears only if it differs |
| Last night | 11-word note | Label "Sunet simulat". "Liniște nu înseamnă oxigen bun" behind "i" |
| Drops per position | 17-word paragraph | No text: the bars and their legend say it |
| What next | Title and explanation for three steps | Three titles. The explanation stays only for the first |
| Assistant | 12-word note | "Răspuns pregătit, fără AI. Nu înlocuiește medicul" |

## The sleeper profile in Azi, simpler

Today it takes three cards and about 60 words and labels before the numbers. It becomes **one card that can be read in three seconds**: how I sleep, and how much I snore.

```
┌──────────────────────────────────────────────────┐
│  Profilul tău de somn                        (i) │
│                                                  │
│   [figure on its    Pe stânga                    │
│    left side, with  cu sforăit                   │
│    sound waves]                                  │
│                                                  │
│               Ultima noapte    7 nopți, în medie │
│   ■ Sforăit     1 h 27 min       2 h 15 min      │
│   ■ Liniște     4 h 32 min       4 h 5 min       │
│   ███████░░░░░░░░░░░░░░░░░                       │
│                                                  │
│  [ Vezi istoricul → ]            sunet simulat   │
└──────────────────────────────────────────────────┘
```

- **Drawing:** a simple figure seen from above, one for each of the 6 positions, plus the one for "pe o parte". Waves mean snoring, a speech bubble means talking, nothing means quiet. A crossed microphone means sound wasn't measured. The name is always written next to it.
- **Name on two lines:** position large, sound smaller. No sentence under it.
- **Four numbers:** snoring and quiet, last night and the average of the last 7. Talking gets a row only when it is part of the profile.
- **One pie chart:** on a computer the card is wide, so last night's donut sits on the right and replaces the thin bar. On a phone the bar is enough and the card fits on one screen.
- **One button:** the sleep history.

| Goes | Where |
|---|---|
| Why snoring fell (76% on the back, both weeks) | behind "i", first line. It is already the conclusion of the history chart |
| "Liniște nu înseamnă oxigen bun" | behind "i", second line |
| *Toate profilurile*, with the limits | behind "i" |
| Columns for the last 7 nights | Nopțile mele, which already has them for 14 nights |
| Dates and "se potrivește cu profilul" | removed. If last night differs, one label: "azi-noapte: pe spate" |

**When data is missing:** "Pe stânga" with the crossed microphone and no sound numbers. Under 3 nights, the label "provizoriu". With no usable night: "Apare după prima noapte de 4 ore".

The same drawing, small, stands before each night in Nopțile mele, so a change of position is visible without reading.

## Order

1. Wait until the new *Poziții* page and the new top of Azi are in, because both change the same files. Then count the words again.
2. The "i" button and the short label, as two shared pieces in `base.js` and `style.css`.
3. The rest of Azi and the comparison card. **Stop here and look at them** before the rest.
4. Sumar, Noaptea, Nopțile mele, Tendințe.
5. Asistent, Jurnal, Profil de risc, Dispozitiv.
6. Update the browser checks that look for the old sentences. Add two new ones: each page stays under its word target, and every limit in "What must stay visible" is still there.

The calculations don't change. The landing page's own texts are not part of this plan.
