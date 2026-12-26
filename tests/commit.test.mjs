import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";

function read(path) {
  return readFileSync(new URL("../" + path, import.meta.url), "utf8");
}

function createStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(String(key), String(value));
    },
    removeItem(key) {
      data.delete(String(key));
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
    get length() {
      return data.size;
    }
  };
}

function createNode(tag, attrs = {}) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    hidden: Boolean(attrs.hidden),
    value: attrs.value || "",
    textContent: attrs.textContent || "",
    children: [],
    attributes: { ...attrs },
    classList: {
      toggle() {},
      add() {},
      remove() {}
    },
    setAttribute(key, value) {
      this.attributes[key] = String(value);
      if (key === "hidden") this.hidden = true;
    },
    getAttribute(key) {
      return this.attributes[key] == null ? null : this.attributes[key];
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      const found = [];
      const visit = (current) => {
        current.children.forEach((child) => {
          if (matches(child, selector)) found.push(child);
          visit(child);
        });
      };
      visit(this);
      return found;
    },
    closest(selector) {
      let current = this;
      while (current) {
        if (matches(current, selector)) return current;
        current = current.parent || null;
      }
      return null;
    },
    focus() {}
  };
  return node;
}

function matches(node, selector) {
  if (!node || !selector) return false;
  if (selector.startsWith("[") && selector.endsWith("]")) {
    const body = selector.slice(1, -1);
    if (body.includes("=")) {
      const [key, raw] = body.split("=");
      return node.getAttribute(key) === raw.replace(/['"]/g, "");
    }
    return Object.prototype.hasOwnProperty.call(node.attributes, body) || node[body] === true || node.attributes[body] === "";
  }
  if (selector.startsWith(".")) return (node.attributes.className || "").split(/\s+/).includes(selector.slice(1));
  if (selector.includes(":not([hidden])")) {
    const base = selector.replace(":not([hidden])", "");
    return matches(node, base) && node.hidden !== true;
  }
  return node.tagName === selector.toUpperCase();
}

function createCommitDocument() {
  const listeners = {};
  const card = createNode("section", { "data-commit-root": "", className: "commit-card" });
  const prompt = createNode("div", { "data-commit-prompt": "" });
  const yes = createNode("button", { "data-commit-action": "yes" });
  const notYet = createNode("button", { "data-commit-action": "not-yet" });
  const form = createNode("form", { "data-commit-form": "", hidden: true });
  const email = createNode("input", { className: "commit-email", value: "" });
  const paceLabel = createNode("span", { "data-commit-pace-label": "", textContent: "2-Week Pace" });
  const feedback = createNode("p", { "data-commit-feedback": "" });
  const done = createNode("div", { "data-commit-done": "", hidden: true });
  const doneCopy = createNode("p", { "data-commit-done-copy": "" });
  const mailto = createNode("a", { "data-commit-mailto": "", href: "mailto:" });
  const note = createNode("p", { "data-commit-note": "", hidden: true, textContent: "No pressure — browse anytime." });
  [yes, notYet].forEach((child) => {
    child.parent = prompt;
    prompt.appendChild(child);
  });
  [email, paceLabel, feedback].forEach((child) => {
    child.parent = form;
    form.appendChild(child);
  });
  [doneCopy, mailto].forEach((child) => {
    child.parent = done;
    done.appendChild(child);
  });
  [prompt, form, done, note].forEach((child) => {
    child.parent = card;
    card.appendChild(child);
  });
  form.hidden = true;
  done.hidden = true;
  note.hidden = true;

  const document = {
    readyState: "complete",
    body: {
      classList: { toggle() {}, add() {}, remove() {} },
      appendChild() {},
      removeChild() {}
    },
    listeners,
    card,
    prompt,
    form,
    email,
    done,
    note,
    feedback,
    mailto,
    doneCopy,
    yes,
    notYet,
    getElementById() {
      return null;
    },
    querySelector(selector) {
      return document.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      if (selector === "[data-commit-root]") return [card];
      if (selector === "[data-commit-feedback]") return [feedback];
      if (selector === ".commit-email") return [email];
      if (selector === "[data-commit-form]:not([hidden]) .commit-email") {
        return form.hidden ? [] : [email];
      }
      if (selector === "[data-pace-choice]" || selector === "[data-pace-lead]" || selector === "[data-pace-plan-copy]" || selector === "[data-pace-kicker]" || selector === "[data-plan-grid]" || selector === "[data-pace-feedback]") {
        return [];
      }
      return card.querySelectorAll(selector);
    },
    addEventListener(type, handler) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(handler);
    },
    createElement(tag) {
      return createNode(tag);
    },
    createElementNS() {
      return createNode("svg");
    }
  };
  return document;
}

function loadPaceApp({ storage, document, saveCommitment } = {}) {
  const localStorage = storage || createStorage();
  const doc = document || createCommitDocument();
  const saved = [];
  const sandbox = {
    console,
    localStorage,
    document: doc,
    location: { pathname: "/", origin: "http://localhost", href: "http://localhost/" },
    COURSE_DATA: {
      paces: {
        "2-week": { id: "2-week", label: "2-Week Pace", hoursLabel: "~4 hrs/week", weeks: [], calendar: { weeks: [] }, heroLead: "", planCopy: "" },
        "4-week": { id: "4-week", label: "4-Week Pace", hoursLabel: "~2 hrs/week", weeks: [], calendar: { weeks: [] }, heroLead: "", planCopy: "" }
      },
      meta: {},
      overview: {},
      courses: [],
      skills: {}
    },
    StudyPlatform: {
      sessionEmail() {
        return "";
      },
      async saveCommitment(details) {
        saved.push(details);
        if (typeof saveCommitment === "function") return saveCommitment(details);
        return details;
      }
    },
    StudyFirebaseReady: Promise.resolve({}),
    StudyFirebase: {}
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("js/pace.js"), sandbox);
  return { sandbox, localStorage, document: doc, saved };
}

function fire(document, type, target) {
  (document.listeners[type] || []).forEach((handler) => {
    handler({
      target,
      preventDefault() {}
    });
  });
}

function validCommitmentPayload(overrides = {}) {
  return {
    email: "learner@example.com",
    pace: "2-week",
    courseId: "genai-leader",
    active: true,
    welcomeEmailSent: false,
    createdAt: "request.time",
    updatedAt: "request.time",
    ...overrides
  };
}

function commitmentCreateAllowed(rules, data, auth) {
  const required = ["email", "pace", "courseId", "active", "welcomeEmailSent", "createdAt", "updatedAt"];
  const allowed = required.concat(["uid", "nickname"]);
  const keys = Object.keys(data);
  if (!required.every((key) => keys.includes(key))) return false;
  if (!keys.every((key) => allowed.includes(key))) return false;
  if (typeof data.email !== "string" || data.email.length < 5 || data.email.length > 160) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return false;
  if (data.pace !== "2-week" && data.pace !== "4-week") return false;
  if (data.courseId !== "genai-leader" || data.active !== true || data.welcomeEmailSent !== false) return false;
  if (data.createdAt !== "request.time" || data.updatedAt !== "request.time") return false;
  if ("uid" in data && (!auth || data.uid !== auth.uid)) return false;
  if ("nickname" in data && (typeof data.nickname !== "string" || data.nickname.length < 1 || data.nickname.length > 7)) return false;
  assert.match(rules, /allow create: if validCommitmentCreate\(\);/);
  return true;
}

describe("Commitments Firestore rules", () => {
  const rules = read("firestore.rules");

  it("lets signed-out and signed-in visitors create a strictly validated commitment", () => {
    assert.match(rules, /match \/commitments\/\{commitmentId\}/);
    assert.match(rules, /function validCommitmentCreate\(\)/);
    assert.match(rules, /function validCommitmentEmail\(value\)/);
    assert.match(rules, /value\.size\(\) >= 5/);
    assert.match(rules, /value\.size\(\) <= 160/);
    assert.match(rules, /value\.matches\('\^\[\^\\\\s@\]\+@\[\^\\\\s@\]\+\\\\\.\[\^\\\\s@\]\+\$'\)/);
    assert.match(rules, /keys\(\)\.hasOnly\(\['email', 'pace', 'courseId', 'active', 'welcomeEmailSent', 'createdAt', 'updatedAt', 'uid', 'nickname'\]\)/);
    assert.match(rules, /keys\(\)\.hasAll\(\['email', 'pace', 'courseId', 'active', 'welcomeEmailSent', 'createdAt', 'updatedAt'\]\)/);
    assert.match(rules, /validPace\(request\.resource\.data\.pace\)/);
    assert.match(rules, /request\.resource\.data\.courseId == 'genai-leader'/);
    assert.match(rules, /request\.resource\.data\.active == true/);
    assert.match(rules, /request\.resource\.data\.welcomeEmailSent == false/);
    assert.match(rules, /request\.resource\.data\.createdAt == request\.time/);
    assert.match(rules, /request\.resource\.data\.updatedAt == request\.time/);
    assert.match(rules, /signedIn\(\) && request\.resource\.data\.uid == request\.auth\.uid/);
    assert.match(rules, /validNickname\(request\.resource\.data\.nickname\)/);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload(), null), true);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ uid: "user-a", nickname: "Ada" }), { uid: "user-a" }), true);
  });

  it("keeps commitment reads, updates, and deletes moderator-only", () => {
    const block = rules.match(/match \/commitments\/\{commitmentId\} \{[\s\S]*?\n    \}/);
    assert.ok(block);
    assert.match(block[0], /allow create: if validCommitmentCreate\(\);/);
    assert.match(block[0], /allow read, update, delete: if isModerator\(\);/);
    assert.doesNotMatch(block[0], /allow read: if signedIn\(\)/);
    assert.doesNotMatch(block[0], /allow read: if true/);
    assert.match(rules, /function isModerator\(\)/);
    assert.match(rules, /match \/users\/\{userId\}/);
    assert.match(rules, /noPrivateIdentity\(\)/);
  });

  it("rejects invalid emails, paces, extra fields, and mismatched uid values", () => {
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ email: "not-an-email" }), null), false);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ email: "a@b" }), null), false);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ pace: "3-week" }), null), false);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ courseId: "other" }), null), false);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ welcomeEmailSent: true }), null), false);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ extra: "nope" }), null), false);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ uid: "user-a" }), null), false);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ uid: "user-a" }), { uid: "user-b" }), false);
    assert.equal(commitmentCreateAllowed(rules, validCommitmentPayload({ nickname: "TooLongName" }), { uid: "user-a" }), false);
    const missing = validCommitmentPayload();
    delete missing.email;
    assert.equal(commitmentCreateAllowed(rules, missing, null), false);
  });
});

describe("Do you want to commit UI", () => {
  it("places the commit card beside the pace plan on the landing page and hub", () => {
    const html = read("index.html");
    const css = read("styles.css");
    assert.match(html, /id="commit-panel-landing"/);
    assert.match(html, /id="commit-panel-hub"/);
    assert.match(html, /Do you want to commit\?/);
    assert.match(html, /Yes, I'm in/);
    assert.match(html, /Not yet/);
    assert.match(html, /No pressure — browse anytime\./);
    assert.match(html, /We'll email your study plan and a weekly reminder\. Opt out anytime\./);
    assert.match(html, /Commit &amp; email my study plan/);
    assert.match(html, /data-commit-form hidden novalidate/);
    assert.match(read("js/pace.js"), /syncCommitEmail/);
    assert.match(html, /You're committed!/);
    assert.match(html, /Open study plan email/);
    assert.match(html, /id="commit-email-landing"[^>]*type="email"/);
    assert.match(html, /id="commit-email-hub"[^>]*type="email"/);
    assert.doesNotMatch(html, /pace-email/);
    assert.doesNotMatch(html, /Email to myself/);
    assert.doesNotMatch(html, /data-pace-action="email-plan"/);
    assert.match(css, /\.commit-card/);
    assert.match(css, /\.commit-actions/);
    const landingPace = html.indexOf('id="pace-panel-landing"');
    const landingCommit = html.indexOf('id="commit-panel-landing"');
    const hubPace = html.indexOf('id="pace-panel-hub"');
    const hubCommit = html.indexOf('id="commit-panel-hub"');
    assert.ok(landingPace >= 0 && landingCommit > landingPace);
    assert.ok(hubPace >= 0 && hubCommit > hubPace);
  });

  it("opens the form, tucks the prompt away, and confirms a saved commitment", async () => {
    const app = loadPaceApp();
    assert.equal(app.document.prompt.hidden, false);
    assert.equal(app.document.form.hidden, true);

    fire(app.document, "click", app.document.yes);
    assert.equal(app.document.prompt.hidden, true);
    assert.equal(app.document.form.hidden, false);

    app.document.email.value = "not-an-email";
    fire(app.document, "submit", app.document.form);
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(app.saved.length, 0);
    assert.match(app.document.feedback.textContent, /valid email/);

    app.document.email.value = " Learner@Example.com ";
    fire(app.document, "submit", app.document.form);
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(app.saved.length, 1);
    assert.equal(app.saved[0].email, "learner@example.com");
    assert.equal(app.saved[0].pace, "2-week");
    assert.equal(app.document.done.hidden, false);
    assert.match(app.document.doneCopy.textContent, /2-Week Pace/);
    assert.match(app.document.doneCopy.textContent, /learner@example.com/);
    assert.match(app.document.mailto.getAttribute("href"), /^mailto:learner%40example.com/);
    const stored = JSON.parse(app.localStorage.getItem("studyGroup.commit.v1"));
    assert.equal(stored.status, "done");
    assert.equal(stored.email, "learner@example.com");
  });

  it("tucks the prompt away after Not yet and keeps weekly reminder copy ready", () => {
    const app = loadPaceApp();
    fire(app.document, "click", app.document.notYet);
    assert.equal(app.document.prompt.hidden, true);
    assert.equal(app.document.note.hidden, false);
    assert.equal(JSON.parse(app.localStorage.getItem("studyGroup.commit.v1")).status, "dismissed");

    const pace = { id: "4-week", label: "4-Week Pace", hoursLabel: "~2 hrs/week", weeks: [], prepCall: { title: "Women & Wine" } };
    const quote = app.sandbox.StudyPace.coachQuotes[0];
    const welcome = app.sandbox.StudyPace.emailPlanBody(pace, quote);
    const reminder = app.sandbox.StudyPace.reminderEmailBody(pace, quote);
    assert.match(welcome, new RegExp(quote.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(reminder, /weekly AI Study Group reminder/);
    assert.match(reminder, /4-Week Pace/);
    assert.ok(app.sandbox.StudyPace.coachQuotes.length >= 4);
    assert.match(read("js/platform.js"), /collection\(fb\.db, "commitments"\)/);
    assert.match(read("js/platform.js"), /welcomeEmailSent: false/);
    assert.match(read("privacy.html"), /study-plan emails and weekly reminders/);
  });
});
