// Run with: npm test  (node --test, type-stripped — no test-runner dependency).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  containedContentBox,
  normalizeTap,
  normToOverlay,
  normToIntrinsic,
  formatAnchorTime,
} from "../src/athlete/geometry.ts";

test("normalizeTap maps the centre of a letterboxed 16:9 video to (0.5,0.5)", () => {
  // 400x400 element, 1920x1080 video → letterboxed top/bottom (dispH=225, offY=87.5).
  const p = normalizeTap({ width: 400, height: 400 }, 1920, 1080, 200, 200);
  assert.ok(p);
  assert.ok(Math.abs(p.x - 0.5) < 1e-9);
  assert.ok(Math.abs(p.y - 0.5) < 1e-9);
});

test("normalizeTap rejects a tap on the top/bottom letterbox bar", () => {
  // Same geometry: y=10 is above the image (offY=87.5) → null.
  assert.equal(normalizeTap({ width: 400, height: 400 }, 1920, 1080, 200, 10), null);
  assert.equal(normalizeTap({ width: 400, height: 400 }, 1920, 1080, 200, 390), null);
});

test("normalizeTap rejects a tap on the pillarbox bar for a portrait video", () => {
  // 400x400 element, 1080x1920 portrait video → side bars (dispW=225, offX=87.5).
  assert.equal(normalizeTap({ width: 400, height: 400 }, 1080, 1920, 10, 200), null);
  const centre = normalizeTap({ width: 400, height: 400 }, 1080, 1920, 200, 200);
  assert.ok(centre);
  assert.ok(Math.abs(centre.x - 0.5) < 1e-9);
  assert.ok(Math.abs(centre.y - 0.5) < 1e-9);
});

test("normalized coords are CSS-size-independent (same anchor at any width)", () => {
  // Exact 16:9 elements (no letterbox) at two sizes → identical normalized point.
  const small = normalizeTap({ width: 320, height: 180 }, 1920, 1080, 240, 45);
  const large = normalizeTap({ width: 1280, height: 720 }, 1920, 1080, 960, 180);
  assert.ok(small && large);
  assert.ok(Math.abs(small.x - large.x) < 1e-9);
  assert.ok(Math.abs(small.y - large.y) < 1e-9);
  assert.ok(Math.abs(small.x - 0.75) < 1e-9);
  assert.ok(Math.abs(small.y - 0.25) < 1e-9);
});

test("normToOverlay round-trips a normalized point back onto the image pixel", () => {
  const rect = { width: 400, height: 400 };
  const pt = { x: 0.5, y: 0.5 };
  const o = normToOverlay(pt, rect, 1920, 1080);
  assert.ok(o);
  // centre of a top/bottom-letterboxed image: x=200, y=offY+dispH/2 = 87.5+112.5 = 200.
  assert.ok(Math.abs(o.left - 200) < 1e-9);
  assert.ok(Math.abs(o.top - 200) < 1e-9);
});

test("normToIntrinsic scales to intrinsic pixels and clamps out-of-range input", () => {
  assert.deepEqual(normToIntrinsic({ x: 0.5, y: 0.25 }, 1920, 1080), { x: 960, y: 270 });
  // clamp guards floating-point drift beyond the image.
  assert.deepEqual(normToIntrinsic({ x: 1.4, y: -0.2 }, 1000, 500), { x: 1000, y: 0 });
});

test("containedContentBox returns null for non-positive dimensions", () => {
  assert.equal(containedContentBox({ width: 0, height: 100 }, 1920, 1080), null);
  assert.equal(containedContentBox({ width: 100, height: 100 }, 0, 1080), null);
  assert.equal(containedContentBox({ width: 100, height: 100 }, 1920, Number.NaN), null);
});

test("formatAnchorTime renders m:ss", () => {
  assert.equal(formatAnchorTime(12), "0:12");
  assert.equal(formatAnchorTime(72.9), "1:12");
  assert.equal(formatAnchorTime(0), "0:00");
  assert.equal(formatAnchorTime(-5), "0:00");
});
