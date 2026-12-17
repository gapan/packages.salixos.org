// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * The Repo class represents a single repository and the data it contains.
 * The data is retrieved from the respective url in JSON format and stored in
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
        this.ready = false;
        this.description = this.getDescription();
        this.data = null;
        // package name -> list of packages, see indexPackages()
        this.index = null;
        this.getData();
    }

    getData() {
        let xhr = new XMLHttpRequest();
        xhr.open("GET", this.url);
        let that = this;
        xhr.addEventListener("readystatechange", function (ev) {
            if (xhr.readyState == 4) {
                if ( (xhr.status>=200 && xhr.status<300) || xhr.status===304 ) {
                    // Data received succesfully
                    console.log("Got data from " + that.url);
                    that.data = JSON.parse(xhr.responseText);
                    that.index = indexPackages(that.data.packages);
                    that.ready = true;
                    spkg.screen.updateProgressBar(that.version, that.arch);
                    spkg.router.dataReady();
                } else {
                    // Oops. There was an error getting the data.
                    console.log("Error getting data from " + that.url);
                    document.getElementById("search").placeholder =
                        "Error retrieving data. Try reloading the page. :(";
                }
            }
        });
        xhr.send();   
    }

    getDescription() {
        let descriptions = {
            "Slackware" : "Official Slackware repository (with dependency information)",
            "Salix" : "Official Salix package repository",
            "Slackware-Extra" : "Extra Slackware package repository",
            "Extra" : "Extra Salix package repository",
            "Xfce-4.18" : "Xfce 4.18 repository",
            "Xfce-4.20" : "Xfce 4.20 repository"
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
