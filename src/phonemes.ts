const AR_TO_LATIN: Record<string, string> = {
  "ء": "'",
  "أ": "'",
  "إ": "'",
  "ئ": "'",
  "ؤ": "'",
  "ٱ": "",
  "ب": "b",
  "ت": "t",
  "ث": "th",
  "ج": "j",
  "ح": "ḥ",
  "خ": "kh",
  "د": "d",
  "ذ": "dh",
  "ر": "r",
  "ز": "z",
  "س": "s",
  "ش": "sh",
  "ص": "ṣ",
  "ض": "ḍ",
  "ط": "ṭ",
  "ظ": "ẓ",
  "ع": "ʿ",
  "غ": "gh",
  "ف": "f",
  "ق": "q",
  "ك": "k",
  "ل": "l",
  "م": "m",
  "ن": "n",
  "ه": "h",
  "ة": "h",
  "و": "w",
  "ي": "y",
  "ى": "ā",
  "ا": "ā",
  "آ": "ā",
  "ں": "n",
  "۾": "m",
  "\u064E": "a",
  "\u0650": "i",
  "\u064F": "u",
  "\u064B": "an",
  "\u064D": "in",
  "\u064C": "un",
  "\u0670": "ā",
  "\u0651": "",
  "\u0652": ""
};

const LATIN_TO_AR: Record<string, string> = {
  a: "\u064E",
  i: "\u0650",
  u: "\u064F",
  "ā": "\u064E\u0627",
  "ī": "\u0650\u064A",
  "ū": "\u064F\u0648",
  r: "ر",
  l: "ل",
  m: "م",
  n: "ن",
  b: "ب",
  t: "ت",
  d: "د",
  s: "س",
  z: "ز",
  f: "ف",
  k: "ك",
  q: "ق",
  h: "ه",
  w: "و",
  y: "ي",
  j: "ج",
  g: "غ",
  x: "خ",
  "ḥ": "ح",
  "ħ": "ح",
  "ṭ": "ط",
  "ḍ": "ض",
  "ṣ": "ص",
  "ẓ": "ظ",
  "ʿ": "ع",
  "ʕ": "ع",
  "ʔ": "ء",
  "'": "ء",
  ":": "\u0651",
  "~": ""
};

const VOWELS = new Set(["a", "i", "u", "ā", "ī", "ū"]);

function rawToString(val: unknown): string {
  if (!val) return "";
  if (Array.isArray(val)) return val.map(String).join("");
  if (typeof val === "string") return val.trim();
  return "";
}

export interface CleanPhonemeView {
  arabic: string;
  latin: string;
}

export function formatTilawaPhonemes(val: unknown): CleanPhonemeView | null {
  const raw = rawToString(val);
  if (!raw) return null;

  // Build pure LTR Latin phonetics (zero Arabic characters -> impossible to BiDi-scramble)
  let lat = "";
  for (const ch of raw) {
    if (ch in AR_TO_LATIN) {
      lat += AR_TO_LATIN[ch];
    } else if (/^[a-zA-Z0-9āīūḥṭḍṣẓʿʔ'\- ]$/.test(ch)) {
      lat += ch;
    }
  }
  lat = lat.replace(/\s+/g, " ").trim();

  // Build pure RTL Arabic with harakat (zero Latin characters -> impossible to BiDi-scramble)
  let ar = "";
  let prevWasConsonant = false;
  for (const ch of raw) {
    if (ch in LATIN_TO_AR) {
      const mapped = LATIN_TO_AR[ch];
      if (VOWELS.has(ch) && !prevWasConsonant) {
        // Attach leading vowel cleanly to an alif seat so combining mark isn't orphaned
        ar += (ch === "i" || ch === "ī" ? "إ" : "أ") + mapped;
      } else {
        ar += mapped;
      }
      prevWasConsonant = !VOWELS.has(ch) && ch !== ":" && ch !== "~";
    } else if (ch >= "\u0600" && ch <= "\u06FF") {
      ar += ch;
      prevWasConsonant = !/[\u064B-\u065F\u0670]/.test(ch);
    } else if (ch === " ") {
      ar += " ";
      prevWasConsonant = false;
    }
  }
  ar = ar.replace(/\s+/g, " ").trim();

  if (!ar && !lat) return null;
  return { arabic: ar, latin: lat };
}
