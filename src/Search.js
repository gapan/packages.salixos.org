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

// The most search results drawn at once. Broad searches can match thousands
// of packages, which is slow to show and not useful to read.
const MAX_SEARCH_RESULTS = 500;

// How well a package's name matches the search terms, for sorting results:
// 0 if it is one of the terms, 1 if it starts with one, 2 if it contains
// one, and 3 if only the descriptions match.
function matchRank(pkg, terms) {
    let name = pkg.name.toLowerCase();
    let rank = 3;
    for (let term of terms) {
        let pos = name.indexOf(term);
        if (name === term) {
            return 0;
        } else if (pos === 0) {
            rank = Math.min(rank, 1);
        } else if (pos > 0) {
            rank = Math.min(rank, 2);
        }
    }
    return rank;
}

// Return the packages, from all given repositories, whose name or
// descriptions contain every one of the search terms: best name matches
// first (see matchRank), then by name. Each returned package gets a reponame
// property with the name of the repository it was found in.
function searchPackages(repos, terms) {
    let results = [];
    // without any terms everything would match
    if (terms.length === 0) {
        return results;
    }
    for (let repo of repos) {
        for (let pkg of repo.data.packages) {
            let text = (pkg.name + "\n" + pkg.descs + "\n" +
                        pkg.descl).toLowerCase();
            let matchesAll = terms.every(function (term) {
                return text.indexOf(term) >= 0;
            });
            if (matchesAll) {
                pkg.reponame = repo.name;
                results.push({ pkg: pkg, rank: matchRank(pkg, terms) });
            }
        }
    }
    results.sort(function (a, b) {
        return a.rank - b.rank || comparePkgs(a.pkg, b.pkg);
    });
    return results.map(function (result) {
        return result.pkg;
    });
}

// Return a Map from package name to the list of packages with that name.
// A repository can contain the same package more than once, in different
// versions.
function indexPackages(packages) {
    let index = new Map();
    for (let pkg of packages) {
        if (!index.has(pkg.name)) {
            index.set(pkg.name, []);
        }
        index.get(pkg.name).push(pkg);
    }
    return index;
}

// Find a package in an index made by indexPackages(). verrel ("1.2-1gv")
// picks a specific version when there is more than one. If it is not given,
// or no longer exists, the first package with that name is returned.
function findPackage(index, name, verrel) {
    let pkgs = index.get(name);
    if (!pkgs) {
        return null;
    }
    if (verrel) {
        for (let pkg of pkgs) {
            if (pkg.ver + "-" + pkg.rel === verrel) {
                return pkg;
            }
        }
    }
    return pkgs[0];
}

// Dependencies are listed by name only. To find the package a dependency
// refers to, these repositories are searched in order, depending on the
// repository of the package itself.
const DEP_REPO_ORDER = {
    "Salix": ["Salix", "Slackware", "Slackware-Extra", "Extra"],
    "Extra": ["Extra", "Salix", "Slackware", "Slackware-Extra"],
    "Slackware": ["Slackware"],
    "Slackware-Extra": ["Slackware-Extra", "Slackware"],
    // Xfce 4.18 and 4.20 are never installed together, so neither one is
    // searched for the dependencies of the other
    "Xfce-4.18": ["Xfce-4.18", "Salix", "Extra", "Slackware", "Slackware-Extra"],
    "Xfce-4.20": ["Xfce-4.20", "Salix", "Extra", "Slackware", "Slackware-Extra"],
    // the kernel repositories have no dependencies, and are not searched
    // for the dependencies of other repositories either
    "Kernel-6.12": [],
    "Kernel-6.18": []
};

// Return the repository names to search, in order, for the dependencies of
// a package in the repository reponame.
function depRepoOrder(reponame) {
    return DEP_REPO_ORDER[reponame] || [reponame];
}

// Allow loading this file in Node for testing. In the browser, module is not
// defined and the functions above are globals.
if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        comparePkgs,
        getSearchTerms,
        matchRank,
        searchPackages,
        indexPackages,
        findPackage,
        depRepoOrder
    };
}
