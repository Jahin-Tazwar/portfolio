# Jahin Tazwar, portfolio

Live at https://jahintazwar.netlify.app

## The site: `site/`
Field Alive is plain HTML, CSS and JavaScript with no build step. Netlify publishes `site/` as it is (see `netlify.toml`).

- `site/index.html`: the page, its styles and the page-level script
- `site/fa/`: the larger pieces, loaded as plain scripts under one global, `FA`
  - `projects.js`: the project data behind the exploded drawings
  - `exploded.js`, `exploded.css`: the CSS 3D exploded architecture drawings
  - `run.js`, `run.css`: the Work bench run and each build's arrival
  - `open.js`, `open.css`, `dive.js`: the opening enclosure and the dive into the monitor
  - `alphabeta.js`: the alpha-beta search demo
  - `nfa/`: the NFA interpreter compiled to WebAssembly, run in a worker
  - `life.js`, `life.css`: the "Off the clock" pop-up book
  - `cursor.js`, `cursor.css`: the custom cursor

There is no build, lint or test step for `site/`; check changes in a browser at desktop and phone widths.

The includes carry a `?v=N` query. Bump it in `site/index.html` whenever a file in `site/fa/` changes, so browsers fetch the new copy.

### Run it locally
    python -m http.server 8899 --directory site

Then open http://127.0.0.1:8899

## The résumé: `resume/`
`build-docx.cjs` holds the résumé content and writes both `Jahin-Tazwar-Resume.docx` and `resume-ats.html`. The PDF is the HTML printed to A4 in Chromium (`build-pdf.js`, a Playwright snippet), then copied to `site/`.

    npm install --prefix resume
    node resume/build-docx.cjs
