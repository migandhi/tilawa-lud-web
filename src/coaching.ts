import type { Lang } from "./i18n";

export interface CoachMessage {
  isHifz: boolean;
  title: string;
  badge: string;
  tip: string;
  maddSummary?: string;
}

const MAKHARIJ_HINTS: Array<{ match: RegExp; badge: Record<Lang, string>; tip: Record<Lang, string> }> = [
  {
    match: /ha|ح|ه/i,
    badge: { "lud-ar": "مخرج: وسطِ حلق (ح / ه)", "lud-gu": "મખરજ: ગળાની વચ્ચેથી (ح / ه)", en: "Makhraj: Middle vs Deep Throat (ح / ه)" },
    tip: {
      "lud-ar": "«ح» گلا نا بیچ سی صاف انے ہلکی ہوا ساتھے نکالو، «ه» گلا نا نیچے (سینہ طرف) سی نکالے چھے۔",
      "lud-gu": "'હ' (ح) ગળાની વચ્ચેથી સાફ હવા સાથે કાઢો; 'હ' (ه) ગળાના નીચેના ભાગથી નીકળે છે.",
      en: "Articulate ح cleanly from the middle throat; ه comes from the lowest throat."
    }
  },
  {
    match: /ayn|ع|ء|hamza/i,
    badge: { "lud-ar": "مخرج: حلق (ع / ء)", "lud-gu": "મખરજ: ગળું (ع / ء)", en: "Makhraj: Throat (ع / ء)" },
    tip: {
      "lud-ar": "«ع» گلا نا بیچ سی گہری آواز سی پڑھو، ہمزہ (ء) نی طرح جھٹکو نہ آپو۔",
      "lud-gu": "'ઐન' (ع) ગળાની વચ્ચેથી ઊંડા અવાજથી બોલો, હમઝા (ء) જેવો ઝટકો ન આપો.",
      en: "Pronounce ع deeply from the middle throat rather than a sharp glottal stop ء."
    }
  },
  {
    match: /ghayn|kha|غ|خ/i,
    badge: { "lud-ar": "مخرج: ادنیٰ حلق (غ / خ)", "lud-gu": "મખરજ: ગળાનો ઉપરનો ભાગ (غ / خ)", en: "Makhraj: Upper Throat (غ / خ)" },
    tip: {
      "lud-ar": "«غ» انے «خ» گلا نا اوپر نا حصہ سی بھاری (مفخّم) نکالو، صاف فرق رکھو۔",
      "lud-gu": "'ગૈન' (غ) અને 'ખા' (خ) ગળાના ઉપરના ભાગથી ભારે અવાજથી કાઢો.",
      en: "Pronounce غ (voiced) and خ (breath) heavily from the upper throat near the mouth."
    }
  },
  {
    match: /sad|sin|ص|س/i,
    badge: { "lud-ar": "مخرج: زبان نی نوک (ص / س)", "lud-gu": "મખરજ: જીભની ટોચ (ص / س)", en: "Makhraj: Heavy ص vs Light س" },
    tip: {
      "lud-ar": "«ص» بھاری (پُر) آواز سی پڑھو انے «س» پتلی سیٹی والی آواز سی۔",
      "lud-gu": "'સ્વાદ' (ص) ભારે અવાજથી અને 'સીન' (س) પાતળા અવાજથી બોલો.",
      en: "Elevate the back of the tongue for heavy ص; keep س light and sharp."
    }
  },
  {
    match: /dad|dal|ض|د/i,
    badge: { "lud-ar": "مخرج: زبان نو کنارو (ض / د)", "lud-gu": "મખરજ: જીભની બાજુ (ض / د)", en: "Makhraj: Side Tongue (ض / د)" },
    tip: {
      "lud-ar": "«ض» زبان نا کنارا نے اوپر نی داڑھ سی لگواری نے بھاری آواز (استطالت) سی پڑھو، «د» نہ بولو۔",
      "lud-gu": "'દ્વાદ' (ض) જીભની બાજુને ઉપરની દાઢ સાથે અડાડી ભારે બોલો, 'દ' (د) ન બોલો.",
      en: "Press the side edge of the tongue against the upper molars for a full ض, not د."
    }
  },
  {
    match: /qaf|kaf|ق|ك/i,
    badge: { "lud-ar": "مخرج: زبان نو پیچھو (ق / ك)", "lud-gu": "મખરજ: જીભનો પાછળનો ભાગ (ق / ك)", en: "Makhraj: Deep ق vs Light ك" },
    tip: {
      "lud-ar": "«ق» زبان نا سب سی پیچھا نا حصہ سی بھاری نکالو، «ك» تھوڑو آگے سی ہلکو نکالے چھے۔",
      "lud-gu": "'કાફ' (ق) જીભના સૌથી પાછળના ભાગથી ભારે કાઢો, 'કાફ' (ك) આગળથી હળવો બોલાય છે.",
      en: "Articulate ق deeply from the back of the tongue against the soft palate, unlike lighter ك."
    }
  },
  {
    match: /ta|ط|ت/i,
    badge: { "lud-ar": "مخرج: بھاری ط / ہلکی ت", "lud-gu": "મખરજ: ભારે ط / હળવો ت", en: "Makhraj: Heavy ط vs Light ت" },
    tip: {
      "lud-ar": "«ط» موں بھرینی بھاری آواز سی پڑھو، «ت» ہلکی انے نرم آواز سی۔",
      "lud-gu": "'ત્વા' (ط) મોં ભરીને ભારે અવાજથી અને 'તા' (ت) હળવા અવાજથી બોલો.",
      en: "Give ط a full, heavy tongue elevation; keep ت light."
    }
  },
  {
    match: /tha|dhal|za|ظ|ذ|ز|ث/i,
    badge: { "lud-ar": "مخرج: زبان نی نوک انے دانت (ث / ذ / ظ / ز)", "lud-gu": "મખરજ: જીભની ટોચ અને દાંત (ث / ذ / ظ / ز)", en: "Makhraj: Tongue Tip & Teeth (ث ذ ظ ز)" },
    tip: {
      "lud-ar": "«ث، ذ، ظ» ما زبان نی نوک اوپر نا سامنے نا دانت سی ہلکی لگاؤ (ظ بھاری چھے)؛ «ز» ما سیٹی نی آواز ہوئے چھے۔",
      "lud-gu": "'ث, ذ, ظ' માં જીભની ટોચ ઉપરના આગળના દાંતને અડાડો (ظ ભારે છે); 'ز' માં સીટી જેવો અવાજ આવે છે.",
      en: "Touch the tip of the tongue gently to the upper front teeth for ث ذ ظ (ظ is heavy); ز has a buzzing sound."
    }
  },
  {
    match: /shin|jim|ش|ج/i,
    badge: { "lud-ar": "مخرج: وسطِ زبان (ج / ش / ي)", "lud-gu": "મખરજ: જીભની વચ્ચેનો ભાગ (ج / ش / ي)", en: "Makhraj: Middle Tongue (ج ش)" },
    tip: {
      "lud-ar": "«ج» مضبوطی سی (بغیر ہوا پھیلاوے) انے «ش» پھیلیلی ہوا (تفشّی) ساتھے نکالو۔",
      "lud-gu": "'જીમ' (ج) મજબૂતીથી અને 'શીન' (ش) ફેલાતી હવા સાથે બોલો.",
      en: "Articulate ج crisply from the middle tongue; let breath spread smoothly for ش."
    }
  },
  {
    match: /waw|fa|ba|mim|و|ف|ب|م/i,
    badge: { "lud-ar": "مخرج: ہونٹ (ف ب م و)", "lud-gu": "મખરજ: હોઠ (ف ب م و)", en: "Makhraj: Lips (ف ب م و)" },
    tip: {
      "lud-ar": "«ف» اوپر نا دانت نیچے نا ہونٹ پر لگاوی نکالو؛ «و» ما ہونٹ گول کرو۔",
      "lud-gu": "'ફા' (ف) ઉપરના દાંત નીચેના હોઠ પર અડાડી બોલો; 'વાવ' (و) માં હોઠ ગોળ કરો.",
      en: "Touch upper teeth to inner lower lip for ف; round both lips fully for و."
    }
  }
];

export function explainMistake(ev: any, lang: Lang): CoachMessage {
  const cls: string = String(ev?.errorClass || "unknown");
  const isHifz = ["wrong_word", "omitted_word", "added_word", "skipped_passage"].includes(cls);

  if (cls === "wrong_word") {
    return {
      isHifz: true,
      title: lang === "lud-ar" ? "لفظ بدلائی گیو (لحنِ جلی)" : lang === "lud-gu" ? "શબ્દ બદલાઈ ગયો" : "Different Word",
      badge: lang === "lud-ar" ? "حفظ" : lang === "lud-gu" ? "હિફ્ઝ" : "Memorization",
      tip:
        lang === "lud-ar"
          ? "آ لفظ مصحف سی الگ پڑھایو چھے — ایک وار سُنی نے فیر سی پڑھو۔"
          : lang === "lud-gu"
            ? "આ શબ્દ થોડો અલગ વંચાયો છે — એક વાર સાંભળીને ફરી વાંચો."
            : "This word differed from the Mushaf — tap Listen and repeat it."
    };
  }
  if (cls === "omitted_word" || cls === "skipped_passage") {
    return {
      isHifz: true,
      title: lang === "lud-ar" ? "لفظ چُھوٹی گیو" : lang === "lud-gu" ? "શબ્દ છૂટી ગયો" : "Missed Word / Passage",
      badge: lang === "lud-ar" ? "حفظ" : lang === "lud-gu" ? "હિફ્ઝ" : "Memorization",
      tip:
        lang === "lud-ar"
          ? "آ لفظ یا حصّو پڑھوا ما چُھوٹی گیو چھے۔"
          : lang === "lud-gu"
            ? "આ શબ્દ અથવા ભાગ વાંચવામાં છૂટી ગયો છે."
            : "This word or phrase appears to have been skipped."
    };
  }
  if (cls === "added_word") {
    return {
      isHifz: true,
      title: lang === "lud-ar" ? "زیادہ لفظ" : lang === "lud-gu" ? "વધારાનો શબ્દ" : "Extra Word",
      badge: lang === "lud-ar" ? "حفظ" : lang === "lud-gu" ? "હિફ્ઝ" : "Memorization",
      tip:
        lang === "lud-ar"
          ? "یہاں ایک زیادہ لفظ پڑھایو چھے، آرام سی فیر سی پڑھو۔"
          : lang === "lud-gu"
            ? "અહીં એક વધારાનો શબ્દ વંચાયો છે, ધીમેથી ફરી વાંચો."
            : "An extra word was detected here — try repeating the phrase cleanly."
    };
  }
  if (cls.includes("madd")) {
    let maddSummary: string | undefined;
    if (ev?.madd) {
      const held = typeof ev.madd.held === "number" ? ev.madd.held.toFixed(1) : "?";
      const min = ev.madd.expected?.min ?? 2;
      const max = ev.madd.expected?.max ?? 4;
      maddSummary =
        lang === "lud-ar"
          ? `تمے کھینچو: ${held} حرکات | ضروری: ${min}–${max} حرکات`
          : lang === "lud-gu"
            ? `તમે ખેંચ્યું: ${held} હરકાત | જરૂરી: ${min}–${max} હરકાત`
            : `Held: ${held} counts | Target: ${min}–${max} counts`;
    }
    return {
      isHifz: false,
      title: lang === "lud-ar" ? "مدّ (کھینچوا نو دھیان)" : lang === "lud-gu" ? "મદ્દ (ખેંચવાનું ધ્યાન)" : "Madd Length",
      badge: lang === "lud-ar" ? "AI تجوید: مدّ" : lang === "lud-gu" ? "AI તજવીદ: મદ્દ" : "AI Tajweed: Madd",
      tip:
        lang === "lud-ar"
          ? "آ لفظ ما مدّ برابر حرکات تک لمبو کھینچو۔"
          : lang === "lud-gu"
            ? "આ શબ્દમાં મદ્દ બરાબર હરકાત સુધી લાંબો ખેંચો."
            : "Stretch the madd vowel evenly to its full count.",
      maddSummary
    };
  }
  if (cls.includes("shadda")) {
    return {
      isHifz: false,
      title: lang === "lud-ar" ? "شَدّہ پر زور آپو" : lang === "lud-gu" ? "શદ્દાહ પર ભાર આપો" : "Missing Shadda",
      badge: lang === "lud-ar" ? "AI تجوید: شَدّہ" : lang === "lud-gu" ? "AI તજવીદ: શદ્દાહ" : "AI Tajweed: Shadda",
      tip:
        lang === "lud-ar"
          ? "آ حرف پر شَدّہ چھے — تھوڑو رُکی نے مضبوطی سی دو بار ملاوی نے پڑھو۔"
          : lang === "lud-gu"
            ? "આ અક્ષર પર શદ્દાહ છે — થોડું રોકાઈને મજબૂતીથી ડબલ બોલો."
            : "Hold and double the consonant firmly where the shadda mark appears."
    };
  }
  if (cls.includes("vowel") || cls.includes("harak")) {
    return {
      isHifz: false,
      title: lang === "lud-ar" ? "زبر / زیر / پیش (حرکات)" : lang === "lud-gu" ? "ઝબર / ઝેર / પેશ (હરકાત)" : "Vowel (Harakat)",
      badge: lang === "lud-ar" ? "AI حرکات" : lang === "lud-gu" ? "AI હરકાત" : "AI Harakat",
      tip:
        lang === "lud-ar"
          ? "آ لفظ نی حرکت (زبر، زیر، پیش) صاف انے برابر پڑھو۔"
          : lang === "lud-gu"
            ? "આ શબ્દની હરકત (ઝબર, ઝેર, પેશ) સ્પષ્ટ વાંચો."
            : "Check the short vowel (fatha, kasra, or damma) on this word."
    };
  }
  if (cls.includes("ghunna")) {
    return {
      isHifz: false,
      title: lang === "lud-ar" ? "غُنّہ (ناک سی آواز)" : lang === "lud-gu" ? "ગુન્નાહ (નાકમાંથી અવાજ)" : "Ghunnah",
      badge: lang === "lud-ar" ? "AI تجوید: غُنّہ" : lang === "lud-gu" ? "AI તજવીદ: ગુન્નાહ" : "AI Tajweed: Ghunnah",
      tip:
        lang === "lud-ar"
          ? "نون یا میم پر ناک سی 2 حرکات تک ہلکی آواز نکالو۔"
          : lang === "lud-gu"
            ? "નૂન કે મીમ પર નાકમાંથી ૨ હરકાત સુધી હળવો અવાજ કાઢો."
            : "Hold the nasal ghunnah sound smoothly for 2 counts."
    };
  }
  if (cls.includes("qalqalah")) {
    return {
      isHifz: false,
      title: lang === "lud-ar" ? "قلقلہ (گُونج)" : lang === "lud-gu" ? "કલકલાહ (ગુંજ)" : "Qalqalah",
      badge: lang === "lud-ar" ? "AI تجوید: قلقلہ" : lang === "lud-gu" ? "AI તજવીદ: કલકલાહ" : "AI Tajweed: Qalqalah",
      tip:
        lang === "lud-ar"
          ? "ساکن حرف پر ہلکی سی گُونج ساتھے آواز چھوڑو۔"
          : lang === "lud-gu"
            ? "સુકૂન વાળા અક્ષર પર હળવી ગુંજ સાથે અવાજ છોડો."
            : "Add a crisp bouncing echo on the qalqalah letter."
    };
  }
  if (cls.includes("tafkheem")) {
    return {
      isHifz: false,
      title: lang === "lud-ar" ? "تفخیم / ترقیق (بھاری یا ہلکو)" : lang === "lud-gu" ? "તફ્ખીમ / તરકીક (ભારે કે હળવો)" : "Heavy / Light (Tafkheem)",
      badge: lang === "lud-ar" ? "AI تفخیم" : lang === "lud-gu" ? "AI તફ્ખીમ" : "AI Tafkheem",
      tip:
        lang === "lud-ar"
          ? "آ حرف نی بھاری (مفخّم) یا ہلکی (مرقّق) آواز پر دھیان آپو۔"
          : lang === "lud-gu"
            ? "આ અક્ષરના ભારે (મુફખ્ખમ) કે હળવા (મુરક્કક) અવાજ પર ધ્યાન આપો."
            : "Adjust the heaviness (Mufakkham) or lightness (Muraqqaq) of this letter."
    };
  }

  for (const h of MAKHARIJ_HINTS) {
    if (h.match.test(cls) || h.match.test(String(ev?.expected ?? ""))) {
      return {
        isHifz: false,
        title: lang === "lud-ar" ? "مخرج (حرف نی ادائیگی)" : lang === "lud-gu" ? "મખરજ (અક્ષરનો ઉચ્ચાર)" : "Makhraj (Articulation)",
        badge: h.badge[lang],
        tip: h.tip[lang]
      };
    }
  }

  return {
    isHifz,
    title: lang === "lud-ar" ? "تلفظ نو دھیان" : lang === "lud-gu" ? "ઉચ્ચારનું ધ્યાન" : "Pronunciation Note",
    badge: cls.replace(/_/g, " "),
    tip:
      lang === "lud-ar"
        ? "آ لفظ ایک وار قاری نی آواز ما سُنی نے فیر سی پڑھو۔"
        : lang === "lud-gu"
          ? "આ શબ્દ એક વાર કારીના અવાજમાં સાંભળીને ફરી વાંચો."
          : "Tap Listen to hear this ayah and try pronouncing this word again."
  };
}
