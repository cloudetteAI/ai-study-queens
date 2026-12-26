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
    },
    clear() {
      data.clear();
    }
  };
}

function createDocument() {
  const listeners = {};
  return {
    readyState: "complete",
    body: {
      classList: { toggle() {}, add() {}, remove() {} }
    },
    listeners,
    getElementById() {
      return null;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    addEventListener(type, handler) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(handler);
    },
    createElement() {
      return {
        style: {},
        classList: { toggle() {}, add() {}, remove() {} },
        setAttribute() {},
        appendChild() {},
        addEventListener() {}
      };
    },
    createElementNS() {
      return {
        setAttribute() {},
        appendChild() {}
      };
    }
  };
}

function allowedPacesFromRules(rules) {
  const match = rules.match(/function validPace\(value\) \{\s*return value is string && value in \[([^\]]+)\];/);
  assert.ok(match, "validPace() should list the allowed pace values");
  return match[1].split(",").map((item) => item.trim().replace(/'/g, ""));
}

function userDocKeys(rules) {
  const block = rules.match(/function isValidUser\(\) \{[\s\S]*?\n    \}/);
  assert.ok(block, "isValidUser() should exist");
  return block[0];
}

function loadPaceSandbox(storage) {
  const document = createDocument();
  const sandbox = {
    console,
    localStorage: storage,
    document,
    COURSE_DATA: {
      paces: {
        "2-week": { id: "2-week", label: "2-Week Pace", hoursLabel: "~4 hrs/week", weeks: [], calendar: { weeks: [] } },
        "4-week": { id: "4-week", label: "4-Week Pace", hoursLabel: "~2 hrs/week", weeks: [], calendar: { weeks: [] } }
      },
      meta: {},
      overview: {}
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("js/pace.js"), sandbox);
  return sandbox;
}

function createFirebaseMock(store) {
  let authCallback = null;
  let currentUser = null;
  const writes = [];

  function docRef(path) {
    return { path, id: path.split("/").pop() };
  }

  const firestoreMod = {
    doc(_db, ...parts) {
      return docRef(parts.join("/"));
    },
    collection(_db, ...parts) {
      return { path: parts.join("/") };
    },
    async getDoc(ref) {
      const data = store.get(ref.path);
      return {
        exists: () => Boolean(data),
        data: () => data,
        id: ref.id,
        ref
      };
    },
    async setDoc(ref, data) {
      store.set(ref.path, data);
      writes.push({ path: ref.path, data });
    },
    async getDocs() {
      return { docs: [], forEach() {} };
    },
    async addDoc(collectionRef, data) {
      const path = (collectionRef && collectionRef.path ? collectionRef.path : "unknown") + "/new";
      store.set(path, data);
      writes.push({ path, data });
      return { id: "new", path };
    },
    async updateDoc() {},
    async deleteDoc() {},
    serverTimestamp() {
      return { seconds: 1 };
    }
  };

  const authMod = {
    async getRedirectResult() {
      return null;
    },
    onAuthStateChanged(_auth, callback) {
      authCallback = callback;
      callback(currentUser);
    },
    async signOut() {
      currentUser = null;
      if (authCallback) await authCallback(null);
    },
    async signInWithPopup() {},
    async signInWithRedirect() {}
  };

  return {
    writes,
    firebase: {
      db: {},
      auth: {},
      provider: {},
      firestoreMod,
      authMod
    },
    async setUser(user) {
      currentUser = user;
      if (authCallback) await authCallback(user);
    }
  };
}

async function loadPlatformApp({ storage, store, courseApp } = {}) {
  const document = createDocument();
  const localStorage = storage || createStorage();
  const firebase = createFirebaseMock(store || new Map());
  const applied = [];
  const resets = [];
  const sandbox = {
    console,
    localStorage,
    document,
    location: { pathname: "/", origin: "http://localhost", hash: "", search: "", href: "http://localhost/" },
    history: { replaceState() {} },
    matchMedia() {
      return { matches: false };
    },
    addEventListener() {},
    scrollTo() {},
    crypto: {},
    StudyFirebaseConfig: {
      apiKey: "test",
      authDomain: "example.firebaseapp.com",
      projectId: "example",
      appId: "app"
    },
    StudyFirebase: firebase.firebase,
    StudyCatalog: {
      courses: [{
        id: "genai-leader",
        data: {
          meta: { storageKey: "studyGroup.genaiLeader.v1", courseId: "genai-leader" },
          courses: [],
          weeks: [{ id: "week-1", days: [], tasks: [] }]
        }
      }],
      get(courseId) {
        return this.courses.filter((course) => course.id === courseId)[0] || this.courses[0];
      }
    },
    CourseApp: courseApp || {
      start() {},
      applyProgress(progress) {
        applied.push(progress);
      },
      applyPace() {},
      resetLocal() {
        resets.push(true);
        localStorage.removeItem("studyGroup.genaiLeader.v1");
      },
      getProgressView() {
        return { percent: 0, pretestLabel: "Not started", courses: [] };
      }
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("js/catalog.js"), sandbox);
  vm.runInContext(read("js/pace.js"), sandbox);
  vm.runInContext(read("js/platform.js"), sandbox);
  await sandbox.StudyPlatform.boot();
  return { sandbox, localStorage, firebase, document, applied, resets };
}

async function clickSignOut(document) {
  const handlers = document.listeners.click || [];
  handlers.forEach((handler) => {
    handler({
      target: {
        closest(selector) {
          if (selector === "[data-platform]") {
            return { getAttribute: () => "sign-out" };
          }
          return null;
        }
      }
    });
  });
  await new Promise((resolve) => setTimeout(resolve, 30));
}

describe("Firestore pace validation", () => {
  const rules = read("firestore.rules");
  const allowed = allowedPacesFromRules(rules);
  const userValidator = userDocKeys(rules);

  it("allows only the same 2-week and 4-week values used by the pace picker", () => {
    const pace = read("js/pace.js");
    assert.deepEqual(allowed, ["2-week", "4-week"]);
    assert.match(pace, /saved === "4-week" \|\| saved === "2-week"/);
    assert.match(pace, /paceId !== "2-week" && paceId !== "4-week"/);
    allowed.forEach((value) => {
      assert.equal(["2-week", "4-week"].includes(value), true, value);
    });
    ["3-week", "weekly", "2 week", ""].forEach((value) => {
      assert.equal(allowed.includes(value), false, value);
    });
  });

  it("lets users/{userId} store an optional valid pace without dropping existing checks", () => {
    assert.match(userValidator, /noPrivateIdentity\(\)/);
    assert.match(userValidator, /validOptionalPace\(\)/);
    assert.match(userValidator, /hasOnly\(\['nickname', 'avatar', 'accentColor', 'progress', 'pace', 'updatedAt'\]\)/);
    assert.match(userValidator, /hasAll\(\['nickname', 'avatar', 'accentColor', 'progress', 'updatedAt'\]\)/);
    assert.doesNotMatch(userValidator, /hasAll\(\[[^\]]*pace/);
    assert.match(rules, /function validOptionalPace\(\) \{\s*return !\('pace' in request\.resource\.data\)\s*\|\| validPace\(request\.resource\.data\.pace\);/);
    assert.match(rules, /match \/users\/\{userId\} \{\s*allow read, write: if request\.auth != null && request\.auth\.uid == userId\s*&& \(request\.method == 'get' \|\| request\.method == 'delete' \|\| isValidUser\(\)\);/);
  });

  it("requires board/{userId} pace to use the same validPace() check", () => {
    assert.match(rules, /match \/courses\/\{courseId\}\/board\/\{userId\}/);
    assert.match(rules, /validPace\(request\.resource\.data\.pace\)/);
    assert.doesNotMatch(rules, /request\.resource\.data\.pace\.size\(\) <= 16/);
  });
});

describe("Pace restore and reset", () => {
  it("restores a saved pace into localStorage and resets back to the 2-week default", () => {
    const storage = createStorage({ "studyGroup.pace.v1": "2-week" });
    const sandbox = loadPaceSandbox(storage);
    sandbox.StudyPace.restore("4-week");
    assert.equal(storage.getItem("studyGroup.pace.v1"), "4-week");
    assert.equal(sandbox.StudyPace.read(), "4-week");
    sandbox.StudyPace.reset();
    assert.equal(storage.getItem("studyGroup.pace.v1"), null);
    assert.equal(sandbox.StudyPace.read(), "2-week");
  });
});

describe("Signed-in pace sync and shared-browser sign-out", () => {
  it("writes the selected pace to users/{uid} and restores remote pace on sign-in", async () => {
    const store = new Map();
    store.set("users/user-a", {
      nickname: "Ada",
      avatar: "fox",
      accentColor: "navy",
      pace: "4-week",
      progress: {
        "genai-leader": {
          days: {},
          courses: { "course-1": true },
          parts: {},
          tasks: {},
          mastered: {},
          quiz: { answers: {}, completed: false, score: 0, total: 0 },
          pretest: { answers: {}, completed: false, score: 0, total: 0 }
        }
      }
    });
    const storage = createStorage({ "studyGroup.pace.v1": "2-week" });
    const app = await loadPlatformApp({ storage, store });
    await app.firebase.setUser({ uid: "user-a", email: "", emailVerified: false });
    await new Promise((resolve) => setTimeout(resolve, 30));

    assert.equal(storage.getItem("studyGroup.pace.v1"), "4-week");
    const userWrite = app.firebase.writes.filter((entry) => entry.path === "users/user-a").pop();
    assert.ok(userWrite, "signed-in sync should write the user profile");
    assert.equal(userWrite.data.pace, "4-week");
    assert.equal(userWrite.data.nickname, "Ada");
    assert.equal(userWrite.data.avatar, "fox");
    const boardWrite = app.firebase.writes.filter((entry) => entry.path === "courses/genai-leader/board/user-a").pop();
    assert.ok(boardWrite, "signed-in sync should also write the progress board");
    assert.equal(boardWrite.data.pace, "4-week");

    app.sandbox.StudyPace.restore("2-week");
    app.sandbox.StudyPlatform.onPaceChange();
    await new Promise((resolve) => setTimeout(resolve, 30));
    const paceWrite = app.firebase.writes.filter((entry) => entry.path === "users/user-a").pop();
    assert.equal(paceWrite.data.pace, "2-week");
  });

  it("merges guest progress on first sign-in, then clears local account state on sign-out", async () => {
    const store = new Map();
    const guestProgress = {
      days: { "w1d1": true },
      courses: { "course-2": true },
      parts: {},
      tasks: {},
      mastered: {},
      quiz: { answers: {}, completed: false, score: 0, total: 0 },
      pretest: { answers: {}, completed: false, score: 0, total: 0 }
    };
    const storage = createStorage({
      "studyGroup.pace.v1": "4-week",
      "studyGroup.localProfile.v1": JSON.stringify({ nickname: "GuestA", avatarId: "cat", accentColor: "rose" }),
      "studyGroup.localProgress.genai-leader": JSON.stringify(guestProgress),
      "studyGroup.genaiLeader.v1": JSON.stringify(guestProgress)
    });
    const app = await loadPlatformApp({ storage, store });

    assert.equal(storage.getItem("studyGroup.pace.v1"), "4-week");
    assert.ok(storage.getItem("studyGroup.genaiLeader.v1"));

    await app.firebase.setUser({ uid: "user-a", email: "", emailVerified: false });
    await new Promise((resolve) => setTimeout(resolve, 30));

    const merged = JSON.parse(storage.getItem("studyGroup.localProgress.genai-leader"));
    assert.equal(merged.days["w1d1"], true);
    assert.equal(merged.courses["course-2"], true);
    assert.equal(storage.getItem("studyGroup.pace.v1"), "4-week");

    store.set("users/user-a", {
      nickname: "Ada",
      avatar: "fox",
      accentColor: "navy",
      pace: "4-week",
      progress: { "genai-leader": guestProgress }
    });

    await clickSignOut(app.document);

    assert.equal(storage.getItem("studyGroup.localProfile.v1"), null);
    assert.equal(storage.getItem("studyGroup.pace.v1"), null);
    assert.equal(storage.getItem("studyGroup.localProgress.genai-leader"), null);
    assert.equal(storage.getItem("studyGroup.genaiLeader.v1"), null);
    assert.equal(app.sandbox.StudyPace.read(), "2-week");
    assert.equal(app.sandbox.StudyPlatform.isSignedIn(), false);
    assert.ok(app.resets.length >= 1);
  });

  it("does not leak the previous user's local profile, pace, or checkboxes to the next sign-in", async () => {
    const store = new Map();
    store.set("users/user-a", {
      nickname: "Ada",
      avatar: "fox",
      accentColor: "navy",
      pace: "4-week",
      progress: {
        "genai-leader": {
          days: { "w1d1": true },
          courses: { "course-1": true },
          parts: {},
          tasks: {},
          mastered: {},
          quiz: { answers: {}, completed: false, score: 0, total: 0 },
          pretest: { answers: {}, completed: false, score: 0, total: 0 }
        }
      }
    });
    store.set("users/user-b", {
      nickname: "Bea",
      avatar: "owl",
      accentColor: "teal",
      pace: "2-week",
      progress: {
        "genai-leader": {
          days: {},
          courses: { "course-3": true },
          parts: {},
          tasks: {},
          mastered: {},
          quiz: { answers: {}, completed: false, score: 0, total: 0 },
          pretest: { answers: {}, completed: false, score: 0, total: 0 }
        }
      }
    });

    const storage = createStorage();
    const app = await loadPlatformApp({ storage, store });
    await app.firebase.setUser({ uid: "user-a", email: "", emailVerified: false });
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.equal(JSON.parse(storage.getItem("studyGroup.localProfile.v1")).nickname, "Ada");
    assert.equal(storage.getItem("studyGroup.pace.v1"), "4-week");

    await clickSignOut(app.document);
    await app.firebase.setUser({ uid: "user-b", email: "", emailVerified: false });
    await new Promise((resolve) => setTimeout(resolve, 30));

    const profile = JSON.parse(storage.getItem("studyGroup.localProfile.v1"));
    const progress = JSON.parse(storage.getItem("studyGroup.localProgress.genai-leader"));
    assert.equal(profile.nickname, "Bea");
    assert.equal(profile.avatarId, "owl");
    assert.equal(storage.getItem("studyGroup.pace.v1"), "2-week");
    assert.equal(progress.courses["course-3"], true);
    assert.equal(progress.courses["course-1"], undefined);
    assert.equal(progress.days["w1d1"], undefined);
  });

  it("reloads the same user's profile, pace, and progress from Firestore after sign-out", async () => {
    const remoteProgress = {
      days: { "w1d1": true },
      courses: { "course-1": true },
      parts: {},
      tasks: {},
      mastered: {},
      quiz: { answers: {}, completed: false, score: 0, total: 0 },
      pretest: { answers: {}, completed: false, score: 0, total: 0 }
    };
    const store = new Map();
    store.set("users/user-a", {
      nickname: "Ada",
      avatar: "fox",
      accentColor: "navy",
      pace: "4-week",
      progress: { "genai-leader": remoteProgress }
    });
    const storage = createStorage();
    const app = await loadPlatformApp({ storage, store });
    await app.firebase.setUser({ uid: "user-a", email: "", emailVerified: false });
    await new Promise((resolve) => setTimeout(resolve, 30));
    await clickSignOut(app.document);

    assert.equal(storage.getItem("studyGroup.localProfile.v1"), null);
    assert.equal(storage.getItem("studyGroup.pace.v1"), null);

    await app.firebase.setUser({ uid: "user-a", email: "", emailVerified: false });
    await new Promise((resolve) => setTimeout(resolve, 30));

    const profile = JSON.parse(storage.getItem("studyGroup.localProfile.v1"));
    const progress = JSON.parse(storage.getItem("studyGroup.localProgress.genai-leader"));
    assert.equal(profile.nickname, "Ada");
    assert.equal(profile.avatarId, "fox");
    assert.equal(profile.accentColor, "navy");
    assert.equal(storage.getItem("studyGroup.pace.v1"), "4-week");
    assert.equal(progress.courses["course-1"], true);
    assert.equal(progress.days["w1d1"], true);
  });
});
