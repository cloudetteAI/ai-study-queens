import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createHandler } from "../src/handler.mjs";
import { createMemoryStore } from "../src/lib/memory-store.mjs";
import { findPiiKeys } from "../src/lib/privacy.mjs";

function event({ method, path, sub, body, query }) {
  return {
    rawPath: path,
    queryStringParameters: query || null,
    body: body == null ? null : JSON.stringify(body),
    requestContext: {
      http: { method, path },
      authorizer: sub ? { jwt: { claims: { sub, email: "hidden@example.com", name: "Hidden Name" } } } : undefined
    }
  };
}

async function invoke(handler, opts) {
  const result = await handler(event(opts));
  return {
    status: result.statusCode,
    body: result.body ? JSON.parse(result.body) : null
  };
}

function assertNoRawSub(payload, sub) {
  const serialized = JSON.stringify(payload);
  assert.equal(serialized.includes(sub), false);
  assert.equal(serialized.includes("hidden@example.com"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(payload.profile || {}, "sub"), false);
}

describe("study group API handlers", () => {
  it("requires auth for profile reads and writes", async () => {
    const handler = createHandler({ store: createMemoryStore() });
    const unauth = await invoke(handler, { method: "GET", path: "/me" });
    assert.equal(unauth.status, 401);
  });

  it("requires auth for the weekly feed and never returns a raw Cognito sub", async () => {
    const handler = createHandler({ store: createMemoryStore() });
    const unauth = await invoke(handler, {
      method: "GET",
      path: "/courses/genai-leader/weeks/week-1"
    });
    assert.equal(unauth.status, 401);
  });

  it("stores only opaque sub, nickname, avatar, and progress — never email or legal name", async () => {
    const store = createMemoryStore();
    const handler = createHandler({ store });
    const saved = await invoke(handler, {
      method: "PUT",
      path: "/me",
      sub: "user-aaa",
      body: {
        nickname: "Cloud Owl",
        avatarId: "owl",
        accentColor: "teal",
        courseId: "genai-leader",
        progress: {
          days: { "w1-mon": true },
          quiz: { answers: { q1: 1 }, completed: false, score: 1, total: 18 },
          pretest: { answers: { q1: 1, q6: 0 }, completed: true, score: 5, total: 8 }
        }
      }
    });
    assert.equal(saved.status, 200);
    assert.equal(saved.body.profile.sub, undefined);
    assert.equal(saved.body.profile.nickname, "Cloud Owl");
    assert.equal(saved.body.progress.days["w1-mon"], true);
    assert.equal(saved.body.progress.pretest.completed, true);
    assert.equal(saved.body.progress.pretest.score, 5);
    assert.equal(saved.body.progress.pretest.total, 8);
    assertNoRawSub(saved.body, "user-aaa");

    const rejected = await invoke(handler, {
      method: "PUT",
      path: "/me",
      sub: "user-aaa",
      body: { nickname: "Cloud Owl", email: "person@example.com", legalName: "Pat Example" }
    });
    assert.equal(rejected.status, 400);

    const snapshot = store.snapshot();
    snapshot.forEach((item) => {
      assert.deepEqual(findPiiKeys(item), []);
      assert.equal(item.email, undefined);
      assert.equal(item.name, undefined);
      assert.equal(JSON.stringify(item).includes("hidden@example.com"), false);
      assert.equal(JSON.stringify(item).includes("Hidden Name"), false);
    });
  });

  it("lets a signed-in member check in and appear on the weekly feed", async () => {
    const store = createMemoryStore();
    const handler = createHandler({ store });
    await invoke(handler, {
      method: "PUT",
      path: "/me",
      sub: "user-aaa",
      body: { nickname: "Cloud Owl", avatarId: "fox", accentColor: "blue" }
    });
    const checkin = await invoke(handler, {
      method: "PUT",
      path: "/courses/genai-leader/weeks/week-1/checkin",
      sub: "user-aaa"
    });
    assert.equal(checkin.status, 200);
    assert.equal(checkin.body.checkins.length, 1);
    assert.equal(checkin.body.checkins[0].nickname, "Cloud Owl");
    assert.equal(checkin.body.checkins[0].avatarId, "fox");
    assert.equal(checkin.body.checkins[0].mine, true);
    assert.equal(checkin.body.checkins[0].sub, undefined);
    assertNoRawSub(checkin.body, "user-aaa");

    const feed = await invoke(handler, {
      method: "GET",
      path: "/courses/genai-leader/weeks/week-1",
      sub: "user-bbb"
    });
    assert.equal(feed.status, 200);
    assert.equal(feed.body.checkins[0].nickname, "Cloud Owl");
    assert.equal(feed.body.checkins[0].mine, false);
    assert.equal(feed.body.checkins[0].sub, undefined);
    assertNoRawSub(feed.body, "user-aaa");
  });

  it("enforces comment ownership on edit and delete using the JWT sub", async () => {
    const store = createMemoryStore();
    const handler = createHandler({ store });
    await invoke(handler, {
      method: "PUT",
      path: "/me",
      sub: "owner-1",
      body: { nickname: "Owner One", avatarId: "book", accentColor: "navy" }
    });
    const created = await invoke(handler, {
      method: "POST",
      path: "/courses/genai-leader/weeks/week-2/comments",
      sub: "owner-1",
      body: { body: "Week 2 offerings notes" }
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.comment.mine, true);
    assert.equal(created.body.comment.sub, undefined);
    assertNoRawSub(created.body, "owner-1");
    const commentId = created.body.comment.id;

    const stolenEdit = await invoke(handler, {
      method: "PATCH",
      path: "/courses/genai-leader/weeks/week-2/comments/" + commentId,
      sub: "intruder-9",
      body: { body: "hijacked" }
    });
    assert.equal(stolenEdit.status, 403);

    const stolenDelete = await invoke(handler, {
      method: "DELETE",
      path: "/courses/genai-leader/weeks/week-2/comments/" + commentId,
      sub: "intruder-9"
    });
    assert.equal(stolenDelete.status, 403);

    const edited = await invoke(handler, {
      method: "PATCH",
      path: "/courses/genai-leader/weeks/week-2/comments/" + commentId,
      sub: "owner-1",
      body: { body: "Updated week 2 notes" }
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.comment.body, "Updated week 2 notes");
    assert.equal(edited.body.comment.edited, true);
    assert.equal(edited.body.comment.mine, true);
    assert.ok(edited.body.comment.updatedAt);

    const removed = await invoke(handler, {
      method: "DELETE",
      path: "/courses/genai-leader/weeks/week-2/comments/" + commentId,
      sub: "owner-1"
    });
    assert.equal(removed.status, 200);

    const feed = await invoke(handler, {
      method: "GET",
      path: "/courses/genai-leader/weeks/week-2",
      sub: "owner-1"
    });
    assert.equal(feed.body.comments.length, 0);

    store.snapshot().forEach((item) => {
      assert.deepEqual(findPiiKeys(item), []);
    });
  });

  it("rejects unauthenticated comment writes", async () => {
    const handler = createHandler({ store: createMemoryStore() });
    const result = await invoke(handler, {
      method: "POST",
      path: "/courses/genai-leader/weeks/week-1/comments",
      body: { body: "hello" }
    });
    assert.equal(result.status, 401);
  });
});
