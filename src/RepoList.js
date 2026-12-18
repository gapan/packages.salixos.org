// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * The RepoList class is used to gather all the repositories that are used for
 * each version/architecture combination into a single entity.
 */

class RepoList {

    constructor(version, arch) {
        this.version = version;
        this.arch = arch;
        this.mirror = "https://download.salixos.org/";
        this.repoNames = ["Salix", "Slackware", "Slackware-Extra"];
        // only 15.0 has the Extra repo
        if (this.version === "15.0") {
            this.repoNames.push("Extra");
        }
        // and only 15.0 has the xfce4.18 and xfce4.20 repos
        if (this.version === "15.0") {
            this.repoNames.push("Xfce-4.18");
            this.repoNames.push("Xfce-4.20");
        }
        // the newer kernel repos are only there for 15.0 on x86_64
        if (this.version === "15.0" && this.arch === "x86_64") {
            this.repoNames.push("Kernel-6.12");
            this.repoNames.push("Kernel-6.18");
        }
        // loading a new repo, so show the progress bar
        spkg.screen.showProgressBar();
        // now load the repo data
        this.repos = [];
        for (let i = 0; i < this.repoNames.length; i++) {
            let repoName = this.repoNames[i];
            this.repos.push(new Repo(repoName, this.getJSONURL(repoName), this.version, this.arch));
        }
    }

    getURL(repo) {
        let url = this.mirror + this.arch + "/";
        if (repo === "Salix") {
            url += this.version;
        } else if (repo === "Slackware") {
            url += "slackware-" + this.version; 
        } else if (repo === "Slackware-Extra") {
            url += "slackware-" + this.version + "/extra";
        } else if (repo === "Extra") {
            url += "extra-" + this.version;
        } else if (repo === "Xfce-4.18") {
            url += "xfce4.18-" + this.version;
        } else if (repo === "Xfce-4.20") {
            url += "xfce4.20-" + this.version;
        } else if (repo === "Kernel-6.12") {
            url += "kernel6.12-" + this.version;
        } else if (repo === "Kernel-6.18") {
            url += "kernel6.18-" + this.version;
        }
        return url + '/';
    }

    getJSONURL(repo) {
        return this.getURL(repo) + "PACKAGES.json";
    }

    // Have all downloads finished? Repositories that failed to download are
    // left out (see loadedRepos), so this does not wait for them.
    isReady() {
        return this.getNumberOfReadyRepos() === this.repos.length;
    }

    // The number of repositories whose download has finished, for the
    // progress bar.
    getNumberOfReadyRepos() {
        return this.repos.filter(function (repo) {
            return repo.isDone();
        }).length;
    }

    // The repositories whose data is here.
    loadedRepos() {
        return this.repos.filter(function (repo) {
            return repo.ready;
        });
    }

    // The repositories whose data could not be downloaded.
    failedRepos() {
        return this.repos.filter(function (repo) {
            return repo.failed;
        });
    }

    // Find a repository whose data is here, by name.
    getRepo(name) {
        for (let repo of this.loadedRepos()) {
            if (repo.name === name) {
                return repo;
            }
        }
        return null;
    }
}
