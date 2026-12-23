(function () {
  "use strict";

  var data = window.COURSE_DATA;
  if (!data) return;

  var NAV = [
    { id: "plan", label: "Plan" },
    { id: "domains", label: "Domains" },
    { id: "courses", label: "Courses" },
    { id: "quiz", label: "Quiz" },
    { id: "cards", label: "Cards" },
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
    desktopNav: document.getElementById("desktop-nav"),
    bottomNav: document.getElementById("bottom-nav"),
    weekTabs: document.getElementById("week-tabs"),
    weekPanel: document.getElementById("week-panel"),
    weightChart: document.getElementById("weight-chart"),
    domainTabs: document.getElementById("domain-tabs"),
    domainPanel: document.getElementById("domain-panel"),
    coursesNote: document.getElementById("courses-note"),
    courseList: document.getElementById("course-list"),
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
    cardIndex: 0,
    cardFlipped: false,
    search: ""
  };

  var state = loadState();

  function emptyState() {
    return {
      days: {},
      courses: {},
      mastered: {},
      quiz: {
        answers: {},
        completed: false,
        score: 0,
        total: 0
      }
    };
  }

  function loadState() {
    var fallback = emptyState();
    try {
      var raw = localStorage.getItem(data.meta.storageKey);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback;
      return {
        days: sanitizeFlags(parsed.days, dayIds()),
        courses: sanitizeFlags(parsed.courses, courseIds()),
        mastered: sanitizeFlags(parsed.mastered, cardIds()),
        quiz: sanitizeQuiz(parsed.quiz)
      };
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

  function cardIds() {
    return data.flashcards.map(function (card) { return card.id; });
  }

  function countTrue(map, ids) {
    return ids.filter(function (id) { return map[id] === true; }).length;
  }

  function scoreFromAnswers(answers) {
    return data.quiz.filter(function (q) { return answers[q.id] === q.answer; }).length;
  }

  function quizPercent() {
    if (!state.quiz.completed && Object.keys(state.quiz.answers).length === 0) return 0;
    return Math.round((state.quiz.score / data.quiz.length) * 100);
  }

  function overallPercent() {
    var courses = countTrue(state.courses, courseIds()) / data.courses.length;
    var days = countTrue(state.days, dayIds()) / dayIds().length;
    var cards = countTrue(state.mastered, cardIds()) / data.flashcards.length;
    var quiz = quizPercent() / 100;
    return Math.round(((courses + days + cards + quiz) / 4) * 100);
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

  function renderNav() {
    [els.desktopNav, els.bottomNav].forEach(function (nav) {
      clear(nav);
      NAV.forEach(function (item) {
        var btn = el("button", {
          type: "button",
          className: nav === els.desktopNav ? "btn btn-ghost nav-btn" : "nav-btn",
          "data-action": "view",
          "data-view": item.id,
          text: item.label
        });
        if (ui.view === item.id) btn.setAttribute("aria-current", "page");
        nav.appendChild(btn);
      });
    });
  }

  function showView(view, shouldScroll) {
    ui.view = view;
    NAV.forEach(function (item) {
      var section = document.getElementById("view-" + item.id);
      if (section) section.classList.toggle("hidden", item.id !== view);
    });
    renderNav();
    if (shouldScroll) {
      var active = document.getElementById("view-" + view);
      if (active) active.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderProgress() {
    var pct = overallPercent();
    var daysTotal = dayIds().length;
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
    els.metricDays.textContent = countTrue(state.days, dayIds()) + " / " + daysTotal;
    els.metricCards.textContent = countTrue(state.mastered, cardIds()) + " / " + data.flashcards.length;
    if (!state.quiz.completed && Object.keys(state.quiz.answers).length === 0) {
      els.metricQuiz.textContent = "Not started";
    } else {
      els.metricQuiz.textContent = state.quiz.score + " / " + data.quiz.length;
    }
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
        text: week.label + " · " + week.title
      });
      els.weekTabs.appendChild(tab);
    });

    var week = data.weeks.filter(function (item) { return item.id === ui.weekId; })[0];
    clear(els.weekPanel);
    els.weekPanel.appendChild(el("div", { className: "week-banner" }, [
      el("div", {}, [
        el("h3", { text: week.label + " · " + week.title }),
        el("p", { className: "section-copy", text: week.summary })
      ]),
      el("span", { className: "weight-badge", text: week.weight })
    ]));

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
    els.weekPanel.appendChild(el("aside", { className: "security-lens" }, [
      el("strong", { text: "Security Lens" }),
      el("p", { text: week.securityLens })
    ]));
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
    var pool = data.quiz.filter(function (q) {
      return ui.quizFilter === "all" || q.domain === ui.quizFilter;
    });
    if (!ui.retryMode) return pool;
    return pool.filter(function (q) {
      return state.quiz.answers[q.id] !== undefined && state.quiz.answers[q.id] !== q.answer;
    });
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
    clear(els.quizPanel);
    var questions = filteredQuiz();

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
      var correct = questions.filter(function (q) { return state.quiz.answers[q.id] === q.answer; }).length;
      els.quizPanel.appendChild(el("div", { className: "score-box" }, [
        el("p", { className: "section-kicker", text: ui.retryMode ? "Retry summary" : "Score summary" }),
        el("strong", { text: correct + " / " + questions.length }),
        el("p", { text: "Study-group practice score for this set. Official sample questions live in Resources." })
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

  function renderAll() {
    renderFacts();
    renderNav();
    renderProgress();
    renderWeeks();
    renderDomains();
    renderCourses();
    renderQuiz();
    renderCards();
    renderResources();
    showView(ui.view, false);
  }

  function persistAndRefresh() {
    saveState();
    renderProgress();
  }

  function onClick(event) {
    var target = event.target.closest("[data-action]");
    if (!target) return;
    var action = target.getAttribute("data-action");

    if (action === "view") {
      showView(target.getAttribute("data-view"), true);
      return;
    }
    if (action === "week") {
      ui.weekId = target.getAttribute("data-week");
      renderWeeks();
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
      if (state.courses[courseId]) delete state.courses[courseId];
      else state.courses[courseId] = true;
      persistAndRefresh();
      renderCourses();
      return;
    }
    if (action === "quiz-filter") {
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
      ui.quizChoice = Number(target.getAttribute("data-index"));
      ui.quizLocked = true;
      state.quiz.answers[question.id] = ui.quizChoice;
      state.quiz.score = scoreFromAnswers(state.quiz.answers);
      state.quiz.total = data.quiz.length;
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
        state.quiz.completed = true;
        state.quiz.score = scoreFromAnswers(state.quiz.answers);
        persistAndRefresh();
      }
      renderQuiz();
      return;
    }
    if (action === "quiz-restart") {
      var restartPool = data.quiz.filter(function (q) {
        return ui.quizFilter === "all" || q.domain === ui.quizFilter;
      });
      restartPool.forEach(function (q) {
        delete state.quiz.answers[q.id];
      });
      state.quiz.score = scoreFromAnswers(state.quiz.answers);
      state.quiz.completed = Object.keys(state.quiz.answers).length === data.quiz.length;
      persistAndRefresh();
      ui.retryMode = false;
      ui.quizIndex = 0;
      ui.quizLocked = false;
      ui.quizChoice = null;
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
    try { localStorage.removeItem(data.meta.storageKey); } catch (err) {}
    closeReset();
    renderAll();
  }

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

  renderAll();
})();
