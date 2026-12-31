import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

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
 * @param {string} text
 * @param {{voice?: string, rate?: string|number, pitch?: string|number, volume?: string|number}} [options]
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
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(escapeXml(text), {
    rate: normalizeRelative(options.rate, "+0%", "%"),
    pitch: normalizeRelative(options.pitch, "+0Hz", "Hz"),
    volume: normalizeRelative(options.volume, "+0%", "%"),
  });
  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.from(chunk));
  }
  const audio = Buffer.concat(chunks);
  if (audio.length === 0) {
    throw new Error("The speech service returned empty audio.");
  }
  return audio;
}

export { DEFAULT_VOICE };
