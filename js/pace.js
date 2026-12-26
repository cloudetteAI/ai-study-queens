(function (root) {
  "use strict";

  var PACE_KEY = "studyGroup.pace.v1";
  var COMMIT_KEY = "studyGroup.commit.v1";
  var PRETEST_NOTE = "Written for our study group based on Google's official exam domains and scored locally in your browser—not an official Google exam.";
  var COACH_QUOTES = [
    "Champions keep showing up, one practice at a time.",
    "Small daily reps beat a perfect plan you never start.",
    "Stay with the next drill. That's how the game is won.",
    "You don't have to be perfect. You have to keep moving.",
    "The team that reviews together finishes stronger.",
    "Protect the basics, then take the next shot.",
    "Hard weeks build the habits that carry you through exam day.",
    "Trust the work you already put in, then do today's work."
  ];
  var ZOOM_OPTIONS = [
    "Women & Wine Zoom #1: early January, in two weeks (2-week pace)",
    "Women & Wine Zoom #2: end of January (4-week pace)"
  ];

  function data() {
    return root.COURSE_DATA || {};
  }

  function paces() {
    return data().paces || {};
  }

  function readPace() {
    try {
      var saved = localStorage.getItem(PACE_KEY);
      if (saved === "4-week" || saved === "2-week") return saved;
    } catch (err) {}
    return "2-week";
  }

  function writePace(paceId) {
    try { localStorage.setItem(PACE_KEY, paceId); } catch (err) {}
  }

  function currentPace() {
    var all = paces();
    return all[readPace()] || all["2-week"] || null;
  }

  function applyPace(paceId) {
    var course = data();
    var pace = paces()[paceId] || paces()["2-week"];
    if (!course || !pace) return pace;
    course.weeks = pace.weeks;
    course.meta.subtitle = pace.subtitle;
    course.meta.paceId = pace.id;
    course.overview.studyHours = pace.studyHours;
    course.overview.prepCall = pace.prepCall;
    return pace;
  }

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

  function siteUrl() {
    var path = window.location.pathname.replace(/index\.html$/i, "");
    return window.location.origin + path.replace(/\/?$/, "/");
  }

  function courseLinks() {
    return (data().courses || []).map(function (course) {
      return "Course " + course.number + ": " + course.title + " (" + course.duration + ") — " + course.url;
    });
  }

  function planLines(pace) {
    var lines = [
      "AI Study Group",
      "Currently studying for: Google Cloud Generative AI Leader",
      "Selected pace: " + pace.label + " (" + pace.hoursLabel + ")",
      "Kickoff: December 24, 2026",
      "",
      "Study Group Practice Pre-Test",
      PRETEST_NOTE,
      "",
      "Schedule"
    ];
    (pace.weeks || []).forEach(function (week) {
      lines.push(week.label + ": " + week.title);
      lines.push("  " + (week.summary || week.skillsLabel || ""));
    });
    lines.push("");
    lines.push("Women & Wine Zoom options");
    ZOOM_OPTIONS.forEach(function (item) { lines.push("- " + item); });
    lines.push("Your selected pace uses: " + (pace.prepCall && pace.prepCall.title ? pace.prepCall.title : "Women & Wine"));
    lines.push("");
    lines.push("Google Skills path: " + ((data().skills && data().skills.pathUrl) || "https://www.skills.google/paths/1951"));
    courseLinks().forEach(function (line) { lines.push(line); });
    lines.push("Official certification page: " + ((data().overview && data().overview.certificationUrl) || "https://cloud.google.com/learn/certification/generative-ai-leader"));
    lines.push("Study group site: " + siteUrl());
    return lines;
  }

  function planText(pace) {
    return planLines(pace || currentPace()).join("\n");
  }

  function randomCoachQuote() {
    return COACH_QUOTES[Math.floor(Math.random() * COACH_QUOTES.length)];
  }

  function emailPlanBody(pace, quote) {
    return [
      quote || randomCoachQuote(),
      "",
      planText(pace),
      "",
      "Want to stop weekly reminders? Reply to this email and we'll take you off the list."
    ].join("\n");
  }

  function reminderEmailBody(pace, quote) {
    return [
      "Your weekly AI Study Group reminder.",
      "",
      quote || randomCoachQuote(),
      "",
      planText(pace),
      "",
      "Want to stop these emails? Reply and we'll take you off the list."
    ].join("\n");
  }

  function icsEscape(value) {
    return String(value || "")
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function icsEvent(uid, start, end, title, description) {
    return [
      "BEGIN:VEVENT",
      "UID:" + uid,
      "DTSTAMP:20261224T000000Z",
      "DTSTART;VALUE=DATE:" + start,
      "DTEND;VALUE=DATE:" + end,
      "SUMMARY:" + icsEscape(title),
      "DESCRIPTION:" + icsEscape(description),
      "END:VEVENT"
    ].join("\r\n");
  }

  function planIcs(pace) {
    pace = pace || currentPace();
    var events = [];
    (pace.calendar.weeks || []).forEach(function (week, index) {
      events.push(icsEvent(
        "ai-study-group-" + pace.id + "-week-" + (index + 1) + "@local",
        week.start,
        week.end,
        week.title,
        planText(pace)
      ));
    });
    if (pace.calendar.zoom) {
      events.push(icsEvent(
        "ai-study-group-" + pace.id + "-zoom@local",
        pace.calendar.zoom.start,
        pace.calendar.zoom.end,
        pace.calendar.zoom.title,
        ZOOM_OPTIONS.join("\n")
      ));
    }
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//AI Study Group//Plan//EN",
      "CALSCALE:GREGORIAN",
      events.join("\r\n"),
      "END:VCALENDAR",
      ""
    ].join("\r\n");
  }

  function downloadFile(filename, content, type) {
    var blob = new Blob([content], { type: type });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  function looksLikeEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function setFeedback(message) {
    document.querySelectorAll("[data-pace-feedback]").forEach(function (node) {
      node.textContent = message || "";
    });
  }

  function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
  }

  function readCommitState() {
    try {
      var raw = localStorage.getItem(COMMIT_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== "object") return { status: "prompt" };
      if (parsed.status === "form" || parsed.status === "done" || parsed.status === "dismissed") return parsed;
    } catch (err) {}
    return { status: "prompt" };
  }

  function writeCommitState(next) {
    try { localStorage.setItem(COMMIT_KEY, JSON.stringify(next || { status: "prompt" })); } catch (err) {}
  }

  function setCommitFeedback(message) {
    document.querySelectorAll("[data-commit-feedback]").forEach(function (node) {
      node.textContent = message || "";
    });
  }

  function commitEmailValue(rootNode) {
    var input = rootNode ? rootNode.querySelector(".commit-email") : document.querySelector(".commit-email");
    return input ? normalizeEmail(input.value) : "";
  }

  function mailtoHref(email, pace, quote) {
    return "mailto:" + (email ? encodeURIComponent(email) : "") +
      "?subject=" + encodeURIComponent("My AI Study Group plan · " + pace.label) +
      "&body=" + encodeURIComponent(emailPlanBody(pace, quote));
  }

  function prefillCommitEmail() {
    var platform = root.StudyPlatform;
    var sessionEmail = platform && typeof platform.sessionEmail === "function" ? platform.sessionEmail() : "";
    if (!sessionEmail) return;
    document.querySelectorAll(".commit-email").forEach(function (input) {
      if (!input.value) input.value = sessionEmail;
    });
  }

  function renderCommitCards() {
    var state = readCommitState();
    var pace = currentPace();
    if (!pace) return;
    var status = state.status || "prompt";
    document.querySelectorAll("[data-commit-root]").forEach(function (card) {
      var prompt = card.querySelector("[data-commit-prompt]");
      var form = card.querySelector("[data-commit-form]");
      var done = card.querySelector("[data-commit-done]");
      var note = card.querySelector("[data-commit-note]");
      if (prompt) prompt.hidden = status !== "prompt";
      if (form) form.hidden = status !== "form";
      if (done) done.hidden = status !== "done";
      if (note) note.hidden = status !== "dismissed";
      card.querySelectorAll("[data-commit-pace-label]").forEach(function (node) {
        node.textContent = pace.label;
      });
      if (status === "done") {
        var copy = card.querySelector("[data-commit-done-copy]");
        if (copy) {
          copy.textContent = "You're on the " + pace.label + ". Your study plan and weekly reminders are queued for " + (state.email || "your email") + ".";
        }
        var mail = card.querySelector("[data-commit-mailto]");
        if (mail) mail.setAttribute("href", mailtoHref(state.email || "", pace, state.quote));
      }
    });
    if (status === "form") {
      if (state.email) {
        document.querySelectorAll(".commit-email").forEach(function (input) {
          if (!input.value) input.value = state.email;
        });
      }
      prefillCommitEmail();
    }
  }

  function showCommitForm() {
    writeCommitState({ status: "form" });
    renderCommitCards();
    var first = document.querySelector("[data-commit-form]:not([hidden]) .commit-email");
    if (first) first.focus();
  }

  function dismissCommit() {
    writeCommitState({ status: "dismissed" });
    renderCommitCards();
  }

  async function waitForFirebase() {
    if (root.StudyFirebaseReady) {
      try { await root.StudyFirebaseReady; } catch (err) {}
    }
    return root.StudyFirebase || null;
  }

  async function submitCommit(rootNode) {
    var email = commitEmailValue(rootNode);
    if (!email || !looksLikeEmail(email) || email.length < 5 || email.length > 160) {
      setCommitFeedback("Enter a valid email so we can send your study plan.");
      return;
    }
    var pace = currentPace();
    var quote = randomCoachQuote();
    setCommitFeedback("Saving your commitment…");
    try {
      await waitForFirebase();
      if (!root.StudyPlatform || typeof root.StudyPlatform.saveCommitment !== "function") {
        throw new Error("unavailable");
      }
      await root.StudyPlatform.saveCommitment({ email: email, pace: pace.id });
      writeCommitState({ status: "done", email: email, pace: pace.id, quote: quote });
      renderCommitCards();
      setCommitFeedback("");
    } catch (err) {
      setCommitFeedback("Could not save your commitment. Try again in a moment.");
    }
  }

  function syncCommitEmail(source) {
    var value = source ? source.value : "";
    setCommitFeedback("");
    document.querySelectorAll(".commit-email").forEach(function (input) {
      if (input !== source) input.value = value;
    });
    var state = readCommitState();
    if (state.status === "form") {
      state.email = normalizeEmail(value);
      writeCommitState(state);
    }
  }

  function resetCommit() {
    try { localStorage.removeItem(COMMIT_KEY); } catch (err) {}
    renderCommitCards();
    setCommitFeedback("");
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (err) {}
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

  function renderPlanCards() {
    var pace = currentPace();
    document.querySelectorAll("[data-plan-grid]").forEach(function (grid) {
      while (grid.firstChild) grid.removeChild(grid.firstChild);
      (pace.weeks || []).forEach(function (week) {
        var items = [];
        if (week.id === "week-1") items.push("Study Group Practice Pre-Test · 20m");
        items.push(week.skillsLabel);
        if (week.id === "week-1" && pace.id === "2-week") items.push("Domain review and practice");
        if (week.id === "week-2" && pace.id === "2-week") {
          items.push("Practice quizzes and flashcards for weak areas");
          items.push("Women & Wine Zoom #1 · early January");
        }
        if (week.id === "week-2" && pace.id === "4-week") items.push("Domain review and flashcards");
        if (week.id === "week-3") items.push("Practice quizzes");
        if (week.id === "week-4") {
          items.push("Weak-area drills");
          items.push("Women & Wine Zoom #2 · end of January");
        }
        var list = el("ul", { className: "hours-list" });
        items.forEach(function (item) {
          list.appendChild(el("li", { text: item }));
        });
        grid.appendChild(el("article", { className: "overview-card" }, [
          el("p", { className: "section-kicker", text: week.label }),
          el("h3", { text: week.title }),
          list
        ]));
      });
    });
  }

  function syncCopy() {
    var pace = currentPace();
    document.querySelectorAll("[data-pace-lead]").forEach(function (node) {
      node.textContent = pace.heroLead;
    });
    document.querySelectorAll("[data-pace-plan-copy]").forEach(function (node) {
      node.textContent = pace.planCopy;
    });
    document.querySelectorAll("[data-pace-kicker]").forEach(function (node) {
      node.textContent = pace.label + " · " + pace.hoursLabel + " · Kickoff December 24, 2026";
    });
    document.querySelectorAll("[data-pace-choice]").forEach(function (button) {
      var selected = button.getAttribute("data-pace-choice") === pace.id;
      button.setAttribute("aria-pressed", selected ? "true" : "false");
      button.classList.toggle("is-selected", selected);
    });
    renderPlanCards();
    renderCommitCards();
  }

  function refreshPaceUi() {
    applyPace(readPace());
    syncCopy();
    if (root.CourseApp && typeof root.CourseApp.applyPace === "function") {
      root.CourseApp.applyPace();
    }
  }

  function selectPace(paceId, options) {
    if (paceId !== "2-week" && paceId !== "4-week") return;
    writePace(paceId);
    refreshPaceUi();
    if (!(options && options.persist === false) && root.StudyPlatform && typeof root.StudyPlatform.onPaceChange === "function") {
      root.StudyPlatform.onPaceChange();
    }
    if (!(options && options.quiet)) {
      setFeedback(currentPace().label + " is selected.");
    }
  }

  function restorePace(paceId) {
    selectPace(paceId, { persist: false, quiet: true });
  }

  function resetPace() {
    try { localStorage.removeItem(PACE_KEY); } catch (err) {}
    refreshPaceUi();
    setFeedback("");
  }

  async function copyPlan() {
    try {
      await copyText(planText());
      setFeedback("Study plan copied.");
    } catch (err) {
      setFeedback("Could not copy the study plan.");
    }
  }

  function downloadTxt() {
    var pace = currentPace();
    downloadFile("ai-study-group-" + pace.id + "-plan.txt", planText(pace), "text/plain;charset=utf-8");
    setFeedback("Plan downloaded as a text file.");
  }

  function downloadIcs() {
    var pace = currentPace();
    downloadFile("ai-study-group-" + pace.id + "-plan.ics", planIcs(pace), "text/calendar;charset=utf-8");
    setFeedback("Calendar file downloaded. Weekly study blocks start December 24, 2026.");
  }

  function onClick(event) {
    var paceButton = event.target.closest("[data-pace-choice]");
    if (paceButton) {
      selectPace(paceButton.getAttribute("data-pace-choice"));
      return;
    }
    var commitButton = event.target.closest("[data-commit-action]");
    if (commitButton) {
      var commitAction = commitButton.getAttribute("data-commit-action");
      if (commitAction === "yes") showCommitForm();
      if (commitAction === "not-yet") dismissCommit();
      return;
    }
    var actionNode = event.target.closest("[data-pace-action]");
    if (!actionNode) return;
    var action = actionNode.getAttribute("data-pace-action");
    if (action === "copy-plan") copyPlan();
    if (action === "download-txt") downloadTxt();
    if (action === "download-ics") downloadIcs();
  }

  function onSubmit(event) {
    var form = event.target.closest("[data-commit-form]");
    if (!form) return;
    event.preventDefault();
    submitCommit(form.closest("[data-commit-root]") || form);
  }

  function onInput(event) {
    var input = event.target.closest(".commit-email");
    if (!input) return;
    syncCommitEmail(input);
  }

  function boot() {
    applyPace(readPace());
    syncCopy();
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    document.addEventListener("input", onInput);
  }

  applyPace(readPace());

  root.StudyPace = {
    boot: boot,
    current: currentPace,
    apply: function () { return applyPace(readPace()); },
    restore: restorePace,
    reset: resetPace,
    resetCommit: resetCommit,
    syncCommit: renderCommitCards,
    read: readPace,
    planText: planText,
    emailPlanBody: emailPlanBody,
    reminderEmailBody: reminderEmailBody,
    coachQuotes: COACH_QUOTES.slice(),
    pretestNote: PRETEST_NOTE
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
