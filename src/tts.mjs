import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { autoTagText, parseSegments, EXPRESSIONS } from "./tags.mjs";

const DEFAULT_VOICE = "en-US-AriaNeural";
const VOICE_NAME = /^[A-Za-z0-9-]{4,80}$/;

const escapeXml = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

/** Normalize a relative percentage/Hz value, or return the default. */
const normalizeRelative = (value, fallback, suffix) => {
  if (value === undefined || value === null || value === "") return fallback;
  const text = String(value).trim();
  if (/^[+-]?\d+(\.\d+)?$/.test(text)) {
    const number = Number(text);
    const sign = number >= 0 ? "+" : "";
    return `${sign}${number}${suffix}`;
  }
  if (suffix === "%" && /^[+-]?\d+(\.\d+)?%$/.test(text)) return text;
  if (suffix === "Hz" && /^[+-]?\d+(\.\d+)?Hz$/.test(text)) return text;
  return fallback;
};

/** Read the number from a relative value like "+10%" or "-4Hz". */
const relativeNumber = (value, suffix) => {
  const text = normalizeRelative(value, `+0${suffix}`, suffix);
  const match = /^([+-]?\d+(?:\.\d+)?)/.exec(text);
  return match ? Number(match[1]) : 0;
};

/** Add two relative values and format them again, e.g. +10% and -5% -> +5%. */
const addRelative = (base, delta, suffix) => {
  const total = Math.round(base + delta);
  return `${total >= 0 ? "+" : ""}${total}${suffix}`;
};

/** Join neighbouring segments that use the same tag, to keep the request count low. */
const mergeRuns = (segments) => {
  const runs = [];
  for (const segment of segments) {
    const last = runs.at(-1);
    if (last && last.tag === segment.tag) {
      last.text = `${last.text} ${segment.text}`;
    } else {
      runs.push({ ...segment });
    }
  }
  return runs;
};

/**
 * List the free Microsoft Edge Read Aloud voices (name, locale, gender).
 * @returns {Promise<Array<{name: string, label: string, gender: string, locale: string}>>}
 */
export async function listVoices() {
  const tts = new MsEdgeTTS();
  const voices = await tts.getVoices();
  return voices
    .filter((voice) => voice.Status !== "Deprecated")
    .map((voice) => ({
      name: voice.ShortName,
      label: voice.FriendlyName ?? voice.Name,
      gender: voice.Gender,
      locale: voice.Locale,
    }))
    .sort((a, b) => a.locale.localeCompare(b.locale) || a.name.localeCompare(b.name));
}

/**
 * Convert text into speech with a chosen voice and language.
 * Text can contain expression tags like [excited] or [sad].
 * Each tagged part is spoken with its own rate, pitch and volume, and the
 * MP3 parts are joined into one file.
 * @param {string} text
 * @param {{voice?: string, rate?: string|number, pitch?: string|number, volume?: string|number, autoTag?: boolean}} [options]
 * @returns {Promise<Buffer>} MP3 audio bytes
 */
export async function synthesize(text, options = {}) {
  if (typeof text !== "string" || text.trim() === "") {
    throw new Error("Text is required.");
  }
  const voice = options.voice || DEFAULT_VOICE;
  if (!VOICE_NAME.test(voice)) {
    throw new Error(`Invalid voice name: ${voice}`);
  }
  const source = options.autoTag ? autoTagText(text).tagged : text;
  const segments = parseSegments(source);
  if (segments.length === 0) {
    throw new Error("Text is required.");
  }
  const base = {
    rate: relativeNumber(options.rate, "%"),
    pitch: relativeNumber(options.pitch, "Hz"),
    volume: relativeNumber(options.volume, "%"),
  };
  const runs = mergeRuns(segments);

  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const parts = [];
  try {
    for (const run of runs) {
      const expression = EXPRESSIONS[run.tag] ?? EXPRESSIONS.neutral;
      const { audioStream } = tts.toStream(escapeXml(run.text), {
        rate: addRelative(base.rate, expression.rate, "%"),
        pitch: addRelative(base.pitch, expression.pitch, "Hz"),
        volume: addRelative(base.volume, expression.volume, "%"),
      });
      const chunks = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.from(chunk));
      }
      if (chunks.length > 0) parts.push(Buffer.concat(chunks));
    }
  } finally {
    tts.close();
  }

  const audio = Buffer.concat(parts);
  if (audio.length === 0) {
    throw new Error("The speech service returned empty audio.");
  }
  return audio;
}

export { DEFAULT_VOICE, autoTagText };
