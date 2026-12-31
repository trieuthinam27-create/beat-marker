"use strict";

// Optional developer checks. The app itself runs directly in the browser.
const test = require("node:test");
const assert = require("node:assert/strict");
const { milliseconds, timestamp, insert, csv } = require("./core.js");

test("round once to the nearest millisecond", () => {
  assert.equal(milliseconds(1.2344), 1234);
  assert.equal(milliseconds(1.2346), 1235);
  assert.equal(timestamp(milliseconds(59.9997)), "00:01:00.000");
});

test("format zero, hour rollover and long tracks", () => {
  assert.equal(timestamp(0), "00:00:00.000");
  assert.equal(timestamp(3599999), "00:59:59.999");
  assert.equal(timestamp(3600000), "01:00:00.000");
  assert.equal(timestamp(360000008), "100:00:00.008");
});

test("reject invalid playback positions", () => {
  for (const value of [NaN, Infinity, -1, null]) {
    assert.throws(() => milliseconds(value), RangeError);
  }
});

test("seek backwards and insert in chronological order", () => {
  const times = [];
  assert.equal(insert(times, 9001), 0);
  assert.equal(insert(times, 0), 0);
  assert.equal(insert(times, 250), 1);
  assert.equal(insert(times, 10000), 3);
  assert.deepEqual(times, [0, 250, 9001, 10000]);
});

test("ignore duplicate milliseconds at any index", () => {
  const times = [0, 45, 100];
  for (const ms of [0, 45, 100]) assert.equal(insert(times, ms), -1);
  assert.deepEqual(times, [0, 45, 100]);
});

test("export decimal seconds, timecodes and CRLF without metadata", () => {
  assert.equal(csv([]), "index,time_seconds,timecode\r\n");
  assert.equal(csv([0, 314, 61050]),
    "index,time_seconds,timecode\r\n1,0.000,00:00:00.000\r\n" +
    "2,0.314,00:00:00.314\r\n3,61.050,00:01:01.050\r\n");
});
