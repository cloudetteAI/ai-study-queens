import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";

function read(path) {
  return readFileSync(new URL("../" + path, import.meta.url), "utf8");
}

function runRedirect({ hostname, pathname, search = "", hash = "" }) {
  let replaced = null;
  const location = {
    hostname,
    pathname,
    search,
    hash,
    replace(url) {
      replaced = url;
    }
  };
  vm.runInNewContext(read("js/redirect.js"), {
    window: { location }
  });
  return replaced;
}

function firstScriptSrc(html) {
  const match = html.match(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/i);
  return match ? match[1] : null;
}

describe("GitHub Pages redirect", () => {
  it("loads as the first external script on both pages with no inline redirect", () => {
    const indexHtml = read("index.html");
    const privacyHtml = read("privacy.html");
    assert.equal(firstScriptSrc(indexHtml), "js/redirect.js?v=20261226a");
    assert.equal(firstScriptSrc(privacyHtml), "js/redirect.js?v=20261226a");
    assert.match(indexHtml, /<script src="js\/redirect\.js\?v=20261226a"><\/script>/);
    assert.match(privacyHtml, /<script src="js\/redirect\.js\?v=20261226a"><\/script>/);
    assert.doesNotMatch(indexHtml, /<script(?![^>]*\bsrc=)[^>]*>[\s\S]*location\.(replace|href)/i);
    assert.doesNotMatch(privacyHtml, /<script(?![^>]*\bsrc=)[^>]*>[\s\S]*location\.(replace|href)/i);
    assert.match(indexHtml, /script-src 'self'/);
    assert.match(privacyHtml, /script-src 'self'/);
  });

  it("redirects the old GitHub Pages home URL and preserves query and hash", () => {
    assert.equal(
      runRedirect({
        hostname: "cloudetteai.github.io",
        pathname: "/ai-study-queens/",
        search: "?pace=4-week",
        hash: "#landing-main"
      }),
      "https://ai-study-group-hub-17fe5.web.app/?pace=4-week#landing-main"
    );
    assert.equal(
      runRedirect({
        hostname: "cloudetteai.github.io",
        pathname: "/ai-study-queens/"
      }),
      "https://ai-study-group-hub-17fe5.web.app/"
    );
  });

  it("maps GitHub Pages privacy.html to the Firebase privacy page", () => {
    assert.equal(
      runRedirect({
        hostname: "cloudetteai.github.io",
        pathname: "/ai-study-queens/privacy.html",
        search: "?from=invite",
        hash: "#privacy-main"
      }),
      "https://ai-study-group-hub-17fe5.web.app/privacy.html?from=invite#privacy-main"
    );
  });

  it("does not redirect Firebase Hosting or local development hosts", () => {
    [
      "ai-study-group-hub-17fe5.web.app",
      "ai-study-group-hub-17fe5.firebaseapp.com",
      "localhost",
      "127.0.0.1"
    ].forEach((hostname) => {
      assert.equal(
        runRedirect({
          hostname,
          pathname: "/privacy.html",
          search: "?x=1",
          hash: "#top"
        }),
        null,
        hostname
      );
    });
  });
});
