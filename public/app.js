const $ = (id) => document.getElementById(id);

const setStatus = (el, text, kind = "") => {
  el.textContent = text;
  el.className = `status${kind ? ` ${kind}` : ""}`;
};

const switchTab = (name) => {
  for (const tab of ["tts", "stt"]) {
    const active = tab === name;
    $(`tab-${tab}`).classList.toggle("active", active);
    $(`tab-${tab}`).setAttribute("aria-selected", String(active));
    const panel = $(`panel-${tab}`);
    panel.classList.toggle("active", active);
    panel.hidden = !active;
  }
};

$("tab-tts").addEventListener("click", () => switchTab("tts"));
$("tab-stt").addEventListener("click", () => switchTab("stt"));

// ---------- Text to Speech ----------

const voiceSelect = $("tts-voice");
const genderSelect = $("tts-gender");
const engineSelect = $("tts-engine");
const ttsStatus = $("tts-status");
let allVoices = [];
let activeEngine = "edge";
let languageNames;
try {
  languageNames = new Intl.DisplayNames(["en"], { type: "language" });
} catch {
  languageNames = null;
}
const languageName = (locale) => {
  try {
    const base = locale.split("-")[0];
    return languageNames?.of(base) || base;
  } catch {
    return locale;
  }
};
const shortVoiceName = (name) =>
  name.replace(/^[a-z]{2,3}-[A-Za-z]{2,4}-/, "").replace(/Neural$/, "");

function renderVoices() {
  const keep = voiceSelect.value || "auto";
  const gender = genderSelect.value;
  voiceSelect.innerHTML = "";
  const autoOption = document.createElement("option");
  autoOption.value = "auto";
  autoOption.textContent = "Auto detect language from text";
  voiceSelect.append(autoOption);
  const groups = new Map();
  for (const voice of allVoices) {
    if (gender && gender !== "any" && voice.gender.toLowerCase() !== gender) continue;
    if (!groups.has(voice.locale)) groups.set(voice.locale, []);
    groups.get(voice.locale).push(voice);
  }
  const locales = [...groups.keys()].sort((a, b) =>
    languageName(a).localeCompare(languageName(b)),
  );
  for (const locale of locales) {
    const group = document.createElement("optgroup");
    group.label = locale === "multi" ? "Gemini voices (all languages)" : `${languageName(locale)} (${locale})`;
    for (const voice of groups.get(locale)) {
      const option = document.createElement("option");
      option.value = voice.name;
      if (voice.locale === "multi") {
        option.textContent = voice.label;
      } else {
        const shortName = voice.name.replace(/^[a-z]{2,3}-[A-Za-z]{2,4}-/, "").replace(/Neural$/, "");
        option.textContent = `${shortName} — ${voice.gender.toLowerCase()}`;
      }
      group.append(option);
    }
    voiceSelect.append(group);
  }
  const exists = [...voiceSelect.options].some((option) => option.value === keep);
  voiceSelect.value = exists ? keep : "auto";
}

async function loadVoices() {
  renderVoices();
  try {
    const response = await fetch(`/api/voices?engine=${encodeURIComponent(engineSelect.value)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load voices");
    activeEngine = data.engine || "edge";
    allVoices = data.voices;
    renderVoices();
    const engineLabel = activeEngine === "gemini" ? "Gemini" : "Edge";
    setStatus(ttsStatus, `${data.count} ${engineLabel} voices ready`, "ok");
  } catch (error) {
    setStatus(ttsStatus, `Voice list failed: ${error.message}`, "err");
  }
}

engineSelect.addEventListener("change", async () => {
  allVoices = [];
  renderVoices();
  await loadVoices();
  detectVoiceForText();
});

const ttsDetect = $("tts-detect");
let detectTimer;
let detectSeq = 0;
async function detectVoiceForText() {
  if (voiceSelect.value !== "auto") {
    ttsDetect.textContent = "";
    return;
  }
  const text = $("tts-text").value.trim();
  if (!text) {
    ttsDetect.textContent = "";
    return;
  }
  const seq = ++detectSeq;
  try {
    const response = await fetch("/api/detect", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, gender: genderSelect.value, engine: engineSelect.value }),
    });
    const data = await response.json().catch(() => ({}));
    if (seq !== detectSeq) return;
    if (!response.ok || !data.voice) {
      ttsDetect.textContent = "";
      return;
    }
    const short = data.voice.replace(/^[a-z]{2,3}-[A-Za-z]{2,4}-/, "").replace(/Neural$/, "");
    ttsDetect.textContent = `Detected: ${languageName(data.language)} (${data.language}) — ${short}`;
  } catch {
    if (seq === detectSeq) ttsDetect.textContent = "";
  }
}
const scheduleDetect = () => {
  clearTimeout(detectTimer);
  detectTimer = setTimeout(detectVoiceForText, 350);
};
const ttsCount = $("tts-count");
const updateCount = () => {
  ttsCount.textContent = $("tts-text").value.length;
};
const ttsText = $("tts-text");
$("tts-text").addEventListener("input", () => {
  updateCount();
  scheduleDetect();
});

// Insert a tag chip at the cursor.
$("tag-list").addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;
  const tag = `[${chip.dataset.tag}] `;
  const start = ttsText.selectionStart ?? ttsText.value.length;
  const end = ttsText.selectionEnd ?? start;
  ttsText.value = ttsText.value.slice(0, start) + tag + ttsText.value.slice(end);
  const cursor = start + tag.length;
  ttsText.focus();
  ttsText.setSelectionRange(cursor, cursor);
  updateCount();
  scheduleDetect();
});

// Sample scripts.
const SAMPLES = {
  hello:
    "[happy] Hello! Welcome to Vani Studio. This is a free voice test with real emotion tags. [short pause] Type your own script and press Generate MP3.",
  hindi:
    "[thoughtful] करण ने सुबह नेमप्लेट साफ कर दी। [short pause] लेकिन शाम तक उस पर फिर उसका नाम लिखा था। [whisper] फोन पर सिर्फ एक वाक्य सुनाई दिया— 'अब घर तुम्हें पहचान चुका है।' [surprised] करण ने मुख्य दरवाज़ा खोला, तो बाहर वही कमरा था।",
  dialogue:
    "[excited] 'You made it!' [laughs] 'I told you I would.' [thoughtful] 'But who opened the door for you?' [short pause] [whisper] 'Nobody. It was open.'",
};
for (const button of document.querySelectorAll(".sample")) {
  button.addEventListener("click", () => {
    ttsText.value = SAMPLES[button.dataset.sample] || "";
    ttsText.focus();
    updateCount();
    detectVoiceForText();
    setStatus(ttsStatus, `Loaded sample: ${button.textContent}`, "ok");
  });
}

// Engine badge from /api/health and hide STT on Vercel.
(async () => {
  try {
    const response = await fetch("/api/health");
    const data = await response.json();
    const badge = $("engine-badge");
    const text = $("engine-badge-text");
    if (data.gemini) {
      text.textContent = "Gemini ready · free tier";
      badge.classList.add("ready");
    } else {
      text.textContent = "Edge fallback · no key";
      badge.classList.add("fallback");
    }
    // Hide STT tab on Vercel (Whisper model too large for cloud)
    if (data.platform === "vercel") {
      $("tab-stt").classList.add("hidden");
      $("tab-stt").setAttribute("aria-disabled", "true");
      $("stt-run").disabled = true;
      $("stt-status").textContent = "STT runs only locally (npm start)";
    }
  } catch {
    $("engine-badge-text").textContent = "Engine status unknown";
  }
})();

// Waveform bars for the player.
const wave = $("tts-wave");
const barCount = 42;
for (let i = 0; i < barCount; i++) {
  const bar = document.createElement("i");
  const height = 22 + Math.round(Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37)) * 70);
  bar.style.height = `${height}%`;
  bar.style.animationDelay = `${(i % 9) * -0.12}s`;
  wave.append(bar);
}
const audioEl = $("tts-audio");
audioEl.addEventListener("play", () => wave.classList.add("playing"));
audioEl.addEventListener("pause", () => wave.classList.remove("playing"));
audioEl.addEventListener("ended", () => wave.classList.remove("playing"));

// Ctrl + Enter generates speech.
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "Enter" && !$("panel-tts").hidden) {
    event.preventDefault();
    if (!$("tts-run").disabled) $("tts-run").click();
  }
});
voiceSelect.addEventListener("change", detectVoiceForText);
genderSelect.addEventListener("change", () => {
  renderVoices();
  detectVoiceForText();
});

const rateInput = $("tts-rate");
const pitchInput = $("tts-pitch");
const updateRateLabel = () => {
  $("tts-rate-label").textContent = `${rateInput.value > 0 ? "+" : ""}${rateInput.value}%`;
};
const updatePitchLabel = () => {
  $("tts-pitch-label").textContent = `${pitchInput.value > 0 ? "+" : ""}${pitchInput.value}Hz`;
};
rateInput.addEventListener("input", updateRateLabel);
pitchInput.addEventListener("input", updatePitchLabel);
updateRateLabel();
updatePitchLabel();

// Tag btn.
$("tts-tag-btn").addEventListener("click", async () => {
  const text = $("tts-text").value.trim();
  if (!text) {
    setStatus(ttsStatus, "Type some text first.", "err");
    return;
  }
  const button = $("tts-tag-btn");
  button.disabled = true;
  setStatus(ttsStatus, "Adding expression tags...");
  try {
    const response = await fetch("/api/tag", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    $("tts-text").value = data.tagged || text;
    updateCount();
    const tags = data.tags || [];
    setStatus(
      ttsStatus,
      tags.length ? `Added tags: ${tags.join(", ")`} : "No expression tags found.",
      tags.length ? "ok" : "",
    );
  } catch (error) {
    setStatus(ttsStatus, `Auto tag failed: ${error.message}`, "err");
  } finally {
    button.disabled = false;
  }
});

// Recent takes for this session.
let takeSeq = 0;
const takes = [];
const takesList = $("tts-takes");
const takesClear = $("takes-clear");
const takesEmpty = $("takes-empty");

function renderTakes() {
  takesList.replaceChildren();
  takesClear.hidden = takes.length === 0;
  if (!takes.length) {
    takesList.append(takesEmpty);
    return;
  }
  for (const take of takes) {
    const item = document.createElement("article");
    item.className = "take";
    item.dataset.id = String(take.id);

    const head = document.createElement("div");
    head.className = "take-head";
    const title = document.createElement("strong");
    title.textContent = `Take ${take.id}`;
    const time = document.createElement("span");
    time.className = "take-time";
    time.textContent = take.time;
    head.append(title, time);

    const meta = document.createElement("p");
    meta.className = "take-meta";
    const engineLabel = take.engine === "gemini" ? "Gemini" : "Edge";
    const voiceLabel = take.voice ? shortVoiceName(take.voice) : "Auto voice";
    const langLabel = take.autoVoice && take.language ? ` · ${languageName(take.language)} voice` : "";
    meta.textContent = `${voiceLabel}${langLabel} · ${engineLabel} · ${Math.round(take.size / 1024)} KB`;
    if (take.tags) meta.title = `Tags: ${take.tags.split(",").join(", ")}`;

    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "metadata";
    audio.src = take.url;

    const actions = document.createElement("div");
    actions.className = "take-actions";
    const dl = document.createElement("a");
    dl.className = "button small";
    dl.href = take.url;
    dl.download = `vani-${take.voice ? shortVoiceName(take.voice) : "voice"}-take-${take.id}.mp3`;
    dl.textContent = "Download";
    const del = document.createElement("button");
    del.type = "button";
    del.className = "button small danger";
    del.dataset.action = "delete";
    del.dataset.id = String(take.id);
    del.textContent = "Delete";
    actions.append(dl, del);

    item.append(head, meta, audio, actions);
    takesList.append(item);
  }
}

function resetPlayerIfPlaying(url) {
  if (audioEl.getAttribute("src") !== url) return;
  audioEl.pause();
  audioEl.removeAttribute("src");
  audioEl.load();
  $("tts-download").removeAttribute("href");
  $("tts-result").classList.add("hidden");
  wave.classList.remove("playing");
}

takesList.addEventListener("click", (event) => {
  const button = event.target.closest('[data-action="delete"]');
  if (!button) return;
  const index = takes.findIndex((take) => take.id === Number(button.dataset.id));
  if (index === -1) return;
  const [take] = takes.splice(index, 1);
  resetPlayerIfPlaying(take.url);
  URL.revokeObjectURL(take.url);
  renderTakes();
});

takesClear.addEventListener("click", () => {
  for (const take of takes) {
    resetPlayerIfPlaying(take.url);
    URL.revokeObjectURL(take.url);
  }
  takes.length = 0;
  renderTakes();
});

$("tts-run").addEventListener("click", async () => {
  const text = $("tts-text").value.trim();
  if (!text) {
    setStatus(ttsStatus, "Type some text first.", "err");
    return;
  }
  const button = $("tts-run");
  button.disabled = true;
  setStatus(ttsStatus, "Generating MP3...");
  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text,
        engine: engineSelect.value,
        voice: voiceSelect.value,
        gender: genderSelect.value,
        rate: `${rateInput.value}%`,
        pitch: `${pitchInput.value}Hz`,
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Request failed (${response.status})`);
    }
    const usedVoice = response.headers.get("x-voice") || "";
    const usedEngine = response.headers.get("x-engine") || "";
    const usedLanguage = response.headers.get("x-language") || "";
    const autoVoice = response.headers.get("x-voice-auto") === "true";
    const appliedTags = response.headers.get("x-tags") || "";
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const take = {
      id: ++takeSeq,
      url,
      voice: usedVoice,
      engine: usedEngine,
      language: usedLanguage,
      autoVoice,
      tags: appliedTags,
      size: blob.size,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    takes.unshift(take);
    while (takes.length > 8) {
      const old = takes.pop();
      if (old) URL.revokeObjectURL(old.url);
    }
    renderTakes();
    $("tts-audio").src = url;
    $("tts-download").href = url;
    $("tts-download").download = `vani-${usedVoice ? shortVoiceName(usedVoice) : "voice"}-take-${take.id}.mp3`;
    $("tts-result").classList.remove("hidden");
    $("tts-audio").play().catch(() => {});
    const autoNote = autoVoice && usedLanguage ? ` · ${languageName(usedLanguage)} voice` : "";
    const tagNote = appliedTags ? ` · tags: ${appliedTags.split(",").join(", ")}` : "";
    const engineNote = usedEngine ? ` · ${usedEngine === "gemini" ? "Gemini" : "Edge"}` : "";
    setStatus(
      ttsStatus,
      `MP3 ready (${Math.round(blob.size / 1024)} KB)${engineNote}${autoNote}${usedVoice ? ` (${usedVoice})` : ""}${tagNote}`,
      "ok",
    );
  } catch (error) {
    setStatus(ttsStatus, `TTS failed: ${error.message}`, "err");
  } finally {
    button.disabled = false;
  }
});

// ---------- Speech to Text ----------

const sttStatus = $("stt-status");
const sttFile = $("stt-file");
let currentTxt = "";
let currentSrt = "";

const downloadText = (filename, textValue, type) => {
  const blob = new Blob([textValue], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

$("stt-run").addEventListener("click", async () => {
  const file = sttFile.files?.[0];
  if (!file) {
    setStatus(sttStatus, "Choose an audio or video file first.", "err");
    return;
  }
  const button = $("stt-run");
  button.disabled = true;
  setStatus(sttStatus, `Transcribing ${file.name}... first run downloads the model.`);
  try {
    const language = $("stt-language").value;
    const response = await fetch(`/api/stt?language=${encodeURIComponent(language)}`, {
      method: "POST",
      headers: { "content-type": file.type || "application/octet-stream" },
      body: file,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    currentTxt = data.txt || "";
    currentSrt = data.srt || "";
    $("stt-text").value = currentTxt;
    $("stt-srt").value = currentSrt;
    $("stt-result").classList.remove("hidden");
    const seconds = Number(data.duration || 0).toFixed(1);
    setStatus(sttStatus, `Done: ${seconds}s audio, ${data.segments?.length || 0} caption lines`, "ok");
    const languageLabel = `${languageName(data.language)} (${data.language})${data.languageAuto ? ", auto-detected" : ""}`;
    $("stt-meta").textContent = `Model: ${data.model} · Language: ${languageLabel}`;
  } catch (error) {
    setStatus(sttStatus, `STT failed: ${error.message}`, "err");
  } finally {
    button.disabled = false;
  }
});

$("stt-copy-txt").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(currentTxt);
    setStatus(sttStatus, "TXT copied to clipboard", "ok");
  } catch {
    setStatus(sttStatus, "Copy failed; select the text and copy it.", "err");
  }
});
$("stt-download-txt").addEventListener("click", () => {
  if (currentTxt) downloadText("transcript.txt", currentTxt, "text/plain;charset=utf-8");
});
$("stt-download-srt").addEventListener("click", () => {
  if (currentSrt) downloadText("subtitles.srt", currentSrt, "application/x-subrip;charset=utf-8");
});

updateCount();
loadVoices().then(() => detectVoiceForText());