# personal-website

Source for [merc13.github.io/personal-website](https://merc13.github.io/personal-website/), a portfolio where
each project has something to try. Say what you're hiring for and the most relevant work moves to the top. "See the map"
shows the same projects as cells that resize to match.

[![The map: thirteen colored cells, one per project, around Jonah Cha's photo](assets/img/og.png)](https://merc13.github.io/personal-website/)

No framework, build step or dependency: GitHub Pages serves these files as they are.

| File | What it does |
| --- | --- |
| `index.html` | All the text, as plain articles that read without JavaScript |
| `assets/map.js` | Orders the list, turns the articles into the map, and keeps the address in step |
| `assets/demos.js` | The small interactive piece inside each project |
| `assets/data.js` | Real results behind the demos, written by `tools/build_data.py` |
| `assets/style.css` | Colors, layout, dark mode and print |
| `tools/` | Sources for the data and the résumé |

## How the map works

The map is a weighted Voronoi diagram. Every cell has a target area, set by its article's `data-w` for the four choices
Anything, ML, AI agents and Software. Each step moves a cell's point to the cell's center and adjusts its weight until
the areas match, so changing the choice animates from one layout to the next. It is about 60 lines in `assets/map.js`.

Links you can share:

- `?for=ml`, `?for=agents` or `?for=software` puts that kind of work first.
- `?view=map` starts on the map.
- `#muon`, or any other article's `id`, goes to that project.

## Run it locally

GitHub Pages serves the site under `/personal-website/`, so serve the parent folder:

```sh
cd ..
python -m http.server 8000
```

Then open <http://localhost:8000/personal-website/>.

## Change something

- **Text:** edit the article in `index.html`. Its cell uses the same words.
- **Add a project:** copy an article and give it an `id`, a `data-kind` (`research`, `agents` or `software`), four
  weights in `data-w`, and a two- or three-word `data-short` for phones.
- **Demo data:** edit `tools/data/`, then run `python -I tools/build_data.py`.
- **Résumé:** edit `tools/resume.html`, then run `sh tools/print_resume.sh`.
- **Preview image:** `assets/img/og.png` is a 1200 by 630 screenshot of the map.
- After changing a script or stylesheet, raise its `?v=` in `index.html` so visitors don't get an old copy.

Rules worth keeping:

1. Demos use real results. Anything illustrative says so next to the demo.
2. Nothing owned by a client or under NDA goes on the page.
3. The site and the résumé PDF never show a phone number.
4. Check the links before merging.

The fonts are [Red Hat Display and Red Hat Text](https://github.com/RedHatOfficial/RedHatFont), under the
[SIL Open Font License](assets/fonts/RedHat-LICENSE.txt). The portrait in the alignment demo is Sergei
Prokudin-Gorskii's 1911 photograph of the Emir of Bukhara, in the public domain.
