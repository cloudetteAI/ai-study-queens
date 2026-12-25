(function (root) {
  "use strict";

  var AVATARS = [
    { id: "owl", label: "Owl" },
    { id: "fox", label: "Fox" },
    { id: "cat", label: "Cat" },
    { id: "panda", label: "Panda" },
    { id: "rocket", label: "Rocket" },
    { id: "book", label: "Book" },
    { id: "star", label: "Star" },
    { id: "leaf", label: "Leaf" },
    { id: "bee", label: "Bee" },
    { id: "moon", label: "Moon" },
    { id: "cloud", label: "Cloud" },
    { id: "spark", label: "Spark" }
  ];
  var ACCENTS = ["teal", "blue", "amber", "rose", "navy", "violet"];
  var LOCAL_PROFILE_KEY = "studyGroup.localProfile.v1";
  var SIGNED_OUT_FEED_PROMPT = "Sign in with Google to view & post check-ins and comments";
  var SIGNED_OUT_HELP_PROMPT = "Sign in with Google to ask a question or help out";
  var SIGNED_OUT_BOARD_PROMPT = "Sign in with Google to see the group progress board and track alongside everyone";

  var state = {
    config: null,
    firebaseReady: false,
    session: null,
    profileComplete: false,
    profileOpen: false,
    profile: { nickname: "Study", avatarId: "owl", accentColor: "teal" },
    progressByCourse: {},
    feed: { checkins: [], comments: [] },
    helpBoard: [],
    groupBoard: [],
    boardFilter: "all",
    courseId: "genai-leader",
    weekId: "week-1",
    toolbarOpen: false,
    editingCommentId: null,
    saveTimer: null,
    view: "landing",
    inviteOpen: false,
    authBusy: false
  };

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value == null || value === false) return;
        if (key === "className") node.className = value;
        else if (key === "text") node.textContent = value;
        else node.setAttribute(key, value === true ? "" : String(value));
      });
    }
    (children || []).forEach(function (child) {
      if (child == null) return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  function svgIcon(avatarId) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("aria-hidden", "true");
    var circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", "32");
    circle.setAttribute("cy", "32");
    circle.setAttribute("r", "30");
    circle.setAttribute("fill", "currentColor");
    circle.setAttribute("opacity", "0.16");
    svg.appendChild(circle);
    var path = document.createElementNS(ns, "path");
    path.setAttribute("fill", "currentColor");
    var d = {
      owl: "M20 28c0-8 5-14 12-14s12 6 12 14v8c0 7-5 12-12 12s-12-5-12-12v-8zm8 2a3 3 0 1 0 0.1 0zm8 0a3 3 0 1 0 0.1 0zM32 36l-3 4h6l-3-4z",
      fox: "M16 40l6-20 10 8 10-8 6 20-16 10-16-10zm12-6a2.5 2.5 0 1 0 0.1 0zm8 0a2.5 2.5 0 1 0 0.1 0z",
      cat: "M18 24l6-8 4 8h8l4-8 6 8v16c0 8-6 14-14 14s-14-6-14-14V24zm10 12a2.5 2.5 0 1 0 0.1 0zm8 0a2.5 2.5 0 1 0 0.1 0z",
      panda: "M18 30c0-8 6-14 14-14s14 6 14 14v6c0 8-6 14-14 14s-14-6-14-14v-6zm4-8a5 5 0 1 0 0.1 0zm20 0a5 5 0 1 0 0.1 0zM28 34a3 3 0 1 0 0.1 0zm8 0a3 3 0 1 0 0.1 0z",
      rocket: "M32 10c8 8 10 18 10 26l-6 4v8l-4 4-4-4v-8l-6-4c0-8 2-18 10-26zm0 16a4 4 0 1 0 0.1 0z",
      book: "M16 16h14c4 0 6 2 6 2s2-2 6-2h14v34H42c-4 0-6 2-6 2s-2-2-6-2H16V16zm16 4v28",
      star: "M32 12l5.5 12.5L51 26l-10 8.5L44 48 32 41.5 20 48l3-13.5L13 26l13.5-1.5L32 12z",
      leaf: "M18 40c0-14 12-24 28-26-2 16-12 28-26 30 4-8 10-14 18-18-10 2-16 8-20 14z",
      bee: "M20 28c0-8 5-12 12-12s12 4 12 12-5 16-12 16-12-8-12-16zm-8 2c4-2 8-1 10 2m30-2c-4-2-8-1-10 2M24 22h16M28 34h8",
      moon: "M38 14c-10 2-16 10-16 20s6 18 16 20c-12 2-24-8-24-20s12-22 24-20z",
      cloud: "M20 40c-6 0-10-4-10-9s4-8 9-8c1-6 6-10 12-10 7 0 12 5 13 11 5 0 9 4 9 8s-4 8-9 8H20z",
      spark: "M32 8l4 16 16 4-16 4-4 16-4-16-16-4 16-4 4-16z"
    };
    path.setAttribute("d", d[avatarId] || d.owl);
    svg.appendChild(path);
    return svg;
  }

  function avatarNode(profile, sizeClass) {
    var wrap = el("span", {
      className: "study-avatar " + (sizeClass || "") + " accent-" + ((profile && profile.accentColor) || "teal"),
      title: (profile && profile.nickname) || "Study"
    });
    wrap.appendChild(svgIcon((profile && (profile.avatarId || profile.avatar)) || "owl"));
    return wrap;
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) {}
  }

  function firebase() {
    return root.StudyFirebase || null;
  }

  function configReady(config) {
    return Boolean(config && config.apiKey && config.authDomain && config.projectId && config.appId);
  }

  function defaultProfile() {
    return { nickname: "Study", avatarId: "owl", accentColor: "teal" };
  }

  function trimmedNickname(value) {
    return String(value || "").trim().replace(/\s+/g, " ");
  }

  function nicknameIsValid(value) {
    var nick = trimmedNickname(value);
    return nick.length >= 1 && nick.length <= 7;
  }

  function sanitizeNickname(value) {
    var nick = trimmedNickname(value);
    if (!nick) return "Study";
    return nick.slice(0, 7);
  }

  function sanitizeAvatar(value) {
    var id = String(value || "");
    return AVATARS.some(function (avatar) { return avatar.id === id; }) ? id : "owl";
  }

  function sanitizeAccent(value) {
    return ACCENTS.indexOf(value) >= 0 ? value : "teal";
  }

  function profileFromStore(data) {
    var source = data || {};
    return {
      nickname: sanitizeNickname(source.nickname),
      avatarId: sanitizeAvatar(source.avatar || source.avatarId),
      accentColor: sanitizeAccent(source.accentColor)
    };
  }

  function emptyProgress() {
    return {
      days: {},
      courses: {},
      parts: {},
      tasks: {},
      mastered: {},
      quiz: { answers: {}, completed: false, score: 0, total: 0 },
      pretest: { answers: {}, completed: false, score: 0, total: 0 }
    };
  }

  function mergeFlags(a, b) {
    var out = {};
    [a, b].forEach(function (src) {
      Object.keys(src || {}).forEach(function (key) {
        if (src[key] === true) out[key] = true;
      });
    });
    return out;
  }

  function mergeScoreBag(a, b) {
    var left = a || {};
    var right = b || {};
    var preferRight = (right.completed === true && left.completed !== true) ||
      ((Number(right.score) || 0) > (Number(left.score) || 0));
    var primary = preferRight ? right : left;
    var secondary = preferRight ? left : right;
    return {
      answers: Object.assign({}, secondary.answers || {}, primary.answers || {}),
      completed: left.completed === true || right.completed === true,
      score: Math.max(Number(left.score) || 0, Number(right.score) || 0),
      total: Math.max(Number(left.total) || 0, Number(right.total) || 0)
    };
  }

  function mergeProgress(localProgress, remoteProgress) {
    var local = localProgress || {};
    var remote = remoteProgress || {};
    return {
      days: mergeFlags(local.days, remote.days),
      courses: mergeFlags(local.courses, remote.courses),
      parts: mergeFlags(local.parts, remote.parts),
      tasks: mergeFlags(local.tasks, remote.tasks),
      mastered: mergeFlags(local.mastered, remote.mastered),
      quiz: mergeScoreBag(local.quiz, remote.quiz),
      pretest: mergeScoreBag(local.pretest, remote.pretest)
    };
  }

  function courseStorageKey(courseId) {
    var course = root.StudyCatalog && root.StudyCatalog.get(courseId);
    if (course && course.data && course.data.meta && course.data.meta.storageKey) {
      return course.data.meta.storageKey;
    }
    return "studyGroup.localProgress." + courseId;
  }

  function readLocalProgress(courseId) {
    if (state.progressByCourse[courseId]) return state.progressByCourse[courseId];
    var fromPlatform = readJson("studyGroup.localProgress." + courseId, null);
    var fromCourse = readJson(courseStorageKey(courseId), null);
    if (fromPlatform && fromCourse) return mergeProgress(fromPlatform, fromCourse);
    return fromPlatform || fromCourse || null;
  }

  function writeLocalProgress(courseId, progress) {
    writeJson("studyGroup.localProgress." + courseId, progress);
    writeJson(courseStorageKey(courseId), progress);
  }

  function userDocRef() {
    var fb = firebase();
    if (!fb || !state.session) return null;
    return fb.firestoreMod.doc(fb.db, "users", state.session.uid);
  }

  function weekCollection(kind) {
    var fb = firebase();
    return fb.firestoreMod.collection(fb.db, "courses", state.courseId, "weeks", state.weekId, kind);
  }

  function publicMemberFields() {
    return {
      uid: state.session.uid,
      nickname: sanitizeNickname(state.profile.nickname),
      avatar: sanitizeAvatar(state.profile.avatarId),
      accentColor: sanitizeAccent(state.profile.accentColor)
    };
  }

  function mapFeedItem(id, data) {
    var item = data || {};
    return {
      id: id,
      uid: item.uid,
      sub: item.uid,
      nickname: item.nickname || "Study",
      avatar: item.avatar,
      avatarId: item.avatar || item.avatarId || "owl",
      accentColor: item.accentColor || "teal",
      note: item.note || "",
      text: item.text || "",
      body: item.text || item.body || "",
      createdAt: item.createdAt,
      updatedAt: item.updatedAt || null,
      edited: Boolean(item.updatedAt)
    };
  }

  function timestampValue(value) {
    if (!value) return 0;
    if (typeof value.toMillis === "function") return value.toMillis();
    var parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  async function loadConfig() {
    if (root.StudyFirebaseConfig) {
      state.config = root.StudyFirebaseConfig;
    } else {
      try {
        var response = await fetch("config.json", { cache: "no-store" });
        if (!response.ok) throw new Error("missing config");
        state.config = await response.json();
      } catch (err) {
        state.config = {};
      }
    }
    if (root.StudyFirebaseReady) {
      try { await root.StudyFirebaseReady; } catch (err) {}
    }
    state.firebaseReady = Boolean(firebase() && configReady(state.config));
  }

  function persistLocalProfile() {
    writeJson(LOCAL_PROFILE_KEY, state.profile);
  }

  async function writeUserDoc(progressByCourse) {
    var fb = firebase();
    var ref = userDocRef();
    if (!fb || !ref) return;
    var progress = {};
    Object.keys(progressByCourse || state.progressByCourse || {}).forEach(function (courseId) {
      progress[courseId] = progressByCourse[courseId] || state.progressByCourse[courseId];
    });
    if (!state.profileComplete || !nicknameIsValid(state.profile.nickname)) return;
    await fb.firestoreMod.setDoc(ref, {
      nickname: sanitizeNickname(state.profile.nickname),
      avatar: sanitizeAvatar(state.profile.avatarId),
      accentColor: sanitizeAccent(state.profile.accentColor),
      progress: progress,
      updatedAt: fb.firestoreMod.serverTimestamp()
    });
    await writeBoardDoc();
  }

  async function syncSignedInUser(user) {
    var fb = firebase();
    state.session = { uid: user.uid, sub: user.uid };
    var localProfile = profileFromStore(readJson(LOCAL_PROFILE_KEY, defaultProfile()));
    var remote = null;
    try {
      var snap = await fb.firestoreMod.getDoc(fb.firestoreMod.doc(fb.db, "users", user.uid));
      remote = snap.exists() ? snap.data() : null;
    } catch (err) {
      setStatus("Signed in, but cloud progress could not be loaded.");
    }

    state.profileComplete = Boolean(remote && nicknameIsValid(remote.nickname) && remote.avatar);
    state.profile = remote ? profileFromStore(remote) : localProfile;
    persistLocalProfile();

    var remoteProgress = {};
    if (remote && remote.progress && typeof remote.progress === "object") {
      if (remote.progress.days || remote.progress.courses || remote.progress.quiz) {
        remoteProgress[state.courseId] = remote.progress;
      } else {
        remoteProgress = remote.progress;
      }
    }

    var courseIds = {};
    courseIds[state.courseId] = true;
    Object.keys(remoteProgress).forEach(function (id) { courseIds[id] = true; });
    Object.keys(state.progressByCourse).forEach(function (id) { courseIds[id] = true; });

    var merged = {};
    Object.keys(courseIds).forEach(function (courseId) {
      merged[courseId] = mergeProgress(readLocalProgress(courseId), remoteProgress[courseId]);
      state.progressByCourse[courseId] = merged[courseId];
      writeLocalProgress(courseId, merged[courseId]);
    });

    if (state.profileComplete) {
      try {
        await writeUserDoc(merged);
      } catch (err) {
        setStatus("Signed in. Progress is saved on this device and will retry syncing.");
      }
    } else {
      openProfileDialog(true);
    }

    if (root.CourseApp && typeof root.CourseApp.applyProgress === "function") {
      root.CourseApp.applyProgress(merged[state.courseId] || emptyProgress());
    }
  }

  function clearSession() {
    state.session = null;
    state.profileComplete = false;
    state.profileOpen = false;
    state.feed = { checkins: [], comments: [] };
    state.helpBoard = [];
    state.groupBoard = [];
    state.profile = profileFromStore(readJson(LOCAL_PROFILE_KEY, defaultProfile()));
  }

  async function startGoogleSignIn() {
    var fb = firebase();
    if (!state.firebaseReady || !fb) {
      setStatus("Sign-in is unavailable right now. You can still browse the course.");
      return;
    }
    if (state.authBusy) return;
    state.authBusy = true;
    setStatus("Opening Google Sign-In…");
    try {
      await fb.authMod.signInWithPopup(fb.auth, fb.provider);
      setStatus("");
    } catch (err) {
      var code = err && err.code;
      if (code === "auth/popup-blocked" || code === "auth/cancelled-popup-request" || code === "auth/operation-not-supported-in-this-environment") {
        try {
          await fb.authMod.signInWithRedirect(fb.auth, fb.provider);
          return;
        } catch (redirectErr) {
          setStatus("Google Sign-In could not start. Try again in this browser.");
        }
      } else if (code === "auth/popup-closed-by-user") {
        setStatus("Sign-in was cancelled.");
      } else if (code === "auth/unauthorized-domain") {
        setStatus("This domain is not authorized for Google Sign-In yet.");
      } else {
        setStatus("Google Sign-In could not be completed.");
      }
    } finally {
      state.authBusy = false;
    }
  }

  async function signOut() {
    var fb = firebase();
    if (fb) {
      try { await fb.authMod.signOut(fb.auth); } catch (err) {}
    }
    clearSession();
    renderChrome();
    renderToolbar();
    await loadFeed();
  }

  async function loadFeed() {
    if (!state.session || !firebase()) {
      state.feed = { checkins: [], comments: [] };
      renderToolbar();
      return;
    }
    var fb = firebase();
    try {
      var checkinSnap = await fb.firestoreMod.getDocs(weekCollection("checkins"));
      var commentSnap = await fb.firestoreMod.getDocs(weekCollection("comments"));
      var checkins = [];
      var comments = [];
      checkinSnap.forEach(function (docSnap) {
        checkins.push(mapFeedItem(docSnap.id, docSnap.data()));
      });
      commentSnap.forEach(function (docSnap) {
        comments.push(mapFeedItem(docSnap.id, docSnap.data()));
      });
      checkins.sort(function (a, b) { return timestampValue(a.createdAt) - timestampValue(b.createdAt); });
      comments.sort(function (a, b) { return timestampValue(a.createdAt) - timestampValue(b.createdAt); });
      state.feed = { checkins: checkins, comments: comments };
    } catch (err) {
      state.feed = { checkins: [], comments: [] };
      setStatus("Weekly check-ins and comments could not be loaded.");
    }
    renderToolbar();
  }

  function requireReadyProfile() {
    if (!state.session) return false;
    if (state.profileComplete && nicknameIsValid(state.profile.nickname)) return true;
    openProfileDialog(true);
    setStatus("Pick a display name of 1–7 characters and an avatar to continue.");
    return false;
  }

  async function saveProfile(partial, options) {
    var nextNick = trimmedNickname((partial && partial.nickname) || state.profile.nickname);
    if (options && options.requireValid && !nicknameIsValid(nextNick)) {
      setProfileFeedback("Use a display name with 1–7 characters.");
      return false;
    }
    state.profile = {
      nickname: sanitizeNickname(nextNick),
      avatarId: sanitizeAvatar((partial && partial.avatarId) || state.profile.avatarId),
      accentColor: sanitizeAccent((partial && partial.accentColor) || state.profile.accentColor)
    };
    persistLocalProfile();
    renderChrome();
    renderToolbar();
    renderProfileDialog();
    if (!state.session) return true;
    if (!nicknameIsValid(state.profile.nickname)) return false;
    state.profileComplete = true;
    try {
      await writeUserDoc(state.progressByCourse);
      await loadFeed();
      await loadHelpBoard();
      await loadGroupBoard();
    } catch (err) {
      setStatus("Profile saved on this device; cloud sync will retry.");
    }
    return true;
  }

  async function saveProgress(courseId, progress) {
    state.progressByCourse[courseId] = progress;
    writeLocalProgress(courseId, progress);
    if (!state.session || !state.profileComplete) return;
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(function () {
      writeUserDoc(state.progressByCourse).catch(function () {
        setStatus("Progress saved on this device; cloud sync will retry on the next change.");
      });
    }, 250);
  }

  function loadLocalProgress(courseId) {
    return readLocalProgress(courseId);
  }

  async function checkIn() {
    if (!state.session) {
      setStatus(SIGNED_OUT_FEED_PROMPT);
      return;
    }
    if (!requireReadyProfile()) return;
    var fb = firebase();
    var fields = publicMemberFields();
    var optimistic = mapFeedItem(fields.uid, Object.assign({}, fields, {
      note: "Checked in this week",
      createdAt: new Date().toISOString()
    }));
    state.feed.checkins = (state.feed.checkins || []).filter(function (item) {
      return item.uid !== optimistic.uid;
    }).concat([optimistic]);
    renderToolbar();
    try {
      var ref = fb.firestoreMod.doc(fb.db, "courses", state.courseId, "weeks", state.weekId, "checkins", fields.uid);
      var existing = await fb.firestoreMod.getDoc(ref);
      if (existing.exists()) {
        await fb.firestoreMod.updateDoc(ref, {
          uid: fields.uid,
          nickname: fields.nickname,
          avatar: fields.avatar,
          accentColor: fields.accentColor,
          note: "Checked in this week",
          createdAt: existing.data().createdAt
        });
      } else {
        await fb.firestoreMod.setDoc(ref, {
          uid: fields.uid,
          nickname: fields.nickname,
          avatar: fields.avatar,
          accentColor: fields.accentColor,
          note: "Checked in this week",
          createdAt: fb.firestoreMod.serverTimestamp()
        });
      }
      await loadFeed();
    } catch (err) {
      setStatus("Check-in could not be saved.");
    }
  }

  async function submitComment(body) {
    if (!state.session) {
      setStatus(SIGNED_OUT_FEED_PROMPT);
      return;
    }
    if (!requireReadyProfile()) return;
    var text = String(body || "").trim().slice(0, 1000);
    if (!text) return;
    var fb = firebase();
    var fields = publicMemberFields();
    try {
      await fb.firestoreMod.addDoc(weekCollection("comments"), {
        uid: fields.uid,
        nickname: fields.nickname,
        avatar: fields.avatar,
        accentColor: fields.accentColor,
        text: text,
        createdAt: fb.firestoreMod.serverTimestamp()
      });
      await loadFeed();
    } catch (err) {
      setStatus("Comment could not be saved.");
    }
  }

  async function editComment(commentId, body) {
    var comments = state.feed.comments || [];
    var current = comments.filter(function (item) { return item.id === commentId; })[0];
    if (!current || !state.session || current.uid !== state.session.uid) return;
    var text = String(body || "").trim().slice(0, 1000);
    if (!text) return;
    var fb = firebase();
    state.editingCommentId = null;
    try {
      await fb.firestoreMod.updateDoc(
        fb.firestoreMod.doc(fb.db, "courses", state.courseId, "weeks", state.weekId, "comments", commentId),
        {
          uid: current.uid,
          nickname: current.nickname,
          avatar: current.avatarId,
          accentColor: current.accentColor,
          text: text,
          createdAt: current.createdAt,
          updatedAt: fb.firestoreMod.serverTimestamp()
        }
      );
      await loadFeed();
    } catch (err) {
      setStatus("Could not edit that comment.");
    }
  }

  async function deleteComment(commentId) {
    var comments = state.feed.comments || [];
    var current = comments.filter(function (item) { return item.id === commentId; })[0];
    if (!current || !state.session || current.uid !== state.session.uid) return;
    var fb = firebase();
    try {
      await fb.firestoreMod.deleteDoc(
        fb.firestoreMod.doc(fb.db, "courses", state.courseId, "weeks", state.weekId, "comments", commentId)
      );
      await loadFeed();
    } catch (err) {
      setStatus("Could not delete that comment.");
    }
  }

  function setStatus(message) {
    ["platform-status", "landing-status"].forEach(function (id) {
      var node = document.getElementById(id);
      if (node) node.textContent = message || "";
    });
  }

  function setProfileFeedback(message) {
    var node = document.getElementById("profile-feedback");
    if (node) node.textContent = message || "";
  }

  function courseData() {
    var course = root.StudyCatalog && root.StudyCatalog.get(state.courseId);
    return (course && course.data) || root.COURSE_DATA || {};
  }

  function currentPaceId() {
    try {
      var saved = localStorage.getItem("studyGroup.pace.v1");
      if (saved === "4-week" || saved === "2-week") return saved;
    } catch (err) {}
    return "2-week";
  }

  function labelForId(id) {
    var data = courseData();
    var found = null;
    (data.courses || []).forEach(function (course) {
      if (course.id === id) found = "Course " + course.number;
    });
    (data.weeks || []).forEach(function (week) {
      if (week.id === id) found = week.label || week.title || id;
      (week.days || []).forEach(function (day) {
        if (day.id === id) found = day.title || id;
      });
      (week.tasks || []).forEach(function (task) {
        if (task.id === id) found = task.title || id;
      });
    });
    if (id === "quiz") return "Study-group quiz";
    if (id === "pretest") return "Practice Pre-Test";
    return found || id;
  }

  function summarizeProgress(progress) {
    var data = courseData();
    var bag = progress || emptyProgress();
    var completedIds = [];
    function takeTrue(map) {
      Object.keys(map || {}).forEach(function (id) {
        if (map[id] === true && completedIds.indexOf(id) === -1) completedIds.push(id);
      });
    }
    takeTrue(bag.courses);
    takeTrue(bag.parts);
    takeTrue(bag.days);
    takeTrue(bag.tasks);
    takeTrue(bag.mastered);
    if (bag.quiz && bag.quiz.completed) completedIds.push("quiz");
    if (bag.pretest && bag.pretest.completed) completedIds.push("pretest");
    var totalCount = (data.courses || []).length + (data.weeks || []).reduce(function (sum, week) {
      return sum + ((week.days || []).length) + ((week.tasks || []).length);
    }, 0) + 2;
    var currentCourse = "course-1";
    (data.courses || []).some(function (course) {
      if (bag.courses && bag.courses[course.id] === true) return false;
      currentCourse = course.id;
      return true;
    });
    if ((data.courses || []).every(function (course) { return bag.courses && bag.courses[course.id] === true; })) {
      currentCourse = "done";
    }
    var currentStage = ((data.weeks || [])[0] && data.weeks[0].id) || "week-1";
    (data.weeks || []).some(function (week) {
      var ids = (week.days || []).map(function (day) { return day.id; })
        .concat((week.tasks || []).map(function (task) { return task.id; }));
      var done = ids.length && ids.every(function (id) {
        return (bag.days && bag.days[id] === true) || (bag.tasks && bag.tasks[id] === true);
      });
      if (done) return false;
      currentStage = week.id;
      return true;
    });
    if ((data.weeks || []).length && (data.weeks || []).every(function (week) {
      var ids = (week.days || []).map(function (day) { return day.id; })
        .concat((week.tasks || []).map(function (task) { return task.id; }));
      return ids.length && ids.every(function (id) {
        return (bag.days && bag.days[id] === true) || (bag.tasks && bag.tasks[id] === true);
      });
    })) {
      currentStage = "done";
    }
    return {
      completedIds: completedIds.slice(0, 80),
      completedCount: Math.min(completedIds.length, 80),
      totalCount: Math.min(Math.max(totalCount, 1), 80),
      currentStage: currentStage,
      currentCourse: currentCourse,
      pace: currentPaceId()
    };
  }

  async function writeBoardDoc() {
    var fb = firebase();
    if (!fb || !state.session || !state.profileComplete) return;
    var summary = summarizeProgress(state.progressByCourse[state.courseId] || readLocalProgress(state.courseId));
    await fb.firestoreMod.setDoc(
      fb.firestoreMod.doc(fb.db, "courses", state.courseId, "board", state.session.uid),
      {
        uid: state.session.uid,
        nickname: sanitizeNickname(state.profile.nickname),
        avatar: sanitizeAvatar(state.profile.avatarId),
        accentColor: sanitizeAccent(state.profile.accentColor),
        pace: summary.pace,
        completedIds: summary.completedIds,
        completedCount: summary.completedCount,
        totalCount: summary.totalCount,
        currentStage: summary.currentStage,
        currentCourse: summary.currentCourse,
        updatedAt: fb.firestoreMod.serverTimestamp()
      }
    );
  }

  function openProfileDialog(force) {
    if (!state.session && !force) return;
    state.profileOpen = true;
    renderProfileDialog();
    var nick = document.getElementById("profile-nickname");
    if (nick) nick.focus();
  }

  function closeProfileDialog() {
    state.profileOpen = false;
    renderProfileDialog();
  }

  function updateNicknameCounter() {
    var nick = document.getElementById("profile-nickname");
    var counter = document.getElementById("nickname-counter");
    var value = nick ? trimmedNickname(nick.value) : "";
    if (counter) counter.textContent = value.length + " / 7";
  }

  function renderProfileDialog() {
    var dialog = document.getElementById("profile-dialog");
    if (dialog) dialog.hidden = !state.profileOpen;
    var nick = document.getElementById("profile-nickname");
    if (nick && document.activeElement !== nick) nick.value = state.profile.nickname || "";
    updateNicknameCounter();
  }

  async function loadHelpBoard() {
    var prompt = document.getElementById("help-board-prompt");
    var composer = document.getElementById("help-composer");
    if (!state.session || !firebase()) {
      state.helpBoard = [];
      if (prompt) {
        prompt.hidden = false;
        prompt.textContent = SIGNED_OUT_HELP_PROMPT;
      }
      if (composer) composer.hidden = true;
      renderHelpBoard();
      return;
    }
    if (prompt) prompt.hidden = true;
    if (composer) composer.hidden = !state.profileComplete;
    var fb = firebase();
    try {
      var snap = await fb.firestoreMod.getDocs(
        fb.firestoreMod.collection(fb.db, "courses", state.courseId, "helpBoard")
      );
      var questions = [];
      for (var i = 0; i < snap.docs.length; i += 1) {
        var docSnap = snap.docs[i];
        var item = mapFeedItem(docSnap.id, docSnap.data());
        item.title = (docSnap.data() && docSnap.data().title) || "";
        item.topic = (docSnap.data() && (docSnap.data().topic || docSnap.data().week)) || "";
        var replySnap = await fb.firestoreMod.getDocs(
          fb.firestoreMod.collection(fb.db, "courses", state.courseId, "helpBoard", docSnap.id, "replies")
        );
        item.replies = [];
        replySnap.forEach(function (replyDoc) {
          item.replies.push(mapFeedItem(replyDoc.id, replyDoc.data()));
        });
        item.replies.sort(function (a, b) { return timestampValue(a.createdAt) - timestampValue(b.createdAt); });
        questions.push(item);
      }
      questions.sort(function (a, b) { return timestampValue(b.createdAt) - timestampValue(a.createdAt); });
      state.helpBoard = questions;
    } catch (err) {
      state.helpBoard = [];
      setStatus("The help board could not be loaded.");
    }
    renderHelpBoard();
  }

  function memberLine(item) {
    return el("div", { className: "member-line" }, [
      avatarNode(item, "avatar-sm"),
      el("strong", { text: item.nickname || "Study" })
    ]);
  }

  function renderHelpBoard() {
    var thread = document.getElementById("help-thread");
    if (!thread) return;
    while (thread.firstChild) thread.removeChild(thread.firstChild);
    if (!state.session) return;
    if (!state.helpBoard.length) {
      thread.appendChild(el("p", { className: "empty-state", text: "No questions yet. Ask the first one." }));
      return;
    }
    state.helpBoard.forEach(function (question) {
      var card = el("article", { className: "help-card" }, [
        memberLine(question),
        question.topic ? el("span", { className: "help-tag", text: question.topic }) : null,
        question.title ? el("h3", { text: question.title }) : null,
        el("p", { text: question.body || question.text })
      ]);
      (question.replies || []).forEach(function (reply) {
        card.appendChild(el("div", { className: "help-reply" }, [
          memberLine(reply),
          el("p", { text: reply.body || reply.text })
        ]));
      });
      if (state.profileComplete) {
        var replyBox = el("textarea", {
          className: "comment-input",
          maxlength: "2000",
          "data-reply-for": question.id,
          placeholder: "Write a helpful reply"
        });
        card.appendChild(replyBox);
        card.appendChild(el("button", {
          type: "button",
          className: "btn btn-primary",
          "data-platform": "post-reply",
          "data-id": question.id,
          text: "Reply"
        }));
      }
      thread.appendChild(card);
    });
  }

  async function postQuestion() {
    if (!state.session) {
      setStatus(SIGNED_OUT_HELP_PROMPT);
      return;
    }
    if (!requireReadyProfile()) return;
    var title = ((document.getElementById("help-title") || {}).value || "").trim().slice(0, 80);
    var text = ((document.getElementById("help-text") || {}).value || "").trim().slice(0, 2000);
    var topic = ((document.getElementById("help-topic") || {}).value || "").trim().slice(0, 40);
    if (!text) {
      setStatus("Write a short question first.");
      return;
    }
    var fb = firebase();
    var fields = publicMemberFields();
    var payload = {
      uid: fields.uid,
      nickname: fields.nickname,
      avatar: fields.avatar,
      accentColor: fields.accentColor,
      text: text,
      createdAt: fb.firestoreMod.serverTimestamp()
    };
    if (title) payload.title = title;
    if (topic) payload.topic = topic;
    try {
      await fb.firestoreMod.addDoc(
        fb.firestoreMod.collection(fb.db, "courses", state.courseId, "helpBoard"),
        payload
      );
      var titleInput = document.getElementById("help-title");
      var textInput = document.getElementById("help-text");
      var topicInput = document.getElementById("help-topic");
      if (titleInput) titleInput.value = "";
      if (textInput) textInput.value = "";
      if (topicInput) topicInput.value = "";
      await loadHelpBoard();
    } catch (err) {
      setStatus("Question could not be posted.");
    }
  }

  async function postReply(questionId) {
    if (!state.session) {
      setStatus(SIGNED_OUT_HELP_PROMPT);
      return;
    }
    if (!requireReadyProfile()) return;
    var area = document.querySelector('textarea[data-reply-for="' + questionId + '"]');
    var text = area && area.value.trim().slice(0, 2000);
    if (!text) return;
    var fb = firebase();
    var fields = publicMemberFields();
    try {
      await fb.firestoreMod.addDoc(
        fb.firestoreMod.collection(fb.db, "courses", state.courseId, "helpBoard", questionId, "replies"),
        {
          uid: fields.uid,
          nickname: fields.nickname,
          avatar: fields.avatar,
          accentColor: fields.accentColor,
          text: text,
          createdAt: fb.firestoreMod.serverTimestamp()
        }
      );
      await loadHelpBoard();
    } catch (err) {
      setStatus("Reply could not be posted.");
    }
  }

  async function loadGroupBoard() {
    var prompt = document.getElementById("progress-board-prompt");
    var filters = document.getElementById("board-filters");
    if (!state.session || !firebase()) {
      state.groupBoard = [];
      if (prompt) {
        prompt.hidden = false;
        prompt.textContent = SIGNED_OUT_BOARD_PROMPT;
      }
      if (filters) filters.hidden = true;
      renderGroupBoard();
      return;
    }
    if (prompt) prompt.hidden = true;
    if (filters) filters.hidden = false;
    var fb = firebase();
    try {
      var snap = await fb.firestoreMod.getDocs(
        fb.firestoreMod.collection(fb.db, "courses", state.courseId, "board")
      );
      var members = [];
      snap.forEach(function (docSnap) {
        var data = docSnap.data() || {};
        members.push({
          uid: data.uid || docSnap.id,
          nickname: data.nickname || "Study",
          avatar: data.avatar,
          avatarId: data.avatar || "owl",
          accentColor: data.accentColor || "teal",
          pace: data.pace || "2-week",
          completedIds: Array.isArray(data.completedIds) ? data.completedIds : [],
          completedCount: Number(data.completedCount) || 0,
          totalCount: Number(data.totalCount) || 1,
          currentStage: data.currentStage || "week-1",
          currentCourse: data.currentCourse || "course-1"
        });
      });
      members.sort(function (a, b) { return b.completedCount - a.completedCount; });
      state.groupBoard = members;
    } catch (err) {
      state.groupBoard = [];
      setStatus("The group progress board could not be loaded.");
    }
    renderGroupBoard();
  }

  function myBoardEntry() {
    var mine = (state.groupBoard || []).filter(function (item) {
      return state.session && item.uid === state.session.uid;
    })[0];
    if (mine) return mine;
    var summary = summarizeProgress(state.progressByCourse[state.courseId] || readLocalProgress(state.courseId));
    return {
      uid: state.session && state.session.uid,
      currentStage: summary.currentStage,
      currentCourse: summary.currentCourse,
      completedCount: summary.completedCount
    };
  }

  function sameStage(member, mine) {
    if (!member || !mine) return false;
    return member.currentStage === mine.currentStage ||
      member.currentCourse === mine.currentCourse ||
      member.completedCount === mine.completedCount;
  }

  function renderMemberCard(member, highlight) {
    var pct = Math.round((member.completedCount / Math.max(member.totalCount, 1)) * 100);
    var badges = (member.completedIds || []).slice(0, 8).map(function (id) {
      return el("span", { className: "board-badge", text: labelForId(id) });
    });
    return el("article", { className: "board-card" + (highlight ? " is-same-stage" : "") }, [
      memberLine(member),
      highlight ? el("p", { className: "same-stage-label", text: "At the same stage as you" }) : null,
      el("p", { className: "board-meta", text: (member.pace === "4-week" ? "4-week pace" : "2-week pace") + " · " + labelForId(member.currentCourse) + " · " + labelForId(member.currentStage) }),
      (function () {
        var bar = el("div", { className: "bar board-bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct) });
        var fill = el("span");
        fill.style.width = pct + "%";
        bar.appendChild(fill);
        return bar;
      })(),
      el("p", { className: "board-meta", text: member.completedCount + " / " + member.totalCount + " checked off" }),
      el("div", { className: "board-badges" }, badges.length ? badges : [el("span", { className: "empty-state", text: "No checkoffs yet" })])
    ]);
  }

  function renderGroupBoard() {
    var filters = document.getElementById("board-filters");
    var sameWrap = document.getElementById("board-same-stage");
    var membersWrap = document.getElementById("board-members");
    if (!membersWrap) return;
    while (membersWrap.firstChild) membersWrap.removeChild(membersWrap.firstChild);
    if (sameWrap) {
      while (sameWrap.firstChild) sameWrap.removeChild(sameWrap.firstChild);
      sameWrap.hidden = true;
    }
    if (!state.session) return;

    var mine = myBoardEntry();
    var data = courseData();
    if (filters) {
      while (filters.firstChild) filters.removeChild(filters.firstChild);
      [
        { id: "all", label: "All members" },
        { id: "same", label: "Same stage as you" }
      ].concat((data.weeks || []).map(function (week) {
        return { id: "stage:" + week.id, label: week.label || week.id };
      })).concat((data.courses || []).map(function (course) {
        return { id: "course:" + course.id, label: "Course " + course.number };
      })).forEach(function (filter) {
        filters.appendChild(el("button", {
          type: "button",
          className: "btn btn-ghost",
          "data-platform": "board-filter",
          "data-filter": filter.id,
          "aria-pressed": state.boardFilter === filter.id ? "true" : "false",
          text: filter.label
        }));
      });
    }

    var visible = (state.groupBoard || []).filter(function (member) {
      if (state.boardFilter === "same") return sameStage(member, mine);
      if (state.boardFilter.indexOf("stage:") === 0) return member.currentStage === state.boardFilter.slice(6);
      if (state.boardFilter.indexOf("course:") === 0) return member.currentCourse === state.boardFilter.slice(7);
      return true;
    });

    var peers = (state.groupBoard || []).filter(function (member) {
      return state.session && member.uid !== state.session.uid && sameStage(member, mine);
    });
    if (sameWrap && peers.length && state.boardFilter === "all") {
      sameWrap.hidden = false;
      sameWrap.appendChild(el("h3", { text: "At the same stage as you" }));
      peers.forEach(function (member) {
        sameWrap.appendChild(renderMemberCard(member, true));
      });
    }

    if (!visible.length) {
      membersWrap.appendChild(el("p", { className: "empty-state", text: "No members match this filter yet." }));
      return;
    }
    visible.forEach(function (member) {
      membersWrap.appendChild(renderMemberCard(member, sameStage(member, mine) && member.uid !== (state.session && state.session.uid)));
    });
  }

  function openHubView(viewId) {
    showHub();
    if (root.CourseApp && root.CourseApp.showView) root.CourseApp.showView(viewId);
    if (viewId === "help") loadHelpBoard();
    if (viewId === "board") loadGroupBoard();
  }

  function renderAuthButtons(container) {
    if (!container) return;
    while (container.firstChild) container.removeChild(container.firstChild);
    if (state.session) {
      container.appendChild(el("button", {
        type: "button",
        className: "profile-chip",
        "data-platform": "open-profile",
        "aria-label": "Edit display name and avatar"
      }, [
        avatarNode(state.profile, "avatar-sm"),
        el("span", { className: "auth-nickname", text: state.profile.nickname })
      ]));
      container.appendChild(el("button", {
        type: "button",
        className: "btn btn-ghost",
        "data-platform": "sign-out",
        text: "Sign out"
      }));
      return;
    }
    container.appendChild(el("button", {
      type: "button",
      className: "btn btn-google",
      "data-platform": "sign-google",
      disabled: !state.firebaseReady,
      "aria-disabled": state.firebaseReady ? "false" : "true",
      text: "Sign in with Google"
    }));
  }

  function updateSignInCopy() {
    var live = state.firebaseReady;
    var signinCopy = document.getElementById("signin-copy");
    var signinNote = document.getElementById("signin-privacy-note");
    var hubNote = document.getElementById("hub-privacy-note");
    var toolbarHint = document.getElementById("toolbar-signin-hint");
    if (signinCopy) {
      signinCopy.textContent = live
        ? "Sign in with Google to sync progress across devices. We never create a password here, and we never store your email or legal name."
        : "Browse the study hub, take the Study Group Practice Pre-Test, and invite a friend without an account.";
    }
    if (signinNote) {
      signinNote.textContent = live
        ? "Browse the current course, the Study Group Practice Pre-Test, syllabus, flashcards, and quizzes without an account. Sign in to save progress, pick a 1–7 character display name and avatar, check in, comment, and use Need a little help."
        : "Explore the current course, the Study Group Practice Pre-Test, syllabus, flashcards, and quizzes without an account.";
    }
    if (hubNote) {
      hubNote.textContent = live
        ? "Browse freely. Sign in with Google to save progress, pick a 1–7 character display name and avatar, check in, comment, ask for help, and see the group progress board. We store only an opaque account id, display name, avatar, progress, check-ins, comments, help posts, and a progress summary."
        : "Browse freely. Course pages stay open without an account. Progress stays on this device until you sign in.";
    }
    if (toolbarHint) {
      toolbarHint.textContent = state.session
        ? ""
        : SIGNED_OUT_FEED_PROMPT;
    }
  }

  function renderChrome() {
    updateSignInCopy();
    renderAuthButtons(document.getElementById("auth-actions"));
    renderAuthButtons(document.getElementById("auth-actions-toolbar"));
    renderAuthButtons(document.getElementById("auth-actions-landing"));
    applyView();
    var switcher = document.getElementById("course-switcher");
    if (switcher) {
      while (switcher.firstChild) switcher.removeChild(switcher.firstChild);
      (root.StudyCatalog.courses || []).forEach(function (course) {
        switcher.appendChild(el("button", {
          type: "button",
          className: "course-chip",
          "aria-pressed": course.id === state.courseId ? "true" : "false",
          "data-platform": "select-course",
          "data-course": course.id,
          text: course.kicker + " · " + course.shortTitle
        }));
      });
    }
  }

  function renderToolbar() {
    var panel = document.getElementById("study-toolbar");
    var backdrop = document.getElementById("toolbar-backdrop");
    if (!panel) return;
    panel.classList.toggle("is-open", state.toolbarOpen);
    panel.setAttribute("aria-hidden", state.toolbarOpen || window.matchMedia("(min-width: 1100px)").matches ? "false" : "true");
    if (backdrop) backdrop.hidden = !state.toolbarOpen || window.matchMedia("(min-width: 1100px)").matches;
    document.body.classList.toggle("toolbar-open", state.toolbarOpen);

    var weekRow = document.getElementById("toolbar-weeks");
    var course = root.StudyCatalog.get(state.courseId);
    if (weekRow && course && course.data && course.data.weeks) {
      while (weekRow.firstChild) weekRow.removeChild(weekRow.firstChild);
      course.data.weeks.forEach(function (week) {
        weekRow.appendChild(el("button", {
          type: "button",
          className: "pill",
          "aria-selected": week.id === state.weekId ? "true" : "false",
          "data-platform": "select-week",
          "data-week": week.id,
          text: week.label
        }));
      });
    }

    var signedIn = Boolean(state.session);
    var checkins = document.getElementById("toolbar-checkins");
    if (checkins) {
      while (checkins.firstChild) checkins.removeChild(checkins.firstChild);
      if (!signedIn) {
        checkins.appendChild(el("p", { className: "empty-state", text: SIGNED_OUT_FEED_PROMPT }));
      } else {
        var list = state.feed.checkins || [];
        if (!list.length) {
          checkins.appendChild(el("p", { className: "empty-state", text: "No check-ins yet this week." }));
        }
        list.forEach(function (item) {
          checkins.appendChild(el("div", { className: "checkin-row" }, [
            avatarNode(item, "avatar-sm"),
            el("span", { text: item.nickname || "Study" })
          ]));
        });
      }
    }

    var comments = document.getElementById("toolbar-comments");
    if (comments) {
      while (comments.firstChild) comments.removeChild(comments.firstChild);
      if (!signedIn) {
        comments.appendChild(el("p", { className: "empty-state", text: SIGNED_OUT_FEED_PROMPT }));
      } else {
        var thread = state.feed.comments || [];
        if (!thread.length) {
          comments.appendChild(el("p", { className: "empty-state", text: "No comments yet. Start the weekly discussion." }));
        }
        thread.forEach(function (comment) {
          var mine = state.session && comment.uid === state.session.uid;
          var card = el("article", { className: "comment-card" }, [
            el("div", { className: "comment-head" }, [
              avatarNode(comment, "avatar-sm"),
              el("strong", { text: comment.nickname || "Study" }),
              comment.edited ? el("span", { className: "edited-label", text: "Edited" }) : null
            ])
          ]);
          if (state.editingCommentId === comment.id) {
            var area = el("textarea", { className: "comment-input", maxlength: "1000", "data-edit-id": comment.id });
            area.value = comment.body;
            card.appendChild(area);
            card.appendChild(el("div", { className: "comment-actions" }, [
              el("button", { type: "button", className: "btn btn-primary", "data-platform": "save-edit", "data-id": comment.id, text: "Save" }),
              el("button", { type: "button", className: "btn btn-ghost", "data-platform": "cancel-edit", text: "Cancel" })
            ]));
          } else {
            card.appendChild(el("p", { text: comment.body }));
            if (mine) {
              card.appendChild(el("div", { className: "comment-actions" }, [
                el("button", { type: "button", className: "btn btn-ghost", "data-platform": "edit-comment", "data-id": comment.id, text: "Edit" }),
                el("button", { type: "button", className: "btn btn-danger", "data-platform": "delete-comment", "data-id": comment.id, text: "Delete" })
              ]));
            }
          }
          comments.appendChild(card);
        });
      }
    }

    var composer = document.getElementById("comment-composer");
    if (composer) composer.hidden = !signedIn;
    var signinHint = document.getElementById("toolbar-signin-hint");
    if (signinHint) signinHint.hidden = signedIn;
    var checkinBtn = document.querySelector("[data-platform='check-in']");
    if (checkinBtn) checkinBtn.disabled = !signedIn;

    renderProfileDialog();
    var avatarPicker = document.getElementById("avatar-picker");
    if (avatarPicker) {
      while (avatarPicker.firstChild) avatarPicker.removeChild(avatarPicker.firstChild);
      AVATARS.forEach(function (avatar) {
        var btn = el("button", {
          type: "button",
          className: "avatar-choice accent-" + state.profile.accentColor,
          "aria-pressed": state.profile.avatarId === avatar.id ? "true" : "false",
          "data-platform": "pick-avatar",
          "data-avatar": avatar.id,
          "aria-label": avatar.label
        });
        btn.appendChild(svgIcon(avatar.id));
        avatarPicker.appendChild(btn);
      });
    }
    var accentPicker = document.getElementById("accent-picker");
    if (accentPicker) {
      while (accentPicker.firstChild) accentPicker.removeChild(accentPicker.firstChild);
      ACCENTS.forEach(function (accent) {
        accentPicker.appendChild(el("button", {
          type: "button",
          className: "accent-choice accent-" + accent,
          "aria-pressed": state.profile.accentColor === accent ? "true" : "false",
          "data-platform": "pick-accent",
          "data-accent": accent,
          "aria-label": accent
        }));
      });
    }
    var profileBox = document.getElementById("profile-editor");
    if (profileBox) profileBox.hidden = !signedIn;
  }

  function setToolbarOpen(open) {
    state.toolbarOpen = open;
    renderToolbar();
  }

  async function onPlatformClick(event) {
    var target = event.target.closest("[data-platform]");
    if (!target) return;
    var action = target.getAttribute("data-platform");
    if (action === "toggle-toolbar") setToolbarOpen(!state.toolbarOpen);
    if (action === "close-toolbar") setToolbarOpen(false);
    if (action === "sign-google") startGoogleSignIn();
    if (action === "sign-out") signOut();
    if (action === "show-landing") showLanding();
    if (action === "explore-course") showHub();
    if (action === "start-pretest") {
      showHub();
      if (root.CourseApp && root.CourseApp.startPretest) root.CourseApp.startPretest();
    }
    if (action === "open-help") openHubView("help");
    if (action === "open-board") openHubView("board");
    if (action === "open-profile") openProfileDialog(false);
    if (action === "close-profile") closeProfileDialog();
    if (action === "post-question") postQuestion();
    if (action === "post-reply") postReply(target.getAttribute("data-id"));
    if (action === "board-filter") {
      state.boardFilter = target.getAttribute("data-filter") || "all";
      renderGroupBoard();
    }
    if (action === "open-invite") openInvite();
    if (action === "close-invite") closeInvite();
    if (action === "email-invite") sendEmailInvite(target);
    if (action === "copy-invite-link") copyInviteLink(target);
    if (action === "copy-invite-message") copyInviteMessage(target);
    if (action === "check-in") checkIn();
    if (action === "select-week") {
      state.weekId = target.getAttribute("data-week");
      if (root.CourseApp && root.CourseApp.setWeek) root.CourseApp.setWeek(state.weekId);
      loadFeed();
    }
    if (action === "select-course") {
      state.courseId = target.getAttribute("data-course");
      var course = root.StudyCatalog.get(state.courseId);
      if (course && course.data && course.data.weeks) state.weekId = course.data.weeks[0].id;
      if (root.CourseApp && root.CourseApp.loadCourse) root.CourseApp.loadCourse(course);
      renderChrome();
      loadFeed();
    }
    if (action === "pick-avatar") {
      state.profile.avatarId = sanitizeAvatar(target.getAttribute("data-avatar"));
      persistLocalProfile();
      renderToolbar();
      renderChrome();
    }
    if (action === "pick-accent") {
      state.profile.accentColor = sanitizeAccent(target.getAttribute("data-accent"));
      persistLocalProfile();
      renderToolbar();
      renderChrome();
    }
    if (action === "save-profile") {
      var nick = document.getElementById("profile-nickname");
      saveProfile({ nickname: nick && nick.value, avatarId: state.profile.avatarId, accentColor: state.profile.accentColor }, { requireValid: true }).then(function (ok) {
        if (ok) {
          setProfileFeedback("");
          closeProfileDialog();
        }
      });
    }
    if (action === "post-comment") {
      var input = document.getElementById("comment-input");
      var body = input && input.value.trim();
      if (!body) return;
      input.value = "";
      submitComment(body).catch(function () { setStatus("Comment could not be saved."); });
    }
    if (action === "edit-comment") {
      state.editingCommentId = target.getAttribute("data-id");
      renderToolbar();
    }
    if (action === "cancel-edit") {
      state.editingCommentId = null;
      renderToolbar();
    }
    if (action === "save-edit") {
      var id = target.getAttribute("data-id");
      var area = document.querySelector('textarea[data-edit-id="' + id + '"]');
      if (area && area.value.trim()) editComment(id, area.value.trim()).catch(function () { setStatus("Could not edit that comment."); });
    }
    if (action === "delete-comment") {
      deleteComment(target.getAttribute("data-id")).catch(function () { setStatus("Could not delete that comment."); });
    }
  }

  function siteUrl() {
    var configured = state.config && typeof state.config.siteUrl === "string" ? state.config.siteUrl.trim() : "";
    if (configured) return configured.replace(/\/$/, "") + "/";
    var path = window.location.pathname.replace(/index\.html$/i, "");
    return window.location.origin + path.replace(/\/?$/, "/");
  }

  function inviteMessage() {
    return "Join me in the AI Study Group. We're currently studying for Google Cloud Generative AI Leader with the Google Skills track: " + siteUrl();
  }

  function inviteEmailBody() {
    return [
      "Hi,",
      "",
      "I'm studying with a small group in the AI Study Group.",
      "We are currently studying for Google Cloud Generative AI Leader, following the Google Skills track.",
      "",
      "Join us here: " + siteUrl(),
      "",
      "See you in the study group."
    ].join("\n");
  }

  function inviteRoot(target) {
    return target && target.closest ? target.closest("[data-invite-root]") : null;
  }

  function inviteEmailValue(target) {
    var rootNode = inviteRoot(target);
    var input = rootNode ? rootNode.querySelector(".invite-email") : null;
    return input ? input.value.trim() : "";
  }

  function setInviteFeedback(target, message) {
    var rootNode = inviteRoot(target);
    var note = rootNode ? rootNode.querySelector(".invite-feedback") : null;
    if (note) note.textContent = message || "";
  }

  function looksLikeEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function sendEmailInvite(target) {
    var email = inviteEmailValue(target);
    if (email && !looksLikeEmail(email)) {
      setInviteFeedback(target, "Enter a valid friend email, or leave it blank.");
      return;
    }
    var href = "mailto:" + (email ? encodeURIComponent(email) : "") +
      "?subject=" + encodeURIComponent("Join me in the AI Study Group — Generative AI Leader") +
      "&body=" + encodeURIComponent(inviteEmailBody());
    window.location.href = href;
    setInviteFeedback(target, "Opening your mail app with a ready-to-send invite.");
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (err) {
        /* Fall through to a selection-based copy when clipboard permission is blocked. */
      }
    }
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.className = "offscreen-copy";
    document.body.appendChild(area);
    area.select();
    var copied = document.execCommand("copy");
    document.body.removeChild(area);
    if (!copied) throw new Error("copy failed");
  }

  async function copyInviteLink(target) {
    try {
      await copyText(siteUrl());
      setInviteFeedback(target, "Invite link copied.");
    } catch (err) {
      setInviteFeedback(target, "Could not copy the invite link.");
    }
  }

  async function copyInviteMessage(target) {
    try {
      await copyText(inviteMessage());
      setInviteFeedback(target, "Invite message copied.");
    } catch (err) {
      setInviteFeedback(target, "Could not copy the invite message.");
    }
  }

  function hashView() {
    var hash = (window.location.hash || "").replace(/^#/, "");
    if (hash === "home" || hash === "landing") return "landing";
    if (hash === "course" || hash === "hub") return "hub";
    return null;
  }

  function resolveView() {
    var hashed = hashView();
    if (hashed) return hashed;
    if (state.session) return "hub";
    return "landing";
  }

  function applyView() {
    var landing = state.view === "landing";
    document.body.classList.toggle("is-landing", landing);
    document.body.classList.toggle("is-hub", !landing);
    var landingView = document.getElementById("landing-view");
    if (landingView) landingView.hidden = !landing;
    var skip = document.getElementById("skip-link");
    if (skip) {
      skip.setAttribute("href", landing ? "#landing-main" : "#main");
      skip.textContent = landing ? "Skip to welcome" : "Skip to course content";
    }
    document.title = landing
      ? "AI Study Group"
      : "AI Study Group · Generative AI Leader Study Course";
    var dialog = document.getElementById("invite-dialog");
    if (dialog) dialog.hidden = !state.inviteOpen;
    renderProfileDialog();
  }

  function setHash(next) {
    var hash = next === "landing" ? "#home" : "#course";
    if (window.location.hash !== hash) {
      window.history.replaceState({}, document.title, window.location.pathname + window.location.search + hash);
    }
  }

  function showLanding() {
    state.view = "landing";
    state.inviteOpen = false;
    setHash("landing");
    applyView();
    window.scrollTo(0, 0);
  }

  function showHub() {
    state.view = "hub";
    state.inviteOpen = false;
    setHash("hub");
    applyView();
    window.scrollTo(0, 0);
  }

  function openInvite() {
    if (state.view === "landing") {
      var panel = document.getElementById("invite-title");
      if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
      var email = document.getElementById("invite-email");
      if (email) email.focus();
      return;
    }
    state.inviteOpen = true;
    applyView();
    var dialogEmail = document.getElementById("invite-email-dialog");
    if (dialogEmail) dialogEmail.focus();
  }

  function closeInvite() {
    state.inviteOpen = false;
    applyView();
  }

  function bindAuthListener() {
    var fb = firebase();
    if (!fb) return Promise.resolve();
    return new Promise(function (resolve) {
      var settled = false;
      fb.authMod.getRedirectResult(fb.auth).catch(function () {
        setStatus("Google Sign-In could not be completed.");
      }).finally(function () {
        fb.authMod.onAuthStateChanged(fb.auth, function (user) {
          var work = Promise.resolve();
          if (user) {
            work = syncSignedInUser(user);
          } else {
            clearSession();
          }
          work.finally(function () {
            if (state.session && !hashView()) state.view = "hub";
            renderChrome();
            renderToolbar();
            loadFeed();
            loadHelpBoard();
            loadGroupBoard();
            if (!settled) {
              settled = true;
              resolve();
            }
          });
        });
      });
    });
  }

  async function boot() {
    state.profile = profileFromStore(readJson(LOCAL_PROFILE_KEY, defaultProfile()));
    await loadConfig();
    await bindAuthListener();
    if (!state.session) {
      state.view = resolveView();
      renderChrome();
      renderToolbar();
      await loadFeed();
      renderHelpBoard();
      renderGroupBoard();
    }
    document.addEventListener("click", onPlatformClick);
    var nickInput = document.getElementById("profile-nickname");
    if (nickInput) nickInput.addEventListener("input", updateNicknameCounter);
    window.addEventListener("resize", renderToolbar);
    window.addEventListener("hashchange", function () {
      var hashed = hashView();
      if (!hashed) return;
      state.view = hashed;
      applyView();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && state.inviteOpen) closeInvite();
      if (event.key === "Escape" && state.profileOpen && state.profileComplete) closeProfileDialog();
    });
    var inviteDialog = document.getElementById("invite-dialog");
    if (inviteDialog) {
      inviteDialog.addEventListener("click", function (event) {
        if (event.target === inviteDialog) closeInvite();
      });
    }
    if (root.CourseApp && typeof root.CourseApp.start === "function") {
      var course = root.StudyCatalog.get(state.courseId);
      root.CourseApp.start(course, loadLocalProgress(state.courseId));
    }
  }

  root.StudyPlatform = {
    boot: boot,
    saveProgress: saveProgress,
    loadLocalProgress: loadLocalProgress,
    setWeek: function (weekId) {
      if (state.weekId === weekId) return;
      state.weekId = weekId;
      loadFeed();
    },
    getCourseId: function () { return state.courseId; },
    isPreview: function () { return !state.firebaseReady; },
    isSignedIn: function () { return Boolean(state.session); },
    onViewChange: function (view) {
      if (view === "help") loadHelpBoard();
      if (view === "board") loadGroupBoard();
    },
    onPaceChange: function () {
      var course = root.StudyCatalog.get(state.courseId);
      var weeks = course && course.data && course.data.weeks ? course.data.weeks : [];
      if (!weeks.filter(function (week) { return week.id === state.weekId; }).length) {
        state.weekId = weeks[0] ? weeks[0].id : "week-1";
      }
      renderToolbar();
      loadFeed();
      if (state.session && state.profileComplete) writeBoardDoc().catch(function () {});
    }
  };
})(window);
