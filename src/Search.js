// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * Helper functions for searching and sorting packages. They do not touch the
 * DOM or the spkg global, so they can be tested with Node (see test/).
 */

/* global module */

// Compare two packages by name, for use with Array.prototype.sort().
// Array sort is stable, so packages with the same name keep their original
// order (the repository order).
function comparePkgs(a, b) {
    return a.name.localeCompare(b.name);
}

// Split the user's input into lowercase search terms, ignoring terms that
// are too short to be useful.
function getSearchTerms(input) {
    return input.toLowerCase().split(" ").filter(function (term) {
        return term.length > 2;
    });
}

// Return the packages, from all given repositories, whose name or
// descriptions contain every one of the search terms, sorted by name.
// Each returned package gets a reponame property with the name of the
// repository it was found in.
function searchPackages(repos, terms) {
    let results = [];
    for (let repo of repos) {
        for (let pkg of repo.data.packages) {
            let text = (pkg.name + "\n" + pkg.descs + "\n" +
                        pkg.descl).toLowerCase();
            let matchesAll = terms.every(function (term) {
                return text.indexOf(term) >= 0;
            });
            if (matchesAll) {
                pkg.reponame = repo.name;
                results.push(pkg);
            }
        }
    }
    results.sort(comparePkgs);
    return results;
}

// Allow loading this file in Node for testing. In the browser, module is not
// defined and the functions above are globals.
if (typeof module !== "undefined" && module.exports) {
    module.exports = { comparePkgs, getSearchTerms, searchPackages };
}
