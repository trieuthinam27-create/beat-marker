"use strict";

// Keep a single, integer millisecond time base for display, sorting and export.
const BeatCore = (() => {
  function milliseconds(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError("Invalid time");
    return Math.round(seconds * 1000);
  }

  function timestamp(ms) {
    const two = n => String(n).padStart(2, "0");
    return [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60,
      Math.floor(ms / 1000) % 60].map(two).join(":") + "." + String(ms % 1000).padStart(3, "0");
  }

  function insert(times, ms) {
    let low = 0, high = times.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (times[mid] < ms) low = mid + 1;
      else high = mid;
    }
    if (times[low] === ms) return -1;
    times.splice(low, 0, ms);
    return low;
  }

  function csv(times) {
    return "index,time_seconds,timecode\r\n" + times.map((ms, i) =>
      [i + 1, (ms / 1000).toFixed(3), timestamp(ms)].join(",") + "\r\n").join("");
  }

  return { milliseconds, timestamp, insert, csv };
})();

if (typeof module !== "undefined") module.exports = BeatCore;
