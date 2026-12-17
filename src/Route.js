// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * Every view of the web app has its own URL, kept in the URL hash, so that
 * views can be linked to and the browser's back and forward buttons work.
 * A route is an object describing a view:
 *
 *   (no hash)                           {view: "home"}
 *   #/15.0/x86_64                       {view: "home", version, arch}
 *   #/15.0/x86_64/search/python%20gtk   {view: "search", ..., query}
 *   #/15.0/x86_64/browse                {view: "browse", ...}
 *   #/15.0/x86_64/browse/Salix          {view: "browse", ..., repo}
 *   #/15.0/x86_64/browse/Salix/xap      {view: "browse", ..., repo, loc}
 *   #/15.0/x86_64/pkg/Salix/firefox     {view: "pkg", ..., repo, name}
 *
 * A package route can end with the version and release ("/3.42.0-1gv",
 * stored as verrel) for packages that are in a repository more than once.
 *
 * These functions do not touch the DOM, so they can be tested with Node.
 */

/* global module */

// Turn a URL hash into a route. Anything that is not understood gives the
// start screen.
function parseRoute(hash) {
    let home = { view: "home" };
    let parts;
    try {
        parts = hash.replace(/^#\/?/, "").split("/").filter(function (part) {
            return part !== "";
        }).map(decodeURIComponent);
    } catch (e) {
        // malformed % escape
        return home;
    }
    if (parts.length < 2) {
        return home;
    }
    let route = { view: "home", version: parts[0], arch: parts[1] };
    let view = parts[2];
    let args = parts.slice(3);
    if (view === undefined) {
        return route;
    } else if (view === "search" && args.length === 1) {
        route.view = "search";
        route.query = args[0];
    } else if (view === "browse" && args.length <= 2) {
        route.view = "browse";
        if (args.length > 0) {
            route.repo = args[0];
        }
        if (args.length > 1) {
            route.loc = args[1];
        }
    } else if (view === "pkg" && (args.length === 2 || args.length === 3)) {
        route.view = "pkg";
        route.repo = args[0];
        route.name = args[1];
        if (args.length > 2) {
            route.verrel = args[2];
        }
    } else {
        return home;
    }
    return route;
}

// Turn a route into a URL hash. The start screen without a version gives an
// empty string.
function formatRoute(route) {
    if (!route.version) {
        return "";
    }
    let parts = [route.version, route.arch];
    if (route.view === "search") {
        parts.push("search", route.query);
    } else if (route.view === "browse") {
        parts.push("browse");
        if (route.repo) {
            parts.push(route.repo);
            if (route.loc) {
                parts.push(route.loc);
            }
        }
    } else if (route.view === "pkg") {
        parts.push("pkg", route.repo, route.name);
        if (route.verrel) {
            parts.push(route.verrel);
        }
    }
    return "#/" + parts.map(encodeURIComponent).join("/");
}

// Escape text so it can be put in HTML, both as content and inside
// attribute values.
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Allow loading this file in Node for testing. In the browser, module is not
// defined and the functions above are globals.
if (typeof module !== "undefined" && module.exports) {
    module.exports = { parseRoute, formatRoute, escapeHtml };
}
