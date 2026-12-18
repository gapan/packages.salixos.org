// vim:et:sta:sts=4:sw=4:ts=8:tw=79:

/*
 * Tests for src/Fetch.js. Run with: make test
 */

const test = require("node:test");
const assert = require("node:assert");
const zlib = require("node:zlib");
const {
    fetchRepoData,
    parsePackageData
} = require("../src/Fetch.js");

const DATA = { packages: [{ name: "bash" }], locations: { a: "Base" } };
const JSON_BYTES = Buffer.from(JSON.stringify(DATA));
const GZ_BYTES = zlib.gzipSync(JSON_BYTES);
const URL = "https://example.org/15.0/PACKAGES.json";

function arrayBuffer(buf) {
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
}

// Replace fetch with one that answers from a table of URL -> bytes (or an
// HTTP status), recording the URLs asked for.
function fakeFetch(answers) {
    let asked = [];
    global.fetch = function (url) {
        asked.push(url);
        let answer = answers[url];
        if (answer === undefined) {
            return Promise.reject(new TypeError("network error"));
        }
        if (typeof answer === "number") {
            return Promise.resolve(new Response("not found", { status: answer }));
        }
        return Promise.resolve(new Response(answer));
    };
    return asked;
}

test.afterEach(function () {
    delete global.fetch;
});

// keep the test output free of the fallback messages
console.log = function () {};

test("parsePackageData reads gzipped data", async function () {
    assert.deepStrictEqual(await parsePackageData(arrayBuffer(GZ_BYTES)), DATA);
});

test("parsePackageData reads plain data", async function () {
    assert.deepStrictEqual(await parsePackageData(arrayBuffer(JSON_BYTES)), DATA);
});

test("parsePackageData rejects things that are not package data", async function () {
    await assert.rejects(parsePackageData(arrayBuffer(Buffer.from("<html>"))));
    await assert.rejects(parsePackageData(arrayBuffer(Buffer.from("{}"))));
    await assert.rejects(parsePackageData(
        arrayBuffer(zlib.gzipSync(Buffer.from("[1, 2]")))));
});

test("fetchRepoData uses the .gz file when it is there", async function () {
    let asked = fakeFetch({ [URL + ".gz"]: GZ_BYTES, [URL]: JSON_BYTES });
    assert.deepStrictEqual(await fetchRepoData(URL), DATA);
    assert.deepStrictEqual(asked, [URL + ".gz"]);
});

test("fetchRepoData copes with a server that unpacks the .gz file", async function () {
    let asked = fakeFetch({ [URL + ".gz"]: JSON_BYTES });
    assert.deepStrictEqual(await fetchRepoData(URL), DATA);
    assert.deepStrictEqual(asked, [URL + ".gz"]);
});

test("fetchRepoData falls back to PACKAGES.json", async function () {
    for (let gzAnswer of [404, undefined, Buffer.from("garbage")]) {
        let asked = fakeFetch({ [URL + ".gz"]: gzAnswer, [URL]: JSON_BYTES });
        assert.deepStrictEqual(await fetchRepoData(URL), DATA);
        assert.deepStrictEqual(asked, [URL + ".gz", URL]);
    }
});

test("fetchRepoData fails when neither file can be used", async function () {
    let asked = fakeFetch({ [URL + ".gz"]: 404, [URL]: 404 });
    await assert.rejects(fetchRepoData(URL), /HTTP status 404/);
    assert.deepStrictEqual(asked, [URL + ".gz", URL]);
});

test("fetchRepoData skips the .gz file if gzip can't be unpacked", async function () {
    let saved = global.DecompressionStream;
    delete global.DecompressionStream;
    try {
        let asked = fakeFetch({ [URL + ".gz"]: GZ_BYTES, [URL]: JSON_BYTES });
        assert.deepStrictEqual(await fetchRepoData(URL), DATA);
        assert.deepStrictEqual(asked, [URL]);
    } finally {
        global.DecompressionStream = saved;
    }
});
