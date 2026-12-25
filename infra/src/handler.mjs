import { randomUUID } from "node:crypto";
import { getMethod, getPath, getSub, json, parseBody } from "./lib/http.mjs";
import { findPiiKeys, stripPii } from "./lib/privacy.mjs";
import {
  defaultProfile,
  isSafeId,
  publicCheckin,
  publicComment,
  publicProfile,
  sanitizeAccent,
  sanitizeAvatarId,
  sanitizeCommentBody,
  sanitizeNickname,
  sanitizeProgress
} from "./lib/validate.mjs";

function userPk(sub) {
  return "USER#" + sub;
}

function weekPk(courseId, weekId) {
  return "WEEK#" + courseId + "#" + weekId;
}

function nowIso() {
  return new Date().toISOString();
}

async function loadProfile(store, sub) {
  const item = await store.get(userPk(sub), "PROFILE");
  if (!item) return defaultProfile(sub);
  return {
    sub,
    nickname: item.nickname || "Study Member",
    avatarId: item.avatarId || "owl",
    accentColor: item.accentColor || "teal",
    updatedAt: item.updatedAt || null
  };
}

async function loadProgress(store, sub, courseId) {
  const item = await store.get(userPk(sub), "PROGRESS#" + courseId);
  return sanitizeProgress(item && item.progress);
}

function rejectPii(body) {
  const hits = findPiiKeys(body);
  if (hits.length) {
    return json(400, { error: "Personal details are not accepted.", fields: hits });
  }
  return null;
}

async function handleGetMe(store, sub, query) {
  const courseId = isSafeId(query.courseId) ? query.courseId : "genai-leader";
  const profile = await loadProfile(store, sub);
  const progress = await loadProgress(store, sub, courseId);
  const checkins = {};
  const prefixItems = await store.queryPrefix(userPk(sub), "CHECKIN#");
  prefixItems.forEach((item) => {
    if (item.courseId && item.weekId) {
      checkins[item.courseId + ":" + item.weekId] = item.checkedInAt;
    }
  });
  return json(200, {
    profile: publicProfile(profile),
    courseId,
    progress,
    checkins
  });
}

async function handlePutMe(store, sub, body) {
  const piiError = rejectPii(body);
  if (piiError) return piiError;
  const clean = stripPii(body);
  const current = await loadProfile(store, sub);
  const nickname = clean.nickname == null ? current.nickname : sanitizeNickname(clean.nickname);
  const avatarId = clean.avatarId == null ? current.avatarId : sanitizeAvatarId(clean.avatarId);
  const accentColor = clean.accentColor == null ? current.accentColor : sanitizeAccent(clean.accentColor);
  if (!nickname || !avatarId || !accentColor) {
    return json(400, { error: "Nickname, avatar, or accent color is invalid." });
  }
  const updatedAt = nowIso();
  const profileItem = {
    PK: userPk(sub),
    SK: "PROFILE",
    sub,
    nickname,
    avatarId,
    accentColor,
    updatedAt
  };
  await store.put(profileItem);

  let progress = null;
  let courseId = null;
  if (clean.progress != null) {
    courseId = isSafeId(clean.courseId) ? clean.courseId : "genai-leader";
    progress = sanitizeProgress(clean.progress);
    await store.put({
      PK: userPk(sub),
      SK: "PROGRESS#" + courseId,
      sub,
      courseId,
      progress,
      updatedAt
    });
  }

  return json(200, {
    profile: publicProfile(profileItem),
    courseId,
    progress
  });
}

async function handleGetWeek(store, viewerSub, courseId, weekId) {
  if (!isSafeId(courseId) || !isSafeId(weekId)) {
    return json(400, { error: "Invalid course or week." });
  }
  const pk = weekPk(courseId, weekId);
  const checkinItems = await store.queryPrefix(pk, "CHECKIN#");
  const commentItems = await store.queryPrefix(pk, "COMMENT#");
  const checkins = [];
  for (const item of checkinItems) {
    const profile = await loadProfile(store, item.sub);
    checkins.push(publicCheckin({
      sub: item.sub,
      nickname: profile.nickname,
      avatarId: profile.avatarId,
      accentColor: profile.accentColor,
      checkedInAt: item.checkedInAt
    }, viewerSub));
  }
  checkins.sort((a, b) => String(a.checkedInAt).localeCompare(String(b.checkedInAt)));
  const comments = commentItems
    .map((item) => publicComment(item, viewerSub))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  return json(200, { courseId, weekId, checkins, comments });
}

async function handleCheckin(store, sub, courseId, weekId) {
  if (!isSafeId(courseId) || !isSafeId(weekId)) {
    return json(400, { error: "Invalid course or week." });
  }
  const profile = await loadProfile(store, sub);
  const checkedInAt = nowIso();
  await store.put({
    PK: weekPk(courseId, weekId),
    SK: "CHECKIN#" + sub,
    sub,
    courseId,
    weekId,
    nickname: profile.nickname,
    avatarId: profile.avatarId,
    accentColor: profile.accentColor,
    checkedInAt
  });
  await store.put({
    PK: userPk(sub),
    SK: "CHECKIN#" + courseId + "#" + weekId,
    sub,
    courseId,
    weekId,
    checkedInAt
  });
  return handleGetWeek(store, sub, courseId, weekId);
}

async function handleCreateComment(store, sub, courseId, weekId, body) {
  const piiError = rejectPii(body);
  if (piiError) return piiError;
  if (!isSafeId(courseId) || !isSafeId(weekId)) {
    return json(400, { error: "Invalid course or week." });
  }
  const text = sanitizeCommentBody(body.body);
  if (!text) return json(400, { error: "Comment must be 1–500 characters." });
  const profile = await loadProfile(store, sub);
  const id = randomUUID();
  const createdAt = nowIso();
  const item = {
    PK: weekPk(courseId, weekId),
    SK: "COMMENT#" + id,
    id,
    sub,
    courseId,
    weekId,
    nickname: profile.nickname,
    avatarId: profile.avatarId,
    accentColor: profile.accentColor,
    body: text,
    createdAt,
    updatedAt: createdAt,
    edited: false
  };
  await store.put(item);
  return json(201, { comment: publicComment(item, sub) });
}

async function handlePatchComment(store, sub, courseId, weekId, commentId, body) {
  const piiError = rejectPii(body);
  if (piiError) return piiError;
  if (!isSafeId(courseId) || !isSafeId(weekId) || typeof commentId !== "string") {
    return json(400, { error: "Invalid comment target." });
  }
  const text = sanitizeCommentBody(body.body);
  if (!text) return json(400, { error: "Comment must be 1–500 characters." });
  const existing = await store.get(weekPk(courseId, weekId), "COMMENT#" + commentId);
  if (!existing) return json(404, { error: "Comment not found." });
  if (existing.sub !== sub) return json(403, { error: "You can edit only your own comments." });
  const profile = await loadProfile(store, sub);
  const updated = {
    ...existing,
    nickname: profile.nickname,
    avatarId: profile.avatarId,
    accentColor: profile.accentColor,
    body: text,
    updatedAt: nowIso(),
    edited: true
  };
  await store.put(updated);
  return json(200, { comment: publicComment(updated, sub) });
}

async function handleDeleteComment(store, sub, courseId, weekId, commentId) {
  if (!isSafeId(courseId) || !isSafeId(weekId) || typeof commentId !== "string") {
    return json(400, { error: "Invalid comment target." });
  }
  const existing = await store.get(weekPk(courseId, weekId), "COMMENT#" + commentId);
  if (!existing) return json(404, { error: "Comment not found." });
  if (existing.sub !== sub) return json(403, { error: "You can delete only your own comments." });
  await store.delete(weekPk(courseId, weekId), "COMMENT#" + commentId);
  return json(200, { deleted: true, id: commentId });
}

function match(path, pattern) {
  const pathParts = path.replace(/\/+$/, "").split("/").filter(Boolean);
  const patternParts = pattern.split("/").filter(Boolean);
  if (pathParts.length !== patternParts.length) return null;
  const params = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    if (patternParts[i].startsWith("{") && patternParts[i].endsWith("}")) {
      params[patternParts[i].slice(1, -1)] = decodeURIComponent(pathParts[i]);
    } else if (patternParts[i] !== pathParts[i]) {
      return null;
    }
  }
  return params;
}

export function createHandler({ store }) {
  return async function handler(event) {
    const method = getMethod(event);
    const path = getPath(event);
    const query = event.queryStringParameters || {};

    if (method === "OPTIONS") return json(204, {});

    const sub = getSub(event);
    if (!sub) return json(401, { error: "Sign in required." });

    const weekGet = match(path, "/courses/{courseId}/weeks/{weekId}");
    if (method === "GET" && weekGet) {
      return handleGetWeek(store, sub, weekGet.courseId, weekGet.weekId);
    }

    if (method === "GET" && (path === "/me" || path === "/me/")) {
      return handleGetMe(store, sub, query);
    }

    const body = ["PUT", "POST", "PATCH"].includes(method) ? parseBody(event) : {};
    if (body == null) return json(400, { error: "Invalid JSON body." });

    if (method === "PUT" && (path === "/me" || path === "/me/")) {
      return handlePutMe(store, sub, body);
    }

    const checkin = match(path, "/courses/{courseId}/weeks/{weekId}/checkin");
    if (method === "PUT" && checkin) {
      return handleCheckin(store, sub, checkin.courseId, checkin.weekId);
    }

    const comments = match(path, "/courses/{courseId}/weeks/{weekId}/comments");
    if (method === "POST" && comments) {
      return handleCreateComment(store, sub, comments.courseId, comments.weekId, body);
    }

    const comment = match(path, "/courses/{courseId}/weeks/{weekId}/comments/{commentId}");
    if (method === "PATCH" && comment) {
      return handlePatchComment(store, sub, comment.courseId, comment.weekId, comment.commentId, body);
    }
    if (method === "DELETE" && comment) {
      return handleDeleteComment(store, sub, comment.courseId, comment.weekId, comment.commentId);
    }

    return json(404, { error: "Not found." });
  };
}

let cachedHandler = null;

export async function handler(event) {
  if (!process.env.TABLE_NAME) return json(500, { error: "TABLE_NAME is not configured." });
  if (!cachedHandler) {
    const { createDynamoStore } = await import("./lib/dynamo-store.mjs");
    cachedHandler = createHandler({ store: createDynamoStore() });
  }
  return cachedHandler(event);
}
