import type { Lang } from "./i18n";
import { formatTilawaPhonemes, type CleanPhonemeView } from "./phonemes";

export interface CoachMessage {
  isHifz: boolean;
  title: string;
  badge: string;
  tip: string;
  maddSummary?: string;
  expectedView?: CleanPhonemeView | null;
  heardView?: CleanPhonemeView | null;
}

interface RuleDef {
  isHifz?: boolean;
  title: Record<Lang, string>;
  badge: Record<Lang, string>;
  tip: Record<Lang, string>;
}

const EXACT_CLASS_MAP: Record<string, RuleDef> = {
  wrong_word: {
    isHifz: true,
    title: { "lud-ar": "لفظ بدلائی گیو (لحنِ جلی)", "lud-gu": "શબ્દ બદલાઈ ગયો", en: "Wrong Word" },
    badge: { "lud-ar": "حفظ", "lud-gu": "હિફ્ઝ", en: "Hifz / Word" },
    tip: {
      "lud-ar": "آ لفظ مصحف سی الگ پڑھایو چھے — ایک وار قاری نے سُنی نے فیر سی پڑھو۔",
      "lud-gu": "આ શબ્દ મુસહફથી અલગ વંચાયો છે — એક વાર સાંભળીને ફરી વાંચો.",
      en: "This word sounded different from the Mushaf — tap Listen and repeat it."
    }
  },
  omitted_word: {
    isHifz: true,
    title: { "lud-ar": "لفظ چُھوٹی گیو", "lud-gu": "શબ્દ છૂટી ગયો", en: "Omitted Word" },
    badge: { "lud-ar": "حفظ", "lud-gu": "હિફ્ઝ", en: "Hifz / Missed" },
    tip: {
      "lud-ar": "آ لفظ پڑھوا ما چُھوٹی گیو چھے۔",
      "lud-gu": "આ શબ્દ વાંચવામાં છૂટી ગયો છે.",
      en: "This word was skipped."
    }
  },
  skipped_passage: {
    isHifz: true,
    title: { "lud-ar": "حصّو چُھوٹی گیو", "lud-gu": "ભાગ છૂટી ગયો", en: "Skipped Passage" },
    badge: { "lud-ar": "حفظ", "lud-gu": "હિફ્ઝ", en: "Hifz / Skip" },
    tip: {
      "lud-ar": "یہاں کئی الفاظ یا آیت نو حصّو چُھوٹی گیو چھے۔",
      "lud-gu": "અહીં કેટલાક શબ્દો અથવા આયતનો ભાગ છૂટી ગયો છે.",
      en: "A phrase or verse segment was skipped here."
    }
  },
  added_word: {
    isHifz: true,
    title: { "lud-ar": "زیادہ لفظ پڑھایو", "lud-gu": "વધારાનો શબ્દ", en: "Extra Word" },
    badge: { "lud-ar": "حفظ", "lud-gu": "હિફ્ઝ", en: "Hifz / Extra" },
    tip: {
      "lud-ar": "یہاں ایک زیادہ لفظ پڑھایو چھے، آرام سی فیر سی پڑھو۔",
      "lud-gu": "અહીં એક વધારાનો શબ્દ વંચાયો છે, ધીમેથી ફરી વાંચો.",
      en: "An extra word was heard here — repeat the phrase cleanly."
    }
  },
  short_vowel: {
    title: { "lud-ar": "زبر / زیر / پیش نی غلطی (حرکات)", "lud-gu": "ઝબર / ઝેર / પેશની ભૂલ (હરકાત)", en: "Short Vowel (Zabar / Zer / Pesh)" },
    badge: { "lud-ar": "حرکات", "lud-gu": "હરકાત", en: "Harakat" },
    tip: {
      "lud-ar": "آ لفظ پر زبر، زیر یا پیش الگ پڑھایو چھے — حرکات دھیان سی صاف پڑھو۔",
      "lud-gu": "આ શબ્દમાં ઝબર, ઝેર કે પેશ અલગ વંચાયું છે — હરકાત ધ્યાનથી વાંચો.",
      en: "A short vowel (fatha/zabar, kasra/zer, or damma/pesh) sounded different here."
    }
  },
  long_vowel: {
    title: { "lud-ar": "لمبی حرکت / مدّ نی غلطی", "lud-gu": "લાંબી હરકત / મદ્દની ભૂલ", en: "Long Vowel Mistake" },
    badge: { "lud-ar": "حروفِ مدّ", "lud-gu": "મદ્દ / હરકાત", en: "Long Vowel" },
    tip: {
      "lud-ar": "آ لفظ ما الف، واؤ یا یا نی لمبی آواز صاف انے برابر نکالو۔",
      "lud-gu": "આ શબ્દમાં અલિફ, વાવ કે યા નો લાંબો અવાજ સ્પષ્ટ અને બરાબર કાઢો.",
      en: "Check the long vowel sound (aa / ee / oo) on this word."
    }
  },
  vowel_length: {
    title: { "lud-ar": "حرکت نی لمبائی (زیادہ یا کم کھینچو)", "lud-gu": "હરકતની લંબાઈ (વધુ કે ઓછું ખેંચ્યું)", en: "Vowel Length (Too Short / Long)" },
    badge: { "lud-ar": "حرکت / مدّ", "lud-gu": "લંબાઈ", en: "Vowel Length" },
    tip: {
      "lud-ar": "زبر/زیر/پیش نے زیادہ نہ کھینچو انے مدّ والے حرف نے گھنو چھوٹو نہ کرو۔",
      "lud-gu": "સાદી હરકતને વધુ ન ખેંચો અને મદ્દ વાળા અક્ષરને બહુ ટૂંકો ન કરો.",
      en: "Avoid stretching a short vowel into a madd, or cutting a long vowel short."
    }
  },
  missing_shadda: {
    title: { "lud-ar": "شَدّہ پر زور ناتھی آپو", "lud-gu": "શદ્દાહ પર ભાર નથી આપ્યો", en: "Missing Shadda" },
    badge: { "lud-ar": "تجوید: شَدّہ", "lud-gu": "તજવીદ: શદ્દાહ", en: "Shadda" },
    tip: {
      "lud-ar": "آ حرف پر شَدّہ چھے — تھوڑو رُکی نے مضبوطی سی دو بار ملاوی نے پڑھو۔",
      "lud-gu": "આ અક્ષર પર શદ્દાહ છે — થોડું રોકાઈને મજબૂતીથી ડબલ બોલો.",
      en: "Hold and double the consonant firmly where the shadda mark appears."
    }
  },
  madd_natural: {
    title: { "lud-ar": "مدّ (کھینچوا نو دھیان)", "lud-gu": "મદ્દ (ખેંચવાનું ધ્યાન)", en: "Madd Length" },
    badge: { "lud-ar": "تجوید: مدّ", "lud-gu": "તજવીદ: મદ્દ", en: "Madd" },
    tip: {
      "lud-ar": "آ لفظ ما مدّ برابر حرکات تک لمبو کھینچو۔",
      "lud-gu": "આ શબ્દમાં મદ્દ બરાબર હરકાત સુધી લાંબો ખેંચો.",
      en: "Stretch the madd vowel evenly to its proper count."
    }
  },
  tafkheem: {
    title: { "lud-ar": "تفخیم / ترقیق (بھاری یا ہلکو)", "lud-gu": "તફ્ખીમ / તરકીક (ભારે કે હળવો)", en: "Heavy / Light (Tafkheem)" },
    badge: { "lud-ar": "تفخیم", "lud-gu": "તફ્ખીમ", en: "Tafkheem" },
    tip: {
      "lud-ar": "آ حرف نی بھاری (مفخّم) یا ہلکی (مرقّق) آواز پر دھیان آپو۔",
      "lud-gu": "આ અક્ષરના ભારે (મુફખ્ખમ) કે હળવા (મુરક્કક) અવાજ પર ધ્યાન આપો.",
      en: "Adjust the heaviness (Mufakkham) or lightness (Muraqqaq) of this letter."
    }
  },
  ghunna: {
    title: { "lud-ar": "غُنّہ (ناک سی آواز)", "lud-gu": "ગુન્નાહ (નાકમાંથી અવાજ)", en: "Ghunnah (Nasal)" },
    badge: { "lud-ar": "تجوید: غُنّہ", "lud-gu": "તજવીદ: ગુન્નાહ", en: "Ghunnah" },
    tip: {
      "lud-ar": "نون یا میم پر ناک سی 2 حرکات تک ہلکی آواز نکالو۔",
      "lud-gu": "નૂન કે મીમ પર નાકમાંથી ૨ હરકાત સુધી હળવો અવાજ કાઢો.",
      en: "Hold the nasal ghunnah sound smoothly for 2 counts."
    }
  },
  qalqalah: {
    title: { "lud-ar": "قلقلہ (گُونج)", "lud-gu": "કલકલાહ (ગુંજ)", en: "Qalqalah (Bounce)" },
    badge: { "lud-ar": "تجوید: قلقلہ", "lud-gu": "તજવીદ: કલકલાહ", en: "Qalqalah" },
    tip: {
      "lud-ar": "ق ط ب ج د پر جزم ہوئے تو ہلکی سی گُونج ساتھے آواز چھوڑو۔",
      "lud-gu": "ق ط ب ج د પર સુકૂન હોય ત્યારે હળવી ગુંજ સાથે અવાજ છોડો.",
      en: "Give a crisp bouncing echo on the qalqalah letter."
    }
  },
  consonant_h_ha: {
    title: { "lud-ar": "مخرج: ح انے ه نو فرق", "lud-gu": "મખરજ: ح અને ه નો ફર્ક", en: "Makhraj: ح vs ه" },
    badge: { "lud-ar": "مخرج: حلق", "lud-gu": "મખરજ: ગળું", en: "Throat (ح / ه)" },
    tip: {
      "lud-ar": "«ح» گلا نا بیچ سی صاف ہوا ساتھے نکالو، «ه» گلا نا سب سی نیچے سی۔",
      "lud-gu": "'ح' ગળાની વચ્ચેથી સાફ હવા સાથે કાઢો; 'ه' ગળાના નીચેના ભાગથી નીકળે છે.",
      en: "Pronounce ح cleanly from the middle throat, distinct from the deep ه."
    }
  },
  consonant_ain_hamza: {
    title: { "lud-ar": "مخرج: ع انے ء نو فرق", "lud-gu": "મખરજ: ع અને ء નો ફર્ક", en: "Makhraj: ع vs ء" },
    badge: { "lud-ar": "مخرج: حلق", "lud-gu": "મખરજ: ગળું", en: "Throat (ع / ء)" },
    tip: {
      "lud-ar": "«ع» گلا نا بیچ سی گہری آواز سی پڑھو، ہمزہ (ء) نی طرح جھٹکو نہ آپو یا گول نہ کرو۔",
      "lud-gu": "'ع' ગળાની વચ્ચેથી ઊંડા અવાજથી બોલો, હમઝા (ء) જેવો ઝટકો ન આપો.",
      en: "Pronounce ع deeply from the middle throat rather than a glottal stop ء."
    }
  },
  consonant_sad_sin: {
    title: { "lud-ar": "مخرج: بھاری ص vs پتلو س", "lud-gu": "મખરજ: ભારે ص vs પાતળો س", en: "Makhraj: ص vs س" },
    badge: { "lud-ar": "مخرج: ص / س", "lud-gu": "મખરજ: ص / س", en: "Heavy ص / Light س" },
    tip: {
      "lud-ar": "«ص» موں بھرینی بھاری (پُر) آواز سی پڑھو انے «س» پتلی آواز سی۔",
      "lud-gu": "'ص' ભારે અવાજથી બોલો અને 'س' પાતળા અવાજથી.",
      en: "Keep ص heavy and full-mouthed; keep س light and sharp."
    }
  },
  consonant_dad_dal: {
    title: { "lud-ar": "مخرج: ض انے د نو فرق", "lud-gu": "મખરજ: ض અને د નો ફર્ક", en: "Makhraj: ض vs د" },
    badge: { "lud-ar": "مخرج: ض / د", "lud-gu": "મખરજ: ض / د", en: "Side Tongue (ض / د)" },
    tip: {
      "lud-ar": "«ض» زبان نا کنارا نے اوپر نی داڑھ سی لگواری بھاری پڑھو، «د» نہ بولو۔",
      "lud-gu": "'ض' જીભની બાજુને ઉપરની દાઢ સાથે અડાડી ભારે બોલો, 'د' ન બોલો.",
      en: "Press the side edge of your tongue against the upper molars for ض, not د."
    }
  },
  consonant_ta_ta: {
    title: { "lud-ar": "مخرج: بھاری ط vs ہلکی ت", "lud-gu": "મખરજ: ભારે ط vs હળવો ت", en: "Makhraj: ط vs ت" },
    badge: { "lud-ar": "مخرج: ط / ت", "lud-gu": "મખરજ: ط / ت", en: "Heavy ط / Light ت" },
    tip: {
      "lud-ar": "«ط» موں بھرینی بھاری آواز سی پڑھو، «ت» ہلکی انے نرم آواز سی۔",
      "lud-gu": "'ط' મોં ભરીને ભારે અવાજથી અને 'ت' હળવા અવાજથી બોલો.",
      en: "Elevate the back of the tongue for heavy ط; keep ت light."
    }
  },
  consonant_qaf_kaf: {
    title: { "lud-ar": "مخرج: گہرو ق vs ہلکو ك", "lud-gu": "મખરજ: ઊંડો ق vs હળવો ك", en: "Makhraj: ق vs ك" },
    badge: { "lud-ar": "مخرج: ق / ك", "lud-gu": "મખરજ: ق / ك", en: "Deep ق / Light ك" },
    tip: {
      "lud-ar": "«ق» زبان نا سب سی پیچھا سی بھاری نکالو، «ك» تھوڑو آگے سی ہلکو نکالے چھے۔",
      "lud-gu": "'ق' જીભના પાછળના ભાગથી ભારે કાઢો, 'ك' આગળથી હળવો બોલાય છે.",
      en: "Articulate ق deeply from the back of the tongue, unlike lighter ك."
    }
  },
  consonant_dhal_zay: {
    title: { "lud-ar": "مخرج: نرم ذ vs سیٹی والو ز", "lud-gu": "મખરજ: નરમ ذ vs સીટી વાળો ز", en: "Makhraj: ذ vs ز" },
    badge: { "lud-ar": "مخرج: ذ / ز", "lud-gu": "મખરજ: ذ / ز", en: "Tip of Tongue (ذ / ز)" },
    tip: {
      "lud-ar": "«ذ» ما زبان نی نوک اوپر نا دانت سی ہلکی لگاؤ (بغیر سیٹی)؛ «ز» ما سیٹی جیوی آواز ہوئے چھے۔",
      "lud-gu": "'ذ' માં જીભની ટોચ ઉપરના દાંતને નરમાઈથી અડાડો; 'ز' માં સીટી જેવો અવાજ હોય છે.",
      en: "Touch tongue tip gently to upper teeth for soft ذ; do not turn it into buzzing ز."
    }
  },
  consonant_tha_sin: {
    title: { "lud-ar": "مخرج: نرم ث vs سیٹی والو س", "lud-gu": "મખરજ: નરમ ث vs પાતળો س", en: "Makhraj: ث vs س" },
    badge: { "lud-ar": "مخرج: ث / س", "lud-gu": "મખરજ: ث / س", en: "Tip of Tongue (ث / س)" },
    tip: {
      "lud-ar": "«ث» ما زبان نی نوک اوپر نا دانت نا کنارا سی لگاؤ، «س» نی طرح سیٹی نہ نکالو۔",
      "lud-gu": "'ث' માં જીભની ટોચ ઉપરના દાંતની ધારને અડાડો, 'س' જેવી સીટી ન કાઢો.",
      en: "Place tongue tip at the edge of upper front teeth for ث instead of hissing س."
    }
  },
  consonant_zha_dhal: {
    title: { "lud-ar": "مخرج: بھاری ظ vs ہلکو ذ", "lud-gu": "મખરજ: ભારે ظ vs હળવો ذ", en: "Makhraj: ظ vs ذ" },
    badge: { "lud-ar": "مخرج: ظ / ذ", "lud-gu": "મખરજ: ظ / ذ", en: "Heavy ظ / Light ذ" },
    tip: {
      "lud-ar": "«ظ» انے «ذ» دونوں دانت نی نوک سی نکالے چھے، پر «ظ» بھاری (مفخّم) انے «ذ» ہلکو چھے۔",
      "lud-gu": "'ظ' અને 'ذ' બંને દાંતની ધારથી નીકળે છે, પણ 'ظ' ભારે અને 'ذ' હળવો છે.",
      en: "Both touch the upper teeth edge, but ظ is heavy/full-mouthed while ذ is light."
    }
  },
  consonant_kha_ha: {
    title: { "lud-ar": "مخرج: اوپر حلق خ vs بیچ حلق ح", "lud-gu": "મખરજ: ખ (خ) vs હ (ح)", en: "Makhraj: خ vs ح" },
    badge: { "lud-ar": "مخرج: خ / ح", "lud-gu": "મખરજ: خ / ح", en: "Throat (خ / ح)" },
    tip: {
      "lud-ar": "«خ» گلا نا اوپر نا حصہ سی بھاری نکالو؛ «ح» گلا نا بیچ سی صاف نکالو۔",
      "lud-gu": "'خ' ગળાના ઉપરના ભાગથી ભારે કાઢો; 'ح' ગળાની વચ્ચેથી સાફ કાઢો.",
      en: "Pronounce خ from the upper throat (heavy); pronounce ح cleanly from the middle throat."
    }
  },
  consonant_shin_sin: {
    title: { "lud-ar": "مخرج: ش انے س نو فرق", "lud-gu": "મખરજ: ش અને س નો ફર્ક", en: "Makhraj: ش vs س" },
    badge: { "lud-ar": "مخرج: ش / س", "lud-gu": "મખરજ: ش / س", en: "Mid Tongue (ش / س)" },
    tip: {
      "lud-ar": "«ش» زبان نا بیچ سی پھیلیلی ہوا (تفشّی) ساتھے پڑھو؛ «س» زبان نی نوک سی۔",
      "lud-gu": "'ش' જીભની વચ્ચેથી ફેલાતી હવા સાથે વાંચો; 'س' જીભની ટોચથી.",
      en: "Let breath spread from the middle tongue for ش; keep س sharp at the tongue tip."
    }
  },
  dropped_letter: {
    isHifz: true,
    title: { "lud-ar": "حرف چُھوٹی گیو (ناقص ادائیگی)", "lud-gu": "અક્ષર છૂટી ગયો", en: "Dropped Letter / Opening Hamza" },
    badge: { "lud-ar": "حرف چُھوٹو", "lud-gu": "અક્ષર છૂટ્યો", en: "Missing Letter" },
    tip: {
      "lud-ar": "آ لفظ نو کوئی حرف (جیم شروع نو أَ «اَلم» ما، یا بیچ نو ع / ء) چُھوٹی گیو چھے — شروع سی ہر حرف صاف ادا کرو۔",
      "lud-gu": "આ શબ્દનો કોઈ અક્ષર (જેમ શરૂઆતનો 'أَ' અલમમાં, કે વચ્ચેનો ع / ء) છૂટી ગયો છે — દરેક અક્ષર સ્પષ્ટ બોલો.",
      en: "A letter in this word (such as opening أَ in أَلَمْ or medial ع / ء) was dropped — articulate the missing letter crisply from the start."
    }
  },
  consonant_other: {
    title: { "lud-ar": "حرف چُھوٹی گیو یا بدلائی گیو (مخرج)", "lud-gu": "અક્ષર છૂટી ગયો કે બદલાઈ ગયો (મખરજ)", en: "Letter Dropped or Swapped (Makhraj)" },
    badge: { "lud-ar": "حرف / مخرج", "lud-gu": "અક્ષર / મખરજ", en: "Consonant / Letter" },
    tip: {
      "lud-ar": "آ لفظ ما کوئی حرف (جیم أ / ع / ء یا کوئی ساکن حرف) چُھوٹی گیو یا الگ پڑھایو چھے — ہر حرف صاف ادا کرو۔",
      "lud-gu": "આ શબ્દમાં કોઈ અક્ષર (જેમ أ / ع / ء કે સુકૂન વાળો અક્ષર) છૂટી ગયો કે અલગ વંચાયો છે — દરેક અક્ષર સ્પષ્ટ બોલો.",
      en: "A letter in this word (such as an opening hamza أ, medial ء/ع, or consonant) was dropped or altered — articulate every letter clearly."
    }
  }
};

export function explainMistake(ev: any, lang: Lang): CoachMessage {
  const cls: string = String(ev?.errorClass || "unknown");
  const expectedView = formatTilawaPhonemes(ev?.expected);
  const heardView = formatTilawaPhonemes(ev?.observed);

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

  const exact = EXACT_CLASS_MAP[cls];
  if (exact) {
    return {
      isHifz: Boolean(exact.isHifz),
      title: exact.title[lang],
      badge: exact.badge[lang],
      tip: exact.tip[lang],
      maddSummary,
      expectedView, heardView
    };
  }

  if (cls.includes("madd")) {
    const d = EXACT_CLASS_MAP.madd_natural;
    return { isHifz: false, title: d.title[lang], badge: d.badge[lang], tip: d.tip[lang], maddSummary, expectedView, heardView };
  }

  return {
    isHifz: false,
    title: lang === "lud-ar" ? "تلفظ نو دھیان" : lang === "lud-gu" ? "ઉચ્ચારનું ધ્યાન" : "Pronunciation Note",
    badge: cls.replace(/_/g, " "),
    tip:
      lang === "lud-ar"
        ? "آ لفظ ایک وار قاری نی آواز ما سُنی نے فیر سی پڑھو۔"
        : lang === "lud-gu"
          ? "આ શબ્દ એક વાર કારીના અવાજમાં સાંભળીને ફરી વાંચો."
          : "Tap Listen to hear this ayah and repeat this word carefully.",
    maddSummary,
    expectedView, heardView
  };
}
