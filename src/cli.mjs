#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import {
  listVoices,
  synthesize,
  autoTagText,
  resolveVoice,
  resolveTtsEngine,
  DEFAULT_VOICE,
} from "./tts.mjs";
import { listExpressionTags } from "./tags.mjs";
import { transcribeFile } from "./stt.mjs";

try {
  process.loadEnvFile();
} catch {
  // No .env file: use the process environment only.
}

const args = process.argv.slice(2);
const [command, ...rest] = args;

const takeFlag = (name, fallback) => {
  const index = rest.indexOf(name);
  if (index === -1) return fallback;
  const value = rest[index + 1];
  rest.splice(index, value === undefined ? 1 : 2);
  return value ?? fallback;
};
const hasFlag = (name) => {
  const index = rest.indexOf(name);
  if (index === -1) return false;
  rest.splice(index, 1);
  return true;
};

const usage = `Usage:
  node src/cli.mjs voices [--engine auto|gemini|edge] [--json]
  node src/cli.mjs tts "text" [--engine auto|gemini|edge] [--voice auto|Kore|${DEFAULT_VOICE}] [--gender male|female] [--rate +0%] [--pitch +0Hz] [--volume +0%] [--auto-tag] [--out out.mp3]
  node src/cli.mjs stt <audio-file> [--language auto|<code>] [--out prefix]

Examples:
  node src/cli.mjs tts "Hello, this is my own free voice." --voice en-US-AriaNeural --out hello.mp3
  node src/cli.mjs tts "[thoughtful] Hello there. [whisper] Keep it down." --engine gemini --out tagged.mp3
  node src/cli.mjs stt hello.mp3 --out hello`;

if (!command || command === "--help" || command === "-h") {
  console.log(usage);
  process.exit(command ? 0 : 1);
}

try {
  if (command === "voices") {
    const json = hasFlag("--json");
    const engine = takeFlag("--engine", "auto");
    const active = resolveTtsEngine(engine);
    const voices = await listVoices({ engine: active });
    if (json) {
      console.log(JSON.stringify(voices, null, 2));
    } else {
      console.log(`${voices.length} voices (${active === "gemini" ? "gemini" : "edge"})`);
      console.log(active === "gemini" ? "name\tgender\tlabel" : "name\tlocale\tgender");
      for (const voice of voices) {
        console.log(
          active === "gemini"
            ? `${voice.name}\t${voice.gender}\t${voice.label}`
            : `${voice.name}\t${voice.locale}\t${voice.gender}`,
        );
      }
    }
  } else if (command === "tts") {
    const text = rest.find((value) => !value.startsWith("--") && !value.startsWith("+"));
    const voice = takeFlag("--voice", "auto");
    const gender = takeFlag("--gender", "any");
    const engine = takeFlag("--engine", "auto");
    const rate = takeFlag("--rate", "+0%");
    const pitch = takeFlag("--pitch", "+0Hz");
    const volume = takeFlag("--volume", "+0%");
    const autoTag = hasFlag("--auto-tag");
    const out = takeFlag("--out", "speech.mp3");
    if (!text) throw new Error('Text is required: node src/cli.mjs tts "your text"');
    const resolved = await resolveVoice(text, { voice, gender, engine });
    const audio = await synthesize(text, {
      voice: resolved.voice,
      rate,
      pitch,
      volume,
      autoTag,
      engine: resolved.engine,
    });
    await writeFile(out, audio);
    if (autoTag) console.log(`Tagged text: ${autoTagText(text).tagged}`);
    const autoNote = resolved.auto ? `, language ${resolved.language} auto-detected` : "";
    const engineName = resolved.engine === "gemini" ? "gemini" : "edge";
    console.log(`Saved ${out} (${audio.length} bytes, ${engineName} voice ${resolved.voice}${autoNote})`);
    const sourceText = autoTag ? autoTagText(text).tagged : text;
    const appliedTags = listExpressionTags(sourceText);
    if (appliedTags.length > 0) console.log(`Tags applied: ${appliedTags.join(", ")}`);
  } else if (command === "stt") {
    const file = rest.find((value) => !value.startsWith("--"));
    const language = takeFlag("--language", "auto");
    const out = takeFlag("--out", null);
    if (!file) throw new Error("Audio file is required: node src/cli.mjs stt <file>");
    if (!existsSync(file)) throw new Error(`File not found: ${file}`);
    const result = await transcribeFile(file, { language });
    const languageNote = result.languageAuto
      ? `language: ${result.language} (auto-detected)`
      : `language: ${result.language}`;
    if (out) {
      await writeFile(`${out}.txt`, result.txt);
      await writeFile(`${out}.srt`, result.srt);
      console.log(`Saved ${out}.txt and ${out}.srt (${languageNote})`);
    } else {
      console.log(`(${languageNote})`);
      console.log(result.text);
      console.log("\n--- SRT ---\n" + result.srt);
    }
  } else {
    console.error(`Unknown command: ${command}\n\n${usage}`);
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
