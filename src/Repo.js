// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * The Repo class represents a single repository and the data it contains.
 * The data is retrieved from the respective url in JSON format (see
 * Fetch.js) and stored in
 * the this.data object. The data itself includes a package object, which is a
 * a list of objects of software packages and their details, and also a
 * locations object, which includes information about package locations used
 * in this repository.
 */

class Repo {

    constructor(name, url, version, arch) {
        this.name = name;
        this.url = url;
        this.version = version;
        this.arch = arch;
        // ready: the data is here; failed: it could not be downloaded
        this.ready = false;
        this.failed = false;
        this.description = this.getDescription();
        this.data = null;
        // package name -> list of packages, see indexPackages()
        this.index = null;
        this.getData();
    }

    getData() {
        let that = this;
        fetchRepoData(this.url).then(function (data) {
            console.log("Got data from " + that.url);
            that.data = data;
            that.index = indexPackages(data.packages);
            that.ready = true;
        }).catch(function (err) {
            // the site carries on without this repository
            console.log("Error getting data from " + that.url + ": " +
                        err.message);
            that.failed = true;
        }).then(function () {
            spkg.screen.updateProgressBar(that.version, that.arch);
            spkg.screen.updateRepoNotice();
            spkg.router.dataReady();
        });
    }

    // Has the download finished, successfully or not?
    isDone() {
        return this.ready || this.failed;
    }

    getDescription() {
        let descriptions = {
            "Slackware" : "Official Slackware repository (with dependency information)",
            "Salix" : "Official Salix package repository",
            "Slackware-Extra" : "Extra Slackware package repository",
            "Extra" : "Extra Salix package repository",
            "Xfce-4.18" : "Xfce 4.18 repository",
            "Xfce-4.20" : "Xfce 4.20 repository",
            "Kernel-6.12" : "Linux kernel 6.12 repository",
            "Kernel-6.18" : "Linux kernel 6.18 repository"
        };
        return descriptions[this.name];
    }

    // Find a package by name; verrel ("1.2-1gv") picks a specific version
    // when the repository has more than one.
    getPkg(name, verrel) {
        return findPackage(this.index, name, verrel);
    }

    // Is there more than one package with this name in the repository?
    hasDuplicates(name) {
        let pkgs = this.index.get(name);
        return pkgs !== undefined && pkgs.length > 1;
    }
}
