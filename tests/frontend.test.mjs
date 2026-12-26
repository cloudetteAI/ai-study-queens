import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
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
    assert.match(rules, /function isModerator\(\)/);
    assert.match(rules, /request\.auth\.token\.email_verified == true/);
    assert.match(rules, /match \/likes\/\{likeId\}/);
    assert.match(rules, /likeId == request\.auth\.uid/);
    assert.match(rules, /validCourseTag/);
    assert.match(rules, /canDeleteOwnOrModerate\(\)/);
    assert.match(rules, /function validPhotoAvatar/);
    assert.match(rules, /value\.size\(\) <= 70000/);
    assert.match(rules, /data:image\/webp;base64/);
    assert.match(rules, /data:image\/jpeg;base64/);
    assert.match(rules, /data:image\/png;base64/);
    assert.match(rules, /validPresetAvatar\(value\) \|\| validPhotoAvatar\(value\)/);
    assert.match(rules, /function validPace\(value\)/);
    assert.match(rules, /value in \['2-week', '4-week'\]/);
    assert.match(rules, /validOptionalPace\(\)/);
    assert.match(rules, /hasOnly\(\['nickname', 'avatar', 'accentColor', 'progress', 'pace', 'updatedAt'\]\)/);
    assert.match(rules, /icie\.aerameli@gmail\.com/);
  });

  it("keeps the moderator email out of public HTML, CSS, and JS", () => {
    const publicFiles = [
      "index.html",
      "privacy.html",
      "styles.css",
      "app.js",
      "js/platform.js",
      "js/firebase-init.js",
      "js/redirect.js",
      "js/pace.js",
      "js/catalog.js",
      "js/course-genai-leader.js",
      "js/cyborg-avatar.js",
      "js/drawer-swipe.js",
      "js/main.js",
      "README.md"
    ].map(read).join("\n");
    const blocked = [
      "icie.aerameli" + "@gmail.com",
      "Chri" + "stie",
      "Clou" + "dette",
      "Aera" + "meli",
      "to make honey " + "from air"
    ];
    const scanned = publicFiles.toLowerCase().replaceAll("cloudetteai.github.io", "");
    blocked.forEach((term) => {
      assert.equal(scanned.includes(term.toLowerCase()), false, term);
    });
    const platform = read("js/platform.js");
    assert.match(platform, /crypto\.subtle\.digest\("SHA-256"/);
    assert.match(platform, /e9b81c2740219325f6baa6275d6e006da74e3e92408c03c812df5b15fb9d3303/);
    assert.match(platform, /emailVerified/);
  });

  it("adds a courses table, tagged comments, and a personal progress sidebar", () => {
    const html = read("index.html");
    const css = read("styles.css");
    const platform = read("js/platform.js");
    const app = read("app.js");
    assert.match(html, /id="hub-courses-table"/);
    assert.match(html, /id="courses-table-body"/);
    assert.match(html, /id="progress-sidebar"/);
    assert.match(html, /id="comment-course-select"/);
    assert.match(html, /id="comment-course-filter"/);
    assert.match(html, /data-platform="toggle-progress"/);
    assert.match(css, /max-width: 759px/);
    assert.match(css, /\.progress-sidebar/);
    assert.match(css, /@media \(min-width: 760px\)/);
    assert.match(platform, /toggle-like/);
    assert.match(platform, /likes/);
    assert.match(platform, /courseTag/);
    assert.match(platform, /text: "Guest"/);
    assert.match(platform, /Progress stays on this device until you sign in/);
    assert.match(app, /renderCoursesTable/);
    assert.match(app, /jump-discuss/);
    assert.match(app, /getProgressView/);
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
    assert.match(html, /Sign in with Google to use the Chat Room/);
    assert.match(html, /Sign in with Google to see the group progress board/);
    assert.match(html, /id="hub-nav"/);
    assert.match(html, /Chat Room/);
    assert.doesNotMatch(html, /id="bottom-nav"/);
    assert.doesNotMatch(html, /id="desktop-nav"/);
    assert.match(read("app.js"), /label: "Chat Room"/);
    assert.doesNotMatch(read("app.js"), /label: "Help"/);
    assert.match(read("styles.css"), /position: sticky/);
    assert.match(read("styles.css"), /\.hub-nav/);
    assert.match(read("styles.css"), /scroll-margin-top: calc\(var\(--sticky-header-h\)/);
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
    assert.match(pages, /img-src 'self' data: https:/);
    assert.match(pages, /media-src 'self'/);
    const hosting = JSON.parse(read("firebase.json"));
    const csp = hosting.hosting.headers[0].headers.find((header) => header.key === "Content-Security-Policy");
    assert.ok(csp);
    assert.match(csp.value, /img-src 'self' data: https:/);
    assert.match(csp.value, /media-src 'self'/);
    assert.doesNotMatch(csp.value, /unsafe-inline|unsafe-eval|\*/);
  });

  it("features the honey cyborg intro video and cyborg photo avatar studio", () => {
    const html = read("index.html");
    const css = read("styles.css");
    const platform = read("js/platform.js");
    const videoPath = new URL("../assets/honey-cyborg-intro.mp4", import.meta.url);
    const posterPath = new URL("../assets/honey-cyborg-poster.jpg", import.meta.url);
    assert.equal(existsSync(videoPath), true);
    assert.equal(existsSync(posterPath), true);
    assert.ok(statSync(videoPath).size > 3500000);
    assert.ok(statSync(posterPath).size > 10000);
    assert.match(html, /<video[\s\S]*id="honey-cyborg-intro"/);
    assert.match(html, /src="assets\/honey-cyborg-intro\.mp4"/);
    assert.match(html, /poster="assets\/honey-cyborg-poster\.jpg"/);
    assert.match(html, /<video[\s\S]*controls/);
    assert.match(html, /<video[\s\S]*playsinline/);
    assert.match(html, /preload="metadata"/);
    assert.match(html, /id="learning-hero-card"/);
    assert.match(html, /class="intro-video-card"/);
    assert.match(html, /id="intro-video-title">Welcome</);
    assert.doesNotMatch(html, /learning-hero-card intro-video-card/);
    assert.doesNotMatch(html, /21-second|15-second|21s|compact intro|welcome video card|Q&amp;A board/);
    const hubStart = html.indexOf('id="hub-shell"');
    const videoIndex = html.indexOf("<video");
    const heroIndex = html.indexOf('<header class="hero">');
    assert.ok(hubStart >= 0 && videoIndex > hubStart && videoIndex < heroIndex);
    assert.doesNotMatch(html, /assets\/honey-cyborg-learning\.jpg/);
    assert.match(html, /id="cyborg-photo-input"/);
    assert.match(html, /accept="image\/\*"/);
    assert.match(html, /id="cyborg-preview-canvas"/);
    assert.match(html, /Cyborg Photo Avatar Studio/);
    assert.match(css, /object-fit: cover/);
    assert.match(css, /object-fit: contain/);
    assert.doesNotMatch(css, /\.learning-hero-card/);
    assert.match(css, /\.intro-video-card/);
    assert.match(css, /max-width: 440px/);
    assert.match(css, /#intro-video-title/);
    assert.match(css, /color: #1e2a3a/);
    assert.match(css, /aspect-ratio: 16 \/ 9/);
    assert.match(css, /\.study-avatar-photo/);
    assert.match(platform, /use-cyborg-avatar/);
    assert.match(platform, /isStoredPhotoAvatar/);
    assert.match(platform, /study-avatar-photo/);
  });

  it("keeps user-facing copy plain, brief, and consistent", () => {
    const html = read("index.html");
    const privacy = read("privacy.html");
    const platform = read("js/platform.js");
    const app = read("app.js");
    const visible = [html, privacy, platform, app, read("js/pace.js"), read("js/cyborg-avatar.js")].join("\n");
    assert.doesNotMatch(visible, /opaque account|opaque Firebase|opaque user ID|21-second|15-second study group welcome/);
    assert.doesNotMatch(html, /Help board|Need a little help|Q&amp;A board|Courses table/);
    assert.doesNotMatch(app, /Help board|Need a little help|label: "Help"|label: "Progress"/);
    assert.match(html, /Chat Room/);
    assert.match(app, /label: "Board"/);
    assert.match(html, /href="privacy.html">Privacy details/);
    assert.match(html, /id="signin-privacy-note"/);
    assert.match(html, /id="hub-privacy-note"/);
    assert.match(html, /data-privacy-copy/);
    assert.match(platform, /data-privacy-copy/);
    assert.doesNotMatch(platform, /opaque account id/);
    assert.match(privacy, /A private account ID from Google Sign-In/);
    assert.match(app, /label: "Chat Room"/);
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
      "js/cyborg-avatar.js",
      "js/drawer-swipe.js",
      "js/main.js"
    ].forEach((file) => {
      const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
      assert.equal(result.status, 0, result.stderr || file);
    });
  });

  it("busts stale mobile caches for HTML, CSS, and JS", () => {
    const html = read("index.html");
    const privacy = read("privacy.html");
    const hosting = JSON.parse(read("firebase.json"));
    [
      "styles.css?v=20261226a",
      "js/redirect.js?v=20261226a",
      "js/firebase-init.js?v=20261226a",
      "js/cyborg-avatar.js?v=20261226a",
      "js/drawer-swipe.js?v=20261226a",
      "app.js?v=20261226a"
    ].forEach((asset) => {
      assert.match(html, new RegExp(asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    });
    assert.match(privacy, /styles\.css\?v=20261226a/);
    assert.match(privacy, /js\/redirect\.js\?v=20261226a/);
    const cacheHeaders = hosting.hosting.headers.filter((entry) =>
      (entry.headers || []).some((header) => header.key === "Cache-Control")
    );
    const sources = cacheHeaders.map((entry) => entry.source);
    ["/", "**/*.html", "**/*.css", "**/*.js"].forEach((source) => {
      assert.ok(sources.includes(source), source);
    });
    cacheHeaders.forEach((entry) => {
      const cache = entry.headers.find((header) => header.key === "Cache-Control");
      assert.match(cache.value, /no-cache/);
      assert.match(cache.value, /must-revalidate/);
    });
  });

  it("lets the mobile personal progress drawer swipe closed", () => {
    const html = read("index.html");
    const css = read("styles.css");
    const app = read("app.js");
    const swipe = read("js/drawer-swipe.js");
    assert.match(html, /js\/drawer-swipe\.js/);
    assert.match(html, /Swipe left to close/);
    assert.match(html, /drawer-handle-left/);
    assert.match(css, /\.drawer-handle-left/);
    assert.match(css, /touch-action: pan-y/);
    assert.match(app, /DrawerSwipe\.bindHubDrawers/);
    assert.match(swipe, /touchstart/);
    assert.match(swipe, /touchmove/);
    assert.match(swipe, /touchend/);
    assert.match(swipe, /touchcancel/);
    assert.match(swipe, /CLOSE_RATIO: CLOSE_RATIO/);
    assert.match(read("js/platform.js"), /closeProgress/);
    assert.match(read("firestore.rules"), /helpBoard/);
  });
});
