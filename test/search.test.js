// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * Tests for src/Search.js. Run with: make test
 */

const test = require("node:test");
const assert = require("node:assert");
const {
    comparePkgs,
    getSearchTerms,
    searchPackages
} = require("../src/Search.js");

function pkg(name, descs, descl) {
    return { name: name, descs: descs || "", descl: descl || "" };
}

function repo(name, packages) {
    return { name: name, data: { packages: packages } };
}

function names(packages) {
    return packages.map(function (p) { return p.name; });
}

test("comparePkgs sorts packages by name", function () {
    // Enough items to make V8 use its full sorting algorithm, which is where
    // the old boolean comparator (a.name > b.name) gave wrong results.
    let list = [];
    for (let i = 30; i > 0; i--) {
        list.push(pkg("pkg" + String(i).padStart(2, "0")));
    }
    list.sort(comparePkgs);
    let sorted = names(list);
    assert.deepStrictEqual(sorted, sorted.slice().sort());
    assert.strictEqual(sorted[0], "pkg01");
    assert.strictEqual(sorted[29], "pkg30");
});

test("the old boolean comparator does not sort reliably", function () {
    // Documents the bug that comparePkgs replaced.
    let list = [];
    for (let i = 30; i > 0; i--) {
        list.push(pkg("pkg" + String(i).padStart(2, "0")));
    }
    list.sort(function (a, b) { return a.name > b.name; });
    let result = names(list);
    assert.notDeepStrictEqual(result, result.slice().sort());
});

test("comparePkgs keeps repository order for equal names", function () {
    let list = [
        Object.assign(pkg("gcc"), { reponame: "Salix" }),
        Object.assign(pkg("bash"), { reponame: "Salix" }),
        Object.assign(pkg("gcc"), { reponame: "Slackware" })
    ];
    list.sort(comparePkgs);
    assert.deepStrictEqual(
        list.map(function (p) { return p.name + "/" + p.reponame; }),
        ["bash/Salix", "gcc/Salix", "gcc/Slackware"]);
});

test("getSearchTerms lowercases and drops short terms", function () {
    assert.deepStrictEqual(getSearchTerms("Python GTK qt"), ["python", "gtk"]);
    assert.deepStrictEqual(getSearchTerms("  firefox  "), ["firefox"]);
    assert.deepStrictEqual(getSearchTerms("vi mc"), []);
    assert.deepStrictEqual(getSearchTerms(""), []);
});

test("searchPackages returns each package once for multiple terms", function () {
    let repos = [repo("Salix", [
        pkg("python-gtk", "GTK bindings for python", "python gtk python")
    ])];
    let results = searchPackages(repos, ["python", "gtk"]);
    assert.deepStrictEqual(names(results), ["python-gtk"]);
});

test("searchPackages requires all terms to match", function () {
    let repos = [repo("Salix", [
        pkg("python3", "Python interpreter"),
        pkg("gtk+3", "GTK toolkit"),
        pkg("pygobject3", "Python bindings for GTK and GObject")
    ])];
    assert.deepStrictEqual(
        names(searchPackages(repos, ["python", "gtk"])), ["pygobject3"]);
});

test("searchPackages matches name, short and long description", function () {
    let repos = [repo("Salix", [
        pkg("foo-name"),
        pkg("bar", "has foo in the short description"),
        pkg("baz", "", "has foo in the long description"),
        pkg("qux", "no match", "no match")
    ])];
    assert.deepStrictEqual(
        names(searchPackages(repos, ["foo"])), ["bar", "baz", "foo-name"]);
});

test("searchPackages is case insensitive", function () {
    let repos = [repo("Salix", [pkg("LibreOffice", "Office Suite")])];
    assert.deepStrictEqual(
        names(searchPackages(repos, ["libreoffice", "office"])),
        ["LibreOffice"]);
});

test("searchPackages searches all repos, sorted, with reponame", function () {
    let repos = [
        repo("Salix", [pkg("zsh", "a shell"), pkg("gcc", "compiler, shell")]),
        repo("Slackware", [pkg("bash", "a shell"), pkg("gcc", "a shell too")])
    ];
    let results = searchPackages(repos, ["shell"]);
    assert.deepStrictEqual(
        results.map(function (p) { return p.name + "/" + p.reponame; }),
        ["bash/Slackware", "gcc/Salix", "gcc/Slackware", "zsh/Salix"]);
});

test("searchPackages returns an empty list when nothing matches", function () {
    let repos = [repo("Salix", [pkg("bash", "a shell")])];
    assert.deepStrictEqual(searchPackages(repos, ["nonexistent"]), []);
});
