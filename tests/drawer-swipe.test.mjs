import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";

function loadHelper() {
  const sandbox = {
    console,
    Math,
    Number,
    Date,
    setTimeout,
    matchMedia: () => ({ matches: false })
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(new URL("../js/drawer-swipe.js", import.meta.url), "utf8"), sandbox);
  return sandbox.DrawerSwipe;
}

describe("Drawer swipe helper", () => {
  const helper = loadHelper();

  it("treats mostly vertical motion as scrolling", () => {
    assert.equal(helper.isVerticalIntent(6, 24), true);
    assert.equal(helper.isHorizontalIntent(6, 24), false);
    assert.equal(helper.shouldCloseDrawer({
      dx: -12,
      dy: 80,
      width: 280,
      elapsedMs: 180,
      side: "left"
    }), false);
  });

  it("closes a left drawer after a left swipe past 28% of width", () => {
    assert.equal(helper.shouldCloseDrawer({
      dx: -90,
      dy: 8,
      width: 280,
      elapsedMs: 320,
      side: "left"
    }), true);
    assert.equal(helper.shouldCloseDrawer({
      dx: -40,
      dy: 4,
      width: 280,
      elapsedMs: 320,
      side: "left"
    }), false);
  });

  it("closes a right drawer after a right swipe or a fast flick", () => {
    assert.equal(helper.shouldCloseDrawer({
      dx: 120,
      dy: 10,
      width: 380,
      elapsedMs: 280,
      side: "right"
    }), true);
    assert.equal(helper.shouldCloseDrawer({
      dx: 40,
      dy: 2,
      width: 380,
      elapsedMs: 50,
      side: "right"
    }), true);
    assert.equal(helper.shouldCloseDrawer({
      dx: -80,
      dy: 4,
      width: 380,
      elapsedMs: 200,
      side: "right"
    }), false);
  });

  it("clamps drag translation to the drawer slide-out direction", () => {
    assert.equal(helper.dragOffset(-40, "left", 280), -40);
    assert.equal(helper.dragOffset(40, "left", 280), 0);
    assert.equal(helper.dragOffset(-400, "left", 280), -280);
    assert.equal(helper.dragOffset(50, "right", 380), 50);
    assert.equal(helper.dragOffset(-20, "right", 380), 0);
    assert.equal(helper.dragOffset(500, "right", 380), 380);
  });
});
