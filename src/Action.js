// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * The Action class is responsible for reacting to user interaction with the
 * web app and for drawing the views. Clicking on items only follows a link
 * (see Router.js); show() then draws the view the link points to.
 */

class Action {

    constructor() {
        // where the back arrow of the package details goes, if going back
        // in the history would leave the app
        this.detailsParent = "";
    }

    // Executed when clicking a Search button or pressing enter in a search
    // box: the one on the start screen or the one above search results.
    pkgSearch(searchBox) {
        let terms = getSearchTerms(searchBox.value);
        if (terms.length === 0) {
            // if the terms to search for are too short, show a
            // warning message in the input placeholder text for
            // 2 seconds and do not perform any searching
            spkg.screen.showSearchBoxMessage(searchBox, "Search terms are too short!");
            return;
        }
        if (!spkg.repoList.isReady()) {
            spkg.screen.showSearchBoxMessage(searchBox, "Oops! Data not downloaded yet!");
            return;
        }
        searchBox.value = "";
        spkg.router.go(spkg.router.link({
            view: "search",
            query: terms.join(" ")
        }));
    }

    // Draw the view of a route (other than the start screen).
    show(route) {
        let title;
        if (route.view === "search") {
            this.showSearchResults(route.query);
            title = route.query;
        } else if (route.view === "pkg") {
            this.showPkg(route.repo, route.name, route.verrel);
            title = route.name;
        } else if (route.loc) {
            this.showPackages(route.repo, route.loc);
            title = route.repo + " / " + route.loc;
        } else if (route.repo) {
            this.showLocations(route.repo);
            title = route.repo;
        } else {
            this.showRepos();
            title = "Browse";
        }
        document.title = title + " - Salix Package Search";
        spkg.screen.showResultsScreen();
    }

    showSearchResults(query) {
        // show the search in the box above the results, to refine it
        document.getElementById("results-search").value = query;
        let packageList = searchPackages(spkg.repoList.loadedRepos(),
                                         getSearchTerms(query));
        let iHTML = "";
        if (packageList.length === 0) {
            iHTML = this.messageHTML("No results found!");
        } else if (packageList.length > MAX_SEARCH_RESULTS) {
            iHTML = "<p class=\"results-note\">Showing the first " +
                MAX_SEARCH_RESULTS + " of " + packageList.length +
                " results. Add another word to narrow your search.</p>";
        }
        for (let pkg of packageList.slice(0, MAX_SEARCH_RESULTS)) {
            iHTML += this.pkgItemHTML(pkg, pkg.reponame);
        }
        document.getElementById("slide-search-results-items").innerHTML = iHTML;
        spkg.screen.showSlide("slide-search-results");
    }

    showRepos() {
        let iHTML = "";
        for (let repo of spkg.repoList.loadedRepos()) {
            iHTML += this.itemHTML(
                spkg.router.link({ view: "browse", repo: repo.name }),
                repo.name, repo.description);
        }
        document.getElementById("repo-list").innerHTML = iHTML;
        spkg.screen.showSlide("slide-browse-repo");
    }

    showLocations(reponame) {
        let repo = spkg.repoList.getRepo(reponame);
        let iHTML = "";
        if (!repo) {
            iHTML = this.messageHTML("Repository not found!");
        } else {
            let keys = Object.keys(repo.data.locations);
            keys.sort();
            for (let loc of keys) {
                iHTML += this.itemHTML(
                    spkg.router.link({ view: "browse", repo: reponame, loc: loc }),
                    loc, repo.data.locations[loc]);
            }
        }
        document.getElementById("slide-browse-location-items").innerHTML = iHTML;
        spkg.screen.showSlide("slide-browse-location");
    }

    showPackages(reponame, loc) {
        let repo = spkg.repoList.getRepo(reponame);
        let packageList = [];
        if (repo) {
            packageList = repo.data.packages.filter(function (pkg) {
                return pkg.loc === loc;
            });
            // sort packageList by package name
            packageList.sort(comparePkgs);
        }
        let iHTML = "";
        if (packageList.length === 0) {
            iHTML = this.messageHTML("No packages found!");
        }
        for (let pkg of packageList) {
            iHTML += this.pkgItemHTML(pkg, reponame);
        }
        document.getElementById("slide-browse-package-items").innerHTML = iHTML;
        spkg.screen.showSlide("slide-browse-package");
    }

    showPkg(reponame, pkgname, verrel) {
        let repo = spkg.repoList.getRepo(reponame);
        let pkg = repo ? repo.getPkg(pkgname, verrel) : null;
        let pkgDetails = document.getElementById("slide-browse-details-item");
        if (pkg) {
            pkgDetails.innerHTML = this.getPkgInnerHTML(pkg, reponame);
            this.detailsParent = spkg.router.link({
                view: "browse", repo: reponame, loc: pkg.loc
            });
        } else {
            pkgDetails.innerHTML = this.messageHTML("Package not found!");
            this.detailsParent = spkg.router.link({
                view: "browse", repo: repo ? reponame : undefined
            });
        }
        spkg.screen.showSlide("slide-browse-details");
    }

    // HTML for an item in a list, linking to href.
    itemHTML(href, name, description) {
        return "<a class=\"item\" href=\"" + escapeHtml(href) + "\">" +
            "<p class=\"name\">" + escapeHtml(name) + "</p>" +
            "<p class=\"description\">" + escapeHtml(description || "") +
            "</p></a>";
    }

    // HTML for a package in a list, linking to its details.
    pkgItemHTML(pkg, reponame) {
        return "<a class=\"item\" href=\"" +
            escapeHtml(this.pkgLink(pkg, reponame)) + "\"><div>" +
            "<p class=\"name\">" + escapeHtml(pkg.name) + "</p>" +
            "<p class=\"version\">" + escapeHtml(pkg.ver) + "</p>" +
            "<p class=\"release\">" + escapeHtml(pkg.rel) + "</p>" +
            "</div><p class=\"description\">" + escapeHtml(pkg.descs) +
            "</p></a>";
    }

    messageHTML(msg) {
        return "<div id=\"noresults\">" + escapeHtml(msg) + "</div>";
    }

    // The URL hash of a package's details. The version is only included
    // if the repository has more than one package with the same name.
    pkgLink(pkg, reponame) {
        let route = { view: "pkg", repo: reponame, name: pkg.name };
        if (spkg.repoList.getRepo(reponame).hasDuplicates(pkg.name)) {
            route.verrel = pkg.ver + "-" + pkg.rel;
        }
        return spkg.router.link(route);
    }

    getPkgInnerHTML(pkg, reponame) {
        let version = spkg.repoList.version;
        let arch = spkg.repoList.arch;
        let url = spkg.repoList.getURL(reponame);
        let info = function (label, value) {
            return "<div class=\"info\"><h1>" + label + ":</h1><p>" +
                escapeHtml(value) + "</p></div>";
        };
        let iHTML = "";
        iHTML += info("Name", pkg.name);
        iHTML += info("Version", pkg.ver);
        iHTML += info("Release", pkg.rel);
        iHTML += info("Repository", reponame + " " + version + " (" + arch + ")");
        iHTML += info("Location", pkg.loc);
        iHTML += info("Package Size", pkg.sizec);
        iHTML += info("Installed Size", pkg.sizeu);
        iHTML += "<div class=\"download\"><p><a href=\"";
        iHTML += escapeHtml(url + pkg.path) + "\" type=\"application/octet-stream\" download>Download</a> <a href=\"";
        iHTML += escapeHtml(url + pkg.source) + "\">Source</a></p>";
        iHTML += "<div class=\"text\"><p><i>Right click on the Download link and select Save as...</i></p></div>";
        iHTML += "</div>";
        iHTML += "<div class=\"info\"><h1>Description:</h1>";
        iHTML += "<div class=\"text\"><p>";
        iHTML += escapeHtml(pkg.descs) + "</p><p>";
        iHTML += escapeHtml(pkg.descl) + "</p></div></div>";
        // show each list only if there is one
        iHTML += this.depListHTML("Dependencies", pkg.deps, reponame);
        iHTML += this.depListHTML("Suggests", pkg.sug, reponame);
        iHTML += this.depListHTML("Conflicts", pkg.con, reponame);
        return iHTML;
    }

    // HTML for a list of dependencies (or suggested or conflicting
    // packages) of a package in the repository reponame. An entry in the
    // list can be a group of alternatives, any of which will do.
    depListHTML(label, list, reponame) {
        if (!list) {
            return "";
        }
        let iHTML = "<div class=\"info\"><h1>" + label + ":</h1><div class=\"deps\">";
        for (let dep of list) {
            if (dep instanceof Array) {
                iHTML += "<div class=\"depgroup\">";
                for (let alt of dep) {
                    iHTML += this.depHTML(alt, reponame);
                }
                iHTML += "</div>";
            } else {
                iHTML += this.depHTML(dep, reponame);
            }
        }
        return iHTML + "</div></div>";
    }

    // HTML for a dependency (or suggested or conflicting package) of a
    // package in the repository reponame: a link to its details, or plain
    // text if it is not found (see depRepoOrder for where we look).
    depHTML(name, reponame) {
        for (let repoName of depRepoOrder(reponame)) {
            let repo = spkg.repoList.getRepo(repoName);
            if (repo) {
                let pkg = repo.getPkg(name);
                if (pkg) {
                    return "<a href=\"" + escapeHtml(this.pkgLink(pkg, repoName)) +
                        "\">" + escapeHtml(name) + "</a> ";
                }
            }
        }
        return "<span class=\"missing\" title=\"Not found in the repositories\">" +
            escapeHtml(name) + "</span> ";
    }
}
