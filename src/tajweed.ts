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
      "lud-ar": "ق ط ب ج د پر جزم (سُکون) ہوئے تو ہلکی سی گُونج (باؤنس) ساتھے پڑھو؛ وقف پر گُونج زیادہ واضح ہوئے چھے۔",
      "lud-gu": "ક, ત્વ, બ, જીમ, દાલ પર સુકૂન હોય ત્યારે હળવી ગુંજ સાથે બોલો; વક્ફ વખતે ગુંજ વધુ સ્પષ્ટ થાય છે.",
      en: "Give a crisp bouncing echo on ق ط ب ج د when carrying sukoon (stronger when stopping at end of ayah)."
    }
  },
  ghunna: {
    cls: "tj-ghunna",
    color: "#c85000",
    title: { "lud-ar": "غُنّہ مشدّدہ (نّ / مّ)", "lud-gu": "ગુન્નાહ મુશદ્દદાહ (نّ / مّ)", en: "Ghunnah (نّ / مّ)" },
    tip: {
      "lud-ar": "شَدّہ والے نون (نّ) یا میم (مّ) پر ناک سی 2 حرکات تک واضح گُونج نکالو۔",
      "lud-gu": "શદ્દાહ વાળા નૂન (نّ) કે મીમ (مّ) પર નાકમાંથી ૨ હરકાત સુધી સ્પષ્ટ અવાજ કાઢો.",
      en: "Hold a full 2-count nasal resonance through the nose on نّ and مّ."
    }
  },
  ikhfa: {
    cls: "tj-ikhfa",
    color: "#9a0389",
    title: { "lud-ar": "إخفاء حقیقی (نون چُھپاو)", "lud-gu": "ઇખ્ફા હકીકી (નૂન છુપાવો)", en: "Ikhfa Haqiqi" },
    tip: {
      "lud-ar": "نون ساکن یا تنوین نے پُورو ظاہر نہ کرو، اگلا حرف نی تیاری ساتھے 2 حرکات غُنّہ کرو۔",
      "lud-gu": "નૂન સાકિન કે તનવીનને પૂરો સ્પષ્ટ ન કરો, આગળના અક્ષરની તૈયારી સાથે ૨ હરકાત ગુન્નાહ કરો.",
      en: "Conceal noon sakinah/tanween softly with a 2-count nasal sound prepared for the next letter."
    }
  },
  ikhfa_shafawi: {
    cls: "tj-ikhfa",
    color: "#9a0389",
    title: { "lud-ar": "إخفاء شفوی (م ساکن + ب)", "lud-gu": "ઇખ્ફા શફવી (م + ب)", en: "Ikhfa Shafawi" },
    tip: {
      "lud-ar": "بَ سی پہلا میم ساکن پر ہونٹ ہلکا ملاوی نے 2 حرکات غُنّہ کرو۔",
      "lud-gu": "બ પહેલાં આવતા મીમ સાકિન પર હોઠ હળવા અડાડી ૨ હરકાત ગુન્નાહ કરો.",
      en: "When meem sakinah meets ب, lightly close the lips with a 2-count nasal ghunnah."
    }
  },
  idgham_ghunna: {
    cls: "tj-idgham",
    color: "#0b7a4b",
    title: { "lud-ar": "إدغام بغنّہ (ي ن م و)", "lud-gu": "ઇદગામ બિગુન્નાહ (ي ن م و)", en: "Idgham with Ghunnah" },
    tip: {
      "lud-ar": "نون ساکن یا تنوین نے اگلا حرف (ي ن م و) ما ملاوی نے 2 حرکات غُنّہ ساتھے پڑھو۔",
      "lud-gu": "નૂન સાકિન કે તનવીનને આગળના અક્ષર (ي ن م و) માં ભેળવી ૨ હરકાત ગુન્નાહ સાથે વાંચો.",
      en: "Merge noon sakinah/tanween into ي ن م و with a 2-count nasal ghunnah."
    }
  },
  idgham_no_ghunna: {
    cls: "tj-idgham",
    color: "#0b7a4b",
    title: { "lud-ar": "إدغام بلا غنّہ (ل / ر)", "lud-gu": "ઇદગામ બિલા ગુન્નાહ (ل / ر)", en: "Idgham without Ghunnah" },
    tip: {
      "lud-ar": "نون ساکن یا تنوین نے ل یا ر ما پُورو ملاوی دیو — ناک سی غُنّہ ناتھی کروانو۔",
      "lud-gu": "નૂન સાકિન કે તનવીનને ل કે ر માં પૂરો ભેળવી દો — ગુન્નાહ ન કરો.",
      en: "Merge noon sakinah/tanween completely into ل or ر with NO nasal ghunnah."
    }
  },
  idgham_shafawi: {
    cls: "tj-idgham",
    color: "#0b7a4b",
    title: { "lud-ar": "إدغام شفوی (م + م)", "lud-gu": "ઇદગામ શફવી (م + م)", en: "Idgham Shafawi" },
    tip: {
      "lud-ar": "میم ساکن بعد میم آوے تو دونوں نے ایک مشدّد میم بناوی 2 حرکات غُنّہ کرو۔",
      "lud-gu": "મીમ સાકિન પછી મીમ આવે તો બંનેને ભેગા કરી ૨ હરકાત ગુન્નાહ કરો.",
      en: "Merge two consecutive meems into one doubled meem with 2 counts of ghunnah."
    }
  },
  izhar_halqi: {
    cls: "tj-izhar",
    color: "#3f6212",
    title: { "lud-ar": "إظهار حلقی (صاف نون)", "lud-gu": "ઇઝહાર હલ્કી (સ્પષ્ટ નૂન)", en: "Izhar Halqi (Clear Noon)" },
    tip: {
      "lud-ar": "حلق نا حروف (ء ه ع ح غ خ) سی پہلا نون ساکن یا تنوین بالکل صاف پڑھو، لمبو غُنّہ نہ کرو۔",
      "lud-gu": "ગળાના અક્ષરો (ء ه ع ح غ خ) પહેલાં નૂન/તનવીન બિલકુલ સ્પષ્ટ વાંચો, લાંબું ગુન્નાહ ન કરો.",
      en: "Before throat letters (ء ه ع ح غ خ), pronounce noon/tanween cleanly without extra ghunnah."
    }
  },
  iqlab: {
    cls: "tj-iqlab",
    color: "#0077b6",
    title: { "lud-ar": "إقلاب (میم ما بدلو)", "lud-gu": "ઇકલાબ (મીમમાં બદલો)", en: "Iqlab (Turn to Meem)" },
    tip: {
      "lud-ar": "بَ نی پہلا نون یا تنوین نے ہلکی میم ما بدلی 2 حرکات غُنّہ سی پڑھو۔",
      "lud-gu": "બ પહેલાં આવતા નૂન/તનવીનને હળવા મીમમાં બદલી ૨ હરકાત ગુન્નાહ સાથે વાંચો.",
      en: "Before ب, turn noon/tanween into a soft meem with 2-count ghunnah."
    }
  },
  madd2: {
    cls: "tj-madd-2",
    color: "#1d4ed8",
    title: { "lud-ar": "مدّ طبعی (2 حرکات)", "lud-gu": "મદ્દ તબઈ (૨ હરકાત)", en: "Natural Madd (2 counts)" },
    tip: {
      "lud-ar": "آواز نے 2 حرکات برابر (نہ گھنو چھوٹو، نہ گھنو لمبو) کھینچو۔",
      "lud-gu": "અવાજને ૨ હરકાત સુધી સરળતાથી ખેંચો.",
      en: "Stretch the vowel naturally for 2 counts."
    }
  },
  madd4: {
    cls: "tj-madd-4",
    color: "#4338ca",
    title: { "lud-ar": "مدّ متصل / منفصل / عارض (4–5 حرکات)", "lud-gu": "મદ્દ મુત્તસિલ / મુન્ફસિલ (૪-૫)", en: "Long Madd (4–5 counts)" },
    tip: {
      "lud-ar": "آ مدّ نے 4 سی 5 حرکات تک لمبو کھینچو (وقف پر عارض مدّ 2، 4 یا 6 حرکات ہوئے چھے)۔",
      "lud-gu": "આ મદ્દને ૪ થી ૫ હરકાત સુધી લાંબો ખેંચો (આયતના અંતે ૨, ૪ કે ૬ હરકાત).",
      en: "Stretch this vowel for 4 to 5 counts (or 2/4/6 counts when stopping on Arid Madd)."
    }
  },
  madd6: {
    cls: "tj-madd-6",
    color: "#6d28d9",
    title: { "lud-ar": "مدّ لازم (6 حرکات)", "lud-gu": "મદ્દ લાઝિમ (૬ હરકાત)", en: "Necessary Madd (6 counts)" },
    tip: {
      "lud-ar": "مدّ بعد شَدّہ یا سُکون آوے تو پُورا 6 حرکات لمبو کھینچو (جیم وَلَا الضَّالِّينَ)۔",
      "lud-gu": "મદ્દ પછી શદ્દાહ કે સુકૂન આવે ત્યારે પૂરા ૬ હરકાત સુધી ખેંચો.",
      en: "Stretch for a full, mandatory 6 counts before shadda or permanent sukoon."
    }
  },
  mufakkham: {
    cls: "tj-mufakkham",
    color: "#7c2d12",
    title: { "lud-ar": "مفخّم (بھاری / پُر آواز)", "lud-gu": "મુફખ્ખમ (ભારે અવાજ)", en: "Mufakkham (Heavy)" },
    tip: {
      "lud-ar": "حروفِ مستعلیہ (خ ص ض غ ط ق ظ) انے زبر/پیش والی رَ/رُ نے موں بھرینی پُر آواز سی پڑھو۔",
      "lud-gu": "ખ, સ્વાદ, દ્વાદ, ગૈન, ત્વા, કાફ, ઝ્વા અને ઝબર/પેશ વાળી ر ને મોં ભરીને ભારે અવાજથી વાંચો.",
      en: "Pronounce with full, heavy tongue elevation (خ ص ض غ ط ق ظ, and heavy ر with fatha/damma)."
    }
  },
  muraqqaq: {
    cls: "tj-muraqqaq",
    color: "#0e7490",
    title: { "lud-ar": "مرقّق (پتلی / ہلکی رِ)", "lud-gu": "મુરક્કક (હળવી رِ)", en: "Muraqqaq (Light ر)" },
    tip: {
      "lud-ar": "زیر والی رِ (یا زیر بعد ساکن رْ) نے ہلکی انے پتلی آواز سی پڑھو۔",
      "lud-gu": "ઝેર વાળી رِ ને હળવા અને પાતળા અવાજથી વાંચો.",
      en: "Pronounce ر lightly and thinly when carrying kasra (or sakin after kasra)."
    }
  },
  jalalat_heavy: {
    cls: "tj-mufakkham",
    color: "#7c2d12",
    title: { "lud-ar": "اسمِ جلالت مفخّم (اللّٰه بھاری)", "lud-gu": "ઇસ્મુલ જલાલત મુફખ્ખમ (ભારે)", en: "Ismul Jalalat (Heavy اللّٰه)" },
    tip: {
      "lud-ar": "اللّٰه سی پہلا زبر یا پیش چھے (یا تلاوت نی شروعات چھے)، اس ماٹے لام پُر (بھاری) پڑھو۔",
      "lud-gu": "અલ્લાહ પહેલાં ઝબર કે પેશ છે (કે શરૂઆત છે), તેથી લામને ભારે (પુર) વાંચો.",
      en: "Pronounce the Lam of اللّٰه heavy (Mufakkham) because it starts the phrase or follows fatha/damma."
    }
  },
  jalalat_light: {
    cls: "tj-muraqqaq",
    color: "#0e7490",
    title: { "lud-ar": "اسمِ جلالت مرقّق (اللّٰه ہلکو)", "lud-gu": "ઇસ્મુલ જલાલત મુરક્કક (હળવો)", en: "Ismul Jalalat (Light اللّٰه)" },
    tip: {
      "lud-ar": "اللّٰه سی پہلا زیر چھے (جیم بِسْمِ اللّٰهِ / لِلّٰهِ)، اس ماٹے لام ہلکو (مرقّق) پڑھو۔",
      "lud-gu": "અલ્લાહ પહેલાં ઝેર છે (જેમ بِسْمِ اللّٰهِ / لِلّٰهِ), તેથી લામને હળવો (મુરક્કક) વાંચો.",
      en: "Pronounce the Lam of اللّٰه light (Muraqqaq) because it follows a kasra."
    }
  },
  hamzat_wasl: {
    cls: "tj-silent",
    color: "#64748b",
    title: { "lud-ar": "ہمزۃ الوصل (ملاوی نے چُھوٹی جاے)", "lud-gu": "હમઝતુલ વસ્લ", en: "Hamzat al-Wasl" },
    tip: {
      "lud-ar": "آگے نا لفظ ساتھے ملاوی نے پڑھوا وقت ناتھی بولاے؛ شروعات کروا پر پڑھاے چھے۔",
      "lud-gu": "આગળના શબ્દ સાથે જોડીને વાંચતી વખતે નથી બોલાતો; શરૂઆત કરતી વખતે બોલાય છે.",
      en: "Dropped when connecting from the previous word; pronounced only if starting on this word."
    }
  },
  lam_shamsiyyah: {
    cls: "tj-silent",
    color: "#64748b",
    title: { "lud-ar": "لامِ شمسیہ (خاموش لام)", "lud-gu": "લામે શમ્સિય્યાહ (મૂંગો લામ)", en: "Laam Shamsiyyah" },
    tip: {
      "lud-ar": "آ «ل» ناتھی بولاے — سیدھو اگلا شَدّہ والے حرف سی ملاوی نے پڑھو۔",
      "lud-gu": "આ 'લામ' નથી બોલાતો — સીધો આગળના શદ્દાહ વાળા અક્ષર સાથે જોડીને વાંચો.",
      en: "Silent Laam — skip directly into the following doubled sun-letter."
    }
  },
  silent: {
    cls: "tj-silent",
    color: "#64748b",
    title: { "lud-ar": "خاموش حرف", "lud-gu": "મૂંગો અક્ષર", en: "Silent Letter" },
    tip: {
      "lud-ar": "آ حرف لکھیلو چھے پر تلاوت ما ناتھی بولاے۔",
      "lud-gu": "આ અક્ષર લખેલો છે પણ તિલાવતમાં બોલાતો નથી.",
      en: "Written in Uthmani script but silent during recitation."
    }
  },
  waqf_lazim: {
    cls: "tj-waqf",
    color: "#b91c1c",
    title: { "lud-ar": "وقفِ لازم (مـ — ضرور رُکو)", "lud-gu": "વક્ફે લાઝિમ (مـ — જરૂર રોકાઓ)", en: "Waqf Lazim (مـ Must Stop)" },
    tip: {
      "lud-ar": "یہاں رُکوانو ضروری چھے، ملاوی نے پڑھوا سی معنی بدلائی سکے چھے۔",
      "lud-gu": "અહીં રોકાવું જરૂરી છે, જોડીને વાંચવાથી અર્થ બદલાઈ શકે છે.",
      en: "Mandatory stop — continuing without pausing may alter the meaning."
    }
  },
  waqf_la: {
    cls: "tj-waqf",
    color: "#b91c1c",
    title: { "lud-ar": "وقف ممنوع (لا — یہاں نہ رُکو)", "lud-gu": "વક્ફ મમનૂઅ (لا — અહીં ન રોકાઓ)", en: "Laa Stop (لا Do Not Stop)" },
    tip: {
      "lud-ar": "یہاں رُکوانو ناتھی؛ اگر سانس ٹوٹی جاے تو ایک دو لفظ پیچھے سی ملاوی نے فیر سی پڑھو۔",
      "lud-gu": "અહીં રોકાવાનું નથી; શ્વાસ તૂટી જાય તો ૧-૨ શબ્દ પાછળથી ફરી જોડીને વાંચો.",
      en: "Do not stop here; if you run out of breath, repeat from 1–2 words earlier."
    }
  },
  waqf_jaiz: {
    cls: "tj-waqf",
    color: "#b91c1c",
    title: { "lud-ar": "وقفِ جائز (ج / قلى / صلى)", "lud-gu": "વક્ફે જાઇઝ (ج / قلى / صلى)", en: "Permissible Stop (ج / قلى / صلى)" },
    tip: {
      "lud-ar": "«ج» رُکو یا چالو رکھو دونوں جائز؛ «قلى» رُکوانو بہتر؛ «صلى» ملاوی نے پڑھوانو بہتر۔",
      "lud-gu": "'ج' રોકાવું કે ચાલુ રાખવું બંને જાઇઝ; 'قلى' રોકાવું બહેતર; 'صلى' જોડીને વાંચવું બહેતર.",
      en: "ج = stop or continue equally; قلى = stopping is preferred; صلى = continuing is preferred."
    }
  },
  waqf_muanaqah: {
    cls: "tj-waqf",
    color: "#b91c1c",
    title: { "lud-ar": "وقفِ معانقہ (∴ — ایک جگہ رُکو)", "lud-gu": "વક્ફે મુઆનકાહ (∴ — એક જગ્યાએ રોકાઓ)", en: "Mu'anaqah (∴ Stop at One)" },
    tip: {
      "lud-ar": "آ دو نشان ما سی صرف ایک جگہ پر رُکی سکو چھو، دونوں جگہ ناتھی رُکوانو۔",
      "lud-gu": "આ બે નિશાનીમાંથી ફક્ત એક જ જગ્યાએ રોકાઓ, બંને જગ્યાએ નહીં.",
      en: "You may pause at EITHER of the two ∴ marks, not both."
    }
  }
};

const CODE_TO_KEY: Record<string, string> = {
  g: "ghunna",
  f: "ikhfa",
  c: "ikhfa_shafawi",
  a: "idgham_ghunna",
  u: "idgham_no_ghunna",
  w: "idgham_shafawi",
  d: "idgham_no_ghunna",
  b: "idgham_no_ghunna",
  i: "iqlab",
  q: "qalqalah",
  n: "madd2",
  p: "madd4",
  o: "madd4",
  m: "madd6",
  h: "hamzat_wasl",
  l: "lam_shamsiyyah",
  s: "silent"
};

const WAQF_MARKS: Record<string, string> = {
  "\u06D8": "waqf_lazim",
  "\u06D9": "waqf_la",
  "\u06D6": "waqf_jaiz",
  "\u06D7": "waqf_jaiz",
  "\u06DA": "waqf_jaiz",
  "\u06DB": "waqf_muanaqah"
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
  const bare = stripDiacritics(plainWord).replace(/^[\u0648\u0641]/, "");
  if (bare === "لله" || bare === "بالله" || bare === "فلله") return "light";
  if (bare === "تالله") return "heavy";
  if (bare === "الله" || bare === "ٱلله" || bare === "اللهم" || bare === "ٱللهم") return "heavy";
  return null;
}

const HEAVY_LETTERS = new Set(["خ", "ص", "ض", "غ", "ط", "ق", "ظ"]);
const THROAT_LETTERS = new Set(["ء", "أ", "إ", "ئ", "ؤ", "ه", "ع", "ح", "غ", "خ"]);

function detectWaqfInWord(word: string, ruleSet: Set<string>): boolean {
  let found = false;
  for (const ch of word) {
    const wk = WAQF_MARKS[ch];
    if (wk) {
      ruleSet.add(wk);
      found = true;
    }
  }
  return found;
}

function hasIzharHalqi(word: string, nextWord?: string): boolean {
  // Check intra-word noon sakinah (نْ) followed by throat letter
  const idx = word.indexOf("ن\u0652");
  if (idx >= 0 && idx + 2 < word.length) {
    const nextBase = word[idx + 2];
    if (THROAT_LETTERS.has(nextBase)) return true;
  }
  // Check word-ending noon sakinah or tanween followed by next word starting with throat letter
  if (nextWord) {
    const nextBare = stripDiacritics(nextWord);
    const firstNext = nextBare[0];
    if (firstNext && THROAT_LETTERS.has(firstNext)) {
      if (/[\u064B\u064C\u064D]/.test(word.slice(-2)) || word.endsWith("ن\u0652") || word.endsWith("ن\u06E1")) {
        return true;
      }
    }
  }
  return false;
}

function highlightExtraRules(plainChunk: string, ruleSet: Set<string>): string {
  let out = "";
  let i = 0;
  while (i < plainChunk.length) {
    const base = plainChunk[i];
    if (WAQF_MARKS[base]) {
      ruleSet.add(WAQF_MARKS[base]);
      out += `<span class="tj-waqf">${esc(base)}</span>`;
      i++;
      continue;
    }
    let j = i + 1;
    while (j < plainChunk.length && /[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(plainChunk[j])) {
      if (WAQF_MARKS[plainChunk[j]]) ruleSet.add(WAQF_MARKS[plainChunk[j]]);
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
    detectWaqfInWord(plainW, ruleSet);

    if (hasIzharHalqi(plainW, plainWords[idx + 1])) {
      ruleSet.add("izhar_halqi");
    }

    const jalalat = isIsmulJalalat(plainW);
    if (jalalat) {
      const prevV = idx > 0 ? lastVowel(plainWords[idx - 1]) : "none";
      const isLight =
        jalalat === "light" ||
        (jalalat === "heavy" && prevV === "kasra" && !plainW.startsWith("و") && !plainW.startsWith("ف"));
      const key = isLight ? "jalalat_light" : "jalalat_heavy";
      ruleSet.add(key);
      return {
        html: `<span class="${TAJWEED_RULES[key].cls}">${esc(plainW)}</span>`,
        rules: Array.from(ruleSet)
      };
    }

    if (!aligned) {
      const html = highlightExtraRules(plainW, ruleSet);
      return { html, rules: Array.from(ruleSet) };
    }

    let html = "";
    for (const seg of nonEmptyWords[idx]) {
      if (seg.ruleKey && TAJWEED_RULES[seg.ruleKey]) {
        ruleSet.add(seg.ruleKey);
        html += `<span class="${TAJWEED_RULES[seg.ruleKey].cls}">${esc(seg.text)}</span>`;
      } else {
        html += highlightExtraRules(seg.text, ruleSet);
      }
    }
    return { html, rules: Array.from(ruleSet) };
  });
}

/** Built-in zero-network fallback for Surah Al-Fatihah so demos never blank out offline */
export const FALLBACK_FATIHAH = [
  { number: 1, numberInSurah: 1, u: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", t: "بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ [h:3[ٱ][l[ل]رَّح[p[ِي]مِ" },
  { number: 2, numberInSurah: 2, u: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", t: "ٱلْحَمْدُ لِلَّهِ رَبِّ [h:4[ٱ]لْعَ[n[ـٰ]لَم[p[ِي]نَ" },
  { number: 3, numberInSurah: 3, u: "ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", t: "ٱ[l[ل]رَّحْمَ[n[ـٰ]نِ [h:5[ٱ][l[ل]رَّح[p[ِي]مِ" },
  { number: 4, numberInSurah: 4, u: "مَٰلِكِ يَوْمِ ٱلدِّينِ", t: "مَ[n[ـٰ]لِكِ يَوْمِ [h:6[ٱ][l[ل]دّ[p[ِي]نِ" },
  { number: 5, numberInSurah: 5, u: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", t: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَع[p[ِي]نُ" },
  { number: 6, numberInSurah: 6, u: "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ", t: "ٱهْدِنَا [h:7[ٱ][l[ل]صِّرَ[n[ـٰ]طَ [h:8[ٱ]لْمُسْتَق[p[ِي]مَ" },
  { number: 7, numberInSurah: 7, u: "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ", t: "صِرَ[n[ـٰ]طَ [h:9[ٱ]لَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ [h:10[ٱ]لْمَغْضُوبِ عَلَيْهِمْ وَلَا [h:11[ٱ][l[ل]ضّ[m[َآ]لّ[p[ِي]نَ" }
];
