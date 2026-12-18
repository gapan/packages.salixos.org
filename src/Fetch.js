// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * Downloading a repository's package data. The gzipped PACKAGES.json.gz is
 * tried first, as it is several times smaller and is served as is by every
 * mirror, and the plain PACKAGES.json if that does not work.
 *
 * These functions do not touch the DOM, so they can be tested with Node.
 */

/* global module */

// How long to wait for a server to start answering, in milliseconds. Once
// it does, the download itself can take as long as it needs, as large files
// on slow connections are fine.
const FETCH_TIMEOUT = 30000;

// Download and parse the package data of a repository, given the URL of its
// PACKAGES.json. Returns a Promise of the data.
function fetchRepoData(url, timeout) {
    if (typeof DecompressionStream === "undefined") {
        // this browser can't unpack gzip
        return fetchPackageData(url, timeout);
    }
    return fetchPackageData(url + ".gz", timeout).catch(function (err) {
        console.log("Could not use " + url + ".gz (" + err.message +
                    "), trying " + url);
        return fetchPackageData(url, timeout);
    });
}

// Download and parse one file of package data, giving up if the server
// doesn't start answering within timeout milliseconds (FETCH_TIMEOUT by
// default). Returns a Promise of the data.
function fetchPackageData(url, timeout) {
    if (timeout === undefined) {
        timeout = FETCH_TIMEOUT;
    }
    let controller = typeof AbortController === "undefined" ?
        null : new AbortController();
    let timer;
    let answer = new Promise(function (resolve, reject) {
        timer = setTimeout(function () {
            if (controller) {
                // stop the request too, not just stop waiting for it
                controller.abort();
            }
            reject(new Error("no answer after " + timeout / 1000 +
                             " seconds"));
        }, timeout);
        fetch(url, controller ? { signal: controller.signal } : {})
            .then(resolve, reject);
    });
    return answer.then(function (response) {
        clearTimeout(timer);
        if (!response.ok) {
            throw new Error("HTTP status " + response.status);
        }
        return response.arrayBuffer();
    }, function (err) {
        clearTimeout(timer);
        throw err;
    }).then(parsePackageData);
}

// Parse package data from the bytes of a file, gzipped or not. Some servers
// have the browser unpack .gz files by itself, so we look at the bytes
// rather than the file name. Returns a Promise of the data.
function parsePackageData(buffer) {
    let bytes = new Uint8Array(buffer);
    let text;
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
        let stream = new Response(buffer).body.pipeThrough(
            new DecompressionStream("gzip"));
        text = new Response(stream).text();
    } else {
        text = Promise.resolve(new TextDecoder().decode(bytes));
    }
    return text.then(function (t) {
        let data = JSON.parse(t);
        if (!data || !Array.isArray(data.packages) ||
            typeof data.locations !== "object") {
            throw new Error("not package data");
        }
        return data;
    });
}

// Allow loading this file in Node for testing. In the browser, module is not
// defined and the functions above are globals.
if (typeof module !== "undefined" && module.exports) {
    module.exports = { fetchRepoData, fetchPackageData, parsePackageData };
}
