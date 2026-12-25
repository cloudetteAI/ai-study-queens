import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { spawnSync } from "node:child_process";

function read(path) {
  return readFileSync(new URL("../" + path, import.meta.url), "utf8");
}

describe("AI Study Group Firebase frontend", () => {
  it("keeps required branding and omits private names", () => {
    const html = read("index.html") + read("privacy.html") + read("README.md");
    assert.match(html, /AI Study Group/);
    assert.match(html, /Currently studying for: Google Cloud Generative AI Leader/);
    assert.match(html, /Study Group Practice Pre-Test/);
    assert.match(html, /Women &amp; Wine|Women & Wine/);
    const blocked = ["Chri" + "stie", "Clou" + "dette", "Aera" + "meli", "to make honey " + "from air"];
    blocked.forEach((term) => {
      assert.equal(html.toLowerCase().includes(term.toLowerCase()), false);
    });
  });

  it("points config and hosting at the provisioned Firebase project", () => {
    const config = JSON.parse(read("config.json"));
    const firebaserc = JSON.parse(read(".firebaserc"));
    const hosting = JSON.parse(read("firebase.json"));
    assert.equal(config.projectId, "ai-study-group-hub-17fe5");
    assert.equal(config.authDomain, "ai-study-group-hub-17fe5.firebaseapp.com");
    assert.equal(firebaserc.projects.default, "ai-study-group-hub-17fe5");
    assert.equal(hosting.hosting.public, ".");
    assert.ok(hosting.hosting.ignore.includes("infra/**"));
    assert.ok(hosting.hosting.ignore.includes("scripts/**"));
  });

  it("hardens Firestore rules for profiles, weekly posts, help board, and progress board", () => {
    const rules = read("firestore.rules");
    assert.match(rules, /allow read, write: if request\.auth != null && request\.auth\.uid == userId/);
    assert.match(rules, /value\.size\(\) >= 1 && value\.size\(\) <= 7/);
    assert.match(rules, /validNickname\(request\.resource\.data\.nickname\)/);
    assert.match(rules, /match \/courses\/\{courseId\}\/helpBoard\/\{questionId\}/);
    assert.match(rules, /match \/replies\/\{replyId\}/);
    assert.match(rules, /match \/courses\/\{courseId\}\/board\/\{userId\}/);
    assert.match(rules, /allow read: if request\.auth != null;/);
    assert.match(rules, /request\.resource\.data\.nickname\.size\(\) <= 7/);
    assert.match(rules, /!\('email' in request\.resource\.data\)/);
    assert.match(rules, /allow read, write: if false;/);
  });

  it("keeps header Sign in with Google visible on the landing page and hub", () => {
    const html = read("index.html");
    const css = read("styles.css");
    assert.match(html, /<div class="auth-actions" id="auth-actions"><\/div>/);
    assert.doesNotMatch(html, /auth-actions hub-only" id="auth-actions"/);
    assert.match(html, /id="auth-actions-landing"/);
    assert.match(html, /id="auth-actions-toolbar"/);
    assert.match(css, /body\.is-landing \.platform-top/);
    assert.match(css, /#auth-actions/);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(ids.length, new Set(ids).size);
  });

  it("enforces 7-character display names and signed-out board prompts", () => {
    const html = read("index.html");
    const platform = read("js/platform.js");
    assert.match(html, /id="profile-nickname" maxlength="7"/);
    assert.match(html, /Sign in with Google to ask a question or help out/);
    assert.match(html, /Sign in with Google to see the group progress board and track alongside everyone/);
    assert.match(platform, /signInWithPopup/);
    assert.match(platform, /signInWithRedirect/);
    assert.match(platform, /helpBoard/);
    assert.match(platform, /courses", state\.courseId, "board"/);
  });

  it("updates CSP for Firebase Auth, Google Sign-In, and Firestore", () => {
    const pages = read("index.html") + read("privacy.html");
    [
      "https://www.gstatic.com",
      "https://accounts.google.com",
      "https://apis.google.com",
      "https://ai-study-group-hub-17fe5.firebaseapp.com",
      "https://firestore.googleapis.com",
      "https://identitytoolkit.googleapis.com",
      "https://securetoken.googleapis.com"
    ].forEach((origin) => {
      assert.match(pages, new RegExp(origin.replace(/\./g, "\\.")));
    });
    assert.doesNotMatch(pages, /amazoncognito|execute-api/);
  });

  it("passes JavaScript syntax checks", () => {
    [
      "app.js",
      "js/platform.js",
      "js/firebase-init.js",
      "js/redirect.js",
      "js/pace.js",
      "js/catalog.js",
      "js/course-genai-leader.js",
      "js/main.js"
    ].forEach((file) => {
      const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
      assert.equal(result.status, 0, result.stderr || file);
    });
  });
});
