import test from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { safeConcat, SAFE_OFFSET } from "../index.mjs";

test("empty list returns an empty Buffer", () => {
  const out = safeConcat([]);
  assert.equal(out.length, 0);
  assert.equal(Buffer.isBuffer(out), true);
});

test("matches Buffer.concat for two small buffers", () => {
  const a = Buffer.from([1, 2]);
  const b = Buffer.from([3, 4]);
  assert.deepEqual(safeConcat([a, b]), Buffer.concat([a, b]));
});

test("matches Buffer.concat for many buffers", () => {
  const list = Array.from({ length: 32 }, (_, i) => Buffer.from([i, i + 1, i + 2]));
  assert.deepEqual(safeConcat(list), Buffer.concat(list));
});

test("accepts a totalLength larger than the payload and zero-pads", () => {
  const list = [Buffer.from([1, 2, 3])];
  assert.deepEqual(safeConcat(list, 6), Buffer.concat(list, 6));
});

test("accepts a totalLength smaller than the payload and truncates", () => {
  const list = [Buffer.from([1, 2, 3, 4])];
  assert.deepEqual(safeConcat(list, 2), Buffer.concat(list, 2));
});

test("accepts Uint8Array views as input", () => {
  const view = new Uint8Array([9, 8, 7]);
  assert.deepEqual(safeConcat([view]), Buffer.from([9, 8, 7]));
});

test("keeps every byte when a copy crosses the boundary", () => {
  // A tiny boundary stands in for 2^32: the same slicing path runs, in milliseconds.
  const boundary = 8;
  const first = Buffer.alloc(boundary - 1, 0xaa);
  const second = Buffer.from([0x01, 0x02, 0x03, 0x04]);
  const out = safeConcat([first, second], undefined, boundary);

  assert.equal(out.length, boundary - 1 + second.length);
  assert.equal(out[boundary - 2], 0xaa);
  assert.equal(out[boundary - 1], 0x01, "the byte at the boundary must not be skipped");
  assert.equal(out[boundary], 0x02);
  assert.equal(out[out.length - 1], 0x04);
});

test("slices one oversized buffer across several boundaries", () => {
  const payload = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(safeConcat([payload], undefined, 4), payload);
});

test("truncation respects the boundary path too", () => {
  const payload = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(safeConcat([payload], 5, 3), Buffer.from([1, 2, 3, 4, 5]));
});

test("SAFE_OFFSET is 2^32", () => {
  assert.equal(SAFE_OFFSET, 4294967296);
});

test("result matches Buffer.concat when the boundary is never reached", () => {
  const list = [Buffer.from("hello "), Buffer.from("world")];
  assert.equal(safeConcat(list, undefined, 1024).toString(), "hello world");
});

test("rejects a non-array argument", () => {
  assert.throws(() => safeConcat(Buffer.from([1])), TypeError);
  assert.throws(() => safeConcat("abc"), TypeError);
});

test("rejects a non-buffer element", () => {
  assert.throws(() => safeConcat([Buffer.from([1]), "x"]), TypeError);
  assert.throws(() => safeConcat([Buffer.from([1]), null]), TypeError);
});

test("rejects a negative or fractional totalLength", () => {
  assert.throws(() => safeConcat([Buffer.from([1])], -1), RangeError);
  assert.throws(() => safeConcat([Buffer.from([1])], 1.5), RangeError);
});

test("rejects a non-positive safeOffset", () => {
  assert.throws(() => safeConcat([Buffer.from([1])], undefined, 0), RangeError);
  assert.throws(() => safeConcat([Buffer.from([1])], undefined, -4), RangeError);
});

test("concatenates 64 MiB of data correctly", () => {
  const half = 32 * 1024 * 1024;
  const a = Buffer.alloc(half, 0x11);
  const b = Buffer.alloc(half, 0x22);
  const out = safeConcat([a, b]);
  assert.equal(out.length, half * 2);
  assert.equal(out[0], 0x11);
  assert.equal(out[half - 1], 0x11);
  assert.equal(out[half], 0x22);
  assert.equal(out[half * 2 - 1], 0x22);
});
