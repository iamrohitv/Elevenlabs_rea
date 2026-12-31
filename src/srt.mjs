/** Subtitle limits: two short lines per cue. */
const MAX_LINE = 42;
const MAX_LINES = 2;
const MAX_CUE = MAX_LINE * MAX_LINES;

/** Format seconds as an SRT timestamp: HH:MM:SS,mmm */
export function formatTimestamp(seconds) {
  const totalMs = Math.max(0, Math.round(Number(seconds) * 1000));
  const ms = totalMs % 1000;
  const totalSeconds = Math.floor(totalMs / 1000);
  const s = totalSeconds % 60;
  const m = Math.floor(totalSeconds / 60) % 60;
  const h = Math.floor(totalSeconds / 3600);
  const pad = (value, size = 2) => String(value).padStart(size, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

/** Clean text so a caption cue has single spaces. */
const cleanCueText = (text) =>
  String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Split text into cue-sized parts. Sentence ends start a new cue. A very long
 * sentence is split at word boundaries so each cue stays within two lines.
 */
function splitIntoCues(text) {
  const sentences =
    String(text ?? "")
      .match(/[^.!?।]+[.!?।]*/g)
      ?.map((sentence) => sentence.trim())
      .filter(Boolean) ?? [];
  const units = sentences.length > 0 ? sentences : [text];
  const cues = [];
  for (const unit of units) {
    if (unit.length <= MAX_CUE) {
      cues.push(unit);
      continue;
    }
    const words = unit.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length > MAX_CUE && current) {
        cues.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) cues.push(current);
  }
  return cues;
}

/** Put a cue on one line, or on two balanced lines when it is long. */
function wrapCue(text) {
  if (text.length <= MAX_LINE) return text;
  const words = text.split(" ");
  let best = null;
  for (let i = 1; i < words.length; i += 1) {
    const first = words.slice(0, i).join(" ");
    const second = words.slice(i).join(" ");
    if (first.length <= MAX_LINE && second.length <= MAX_LINE) {
      const diff = Math.abs(first.length - second.length);
      if (!best || diff < best.diff) best = { first, second, diff };
    }
  }
  if (best) return `${best.first}\n${best.second}`;
  // A very long word can block a clean split. Break greedily instead.
  let first = "";
  let index = 0;
  for (; index < words.length; index += 1) {
    const candidate = first ? `${first} ${words[index]}` : words[index];
    if (candidate.length > MAX_LINE && first) break;
    first = candidate;
  }
  const second = words.slice(index).join(" ");
  return second ? `${first}\n${second}` : first;
}

/**
 * Build an SRT subtitle document from timed chunks.
 * Cues are sequential, use HH:MM:SS,mmm timestamps, have at most two short
 * lines each, and never overlap.
 * @param {Array<{text: string, start: number, end: number}>} chunks
 * @returns {string}
 */
export function buildSrt(chunks) {
  const items = [];
  let previousEndMs = 0;
  for (const chunk of chunks) {
    const text = cleanCueText(chunk.text);
    if (text === "") continue;
    let startMs = Math.max(previousEndMs, Math.round(Math.max(0, Number(chunk.start) || 0) * 1000));
    const rawEndMs = Math.round(Math.max(0, Number(chunk.end) || 0) * 1000);
    let endMs = Math.max(startMs + 100, rawEndMs);
    const parts = splitIntoCues(text);
    const weights = parts.map((part) => Math.max(1, part.length));
    const total = weights.reduce((sum, value) => sum + value, 0);
    const span = endMs - startMs;
    let accumulated = 0;
    let cursor = startMs;
    parts.forEach((part, index) => {
      accumulated += weights[index];
      const partEnd =
        index === parts.length - 1
          ? endMs
          : Math.min(endMs, Math.max(cursor + 100, Math.round(startMs + (span * accumulated) / total)));
      items.push({ text: wrapCue(part), startMs: cursor, endMs: Math.max(cursor + 100, partEnd) });
      cursor = partEnd;
    });
    previousEndMs = Math.max(previousEndMs, endMs);
  }

  // Keep cues ordered and non-overlapping after rounding.
  for (let i = 1; i < items.length; i += 1) {
    if (items[i].startMs < items[i - 1].endMs) {
      items[i].startMs = items[i - 1].endMs;
      if (items[i].endMs <= items[i].startMs) items[i].endMs = items[i].startMs + 100;
    }
  }

  return items
    .map((item, index) => {
      const start = formatTimestamp(item.startMs / 1000);
      const end = formatTimestamp(item.endMs / 1000);
      return `${index + 1}\n${start} --> ${end}\n${item.text}\n`;
    })
    .join("\n");
}

/**
 * Build TXT from plain text or chunks.
 * @param {string} text
 * @returns {string}
 */
export function buildTxt(text) {
  return String(text ?? "").trim() + "\n";
}
