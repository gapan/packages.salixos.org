# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Static single-page web app (packages.salixos.org) for searching and browsing the Salix OS package repositories. There is no backend: the browser downloads each repository's `PACKAGES.json` from `https://download.salixos.org/` and does all searching/browsing client-side.

## Commands

- `npm install` — install build tooling (Babel CLI and `minify`, both run via `npx`). Every tool `npx` runs must be in `package.json`: otherwise `npx` prompts to install it, and because the Makefile redirects stdout into `dist/`, the prompt is invisible and the build appears to hang.
- `make build` — build the site into `dist/`. Note: `dist/` is a **git worktree of the `dist` branch** (checked out from `origin/dist`), so the build requires the remote branch to exist and wipes the worktree contents before rebuilding.
- `make serve` — serve `dist/` with a Docker nginx container on port 3001 (`NGINX_PORT=xxxx make serve` to change). `make serve-local` does the same with Python's built-in web server on 127.0.0.1, for when Docker isn't available.
- `make publish` — build, then commit and push the `dist/` worktree to the `dist` branch (this is how the site is deployed; the "Publish on …" commits come from here).
- `make upload` — alternative deploy: rsync `dist/` to the web server over SSH.
- Linting: `.eslintrc.js` exists (4-space indent, double quotes, semicolons required, unix line endings) but eslint is not in `package.json`; run with `npx eslint src/*.js` if needed.
- `make test` — run the unit tests in `test/` with Node's built-in test runner (`node --test`, no dependencies). Run a single test with `node --test --test-name-pattern="<name>" test/search.test.js`.

Only DOM-free code can be tested: such logic lives in `src/Search.js`, which exports its functions via `module.exports` when loaded in Node (guarded by `typeof module`), while in the browser they are plain globals. Put new testable logic there (or in similar files) rather than in the DOM-heavy classes.

## Architecture

- `src/*.js` files are **not modules**; `make js` concatenates them with Babel into a single `dist/site.js` in a fixed order (`Screen, Repo, RepoList, RepoManager, Search, Action, init`). New JS files must be added to the `js` target in the `Makefile`, in dependency order. There is no Babel config, so code is passed through essentially untransformed.
- Everything hangs off a single global `spkg` created in `src/init.js`: `spkg.screen` (Screen), `spkg.repoManager` (RepoManager), `spkg.action` (Action), and `spkg.repoList` (the currently active RepoList). Classes reference `spkg` directly rather than receiving dependencies.
- Data flow: `RepoManager` reads version/arch from `localStorage` (falling back to the `<select>` values in `index.html`), creates a `RepoList` per version+arch and caches it in `repoStore`. `RepoList` decides which repos exist for that version and builds mirror URLs (`getURL`). Each `Repo` fetches its `PACKAGES.json` via XHR, and on arrival calls `spkg.screen.updateProgressBar`.
- `PACKAGES.json` shape used by the code: `{ packages: [{name, ver, rel, loc, descs, descl, sizec, sizeu, path, source, deps?, sug?, con?}], locations: {loc: description} }`. `deps` entries may be nested arrays (alternative dependency groups).
- `Action` renders all results by building HTML strings with inline `onclick="spkg.action.…('…')"` handlers and assigning `innerHTML`.
- `Screen` toggles between the upper (search) and lower (results) screens and shows one `.slide` div at a time; slide IDs (`slide-browse-repo`, `slide-browse-location`, `slide-browse-package`, `slide-browse-details`, `slide-search-results`, `slide-search-details`) are defined in `src/index.html`, and back-arrow handlers are wired in `init.js`.

### Adding a Salix version or repository

Repository knowledge is spread across several places that must be kept in sync:
- `src/index.html` — version/arch `<option>`s.
- `RepoList` constructor — which repos are available per version; `RepoList.getURL` — mirror path per repo.
- `Repo.getDescription` — display description per repo name.
- `Action.viewDep` — hard-coded repo priority list used when following dependency links.
