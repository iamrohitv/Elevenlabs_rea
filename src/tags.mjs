/**
 * Expression tags for TTS text, e.g. [excited], [sad], [whisper].
 * The free Microsoft Edge TTS engine has no real emotion styles, so each tag
 * maps to prosody changes (rate %, pitch Hz, volume %) on that part of the text.
 */
export const EXPRESSIONS = {
  neutral: { rate: 0, pitch: 0, volume: 0 },
  calm: { rate: -8, pitch: -3, volume: -5 },
  happy: { rate: 10, pitch: 8, volume: 5 },
  excited: { rate: 25, pitch: 18, volume: 15 },
  sad: { rate: -20, pitch: -12, volume: -15 },
  angry: { rate: 18, pitch: 12, volume: 25 },
  whisper: { rate: -15, pitch: -5, volume: -60 },
  surprised: { rate: 15, pitch: 18, volume: 10 },
  scared: { rate: 20, pitch: 12, volume: -10 },
  laughs: { rate: 15, pitch: 12, volume: 10 },
  sighs: { rate: -15, pitch: -8, volume: -15 },
};

export const EXPRESSION_TAGS = Object.keys(EXPRESSIONS);

/** Common spelling variants that map to a supported tag. */
const TAG_ALIASES = {
  normal: "neutral",
  laughing: "laughs",
  laugh: "laughs",
  funny: "laughs",
  sigh: "sighs",
  sighing: "sighs",
  whispering: "whisper",
  quiet: "whisper",
  soft: "whisper",
  anger: "angry",
  mad: "angry",
  sadness: "sad",
  cry: "sad",
  crying: "sad",
  fear: "scared",
  afraid: "scared",
  fearfully: "scared",
  surprise: "surprised",
  surprisedly: "surprised",
  excitement: "excited",
  exciting: "excited",
  joy: "happy",
  cheerful: "happy",
  happily: "happy",
  relaxing: "calm",
  peacefully: "calm",
};

/** Return the canonical tag name, or null when the name is not supported. */
export function normalizeExpressionTag(name) {
  const key = String(name ?? "").trim().toLowerCase();
  if (Object.hasOwn(EXPRESSIONS, key)) return key;
  return TAG_ALIASES[key] ?? null;
}

const TAG_REGEX = /\[([A-Za-z]+)\]/g;

/**
 * Feeling-word rules. Each tag has patterns for English, Devanagari Hindi and
 * Latin-script Hinglish. A sentence scores two points per matched pattern; the
 * tag with the highest score wins. Order is the tie-breaker.
 */
const CUE_RULES = [
  {
    tag: "laughs",
    patterns: [
      /\b(?:ha(?:ha)+|he(?:he)+|hi(?:hi)+|haha|hehe|lol|lmao|rofl|chuckle|chuckling|giggle|giggling|laugh(?:s|ing|ed)?|laughter|funny|joke(?:s|d)?|kidding)\b|😂|🤣/i,
      /हा\s*हा|हाहा|हँस|हंस|हँसी|हंसी|खिलखिला|ठहाका|मज़ाक|मजाक|मज़ाक़/,
      /\b(?:hasi|hansi|hasna|hasne|mazak|mazaak|thahaka|khilkhila|hansna)\b/i,
    ],
  },
  {
    tag: "sighs",
    patterns: [
      /\b(?:sigh(?:s|ed|ing)?|uff+|oof|ugh+|alas|what a day|so tired|tired|exhausted|worn out|give up|fed up|sleepy|bored|nothing to do|oh well|never mind|whatever)\b|😮‍💨|😔/i,
      /उफ़|उफ|हाय|हाए|आह|आहें|थक|थका|थकी|ऊह|उबाऊ|बोर|नींद|हूँ\s*$|😮‍💨|😔/,
      /\b(?:uff|uffo|ufff|haye|haaye|thak|thaka|thaki|aah|haah|neend|bore|bor|kya din tha|chhodo)\b/i,
    ],
  },
  {
    tag: "whisper",
    patterns: [
      /\b(?:whisper(?:s|ed|ing)?|quietly|secret(?:s|ly)?|psst|shh+|softly|hushed|under (?:my|your) breath|don'?t tell|keep it down|lower your voice|between us|murmur(?:s|ed|ing)?|mumble|confession|top secret|personal)\b|🤫/i,
      /धीरे\s*से|चुपके|श्श|राज़|गुप्त|कान\s*में|फुसफुसा|चुपचाप|किसी\s*को\s*मत\s*बताना|🤫/,
      /\b(?:dheere se|dhire se|chupke|chupke se|shhh|raaz|gupt|fusfusa|kisi ko mat batana)\b/i,
    ],
  },
  {
    tag: "angry",
    patterns: [
      /\b(?:hate|hates|hated|hateful|dislike(?:s|d)?|don'?t like|doesn'?t like|not like|stupid|idiot(?:ic)?|furious|angry|rage|rageful|mad|annoyed|annoying|irritated|irritating|frustrated|frustrating|ridiculous|unacceptable|nonsense|damn|hell|shut up|how dare|never again|betrayed|disgusting|pathetic|fuming|livid|sick of|had enough|that'?s enough|enough of (?:this|that|it)|stop it|terrible|awful|worst|unfair|cheating|liar|lied|lying|selfish|rude|insult(?:ing|ed)?|disrespect(?:ful|ed)?)\b|😡|🤬/i,
      /नफरत|नफ़रत|बेवकूफ|बेवक़ूफ़|गुस्सा|गुस्से|ग़ुस्सा|बकवास|बक़वास|पागल|कमबख्त|कमबख़्त|चिढ़|चिड़चिड़ा|ख़ून|धिक्कार|नाराज़|नाराज|भड़क|चिल्ला|अपमान|बदतमीज़|बदतमीज|गुस्सैल|रोष|क्रोध|क्रोधित|खफा|ख़फ़ा|नापसंद|पसंद\s*नहीं|बेईमान|झूठ|धोखा|अन्याय|बेकार|खराब|बुरा|चुप\s*रहो|बंद\s*करो/,
      /\b(?:nafrat|gussa|gusse|bewakoof|bewaqoof|pagal|bakwas|bakwaas|naraaz|naraz|khafa|chidh|chidhna|chilla|chillana|kambakht|kambaqt|napasand|pasand nahi|bura|bura laga|kharab|beiman|jhooth|dhokha|anyay|bad|badmash|chup raho|band karo)\b/i,
    ],
  },
  {
    tag: "sad",
    patterns: [
      /\b(?:sad|sadly|sadness|sorry|apologize|apology|unfortunately|cry(?:ing|ies|ied)?|tears?|heartbroken|heartbreak|broken heart|miss(?:ing|ed)? you|lonely|alone|grief|grieving|mourn(?:ing)?|depressed|depressing|hopeless|disappointed|disappointing|hurt|hurts|painful|pain|regret(?:s|ted|ting)?|lost|loss|died|death|funeral|sorrow|miserable|upset|not okay|not good|not well|not feeling (?:well|good|okay|ok)|feeling (?:sick|down|bad)|don'?t feel (?:well|good|ok)|sick|ill|unwell|failed|failure|rejected|goodbye|farewell|can'?t do this|no one cares|empty|struggle|difficult)\b|😢|😭|💔|🥺/i,
      /दुखी|दुख|दुःख|उदास|उदासी|रोना|रो\s*रहा|रो\s*रही|आँसू|आंसू|निराश|निराशा|माफ़|माफ|अफ़सोस|अफसोस|याद\s*आ|अकेला|अकेली|अकेलापन|टूट|दर्द|गम|ग़म|सिसक|शोक|बेरहम|बुरा\s*लग|दिल\s*दुख|व्यथित|आहत|भावुक|तन्हा|असफल|हार|तकलीफ|दुखद|पछतावा|मन\s*नहीं\s*लग|दिल\s*नहीं\s*लग|तबीयत\s*ठीक\s*नहीं|तबीयत\s*खराब|बुरा|😢|😭|💔|🥺/,
      /\b(?:dukhi|dukh|udaas|udas|rona|ro raha|ro rahi|aansu|ansu|nirash|niraash|maaf|maf|afsos|yad a|yaad a|akela|akeli|akelapan|tanha|dard|gam|gum|sisak|bura laga|bura lga|bewafa|dil tut|dil toot|asafal|haar|takleef|pachhtava|bura|tabiyat thik nahi|tabiyat kharab|mann nahi lag|man nahi lag)\b/i,
    ],
  },
  {
    tag: "scared",
    patterns: [
      /\b(?:scared|scary|afraid|fear(?:s|ful|ing)?|terrified|terrifying|frightened|frightening|panic(?:king)?|nervous|anxious|anxiety|worried|worry|worries|help me|danger(?:ous)?|emergency|horror|horrible|nightmare|trembling|shaking|run away|don'?t hurt|oh no|save me|protect me|please help|ghost|haunted|monster|accident)\b|😨|😱|😰/i,
      /डर|डरा|डरी|बहुत\s*डर|भय|भयभीत|भयानक|खौफ|ख़ौफ़|घबरा|घबराहट|बचाओ|खतरा|ख़तरा|मुसीबत|आतंक|दहशत|सनसनी|काँप|कांप|सहम|चिंता|उद्विग्न|बेचैन|भूत|परेशान|😨|😱|😰/,
      /\b(?:dar|darr|dara|dari|bhay|ghabra|ghabrahat|bachao|khatra|khatara|musibat|aatank|kanp|kanpna|chinta|saham|bechain|pareshan|pareshaan|pareshani|aafat|bhoot)\b/i,
    ],
  },
  {
    tag: "surprised",
    patterns: [
      /\b(?:surpris(?:e|ed|ing)|shock(?:ed|ing)?|unbelievable|unexpected|suddenly|no way|oh my god|omg|whoa|what the|wait what|are you serious|can'?t believe|i can'?t believe|what a (?:surprise|shock)|for real|huh)\b|😲|😯|😮/i,
      /आश्चर्य|हैरान|हैरानी|हैरत|चौंका|चौंक|चौंकाने|अचानक|सच\s*में|ओहो|अरे\s*वाह|क्या\s*बात|विस्मय|विस्मित|अचंभा|अचंभित|आश्चर्यचकित|😲|😯|😮/,
      /\b(?:hairan|hairani|chaunka|chaunk|chaunkana|achanak|sach me|oho|are wah|kya baat)\b/i,
    ],
  },
  {
    tag: "excited",
    patterns: [
      /\b(?:wow|woah|woohoo|amazing|awesome|yay|hooray|incredible|fantastic|brilliant|excellent|thrilling|thrilled|can'?t wait|so excited|excited|exciting|so good|the best|best ever|love it|unreal|epic|legendary|congrat(?:s|ulations)|let'?s go|finally|yeah|yes+|bravo|proud|adventure|celebration|party|festival|first time)\b|!{2,}|🎉|😃|😀|🥳/i,
      /वाह|अद्भुत|शानदार|जबरदस्त|ज़बरदस्त|कमाल|बढ़िया|धमाका|उत्साह|उत्साहित|उत्तेजित|मज़ेदार|मजेदार|जोश|शाबाश|बधाई|हुर्रे|हर्ष|उल्लास|प्रफुल्लित|उत्सव|त्योहार|पार्टी|यात्रा|जीत|सफलता|!{2,}|🎉|😃|😀|🥳/,
      /\b(?:zabardast|jabardast|kamal|kamaal|badhiya|mazedaar|josh|shabash|badhai|hurray|hurrae|jaldi|party|tyohar|jeet|safalta|ghoomne|maza aaya|pehli baar)\b/i,
    ],
  },
  {
    tag: "happy",
    patterns: [
      /\b(?:happy|happily|happiness|glad|joy(?:ful)?|smil(?:e|es|ing)|delighted|pleased|love|lovely|loving|wonderful|great|beautiful|perfect|sweet|kind|like|likes|liked|adore|favorite|favourite|cool|good|thank you|thanks|thankful|grateful|appreciate|blessed|cheerful|good news|nice|enjoy(?:ed|ing)?|fun|celebrate|warm|hug|win|won|winner|success(?:ful)?|achievement|promotion|holiday|vacation|birthday|wedding|gift)\b|😊|🙂|😄|❤️|💖|🥰/i,
      /खुश|ख़ुश|खुशी|ख़ुशी|प्रसन्न|प्रसन्नता|आनंद|आनन्द|मज़ा|मजा|प्यार|प्यारा|स्नेह|धन्यवाद|शुक्रिया|अच्छा|अच्छी|अच्छे|सुंदर|मीठा|हँस|हंस|उमंग|जश्न|मुबारक|बधाई|सुख|हँसमुख|हंसमुख|पसंद|पसंदीदा|भाता|भाती|सुखद|मस्त|तारीफ|मन\s*लग|😊|🙂|😄|❤️|💖|🥰/,
      /\b(?:khush|khushi|prasann|anand|maza|mazaa|pyar|pyaar|mohabbat|ishq|shukriya|dhanyavad|dhanyawad|achha|accha|acha|acchi|acche|sundar|meetha|umang|mubarak|pasand|pasandida|mast|tareef|khushi hui|muskura|dosti|maza aaya)\b/i,
    ],
  },
  {
    tag: "calm",
    patterns: [
      /\b(?:calm|calmly|relax|relaxed|relaxing|breathe|breathing|peaceful|peace|slowly|gentle|gently|soothing|quiet|quietly|serene|it'?s okay|it'?s fine|no worries|take it easy|feel better|slow down|don'?t worry|all good|alright|fine|okay|ok|that'?s okay|stay|trust|comfort(?:able)?)\b|😌|🧘/i,
      /शांत|शान्त|शांति|आराम|आरामदायक|सुकून|धैर्य|ठहर|धीरे\s*से|घबराओ\s*मत|कोई\s*बात\s*नहीं|साँस|सांस|आराम\s*से|मन\s*को|सहज|कोमल|मधुर|धीमे|ठीक|ठीक\s*है|ठीक\s*हूँ|सादा|चिंता\s*मत|😌|🧘/,
      /\b(?:shant|shaant|aaram|aram|sukoon|sukun|dhairya|thehar|dheere se|dhire se|ghabrao mat|koi baat nahi|saans|sans|bilkul thik|sab thik|thik|thik hai|tension mat lo)\b/i,
    ],
  },
];

/** Return true when a bracket tag name is supported. */
export const isExpressionTag = (name) => normalizeExpressionTag(name) !== null;

/** List the valid bracket tags in text, in order, without duplicates. */
export function listExpressionTags(text) {
  const tags = [];
  for (const match of String(text ?? "").matchAll(TAG_REGEX)) {
    const name = normalizeExpressionTag(match[1]);
    if (name && !tags.includes(name)) tags.push(name);
  }
  return tags;
}

/**
 * Pick the expression tag that fits a sentence, or null when nothing matches.
 * Feeling words score by tag; sentence punctuation adds mood cues:
 * "!" -> excited, "?" -> surprised, "..." -> calm. Feeling words count more
 * than punctuation, so "I am happy!" stays happy and "Wow, amazing!" is excited.
 */
export function detectExpression(sentence) {
  const text = String(sentence ?? "");
  if (text.trim() === "") return null;
  const scores = new Map();
  const add = (tag, points) => {
    if (points > 0) scores.set(tag, (scores.get(tag) ?? 0) + points);
  };

  for (const rule of CUE_RULES) {
    let hits = 0;
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) hits += 1;
    }
    add(rule.tag, hits * 2);
  }

  // Logical mood from punctuation.
  const exclamations = (text.match(/!/g) ?? []).length;
  if (exclamations >= 2) add("excited", 2);
  else if (exclamations === 1) add("excited", 1);
  if (/\?/.test(text)) add("surprised", 1);
  if (/\.{3,}|…/.test(text)) add("calm", 1);

  // ALL CAPS words often mean shouting or strong feeling.
  const caps = text.match(/\b[A-Z]{3,}\b/g);
  if (
    caps &&
    caps.some((word) => word.length >= 4) &&
    !/\b(?:TTS|STT|API|HTTP|HTML|JSON|MP3|SRT|URL|SDK)\b/.test(caps.join(" "))
  ) {
    if (/angry|hate|stupid|stop|no|never|damn|shut/i.test(text)) add("angry", 2);
    else add("excited", 1);
  }

  let bestTag = null;
  let bestScore = 0;
  for (const rule of CUE_RULES) {
    const score = scores.get(rule.tag) ?? 0;
    if (score > bestScore) {
      bestScore = score;
      bestTag = rule.tag;
    }
  }
  return bestScore > 0 ? bestTag : null;
}

/** Fallback tag from punctuation so every sentence gets a tag. */
const fallbackExpression = (sentence) => {
  const text = String(sentence ?? "").trim();
  if (/!+$/.test(text)) return "excited";
  if (/(?:\?|？)$/.test(text)) return "surprised";
  return "calm";
};

/** Split text into sentences, keeping punctuation. */
const splitSentences = (text) =>
  String(text).match(/[^.!?।\n]+[.!?।]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];

/**
 * Add expression tags automatically, one tag at the start of each sentence.
 * A sentence uses the best feeling-word match when found, otherwise the
 * punctuation decides ("!" -> excited, "?" -> surprised, plain statement ->
 * calm) so auto-tag never dumps plain text into neutral. Existing tags are kept.
 * @param {string} text
 * @returns {{tagged: string, tags: string[]}}
 */
export function autoTagText(text) {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return { tagged: String(text ?? "").trim(), tags: [] };
  const tags = [];
  const parts = sentences.map((sentence) => {
    const existing = /^\[([A-Za-z]+)\]/.exec(sentence);
    const existingName = existing ? normalizeExpressionTag(existing[1]) : null;
    if (existingName) {
      if (!tags.includes(existingName)) tags.push(existingName);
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
    const name = normalizeExpressionTag(match[1]);
    if (!name) continue;
    const before = source.slice(lastIndex, match.index).trim();
    if (before) segments.push({ tag: currentTag, text: before });
    currentTag = name;
    lastIndex = match.index + match[0].length;
  }
  const rest = source.slice(lastIndex).trim();
  if (rest) segments.push({ tag: currentTag, text: rest });
  return segments;
}
