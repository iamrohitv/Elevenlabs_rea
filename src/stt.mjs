import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import ffmpegPath from "ffmpeg-static";
import { pipeline, Tensor } from "@huggingface/transformers";
import { buildSrt, buildTxt } from "./srt.mjs";
import { polishHindiText } from "./hindi.mjs";

const SAMPLE_RATE = 16000;
const DETECT_SECONDS = 30;
const MODEL_ID = process.env.REA_STT_MODEL || "Xenova/whisper-small";
const DETECT_MODEL_ID = process.env.REA_STT_DETECT_MODEL || "Xenova/whisper-tiny";
const HINDI_MODEL_ID = process.env.REA_STT_HINDI_MODEL || "onnx-community/whisper-hindi-small-ONNX";
/** The Hindi fine-tune ships no language map. Whisper multilingual token ids are fixed. */
const HINDI_LANG_IDS = { "<|hi|>": 50276, "<|en|>": 50259 };
let transcriberPromise;
let detectorPromise;
let hindiPromise;

const getTranscriber = () => {
  transcriberPromise ??= pipeline("automatic-speech-recognition", MODEL_ID, {
    dtype: "q8",
  });
  return transcriberPromise;
};

/** Language detection uses a small fast model unless the main model is already tiny. */
const getDetector = () => {
  if (DETECT_MODEL_ID === MODEL_ID) return getTranscriber();
  detectorPromise ??= pipeline("automatic-speech-recognition", DETECT_MODEL_ID, {
    dtype: "q8",
  });
  return detectorPromise;
};

/** Load the Hindi fine-tuned Whisper small model and add its missing language map. */
const getHindiTranscriber = () => {
  hindiPromise ??= pipeline("automatic-speech-recognition", HINDI_MODEL_ID, {
    dtype: "q8",
  })
    .then((transcriber) => {
      const config = transcriber.model?.generation_config;
      if (config && !config.lang_to_id) {
        config.is_multilingual = true;
        config.lang_to_id = { ...HINDI_LANG_IDS };
        config.task_to_id ??= { transcribe: 50359, translate: 50358 };
        config.no_timestamps_token_id ??= 50363;
      }
      return transcriber;
    })
    .catch((error) => {
      hindiPromise = undefined;
      throw error;
    });
  return hindiPromise;
};

/** Decode any audio/video file to 16 kHz mono float samples with ffmpeg. */
function decodeToSamples(filePath) {
  return new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      reject(new Error("ffmpeg binary is not available."));
      return;
    }
    const ff = spawn(
      ffmpegPath,
      [
        "-v",
        "error",
        "-i",
        filePath,
        "-vn",
        "-f",
        "f32le",
        "-ac",
        "1",
        "-ar",
        String(SAMPLE_RATE),
        "pipe:1",
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    const chunks = [];
    let stderr = "";
    ff.stdout.on("data", (chunk) => chunks.push(chunk));
    ff.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    ff.on("error", reject);
    ff.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg could not decode the audio: ${stderr.trim() || `exit ${code}`}`));
        return;
      }
      const buffer = Buffer.concat(chunks);
      const samples = new Float32Array(Math.floor(buffer.length / 4));
      for (let i = 0; i < samples.length; i += 1) {
        samples[i] = buffer.readFloatLE(i * 4);
      }
      if (samples.length === 0) {
        reject(new Error("The audio file contains no sound."));
        return;
      }
      resolve(samples);
    });
  });
}

/** Turn pipeline output chunks into plain timed segments. */
function normalizeChunks(result, duration) {
  const raw = Array.isArray(result?.chunks) ? result.chunks : [];
  const segments = [];
  for (const chunk of raw) {
    const text = String(chunk?.text ?? "");
    if (text.trim() === "") continue;
    const start = Number(chunk?.timestamp?.[0] ?? 0);
    let end = chunk?.timestamp?.[1];
    end = end === null || end === undefined ? null : Number(end);
    segments.push({ text: text.trim(), start: Number.isFinite(start) ? start : 0, end });
  }
  if (segments.length === 0 && result?.text?.trim()) {
    segments.push({ text: result.text.trim(), start: 0, end: duration || 0 });
  }
  for (let i = 0; i < segments.length; i += 1) {
    const next = segments[i + 1]?.start;
    if (segments[i].end === null || !Number.isFinite(segments[i].end)) {
      segments[i].end = next ?? duration ?? segments[i].start + 2;
    }
    if (segments[i].end <= segments[i].start) {
      segments[i].end = segments[i].start + 0.5;
    }
  }
  return segments;
}

/**
 * Detect the spoken language with the Whisper model itself.
 * It reads the first 30 seconds and returns the most likely language code.
 * @param {Float32Array} samples
 * @param {Awaited<ReturnType<typeof getTranscriber>>} detector
 * @returns {Promise<string>} language code like "hi" or "en"
 */
async function detectLanguage(samples, detector) {
  const { model, processor } = detector;
  const config = model?.generation_config;
  const langToId = config?.lang_to_id;
  if (!config?.is_multilingual || !langToId) return "en";

  const limit = SAMPLE_RATE * DETECT_SECONDS;
  const clip = samples.length > limit ? samples.subarray(0, limit) : samples;
  const { input_features } = await processor(clip);
  const startId = BigInt(config.decoder_start_token_id);
  const decoderInputIds = new Tensor("int64", BigInt64Array.from([startId]), [1, 1]);
  const output = await model({ input_features, decoder_input_ids: decoderInputIds });
  const logits = output?.logits ?? output?.[0];
  const scores = logits?.data;
  let best = "en";
  let bestScore = -Infinity;
  if (scores) {
    for (const [token, id] of Object.entries(langToId)) {
      const score = scores[id];
      if (score > bestScore) {
        bestScore = score;
        best = token.replace(/^<\|?|\|>$/g, "");
      }
    }
  }
  for (const value of Object.values(output ?? {})) value?.dispose?.();
  logits?.dispose?.();
  return best;
}

/**
 * Find speech ranges separated by silence. Small chunks keep the Hindi
 * fine-tuned model from stopping after the first sentence at a pause.
 * @param {Float32Array} samples
 * @returns {Array<{start: number, end: number}>} sample indexes
 */
function speechRanges(samples, { frameMs = 20, minSilence = 0.35 } = {}) {
  const frame = Math.round((SAMPLE_RATE * frameMs) / 1000);
  const frameCount = Math.ceil(samples.length / frame);
  const rms = new Float32Array(frameCount);
  let peak = 0;
  for (let f = 0; f < frameCount; f += 1) {
    const from = f * frame;
    const to = Math.min(from + frame, samples.length);
    let sum = 0;
    for (let i = from; i < to; i += 1) sum += samples[i] * samples[i];
    const value = Math.sqrt(sum / Math.max(1, to - from));
    rms[f] = value;
    if (value > peak) peak = value;
  }
  const threshold = Math.max(peak * 0.05, 0.001);
  const ranges = [];
  let start = -1;
  let lastSpeech = -1;
  for (let f = 0; f < frameCount; f += 1) {
    if (rms[f] >= threshold) {
      if (start === -1) start = f;
      lastSpeech = f + 1;
    } else if (start !== -1 && (f - lastSpeech) * frameMs >= minSilence * 1000) {
      ranges.push({ start: start * frame, end: Math.min(samples.length, lastSpeech * frame) });
      start = -1;
      lastSpeech = -1;
    }
  }
  if (start !== -1) ranges.push({ start: start * frame, end: Math.min(samples.length, lastSpeech * frame) });
  if (ranges.length === 0) return [{ start: 0, end: samples.length }];
  return ranges;
}

/**
 * Transcribe with the Hindi fine-tuned model, one speech range at a time.
 * Text gets Devanagari punctuation; timings stay on the real speech bounds.
 * @param {Float32Array} samples
 * @returns {Promise<{text: string, segments: Array<{text: string, start: number, end: number}>, model: string}>}
 */
async function transcribeHindi(samples) {
  const transcriber = await getHindiTranscriber();
  const ranges = speechRanges(samples);
  const pad = Math.round(0.15 * SAMPLE_RATE);
  const segments = [];
  for (const range of ranges) {
    const clipStart = Math.max(0, range.start - pad);
    const clipEnd = Math.min(samples.length, range.end + pad);
    const clip = samples.subarray(clipStart, clipEnd);
    const clipDuration = clip.length / SAMPLE_RATE;
    const result = await transcriber(clip, {
      return_timestamps: true,
      language: "hi",
      task: "transcribe",
      ...(clipDuration > 25 ? { chunk_length_s: 30, stride_length_s: 5 } : {}),
    });
    const offset = clipStart / SAMPLE_RATE;
    const start = range.start / SAMPLE_RATE;
    const end = range.end / SAMPLE_RATE;
    const raw = Array.isArray(result?.chunks)
      ? result.chunks.filter((chunk) => String(chunk?.text ?? "").trim() !== "")
      : [];
    if (raw.length <= 1) {
      const text = polishHindiText(result?.text ?? raw[0]?.text ?? "");
      if (text) segments.push({ text, start, end });
      continue;
    }
    raw.forEach((chunk, index) => {
      const text = polishHindiText(chunk.text);
      if (!text) return;
      const cueStart = Math.max(start, offset + Number(chunk.timestamp?.[0] ?? 0));
      let cueEnd = chunk.timestamp?.[1] == null ? null : offset + Number(chunk.timestamp[1]);
      const nextStart = raw[index + 1]?.timestamp?.[0];
      if (cueEnd === null || !Number.isFinite(cueEnd)) {
        cueEnd = nextStart != null && Number.isFinite(Number(nextStart)) ? offset + Number(nextStart) : end;
      }
      segments.push({ text, start: cueStart, end: Math.min(end, Math.max(cueStart + 0.2, cueEnd)) });
    });
  }
  return { text: segments.map((segment) => segment.text).join(" "), segments, model: HINDI_MODEL_ID };
}

/**
 * Transcribe an audio file to text, timed segments, TXT and SRT.
 * @param {string} filePath
 * @param {{language?: string}} [options] language code like "en", or "auto" to detect it
 * @returns {Promise<{text: string, txt: string, srt: string, segments: Array<{start: number, end: number, text: string}>, duration: number, model: string, language: string, languageAuto: boolean}>}
 */
export async function transcribeFile(filePath, options = {}) {
  const samples = await decodeToSamples(filePath);
  const duration = samples.length / SAMPLE_RATE;
  const requested =
    options.language && options.language !== "auto" ? String(options.language).toLowerCase() : undefined;
  let language = requested;
  let languageAuto = false;
  if (!language) {
    const detector = await getDetector();
    const detectorMultilingual = Boolean(detector.model?.generation_config?.is_multilingual);
    if (detectorMultilingual) {
      language = await detectLanguage(samples, detector);
      languageAuto = true;
    } else {
      language = "en";
    }
  }

  let text;
  let segments;
  let model;
  if (language === "hi") {
    try {
      const outcome = await transcribeHindi(samples);
      text = outcome.text;
      segments = outcome.segments;
      model = outcome.model;
    } catch (error) {
      console.warn("[stt] Hindi model failed, using default model:", error?.message || error);
      const transcriber = await getTranscriber();
      const isMultilingual = Boolean(transcriber.model?.generation_config?.is_multilingual);
      const result = await transcriber(samples, {
        return_timestamps: true,
        chunk_length_s: 30,
        stride_length_s: 5,
        ...(isMultilingual ? { language, task: "transcribe" } : {}),
      });
      text = String(result?.text ?? "").trim();
      segments = normalizeChunks(result, duration);
      model = MODEL_ID;
    }
  } else {
    const transcriber = await getTranscriber();
    const isMultilingual = Boolean(transcriber.model?.generation_config?.is_multilingual);
    const result = await transcriber(samples, {
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5,
      ...(isMultilingual ? { language, task: "transcribe" } : {}),
    });
    text = String(result?.text ?? "").trim();
    segments = normalizeChunks(result, duration);
    model = MODEL_ID;
  }

  return {
    text,
    txt: buildTxt(text),
    srt: buildSrt(segments),
    segments,
    duration,
    model,
    language,
    languageAuto,
  };
}

/** Transcribe and remove the temporary upload. */
export async function transcribeTempFile(filePath, options = {}) {
  try {
    return await transcribeFile(filePath, options);
  } finally {
    await rm(filePath, { force: true }).catch(() => {});
  }
}

export { MODEL_ID as STT_MODEL, DETECT_MODEL_ID as STT_DETECT_MODEL, HINDI_MODEL_ID as STT_HINDI_MODEL };
