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

- `src/*.js` files are **not modules**; `make js` concatenates them with Babel into a single `dist/site.js` in a fixed order (`Route, Search, Screen, Repo, RepoList, Router, RepoManager, Action, init`). New JS files must be added to the `js` target in the `Makefile`, in dependency order. Babel settings are in `src/.babelrc` (hidden file): `@babel/preset-env` targeting Chrome 59, Firefox 50 and Edge 13, minified, comments stripped. It converts syntax only and adds no polyfills, so newer browser APIs used in `src/` must exist in those targets.
- Everything hangs off a single global `spkg` created in `src/init.js`: `spkg.screen` (Screen), `spkg.router` (Router), `spkg.repoManager` (RepoManager), `spkg.action` (Action), and `spkg.repoList` (the currently active RepoList). Classes reference `spkg` directly rather than receiving dependencies.
- Data flow: `RepoManager` reads version/arch from the URL (if it names a view) or `localStorage` (falling back to the `<select>` values in `index.html`), creates a `RepoList` per version+arch and caches it in `repoStore`. `RepoList` decides which repos exist for that version and builds mirror URLs (`getURL`). Each `Repo` downloads its data with `fetchRepoData` (`src/Fetch.js`): `PACKAGES.json.gz` first, unpacked in the browser with `DecompressionStream` (detected by its gzip bytes, not the headers), then plain `PACKAGES.json`. On arrival it builds a name index (`indexPackages`); if both fail it is marked `failed`. Either way it then calls `spkg.screen.updateProgressBar`, `spkg.screen.updateRepoNotice` and `spkg.router.dataReady()`. `RepoList.isReady()` means every download has *finished*; failed repos are left out of `loadedRepos()` and `getRepo()` and listed in a notice. Use `loadedRepos()`, not `repos`, when reading package data.
- `PACKAGES.json` shape used by the code: `{ packages: [{name, ver, rel, loc, descs, descl, sizec, sizeu, path, source, deps?, sug?, con?}], locations: {loc: description} }`. `deps` entries may be nested arrays (alternative dependency groups).
- Routing: every view has a URL hash such as `#/15.0/x86_64/pkg/Salix/firefox` (format documented in `src/Route.js`; `parseRoute`/`formatRoute` are pure and tested). Navigation never draws views directly: it changes the URL via `spkg.router.go(hash)` / `replace(hash)` (build hashes with `spkg.router.link(route)`, which fills in the current version/arch), and `Router.render()` draws whatever the URL names via `Action.show(route)`. This one path serves clicks, back/forward, reloads and shared links; views requested before the data has loaded are drawn from `dataReady()`. `Router` intercepts plain left-clicks on `a[href^='#']` so history entries carry its state (`depth`, used by the package-details back arrow to decide between `history.back()` and a fallback; and scroll position).
- `Action` draws views by building HTML strings into `innerHTML`; items are `<a href="#…">` links. All data inserted into HTML must go through `escapeHtml` (descriptions contain `<email>` addresses). Package links include `/ver-rel` only when a repo has the same package name twice (`Repo.hasDuplicates`).
- `Screen` toggles between the upper (search) and lower (results) screens and shows one `.slide` div at a time; slide IDs (`slide-browse-repo`, `slide-browse-location`, `slide-browse-package`, `slide-browse-details`, `slide-search-results`) are defined in `src/index.html`, and back-arrow handlers are wired in `init.js`.

### Adding a Salix version or repository

Repository knowledge is spread across several places that must be kept in sync:
- `src/index.html` — version/arch `<option>`s.
- `RepoList` constructor — which repos are available per version; `RepoList.getURL` — mirror path per repo.
- `Repo.getDescription` — display description per repo name.
- `DEP_REPO_ORDER` in `src/Search.js` — for each repo, the repos searched (in order) when linking its packages' dependencies. A repo missing from it only looks in itself.
- The repo's `PACKAGES.json` (and ideally `PACKAGES.json.gz`) must exist on the server before the repo is added, or the site shows it as failed to load.
