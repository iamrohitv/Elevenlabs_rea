/**
 * Audio tags for TTS text, modelled on ElevenLabs v3-style inline audio tags
 * (for example [excited], [whisper], [curious], [sarcastic], [pause]).
 * The free Microsoft Edge TTS engine has no real emotion styles, so each tag
 * maps to strong prosody changes (rate %, pitch Hz, volume %) on that part of
 * the text. Pause tags insert real silence.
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
  "exhales sharply": { rate: -12, pitch: -6, volume: -10 },
  "inhales deeply": { rate: -8, pitch: 2, volume: -5 },
  "clears throat": { rate: -6, pitch: -4, volume: 0 },
  sniffs: { rate: -4, pitch: 0, volume: -8 },
  coughs: { rate: 5, pitch: -2, volume: 8 },
  // ElevenLabs v3-style tags with their own voice change.
  curious: { rate: 5, pitch: 10, volume: 0 },
  sarcastic: { rate: -5, pitch: -8, volume: 0 },
  tired: { rate: -20, pitch: -10, volume: -18 },
  bored: { rate: -15, pitch: -6, volume: -8 },
  nervous: { rate: 20, pitch: 10, volume: -8 },
  confident: { rate: -5, pitch: 4, volume: 10 },
  playful: { rate: 15, pitch: 14, volume: 5 },
  dramatic: { rate: 5, pitch: 14, volume: 15 },
  crying: { rate: -18, pitch: 6, volume: -18 },
  disgusted: { rate: -10, pitch: -8, volume: 0 },
  relieved: { rate: -8, pitch: -4, volume: -8 },
  disappointed: { rate: -15, pitch: -8, volume: -12 },
  shy: { rate: -10, pitch: 6, volume: -20 },
  flirty: { rate: -5, pitch: 8, volume: -5 },
  serious: { rate: -10, pitch: -4, volume: 5 },
  warm: { rate: -5, pitch: 2, volume: 0 },
  proud: { rate: 5, pitch: 6, volume: 12 },
  hopeful: { rate: 3, pitch: 6, volume: 2 },
  embarrassed: { rate: 10, pitch: 8, volume: -12 },
  thoughtful: { rate: -10, pitch: 0, volume: -8 },
  confused: { rate: 5, pitch: 8, volume: 0 },
  annoyed: { rate: 10, pitch: 5, volume: 10 },
  frustrated: { rate: 15, pitch: 8, volume: 18 },
  yelling: { rate: 20, pitch: 20, volume: 35 },
  shouting: { rate: 15, pitch: 16, volume: 30 },
  gasps: { rate: 10, pitch: 20, volume: 10 },
  chuckles: { rate: 12, pitch: 8, volume: 5 },
  giggles: { rate: 18, pitch: 15, volume: 5 },
  yawns: { rate: -18, pitch: -10, volume: -20 },
  groans: { rate: -12, pitch: -10, volume: -10 },
};

export const EXPRESSION_TAGS = Object.keys(EXPRESSIONS);

/** Pause tags -> silence length in milliseconds. */
export const PAUSE_TAGS = {
  pause: 350,
  "short pause": 180,
  "long pause": 800,
};

/** Common spelling variants that map to a supported tag. */
const TAG_ALIASES = {
  normal: "neutral",
  default: "neutral",
  plain: "neutral",
  laughing: "laughs",
  laugh: "laughs",
  funny: "laughs",
  chuckle: "chuckles",
  chuckling: "chuckles",
  giggle: "giggles",
  giggling: "giggles",
  sigh: "sighs",
  sighing: "sighs",
  exhale: "exhales sharply",
  exhales: "exhales sharply",
  "exhale sharply": "exhales sharply",
  "breathes out": "exhales sharply",
  "breath out": "exhales sharply",
  "let out a breath": "exhales sharply",
  inhale: "inhales deeply",
  inhales: "inhales deeply",
  "inhale deeply": "inhales deeply",
  "breathes in": "inhales deeply",
  "breath in": "inhales deeply",
  "clear throat": "clears throat",
  "clears throat": "clears throat",
  sniff: "sniffs",
  sniffing: "sniffs",
  cough: "coughs",
  coughing: "coughs",
  whispering: "whisper",
  whispers: "whisper",
  quiet: "whisper",
  soft: "whisper",
  hushed: "whisper",
  muted: "whisper",
  anger: "angry",
  mad: "angry",
  furious: "angry",
  rage: "angry",
  sadness: "sad",
  sadly: "sad",
  fear: "scared",
  afraid: "scared",
  fearfully: "scared",
  panicked: "scared",
  panic: "scared",
  terrified: "scared",
  surprise: "surprised",
  surprisedly: "surprised",
  shocked: "surprised",
  shock: "surprised",
  excitement: "excited",
  exciting: "excited",
  excitedly: "excited",
  joy: "happy",
  cheerful: "happy",
  happily: "happy",
  relaxing: "calm",
  peacefully: "calm",
  peaceful: "calm",
  soothing: "calm",
  cry: "crying",
  sobbing: "crying",
  sobs: "crying",
  tears: "crying",
  tiredness: "tired",
  exhausted: "tired",
  sleepy: "tired",
  boring: "bored",
  boredom: "bored",
  inquisitive: "curious",
  curiosity: "curious",
  sarcasm: "sarcastic",
  sarcastically: "sarcastic",
  nervousness: "nervous",
  anxious: "nervous",
  worried: "nervous",
  confidence: "confident",
  confidently: "confident",
  playfully: "playful",
  teasing: "playful",
  dramatically: "dramatic",
  disgust: "disgusted",
  disgusting: "disgusted",
  gross: "disgusted",
  relief: "relieved",
  relievedly: "relieved",
  disappointing: "disappointed",
  shyly: "shy",
  bashful: "shy",
  flirting: "flirty",
  flirtatious: "flirty",
  seriously: "serious",
  warmly: "warm",
  loving: "warm",
  affectionate: "warm",
  pride: "proud",
  proudly: "proud",
  hope: "hopeful",
  hopefully: "hopeful",
  embarrassed: "embarrassed",
  embarrassment: "embarrassed",
  awkward: "embarrassed",
  thoughtfully: "thoughtful",
  pensive: "thoughtful",
  confusing: "confused",
  puzzled: "confused",
  annoying: "annoyed",
  irritation: "annoyed",
  frustrating: "frustrated",
  frustration: "frustrated",
  yell: "yelling",
  yelled: "yelling",
  scream: "yelling",
  screaming: "yelling",
  shout: "shouting",
  shouted: "shouting",
  gasp: "gasps",
  gasping: "gasps",
  yawn: "yawns",
  yawning: "yawns",
  groan: "groans",
  groaning: "groans",
  shortpause: "short pause",
  longpause: "long pause",
  silence: "pause",
  wait: "pause",
};

/** Return the canonical tag name, or null when the name is not supported. */
export function normalizeExpressionTag(name) {
  const key = String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, " ");
  if (Object.hasOwn(EXPRESSIONS, key)) return key;
  if (Object.hasOwn(PAUSE_TAGS, key)) return key;
  return TAG_ALIASES[key] ?? null;
}

/** Return true when a canonical tag inserts a silence. */
export const isPauseTag = (name) => Object.hasOwn(PAUSE_TAGS, name);

/** Silence length in milliseconds for a pause tag. */
export const pauseMs = (name) => PAUSE_TAGS[name] ?? 0;

const TAG_REGEX = /\[([A-Za-z][A-Za-z ]*)\]/g;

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
    tag: "gasps",
    patterns: [
      /\b(?:gasp(?:s|ed|ing)?|inhale(?:s|d)?|breathe in)\b/,
      /हांफ|हाँफ|सांस\s*अटक|साँस\s*अटक/,
      /\b(?:haanf|hanf|saans atak)\b/i,
    ],
  },
  {
    tag: "yawns",
    patterns: [
      /\b(?:yawn(?:s|ed|ing)?)\b|🥱/i,
      /जम्हाई|उबासी|अंगड़ाई|🥱/,
      /\b(?:jamhai|jambhai|ubasi|angdai)\b/i,
    ],
  },
  {
    tag: "exhales sharply",
    patterns: [
      /\b(?:exhales?|exhaled|exhale sharply|exhales sharply|breathes? out|breath out|let out a (?:long )?breath|decided to|made up (?:his|her|my|their|our) mind|resolved to|gave up|walked away)\b/i,
      /फैसला\s*किया|फ़ैसला\s*किया|फैसला\s*कर|फ़ैसला\s*कर|निश्चय\s*किया|ठान\s*लिया|छोड़ने\s*का\s*फैसला|घर\s*छोड़|राहत\s*की\s*साँस|राहत\s*की\s*सांस|लंबी\s*साँस|लंबी\s*सांस/,
      /\b(?:faisla kiya|faisla kar|nishchay kiya|than liya|chhodne ka faisla|rahat ki saans|lambi saans)\b/i,
    ],
  },
  {
    tag: "sighs",
    patterns: [
      /\b(?:sigh(?:s|ed|ing)?|uff+|oof|ugh+|alas|what a day|give up|fed up|oh well|never mind|whatever)\b|😮‍💨|😔/i,
      /उफ़|उफ|हाय|हाए|आह|आहें|ऊह|हूँ\s*$|😮‍💨|😔/,
      /\b(?:uff|uffo|ufff|haye|haaye|aah|haah|kya din tha|chhodo)\b/i,
    ],
  },
  {
    tag: "whisper",
    patterns: [
      /\b(?:whisper(?:s|ed|ing)?|quietly|secret(?:s|ly)?|psst|shh+|softly|hushed|under (?:my|your) breath|don'?t tell|keep it down|keep your voice down|keep your voice low|lower your voice|between us|murmur(?:s|ed|ing)?|mumble|confession|top secret|personal)\b|🤫/i,
      /धीरे\s*से|चुपके|श्श|राज़|गुप्त|कान\s*में|फुसफुसा|चुपचाप|किसी\s*को\s*मत\s*बताना|🤫/,
      /["“'][^"”']*(?:पहचान|आत्मा|भूत|मौत|मरेगा|कमरा|दरवाज़ा|दरवाजा|तस्वीर|छाया|अंधेरा|वापस)[^"”']*["”']/,
      /\b(?:dheere se|dhire se|chupke|chupke se|shhh|raaz|gupt|fusfusa|kisi ko mat batana)\b/i,
      /["“'][^"”']*(?:pehchan|pehchaan|aadmi|atma|bhoot|maut|kamra|darwaza|tasveer|chhaya|wapas)[^"”']*["”']/i,
    ],
  },
  {
    tag: "yelling",
    patterns: [
      /\b(?:yell(?:s|ed|ing)?|scream(?:s|ed|ing)?|shout(?:s|ed|ing)?|shut up|get out|stop it|right now|i said|how dare|don'?t move|stay back)\b/i,
      /चिल्ला|चिल्लाना|चीख|चीखना|दहाड़|चुप\s*रहो|हटो|पीछे\s*हटो/,
      /\b(?:chilla|chillana|cheekh|chikh|dahaad|chup raho|hato|peeche hato)\b/i,
    ],
  },
  {
    tag: "angry",
    patterns: [
      /\b(?:hate|hates|hated|hateful|dislike(?:s|d)?|don'?t like|doesn'?t like|not like|stupid|idiot(?:ic)?|furious|rage|rageful|mad|ridiculous|unacceptable|nonsense|damn|hell|never again|betrayed|pathetic|fuming|livid|sick of|had enough|that'?s enough|enough of (?:this|that|it)|terrible|awful|worst|unfair|cheating|liar|lied|lying|selfish|rude|insult(?:ing|ed)?|disrespect(?:ful|ed)?)\b|😡|🤬/i,
      /नफरत|नफ़रत|बेवकूफ|बेवक़ूफ़|गुस्सा|गुस्से|ग़ुस्सा|बकवास|बक़वास|पागल|कमबख्त|कमबख़्त|ख़ून|धिक्कार|नाराज़|नाराज|भड़क|अपमान|बदतमीज़|बदतमीज|गुस्सैल|रोष|क्रोध|क्रोधित|खफा|ख़फ़ा|नापसंद|पसंद\s*नहीं|बेईमान|झूठ|धोखा|अन्याय|बेकार|खराब|बुरा|बंद\s*करो/,
      /\b(?:nafrat|gussa|gusse|bewakoof|bewaqoof|pagal|bakwas|bakwaas|naraaz|naraz|khafa|kambakht|kambaqt|napasand|pasand nahi|bura|bura laga|kharab|beiman|jhooth|dhokha|anyay|bad|badmash|band karo)\b/i,
    ],
  },
  {
    tag: "annoyed",
    patterns: [
      /\b(?:annoyed|annoying|annoy(?:s)?|irritated|irritating|irritate(?:s|d)?|bothered|pet peeve|cringe)\b|🙄/i,
      /चिढ़|चिड़चिड़ा|चिड़चिड़ाहट|झुंझलाहट|खिज|खीज|तंग\s*आ|उकता|🙄/,
      /\b(?:chidh|chidhna|chidchida|khij|tang a|ukta)\b/i,
    ],
  },
  {
    tag: "frustrated",
    patterns: [
      /\b(?:frustrat(?:ed|ing|ion|ions)|stuck|can'?t take it|nothing works|why won'?t|no use|pointless|in vain)\b|😤/i,
      /कुंठित|कुंठा|कुछ\s*नहीं\s*हो\s*रहा|निरर्थक|😤/,
      /\b(?:kunthit|kuch nahi ho raha|nirarthak)\b/i,
    ],
  },
  {
    tag: "disgusted",
    patterns: [
      /\b(?:disgust(?:ed|ing)|gross|yuck|ew+|nasty|revolting|repulsive|sickening|gag)\b|🤢|🤮/i,
      /घिन|घृणा|गंदा|गंदी|गंदे|उल्टी|मतली|🤢|🤮/,
      /\b(?:ghin|ghrina|ganda|gandi|gande|ulti|matli)\b/i,
    ],
  },
  {
    tag: "crying",
    patterns: [
      /\b(?:cry(?:ing|ies|ied)?|sob(?:bing|s|bed)?|tears?|weeping|weep|wail(?:ing|s)?|sniff(?:ling|s)?)\b|😭/i,
      /रोना|रो\s*रहा|रो\s*रही|रोते|रोती|आँसू|आंसू|सिसक|रुलाई|😭/,
      /\b(?:rona|ro raha|ro rahi|rote|roti|aansu|ansu|sisak|rulai)\b/i,
    ],
  },
  {
    tag: "disappointed",
    patterns: [
      /\b(?:disappoint(?:ed|ing|ment)|let down|letdown|expected more|not what i expected|not what we expected|such a shame|too bad)\b|😞/i,
      /हताश|नाउम्मीद|उम्मीद\s*टूट|उम्मीदें\s*टूट|निराशा\s*हुई|ऐसा\s*नहीं\s*सोचा\s*था|😞/,
      /\b(?:hatash|na-?umme?ed|umeed toot|ummeed toot|aisa nahi socha tha)\b/i,
    ],
  },
  {
    tag: "sad",
    patterns: [
      /\b(?:sad|sadly|sadness|sorry|apologize|apology|unfortunately|heartbroken|heartbreak|broken heart|miss(?:ing|ed)? you|lonely|alone|grief|grieving|mourn(?:ing)?|depressed|depressing|hopeless|hurt|hurts|painful|pain|regret(?:s|ted|ting)?|lost|loss|died|death|funeral|sorrow|miserable|upset|not okay|not good|not well|not fine|not feeling (?:well|good|okay|ok)|feeling (?:sick|down|bad)|don'?t feel (?:well|good|ok)|sick|ill|unwell|failed|failure|rejected|goodbye|farewell|can'?t do this|no one cares|empty|struggle|difficult)\b|😢|😭|💔|🥺/i,
      /दुखी|दुख|दुःख|उदास|उदासी|निराश|निराशा|माफ़|माफ|अफ़सोस|अफसोस|याद\s*आ|अकेला|अकेली|अकेलापन|टूट|दर्द|गम|ग़म|शोक|बेरहम|बुरा\s*लग|दिल\s*दुख|व्यथित|आहत|भावुक|तन्हा|असफल|हार|तकलीफ|दुखद|पछतावा|मन\s*नहीं\s*लग|दिल\s*नहीं\s*लग|तबीयत\s*ठीक\s*नहीं|तबीयत\s*खराब|बुरा|😢|😭|💔|🥺/,
      /\b(?:dukhi|dukh|udaas|udas|nirash|niraash|maaf|maf|afsos|yad a|yaad a|akela|akeli|akelapan|tanha|dard|gam|gum|bura laga|bura lga|bewafa|dil tut|dil toot|asafal|haar|takleef|pachhtava|bura|tabiyat thik nahi|tabiyat kharab|mann nahi lag|man nahi lag)\b/i,
    ],
  },
  {
    tag: "scared",
    patterns: [
      /\b(?:scared|scary|afraid|fear(?:s|ful|ing)?|terrified|terrifying|frightened|frightening|panic(?:king)?|danger(?:ous)?|emergency|horror|horrible|nightmare|trembling|shaking|run away|don'?t hurt|oh no|save me|protect me|please help|ghost|haunted|monster|accident)\b|😨|😱|😰/i,
      /डर|डरा|डरी|बहुत\s*डर|भय|भयभीत|भयानक|खौफ|ख़ौफ़|बचाओ|खतरा|ख़तरा|मुसीबत|आतंक|दहशत|सनसनी|काँप|कांप|सहम|उद्विग्न|भूत|😨|😱|😰/,
      /\b(?:dar|darr|dara|dari|bhay|bachao|khatra|khatara|musibat|aatank|kanp|kanpna|saham|aafat|bhoot)\b/i,
    ],
  },
  {
    tag: "nervous",
    patterns: [
      /\b(?:nervous|nervously|anxious|anxiety|worried|worry|worries|worrying|tense|uneasy|butterflies|on edge|jittery|shaky)\b|😥|😟/i,
      /घबरा|घबराहट|चिंता|बेचैन|परेशान|व्याकुल|आशंका|हड़बड़ी|😥|😟/,
      /\b(?:ghabra|ghabrahat|chinta|bechain|pareshan|pareshaan|pareshani|vyakul|aashanka|hadbadi)\b/i,
    ],
  },
  {
    tag: "surprised",
    patterns: [
      /\b(?:surpris(?:e|ed|ing)|shock(?:ed|ing)?|unbelievable|unexpected|suddenly|no way|oh my god|omg|whoa|what the|wait what|are you serious|can'?t believe|cannot believe|couldn'?t believe|i can'?t believe|for real|huh)\b|😲|😯|😮/i,
      /आश्चर्य|हैरान|हैरानी|हैरत|चौंका|चौंक|चौंकाने|अचानक|सच\s*में|ओहो|अरे\s*वाह|क्या\s*बात|विस्मय|विस्मित|अचंभा|अचंभित|आश्चर्यचकित|दूसरी\s*बार|दूसरी\s*बारी|दोबारा|😲|😯|😮/,
      /\b(?:hairan|hairani|chaunka|chaunk|chaunkana|achanak|sach me|oho|are wah|kya baat|second time|doosri baar|dusri baar|dobara)\b/i,
    ],
  },
  {
    tag: "curious",
    patterns: [
      /\b(?:curious|curiously|curiosity|i wonder|wondering|what if|i want to know|how does|how do|why does|why do|what happens|can you explain|do you know)\b/i,
      /जिज्ञासा|जिज्ञासु|जानना\s*चाहता|जानना\s*चाहती|कौतूहल|कुतूहल|मैं\s*सोच\s*रहा|कैसे\s*होता|क्यों\s*होता|क्या\s*होगा/,
      /\b(?:jigyaasa|jigyasa|jaanna chahta|jaanna chahti|kutuhal|kaise hota|kyon hota|kya hoga)\b/i,
    ],
  },
  {
    tag: "confused",
    patterns: [
      /\b(?:confused|confusing|puzzled|puzzling|i don'?t understand|don'?t get it|what do you mean|not sure|makes no sense|how is that possible|lost track)\b|😕|🤔/i,
      /उलझन|उलझा|उलझी|भ्रमित|भ्रम|समझ\s*नहीं|क्या\s*मतलब|निश्चित\s*नहीं|सिर\s*घूम|😕|🤔/,
      /\b(?:uljhan|uljha|uljhi|bhramit|bhram|samajh nahi|kya matlab|sir ghoom)\b/i,
    ],
  },
  {
    tag: "sarcastic",
    patterns: [
      /\b(?:sarcastic|sarcasm|sarcastically|yeah right|oh great|as if|nice going|big deal|like that'?s going to help)\b/i,
      /व्यंग्य|व्यंग्यात्मक|तंज़|तंज|ताना|कटाक्ष|उलटी\s*बातें?|वाह\s*वाह/,
      /\b(?:vyangya|tanj|taana|tana|kataksh|ulta bol|wah wah)\b/i,
    ],
  },
  {
    tag: "playful",
    patterns: [
      /\b(?:playful|playfully|teasing|tickl(?:e|ing)|let'?s play|catch me|hide and seek|mischievous|silly)\b/i,
      /खेल|खेलना|शरारत|शरारती|छेड़|छेड़खानी|मस्ती|शैतानी/,
      /\b(?:khel|khelna|shararat|shararti|chhed|chhedkhani|masti|shaitani)\b/i,
    ],
  },
  {
    tag: "excited",
    patterns: [
      /\b(?:wow|woah|woohoo|amazing|awesome|yay|hooray|incredible|fantastic|brilliant|excellent|thrilling|thrilled|can'?t wait|so excited|excited|exciting|so good|the best|best ever|love it|unreal|epic|legendary|congrat(?:s|ulations)|let'?s go|finally|yeah|yes+|bravo|adventure|celebration|party|festival|first time)\b|!{2,}|🎉|😃|😀|🥳/i,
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
    tag: "proud",
    patterns: [
      /\b(?:proud|proudly|pride|i did it|we did it|my achievement|well done|kudos|so proud|made it)\b|🏆|🥇/i,
      /गर्व|गौरव|मुझे\s*गर्व|गर्व\s*है|कर\s*दिखाया|🏆|🥇/,
      /\b(?:garv|gaurav|mujhe garv|kar dikhaya)\b/i,
    ],
  },
  {
    tag: "hopeful",
    patterns: [
      /\b(?:hope|hopeful|hopefully|i wish|fingers crossed|maybe one day|looking forward|bright future|better days)\b|🤞/i,
      /उम्मीद|आशा|आशावादी|काश|भविष्य\s*उज्ज्वल|बेहतर\s*दिन|🤞/,
      /\b(?:umeed|ummeed|aasha|kash|behtar din|bhavishya ujjwal)\b/i,
    ],
  },
  {
    tag: "relieved",
    patterns: [
      /\b(?:relieved|relief|thank goodness|phew|at last|finally over|off my chest|what a load off)\b/i,
      /राहत|चैन|सुकून\s*मिला|आखिरकार|अब\s*तो\s*चैन|साँस\s*ले\s*पाया|सांस\s*ले\s*पाया/,
      /\b(?:rahat|chain|sukoon mila|aakhirkaar|saans le paya)\b/i,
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
  {
    tag: "warm",
    patterns: [
      /\b(?:warm(?:ly)?|affectionate(?:ly)?|loving(?:ly)?|tender(?:ly)?|sweetheart|dear|my love|with love|comforting)\b|🤗|💕/i,
      /अपनापन|दुलार|आत्मीय|स्नेहिल|गर्मजोशी|🤗|💕/,
      /\b(?:apnapan|dular|aatmiya|garamjoshi|snehil)\b/i,
    ],
  },
  {
    tag: "thoughtful",
    patterns: [
      /\b(?:thoughtful|thoughtfully|pensive|thinking about|i was thinking|reminds me|makes me wonder|deep in thought|on second thought)\b/i,
      /विचारशील|सोच\s*रहा|सोच\s*रही|सोचने\s*लग|सोचा|विचार\s*कर|याद\s*दिलाता|गहरी\s*सोच|फोन\s*किया|फ़ोन\s*किया|फोन\s*कर|कॉल\s*किया/,
      /\b(?:vichaarshil|soch raha|soch rahi|sochne laga|socha|vichaar kar|yaad dilata|phone kiya|phone kar|call kiya)\b/i,
    ],
  },
  {
    tag: "shy",
    patterns: [
      /\b(?:shy|shyly|bashful|blush(?:ing)?|don'?t look at me|i can'?t say it|too shy|embarrassed to ask)\b|😳/i,
      /शरम|शरमाना|शरमाने|झिझक|लज्जा|लजाना|😳/,
      /\b(?:sharm|sharmana|sharmane|jhijhak|lajja|lajana)\b/i,
    ],
  },
  {
    tag: "embarrassed",
    patterns: [
      /\b(?:embarrassed|embarrassing|embarrassment|awkward|so awkward|mortified|caught out)\b|🙈/i,
      /शर्मिंदा|शर्मिंदगी|असहज|झेंप|झेंपना|🙈/,
      /\b(?:sharminda|sharmindagi|asahaj|jhenp|jhenpna)\b/i,
    ],
  },
  {
    tag: "flirty",
    patterns: [
      /\b(?:flirty|flirt(?:ing)?|flirtatious|wink|winking|blow a kiss|sweet talk|charming)\b|😉|😘/i,
      /नखरे|फ्लर्ट|मटक|मटकना|जानू|बेबी|😉|😘/,
      /\b(?:flirt|nakhre|matak|matakna|jaanu|baby)\b/i,
    ],
  },
  {
    tag: "serious",
    patterns: [
      /\b(?:serious|seriously|be serious|i mean it|listen carefully|pay attention|this is important|no joke|for real this time)\b/i,
      /गंभीर|गंभीरता\s*से|ध्यान\s*से|सुनो|यह\s*ज़रूरी|यह\s*जरूरी/,
      /\b(?:gambhir|gambhirta|dhyan se|dhyan do|zaroori hai)\b/i,
    ],
  },
  {
    tag: "confident",
    patterns: [
      /\b(?:confident|confidently|confidence|i know i can|i can do it|no doubt|without a doubt|certainly|definitely|i am sure|i'?m sure|believe in myself|trust me|count on me|i got this)\b/i,
      /आत्मविश्वास|निश्चित|यकीन|पक्का|मुझे\s*पूरा\s*भरोसा|मैं\s*कर\s*सकता|मैं\s*कर\s*सकती|कोई\s*शक\s*नहीं|भरोसा\s*रखो/,
      /\b(?:atmavishwas|nishchit|yakeen|pakka|koi shak nahi|bharosa rakho|main kar sakta|main kar sakti)\b/i,
    ],
  },
  {
    tag: "dramatic",
    patterns: [
      /\b(?:dramatic|dramatically|believe me|i swear|this is huge|the moment of truth|mark my words|you won'?t believe|just wait and see|what a twist)\b/i,
      /नाटकीय|नाटक|बड़ी\s*बात|मेरी\s*मानो|कसम\s*से|यकीन\s*मानो|बहुत\s*बड़ा\s*मोड़/,
      /\b(?:natakiya|natak|meri maano|kasam se|yakeen maano|bada mod)\b/i,
    ],
  },
  {
    tag: "bored",
    patterns: [
      /\b(?:bored|boring|so dull|nothing to do|same old|boredom)\b|😑/i,
      /बोर|बोरियत|उबाऊ|ऊब|नीरस|कोई\s*काम\s*नहीं|😑/,
      /\b(?:bor|boredom|boring|ubau|oob|neeras|koi kaam nahi)\b/i,
    ],
  },
  {
    tag: "tired",
    patterns: [
      /\b(?:tired|exhausted|worn out|sleepy|drained|fatigued|need sleep|need rest|can'?t keep my eyes open|burnt out|burned out|so sleepy)\b|😴/i,
      /थक|थका|थकी|थकान|नींद|आराम\s*चाहिए|सोना\s*है|😴/,
      /\b(?:thak|thaka|thaki|thakan|neend|aaram chahiye|sona hai)\b/i,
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
 * Feeling words score by tag; punctuation adds mood cues: "!" -> excited,
 * "?" -> surprised, "..." -> calm. Feeling words count more than punctuation,
 * so "I am happy!" stays happy and "Wow, amazing!" is excited.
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

/** Fallback tag from punctuation only; plain statements stay untagged. */
const fallbackExpression = (sentence) => {
  const text = String(sentence ?? "").trim();
  if (/!+$/.test(text)) return "excited";
  if (/(?:\?|？)$/.test(text)) return "surprised";
  return null;
};

/** Split text into sentences, keeping punctuation. */
const splitSentences = (text) =>
  String(text ?? "")
    .match(/[^.!?।\n]+[.!?।]*["'”’)\]]*/g)
    ?.map((s) => s.trim())
    .filter(Boolean) ?? [];

/** Clause boundaries: after a comma/semicolon/colon/em dash, or before a conjunction. */
const COMMA_BOUNDARY = /[,;:]\s+/g;
const DASH_BOUNDARY = /[—–]\s*/g;
const CONJ_BOUNDARY =
  /\s+(?=(?:and|but|because|although|though|however|or|so(?=\s+(?:I|you|he|she|it|we|they|there)\b)|और|लेकिन|मगर|क्योंकि|इसलिए)\s)/gi;

/**
 * Split one sentence into clauses. Commas stay with the clause before them;
 * conjunctions stay at the start of the clause after them.
 */
const splitClauses = (sentence) => {
  const cuts = new Set();
  for (const match of sentence.matchAll(COMMA_BOUNDARY)) {
    cuts.add(match.index + match[0].length);
  }
  for (const match of sentence.matchAll(DASH_BOUNDARY)) {
    cuts.add(match.index + match[0].length);
  }
  for (const match of sentence.matchAll(CONJ_BOUNDARY)) {
    cuts.add(match.index);
  }
  const sorted = [...cuts]
    .filter((cut) => cut > 0 && cut < sentence.length)
    .sort((a, b) => a - b);
  const clauses = [];
  let start = 0;
  for (const cut of sorted) {
    const piece = sentence.slice(start, cut).trim();
    if (piece) clauses.push(piece);
    start = cut;
  }
  const last = sentence.slice(start).trim();
  if (last) clauses.push(last);
  return clauses.length > 0 ? clauses : [sentence.trim()];
};

const LEADING_CONJUNCTION =
  /^((?:and|but|so|because|although|though|however|or|और|लेकिन|मगर|क्योंकि|इसलिए)\s+)/i;
/** Put the tag right before the clause, after a leading conjunction. */
const tagClause = (clause, tag) => {
  const conjunction = LEADING_CONJUNCTION.exec(clause);
  if (conjunction) return `${conjunction[1]}[${tag}] ${clause.slice(conjunction[0].length)}`;
  return `[${tag}] ${clause}`;
};

/**
 * Add audio tags automatically, ElevenLabs-style: the tag goes right before
 * the clause that carries the feeling, not only at the sentence start.
 * Existing tags are kept. Plain narrative sentences stay untagged and get a
 * [short pause] between sentences; sentences that start with a mood tag get
 * no extra pause. Punctuation adds a tag only for "!" and "?".
 * @param {string} text
 * @returns {{tagged: string, tags: string[]}}
 */
export function autoTagText(text) {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return { tagged: String(text ?? "").trim(), tags: [] };
  const tags = [];
  const remember = (tag) => {
    if (!tags.includes(tag)) tags.push(tag);
  };
  const parts = sentences.map((sentence) => {
    // Keep a sentence that already starts with a valid tag as written.
    const leading = /^\[([A-Za-z][A-Za-z ]*)\]/.exec(sentence);
    if (leading && normalizeExpressionTag(leading[1])) {
      remember(normalizeExpressionTag(leading[1]));
      return sentence;
    }
    const clauses = splitClauses(sentence);
    let lastTag = null;
    let hasTag = false;
    const taggedClauses = clauses.map((clause) => {
      const existing = listExpressionTags(clause);
      if (existing.length > 0) {
        lastTag = existing.at(-1);
        hasTag = true;
        for (const name of existing) remember(name);
        return clause;
      }
      const detected = detectExpression(clause);
      if (detected && detected !== lastTag) {
        lastTag = detected;
        hasTag = true;
        remember(detected);
        return tagClause(clause, detected);
      }
      return clause;
    });
    if (hasTag) return taggedClauses.join(" ");
    const fallback = fallbackExpression(sentence);
    if (fallback) {
      remember(fallback);
      return `[${fallback}] ${sentence}`;
    }
    return sentence;
  });
  // Add a short pause between sentences that do not start with a tag.
  let tagged = "";
  for (let i = 0; i < parts.length; i += 1) {
    if (i === 0) {
      tagged = parts[i];
      continue;
    }
    const startsWithTag = /^\[[A-Za-z][A-Za-z ]*\]/.test(parts[i]);
    if (startsWithTag) {
      tagged = `${tagged} ${parts[i]}`;
    } else {
      remember("short pause");
      tagged = `${tagged} [short pause] ${parts[i]}`;
    }
  }
  return { tagged, tags };
}

/**
 * Split text with tags into speech segments: [{ tag, text }].
 * A tag applies to the text after it, up to the next tag. Pause tags add a
 * segment with tag "pause" and a pauseMs value. Unknown brackets stay as
 * literal text.
 * @param {string} text
 * @returns {Array<{tag: string, text: string, pauseMs?: number}>}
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
    if (isPauseTag(name)) {
      segments.push({ tag: "pause", text: "", pauseMs: pauseMs(name) });
    } else {
      currentTag = name;
    }
    lastIndex = match.index + match[0].length;
  }
  const rest = source.slice(lastIndex).trim();
  if (rest) segments.push({ tag: currentTag, text: rest });
  return segments;
}
