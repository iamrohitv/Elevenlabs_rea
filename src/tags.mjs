/**
 * Expression tags for TTS text, e.g. [excited], [sad], [whisper].
 * The free Microsoft Edge TTS engine has no real emotion styles, so each tag
 * maps to prosody changes (rate %, pitch Hz, volume %) on that part of the text.
 */
export const EXPRESSIONS = {
  neutral: { rate: 0, pitch: 0, volume: 0 },
  calm: { rate: -5, pitch: -2, volume: 0 },
  happy: { rate: 8, pitch: 6, volume: 5 },
  excited: { rate: 15, pitch: 10, volume: 10 },
  sad: { rate: -12, pitch: -8, volume: -10 },
  angry: { rate: 10, pitch: 5, volume: 15 },
  whisper: { rate: -10, pitch: -3, volume: -45 },
  surprised: { rate: 8, pitch: 12, volume: 5 },
  scared: { rate: 12, pitch: 8, volume: -15 },
  laughs: { rate: 8, pitch: 8, volume: 5 },
  sighs: { rate: -10, pitch: -6, volume: -10 },
};

export const EXPRESSION_TAGS = Object.keys(EXPRESSIONS);

const TAG_REGEX = /\[([A-Za-z]+)\]/g;

/** Rules that pick one expression tag for a sentence. Order matters. */
const DETECT_RULES = [
  // English + Hinglish cues
  ["laughs", /\b(?:ha(?:ha)+|he(?:he)+|hi(?:hi)+|lol|lmao|rofl|haha)\b|😂|🤣/i],
  ["sighs", /\b(?:sighs?|uff+|oof|alas|haaye|haye)\b|😮‍💨/i],
  ["whisper", /\b(?:whispers?|whispering|quietly|secret|psst|shh+)\b|🤫/i],
  ["angry", /\b(?:hate|stupid|idiot|furious|angry|damn|never again|nonsense)\b|😡|🤬/i],
  ["sad", /\b(?:sad|sorry|unfortunately|crying|tears|heartbroken|miss you)\b|😢|😭|💔/i],
  ["scared", /\b(?:scared|afraid|terrified|help me|panic)\b|😨|😱/i],
  ["excited", /\b(?:wow|amazing|awesome|yay|hooray|incredible|fantastic|can'?t wait)\b|!{2,}|🎉|😃|😀/i],
  ["happy", /\b(?:happy|glad|love|great|wonderful|thank you|thanks)\b|😊|🙂/i],
  ["calm", /\b(?:calm|relax|breathe|slowly|peaceful)\b/i],
  // Hindi (Devanagari) cues. Devanagari has no word boundary, so match words.
  ["laughs", /हाहा|हा\s*हा|हँस|हंस|हँसी|हंसी|खिलखिला/],
  ["sighs", /उफ़|उफ|हाय|हाए|आह|हूँ\s*$|😮‍💨/],
  ["whisper", /धीरे\s*से|चुपके|श्श|राज़|गुप्त|कान\s*में/],
  ["angry", /नफरत|बेवकूफ|गुस्सा|बकवास|पागल|कमबख्त|चिढ़|गुस्से/],
  ["sad", /दुखी|दुख|माफ़|माफ|रोना|रो\s*रहा|आँसू|आंसू|उदास|याद\s*आ/],
  ["scared", /डरा|डर\s*लग|बहुत\s*डर|भय|बचाओ|घबरा/],
  ["excited", /वाह|अद्भुत|शानदार|जबरदस्त|ज़बरदस्त|कमाल|बढ़िया|धमाका|!{2,}/],
  ["happy", /खुश|प्यार|बहुत\s*अच्छा|धन्यवाद|शुक्रिया|आनंद|मज़ा|मजा|बधाई/],
  ["calm", /शांत|शान्त|आराम|सुकून|ठहर|धीरे\s*से/],
];

/** Return true when a bracket tag name is supported. */
export const isExpressionTag = (name) => Object.hasOwn(EXPRESSIONS, String(name).toLowerCase());

/** Pick the expression tag that fits a sentence, or null. */
export function detectExpression(sentence) {
  const text = String(sentence ?? "");
  for (const [tag, pattern] of DETECT_RULES) {
    if (pattern.test(text)) return tag;
  }
  return null;
}

/** Fallback tag from punctuation so every sentence gets a tag. */
const fallbackExpression = (sentence) => {
  const text = String(sentence ?? "").trim();
  if (/!+$/.test(text)) return "excited";
  if (/(?:\?|？)$/.test(text)) return "surprised";
  return "neutral";
};

/** Split text into sentences, keeping punctuation. */
const splitSentences = (text) =>
  String(text).match(/[^.!?।\n]+[.!?।]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];

/**
 * Add expression tags automatically, one tag at the start of each sentence.
 * A sentence uses an emotion word when found, otherwise the punctuation decides
 * ("!" -> excited, "?" -> surprised, else neutral) so the button always adds tags.
 * Existing tags are kept.
 * @param {string} text
 * @returns {{tagged: string, tags: string[]}}
 */
export function autoTagText(text) {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return { tagged: String(text ?? "").trim(), tags: [] };
  const tags = [];
  const parts = sentences.map((sentence) => {
    const existing = /^\[([A-Za-z]+)\]/.exec(sentence);
    if (existing && isExpressionTag(existing[1])) {
      const name = existing[1].toLowerCase();
      if (!tags.includes(name)) tags.push(name);
      return sentence;
    }
    const tag = detectExpression(sentence) ?? fallbackExpression(sentence);
    if (!tags.includes(tag)) tags.push(tag);
    return `[${tag}] ${sentence}`;
  });
  return { tagged: parts.join(" "), tags };
}

/**
 * Split text with tags into speech segments: [{ tag, text }].
 * A tag applies to the text after it, up to the next tag. Unknown brackets
 * stay as literal text.
 * @param {string} text
 * @returns {Array<{tag: string, text: string}>}
 */
export function parseSegments(text) {
  const source = String(text ?? "");
  const segments = [];
  let currentTag = "neutral";
  let lastIndex = 0;
  TAG_REGEX.lastIndex = 0;
  let match;
  while ((match = TAG_REGEX.exec(source)) !== null) {
    const name = match[1].toLowerCase();
    if (!isExpressionTag(name)) continue;
    const before = source.slice(lastIndex, match.index).trim();
    if (before) segments.push({ tag: currentTag, text: before });
    currentTag = name;
    lastIndex = match.index + match[0].length;
  }
  const rest = source.slice(lastIndex).trim();
  if (rest) segments.push({ tag: currentTag, text: rest });
  return segments;
}
