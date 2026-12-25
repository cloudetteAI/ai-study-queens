const NICKNAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{1,23}$/;
const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const COMMENT_MAX = 500;

export const AVATAR_IDS = [
  "owl",
  "fox",
  "cat",
  "panda",
  "rocket",
  "book",
  "star",
  "leaf"
];

export const ACCENT_COLORS = [
  "teal",
  "blue",
  "amber",
  "rose",
  "navy",
  "violet"
];

export function isSafeId(value) {
  return typeof value === "string" && ID_RE.test(value);
}

export function sanitizeNickname(value) {
  if (typeof value !== "string") return null;
  const nickname = value.trim().replace(/\s+/g, " ");
  if (!NICKNAME_RE.test(nickname)) return null;
  if (nickname.includes("@")) return null;
  return nickname;
}

export function sanitizeAvatarId(value) {
  return AVATAR_IDS.includes(value) ? value : null;
}

export function sanitizeAccent(value) {
  return ACCENT_COLORS.includes(value) ? value : null;
}

export function sanitizeCommentBody(value) {
  if (typeof value !== "string") return null;
  const body = value.trim();
  if (!body || body.length > COMMENT_MAX) return null;
  return body;
}

function sanitizeFlagMap(input) {
  const out = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  Object.keys(input).forEach((key) => {
    if (isSafeId(key) && input[key] === true) out[key] = true;
  });
  return out;
}

export function sanitizeProgress(input) {
  const progress = {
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
  if (!input || typeof input !== "object") return progress;
  progress.days = sanitizeFlagMap(input.days);
  progress.courses = sanitizeFlagMap(input.courses);
  progress.parts = sanitizeFlagMap(input.parts);
  progress.tasks = sanitizeFlagMap(input.tasks);
  progress.mastered = sanitizeFlagMap(input.mastered);
  progress.quiz = sanitizeScoreBag(input.quiz);
  progress.pretest = sanitizeScoreBag(input.pretest);
  return progress;
}

function sanitizeScoreBag(input) {
  const bag = {
    answers: {},
    completed: false,
    score: 0,
    total: 0
  };
  const quiz = input && typeof input === "object" ? input : {};
  const answers = {};
  if (quiz.answers && typeof quiz.answers === "object") {
    Object.keys(quiz.answers).forEach((qid) => {
      const choice = quiz.answers[qid];
      if (isSafeId(qid) && Number.isInteger(choice) && choice >= 0 && choice < 12) {
        answers[qid] = choice;
      }
    });
  }
  bag.answers = answers;
  bag.completed = quiz.completed === true;
  bag.total = Number.isInteger(quiz.total) && quiz.total >= 0 && quiz.total <= 200 ? quiz.total : 0;
  bag.score = Number.isInteger(quiz.score) && quiz.score >= 0 && quiz.score <= 200 ? quiz.score : 0;
  return bag;
}

export function defaultProfile(sub) {
  return {
    sub,
    nickname: "Study Member",
    avatarId: "owl",
    accentColor: "teal",
    updatedAt: null
  };
}

export function publicProfile(profile) {
  return {
    nickname: profile.nickname,
    avatarId: profile.avatarId,
    accentColor: profile.accentColor,
    updatedAt: profile.updatedAt || null
  };
}

export function publicComment(comment, viewerSub) {
  return {
    id: comment.id,
    mine: Boolean(viewerSub && comment.sub === viewerSub),
    nickname: comment.nickname,
    avatarId: comment.avatarId,
    accentColor: comment.accentColor,
    body: comment.body,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    edited: comment.edited === true || Boolean(comment.updatedAt && comment.updatedAt !== comment.createdAt)
  };
}

export function publicCheckin(checkin, viewerSub) {
  return {
    mine: Boolean(viewerSub && checkin.sub === viewerSub),
    nickname: checkin.nickname,
    avatarId: checkin.avatarId,
    accentColor: checkin.accentColor,
    checkedInAt: checkin.checkedInAt
  };
}
