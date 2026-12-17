# SomnLens: the presentation

**Status, 17 December 2026:** built. Open `prezentare.html`.

The whole pitch lasts about 3 minutes, including the 1-minute video and 1 minute showing the app in person.

| # | Slide | Target |
|---|---|---|
| 0 | Cover: background and 3D animation, no text | – |
| 1 | Noaptea, nu vezi cum respiri | 8 s |
| 2 | Apneea nu se termină dimineața (35%, 32%, de 3 ori) | 14 s |
| 3 | Cei mai mulți nu știu că o au (936 de milioane, 82%, 93%) | 12 s |
| 4 | Apneea se poate înrăutăți când dormi pe spate | 14 s |
| 5 | The video, only if `video.mp4` is next to the page | 60 s |
| 6 | Hai să vedem o noapte: opens `ecrane.html` | 60 s |

`ecrane.html` shows the app on a laptop, a phone and a watch. The button at the top right opens the app. The laptop and phone show real screens; the watch is a concept, because the app has no watch version.

The slide about Denis was removed on request. The question from the slide after it is in `denis.md`.

## Keys

→ or Page Down: next. ← or Page Up: back. F: full screen. N: speaker notes and a timer (for rehearsal, the audience sees them too). Enter on the last slide: open the devices page. There, Enter opens the app and ← goes back. Space on the video: pause.

## Decisions

- [936 million](https://pubmed.ncbi.nlm.nih.gov/31300334/): global estimate, ages 30 to 69, includes mild forms, funded by ResMed. [82% and 93%](https://pubmed.ncbi.nlm.nih.gov/9406321/): employed adults in the USA, 1997, moderate to severe. Both match the PubMed abstracts. The papers were not read.
- Slide 2 shows associations, not causes. [Quality of life](https://pubmed.ncbi.nlm.nih.gov/11204058/): 5,816 people in the USA, SF-36 scores like those of other chronic diseases. [35% and 32%](https://pubmed.ncbi.nlm.nih.gov/30453780/): symptoms, not diagnoses, pooled from 73 articles. [3 times](https://pubmed.ncbi.nlm.nih.gov/18714778/): death from any cause, severe against none, HR 3.0 (1.4–6.3), 1,522 people. All match the PubMed abstracts. The papers were not read.
- [Car crashes](https://pubmed.ncbi.nlm.nih.gov/20465027/) were left out: the abstract gives only a wide range, 1.21 to 4.89 times.
- The times on slide 4 are calculated from the demo nights when the page is built.

## Change it

Text and notes are in `src/prezentare/slides.html`. Then run `python src/prezentare/build.py`, and `python src/prezentare/test.py` to check every slide. If the app looks different, run `python src/prezentare/capture.py` before the build to take new screens.
