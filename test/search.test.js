// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * Tests for src/Search.js. Run with: make test
 */

const test = require("node:test");
const assert = require("node:assert");
const {
    comparePkgs,
    getSearchTerms,
    matchRank,
    searchPackages,
    indexPackages,
    findPackage,
    depRepoOrder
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
    // the name match first, then the description matches
    assert.deepStrictEqual(
        names(searchPackages(repos, ["foo"])), ["foo-name", "bar", "baz"]);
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

test("searchPackages returns nothing without search terms", function () {
    let repos = [repo("Salix", [pkg("bash", "a shell")])];
    assert.deepStrictEqual(searchPackages(repos, []), []);
});

test("findPackage finds packages by name", function () {
    let index = indexPackages([pkg("bash"), pkg("zsh")]);
    assert.strictEqual(findPackage(index, "zsh").name, "zsh");
    assert.strictEqual(findPackage(index, "fish"), null);
});

test("findPackage picks a version when a name is there twice", function () {
    let older = Object.assign(pkg("zenity"), { ver: "3.32.0", rel: "1gv" });
    let newer = Object.assign(pkg("zenity"), { ver: "3.42.0", rel: "1gv" });
    let index = indexPackages([older, newer]);
    assert.strictEqual(index.get("zenity").length, 2);
    assert.strictEqual(findPackage(index, "zenity", "3.42.0-1gv"), newer);
    assert.strictEqual(findPackage(index, "zenity", "3.32.0-1gv"), older);
    // no version, or one that no longer exists: the first one
    assert.strictEqual(findPackage(index, "zenity"), older);
    assert.strictEqual(findPackage(index, "zenity", "1.0-1"), older);
});

test("depRepoOrder gives the order for each repository", function () {
    assert.deepStrictEqual(depRepoOrder("Salix"),
        ["Salix", "Slackware", "Slackware-Extra", "Extra"]);
    assert.deepStrictEqual(depRepoOrder("Extra"),
        ["Extra", "Salix", "Slackware", "Slackware-Extra"]);
    assert.deepStrictEqual(depRepoOrder("Slackware-Extra"),
        ["Slackware-Extra", "Slackware"]);
    assert.deepStrictEqual(depRepoOrder("Slackware"), ["Slackware"]);
});

test("depRepoOrder keeps the two Xfce repositories apart", function () {
    assert.deepStrictEqual(depRepoOrder("Xfce-4.20"),
        ["Xfce-4.20", "Salix", "Extra", "Slackware", "Slackware-Extra"]);
    assert.deepStrictEqual(depRepoOrder("Xfce-4.18"),
        ["Xfce-4.18", "Salix", "Extra", "Slackware", "Slackware-Extra"]);
});

test("depRepoOrder never searches or uses the kernel repositories", function () {
    assert.deepStrictEqual(depRepoOrder("Kernel-6.12"), []);
    assert.deepStrictEqual(depRepoOrder("Kernel-6.18"), []);
    for (let repo of ["Salix", "Extra", "Slackware", "Slackware-Extra",
                      "Xfce-4.18", "Xfce-4.20"]) {
        assert.ok(depRepoOrder(repo).every(function (name) {
            return !name.startsWith("Kernel");
        }), repo);
    }
});

test("depRepoOrder only searches an unknown repository itself", function () {
    assert.deepStrictEqual(depRepoOrder("Other"), ["Other"]);
});

test("matchRank ranks exact, prefix, substring and description matches", function () {
    assert.strictEqual(matchRank(pkg("python3"), ["python3"]), 0);
    assert.strictEqual(matchRank(pkg("Python3"), ["python3"]), 0);
    assert.strictEqual(matchRank(pkg("python3-pip"), ["python3"]), 1);
    assert.strictEqual(matchRank(pkg("libpython3"), ["python3"]), 2);
    assert.strictEqual(matchRank(pkg("pip", "for python3"), ["python3"]), 3);
    // the best match of any term counts
    assert.strictEqual(matchRank(pkg("gtk+3"), ["python", "gtk+3"]), 0);
    assert.strictEqual(matchRank(pkg("pygtk"), ["python", "gtk"]), 2);
});

test("searchPackages puts the best name matches first", function () {
    let repos = [
        repo("Salix", [
            pkg("libpython", "python library"),
            pkg("ipython", "interactive python"),
            pkg("anki", "flashcards, written in python"),
            pkg("python-pip", "python installer")
        ]),
        repo("Slackware", [pkg("python3", "python 3"), pkg("python", "python 2")])
    ];
    assert.deepStrictEqual(
        names(searchPackages(repos, ["python"])),
        ["python", "python-pip", "python3", "ipython", "libpython", "anki"]);
});
