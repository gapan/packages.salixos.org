// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * Tests for src/Route.js. Run with: make test
 */

const test = require("node:test");
const assert = require("node:assert");
const { parseRoute, formatRoute, escapeHtml } = require("../src/Route.js");

const v = { version: "15.0", arch: "x86_64" };

function route(fields) {
    return Object.assign({}, v, fields);
}

test("an empty or short hash is the start screen", function () {
    for (let hash of ["", "#", "#/", "#/15.0"]) {
        assert.deepStrictEqual(parseRoute(hash), { view: "home" }, hash);
    }
});

test("parseRoute understands every view", function () {
    let cases = {
        "#/15.0/x86_64": route({ view: "home" }),
        "#/15.0/x86_64/search/python%20gtk":
            route({ view: "search", query: "python gtk" }),
        "#/15.0/x86_64/browse": route({ view: "browse" }),
        "#/15.0/x86_64/browse/Salix": route({ view: "browse", repo: "Salix" }),
        "#/15.0/x86_64/browse/Salix/xap":
            route({ view: "browse", repo: "Salix", loc: "xap" }),
        "#/15.0/x86_64/pkg/Salix/firefox":
            route({ view: "pkg", repo: "Salix", name: "firefox" }),
        "#/15.0/x86_64/pkg/Salix/zenity/3.42.0-1gv":
            route({ view: "pkg", repo: "Salix", name: "zenity",
                    verrel: "3.42.0-1gv" })
    };
    for (let hash in cases) {
        assert.deepStrictEqual(parseRoute(hash), cases[hash], hash);
    }
});

test("parseRoute ignores a trailing slash", function () {
    assert.deepStrictEqual(parseRoute("#/15.0/x86_64/browse/Salix/"),
                           route({ view: "browse", repo: "Salix" }));
});

test("unknown or malformed hashes give the start screen", function () {
    for (let hash of [
        "#/15.0/x86_64/nonsense",
        "#/15.0/x86_64/search",
        "#/15.0/x86_64/search/a/b",
        "#/15.0/x86_64/browse/a/b/c",
        "#/15.0/x86_64/pkg/Salix",
        "#/15.0/x86_64/search/%E0%A4%A",
        "#top"
    ]) {
        assert.deepStrictEqual(parseRoute(hash), { view: "home" }, hash);
    }
});

test("formatRoute and parseRoute round-trip", function () {
    let routes = [
        route({ view: "home" }),
        route({ view: "search", query: "python gtk" }),
        route({ view: "search", query: "c++ 100% a/b #x ?y" }),
        route({ view: "browse" }),
        route({ view: "browse", repo: "Xfce-4.18" }),
        route({ view: "browse", repo: "Salix", loc: "xap" }),
        route({ view: "pkg", repo: "Extra", name: "gtk+3" }),
        route({ view: "pkg", repo: "Salix", name: "zenity",
                verrel: "3.42.0-1gv" })
    ];
    for (let r of routes) {
        assert.deepStrictEqual(parseRoute(formatRoute(r)), r, formatRoute(r));
    }
});

test("formatRoute gives readable URLs", function () {
    assert.strictEqual(
        formatRoute(route({ view: "search", query: "python gtk" })),
        "#/15.0/x86_64/search/python%20gtk");
    assert.strictEqual(
        formatRoute(route({ view: "pkg", repo: "Salix", name: "firefox" })),
        "#/15.0/x86_64/pkg/Salix/firefox");
});

test("formatRoute leaves out missing optional parts", function () {
    assert.strictEqual(formatRoute({ view: "home" }), "");
    assert.strictEqual(
        formatRoute(route({ view: "browse", repo: undefined })),
        "#/15.0/x86_64/browse");
    assert.strictEqual(
        formatRoute(route({ view: "pkg", repo: "Salix", name: "bash",
                            verrel: undefined })),
        "#/15.0/x86_64/pkg/Salix/bash");
});

test("escapeHtml escapes markup and quotes", function () {
    assert.strictEqual(
        escapeHtml("Julian Seward <jseward@acm.org> & \"friends\" 'too'"),
        "Julian Seward &lt;jseward@acm.org&gt; &amp; &quot;friends&quot; &#39;too&#39;");
    assert.strictEqual(escapeHtml(42), "42");
});
