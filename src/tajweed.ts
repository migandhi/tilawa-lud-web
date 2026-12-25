import type { Lang } from "./i18n";

export interface TajweedRuleInfo {
  cls: string;
  color: string;
  title: Record<Lang, string>;
  tip: Record<Lang, string>;
}

export const TAJWEED_RULES: Record<string, TajweedRuleInfo> = {
  ghunna: {
    cls: "tj-ghunna",
    color: "#e06d06",
    title: { "lud-ar": "غُنّہ (ناک سی آواز)", "lud-gu": "ગુન્નાહ (નાકમાંથી અવાજ)", en: "Ghunnah (Nasal sound)" },
    tip: {
      "lud-ar": "ناک سی ہلکی آواز 2 حرکات تک روکی نے نکالو۔",
      "lud-gu": "નાકમાંથી હળવો અવાજ ૨ હરકાત સુધી રોકીને કાઢો.",
      en: "Hold a gentle nasal resonance through the nose for 2 counts."
    }
  },
  ikhfa: {
    cls: "tj-ikhfa",
    color: "#9c17a8",
    title: { "lud-ar": "إخفاء (چُھپاوی نے پڑھو)", "lud-gu": "ઇખ્ફા (છુપાવીને વાંચો)", en: "Ikhfa (Concealed nasal)" },
    tip: {
      "lud-ar": "نون یا میم نے پُورو ظاہر ناتھی کروانو، ناک سی ہلکو غُنّہ کرو۔",
      "lud-gu": "નૂન કે મીમને પૂરો સ્પષ્ટ ન કરો, નાકમાંથી હળવું ગુન્નાહ કરો.",
      en: "Hide the noon/meem softly with a 2-count nasal sound into the next letter."
    }
  },
  idgham: {
    cls: "tj-idgham",
    color: "#15803d",
    title: { "lud-ar": "إدغام (مِلاوی نے پڑھو)", "lud-gu": "ઇદગામ (ભેળવીને વાંચો)", en: "Idgham (Merging)" },
    tip: {
      "lud-ar": "آ حرف نے آگے نا حرف ساتھے مِلاوی نے پڑھو۔",
      "lud-gu": "આ અક્ષરને આગળના અક્ષર સાથે ભેળવીને વાંચો.",
      en: "Merge this letter smoothly into the following letter."
    }
  },
  iqlab: {
    cls: "tj-iqlab",
    color: "#0284c7",
    title: { "lud-ar": "إقلاب (میم ما بدلو)", "lud-gu": "ઇકલાબ (મીમમાં બદલો)", en: "Iqlab (Turn to Meem)" },
    tip: {
      "lud-ar": "بَ نی پہلا نون یا تنوین نے ہلکی میم انے غُنّہ سی پڑھو۔",
      "lud-gu": "બ પહેલાં આવતા નૂન/તનવીનને હળવા મીમ અને ગુન્નાહ સાથે વાંચો.",
      en: "Before ب, turn the noon/tanween into a soft meem with nasalization."
    }
  },
  qalqalah: {
    cls: "tj-qalqalah",
    color: "#d62828",
    title: { "lud-ar": "قلقلہ (گُونج)", "lud-gu": "કલકલાહ (ગુંજ)", en: "Qalqalah (Bounce)" },
    tip: {
      "lud-ar": "ق ط ب ج د پر جزم ہوئے تو ہلکی سی گُونج (باؤنس) ساتھے پڑھو۔",
      "lud-gu": "ક, ત્વ, બ, જીમ, દાલ પર સુકૂન હોય ત્યારે હળવી ગુંજ સાથે બોલો.",
      en: "Give a light bouncing echo on ق ط ب ج د when carrying sukoon."
    }
  },
  madd2: {
    cls: "tj-madd-2",
    color: "#2b6be6",
    title: { "lud-ar": "مدّ طبعی (2 حرکات)", "lud-gu": "મદ્દ તબઈ (૨ હરકાત)", en: "Natural Madd (2 counts)" },
    tip: {
      "lud-ar": "آواز نے 2 حرکات (تقریباً ایک سیکنڈ) برابر کھینچو۔",
      "lud-gu": "અવાજને ૨ હરકાત સુધી સરળતાથી ખેંચો.",
      en: "Stretch the vowel naturally for 2 counts."
    }
  },
  madd4: {
    cls: "tj-madd-4",
    color: "#1942b8",
    title: { "lud-ar": "مدّ واجب / جائز (4–5 حرکات)", "lud-gu": "મદ્દ વાજિબ / જાઇઝ (૪-૫ હરકાત)", en: "Long Madd (4–5 counts)" },
    tip: {
      "lud-ar": "آ مدّ نے 4 سی 5 حرکات تک لمبو کھینچو۔",
      "lud-gu": "આ મદ્દને ૪ થી ૫ હરકાત સુધી લાંબો ખેંચો.",
      en: "Stretch this vowel for 4 to 5 counts."
    }
  },
  madd6: {
    cls: "tj-madd-6",
    color: "#0c237a",
    title: { "lud-ar": "مدّ لازم (6 حرکات)", "lud-gu": "મદ્દ લાઝિમ (૬ હરકાત)", en: "Necessary Madd (6 counts)" },
    tip: {
      "lud-ar": "آ مدّ نے پُورا 6 حرکات تک لمبو کھینچو۔",
      "lud-gu": "આ મદ્દને પૂરા ૬ હરકાત સુધી લાંબો ખેંચો.",
      en: "Stretch this vowel for a full 6 counts."
    }
  },
  silent: {
    cls: "tj-silent",
    color: "#8c9691",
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

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function buildTajweedWordsHtml(uthmaniText: string, tajweedText: string, stripLeadingBasmala: boolean): string[] {
  let plainWords = uthmaniText.trim().split(/\s+/);
  let tjRaw = tajweedText.trim();

  if (stripLeadingBasmala && plainWords.length > 4) {
    const firstClean = plainWords[0].replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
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

  const wordsHtml: string[] = [""];
  for (const seg of segments) {
    const parts = seg.text.split(" ");
    parts.forEach((part, idx) => {
      if (idx > 0) wordsHtml.push("");
      if (!part) return;
      if (seg.ruleKey && TAJWEED_RULES[seg.ruleKey]) {
        const r = TAJWEED_RULES[seg.ruleKey];
        wordsHtml[wordsHtml.length - 1] += `<span class="${r.cls}" data-tj="${seg.ruleKey}">${esc(part)}</span>`;
      } else {
        wordsHtml[wordsHtml.length - 1] += esc(part);
      }
    });
  }

  const cleaned = wordsHtml.filter((w) => w.length > 0);
  if (cleaned.length === plainWords.length) return cleaned;
  return plainWords.map(esc);
}
