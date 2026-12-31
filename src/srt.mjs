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

/** Clean text so one caption cue stays on one line. */
const cleanCueText = (text) =>
  String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Build an SRT subtitle document from timed chunks.
 * @param {Array<{text: string, start: number, end: number}>} chunks
 * @returns {string}
 */
export function buildSrt(chunks) {
  const cues = chunks
    .map((chunk) => ({
      text: cleanCueText(chunk.text),
      start: Math.max(0, Number(chunk.start) || 0),
      end: Math.max(Number(chunk.start) || 0, Number(chunk.end) || 0),
    }))
    .filter((chunk) => chunk.text !== "");

  return cues
    .map((cue, index) => {
      const start = formatTimestamp(cue.start);
      const end = formatTimestamp(cue.end);
      return `${index + 1}\n${start} --> ${end}\n${cue.text}\n`;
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
