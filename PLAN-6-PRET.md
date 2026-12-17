# Version 6: price section on the landing page

Status: built on 2026-12-17. The state before it is in `backup/6-inainte-de-pret/`.

## Where

In `6-somnlens.html` only, between *Cum funcționează* (`#cum`) and *Întrebări* (`#intrebari`). Visitors see what they get first, then the price, then the questions.

The header gets a link, *Preț*, between *Cum funcționează* and *Întrebări*. Header links are already hidden under 720 px, so phones don't change.

## Text

> ## Cât ar costa
> Preț țintă, după certificarea ca dispozitiv medical. SomnLens este un prototip și nu se vinde încă.
>
> **Pentru acasă: 499 lei**, o singură dată, cu TVA
> - Senzorul de deget și cel de piept
> - Aplicația, fără abonament
>
> Nu înlocuiește poligrafia. Arată cine ar trebui să ajungă mai repede la ea.

- "Preț țintă" stays in the visible text, not in a footnote: the product isn't certified.
- The clinic price (149 lei) was removed on 2026-12-17, at the user's request.

## Look

- One card, at most 460 px wide.
- Same surface as the other landing cards: `--panel`, `--line`, `--sh`, `--rad`.
- The price uses the display font, about 44 px on phones and 56 px on computers, with "lei" smaller beside it.
- The included items are a plain list with no icons. No new animation.

## Left out on purpose

- **A buy or pre-order button.** Nothing is for sale. *Deschide aplicația* follows in the last section.
- **Competitor names and prices.** They change, and belong in the answer to a jury question.
- **Production cost and margin.** These are for the pitch.
- **A new entry in *Întrebări*.** That list is shared with the app and the other four layouts.

## Files

| File | Change |
|---|---|
| `src/v6/land-6.html` | the header link and `<section id="pret">` |
| `src/v6/land-6.css` | about 6 lines for the cards, inside `#land.vc` |
| `src/test6.py` | for version 6: the single price, "Preț țintă" and "nu se vinde încă" are visible, and the header link reaches the section |
| `6-somnlens.html` | rebuilt, never edited by hand |

## Steps

1. Copy the three sources and `6-somnlens.html` to `backup/6-inainte-de-pret/`.
2. Add the section, the header link and the styles.
3. Run `python src/build.py`. It also rebuilds the other pages, so check that only `6-somnlens.html` gained the section.
4. Run `python src/test6.py`.
5. Look at screenshots at 350, 375, 720 and 1440 px. The risky one is 720 px, where the header now holds four links and a button.

## Done when

- The card reads correctly at all four widths, with no sideways scrolling and the header on one line.
- The tests pass, or any failure is shown to have existed before this change.
