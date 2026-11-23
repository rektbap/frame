// Run with: npm test  (node --test, type-stripped — no test-runner dependency).
// Lives outside src/ so tsc (include: ["src"]) doesn't need allowImportingTsExtensions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isVideoFile, videoExtOf, titleFromName } from "../src/video.ts";

test("isVideoFile accepts anything with a video/* MIME type", () => {
  assert.ok(isVideoFile({ name: "roll.mp4", mimeType: "video/mp4" }));
  assert.ok(isVideoFile({ name: "clip.weird", mimeType: "video/quicktime" }));
  assert.ok(isVideoFile({ name: null, mimeType: "video/webm" }));
});

test("isVideoFile accepts an empty MIME type by video extension (phone gallery)", () => {
  // The whole point of the shared rule: iOS galleries can report "" MIME.
  assert.ok(isVideoFile({ name: "IMG_0421.MOV", mimeType: "" }));
  assert.ok(isVideoFile({ name: "roll.mp4", mimeType: null }));
  assert.ok(isVideoFile({ name: "a.3gp", mimeType: "" }));
});

test("isVideoFile rejects non-videos and empty-MIME non-video extensions", () => {
  assert.ok(!isVideoFile({ name: "notes.pdf", mimeType: "application/pdf" }));
  assert.ok(!isVideoFile({ name: "photo.jpg", mimeType: "image/jpeg" }));
  assert.ok(!isVideoFile({ name: "notes.pdf", mimeType: "" }));
  assert.ok(!isVideoFile({ name: "", mimeType: "" }));
});

test("videoExtOf prefers the filename extension, lowercased", () => {
  assert.equal(videoExtOf({ name: "IMG_0421.MOV", mimeType: "" }), "mov");
  assert.equal(videoExtOf({ name: "a.b.MP4", mimeType: "video/mp4" }), "mp4");
  assert.equal(videoExtOf({ name: "clip.webm", mimeType: "" }), "webm");
});

test("videoExtOf falls back to the MIME subtype when the name has no extension", () => {
  assert.equal(videoExtOf({ name: "roll", mimeType: "video/mp4" }), "mp4");
  assert.equal(videoExtOf({ name: null, mimeType: "video/quicktime" }), "mov");
  assert.equal(videoExtOf({ name: "", mimeType: "video/webm" }), "webm");
});

test("videoExtOf defaults to mp4 when nothing is derivable", () => {
  assert.equal(videoExtOf({ name: null, mimeType: null }), "mp4");
  assert.equal(videoExtOf({ name: "trailing.", mimeType: "" }), "mp4");
  // An absurdly long "extension" is not treated as one.
  assert.equal(videoExtOf({ name: "x.superlongextension", mimeType: "" }), "mp4");
});

test("titleFromName strips the extension and clamps to 200 chars", () => {
  assert.equal(titleFromName("IMG_0421.MOV"), "IMG_0421");
  assert.equal(titleFromName("my roll.final.mp4"), "my roll.final");
  assert.equal(titleFromName("noext"), "noext");
  assert.equal(titleFromName(`${"a".repeat(250)}.mp4`).length, 200);
});
