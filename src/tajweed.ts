import type { Lang } from "./i18n";

export interface TajweedRuleInfo {
  cls: string;
  color: string;
  title: Record<Lang, string>;
  tip: Record<Lang, string>;
}

export const TAJWEED_RULES: Record<string, TajweedRuleInfo> = {
  qalqalah: {
    cls: "tj-qalqalah",
    color: "#d90429",
    title: { "lud-ar": "قلقلہ (گُونج)", "lud-gu": "કલકલાહ (ગુંજ)", en: "Qalqalah (Bounce)" },
    tip: {
      "lud-ar": "ق ط ب ج د پر جزم ہوئے تو ہلکی سی گُونج (باؤنس) ساتھے پڑھو۔",
      "lud-gu": "ક, ત્વ, બ, જીમ, દાલ પર સુકૂન હોય ત્યારે હળવી ગુંજ સાથે બોલો.",
      en: "Give a crisp bouncing echo on ق ط ب ج د when carrying sukoon."
    }
  },
  ghunna: {
    cls: "tj-ghunna",
    color: "#c85000",
    title: { "lud-ar": "غُنّہ (ناک سی آواز)", "lud-gu": "ગુન્નાહ (નાકમાંથી અવાજ)", en: "Ghunnah (Nasal)" },
    tip: {
      "lud-ar": "ناک سی ہلکی آواز 2 حرکات تک روکی نے نکالو۔",
      "lud-gu": "નાકમાંથી હળવો અવાજ ૨ હરકાત સુધી રોકીને કાઢો.",
      en: "Hold a gentle nasal resonance through the nose for 2 counts."
    }
  },
  ikhfa: {
    cls: "tj-ikhfa",
    color: "#9a0389",
    title: { "lud-ar": "إخفاء (چُھپاوی نے پڑھو)", "lud-gu": "ઇખ્ફા (છુપાવીને વાંચો)", en: "Ikhfa (Concealed)" },
    tip: {
      "lud-ar": "نون یا میم نے پُورو ظاہر ناتھی کروانو، ناک سی ہلکو غُنّہ کرو۔",
      "lud-gu": "નૂન કે મીમને પૂરો સ્પષ્ટ ન કરો, નાકમાંથી હળવું ગુન્નાહ કરો.",
      en: "Hide the noon/meem softly with a 2-count nasal sound into the next letter."
    }
  },
  idgham: {
    cls: "tj-idgham",
    color: "#0b7a4b",
    title: { "lud-ar": "إدغام (مِلاوی نے پڑھو)", "lud-gu": "ઇદગામ (ભેળવીને વાંચો)", en: "Idgham (Merging)" },
    tip: {
      "lud-ar": "آ حرف نے آگے نا حرف ساتھے مِلاوی نے پڑھو۔",
      "lud-gu": "આ અક્ષરને આગળના અક્ષર સાથે ભેળવીને વાંચો.",
      en: "Merge this letter smoothly into the following letter."
    }
  },
  iqlab: {
    cls: "tj-iqlab",
    color: "#0077b6",
    title: { "lud-ar": "إقلاب (میم ما بدلو)", "lud-gu": "ઇકલાબ (મીમમાં બદલો)", en: "Iqlab (To Meem)" },
    tip: {
      "lud-ar": "بَ نی پہلا نون یا تنوین نے ہلکی میم انے غُنّہ سی پڑھو۔",
      "lud-gu": "બ પહેલાં આવતા નૂન/તનવીનને હળવા મીમ અને ગુન્નાહ સાથે વાંચો.",
      en: "Before ب, turn noon/tanween into a soft meem with 2-count ghunnah."
    }
  },
  madd2: {
    cls: "tj-madd-2",
    color: "#1d4ed8",
    title: { "lud-ar": "مدّ طبعی (2 حرکات)", "lud-gu": "મદ્દ તબઈ (૨ હરકાત)", en: "Natural Madd (2)" },
    tip: {
      "lud-ar": "آواز نے 2 حرکات (تقریباً ایک سیکنڈ) برابر کھینچو۔",
      "lud-gu": "અવાજને ૨ હરકાત સુધી સરળતાથી ખેંચો.",
      en: "Stretch the vowel naturally for 2 counts."
    }
  },
  madd4: {
    cls: "tj-madd-4",
    color: "#4f46e5",
    title: { "lud-ar": "مدّ واجب / جائز (4–5 حرکات)", "lud-gu": "મદ્દ વાજિબ / જાઇઝ (૪-૫)", en: "Long Madd (4–5)" },
    tip: {
      "lud-ar": "آ مدّ نے 4 سی 5 حرکات تک لمبو کھینچو۔",
      "lud-gu": "આ મદ્દને ૪ થી ૫ હરકાત સુધી લાંબો ખેંચો.",
      en: "Stretch this vowel for 4 to 5 counts."
    }
  },
  madd6: {
    cls: "tj-madd-6",
    color: "#6d28d9",
    title: { "lud-ar": "مدّ لازم (6 حرکات)", "lud-gu": "મદ્દ લાઝિમ (૬ હરકાત)", en: "Necessary Madd (6)" },
    tip: {
      "lud-ar": "آ مدّ نے پُورا 6 حرکات تک لمبو کھینچو۔",
      "lud-gu": "આ મદ્દને પૂરા ૬ હરકાત સુધી લાંબો ખેંચો.",
      en: "Stretch this vowel for a full 6 counts."
    }
  },
  mufakkham: {
    cls: "tj-mufakkham",
    color: "#7c2d12",
    title: { "lud-ar": "مفخّم (بھاری / پُر آواز)", "lud-gu": "મુફખ્ખમ (ભારે અવાજ)", en: "Mufakkham (Heavy)" },
    tip: {
      "lud-ar": "موں بھرینی بھاری (پُر) آواز سی پڑھو — خاص طور پر خ ص ض غ ط ق ظ، زبر/پیش والی ر، انے اسمِ جلالت (اللّٰه) زبر/پیش بعد۔",
      "lud-gu": "મોં ભરીને ભારે અવાજથી વાંચો — ખાસ કરીને خ ص ض غ ط ق ظ, ઝબર/પેશ વાળી ر અને ઝબર/પેશ પછી આવતા 'અલ્લાહ' (اللّٰه) માં.",
      en: "Pronounce with a full, heavy resonance (خ ص ض غ ط ق ظ, heavy ر with fatha/damma, or Ismul Jalalat اللّٰه after fatha/damma)."
    }
  },
  muraqqaq: {
    cls: "tj-muraqqaq",
    color: "#0e7490",
    title: { "lud-ar": "مرقّق (پتلی / ہلکی آواز)", "lud-gu": "મુરક્કક (હળવો અવાજ)", en: "Muraqqaq (Light)" },
    tip: {
      "lud-ar": "ہلکی انے پتلی آواز سی پڑھو — خاص طور پر زیر والی رِ انے زیر بعد اسمِ جلالت (بِسْمِ اللّٰهِ / لِلّٰهِ)۔",
      "lud-gu": "હળવા અને પાતળા અવાજથી વાંચો — ખાસ કરીને ઝેર વાળી رِ અને ઝેર પછી આવતા ઇસ્મુલ જલાલત (بِسْمِ اللّٰهِ / لِلّٰهِ) માં.",
      en: "Pronounce lightly and thinly — especially ر with kasra or Ismul Jalalat (اللّٰه) preceded by kasra."
    }
  },
  jalalat_heavy: {
    cls: "tj-mufakkham",
    color: "#7c2d12",
    title: { "lud-ar": "اسمِ جلالت مفخّم (اللّٰه بھاری)", "lud-gu": "ઇસ્મુલ જલાલત મુફખ્ખમ (ભારે)", en: "Ismul Jalalat (Heavy اللّٰه)" },
    tip: {
      "lud-ar": "اللّٰه سی پہلا زبر یا پیش چھے (یا شروع چھے)، اس ماٹے لام نے پُر (بھاری) آواز سی پڑھو۔",
      "lud-gu": "અલ્લાહ પહેલાં ઝબર કે પેશ છે (અથવા શરૂઆત છે), તેથી લામને ભારે (પુર) અવાજથી વાંચો.",
      en: "Because اللّٰه starts the phrase or follows fatha/damma, pronounce its Lam heavy (Mufakkham)."
    }
  },
  jalalat_light: {
    cls: "tj-muraqqaq",
    color: "#0e7490",
    title: { "lud-ar": "اسمِ جلالت مرقّق (اللّٰه ہلکو)", "lud-gu": "ઇસ્મુલ જલાલત મુરક્કક (હળવો)", en: "Ismul Jalalat (Light اللّٰه)" },
    tip: {
      "lud-ar": "اللّٰه سی پہلا زیر چھے، اس ماٹے لام نے ہلکی انے پتلی آواز (مرقّق) سی پڑھو۔",
      "lud-gu": "અલ્લાહ પહેલાં ઝેર છે, તેથી લામને હળવા અને પાતળા અવાજ (મુરક્કક) થી વાંચો.",
      en: "Because اللّٰه follows a kasra, pronounce its Lam lightly (Muraqqaq)."
    }
  },
  silent: {
    cls: "tj-silent",
    color: "#64748b",
    title: { "lud-ar": "خاموش حرف", "lud-gu": "મૂંગો અક્ષર", en: "Silent Letter" },
    tip: {
      "lud-ar": "آ حرف ملاوی نے پڑھوا وقت ناتھی بولاے۔",
      "lud-gu": "જોડીને વાંચતી વખતે આ અક્ષર બોલાતો નથી.",
      en: "Silent when connecting smoothly from the previous word."
    }
  }
};

const CODE_TO_KEY: Record<string, string> = {
  g: "ghunna",
  f: "ikhfa",
  c: "ikhfa",
  a: "idgham",
  u: "idgham",
  w: "idgham",
  d: "idgham",
  b: "idgham",
  i: "iqlab",
  q: "qalqalah",
  n: "madd2",
  p: "madd4",
  o: "madd4",
  m: "madd6",
  h: "silent",
  s: "silent",
  l: "silent"
};

export interface WordEntry {
  html: string;
  rules: string[];
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function stripDiacritics(s: string): string {
  return s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
}

function lastVowel(word: string): "kasra" | "fatha_damma" | "none" {
  for (let i = word.length - 1; i >= 0; i--) {
    const ch = word[i];
    if (ch === "\u0650" || ch === "\u064D") return "kasra";
    if (ch === "\u064E" || ch === "\u064F" || ch === "\u064B" || ch === "\u064C") return "fatha_damma";
  }
  return "none";
}

function isIsmulJalalat(plainWord: string): "light" | "heavy" | null {
  const bare = stripDiacritics(plainWord).replace(/^[\u0648\u0641]/, ""); // strip leading wa/fa
  if (bare === "لله" || bare === "بالله" || bare === "تالله" || bare === "فلله") {
    return bare.startsWith("ت") ? "heavy" : "light";
  }
  if (bare === "الله" || bare === "ٱلله" || bare === "اللهم" || bare === "ٱللهم") {
    return "heavy"; // caller refines based on previous word's last vowel
  }
  return null;
}

const HEAVY_LETTERS = new Set(["خ", "ص", "ض", "غ", "ط", "ق", "ظ"]);

function highlightTafkheemTarqeeq(plainChunk: string, ruleSet: Set<string>): string {
  // Scan character clusters (base letter + following combining marks)
  let out = "";
  let i = 0;
  while (i < plainChunk.length) {
    const base = plainChunk[i];
    let j = i + 1;
    while (j < plainChunk.length && /[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(plainChunk[j])) {
      j++;
    }
    const cluster = plainChunk.slice(i, j);
    if (HEAVY_LETTERS.has(base)) {
      ruleSet.add("mufakkham");
      out += `<span class="tj-mufakkham">${esc(cluster)}</span>`;
    } else if (base === "ر") {
      if (cluster.includes("\u0650") || cluster.includes("\u064D")) {
        ruleSet.add("muraqqaq");
        out += `<span class="tj-muraqqaq">${esc(cluster)}</span>`;
      } else if (cluster.includes("\u064E") || cluster.includes("\u064F") || cluster.includes("\u064B") || cluster.includes("\u064C")) {
        ruleSet.add("mufakkham");
        out += `<span class="tj-mufakkham">${esc(cluster)}</span>`;
      } else {
        out += esc(cluster);
      }
    } else {
      out += esc(cluster);
    }
    i = j;
  }
  return out;
}

/**
 * Splits AlQuran Cloud's quran-tajweed text into per-word HTML + full list of Ahkam rules
 * aligned 1:1 with Tanzil Uthmani word indices, plus automatic Mufakkham / Muraqqaq / Ismul Jalalat detection.
 */
export function buildTajweedWords(uthmaniText: string, tajweedText: string, stripLeadingBasmala: boolean): WordEntry[] {
  let plainWords = uthmaniText.trim().split(/\s+/);
  let tjRaw = tajweedText.trim();

  if (stripLeadingBasmala && plainWords.length > 4) {
    const firstClean = stripDiacritics(plainWords[0]);
    if (firstClean.includes("بسم")) {
      plainWords = plainWords.slice(4);
      let spaces = 0;
      let cut = 0;
      for (let i = 0; i < tjRaw.length; i++) {
        if (tjRaw[i] === " ") {
          spaces++;
          if (spaces === 4) { cut = i + 1; break; }
        }
      }
      if (cut > 0) tjRaw = tjRaw.slice(cut).trim();
    }
  }

  const regex = /\[([a-z]+)(?::\d+)?\[([^\]]*)\]/g;
  const segments: Array<{ text: string; ruleKey?: string }> = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(tjRaw)) !== null) {
    if (m.index > last) segments.push({ text: tjRaw.slice(last, m.index) });
    segments.push({ text: m[2], ruleKey: CODE_TO_KEY[m[1]] });
    last = regex.lastIndex;
  }
  if (last < tjRaw.length) segments.push({ text: tjRaw.slice(last) });

  const wordsSegs: Array<Array<{ text: string; ruleKey?: string }>> = [[]];
  for (const seg of segments) {
    const parts = seg.text.split(" ");
    parts.forEach((part, idx) => {
      if (idx > 0) wordsSegs.push([]);
      if (!part) return;
      wordsSegs[wordsSegs.length - 1].push({ text: part, ruleKey: seg.ruleKey });
    });
  }

  const nonEmptyWords = wordsSegs.filter((w) => w.length > 0);
  const aligned = nonEmptyWords.length === plainWords.length;

  return plainWords.map((plainW, idx) => {
    const ruleSet = new Set<string>();
    const jalalat = isIsmulJalalat(plainW);
    if (jalalat) {
      const prevV = idx > 0 ? lastVowel(plainWords[idx - 1]) : "none";
      const isLight = jalalat === "light" || (jalalat === "heavy" && prevV === "kasra" && !plainW.startsWith("و") && !plainW.startsWith("ف"));
      const key = isLight ? "jalalat_light" : "jalalat_heavy";
      ruleSet.add(key);
      return {
        html: `<span class="${TAJWEED_RULES[key].cls}">${esc(plainW)}</span>`,
        rules: Array.from(ruleSet)
      };
    }

    if (!aligned) {
      const html = highlightTafkheemTarqeeq(plainW, ruleSet);
      return { html, rules: Array.from(ruleSet) };
    }

    let html = "";
    for (const seg of nonEmptyWords[idx]) {
      if (seg.ruleKey && TAJWEED_RULES[seg.ruleKey]) {
        ruleSet.add(seg.ruleKey);
        html += `<span class="${TAJWEED_RULES[seg.ruleKey].cls}">${esc(seg.text)}</span>`;
      } else {
        html += highlightTafkheemTarqeeq(seg.text, ruleSet);
      }
    }
    return { html, rules: Array.from(ruleSet) };
  });
}
