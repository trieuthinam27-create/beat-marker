"use strict";

const $ = id => document.getElementById(id);
const { milliseconds, timestamp, insert, csv } = BeatCore;
const words = {
  zh: {
    privacy: "仅在本机处理", title: "节拍标记", choose: "选择音频", change: "更换音频",
    noFile: "未选择音频 · 支持 MP3、WAV 等格式", mark: "标记节拍", play: "播放", pause: "暂停",
    seek: "播放位置", list: "标记列表", export: "导出 CSV", keys: "启用快捷键",
    save: "关闭页面后标记会丢失，请及时导出。", time: "时间码", gap: "间隔（秒）", remove: "删除",
    empty: "还没有标记。播放时按“标记节拍”，或暂停后精确打点。",
    start: "选择本地音频开始，文件不会上传。", ready: "拖动时间轴定位，点击时间码可回听。",
    jump: "跳转到", added: "已标记", removed: "已删除", duplicate: "该位置已有标记",
    loading: "正在读取音频…", confirm: "更换音频会清空当前标记。确认已保存所需的 CSV 并继续吗？",
    invalid: "无法读取音频，请检查文件是否损坏或尝试其他格式（如 PCM WAV）。",
    blank: "文件为空，请重新选择。", failed: "播放失败，请重试或选择其他音频。",
    download: "已请求下载 CSV，请检查浏览器的下载记录。", exportError: "导出失败，请检查浏览器的下载设置。"
  },
  en: {
    privacy: "Local processing only", title: "Beat markers", choose: "Choose audio", change: "Change audio",
    noFile: "No audio selected · MP3, WAV and more", mark: "Mark beat", play: "Play", pause: "Pause",
    seek: "Playback position", list: "Markers", export: "Export CSV", keys: "Enable shortcuts",
    save: "Export before closing. Markers are kept in memory only.", time: "Timecode", gap: "Gap (s)", remove: "Delete",
    empty: "No markers yet. Select Mark beat during playback or pause to fine-tune the timing.",
    start: "Choose a local audio file to start. Nothing is uploaded.", ready: "Drag to seek. Select a timecode to revisit a marker.",
    jump: "Seek to", added: "Marked", removed: "Deleted", duplicate: "Already marked",
    loading: "Reading audio…", confirm: "Changing audio clears all current markers. Have you saved any CSV you need and want to continue?",
    invalid: "Cannot read this audio. Check the file or try a different format such as PCM WAV.",
    blank: "The file is empty. Choose another one.", failed: "Playback failed. Retry or choose another file.",
    download: "CSV download requested. Check your browser’s downloads.", exportError: "Export failed. Check your download settings."
  }
};

let lang = "zh";
let audio = null, filename = "", peaks = null, loading = false;
let message = "start", detail = "", error = "", frame = 0;
const times = [];
const t = key => words[lang][key];
const usable = () => audio && !audio.error && !loading;

function announce(key, value = "") {
  message = key;
  detail = value;
  $("status").textContent = t(key) + (value ? " " + value : "");
}

function warn(key) {
  error = key;
  $("error").textContent = key ? t(key) : "";
}

function buttons() {
  $("choose").disabled = loading;
  $("chooseText").textContent = t(audio ? "change" : "choose");
  $("play").disabled = $("mark").disabled = $("seek").disabled = !usable();
  const playing = audio && !audio.paused;
  $("playText").textContent = t(playing ? "pause" : "play");
  $("playGlyph").setAttribute("href", playing ? "#pauseIcon" : "#playIcon");
}

function translate() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = "Beat Marker · " + t("title");
  $("language").textContent = lang === "zh" ? "English" : "中文";
  $("language").lang = lang === "zh" ? "en" : "zh-CN";
  document.querySelectorAll("[data-t]").forEach(el => el.textContent = t(el.dataset.t));
  $("filename").textContent = filename || t("noFile");
  $("filename").title = filename;
  $("seek").setAttribute("aria-label", t("seek"));
  announce(message, detail);
  warn(error);
  buttons();
  updateRows(0);
}

$("language").onclick = () => {
  lang = lang === "zh" ? "en" : "zh";
  translate();
};

// Draw an overview from local audio, never a generated placeholder waveform.
// Decoding is optional; long files can still use the regular media timeline.
async function overview(file, source) {
  if (file.size > 24 * 1024 * 1024 || source.duration > 300 || !window.OfflineAudioContext) return;
  try {
    const context = new OfflineAudioContext(1, 1, 11025);
    const data = await context.decodeAudioData(await file.arrayBuffer());
    if (source !== audio) return;
    const bins = new Float32Array(1800);
    for (let c = 0; c < data.numberOfChannels; c++) {
      const channel = data.getChannelData(c);
      for (let i = 0; i < channel.length; i++) {
        const bin = Math.floor(i * bins.length / channel.length);
        bins[bin] = Math.max(bins[bin], Math.abs(channel[i]));
      }
    }
    peaks = bins;
    draw();
  } catch {
    // A browser may play a format it cannot decode with Web Audio.
  }
}

function draw() {
  const canvas = $("track"), ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.clientWidth, h = canvas.clientHeight, scale = window.devicePixelRatio || 1;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const length = Number($("seek").max);
  const cursor = Number($("seek").value) / length * (w - 2);
  ctx.fillStyle = "#e7e5ff";
  ctx.fillRect(0, 0, cursor, h);
  ctx.fillStyle = "#c5c7df";
  ctx.fillRect(0, h / 2, w, 2);
  for (let x = 0; x < w; x += 4) {
    let height = 2;
    if (peaks) {
      for (let i = Math.floor(x / w * peaks.length); i < Math.min(peaks.length, (x + 4) / w * peaks.length); i++) {
        height = Math.max(height, peaks[i] * (h - 20));
      }
    } else if (x % 16 === 0) height = x % 80 === 0 ? 18 : 9;
    ctx.fillStyle = x < cursor ? "#6856db" : "#b1b5d4";
    ctx.fillRect(x, (h - height) / 2, 2.5, height);
  }
  ctx.fillStyle = "#bc4b14";
  for (const ms of times) {
    const x = ms / length * (w - 2);
    ctx.fillRect(x, 0, 2, h);
    ctx.fillRect(x - 3, 0, 8, 7);
  }
  ctx.fillStyle = "#201952";
  ctx.fillRect(cursor, 0, 2, h);
}

function synchronize() {
  cancelAnimationFrame(frame);
  const ms = audio ? milliseconds(audio.currentTime) : 0;
  const value = timestamp(ms);
  $("time").textContent = value.slice(0, -4);
  $("ms").textContent = value.slice(-4);
  $("seek").value = ms;
  $("seek").setAttribute("aria-valuetext", value);
  draw();
  if (audio && !audio.paused && !audio.ended && !audio.error) frame = requestAnimationFrame(synchronize);
}

function seek(ms) {
  if (!usable()) return;
  audio.currentTime = Math.min(audio.duration, Math.max(0, ms / 1000));
  synchronize();
}

$("seek").oninput = () => seek(Number($("seek").value));
$("seek").onkeydown = event => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  const step = event.shiftKey ? 1000 : 10;
  seek(Number($("seek").value) + (event.key === "ArrowLeft" ? -step : step));
};
window.addEventListener("resize", draw);

function release(source) {
  source.onplay = source.onpause = source.onended = source.onerror = source.onseeked = null;
  source.pause();
  URL.revokeObjectURL(source.src);
  source.removeAttribute("src");
  source.load();
}

function loadMedia(source, file) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(false), 20000);
    function finish(ok) {
      clearTimeout(timer);
      source.onloadeddata = source.onerror = null;
      if (ok) resolve();
      else reject(new Error("Cannot load media"));
    }
    source.onerror = () => finish(false);
    source.onloadeddata = () => finish(Number.isFinite(source.duration) && source.duration >= 0.001);
    source.preload = "auto";
    source.src = URL.createObjectURL(file);
  });
}

$("choose").onclick = () => $("file").click();
$("file").onchange = async () => {
  const file = $("file").files[0];
  $("file").value = "";
  if (!file || loading) return;
  if (!file.size) return warn("blank");
  if (file.type.startsWith("video/")) return warn("invalid");
  if (times.length && !window.confirm(t("confirm"))) return;
  audio?.pause();
  loading = true;
  buttons();
  announce("loading");
  warn("");
  // Validate the replacement before releasing the current track or its markers.
  const candidate = new Audio();
  try {
    await loadMedia(candidate, file);
  } catch {
    release(candidate);
    loading = false;
    buttons();
    announce(audio ? "ready" : "start");
    warn("invalid");
    return;
  }
  if (audio) release(audio);
  audio = candidate;
  filename = file.name;
  loading = false;
  peaks = null;
  times.length = 0;
  $("rows").replaceChildren();
  const duration = milliseconds(audio.duration);
  $("seek").max = duration;
  $("duration").textContent = timestamp(duration);
  audio.onplay = audio.onpause = audio.onended = () => { buttons(); synchronize(); };
  audio.onseeked = synchronize;
  audio.onerror = () => { warn("failed"); buttons(); updateRows(0); };
  announce("ready");
  translate();
  synchronize();
  $("play").focus({preventScroll: true});
  overview(file, audio);
};

$("play").onclick = async () => {
  if (!usable()) return;
  const current = audio;
  warn("");
  if (!current.paused) return current.pause();
  try {
    await current.play();
  } catch (err) {
    if (audio === current && err.name !== "AbortError") warn("failed");
  }
};

function makeRow(ms, index) {
  const row = $("rows").insertRow(index);
  row.insertCell();
  const link = document.createElement("button");
  link.className = "jump";
  link.textContent = timestamp(ms);
  link.onclick = () => seek(ms);
  row.insertCell().append(link);
  row.insertCell();
  const remove = document.createElement("button");
  remove.className = "delete";
  remove.innerHTML = '<svg aria-hidden="true"><use href="#trash"/></svg>';
  remove.onclick = () => {
    const i = row.sectionRowIndex;
    times.splice(i, 1);
    row.remove();
    updateRows(i);
    announce("removed", timestamp(ms));
    const next = $("rows").rows[Math.min(i, times.length - 1)];
    (next?.querySelector(".delete") || ($("mark").disabled ? $("choose") : $("mark"))).focus();
  };
  row.insertCell().append(remove);
  return row;
}

function updateRows(start) {
  $("count").textContent = times.length;
  $("empty").hidden = !!times.length;
  $("scroll").hidden = !times.length;
  $("export").disabled = !times.length;
  for (let i = start; i < times.length; i++) {
    const row = $("rows").rows[i];
    const code = timestamp(times[i]);
    row.cells[0].textContent = i + 1;
    row.cells[2].textContent = i ? ((times[i] - times[i - 1]) / 1000).toFixed(3) : "—";
    const jump = row.querySelector(".jump"), remove = row.querySelector(".delete");
    jump.disabled = !usable();
    jump.setAttribute("aria-label", t("jump") + " " + code);
    remove.setAttribute("aria-label", t("remove") + " " + code);
    remove.title = t("remove") + " " + code;
  }
  draw();
}

$("mark").onclick = () => {
  if (!usable()) return;
  const ms = milliseconds(audio.currentTime);
  const i = insert(times, ms);
  if (i < 0) return announce("duplicate", timestamp(ms));
  const row = makeRow(ms, i);
  updateRows(i);
  const list = $("scroll");
  const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
  if (top < row.parentNode.parentNode.tHead.offsetHeight || top + row.offsetHeight > list.clientHeight) {
    list.scrollTop += top - list.clientHeight / 2;
  }
  announce("added", timestamp(ms));
};

$("export").onclick = () => {
  if (!times.length) return;
  try {
    const blob = new Blob([csv(times)], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = (filename.replace(/\.[^.]+$/, "") || "audio") + "-markers.csv";
    document.body.append(link);
    try {
      link.click();
      announce("download");
    } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  } catch {
    warn("exportError");
  }
};

function shortcuts() {
  for (const [id, key] of [["play", "P"], ["mark", "M"]]) {
    $(id).querySelector("kbd").hidden = !$("keys").checked;
    if ($("keys").checked) $(id).setAttribute("aria-keyshortcuts", key);
    else $(id).removeAttribute("aria-keyshortcuts");
  }
}
$("keys").onchange = shortcuts;
document.addEventListener("keydown", event => {
  if (!usable() || !$("keys").checked || event.defaultPrevented || event.repeat ||
      event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
      event.target.isContentEditable || event.target.matches("textarea,select,input[type=text]")) return;
  const key = event.key.toLowerCase();
  if (key === "m" || key === "p") {
    event.preventDefault();
    $(key === "m" ? "mark" : "play").click();
  }
});

translate();
shortcuts();
synchronize();
