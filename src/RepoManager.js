// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * The RepoManager class is used to (surpise!) manage the repositories data.
 * It syncs changes made in the select elements for version and arch and
 * creates new repositories if needed.
 * Once a repository is created, it stores it in memory for future use. In
 * that way, if the user wants to switch back to it during the same
 * session, the data won't have to be downloaded twice.
 */

class RepoManager {

    constructor() {
        let version;
        let arch;
        // a link to a view names the version and arch to use; otherwise use
        // the ones from localStorage if they're there
        let route = parseRoute(location.hash);
        if (route.version && this.isAvailable(route.version, route.arch)) {
            version = route.version;
            arch = route.arch;
        } else {
            version = localStorage.getItem("version");
            arch = localStorage.getItem("arch");
            // the stored ones may be no longer offered (like an old
            // version): use the default (first) option then
            if (!this.hasOption("search-ver", version)) {
                version = document.getElementById("search-ver").value;
            }
            if (!this.hasOption("search-arch", arch)) {
                arch = document.getElementById("search-arch").value;
            }
        }
        document.getElementById("search-ver").value = version;
        document.getElementById("search-arch").value = arch;
        localStorage.setItem("version", version);
        localStorage.setItem("arch", arch);
        this.repoStore = {};
        spkg.repoList = new RepoList(version, arch);
        // let's store the repo data in memory so we don't retrieve them
        // every time another repo is selected.
        this.repoStore[version + arch] = spkg.repoList;
    }

    // Check that a version and arch are offered in the select elements.
    isAvailable(version, arch) {
        return this.hasOption("search-ver", version) &&
            this.hasOption("search-arch", arch);
    }

    // Check that a select element has an option with this value.
    hasOption(id, value) {
        let options = document.getElementById(id).options;
        for (let i = 0; i < options.length; i++) {
            if (options[i].value === value) {
                return true;
            }
        }
        return false;
    }

    // Switch to a version and arch, for example when opening a link.
    select(version, arch) {
        if (version === spkg.repoList.version && arch === spkg.repoList.arch) {
            return;
        }
        document.getElementById("search-ver").value = version;
        document.getElementById("search-arch").value = arch;
        this.setRepoFromSearchPage();
    }

    setRepoFromSearchPage() {
        let version = document.getElementById("search-ver").value;
        let arch = document.getElementById("search-arch").value;
        localStorage.setItem("version", version);
        localStorage.setItem("arch", arch);
        this.syncRepoSelections(version, arch);
    }

    syncRepoSelections(version, arch) {
        // only create a new RepoList if it's not in memory
        if (!this.repoStore[version + arch]) {
            this.repoStore[version + arch] = new RepoList(version, arch);
        }
        spkg.repoList = this.repoStore[version + arch];
        spkg.screen.updateRepoNotice();
        // show the progress bar for this version and arch, not the one we
        // switched away from, which may still be downloading
        if (spkg.repoList.isReady()) {
            spkg.screen.hideProgressBar();
        } else {
            spkg.screen.showProgressBar();
            spkg.screen.updateProgressBar(version, arch);
        }
    }
}
