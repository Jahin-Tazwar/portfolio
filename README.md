# Jahin Tazwar, portfolio

Live at https://jahintazwar.netlify.app

## The site: `site/`
Field Alive is plain HTML, CSS and JavaScript with no build step. Netlify publishes `site/` as it is (see `netlify.toml`).

- `site/index.html`: the page, its styles and the page-level script
- `site/fa/`: the larger pieces, loaded as plain scripts under one global, `FA`
  - `projects.js`: the project data behind the exploded drawings
  - `exploded.js`, `exploded.css`: the CSS 3D exploded architecture drawings
  - `alphabeta.js`: the alpha-beta search demo
  - `margins.js`, `margins.css`: the "Off the clock" notebook margins
  - `entrance.js`: the name that prints on the monitor and flies into the heading
  - `cursor.js`, `cursor.css`: the custom cursor

There is no build, lint or test step for `site/`; check changes in a browser at desktop and phone widths.

The includes carry a `?v=N` query. Bump it in `site/index.html` whenever a file in `site/fa/` changes, so browsers fetch the new copy.

### Run it locally
    python -m http.server 8899 --directory site

Then open http://127.0.0.1:8899

## The previous version: `src/`
The earlier Vite + React + TypeScript site is kept in `src/` and is no longer deployed.

    npm install
    npm run dev
    npm test
