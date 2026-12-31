import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import ffmpegPath from "ffmpeg-static";
import { pipeline } from "@huggingface/transformers";
import { buildSrt, buildTxt } from "./srt.mjs";

const SAMPLE_RATE = 16000;
const MODEL_ID = process.env.REA_STT_MODEL || "Xenova/whisper-tiny";
let transcriberPromise;

const getTranscriber = () => {
  transcriberPromise ??= pipeline("automatic-speech-recognition", MODEL_ID, {
    dtype: "q8",
  });
  return transcriberPromise;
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
 * Transcribe an audio file to text, timed segments, TXT and SRT.
 * @param {string} filePath
 * @param {{language?: string}} [options] language code like "en", or "auto"
 * @returns {Promise<{text: string, txt: string, srt: string, segments: Array<{start: number, end: number, text: string}>, duration: number, model: string}>}
 */
export async function transcribeFile(filePath, options = {}) {
  const samples = await decodeToSamples(filePath);
  const duration = samples.length / SAMPLE_RATE;
  const transcriber = await getTranscriber();
  const language = options.language && options.language !== "auto" ? options.language : undefined;
  const result = await transcriber(samples, {
    return_timestamps: true,
    chunk_length_s: 30,
    stride_length_s: 5,
    ...(language ? { language, task: "transcribe" } : {}),
  });
  const segments = normalizeChunks(result, duration);
  const text = String(result?.text ?? segments.map((segment) => segment.text).join(" ")).trim();
  return {
    text,
    txt: buildTxt(text),
    srt: buildSrt(segments),
    segments,
    duration,
    model: MODEL_ID,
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
