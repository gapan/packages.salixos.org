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
        // only 14.2 has the Extra repo
        if (this.version === "14.2" || this.version === "15.0") {
            this.repoNames.push("Extra");
        }
        // and only 15.0 has the xfce4.18 repo
        if (this.version === "15.0") {
            this.repoNames.push("Xfce-4.18");
            this.repoNames.push("Xfce-4.20");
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
        }
        return url + '/';
    }

    getJSONURL(repo) {
        return this.getURL(repo) + "PACKAGES.json";
    }

    isReady() {
        if (this.getNumberOfReadyRepos() === this.repos.length) {
            return true;
        } else {
            return false;
        }
    }

    getNumberOfReadyRepos() {
        let n = 0;
        for (let i = 0; i < this.repos.length; i++) {
            let repo = this.repos[i];
            if (repo.ready) {
                n++;
            }
        }
        return n;
    }

    getRepo(name) {
        for (let i = 0; i < this.repos.length; i++) {
            let repo = this.repos[i];
            if (repo.name === name) {
                return repo;
            }
        }
        return null;
    }
}
