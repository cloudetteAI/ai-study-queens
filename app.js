(function (root) {
  "use strict";

  var data = window.COURSE_DATA;
  var started = false;

  var NAV = [
    { id: "plan", label: "Plan" },
    { id: "domains", label: "Domains" },
    { id: "courses", label: "Courses" },
    { id: "quiz", label: "Quiz" },
    { id: "cards", label: "Cards" },
    { id: "help", label: "Chat Room" },
    { id: "board", label: "Board" },
    { id: "links", label: "Links" }
  ];

  var QUIZ_FILTERS = [
    { id: "all", label: "All Domains" },
    { id: "d1", label: "Fundamentals" },
    { id: "d2", label: "Offerings" },
    { id: "d3", label: "Output" },
    { id: "d4", label: "Strategy" }
  ];

  var els = {
    factGrid: document.getElementById("fact-grid"),
    naming: document.getElementById("naming-callout"),
    progressPct: document.getElementById("progress-pct"),
    progressBar: document.getElementById("progress-bar"),
    progressFill: document.getElementById("progress-fill"),
    progressRing: document.getElementById("progress-ring-value"),
    metricCourses: document.getElementById("metric-courses"),
    metricDays: document.getElementById("metric-days"),
    metricCards: document.getElementById("metric-cards"),
    metricQuiz: document.getElementById("metric-quiz"),
    metricPretest: document.getElementById("metric-pretest"),
    hubNav: document.getElementById("hub-nav"),
    weekTabs: document.getElementById("week-tabs"),
    weekPanel: document.getElementById("week-panel"),
    weightChart: document.getElementById("weight-chart"),
    domainTabs: document.getElementById("domain-tabs"),
    domainPanel: document.getElementById("domain-panel"),
    coursesNote: document.getElementById("courses-note"),
    courseList: document.getElementById("course-list"),
    coursesTableBody: document.getElementById("courses-table-body"),
    coursesTableNote: document.getElementById("courses-table-note"),
    quizFilters: document.getElementById("quiz-filters"),
    quizPanel: document.getElementById("quiz-panel"),
    search: document.getElementById("glossary-search"),
    flashPanel: document.getElementById("flash-panel"),
    glossary: document.getElementById("glossary-list"),
    resourceList: document.getElementById("resource-list"),
    resetBtn: document.getElementById("reset-btn"),
    resetDialog: document.getElementById("reset-dialog"),
    resetCancel: document.getElementById("reset-cancel"),
    resetConfirm: document.getElementById("reset-confirm")
  };

  var ui = {
    view: "plan",
    weekId: data.weeks[0].id,
    domainId: data.domains[0].id,
    quizFilter: "all",
    quizIndex: 0,
    quizLocked: false,
    quizChoice: null,
    retryMode: false,
    pretestMode: false,
    cardIndex: 0,
    cardFlipped: false,
    search: ""
  };

  var state = emptyState();

  function emptyState() {
    return {
      days: {},
      courses: {},
      parts: {},
      tasks: {},
      mastered: {},
      quiz: {
        answers: {},
        completed: false,
        score: 0,
        total: 0
      },
      pretest: {
        answers: {},
        completed: false,
        score: 0,
        total: 0
      }
    };
  }

  function sanitizeScoreBag(input, fallbackTotal) {
    var bag = { answers: {}, completed: false, score: 0, total: fallbackTotal || 0 };
    if (!input || typeof input !== "object") return bag;
    var answers = {};
    Object.keys(input.answers || {}).forEach(function (qid) {
      var value = input.answers[qid];
      if (Number.isInteger(value) && value >= 0 && value < 12) answers[qid] = value;
    });
    bag.answers = answers;
    bag.completed = input.completed === true;
    bag.total = Number.isInteger(input.total) && input.total >= 0 ? input.total : (fallbackTotal || 0);
    bag.score = Number.isInteger(input.score) && input.score >= 0 ? input.score : 0;
    return bag;
  }

  function loadState() {
    var fallback = emptyState();
    try {
      var raw = localStorage.getItem(data.meta.storageKey);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback;
      var loaded = {
        days: sanitizeFlags(parsed.days, dayIds()),
        courses: sanitizeFlags(parsed.courses, courseIds()),
        parts: sanitizeFlags(parsed.parts, partIds()),
        tasks: sanitizeFlags(parsed.tasks, taskIds()),
        mastered: sanitizeFlags(parsed.mastered, cardIds()),
        quiz: sanitizeQuiz(parsed.quiz),
        pretest: sanitizeScoreBag(parsed.pretest, pretestQuestions().length)
      };
      if (loaded.courses["course-5"] && !loaded.parts["course-5-part-1"] && !loaded.parts["course-5-part-2"]) {
        loaded.parts["course-5-part-1"] = true;
        loaded.parts["course-5-part-2"] = true;
      }
      syncCourse5(loaded);
      return loaded;
    } catch (err) {
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(data.meta.storageKey, JSON.stringify(state));
    } catch (err) {
      /* Private mode or quota: keep working in memory. */
    }
    if (root.StudyPlatform && typeof root.StudyPlatform.saveProgress === "function") {
      root.StudyPlatform.saveProgress(data.meta.courseId || "genai-leader", state);
    }
  }

  function sanitizeFlags(input, allowed) {
    var out = {};
    if (!input || typeof input !== "object") return out;
    allowed.forEach(function (id) {
      if (input[id] === true) out[id] = true;
    });
    return out;
  }

  function sanitizeQuiz(input) {
    var quiz = emptyState().quiz;
    if (!input || typeof input !== "object") return quiz;
    var answers = {};
    data.quiz.forEach(function (q) {
      var value = input.answers && input.answers[q.id];
      if (Number.isInteger(value) && value >= 0 && value < q.choices.length) {
        answers[q.id] = value;
      }
    });
    quiz.answers = answers;
    quiz.completed = input.completed === true;
    quiz.total = data.quiz.length;
    quiz.score = scoreFromAnswers(answers);
    return quiz;
  }

  function dayIds() {
    var ids = [];
    data.weeks.forEach(function (week) {
      week.days.forEach(function (day) { ids.push(day.id); });
    });
    return ids;
  }

  function courseIds() {
    return data.courses.map(function (course) { return course.id; });
  }

  function partIds() {
    return ["course-5-part-1", "course-5-part-2"];
  }

  function taskIds() {
    var ids = [];
    data.weeks.forEach(function (week) {
      (week.tasks || []).forEach(function (task) { ids.push(task.id); });
    });
    return ids;
  }

  function milestoneIds() {
    return dayIds().concat(taskIds());
  }

  function milestoneCount() {
    return countTrue(state.days, dayIds()) + countTrue(state.tasks, taskIds());
  }

  function syncCourse5(target) {
    var bag = target || state;
    if (bag.parts["course-5-part-1"] && bag.parts["course-5-part-2"]) {
      bag.courses["course-5"] = true;
    } else {
      delete bag.courses["course-5"];
    }
  }

  function setCourseDone(courseId, done) {
    if (done) state.courses[courseId] = true;
    else delete state.courses[courseId];
    if (courseId === "course-5") {
      if (done) {
        state.parts["course-5-part-1"] = true;
        state.parts["course-5-part-2"] = true;
      } else {
        delete state.parts["course-5-part-1"];
        delete state.parts["course-5-part-2"];
      }
    }
  }

  function refreshStudyViews() {
    persistAndRefresh();
    renderWeeks();
    renderCourses();
    renderCoursesTable();
  }

  function cardIds() {
    return data.flashcards.map(function (card) { return card.id; });
  }

  function countTrue(map, ids) {
    return ids.filter(function (id) { return map[id] === true; }).length;
  }

  function scoreFromAnswers(answers) {
    return data.quiz.filter(function (q) { return answers[q.id] === q.answer; }).length;
  }

  function pretestQuestions() {
    var ids = (data.overview && data.overview.pretestQuestionIds) || [];
    return data.quiz.filter(function (q) { return ids.indexOf(q.id) !== -1; });
  }

  function pretestScoreFromAnswers(answers) {
    return pretestQuestions().filter(function (q) { return answers[q.id] === q.answer; }).length;
  }

  function quizPercent() {
    if (!state.quiz.completed && Object.keys(state.quiz.answers).length === 0) return 0;
    return Math.round((state.quiz.score / data.quiz.length) * 100);
  }

  function overallPercent() {
    var courses = countTrue(state.courses, courseIds()) / data.courses.length;
    var milestones = milestoneCount() / milestoneIds().length;
    var cards = countTrue(state.mastered, cardIds()) / data.flashcards.length;
    var quiz = quizPercent() / 100;
    return Math.round(((courses + milestones + cards + quiz) / 4) * 100);
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value == null || value === false) return;
        if (key === "className") node.className = value;
        else if (key === "text") node.textContent = value;
        else if (key.slice(0, 2) === "on") return;
        else node.setAttribute(key, value === true ? "" : String(value));
      });
    }
    (children || []).forEach(function (child) {
      if (child == null) return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function externalLink(href, label) {
    return el("a", {
      className: "ext-link",
      href: href,
      target: "_blank",
      rel: "noopener noreferrer",
      text: label
    });
  }

  function renderFacts() {
    clear(els.factGrid);
    data.exam.facts.forEach(function (fact) {
      els.factGrid.appendChild(el("div", { className: "fact-card" }, [
        el("dt", { text: fact.label }),
        el("dd", { text: fact.value })
      ]));
    });
    clear(els.naming);
    els.naming.appendChild(el("strong", { text: "Product names are changing" }));
    els.naming.appendChild(el("span", { text: data.exam.namingCallout }));
  }

  function stickyHeaderOffset() {
    var header = document.querySelector(".platform-top");
    if (!header) return 12;
    return Math.ceil(header.getBoundingClientRect().height) + 12;
  }

  function syncStickyHeaderOffset() {
    document.documentElement.style.setProperty("--sticky-header-h", stickyHeaderOffset() - 12 + "px");
  }

  function scrollSectionIntoView(section) {
    syncStickyHeaderOffset();
    var top = section.getBoundingClientRect().top + window.scrollY - stickyHeaderOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function renderNav() {
    var nav = els.hubNav;
    if (!nav) return;
    clear(nav);
    NAV.forEach(function (item) {
      var btn = el("button", {
        type: "button",
        className: "nav-btn",
        "data-action": "view",
        "data-view": item.id,
        text: item.label
      });
      if (ui.view === item.id) btn.setAttribute("aria-current", "page");
      nav.appendChild(btn);
    });
    var current = nav.querySelector("[aria-current='page']");
    if (current) {
      var nextLeft = current.offsetLeft - 12;
      if (typeof nav.scrollTo === "function") {
        nav.scrollTo({ left: Math.max(0, nextLeft), behavior: "smooth" });
      } else {
        nav.scrollLeft = Math.max(0, nextLeft);
      }
    }
    syncStickyHeaderOffset();
  }

  function showView(view, shouldScroll) {
    ui.view = view;
    NAV.forEach(function (item) {
      var section = document.getElementById("view-" + item.id);
      if (section) section.classList.toggle("hidden", item.id !== view);
    });
    renderNav();
    if (root.StudyPlatform && typeof root.StudyPlatform.onViewChange === "function") {
      root.StudyPlatform.onViewChange(view);
    }
    if (shouldScroll) {
      var active = document.getElementById("view-" + view);
      if (active) scrollSectionIntoView(active);
    }
  }

  function renderProgress() {
    var pct = overallPercent();
    var daysTotal = milestoneIds().length;
    els.progressPct.textContent = pct + "%";
    els.progressFill.style.width = pct + "%";
    els.progressBar.setAttribute("aria-valuenow", String(pct));
    if (els.progressRing) {
      var ring = els.progressRing;
      var radius = Number(ring.getAttribute("r"));
      var circ = 2 * Math.PI * radius;
      ring.style.strokeDasharray = String(circ);
      ring.style.strokeDashoffset = String(circ - (pct / 100) * circ);
    }
    els.metricCourses.textContent = countTrue(state.courses, courseIds()) + " / " + data.courses.length;
    els.metricDays.textContent = milestoneCount() + " / " + daysTotal;
    els.metricCards.textContent = countTrue(state.mastered, cardIds()) + " / " + data.flashcards.length;
    if (!state.quiz.completed && Object.keys(state.quiz.answers).length === 0) {
      els.metricQuiz.textContent = "Not started";
    } else {
      els.metricQuiz.textContent = state.quiz.score + " / " + data.quiz.length;
    }
    if (els.metricPretest) {
      if (!state.pretest.completed && Object.keys(state.pretest.answers).length === 0) {
        els.metricPretest.textContent = "Not started";
      } else {
        els.metricPretest.textContent = state.pretest.score + " / " + (state.pretest.total || pretestQuestions().length);
      }
    }
    if (root.StudyPlatform && typeof root.StudyPlatform.onProgressChange === "function") {
      root.StudyPlatform.onProgressChange();
    }
  }

  function courseWeekLabel(courseId) {
    var found = "";
    (data.weeks || []).forEach(function (week) {
      (week.lessons || []).forEach(function (lesson) {
        if (lesson.courseId === courseId || lesson.id === courseId) found = week.label || week.id;
      });
    });
    return found;
  }

  function pretestStatusLabel() {
    if (!state.pretest.completed && Object.keys(state.pretest.answers).length === 0) return "Not started";
    return state.pretest.score + " / " + (state.pretest.total || pretestQuestions().length);
  }

  function renderCoursesTable() {
    if (!els.coursesTableBody) return;
    var pace = root.StudyPace && root.StudyPace.current ? root.StudyPace.current() : null;
    var hoursLabel = pace && pace.hoursLabel ? pace.hoursLabel : "~4 hrs/week";
    if (els.coursesTableNote) {
      els.coursesTableNote.textContent = "Courses 1–5 of the Google Cloud Generative AI Leader path. Estimated study time follows your " +
        ((pace && pace.label) || "2-Week Pace") + " (" + hoursLabel + "). Check a course off here and your personal sidebar, weekly plan, and group board stay in sync.";
    }
    clear(els.coursesTableBody);
    data.courses.forEach(function (course) {
      var done = state.courses[course.id] === true;
      var weekLabel = courseWeekLabel(course.id);
      var timeCell = course.duration + (weekLabel ? " · " + weekLabel : "");
      var row = el("tr", { className: done ? "is-done" : "" }, [
        el("td", {}, [
          el("button", {
            type: "button",
            className: "check-btn",
            "aria-pressed": done ? "true" : "false",
            "aria-label": (done ? "Mark incomplete: " : "Mark complete: ") + course.title,
            "data-action": "toggle-course",
            "data-id": course.id,
            text: "✓"
          })
        ]),
        el("td", {}, [
          el("strong", { text: "Course " + course.number }),
          el("span", { className: "course-table-title", text: course.title }),
          el("span", { className: "course-status", text: done ? "Complete" : "In progress" })
        ]),
        el("td", { text: timeCell }),
        el("td", {}, [externalLink(course.url, "Open course")]),
        el("td", {}, [
          el("button", {
            type: "button",
            className: "btn btn-ghost",
            "data-action": "jump-discuss",
            "data-course": course.id,
            text: "Discuss"
          })
        ])
      ]);
      els.coursesTableBody.appendChild(row);
    });
  }

  function overviewConfig() {
    return data.overview || {};
  }

  function prepCallReady(call) {
    return Boolean(
      call &&
      call.date &&
      call.time &&
      call.timezone &&
      typeof call.zoomUrl === "string" &&
      call.zoomUrl.indexOf("https://") === 0
    );
  }

  function renderOverview() {
    var overview = overviewConfig();
    var hours = overview.studyHours || {};
    var call = overview.prepCall || {};
    document.querySelectorAll("[data-course-overview]").forEach(function (rootNode) {
      clear(rootNode);

      var start = el("article", { className: "overview-card" }, [
        el("p", { className: "section-kicker", text: "Google Skills setup" }),
        el("h3", { text: "Get started on the learning path" }),
        el("p", { text: "Sign in with a personal Google or Gmail account, enroll in the path or start Course 1. Lessons and videos are free; optional labs may need credits." })
      ]);
      start.appendChild(externalLink(data.skills.pathUrl, "Open Google Skills path"));

      var cert = el("article", { className: "overview-card" }, [
        el("p", { className: "section-kicker", text: "Official certification" }),
        el("h3", { text: "Google Cloud Generative AI Leader" }),
        el("p", { text: "Open the official certification page for exam format, domains, and registration steps." })
      ]);
      if (overview.certificationUrl) {
        cert.appendChild(externalLink(overview.certificationUrl, "Open official certification page"));
      }

      var hoursCard = el("article", { className: "overview-card" }, [
        el("p", { className: "section-kicker", text: "Estimated study hours" }),
        el("h3", { text: ((data.meta && data.meta.paceId) === "4-week" ? "4-week" : "2-week") + " study plan" }),
        el("div", { className: "hours-badge", text: (hours.totalLabel || "TBA") + " total" }),
        el("p", { text: hours.note || "" })
      ]);
      var hoursList = el("ul", { className: "hours-list" });
      (hours.weeks || []).forEach(function (week) {
        hoursList.appendChild(el("li", {
          text: week.label + ": " + week.total + " · Google Skills " + week.skills + " + practice/prep " + week.prep
        }));
      });
      (hours.extras || []).forEach(function (extra) {
        hoursList.appendChild(el("li", { text: extra.label + ": " + extra.total }));
      });
      if (hours.skillsLabel || hours.prepLabel) {
        hoursList.appendChild(el("li", {
          text: "Google Skills " + (hours.skillsLabel || "") + " · Practice & prep " + (hours.prepLabel || "")
        }));
      }
      hoursCard.appendChild(hoursList);

      var zoom = el("article", { className: "overview-card" }, [
        el("p", { className: "section-kicker", text: call.kicker || "Women & Wine" }),
        el("h3", { text: call.title || "Women & Wine" }),
        el("p", { text: call.summary || "One live 1-hour Zoom prep call to review together before booking or sitting the exam." }),
        el("p", { text: "Zoom #1 is in early January for the 2-week pace. Zoom #2 is at the end of January for the 4-week pace." })
      ]);
      if (prepCallReady(call)) {
        zoom.appendChild(el("p", { text: call.date + " · " + call.time + " · " + call.timezone }));
        zoom.appendChild(externalLink(call.zoomUrl, "Join Zoom call"));
      } else {
        zoom.appendChild(el("p", { className: "tba-note", text: "Date & Zoom link TBA — coming soon" }));
        zoom.appendChild(el("p", { text: "We will share the exact date, time, timezone, and Zoom link here once set." }));
      }

      var pretest = el("article", { className: "overview-card" }, [
        el("p", { className: "section-kicker", text: "Start here" }),
        el("h3", { text: "Study Group Practice Pre-Test" }),
        el("p", { text: "Written for our study group based on Google's official exam domains and scored locally in your browser—not an official Google exam. About 20 minutes as you start Week 1." })
      ]);
      if (state.pretest.completed) {
        var compare = "Practice pre-test: " + state.pretest.score + " / " + (state.pretest.total || pretestQuestions().length);
        if (state.quiz.completed) {
          compare += " · Later quiz: " + state.quiz.score + " / " + data.quiz.length;
        }
        pretest.appendChild(el("p", { className: "tba-note", text: compare }));
      }
      var pretestActions = el("div", { className: "overview-actions" });
      pretestActions.appendChild(el("button", {
        type: "button",
        className: "btn btn-primary",
        "data-action": "start-pretest",
        "data-platform": "start-pretest",
        text: state.pretest.completed ? "Retake Practice Pre-Test" : "Take the Practice Pre-Test"
      }));
      if (overview.sampleQuestionsUrl) {
        pretestActions.appendChild(externalLink(overview.sampleQuestionsUrl, "Official sample questions"));
      }
      pretest.appendChild(pretestActions);

      rootNode.appendChild(start);
      rootNode.appendChild(cert);
      rootNode.appendChild(hoursCard);
      rootNode.appendChild(zoom);
      rootNode.appendChild(pretest);
    });
  }

  function lessonDone(lesson) {
    if (lesson.kind === "course-part") return state.parts[lesson.id] === true;
    return state.courses[lesson.courseId] === true;
  }

  function renderLessonCard(lesson) {
    var done = lessonDone(lesson);
    var action = lesson.kind === "course-part" ? "toggle-part" : "toggle-course";
    return el("article", { className: "lesson-card" + (done ? " is-done" : "") }, [
      el("div", { className: "course-top" }, [
        el("button", {
          type: "button",
          className: "check-btn",
          "aria-pressed": done ? "true" : "false",
          "aria-label": (done ? "Mark incomplete: " : "Mark complete: ") + lesson.title,
          "data-action": action,
          "data-id": lesson.kind === "course-part" ? lesson.id : lesson.courseId,
          text: "✓"
        }),
        el("div", {}, [
          el("p", { className: "day-when", text: lesson.kicker + " · " + lesson.duration }),
          el("h3", { text: lesson.title }),
          el("p", { text: lesson.focus })
        ])
      ]),
      externalLink(lesson.url, "Launch on Google Skills")
    ]);
  }

  function renderPrepCallCard(task) {
    var call = overviewConfig().prepCall || {};
    var done = state.tasks[task.id] === true;
    var card = el("article", { className: "lesson-card prep-call-card" + (done ? " is-done" : "") }, [
      el("div", { className: "course-top" }, [
        el("button", {
          type: "button",
          className: "check-btn",
          "aria-pressed": done ? "true" : "false",
          "aria-label": (done ? "Mark incomplete: " : "Mark complete: ") + (call.title || task.title),
          "data-action": "toggle-task",
          "data-id": task.id,
          text: "✓"
        }),
        el("div", {}, [
          el("p", { className: "day-when", text: (overviewConfig().prepCall && overviewConfig().prepCall.kicker) || "Women & Wine" }),
          el("h3", { text: call.title || task.title }),
          el("p", { text: task.detail })
        ])
      ])
    ]);
    if (prepCallReady(call)) {
      card.appendChild(el("p", { className: "course-meta", text: call.date + " · " + call.time + " · " + call.timezone }));
      card.appendChild(externalLink(call.zoomUrl, "Join Zoom call"));
    } else {
      card.appendChild(el("p", { className: "tba-note", text: "Date & Zoom link TBA — coming soon" }));
    }
    return card;
  }

  function renderPretestTaskCard(task) {
    var done = state.pretest.completed === true || state.tasks[task.id] === true;
    var card = el("article", { className: "lesson-card" + (done ? " is-done" : "") }, [
      el("div", { className: "course-top" }, [
        el("button", {
          type: "button",
          className: "check-btn",
          "aria-pressed": done ? "true" : "false",
          "aria-label": (done ? "Study Group Practice Pre-Test complete: " : "Start Study Group Practice Pre-Test: ") + task.title,
          "data-action": "start-pretest",
          "data-platform": "start-pretest",
          text: "✓"
        }),
        el("div", {}, [
          el("p", { className: "day-when", text: "Week 1 · 20m" }),
          el("h3", { text: task.title }),
          el("p", { text: task.detail })
        ])
      ])
    ]);
    card.appendChild(el("button", {
      type: "button",
      className: "btn btn-primary",
      "data-action": "start-pretest",
      "data-platform": "start-pretest",
      text: state.pretest.completed ? "Retake Practice Pre-Test" : "Take the Practice Pre-Test"
    }));
    return card;
  }

  function renderTaskCard(task) {
    if (task.kind === "prep-call") return renderPrepCallCard(task);
    if (task.kind === "pretest") return renderPretestTaskCard(task);
    var done = state.tasks[task.id] === true;
    return el("article", { className: "lesson-card" + (done ? " is-done" : "") }, [
      el("div", { className: "course-top" }, [
        el("button", {
          type: "button",
          className: "check-btn",
          "aria-pressed": done ? "true" : "false",
          "aria-label": (done ? "Mark incomplete: " : "Mark complete: ") + task.title,
          "data-action": "toggle-task",
          "data-id": task.id,
          text: "✓"
        }),
        el("div", {}, [
          el("h3", { text: task.title }),
          el("p", { text: task.detail })
        ])
      ]),
      externalLink(task.url, task.linkLabel)
    ]);
  }

  function renderWeeks() {
    clear(els.weekTabs);
    data.weeks.forEach(function (week) {
      var tab = el("button", {
        type: "button",
        className: "pill",
        role: "tab",
        id: "tab-" + week.id,
        "aria-selected": week.id === ui.weekId ? "true" : "false",
        "data-action": "week",
        "data-week": week.id,
        text: week.label
      });
      els.weekTabs.appendChild(tab);
    });

    var week = data.weeks.filter(function (item) { return item.id === ui.weekId; })[0] || data.weeks[0];
    if (week) ui.weekId = week.id;
    clear(els.weekPanel);
    els.weekPanel.appendChild(el("aside", { className: "skills-note" }, [
      el("strong", { text: data.skills.name + " (" + data.skills.formerName + ")" }),
      el("p", { text: data.skills.note })
    ]));
    els.weekPanel.appendChild(el("div", { className: "week-header card" }, [
      el("p", { className: "section-kicker", text: week.label }),
      el("h3", { text: week.label + " · " + week.title }),
      el("p", { className: "section-copy", text: week.summary }),
      el("div", { className: "week-meta" }, [
        el("span", { className: "weight-badge", text: week.skillsLabel }),
        el("span", { className: "domain-badge", text: week.domainAlign })
      ])
    ]));

    els.weekPanel.appendChild(el("h3", { className: "block-title", text: "Google Skills lessons this week" }));
    var lessons = el("div", { className: "stack" });
    (week.lessons || []).forEach(function (lesson) {
      lessons.appendChild(renderLessonCard(lesson));
    });
    (week.tasks || []).forEach(function (task) {
      lessons.appendChild(renderTaskCard(task));
    });
    els.weekPanel.appendChild(lessons);

    els.weekPanel.appendChild(el("h3", { className: "block-title", text: "Day-by-day pacing" }));
    var list = el("div", { className: "stack" });
    week.days.forEach(function (day) {
      var done = state.days[day.id] === true;
      var card = el("article", { className: "day-card" + (done ? " is-done" : "") }, [
        el("button", {
          type: "button",
          className: "check-btn",
          "aria-pressed": done ? "true" : "false",
          "aria-label": (done ? "Mark incomplete: " : "Mark complete: ") + day.when + " " + day.title,
          "data-action": "toggle-day",
          "data-id": day.id,
          text: "✓"
        }),
        el("div", {}, [
          el("p", { className: "day-when", text: day.when }),
          el("h3", { text: day.title }),
          el("p", { text: day.detail })
        ])
      ]);
      list.appendChild(card);
    });
    els.weekPanel.appendChild(list);
    els.weekPanel.appendChild(el("aside", { className: "discussion-prompt" }, [
      el("strong", { text: week.label + " Study Group Discussion Prompt" }),
      el("p", { text: week.discussionPrompt })
    ]));
    els.weekPanel.appendChild(el("aside", { className: "security-lens" }, [
      el("strong", { text: "Security Lens" }),
      el("p", { text: week.securityLens })
    ]));

    var jumps = el("div", { className: "jump-row" });
    (week.practice || []).forEach(function (item) {
      jumps.appendChild(el("button", {
        type: "button",
        className: "btn btn-primary",
        "data-action": "jump-practice",
        "data-jump-view": item.view,
        "data-filter": item.quizFilter || "",
        text: item.label
      }));
    });
    els.weekPanel.appendChild(jumps);
  }

  function renderDomains() {
    clear(els.weightChart);
    data.domains.forEach(function (domain) {
      var fill = el("span", { className: "weight-fill " + domain.color });
      fill.style.width = domain.weight + "%";
      els.weightChart.appendChild(el("div", { className: "weight-row" }, [
        el("span", { text: domain.short }),
        el("div", { className: "weight-track" }, [fill]),
        el("span", { text: domain.weightLabel })
      ]));
    });

    clear(els.domainTabs);
    data.domains.forEach(function (domain) {
      els.domainTabs.appendChild(el("button", {
        type: "button",
        className: "pill",
        role: "tab",
        "aria-selected": domain.id === ui.domainId ? "true" : "false",
        "data-action": "domain",
        "data-domain": domain.id,
        text: domain.short
      }));
    });

    var domain = data.domains.filter(function (item) { return item.id === ui.domainId; })[0];
    clear(els.domainPanel);
    els.domainPanel.appendChild(el("div", { className: "week-banner" }, [
      el("h3", { text: domain.title }),
      el("span", { className: "weight-badge", text: domain.weightLabel })
    ]));
    domain.objectives.forEach(function (objective) {
      var list = el("ul");
      objective.points.forEach(function (point) {
        list.appendChild(el("li", { text: point }));
      });
      els.domainPanel.appendChild(el("article", { className: "objective" }, [
        el("h3", { text: objective.id + "  " + objective.title }),
        list
      ]));
    });
  }

  function renderCourses() {
    els.coursesNote.textContent = data.coursesNote;
    clear(els.courseList);
    data.courses.forEach(function (course) {
      var done = state.courses[course.id] === true;
      els.courseList.appendChild(el("article", { className: "card course-card" }, [
        el("div", { className: "course-top" }, [
          el("button", {
            type: "button",
            className: "check-btn",
            "aria-pressed": done ? "true" : "false",
            "aria-label": (done ? "Mark incomplete: " : "Mark complete: ") + course.title,
            "data-action": "toggle-course",
            "data-id": course.id,
            text: "✓"
          }),
          el("div", { className: "course-num", text: String(course.number) }),
          el("div", {}, [
            el("h3", { text: course.title }),
            el("p", { className: "course-meta", text: course.duration })
          ])
        ]),
        externalLink(course.url, "Open course")
      ]));
    });
  }

  function filteredQuiz() {
    if (ui.pretestMode) {
      var pretestPool = pretestQuestions();
      if (!ui.retryMode) return pretestPool;
      return pretestPool.filter(function (q) {
        return state.pretest.answers[q.id] !== undefined && state.pretest.answers[q.id] !== q.answer;
      });
    }
    var pool = data.quiz.filter(function (q) {
      return ui.quizFilter === "all" || q.domain === ui.quizFilter;
    });
    if (!ui.retryMode) return pool;
    return pool.filter(function (q) {
      return state.quiz.answers[q.id] !== undefined && state.quiz.answers[q.id] !== q.answer;
    });
  }

  function activeScoreBag() {
    return ui.pretestMode ? state.pretest : state.quiz;
  }

  function domainLabel(id) {
    var found = data.domains.filter(function (d) { return d.id === id; })[0];
    return found ? found.short : id;
  }

  function renderQuizFilters() {
    clear(els.quizFilters);
    QUIZ_FILTERS.forEach(function (filter) {
      els.quizFilters.appendChild(el("button", {
        type: "button",
        className: "chip",
        "aria-pressed": ui.quizFilter === filter.id ? "true" : "false",
        "data-action": "quiz-filter",
        "data-filter": filter.id,
        text: filter.label
      }));
    });
  }

  function renderQuiz() {
    renderQuizFilters();
    if (els.quizFilters) els.quizFilters.hidden = ui.pretestMode;
    clear(els.quizPanel);
    var questions = filteredQuiz();
    var bag = activeScoreBag();

    if (ui.pretestMode) {
      els.quizPanel.appendChild(el("div", { className: "pretest-banner" }, [
        el("strong", { text: "Study Group Practice Pre-Test" }),
        el("p", { text: "Written for our study group based on Google's official exam domains and scored locally in your browser—not an official Google exam." })
      ]));
    }

    if (ui.retryMode && questions.length === 0) {
      els.quizPanel.appendChild(el("div", { className: "score-box" }, [
        el("strong", { text: "No missed questions" }),
        el("p", { text: "Every answered item in this filter is correct. Try another domain or restart the quiz." })
      ]));
      els.quizPanel.appendChild(quizActionRow(false));
      return;
    }

    if (questions.length === 0) {
      els.quizPanel.appendChild(el("p", { className: "empty-state", text: "No questions in this filter." }));
      return;
    }

    if (ui.quizIndex >= questions.length) {
      var correct = questions.filter(function (q) { return bag.answers[q.id] === q.answer; }).length;
      var summaryCopy = ui.pretestMode
        ? "Practice pre-test score saved locally in your browser. Compare it later with the full practice quiz."
        : "Study-group practice score for this set. Official sample questions live in Resources.";
      if (!ui.pretestMode && state.pretest.completed) {
        summaryCopy = "Later quiz: " + correct + " / " + questions.length + ". Study Group Practice Pre-Test: " + state.pretest.score + " / " + (state.pretest.total || pretestQuestions().length) + ".";
      }
      els.quizPanel.appendChild(el("div", { className: "score-box" }, [
        el("p", { className: "section-kicker", text: ui.pretestMode ? "Practice pre-test score" : (ui.retryMode ? "Retry summary" : "Score summary") }),
        el("strong", { text: correct + " / " + questions.length }),
        el("p", { text: summaryCopy })
      ]));
      els.quizPanel.appendChild(quizActionRow(true));
      return;
    }

    var question = questions[ui.quizIndex];
    var answered = ui.quizLocked;
    els.quizPanel.appendChild(el("div", { className: "quiz-meta" }, [
      el("span", { text: "Question " + (ui.quizIndex + 1) + " of " + questions.length }),
      el("span", { text: domainLabel(question.domain) })
    ]));
    els.quizPanel.appendChild(el("p", { className: "quiz-prompt", text: question.prompt }));

    var list = el("div", { className: "choice-list" });
    question.choices.forEach(function (choice, index) {
      var btn = el("button", {
        type: "button",
        className: "choice-btn",
        "data-action": "quiz-choice",
        "data-index": String(index),
        text: choice
      });
      if (answered) {
        btn.disabled = true;
        if (index === question.answer) btn.classList.add("is-correct");
        else if (index === ui.quizChoice) btn.classList.add("is-wrong");
      }
      list.appendChild(btn);
    });
    els.quizPanel.appendChild(list);

    if (answered) {
      var ok = ui.quizChoice === question.answer;
      els.quizPanel.appendChild(el("div", { className: "quiz-explain" }, [
        el("strong", { text: ok ? "Correct. " : "Not quite. " }),
        el("span", { text: question.explanation })
      ]));
    }

    var actions = el("div", { className: "quiz-actions" });
    if (answered) {
      actions.appendChild(el("button", {
        type: "button",
        className: "btn btn-primary",
        "data-action": "quiz-next",
        text: ui.quizIndex + 1 === questions.length ? "See score" : "Next question"
      }));
    }
    els.quizPanel.appendChild(actions);
  }

  function quizActionRow(fromSummary) {
    var row = el("div", { className: "quiz-actions" });
    row.appendChild(el("button", {
      type: "button",
      className: "btn btn-primary",
      "data-action": "quiz-restart",
      text: "Restart this set"
    }));
    row.appendChild(el("button", {
      type: "button",
      className: "btn btn-ghost",
      "data-action": "quiz-retry",
      text: "Retry Missed Questions"
    }));
    if (!fromSummary) {
      row.appendChild(el("button", {
        type: "button",
        className: "btn btn-ghost",
        "data-action": "quiz-restart",
        text: "Back to quiz"
      }));
    }
    return row;
  }

  function visibleCards() {
    var q = ui.search.trim().toLowerCase();
    if (!q) return data.flashcards.slice();
    return data.flashcards.filter(function (card) {
      return (card.term + " " + card.definition).toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderCards() {
    var cards = visibleCards();
    clear(els.flashPanel);
    clear(els.glossary);

    if (cards.length === 0) {
      els.flashPanel.appendChild(el("p", { className: "empty-state", text: "No terms match that search." }));
      return;
    }

    if (ui.cardIndex >= cards.length) ui.cardIndex = 0;
    var card = cards[ui.cardIndex];
    var mastered = state.mastered[card.id] === true;

    var flashBtn = el("button", {
      type: "button",
      className: "flash-card" + (ui.cardFlipped ? " is-flipped" : ""),
      "data-action": "flip-card",
      "aria-pressed": ui.cardFlipped ? "true" : "false",
      "aria-label": ui.cardFlipped ? "Show term" : "Show definition"
    }, [
      el("div", { className: "flash-inner" }, [
        el("div", { className: "flash-face flash-front" }, [
          el("strong", { text: card.term }),
          el("span", { className: "flash-hint", text: "Tap to flip" })
        ]),
        el("div", { className: "flash-face flash-back" }, [
          el("strong", { text: card.term }),
          el("p", { text: card.definition })
        ])
      ])
    ]);

    els.flashPanel.appendChild(el("div", { className: "quiz-meta" }, [
      el("span", { text: "Card " + (ui.cardIndex + 1) + " of " + cards.length }),
      el("span", { text: mastered ? "Mastered" : "Still learning" })
    ]));
    els.flashPanel.appendChild(el("div", { className: "flash-stage" }, [flashBtn]));

    var actions = el("div", { className: "flash-actions" }, [
      el("button", { type: "button", className: "btn btn-ghost", "data-action": "card-prev", text: "Previous" }),
      el("button", {
        type: "button",
        className: "btn " + (mastered ? "btn-ghost" : "btn-primary"),
        "data-action": "toggle-mastered",
        "data-id": card.id,
        text: mastered ? "Got it ✓" : "Got it"
      }),
      el("button", { type: "button", className: "btn btn-ghost", "data-action": "card-next", text: "Next" })
    ]);
    els.flashPanel.appendChild(actions);

    cards.forEach(function (item) {
      els.glossary.appendChild(el("article", { className: "glossary-item" }, [
        el("h3", { text: item.term }),
        el("p", { text: item.definition })
      ]));
    });
  }

  function renderResources() {
    clear(els.resourceList);
    data.resources.forEach(function (resource) {
      els.resourceList.appendChild(el("article", { className: "card resource-card" }, [
        el("div", {}, [
          el("h3", { text: resource.title }),
          el("p", { text: resource.detail })
        ]),
        externalLink(resource.url, "Open link")
      ]));
    });
  }

  function startPretest() {
    ui.pretestMode = true;
    ui.quizFilter = "all";
    ui.quizIndex = 0;
    ui.quizLocked = false;
    ui.quizChoice = null;
    ui.retryMode = false;
    renderQuiz();
    showView("quiz", true);
  }

  function renderAll() {
    renderFacts();
    renderOverview();
    renderNav();
    renderProgress();
    renderWeeks();
    renderDomains();
    renderCourses();
    renderCoursesTable();
    renderQuiz();
    renderCards();
    renderResources();
    showView(ui.view, false);
  }

  function persistAndRefresh() {
    saveState();
    renderProgress();
    renderCoursesTable();
  }

  function onClick(event) {
    var target = event.target.closest("[data-action]");
    if (!target) return;
    var action = target.getAttribute("data-action");

    if (action === "view") {
      if (target.getAttribute("data-view") === "quiz") {
        ui.pretestMode = false;
        renderQuiz();
      }
      showView(target.getAttribute("data-view"), true);
      return;
    }
    if (action === "week") {
      ui.weekId = target.getAttribute("data-week");
      renderWeeks();
      if (root.StudyPlatform && root.StudyPlatform.setWeek) root.StudyPlatform.setWeek(ui.weekId);
      return;
    }
    if (action === "domain") {
      ui.domainId = target.getAttribute("data-domain");
      renderDomains();
      return;
    }
    if (action === "toggle-day") {
      var dayId = target.getAttribute("data-id");
      if (state.days[dayId]) delete state.days[dayId];
      else state.days[dayId] = true;
      persistAndRefresh();
      renderWeeks();
      return;
    }
    if (action === "toggle-course") {
      var courseId = target.getAttribute("data-id");
      setCourseDone(courseId, state.courses[courseId] !== true);
      refreshStudyViews();
      return;
    }
    if (action === "jump-discuss") {
      var discussCourse = target.getAttribute("data-course") || "general";
      if (root.StudyPlatform && typeof root.StudyPlatform.focusCourseDiscussion === "function") {
        root.StudyPlatform.focusCourseDiscussion(discussCourse);
      }
      return;
    }
    if (action === "toggle-part") {
      var partId = target.getAttribute("data-id");
      if (state.parts[partId]) delete state.parts[partId];
      else state.parts[partId] = true;
      syncCourse5();
      refreshStudyViews();
      return;
    }
    if (action === "toggle-task") {
      var taskId = target.getAttribute("data-id");
      if (state.tasks[taskId]) delete state.tasks[taskId];
      else state.tasks[taskId] = true;
      persistAndRefresh();
      renderWeeks();
      return;
    }
    if (action === "start-pretest") {
      startPretest();
      return;
    }
    if (action === "jump-practice") {
      var nextView = target.getAttribute("data-jump-view");
      var filter = target.getAttribute("data-filter");
      if (nextView === "quiz") {
        ui.pretestMode = false;
        ui.quizFilter = filter || "all";
        ui.quizIndex = 0;
        ui.quizLocked = false;
        ui.quizChoice = null;
        ui.retryMode = false;
        renderQuiz();
      }
      showView(nextView, true);
      return;
    }
    if (action === "quiz-filter") {
      ui.pretestMode = false;
      ui.quizFilter = target.getAttribute("data-filter");
      ui.quizIndex = 0;
      ui.quizLocked = false;
      ui.quizChoice = null;
      renderQuiz();
      return;
    }
    if (action === "quiz-choice") {
      if (ui.quizLocked) return;
      var questions = filteredQuiz();
      var question = questions[ui.quizIndex];
      if (!question) return;
      var bag = activeScoreBag();
      ui.quizChoice = Number(target.getAttribute("data-index"));
      ui.quizLocked = true;
      bag.answers[question.id] = ui.quizChoice;
      if (ui.pretestMode) {
        state.pretest.score = pretestScoreFromAnswers(state.pretest.answers);
        state.pretest.total = pretestQuestions().length;
      } else {
        state.quiz.score = scoreFromAnswers(state.quiz.answers);
        state.quiz.total = data.quiz.length;
      }
      persistAndRefresh();
      renderQuiz();
      return;
    }
    if (action === "quiz-next") {
      ui.quizIndex += 1;
      ui.quizLocked = false;
      ui.quizChoice = null;
      var remaining = filteredQuiz();
      if (ui.quizIndex >= remaining.length) {
        if (ui.pretestMode) {
          state.pretest.completed = true;
          state.pretest.score = pretestScoreFromAnswers(state.pretest.answers);
          state.pretest.total = pretestQuestions().length;
        } else {
          state.quiz.completed = true;
          state.quiz.score = scoreFromAnswers(state.quiz.answers);
        }
        persistAndRefresh();
        renderOverview();
      }
      renderQuiz();
      return;
    }
    if (action === "quiz-restart") {
      if (ui.pretestMode) {
        state.pretest = { answers: {}, completed: false, score: 0, total: pretestQuestions().length };
      } else {
        var restartPool = data.quiz.filter(function (q) {
          return ui.quizFilter === "all" || q.domain === ui.quizFilter;
        });
        restartPool.forEach(function (q) {
          delete state.quiz.answers[q.id];
        });
        state.quiz.score = scoreFromAnswers(state.quiz.answers);
        state.quiz.completed = Object.keys(state.quiz.answers).length === data.quiz.length;
      }
      persistAndRefresh();
      ui.retryMode = false;
      ui.quizIndex = 0;
      ui.quizLocked = false;
      ui.quizChoice = null;
      renderOverview();
      renderQuiz();
      return;
    }
    if (action === "quiz-retry") {
      ui.retryMode = true;
      ui.quizIndex = 0;
      ui.quizLocked = false;
      ui.quizChoice = null;
      renderQuiz();
      return;
    }
    if (action === "flip-card") {
      ui.cardFlipped = !ui.cardFlipped;
      renderCards();
      return;
    }
    if (action === "card-prev" || action === "card-next") {
      var cards = visibleCards();
      if (!cards.length) return;
      ui.cardIndex = action === "card-next"
        ? (ui.cardIndex + 1) % cards.length
        : (ui.cardIndex - 1 + cards.length) % cards.length;
      ui.cardFlipped = false;
      renderCards();
      return;
    }
    if (action === "toggle-mastered") {
      var cardId = target.getAttribute("data-id");
      if (state.mastered[cardId]) delete state.mastered[cardId];
      else state.mastered[cardId] = true;
      persistAndRefresh();
      renderCards();
    }
  }

  function onSearch() {
    var value = els.search.value.slice(0, data.meta.searchMaxLength);
    if (els.search.value !== value) els.search.value = value;
    ui.search = value;
    ui.cardIndex = 0;
    ui.cardFlipped = false;
    renderCards();
  }

  function openReset() {
    els.resetDialog.hidden = false;
    els.resetCancel.focus();
  }

  function closeReset() {
    els.resetDialog.hidden = true;
    els.resetBtn.focus();
  }

  function confirmReset() {
    state = emptyState();
    ui.quizIndex = 0;
    ui.quizLocked = false;
    ui.quizChoice = null;
    ui.retryMode = false;
    ui.cardIndex = 0;
    ui.cardFlipped = false;
    ui.pretestMode = false;
    try { localStorage.removeItem(data.meta.storageKey); } catch (err) {}
    saveState();
    closeReset();
    renderAll();
  }

  function applyLoadedState(progress) {
    if (progress) {
      try {
        localStorage.setItem(data.meta.storageKey, JSON.stringify(progress));
      } catch (err) {}
    }
    state = loadState();
  }

  function start(course, progress) {
    if (course && course.data) data = course.data;
    if (!data) return;
    applyLoadedState(progress);
    if (!started) {
      document.addEventListener("click", onClick);
      els.search.addEventListener("input", onSearch);
      els.resetBtn.addEventListener("click", openReset);
      els.resetCancel.addEventListener("click", closeReset);
      els.resetConfirm.addEventListener("click", confirmReset);
      els.resetDialog.addEventListener("click", function (event) {
        if (event.target === els.resetDialog) closeReset();
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !els.resetDialog.hidden) closeReset();
      });
      window.addEventListener("resize", syncStickyHeaderOffset);
      if (root.DrawerSwipe && typeof root.DrawerSwipe.bindHubDrawers === "function") {
        root.DrawerSwipe.bindHubDrawers();
      }
      started = true;
    }
    ui.weekId = data.weeks[0].id;
    ui.domainId = data.domains[0].id;
    renderAll();
  }

  root.CourseApp = {
    start: start,
    loadCourse: function (course) {
      start(course, root.StudyPlatform ? root.StudyPlatform.loadLocalProgress(course.id) : null);
    },
    applyProgress: function (progress) {
      applyLoadedState(progress);
      if (started) renderAll();
    },
    setWeek: function (weekId) {
      ui.weekId = weekId;
      if (started) renderWeeks();
    },
    startPretest: function () {
      if (started) startPretest();
    },
    showView: function (view) {
      if (started) showView(view, true);
    },
    applyPace: function () {
      if (root.StudyPace && root.StudyPace.apply) root.StudyPace.apply();
      if (!data.weeks.filter(function (week) { return week.id === ui.weekId; }).length) {
        ui.weekId = data.weeks[0].id;
      }
      if (started) renderAll();
    },
    getProgressView: function () {
      return {
        percent: overallPercent(),
        pretestLabel: pretestStatusLabel(),
        courses: (data.courses || []).map(function (course) {
          return {
            id: course.id,
            number: course.number,
            title: course.title,
            duration: course.duration,
            done: state.courses[course.id] === true
          };
        })
      };
    }
  };
})(window);
