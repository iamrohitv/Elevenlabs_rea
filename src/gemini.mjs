import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import { parseSegments } from "./tags.mjs";

/**
 * Gemini TTS engine (free tier, needs a GEMINI_API_KEY).
 * Gemini 3.8 TTS models take a verbatim transcript with angle-bracket vocal
 * tags (<laugh>, <sigh>, <short pause>, ...) and a per-turn style prompt
 * (speech_metadata.style). Unlike Edge TTS, tags change real voice acting.
 */
export const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
export const GEMINI_MODEL = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
export const GEMINI_DEFAULT_VOICE = "Kore";

/** The 30 prebuilt Gemini TTS voices: [name, style label, gender]. */
const VOICE_TABLE = [
  ["Zephyr", "Bright", "Female"],
  ["Puck", "Upbeat", "Male"],
  ["Charon", "Informative", "Male"],
  ["Kore", "Firm", "Female"],
  ["Fenrir", "Excitable", "Male"],
  ["Leda", "Youthful", "Female"],
  ["Orus", "Firm", "Male"],
  ["Aoede", "Breezy", "Female"],
  ["Callirrhoe", "Easy-going", "Female"],
  ["Autonoe", "Bright", "Female"],
  ["Enceladus", "Breathy", "Male"],
  ["Iapetus", "Clear", "Male"],
  ["Umbriel", "Easy-going", "Male"],
  ["Algieba", "Smooth", "Male"],
  ["Despina", "Smooth", "Female"],
  ["Erinome", "Clear", "Female"],
  ["Algenib", "Gravelly", "Male"],
  ["Rasalgethi", "Informative", "Male"],
  ["Laomedeia", "Upbeat", "Female"],
  ["Achernar", "Soft", "Female"],
  ["Alnilam", "Firm", "Male"],
  ["Schedar", "Even", "Male"],
  ["Gacrux", "Mature", "Female"],
  ["Pulcherrima", "Forward", "Female"],
  ["Achird", "Friendly", "Male"],
  ["Zubenelgenubi", "Casual", "Male"],
  ["Vindemiatrix", "Gentle", "Female"],
  ["Sadachbia", "Lively", "Male"],
  ["Sadaltager", "Knowledgeable", "Male"],
  ["Sulafat", "Warm", "Female"],
];

const GEMINI_VOICES = VOICE_TABLE.map(([name, style, gender]) => ({
  name,
  label: `${name} — ${style} (${gender.toLowerCase()})`,
  gender,
  locale: "multi",
}));

/** True when a Gemini API key is set in the environment. */
export const geminiAvailable = () => Boolean(String(process.env.GEMINI_API_KEY ?? "").trim());

/** List the prebuilt Gemini voices in the same shape as the Edge voice list. */
export function listGeminiVoices() {
  return GEMINI_VOICES.map((voice) => ({ ...voice }));
}

const normalizeGender = (value) => {
  const text = String(value ?? "").trim().toLowerCase();
  return text === "male" || text === "female" ? text : "";
};

/**
 * Pick a Gemini voice. A known prebuilt name (or a custom voice/voicekey ID)
 * is kept; "auto" or an Edge voice name picks a voice by gender (Kore female,
 * Puck male).
 * @returns {{voice: string, gender: string, auto: boolean}}
 */
export function resolveGeminiVoice(voice, gender) {
  const requested = typeof voice === "string" ? voice.trim() : "";
  const wanted = normalizeGender(gender);
  if (requested && requested !== "auto") {
    const match = GEMINI_VOICES.find((item) => item.name.toLowerCase() === requested.toLowerCase());
    if (match) {
      return { voice: match.name, gender: match.gender.toLowerCase(), auto: false };
    }
    if (/^voice(?:key)?_[A-Za-z0-9_-]+$/.test(requested)) {
      return { voice: requested, gender: wanted || "female", auto: false };
    }
  }
  const pick = wanted === "male" ? "Puck" : GEMINI_DEFAULT_VOICE;
  const entry = GEMINI_VOICES.find((item) => item.name === pick);
  return { voice: entry.name, gender: entry.gender.toLowerCase(), auto: true };
}

/** Sustained delivery styles for Gemini speech_metadata.style. */
const GEMINI_STYLES = {
  neutral: "",
  calm: "calm and relaxed",
  happy: "happy and cheerful",
  excited: "excited and energetic",
  sad: "sad and downcast",
  angry: "angry and sharp",
  whisper: "whispering in a hushed voice",
  surprised: "surprised and astonished",
  scared: "scared and trembling",
  curious: "curious and questioning",
  sarcastic: "sarcastic and dry",
  tired: "tired and low on energy",
  bored: "bored and flat",
  nervous: "nervous and shaky",
  confident: "confident and steady",
  playful: "playful and teasing",
  dramatic: "dramatic and intense",
  disgusted: "disgusted and repulsed",
  relieved: "relieved and relaxed",
  disappointed: "disappointed and let down",
  shy: "shy and hesitant",
  flirty: "flirty and charming",
  serious: "serious and firm",
  warm: "warm and affectionate",
  proud: "proud and pleased",
  hopeful: "hopeful and optimistic",
  embarrassed: "embarrassed and awkward",
  thoughtful: "thoughtful and reflective",
  confused: "confused and unsure",
  annoyed: "annoyed and irritated",
  frustrated: "frustrated and tense",
  yelling: "shouting loudly and angrily",
  shouting: "shouting loudly",
  crying: "crying and tearful",
  sniffs: "sniffling quietly",
  laughs: "amused and laughing",
  chuckles: "amused and chuckling",
  giggles: "giggling, playful",
  sighs: "weary and sighing",
  yawns: "sleepy and yawning",
  gasps: "surprised and gasping",
  groans: "frustrated and groaning",
};

/** Point-in-time vocal bursts that Gemini reads as inline angle-bracket tags. */
const GEMINI_VOCAL = {
  laughs: "<laugh>",
  chuckles: "<chuckle>",
  giggles: "<giggle>",
  sighs: "<sigh>",
  "exhales sharply": "<exhales>",
  "inhales deeply": "<breath>",
  "clears throat": "<throat-clearing>",
  coughs: "<cough>",
  yawns: "<yawn>",
  gasps: "<gasp>",
  groans: "<groan>",
};

/** Pause tags -> inline Gemini pause tags. */
const GEMINI_PAUSE = {
  pause: "<short pause>",
  "short pause": "<short pause>",
  "long pause": "<long pause>",
};

/**
 * Split tagged text into Gemini turns. Each turn has one sustained style and
 * a verbatim transcript with inline vocal/pause tags. Neighbouring clauses
 * with the same style merge into one turn to keep audio stable.
 * @param {string} text
 * @returns {Array<{style: string, text: string}>}
 */
export function buildGeminiTurns(text) {
  const segments = parseSegments(text);
  const turns = [];
  let leadingPause = "";
  let previousTag = "neutral";
  for (const segment of segments) {
    if (segment.tag === "pause") {
      const pause = GEMINI_PAUSE[segment.tag] || "<short pause>";
      if (turns.length > 0) {
        turns.at(-1).text = `${turns.at(-1).text} ${pause}`.trim();
      } else {
        leadingPause = `${leadingPause} ${pause}`.trim();
      }
      continue;
    }
    const style = GEMINI_STYLES[segment.tag] ?? "";
    // A vocal sound plays once per tag run, not once per clause.
    const vocal = previousTag === segment.tag ? "" : (GEMINI_VOCAL[segment.tag] ?? "");
    previousTag = segment.tag;
    const words = [vocal, segment.text].filter(Boolean).join(" ");
    if (!words.trim()) continue;
    const piece = leadingPause ? `${leadingPause} ${words}` : words;
    leadingPause = "";
    const last = turns.at(-1);
    if (last && last.style === style) {
      last.text = `${last.text} ${piece}`;
    } else {
      turns.push({ style, text: piece });
    }
  }
  return turns;
}

/** Read a relative value like "+10%" or "-4Hz" as a number. */
const relativeNumber = (value) => {
  if (value === undefined || value === null || value === "") return 0;
  const match = /-?\d+(?:\.\d+)?/.exec(String(value));
  return match ? Number(match[0]) : 0;
};

/** Turn rate/pitch/volume options into extra style words for Gemini. */
const prosodyStyle = (options) => {
  const rate = relativeNumber(options.rate);
  const pitch = relativeNumber(options.pitch);
  const volume = relativeNumber(options.volume);
  const parts = [];
  if (rate > 0) parts.push("speaking faster");
  else if (rate < 0) parts.push("speaking slower");
  if (pitch > 0) parts.push("higher pitch");
  else if (pitch < 0) parts.push("lower pitch");
  if (volume > 0) parts.push("louder");
  else if (volume < 0) parts.push("softer");
  return parts.join(", ");
};

/**
 * Build the Gemini Interactions API request body for some tagged text.
 * @param {string} text
 * @param {{voice?: string, gender?: string, rate?: string|number, pitch?: string|number, volume?: string|number, model?: string}} [options]
 */
export function buildGeminiRequest(text, options = {}) {
  const turns = buildGeminiTurns(text);
  if (turns.length === 0) throw new Error("Text is required.");
  const voice = resolveGeminiVoice(options.voice, options.gender).voice;
  const extra = prosodyStyle(options);
  const content = turns.map((turn) => {
    const style = [turn.style, extra].filter(Boolean).join(", ");
    const item = { type: "text", text: turn.text };
    if (style) item.annotations = [{ type: "speech_metadata", style }];
    return item;
  });
  return {
    model: options.model || process.env.GEMINI_TTS_MODEL || GEMINI_MODEL,
    input: [{ type: "user_input", content }],
    response_format: { type: "audio", mime_type: "audio/wav" },
    generation_config: { speech_config: [{ voice }] },
  };
}

/** Find base64 audio in a Gemini response (Interactions or generateContent). */
function extractAudio(node, found = []) {
  if (!node || typeof node !== "object") return found;
  if (Array.isArray(node)) {
    for (const item of node) extractAudio(item, found);
    return found;
  }
  const type = String(node.type ?? "").toLowerCase();
  const mime = String(node.mime_type ?? node.mimeType ?? "").toLowerCase();
  if (typeof node.data === "string" && node.data.length > 0 && (type === "audio" || mime.startsWith("audio/"))) {
    found.push(node.data);
  } else if (
    node.inlineData &&
    typeof node.inlineData.data === "string" &&
    String(node.inlineData.mimeType ?? "").toLowerCase().startsWith("audio/")
  ) {
    found.push(node.inlineData.data);
  }
  for (const value of Object.values(node)) extractAudio(value, found);
  return found;
}

/** Run ffmpeg with a buffer on stdin and return stdout. */
function runFfmpeg(args, input) {
  return new Promise((resolvePromise, reject) => {
    if (!ffmpegPath) {
      reject(new Error("ffmpeg binary is not available."));
      return;
    }
    const ff = spawn(ffmpegPath, args, { stdio: ["pipe", "pipe", "pipe"] });
    const chunks = [];
    let stderr = "";
    ff.stdout.on("data", (chunk) => chunks.push(chunk));
    ff.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    ff.on("error", reject);
    ff.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg failed: ${stderr.trim() || `exit ${code}`}`));
        return;
      }
      resolvePromise(Buffer.concat(chunks));
    });
    ff.stdin.on("error", () => {});
    ff.stdin.end(input);
  });
}

/** Convert Gemini WAV (or raw 24 kHz PCM) bytes to 24 kHz mono MP3. */
function toMp3(bytes) {
  const args = ["-hide_banner", "-loglevel", "error"];
  if (bytes.subarray(0, 4).toString("latin1") === "RIFF") {
    args.push("-f", "wav");
  } else {
    args.push("-f", "s16le", "-ar", "24000", "-ac", "1");
  }
  args.push(
    "-i",
    "pipe:0",
    "-vn",
    "-c:a",
    "libmp3lame",
    "-b:a",
    "96k",
    "-ar",
    "24000",
    "-ac",
    "1",
    "-write_xing",
    "0",
    "-id3v2_version",
    "0",
    "-f",
    "mp3",
    "pipe:1",
  );
  return runFfmpeg(args, bytes);
}

/** Build a helpful error message from a Gemini error response. */
const geminiError = (status, body) => {
  let detail = "";
  try {
    const data = typeof body === "string" ? JSON.parse(body) : body;
    detail = data?.error?.message || data?.message || "";
  } catch {
    detail = typeof body === "string" ? body.slice(0, 200) : "";
  }
  if (status === 429) {
    return Object.assign(
      new Error("Gemini rate limit reached (free tier allows about 3 requests per minute). Wait a minute and try again."),
      { status: 429 },
    );
  }
  if (status === 401 || status === 403) {
    return Object.assign(
      new Error(`Gemini rejected the API key. Check GEMINI_API_KEY. ${detail}`.trim()),
      { status: 401 },
    );
  }
  return Object.assign(new Error(`Gemini TTS failed (${status}). ${detail}`.trim()), {
    status: status >= 400 && status < 500 ? status : 502,
  });
};

/**
 * Make speech with Gemini TTS and return MP3 bytes.
 * @param {string} text tagged text (parseSegments style [tag] tags)
 * @param {{voice?: string, gender?: string, rate?: string|number, pitch?: string|number, volume?: string|number, model?: string}} [options]
 * @returns {Promise<Buffer>} MP3 audio bytes
 */
export async function synthesizeGemini(text, options = {}) {
  const key = String(process.env.GEMINI_API_KEY ?? "").trim();
  if (!key) {
    throw Object.assign(
      new Error("Gemini TTS needs GEMINI_API_KEY. Get a free key at https://aistudio.google.com/apikey and put it in .env."),
      { status: 400 },
    );
  }
  const body = buildGeminiRequest(text, options);
  const url = process.env.GEMINI_API_URL || GEMINI_URL;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180000),
    });
  } catch (error) {
    throw Object.assign(
      new Error(`Could not reach Gemini TTS: ${error instanceof Error ? error.message : String(error)}`),
      { status: 502 },
    );
  }
  const raw = await response.text();
  if (!response.ok) throw geminiError(response.status, raw);
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw Object.assign(new Error("Gemini TTS returned invalid JSON."), { status: 502 });
  }
  const audio = extractAudio(data).at(-1);
  if (!audio) {
    throw Object.assign(new Error("Gemini TTS returned no audio."), { status: 502 });
  }
  const bytes = Buffer.from(audio, "base64");
  const mp3 = await toMp3(bytes);
  if (mp3.length === 0) {
    throw Object.assign(new Error("Gemini TTS returned empty audio."), { status: 502 });
  }
  return mp3;
}
