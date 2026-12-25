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
    { id: "leaf", label: "Leaf" }
  ];
  var ACCENTS = ["teal", "blue", "amber", "rose", "navy", "violet"];
  var PREVIEW_KEY = "studyGroup.preview.v1";
  var TOKEN_KEY = "studyGroup.tokens.v1";
  var PKCE_KEY = "studyGroup.pkce.v1";

  var state = {
    config: null,
    previewMode: true,
    session: null,
    profile: { nickname: "Study Member", avatarId: "owl", accentColor: "teal" },
    progressByCourse: {},
    checkins: {},
    feed: { checkins: [], comments: [] },
    courseId: "genai-leader",
    weekId: "week-1",
    toolbarOpen: false,
    editingCommentId: null,
    saveTimer: null,
    view: "landing",
    inviteOpen: false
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
      leaf: "M18 40c0-14 12-24 28-26-2 16-12 28-26 30 4-8 10-14 18-18-10 2-16 8-20 14z"
    };
    path.setAttribute("d", d[avatarId] || d.owl);
    svg.appendChild(path);
    return svg;
  }

  function avatarNode(profile, sizeClass) {
    var wrap = el("span", {
      className: "study-avatar " + (sizeClass || "") + " accent-" + ((profile && profile.accentColor) || "teal"),
      title: (profile && profile.nickname) || "Study Member"
    });
    wrap.appendChild(svgIcon((profile && profile.avatarId) || "owl"));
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

  function previewBag() {
    return readJson(PREVIEW_KEY, {
      session: null,
      profile: { nickname: "Study Member", avatarId: "owl", accentColor: "teal" },
      progressByCourse: {},
      feeds: {}
    });
  }

  function savePreview(bag) {
    writeJson(PREVIEW_KEY, bag);
  }

  function configValue(config, key) {
    return config && typeof config[key] === "string" ? config[key].trim() : "";
  }

  function configReady(config) {
    return Boolean(
      configValue(config, "userPoolId") &&
      configValue(config, "clientId") &&
      configValue(config, "cognitoDomain") &&
      configValue(config, "apiUrl")
    );
  }

  function isMine(item) {
    if (!state.session || !item) return false;
    if (item.mine === true) return true;
    return Boolean(state.previewMode && item.sub && item.sub === state.session.sub);
  }

  function redirectUri() {
    if (state.config && state.config.redirectUri) return state.config.redirectUri;
    return window.location.origin + "/";
  }

  function bytesToBase64Url(bytes) {
    var str = "";
    bytes.forEach(function (b) { str += String.fromCharCode(b); });
    return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function randomVerifier() {
    var bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return bytesToBase64Url(bytes);
  }

  async function challengeFor(verifier) {
    var digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return bytesToBase64Url(new Uint8Array(digest));
  }

  function parseJwtSub(token) {
    try {
      var payload = token.split(".")[1];
      var json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
      return json && typeof json.sub === "string" ? json.sub : null;
    } catch (err) {
      return null;
    }
  }

  async function loadConfig() {
    try {
      var response = await fetch("config.json", { cache: "no-store" });
      if (!response.ok) throw new Error("missing config");
      state.config = await response.json();
    } catch (err) {
      state.config = {};
    }
    state.previewMode = !configReady(state.config);
  }

  async function startFederatedLogin(provider) {
    if (state.previewMode) {
      setStatus("Sign-in is coming soon.");
      return;
    }
    if (provider === "SignInWithApple" && !state.config.appleEnabled) {
      setStatus("Sign in with Apple is not enabled on this deployment yet.");
      return;
    }
    var verifier = randomVerifier();
    var oauthState = randomVerifier();
    var challenge = await challengeFor(verifier);
    sessionStorage.setItem(PKCE_KEY, JSON.stringify({
      verifier: verifier,
      provider: provider,
      state: oauthState
    }));
    var url = state.config.cognitoDomain.replace(/\/$/, "") +
      "/oauth2/authorize?response_type=code" +
      "&client_id=" + encodeURIComponent(state.config.clientId) +
      "&redirect_uri=" + encodeURIComponent(redirectUri()) +
      "&scope=openid" +
      "&state=" + encodeURIComponent(oauthState) +
      "&code_challenge_method=S256" +
      "&code_challenge=" + encodeURIComponent(challenge) +
      "&identity_provider=" + encodeURIComponent(provider);
    window.location.assign(url);
  }

  function clearOAuthQuery() {
    window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
  }

  async function finishOAuthCallback() {
    var params = new URLSearchParams(window.location.search);
    var code = params.get("code");
    var oauthError = params.get("error");
    if (state.previewMode) return;
    if (oauthError) {
      sessionStorage.removeItem(PKCE_KEY);
      clearOAuthQuery();
      setStatus("Sign-in could not be completed.");
      return;
    }
    if (!code) return;
    var pkce = {};
    try { pkce = JSON.parse(sessionStorage.getItem(PKCE_KEY) || "{}"); } catch (err) { pkce = {}; }
    var returnedState = params.get("state") || "";
    sessionStorage.removeItem(PKCE_KEY);
    if (!pkce.verifier || !pkce.state || !returnedState || pkce.state !== returnedState) {
      clearOAuthQuery();
      setStatus("Sign-in could not be completed.");
      return;
    }
    var body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: state.config.clientId,
      code: code,
      redirect_uri: redirectUri(),
      code_verifier: pkce.verifier
    });
    var response = await fetch(state.config.cognitoDomain.replace(/\/$/, "") + "/oauth2/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: body.toString()
    });
    if (!response.ok) {
      clearOAuthQuery();
      setStatus("Sign-in could not be completed.");
      return;
    }
    var tokens = await response.json();
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify({
      idToken: tokens.id_token,
      accessToken: tokens.access_token
    }));
    clearOAuthQuery();
  }

  function currentTokens() {
    try { return JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null"); } catch (err) { return null; }
  }

  function signOut() {
    if (state.previewMode) {
      var bag = previewBag();
      bag.session = null;
      savePreview(bag);
      state.session = null;
      renderChrome();
      renderToolbar();
      return;
    }
    sessionStorage.removeItem(TOKEN_KEY);
    var logout = state.config.cognitoDomain.replace(/\/$/, "") +
      "/logout?client_id=" + encodeURIComponent(state.config.clientId) +
      "&logout_uri=" + encodeURIComponent(redirectUri());
    window.location.assign(logout);
  }

  async function api(path, options) {
    var tokens = currentTokens();
    var headers = { "content-type": "application/json" };
    if (tokens && tokens.idToken) headers.Authorization = "Bearer " + tokens.idToken;
    var response = await fetch(state.config.apiUrl.replace(/\/$/, "") + path, {
      method: (options && options.method) || "GET",
      headers: headers,
      body: options && options.body ? JSON.stringify(options.body) : undefined
    });
    var data = null;
    try { data = await response.json(); } catch (err) { data = null; }
    if (!response.ok) {
      var error = new Error((data && data.error) || "Request failed");
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function feedKey() {
    return state.courseId + ":" + state.weekId;
  }

  async function loadSessionAndProfile() {
    if (state.previewMode) {
      var bag = previewBag();
      state.session = null;
      state.profile = bag.profile || state.profile;
      state.progressByCourse = bag.progressByCourse || {};
      return;
    }
    var tokens = currentTokens();
    if (!tokens || !tokens.idToken) {
      state.session = null;
      return;
    }
    var sub = parseJwtSub(tokens.idToken);
    if (!sub) {
      state.session = null;
      return;
    }
    state.session = { sub: sub, preview: false };
    try {
      var me = await api("/me?courseId=" + encodeURIComponent(state.courseId));
      state.profile = me.profile;
      state.progressByCourse[state.courseId] = me.progress;
      state.checkins = me.checkins || {};
      if (root.CourseApp && typeof root.CourseApp.applyProgress === "function" && me.progress) {
        root.CourseApp.applyProgress(me.progress);
      }
    } catch (err) {
      setStatus("Signed in, but progress could not be loaded.");
    }
  }

  async function loadFeed() {
    if (state.previewMode) {
      var bag = previewBag();
      state.feed = (bag.feeds && bag.feeds[feedKey()]) || { checkins: [], comments: [] };
      renderToolbar();
      return;
    }
    if (!state.session) {
      state.feed = { checkins: [], comments: [] };
      renderToolbar();
      return;
    }
    try {
      var feed = await api("/courses/" + encodeURIComponent(state.courseId) +
        "/weeks/" + encodeURIComponent(state.weekId));
      state.feed = { checkins: feed.checkins || [], comments: feed.comments || [] };
    } catch (err) {
      state.feed = { checkins: [], comments: [] };
    }
    renderToolbar();
  }

  function persistPreviewFeed() {
    var bag = previewBag();
    bag.feeds = bag.feeds || {};
    bag.feeds[feedKey()] = state.feed;
    bag.profile = state.profile;
    bag.session = state.session;
    bag.progressByCourse = state.progressByCourse;
    savePreview(bag);
  }

  async function saveProfile(partial) {
    state.profile = Object.assign({}, state.profile, partial);
    renderChrome();
    renderToolbar();
    if (!state.session) return;
    if (state.previewMode) {
      persistPreviewFeed();
      return;
    }
    await api("/me", {
      method: "PUT",
      body: {
        nickname: state.profile.nickname,
        avatarId: state.profile.avatarId,
        accentColor: state.profile.accentColor
      }
    });
  }

  async function saveProgress(courseId, progress) {
    state.progressByCourse[courseId] = progress;
    if (!state.session) {
      try { localStorage.setItem("studyGroup.localProgress." + courseId, JSON.stringify(progress)); } catch (err) {}
      return;
    }
    if (state.previewMode) {
      persistPreviewFeed();
      return;
    }
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(function () {
      api("/me", {
        method: "PUT",
        body: {
          nickname: state.profile.nickname,
          avatarId: state.profile.avatarId,
          accentColor: state.profile.accentColor,
          courseId: courseId,
          progress: progress
        }
      }).catch(function () {
        setStatus("Progress saved on this device; cloud sync will retry on the next change.");
      });
    }, 250);
  }

  function loadLocalProgress(courseId) {
    if (state.progressByCourse[courseId]) return state.progressByCourse[courseId];
    return readJson("studyGroup.localProgress." + courseId, null);
  }

  async function checkIn() {
    if (!state.session) {
      setStatus(state.previewMode ? "Sign-in is coming soon. You can still browse the course." : "Sign in to check in for this week.");
      return;
    }
    var optimistic = {
      mine: true,
      sub: state.previewMode ? state.session.sub : undefined,
      nickname: state.profile.nickname,
      avatarId: state.profile.avatarId,
      accentColor: state.profile.accentColor,
      checkedInAt: new Date().toISOString()
    };
    state.feed.checkins = (state.feed.checkins || []).filter(function (item) {
      return !isMine(item);
    }).concat([optimistic]);
    renderToolbar();
    if (state.previewMode) {
      persistPreviewFeed();
      return;
    }
    try {
      state.feed = await api("/courses/" + state.courseId + "/weeks/" + state.weekId + "/checkin", { method: "PUT" });
      renderToolbar();
    } catch (err) {
      setStatus("Check-in could not be saved.");
    }
  }

  async function submitComment(body) {
    if (!state.session) {
      setStatus(state.previewMode ? "Sign-in is coming soon. You can still browse the course." : "Sign in to comment.");
      return;
    }
    if (state.previewMode) {
      var comment = {
        id: "local-" + Date.now(),
        mine: true,
        sub: state.session.sub,
        nickname: state.profile.nickname,
        avatarId: state.profile.avatarId,
        accentColor: state.profile.accentColor,
        body: body,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        edited: false
      };
      state.feed.comments = (state.feed.comments || []).concat([comment]);
      persistPreviewFeed();
      renderToolbar();
      return;
    }
    var created = await api("/courses/" + state.courseId + "/weeks/" + state.weekId + "/comments", {
      method: "POST",
      body: { body: body }
    });
    state.feed.comments = (state.feed.comments || []).concat([created.comment]);
    renderToolbar();
  }

  async function editComment(commentId, body) {
    var comments = state.feed.comments || [];
    var current = comments.filter(function (item) { return item.id === commentId; })[0];
    if (!current || !isMine(current)) return;
    current.body = body;
    current.edited = true;
    current.updatedAt = new Date().toISOString();
    state.editingCommentId = null;
    renderToolbar();
    if (state.previewMode) {
      persistPreviewFeed();
      return;
    }
    await api("/courses/" + state.courseId + "/weeks/" + state.weekId + "/comments/" + commentId, {
      method: "PATCH",
      body: { body: body }
    });
  }

  async function deleteComment(commentId) {
    var comments = state.feed.comments || [];
    var current = comments.filter(function (item) { return item.id === commentId; })[0];
    if (!current || !isMine(current)) return;
    state.feed.comments = comments.filter(function (item) { return item.id !== commentId; });
    renderToolbar();
    if (state.previewMode) {
      persistPreviewFeed();
      return;
    }
    await api("/courses/" + state.courseId + "/weeks/" + state.weekId + "/comments/" + commentId, {
      method: "DELETE"
    });
  }

  function setStatus(message) {
    var node = document.getElementById("platform-status");
    if (node) node.textContent = message || "";
  }

  function appleSignInVisible() {
    return Boolean(state.config && state.config.appleEnabled);
  }

  function renderAuthButtons(container, options) {
    if (!container) return;
    while (container.firstChild) container.removeChild(container.firstChild);
    if (state.session) {
      container.appendChild(avatarNode(state.profile, "avatar-sm"));
      container.appendChild(el("span", { className: "auth-nickname", text: state.profile.nickname }));
      container.appendChild(el("button", {
        type: "button",
        className: "btn btn-ghost",
        "data-platform": "sign-out",
        text: "Sign out"
      }));
      return;
    }
    if (state.previewMode) {
      container.appendChild(el("button", {
        type: "button",
        className: "btn btn-google",
        disabled: true,
        "aria-disabled": "true",
        text: "Sign in with Google"
      }));
      container.appendChild(el("span", {
        className: "coming-soon-badge",
        text: "Coming soon"
      }));
      return;
    }
    container.appendChild(el("button", {
      type: "button",
      className: "btn btn-google",
      "data-platform": "sign-google",
      text: "Sign in with Google"
    }));
    if (appleSignInVisible(options)) {
      container.appendChild(el("button", {
        type: "button",
        className: "btn btn-apple",
        "data-platform": "sign-apple",
        text: "Sign in with Apple"
      }));
    }
  }

  function updateSignInCopy() {
    var comingSoon = state.previewMode;
    var signinCopy = document.getElementById("signin-copy");
    var signinNote = document.getElementById("signin-privacy-note");
    var hubNote = document.getElementById("hub-privacy-note");
    var toolbarHint = document.getElementById("toolbar-signin-hint");
    if (signinCopy) {
      signinCopy.textContent = comingSoon
        ? "Sign-in is coming soon. Browse the study hub, take the Study Group Practice Pre-Test, and invite a friend without an account."
        : "Use a federated Google account. We never create a password here. Cognito stores the email returned by Google or Apple so membership can be checked; study progress and check-ins do not keep that email.";
    }
    if (signinNote) {
      signinNote.textContent = comingSoon
        ? "Explore the current course, the Study Group Practice Pre-Test, syllabus, flashcards, and quizzes without an account. Sign-in will save progress, avatars, check-ins, and comments later."
        : "Browse Course 1 without an account. Sign in to save progress, pick a study avatar, check in, and comment.";
    }
    if (hubNote) {
      hubNote.textContent = comingSoon
        ? "Browse freely. Course pages stay open without an account. Sign-in is coming soon for saving progress, avatars, check-ins, and comments."
        : "Browse freely. Sign in with Google or Apple to save progress, pick a study avatar, check in, and comment. Study records keep a nickname, avatar, progress, check-ins, and comments. Cognito stores the email from Google or Apple.";
    }
    if (toolbarHint) {
      toolbarHint.textContent = comingSoon
        ? "Sign-in is coming soon. Course pages stay readable without an account."
        : "Sign in to save progress, choose an avatar, check in, and comment. Course pages stay readable without an account.";
    }
  }

  function renderChrome() {
    updateSignInCopy();
    renderAuthButtons(document.getElementById("auth-actions"));
    renderAuthButtons(document.getElementById("auth-actions-toolbar"));
    renderAuthButtons(document.getElementById("auth-actions-landing"), { landing: true });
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

    var checkins = document.getElementById("toolbar-checkins");
    if (checkins) {
      while (checkins.firstChild) checkins.removeChild(checkins.firstChild);
      var list = state.feed.checkins || [];
      if (!list.length) {
        checkins.appendChild(el("p", { className: "empty-state", text: "No check-ins yet this week." }));
      }
      list.forEach(function (item) {
        checkins.appendChild(el("div", { className: "checkin-row" }, [
          avatarNode(item, "avatar-sm"),
          el("span", { text: item.nickname || "Study Member" })
        ]));
      });
    }

    var comments = document.getElementById("toolbar-comments");
    if (comments) {
      while (comments.firstChild) comments.removeChild(comments.firstChild);
      var thread = state.feed.comments || [];
      if (!thread.length) {
        comments.appendChild(el("p", { className: "empty-state", text: "No comments yet. Start the weekly discussion." }));
      }
      thread.forEach(function (comment) {
        var mine = isMine(comment);
        var card = el("article", { className: "comment-card" }, [
          el("div", { className: "comment-head" }, [
            avatarNode(comment, "avatar-sm"),
            el("strong", { text: comment.nickname || "Study Member" }),
            comment.edited ? el("span", { className: "edited-label", text: "Edited" }) : null
          ])
        ]);
        if (state.editingCommentId === comment.id) {
          var area = el("textarea", { className: "comment-input", maxlength: "500", "data-edit-id": comment.id });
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

    var composer = document.getElementById("comment-composer");
    if (composer) composer.hidden = !state.session;
    var signinHint = document.getElementById("toolbar-signin-hint");
    if (signinHint) signinHint.hidden = Boolean(state.session);

    var nick = document.getElementById("profile-nickname");
    if (nick && document.activeElement !== nick) nick.value = state.profile.nickname || "";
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
    if (profileBox) profileBox.hidden = !state.session;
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
    if (action === "sign-google") startFederatedLogin("Google");
    if (action === "sign-apple") startFederatedLogin("SignInWithApple");
    if (action === "sign-out") signOut();
    if (action === "show-landing") showLanding();
    if (action === "explore-course") showHub();
    if (action === "start-pretest") {
      showHub();
      if (root.CourseApp && root.CourseApp.startPretest) root.CourseApp.startPretest();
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
    if (action === "pick-avatar") saveProfile({ avatarId: target.getAttribute("data-avatar") });
    if (action === "pick-accent") saveProfile({ accentColor: target.getAttribute("data-accent") });
    if (action === "save-profile") {
      var nick = document.getElementById("profile-nickname");
      saveProfile({ nickname: (nick && nick.value) || "Study Member" }).catch(function () {
        setStatus("Use a nickname with letters or numbers, 2–24 characters.");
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
    if (!state.previewMode && configured) return configured.replace(/\/$/, "") + "/";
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

  async function boot() {
    await loadConfig();
    await finishOAuthCallback();
    await loadSessionAndProfile();
    state.view = resolveView();
    if (state.session && !hashView()) state.view = "hub";
    renderChrome();
    renderToolbar();
    await loadFeed();
    document.addEventListener("click", onPlatformClick);
    window.addEventListener("resize", renderToolbar);
    window.addEventListener("hashchange", function () {
      var hashed = hashView();
      if (!hashed) return;
      state.view = hashed;
      applyView();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && state.inviteOpen) closeInvite();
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
    isPreview: function () { return state.previewMode; },
    isSignedIn: function () { return Boolean(state.session); },
    onPaceChange: function () {
      var course = root.StudyCatalog.get(state.courseId);
      var weeks = course && course.data && course.data.weeks ? course.data.weeks : [];
      if (!weeks.filter(function (week) { return week.id === state.weekId; }).length) {
        state.weekId = weeks[0] ? weeks[0].id : "week-1";
      }
      renderToolbar();
      loadFeed();
    }
  };
})(window);
