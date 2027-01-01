import { createServer } from "node:http";
import { readFile, writeFile, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { listVoices, synthesize, resolveVoice, resolveTtsEngine, DEFAULT_VOICE, autoTagText } from "./tts.mjs";
import { GEMINI_DEFAULT_VOICE, GEMINI_MODEL, geminiAvailable } from "./gemini.mjs";
import { listExpressionTags } from "./tags.mjs";

try {
  process.loadEnvFile();
} catch {
  // No .env file: use the process environment only.
}

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PUBLIC_DIR = join(ROOT, "public");
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 5173);
const MAX_TTS_TEXT = 5000;
const MAX_JSON_BYTES = 64 * 1024;
const MAX_AUDIO_BYTES = 100 * 1024 * 1024;
const STT_MODEL_NAME = process.env.REA_STT_MODEL || "Xenova/whisper-small";
const STT_HINDI_MODEL_NAME = process.env.REA_STT_HINDI_MODEL || "onnx-community/whisper-hindi-small-ONNX";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};

const sendJson = (res, status, body) => {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": data.length,
    "cache-control": "no-store",
  });
  res.end(data);
};

const readBody = (req, limit) =>
  new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error("Request body is too large."), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolveBody(Buffer.concat(chunks)));
    req.on("error", reject);
  });

const voicesCache = new Map();

const getVoices = async (engine) => {
  const active = resolveTtsEngine(engine);
  if (voicesCache.has(active)) return voicesCache.get(active);
  const voices = await listVoices({ engine: active }).catch((error) => {
    voicesCache.delete(active);
    throw error;
  });
  voicesCache.set(active, voices);
  return voices;
};

const serveStatic = async (req, res, pathname) => {
  let relative = decodeURIComponent(pathname);
  if (relative === "/" || relative === "") relative = "/index.html";
  const filePath = resolve(PUBLIC_DIR, "." + relative);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + sep)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("not a file");
    const data = await readFile(filePath);
    res.writeHead(200, {
      "content-type": MIME[extname(filePath).toLowerCase()] || "application/octet-stream",
      "content-length": data.length,
      "cache-control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    sendJson(res, 404, { error: "Not found" });
  }
};

const handleTts = async (req, res) => {
  const raw = await readBody(req, MAX_JSON_BYTES);
  let payload;
  try {
    payload = JSON.parse(raw.toString("utf8") || "{}");
  } catch {
    sendJson(res, 400, { error: "Request body must be valid JSON." });
    return;
  }
  const text = typeof payload.text === "string" ? payload.text.trim() : "";
  if (!text) {
    sendJson(res, 400, { error: "Text is required." });
    return;
  }
  if (text.length > MAX_TTS_TEXT) {
    sendJson(res, 400, { error: `Text is too long. Limit is ${MAX_TTS_TEXT} characters.` });
    return;
  }
  const requestedVoice =
    typeof payload.voice === "string" && payload.voice.trim() ? payload.voice.trim() : "auto";
  const engine = resolveTtsEngine(payload.engine);
  const voices = requestedVoice === "auto" ? await getVoices(engine).catch(() => []) : undefined;
  const resolved = await resolveVoice(text, {
    voice: requestedVoice,
    gender: payload.gender,
    engine,
    voices,
  });
  const sourceText = payload.autoTag === true ? autoTagText(text).tagged : text;
  const appliedTags = listExpressionTags(sourceText);
  const audio = await synthesize(text, {
    voice: resolved.voice,
    engine,
    voices,
    rate: payload.rate,
    pitch: payload.pitch,
    volume: payload.volume,
    autoTag: payload.autoTag === true,
  });
  res.writeHead(200, {
    "content-type": "audio/mpeg",
    "content-length": audio.length,
    "content-disposition": 'inline; filename="speech.mp3"',
    "cache-control": "no-store",
    "x-engine": engine,
    "x-voice": resolved.voice,
    "x-language": resolved.language,
    "x-voice-auto": String(resolved.auto),
    "x-tags": appliedTags.join(","),
  });
  res.end(audio);
};

const handleTag = async (req, res) => {
  const raw = await readBody(req, MAX_JSON_BYTES);
  let payload;
  try {
    payload = JSON.parse(raw.toString("utf8") || "{}");
  } catch {
    sendJson(res, 400, { error: "Request body must be valid JSON." });
    return;
  }
  const text = typeof payload.text === "string" ? payload.text.trim() : "";
  if (!text) {
    sendJson(res, 400, { error: "Text is required." });
    return;
  }
  if (text.length > MAX_TTS_TEXT) {
    sendJson(res, 400, { error: `Text is too long. Limit is ${MAX_TTS_TEXT} characters.` });
    return;
  }
  sendJson(res, 200, autoTagText(text));
};

const handleDetect = async (req, res) => {
  const raw = await readBody(req, MAX_JSON_BYTES);
  let payload;
  try {
    payload = JSON.parse(raw.toString("utf8") || "{}");
  } catch {
    sendJson(res, 400, { error: "Request body must be valid JSON." });
    return;
  }
  const text = typeof payload.text === "string" ? payload.text.trim() : "";
  if (!text) {
    sendJson(res, 400, { error: "Text is required." });
    return;
  }
  if (text.length > MAX_TTS_TEXT) {
    sendJson(res, 400, { error: `Text is too long. Limit is ${MAX_TTS_TEXT} characters.` });
    return;
  }
  const voices = await getVoices(payload.engine).catch(() => []);
  const resolved = await resolveVoice(text, {
    voice: "auto",
    gender: payload.gender,
    engine: payload.engine,
    voices,
  });
  sendJson(res, 200, {
    language: resolved.language,
    voice: resolved.voice,
    gender: resolved.gender,
    engine: resolved.engine,
  });
};

const handleStt = async (req, res) => {
  if (process.env.VERCEL) {
    sendJson(res, 503, {
      error:
        "Speech to text runs only in the local app (npm start). The local Whisper model is too large for Vercel. Text to speech works here.",
    });
    return;
  }
  const contentType = req.headers["content-type"] || "application/octet-stream";
  if (contentType.startsWith("application/json")) {
    sendJson(res, 415, { error: "Send the audio file as the raw request body." });
    return;
  }
  const audio = await readBody(req, MAX_AUDIO_BYTES);
  if (audio.length === 0) {
    sendJson(res, 400, { error: "Audio body is empty." });
    return;
  }
  const url = new URL(req.url, "http://localhost");
  const language = url.searchParams.get("language") || "auto";
  const tempFile = join(tmpdir(), `rea-stt-${randomUUID()}.audio`);
  await writeFile(tempFile, audio);
  // Keep the heavy Whisper import out of the Vercel function bundle.
  const sttModule = "./" + "stt.mjs";
  const { transcribeTempFile } = await import(sttModule);
  const result = await transcribeTempFile(tempFile, { language });
  sendJson(res, 200, {
    text: result.text,
    txt: result.txt,
    srt: result.srt,
    segments: result.segments,
    duration: result.duration,
    model: result.model,
    language: result.language,
    languageAuto: result.languageAuto,
  });
};

export const handleRequest = async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  try {
    if (req.method === "GET" && url.pathname === "/api/health") {
      sendJson(res, 200, {
        ok: true,
        name: "elevenlabs-rea",
        tts: "msedge-tts",
        ttsEngines: ["gemini", "msedge-tts"],
        ttsDefault: resolveTtsEngine("auto") === "gemini" ? "gemini" : "msedge-tts",
        gemini: geminiAvailable(),
        geminiModel: GEMINI_MODEL,
        stt: STT_MODEL_NAME,
        sttHindi: STT_HINDI_MODEL_NAME,
        sttRemote: !process.env.VERCEL,
        platform: process.env.VERCEL ? "vercel" : "local",
      });
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/voices") {
      const engine = resolveTtsEngine(url.searchParams.get("engine"));
      const voices = await getVoices(engine);
      sendJson(res, 200, {
        engine,
        default: engine === "gemini" ? GEMINI_DEFAULT_VOICE : DEFAULT_VOICE,
        count: voices.length,
        voices,
      });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/tts") {
      await handleTts(req, res);
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/tag") {
      await handleTag(req, res);
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/detect") {
      await handleDetect(req, res);
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/stt") {
      await handleStt(req, res);
      return;
    }
    if (req.method === "GET" || req.method === "HEAD") {
      await serveStatic(req, res, url.pathname);
      return;
    }
    sendJson(res, 405, { error: "Method not allowed" });
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500) console.error("[error]", error);
    if (!res.headersSent) {
      sendJson(res, status, { error: error instanceof Error ? error.message : String(error) });
    } else {
      res.end();
    }
  }
};

export const server = createServer(handleRequest);

const onListen = () => {
  const activeEngine = resolveTtsEngine("auto");
  console.log(`REA free TTS + STT app: http://${HOST}:${PORT}`);
  console.log(
    activeEngine === "gemini"
      ? `TTS: Gemini (${GEMINI_MODEL}) with real audio tags, Edge as fallback`
      : "TTS: Microsoft Edge Read Aloud (MP3, many voices/languages). Set GEMINI_API_KEY in .env to use Gemini",
  );
  console.log("STT: local Whisper via Transformers.js (TXT + SRT)");
};

// Vercel starts the exported default server itself; local mode listens here.
if (!process.env.VERCEL) {
  server.listen(PORT, HOST, onListen);
}

export default server;
