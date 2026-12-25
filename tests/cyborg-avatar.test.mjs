import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";

function loadHelper() {
  const sandbox = { console, Math, Number, String, Uint8ClampedArray };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(new URL("../js/cyborg-avatar.js", import.meta.url), "utf8"), sandbox);
  return sandbox.CyborgAvatar;
}

function samplePhotoAvatar(kind = "webp", size = 80) {
  return "data:image/" + kind + ";base64," + "A".repeat(size);
}

describe("Cyborg avatar helper", () => {
  const helper = loadHelper();

  it("accepts preset avatars and compact photo data URLs", () => {
    assert.equal(helper.isPresetAvatar("owl"), true);
    assert.equal(helper.isPresetAvatar("honey"), true);
    assert.equal(helper.isCompactPhotoAvatar(samplePhotoAvatar("webp")), true);
    assert.equal(helper.isCompactPhotoAvatar(samplePhotoAvatar("jpeg")), true);
    assert.equal(helper.isCompactPhotoAvatar(samplePhotoAvatar("png")), true);
    assert.equal(helper.isValidAvatar("fox"), true);
    assert.equal(helper.isValidAvatar(samplePhotoAvatar("webp")), true);
  });

  it("rejects unsafe or oversized avatar values", () => {
    assert.equal(helper.isCompactPhotoAvatar("javascript:alert(1)"), false);
    assert.equal(helper.isCompactPhotoAvatar("data:text/html;base64,AAAA"), false);
    assert.equal(helper.isCompactPhotoAvatar("data:image/gif;base64," + "A".repeat(80)), false);
    assert.equal(helper.isCompactPhotoAvatar("data:image/webp;base64," + "A".repeat(60000)), false);
    assert.equal(helper.isStoredPhotoAvatar("data:image/webp;base64," + "A".repeat(70000)), false);
    assert.equal(helper.isValidAvatar("Owl"), false);
    assert.equal(helper.isValidAvatar(""), false);
  });

  it("computes a centered square crop with zoom and vertical offset", () => {
    const centered = helper.computeCoverCrop(400, 200, 1, 0.5);
    assert.equal(centered.size, 200);
    assert.equal(centered.sx, 100);
    assert.equal(centered.sy, 0);

    const zoomed = helper.computeCoverCrop(400, 400, 2, 0);
    assert.equal(zoomed.size, 200);
    assert.equal(zoomed.sx, 100);
    assert.equal(zoomed.sy, 0);

    const lowered = helper.computeCoverCrop(200, 400, 1, 1);
    assert.equal(lowered.size, 200);
    assert.equal(lowered.sx, 0);
    assert.equal(lowered.sy, 200);
  });

  it("applies distinct cyborg color grades", () => {
    function pixels() {
      return {
        width: 1,
        height: 1,
        data: new Uint8ClampedArray([120, 110, 100, 255])
      };
    }
    const honey = helper.applyCyborgGrade(pixels(), "honey");
    const neon = helper.applyCyborgGrade(pixels(), "neon");
    const obsidian = helper.applyCyborgGrade(pixels(), "obsidian");
    assert.ok(honey.data[0] > honey.data[2]);
    assert.ok(neon.data[2] > neon.data[0]);
    assert.ok(obsidian.data[0] + obsidian.data[1] + obsidian.data[2] < honey.data[0] + honey.data[1] + honey.data[2]);
    assert.equal(helper.sanitizeStyle("nope"), "honey");
    assert.equal(helper.STYLES[0].id, "honey");
  });

  it("overlays a honeycomb shimmer without changing image size", () => {
    const image = {
      width: 32,
      height: 32,
      data: new Uint8ClampedArray(32 * 32 * 4).fill(40)
    };
    helper.overlayHoneycomb(image, [224, 168, 37], 0.2);
    const changed = Array.from(image.data).some((value, index) => index % 4 !== 3 && value !== 40);
    assert.equal(changed, true);
    assert.equal(image.data.length, 32 * 32 * 4);
  });
});
