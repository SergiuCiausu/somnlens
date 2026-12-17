# Docs of SomnLens

Background reading for the team and for questions from the jury. Nothing here is packed into the app.

| File | What it is |
|---|---|
| [somn-si-cancer.md](somn-si-cancer.md) | What the studies say about sleep and cancer, and what SomnLens may say about it |
| [somn-si-cancer.html](somn-si-cancer.html) | Both files as one page in the SomnLens style, with charts. Works offline |
| [surse.md](surse.md) | The 17 studies behind it: links, figures, and how far each one was checked |

## Status labels

| Label | Meaning |
|---|---|
| abstract | The link, title, year and every figure quoted here match the PubMed abstract. The paper itself was not read |
| abstract + parts | As above, and specific passages or tables of the full text were read |
| record + IARC | PubMed has no abstract. The link and title match, and the findings come from IARC's own Q&A |

No paper was read from start to finish.

## Add a study

1. Open the DOI and check the title and year.
2. Add a row to `surse.md`, with the figure, its 95% confidence interval and a status label.
3. If it changes a conclusion, change `somn-si-cancer.md` too.
4. Write down results that found no link as well, and say whether a figure is about getting cancer or dying of it.
5. Run `python src/docs_page.py` to rebuild the page. Don't edit the HTML by hand. The figures in the charts are listed in that script, and the build stops if one is not in `surse.md`.
