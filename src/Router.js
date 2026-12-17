// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * The Router class keeps the URL and the view shown in sync (see Route.js
 * for the URL format). Navigating within the app adds an entry to the
 * browser history and shows the new view; the browser's back and forward
 * buttons, reloading and opening a link all show the view the URL names.
 */

class Router {

    constructor() {
        // the route currently shown
        this.current = { view: "home" };
        // how many history entries the user has moved through inside the
        // app since arriving, so we know if going back stays in the app
        this.depth = (history.state && history.state.depth) || 0;
        // true while a view is waiting for repository data to download
        this.waitingForData = false;
        // we restore scroll positions ourselves, after the view is drawn
        if ("scrollRestoration" in history) {
            history.scrollRestoration = "manual";
        }
        let that = this;
        window.addEventListener("popstate", function (ev) {
            that.depth = (ev.state && ev.state.depth) || 0;
            that.render();
            window.scrollTo(0, (ev.state && ev.state.scroll) || 0);
        });
        // Handle plain left clicks on links inside the app ourselves, so the
        // history entries carry our state. Other clicks (middle click,
        // ctrl+click etc.) keep their usual behaviour, like opening the link
        // in a new tab.
        document.addEventListener("click", function (ev) {
            if (ev.button !== 0 || ev.ctrlKey || ev.metaKey ||
                ev.shiftKey || ev.altKey) {
                return;
            }
            let link = ev.target.closest("a[href^='#']");
            if (link) {
                ev.preventDefault();
                that.go(link.getAttribute("href"));
            }
        });
    }

    // Return the URL hash of a route for the selected version and arch.
    link(route) {
        route.version = spkg.repoList.version;
        route.arch = spkg.repoList.arch;
        return formatRoute(route);
    }

    // Go to a URL hash, adding a history entry.
    go(hash) {
        // remember where we were scrolled to, for when the user comes back
        let state = Object.assign({}, history.state, { scroll: window.scrollY });
        history.replaceState(state, "");
        this.depth++;
        history.pushState({ depth: this.depth }, "", this.url(hash));
        this.render();
        window.scrollTo(0, 0);
    }

    // Go to a URL hash, replacing the current history entry.
    replace(hash) {
        history.replaceState({ depth: this.depth }, "", this.url(hash));
        this.render();
    }

    // Go back in the history if that stays inside the app, otherwise go to
    // the fallback URL hash.
    back(fallbackHash) {
        if (this.depth > 0) {
            history.back();
        } else {
            this.go(fallbackHash);
        }
    }

    url(hash) {
        // an empty hash means the start screen: drop the "#" altogether
        return hash || location.pathname + location.search;
    }

    // Show the view named by the current URL.
    render() {
        let route = parseRoute(location.hash);
        if (route.version) {
            if (!spkg.repoManager.isAvailable(route.version, route.arch)) {
                // unknown version or arch: show the start screen
                this.replace("");
                return;
            }
            spkg.repoManager.select(route.version, route.arch);
        }
        this.current = route;
        if (route.view === "home") {
            this.waitingForData = false;
            document.title = "Salix Package Search";
            spkg.screen.showStartScreen();
            spkg.screen.clearSearchBox();
        } else if (!spkg.repoList.isReady()) {
            // show the progress bar until the data is here, then draw the
            // view (see dataReady)
            this.waitingForData = true;
            spkg.screen.showStartScreen();
        } else {
            this.waitingForData = false;
            spkg.action.show(route);
        }
    }

    // Called by Repo when its data has been downloaded.
    dataReady() {
        if (this.waitingForData && spkg.repoList.isReady()) {
            this.render();
        }
    }
}
