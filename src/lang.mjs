/**
 * Detect the language of input text for TTS voice selection.
 * Uses Unicode script ranges first, then common words for Latin-script languages.
 * No network or model is needed.
 */

/** Script ranges checked in priority order. */
const SCRIPTS = [
  [/[\u0900-\u097F]/, "hi"],
  [/[\u0980-\u09FF]/, "bn"],
  [/[\u0A00-\u0A7F]/, "pa"],
  [/[\u0A80-\u0AFF]/, "gu"],
  [/[\u0B80-\u0BFF]/, "ta"],
  [/[\u0C00-\u0C7F]/, "te"],
  [/[\u0C80-\u0CFF]/, "kn"],
  [/[\u0D00-\u0D7F]/, "ml"],
  [/[\u0E00-\u0E7F]/, "th"],
  [/[\u0590-\u05FF]/, "he"],
  [/[\u0370-\u03FF]/, "el"],
  [/[\uAC00-\uD7AF]/, "ko"],
  [/[\u3040-\u30FF]/, "ja"],
  [/[\u4E00-\u9FFF]/, "zh"],
  [/[\u0400-\u04FF]/, "ru"],
  [/[\u0600-\u06FF]/, "ar"],
];

/** Words that strongly suggest a language when written in Latin letters. */
const STOPWORDS = {
  en: "the and is are this that with for you have not it of to in on at my your hello please thanks am was will be can do does what how why where i",
  hi: "hai hain ka ki ke ko se mein main aap tum mera meri tera teri kya kyun kaise namaste namaskar dhanyavad shukriya accha theek nahi haan bhai dost bahut karo hoon ho",
  es: "el la los las de que y en un una es por para con no se del al lo como mas pero hola gracias estoy muy bien te mi tu su quiero mucho amor eres tengo puedo porque cuando donde ahora siempre todo nada aqui vida corazon bueno malo favor perdon adios buenos dias noches casa amigo amiga",
  fr: "le la les des de et est un une en que qui dans pour pas sur au aux avec ce cette il elle vous nous je suis bonjour merci tres quoi comment mon ma mes ton ta tes oui non salut amour bien haujourd hui",
  de: "der die das und ist ich du nicht ein eine den mit von zu sich auf fur es sie er wir ihr hallo danke bitte wie was sehr gut mein meine dein deine bin bist sind habe hast hat kann will muss morgen tag nacht liebe freund",
  it: "il lo la gli le di del che e un una per con non sono sei come cosa ciao grazie molto bene questo questa ti amo mia mio amore buongiorno buonasera perche quando dove adesso sempre tutto niente",
  pt: "o a os as de do da que e em um uma para com nao se por mas como obrigado ola muito bem voce isso esta te mim meu minha amor quero voce tambem porque quando onde agora sempre tudo nada bom dia tarde noite amigo amiga",
  nl: "de het een en van is dat op te in ik je niet met voor zijn er maar om als hallo dank goed wat hoe dit",
  tr: "bir ve bu icin ile de da ne cok ben sen o degil var yok merhaba tesekkur nasil evet hayir",
  id: "yang dan di ini itu dengan untuk tidak dari dalam akan pada adalah saya kamu kami terima kasih apa bagaimana",
  ms: "yang dan di ini itu dengan untuk tidak dari dalam akan pada ialah saya anda kami terima kasih apa bagaimana",
  pl: "i w na z do ze nie sie jest to dla jak co ale tak jestem dzien dobry dziekuje bardzo prosze",
  sv: "och att det som en ett ar for med till inte jag du den har om pa av hej tack hur vad",
  no: "og at det er en et for med til ikke jeg du den har om pa av hei takk hvordan hva",
  da: "og at det er en et for med til ikke jeg du den har om pa af hej tak hvordan hvad",
  fi: "ja on ei se etta han mina sina me te he tama kanssa mutta tai kun niin kiitos hyvaa miten",
  cs: "a je se na ze v to s do pro jsem jsi neni ale jak co tento tato prosim dekuji",
  ro: "si in de la cu nu este un o pe pentru din ce cum care sunt eu tu el ea multumesc salut",
  hu: "es a az hogy nem is van egy de ez azt meg csak mar mint vagy en te o koszonom szia",
  vi: "va la cua co khong mot nhung cac duoc trong cho voi nay do toi ban xin chao cam on the nao",
  ca: "el la els les de que i en un una es per amb no del al com mes hola gracies molt be",
  hr: "i u je se na da su za od do ne to kako sta hvala dobar dan molim",
};

/** Normalize accents so stopword lists can stay in ASCII. */
const fold = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/ł/g, "l")
    .replace(/ø/g, "o")
    .replace(/ß/g, "ss");

const STOPWORD_SETS = Object.fromEntries(
  Object.entries(STOPWORDS).map(([language, words]) => [language, new Set(words.split(" "))]),
);

const countScript = (text, pattern) => (text.match(new RegExp(pattern.source, "g")) ?? []).length;

/** Detect language for text written in Latin letters. */
function detectLatin(text) {
  const words = fold(text).match(/[a-z]+/g) ?? [];
  if (words.length === 0) return { language: "en", confidence: 0 };
  const unique = new Set(words);
  let best = "en";
  let bestScore = 0;
  for (const [language, set] of Object.entries(STOPWORD_SETS)) {
    let score = 0;
    for (const word of unique) {
      if (set.has(word)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = language;
    }
  }
  return { language: best, confidence: bestScore };
}

/**
 * Pick the most likely language code (ISO 639-1) for input text.
 * @param {string} text
 * @returns {{language: string, confidence: number}}
 */
export function detectTextLanguage(text) {
  const source = String(text ?? "");
  if (source.trim() === "") return { language: "en", confidence: 0 };

  // Devanagari can be Hindi, Marathi or Nepali. Marathi has typical words.
  if (/[\u0900-\u097F]/.test(source)) {
    if (/\b(?:आहे|नाही|आणि|तुम्ही|मला|काय)\b/.test(source)) return { language: "mr", confidence: 3 };
    return { language: "hi", confidence: 3 };
  }
  // Urdu uses Arabic script with distinctive words; Persian has its own words.
  if (/[\u0600-\u06FF]/.test(source)) {
    if (/ہے|میں|کی|کے|آپ|نہیں/.test(source)) return { language: "ur", confidence: 3 };
    if (/است|که|را|این|برای/.test(source)) return { language: "fa", confidence: 3 };
    return { language: "ar", confidence: 3 };
  }
  // Ukrainian has letters that Russian does not use.
  if (/[\u0400-\u04FF]/.test(source)) {
    if (/[іїєґ]/i.test(source)) return { language: "uk", confidence: 3 };
    return { language: "ru", confidence: 3 };
  }
  // Kana wins over Han characters for Japanese.
  if (/[\u3040-\u30FF]/.test(source)) return { language: "ja", confidence: 3 };
  for (const [pattern, language] of SCRIPTS) {
    const count = countScript(source, pattern);
    if (count > 0) return { language, confidence: Math.min(3, count) };
  }
  return detectLatin(source);
}
