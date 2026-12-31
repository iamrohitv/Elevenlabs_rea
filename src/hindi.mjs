/**
 * Light text cleanup for Devanagari transcripts.
 * The Hindi Whisper model returns clean words but often adds no punctuation.
 * This module keeps the meaning intact and only fixes spacing and sentence ends.
 */
const QUESTION_WORDS =
  /(?:^|[\s“"'‘])(?:क्या|कौन|कब|कहाँ|कहां|क्यों|क्यो|कैसे|कैसी|कैसा|कितना|कितनी|कितने|किसे|किसका|किसकी|किसने|कौनसा|कौन-सा)(?=[\s?।!,."”']|$)/;

/** Return true when the text has at least one Devanagari character. */
export const hasDevanagari = (text) => /[\u0900-\u097F]/.test(String(text ?? ""));

/** Return true when a sentence looks like a question. */
export const isQuestion = (text) => {
  const value = String(text ?? "").trim();
  return /\?\s*$/.test(value) || QUESTION_WORDS.test(value);
};

/** Remove a word repeated right after itself, e.g. "मैं मैं". */
const removeStutter = (text) => {
  const words = text.split(/\s+/);
  const out = [];
  for (const word of words) {
    if (out.length > 0 && out.at(-1).toLowerCase() === word.toLowerCase()) continue;
    out.push(word);
  }
  return out.join(" ");
};

/**
 * Clean a Hindi sentence: fix spaces, add a danda or question mark when the
 * sentence has no ending punctuation, and keep any quotes that the model gave.
 * @param {string} input
 * @returns {string}
 */
export function polishHindiText(input) {
  let text = String(input ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";
  text = text.replace(/\s+([,.;:!?।])/g, "$1").replace(/([।!?])\1+/g, "$1");
  text = removeStutter(text);
  if (hasDevanagari(text)) {
    // A full stop after Hindi words becomes a Devanagari danda.
    text = text.replace(/\.(?=\s|$)/g, "।");
    text = text.replace(/\s+।/g, "।");
  }
  if (!/[.!?।…]["'”’)\]]?$/.test(text)) {
    text += isQuestion(text) ? "?" : "।";
  }
  return text;
}
