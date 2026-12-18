// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * This acts as an entry point for the web app, setting everything up.
 */

let spkg = {};

spkg.screen = new Screen();
spkg.router = new Router();
spkg.repoManager = new RepoManager();
spkg.action = new Action();

/*
 * The search boxes: on the start screen and above search results. Pressing
 * enter in one acts as if its "Search" button was pressed instead. This way
 * the form won't reload and the screen won't scroll back up to the top.
 */
[["search", "submit"], ["results-search", "results-submit"]].forEach(function (ids) {
    let box = document.getElementById(ids[0]);
    let button = document.getElementById(ids[1]);
    box.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            button.click();
        }
    });
    button.addEventListener("click", function () {
        spkg.action.pkgSearch(box);
    });
});

// add events
// The version and arch can only be changed on the start screen, which has
// no version in its URL, so they don't add history entries.
document.getElementById("search-ver").addEventListener("change", function() {
    spkg.repoManager.setRepoFromSearchPage();
    spkg.router.replace("");
});
document.getElementById("search-arch").addEventListener("change", function() {
    spkg.repoManager.setRepoFromSearchPage();
    spkg.router.replace("");
});
document.getElementById("button-browse").addEventListener("click", function() {
    spkg.router.go(spkg.router.link({ view: "browse" }));
});
document.getElementById("button-go-to-search").addEventListener("click", function() {
    spkg.router.go("");
});
document.getElementById("left-arrow-browse-location").addEventListener("click", function() {
    spkg.router.go(spkg.router.link({ view: "browse" }));
});
document.getElementById("left-arrow-browse-package").addEventListener("click", function() {
    spkg.router.go(spkg.router.link({
        view: "browse",
        repo: spkg.router.current.repo
    }));
});
document.getElementById("left-arrow-browse-details").addEventListener("click", function() {
    // back to the search results or package list we came from
    spkg.router.back(spkg.action.detailsParent);
});

// show the view the URL points to
spkg.router.render();
