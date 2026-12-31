import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { autoTagText, parseSegments, EXPRESSIONS } from "./tags.mjs";
import { detectTextLanguage } from "./lang.mjs";

const DEFAULT_VOICE = "en-US-AriaNeural";
const VOICE_NAME = /^[A-Za-z0-9-]{4,80}$/;

/** Good default voices per language: [female, male]. Used for auto voice. */
const PREFERRED_VOICES = {
  en: ["en-US-AriaNeural", "en-US-GuyNeural"],
  hi: ["hi-IN-SwaraNeural", "hi-IN-MadhurNeural"],
  mr: ["mr-IN-AarohiNeural", "mr-IN-ManoharNeural"],
  bn: ["bn-BD-NabanitaNeural", "bn-BD-PradeepNeural"],
  ta: ["ta-IN-PallaviNeural", "ta-IN-ValluvarNeural"],
  te: ["te-IN-ShrutiNeural", "te-IN-MohanNeural"],
  gu: ["gu-IN-DhwaniNeural", "gu-IN-NiranjanNeural"],
  kn: ["kn-IN-SapnaNeural", "kn-IN-GaganNeural"],
  ml: ["ml-IN-SobhanaNeural", "ml-IN-MidhunNeural"],
  ur: ["ur-PK-UzmaNeural", "ur-PK-AsadNeural"],
  ar: ["ar-SA-ZariyahNeural", "ar-SA-HamedNeural"],
  fa: ["fa-IR-DilaraNeural", "fa-IR-FaridNeural"],
  he: ["he-IL-HilaNeural", "he-IL-AvriNeural"],
  es: ["es-ES-ElviraNeural", "es-ES-AlvaroNeural"],
  fr: ["fr-FR-DeniseNeural", "fr-FR-HenriNeural"],
  de: ["de-DE-KatjaNeural", "de-DE-ConradNeural"],
  it: ["it-IT-ElsaNeural", "it-IT-DiegoNeural"],
  pt: ["pt-BR-FranciscaNeural", "pt-BR-AntonioNeural"],
  ru: ["ru-RU-SvetlanaNeural", "ru-RU-DmitryNeural"],
  uk: ["uk-UA-PolinaNeural", "uk-UA-OstapNeural"],
  ja: ["ja-JP-NanamiNeural", "ja-JP-KeitaNeural"],
  ko: ["ko-KR-SunHiNeural", "ko-KR-InJoonNeural"],
  zh: ["zh-CN-XiaoxiaoNeural", "zh-CN-YunxiNeural"],
  tr: ["tr-TR-EmelNeural", "tr-TR-AhmetNeural"],
  id: ["id-ID-GadisNeural", "id-ID-ArdiNeural"],
  ms: ["ms-MY-YasminNeural", "ms-MY-OsmanNeural"],
  nl: ["nl-NL-ColetteNeural", "nl-NL-MaartenNeural"],
  pl: ["pl-PL-ZofiaNeural", "pl-PL-MarekNeural"],
  sv: ["sv-SE-SofieNeural", "sv-SE-MattiasNeural"],
  no: ["nb-NO-PernilleNeural", "nb-NO-FinnNeural"],
  da: ["da-DK-ChristelNeural", "da-DK-JeppeNeural"],
  fi: ["fi-FI-NooraNeural", "fi-FI-HarriNeural"],
  cs: ["cs-CZ-VlastaNeural", "cs-CZ-AntoninNeural"],
  el: ["el-GR-AthinaNeural", "el-GR-NestorasNeural"],
  hu: ["hu-HU-NoemiNeural", "hu-HU-TamasNeural"],
  ro: ["ro-RO-AlinaNeural", "ro-RO-EmilNeural"],
  vi: ["vi-VN-HoaiMyNeural", "vi-VN-NamMinhNeural"],
  th: ["th-TH-PremwadeeNeural", "th-TH-NiwatNeural"],
  ca: ["ca-ES-JoanaNeural", "ca-ES-EnricNeural"],
  hr: ["hr-HR-GabrijelaNeural", "hr-HR-SreckoNeural"],
};

/** Return "male" or "female", or "" for any voice. */
const normalizeGender = (value) => {
  const text = String(value ?? "").trim().toLowerCase();
  return text === "male" || text === "female" ? text : "";
};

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
 * Pick a voice that speaks a language, using a preferred voice first and then
 * any voice with a matching locale (for example "hi-IN-..." for "hi").
 * An optional gender ("male" or "female") filters the voices.
 * @param {Array<{name: string, locale?: string, gender?: string}>} voices
 * @param {string} language ISO 639-1 code like "hi"
 * @param {string} [gender] "male", "female" or empty for any
 * @returns {string|null}
 */
export function pickVoiceForLanguage(voices, language, gender) {
  const list = Array.isArray(voices) ? voices : [];
  const code = String(language ?? "").toLowerCase();
  if (!code) return null;
  const wanted = normalizeGender(gender);
  const matchesGender = (voice) => !wanted || String(voice.gender ?? "").toLowerCase() === wanted;
  const candidates = list.filter((voice) =>
    String(voice.locale ?? "")
      .toLowerCase()
      .startsWith(`${code}-`),
  );
  if (candidates.length === 0) return null;
  const pool = wanted ? candidates.filter(matchesGender) : candidates;
  for (const name of PREFERRED_VOICES[code] ?? []) {
    const match = pool.find((voice) => voice.name === name);
    if (match) return match.name;
  }
  if (pool.length > 0) return pool[0].name;
  // No voice of the wanted gender for this language: use the best language voice.
  for (const name of PREFERRED_VOICES[code] ?? []) {
    const match = candidates.find((voice) => voice.name === name);
    if (match) return match.name;
  }
  return candidates[0].name;
}

/**
 * Resolve the voice for some text. "auto" (or no voice) detects the language
 * of the text and picks a matching voice, with an optional gender filter.
 * @param {string} text
 * @param {{voice?: string, gender?: string, voices?: Array<{name: string, locale?: string, gender?: string}>}} [options]
 * @returns {Promise<{voice: string, language: string, gender: string, auto: boolean}>}
 */
export async function resolveVoice(text, options = {}) {
  const requested = typeof options.voice === "string" ? options.voice.trim() : "";
  const gender = normalizeGender(options.gender);
  const { language } = detectTextLanguage(text);
  if (requested && requested !== "auto") {
    return { voice: requested, language, gender, auto: false };
  }
  const voices = options.voices ?? (await listVoices());
  const voice = pickVoiceForLanguage(voices, language, gender) || DEFAULT_VOICE;
  return { voice, language, gender, auto: true };
}

/**
 * Convert text into speech with a chosen voice and language.
 * Voice "auto" detects the text language and picks a matching voice.
 * Text can contain expression tags like [excited] or [sad].
 * Each tagged part is spoken with its own rate, pitch and volume, and the
 * MP3 parts are joined into one file.
 * @param {string} text
 * @param {{voice?: string, gender?: string, voices?: Array<{name: string, locale?: string, gender?: string}>, rate?: string|number, pitch?: string|number, volume?: string|number, autoTag?: boolean}} [options]
 * @returns {Promise<Buffer>} MP3 audio bytes
 */
export async function synthesize(text, options = {}) {
  if (typeof text !== "string" || text.trim() === "") {
    throw new Error("Text is required.");
  }
  let voice = options.voice || DEFAULT_VOICE;
  if (voice === "auto") {
    voice = (
      await resolveVoice(text, { voice: "auto", gender: options.gender, voices: options.voices })
    ).voice;
  }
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

export { DEFAULT_VOICE, autoTagText, detectTextLanguage };
