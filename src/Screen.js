// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * The Screen class is used to manage movement between different slides in the
 * screen.
 */

class Screen {

    showStartScreen() {
        document.getElementById("screen-upper").setAttribute("style", "display: flex");
        document.getElementById("screen-lower").setAttribute("style", "display: none");
    }

    showResultsScreen() {
        document.getElementById("screen-lower").setAttribute("style", "display: flex");
        document.getElementById("screen-upper").setAttribute("style", "display: none");
    }

    showSlide(slide) {
        let slides = document.getElementsByClassName("slide");
        // first hide all slides
        for (let i = 0; i < slides.length; i++)
            document.getElementById(slides[i].id).setAttribute("style", "display: none");
        // then show the one we want
        document.getElementById(slide).setAttribute("style", "display: block");
    }
    
    /*
    * When showing the search screen, first make sure the search box is
    * empty, focus it and finally scroll to the top.
    */
    clearSearchBox() {
        document.getElementById("search").value = "";
        document.getElementById("search").focus();
    }

    /*
    * Show a short message in a search box's placeholder text for 2 seconds.
    */
    showSearchBoxMessage(box, msg) {
        if (box.dataset.placeholder === undefined) {
            box.dataset.placeholder = box.placeholder;
        }
        box.value = "";
        box.placeholder = msg;
        box.style.fontWeight = "bold";
        // reset everything back to normal after 2 seconds
        clearTimeout(this.searchBoxMessageTimer);
        this.searchBoxMessageTimer = setTimeout(function () {
            box.placeholder = box.dataset.placeholder;
            box.style.fontWeight = "normal";
        }, 2000);
    }

    /*
    * Show a notice about the repositories of the selected version and arch
    * that could not be downloaded, if any.
    */
    updateRepoNotice() {
        let notice = document.getElementById("repo-notice");
        let names = spkg.repoList.failedRepos().map(function (repo) {
            return repo.name;
        });
        if (names.length === 0) {
            notice.style.display = "none";
            return;
        }
        let list = names.length === 1 ? names[0] :
            names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
        notice.textContent = names.length === 1 ?
            "Could not load the " + list + " repository, so its packages " +
            "are not shown. Try reloading the page later." :
            "Could not load the " + list + " repositories, so their " +
            "packages are not shown. Try reloading the page later.";
        notice.style.display = "block";
    }

    updateProgressBar(version, arch) {
        let currentVersion = spkg.repoList.version;
        let currentArch = spkg.repoList.arch;
        if (version === currentVersion && arch === currentArch) {
            if (spkg.repoList.isReady()) {
                this.hideProgressBar();
            } else {
                let progressbar = document.getElementById("searchprogress");
                let totalRepos = spkg.repoList.repoNames.length;
                let readyRepos = spkg.repoList.getNumberOfReadyRepos();
                let width = Math.round(100 * readyRepos / totalRepos) + "%";
                progressbar.style.width = width;
                document.querySelector("#searchprogressbox em").innerHTML = width;
            }
        }
    }

    showProgressBar() {
        document.getElementById("searchprogressbox").style.display = "inline-flex";
        document.getElementById("searchbox").style.display = "none";
        document.getElementById("button-browse").style.display = "none";
    }

    hideProgressBar() {
        document.getElementById("searchprogressbox").style.display = "none";
        document.getElementById("searchbox").style.display = "inline-flex";
        // when hiding the progress bar, set it back to the start
        document.querySelector("#searchprogressbox em").innerHTML = "0%";
        document.getElementById("button-browse").style.display = "flex";
    }
}
