import type { Lang } from "./i18n";

export type GuideTabId = "makharij" | "sifat" | "ahkam" | "principles";

export const GUIDE_TABS: Array<{ id: GuideTabId; label: Record<Lang, string> }> = [
  { id: "makharij", label: { "lud-ar": "1. مخارج الحروف", "lud-gu": "૧. મખારિજ", en: "1. Makharij (5 Zones)" } },
  { id: "sifat", label: { "lud-ar": "2. صفات الحروف", "lud-gu": "૨. સિફાત", en: "2. Sifat (Qualities)" } },
  { id: "ahkam", label: { "lud-ar": "3. احکام و وقف", "lud-gu": "૩. અહકામ અને વક્ફ", en: "3. Ahkam & Waqf" } },
  { id: "principles", label: { "lud-ar": "4. تلاوت نا اصول", "lud-gu": "૪. તિલાવતના ઉસૂલ", en: "4. Principles & Adab" } }
];

const VOCAL_TRACT_SVG = `
<div class="makharij-svg-wrap">
  <svg viewBox="0 0 360 190" width="340" height="180" xmlns="http://www.w3.org/2000/svg" aria-label="5 Makharij Zones">
    <rect x="4" y="4" width="352" height="182" rx="12" fill="none" stroke="#165b45" stroke-opacity="0.25"/>
    <!-- Nasal / Khayshum -->
    <ellipse cx="145" cy="40" rx="58" ry="18" fill="#c85000" fill-opacity="0.18" stroke="#c85000" stroke-width="1.5"/>
    <text x="145" y="44" text-anchor="middle" font-size="11" font-weight="700" fill="#c85000">5. Al-Khayshum (خيشوم — Ghunnah)</text>
    <!-- Lips / Shafatan -->
    <rect x="16" y="72" width="76" height="44" rx="10" fill="#0077b6" fill-opacity="0.16" stroke="#0077b6" stroke-width="1.5"/>
    <text x="54" y="91" text-anchor="middle" font-size="11" font-weight="700" fill="#0077b6">4. Lips</text>
    <text x="54" y="106" text-anchor="middle" font-size="11" fill="#0077b6">ف ب م و</text>
    <!-- Tongue / Lisan -->
    <rect x="102" y="70" width="132" height="52" rx="12" fill="#165b45" fill-opacity="0.16" stroke="#165b45" stroke-width="1.5"/>
    <text x="168" y="90" text-anchor="middle" font-size="11" font-weight="700" fill="#165b45">3. Al-Lisan (لسان — Tongue)</text>
    <text x="168" y="107" text-anchor="middle" font-size="10" fill="#165b45">ق ك | ج ش ي ض | ل ن ر ط د ت ص ز س ظ ذ ث</text>
    <!-- Throat / Halq -->
    <rect x="246" y="64" width="100" height="106" rx="12" fill="#9a0389" fill-opacity="0.14" stroke="#9a0389" stroke-width="1.5"/>
    <text x="296" y="84" text-anchor="middle" font-size="11" font-weight="700" fill="#9a0389">2. Al-Halq (حلق)</text>
    <text x="296" y="105" text-anchor="middle" font-size="11" fill="#9a0389">Top: غ خ</text>
    <text x="296" y="128" text-anchor="middle" font-size="11" fill="#9a0389">Mid: ع ح</text>
    <text x="296" y="151" text-anchor="middle" font-size="11" fill="#9a0389">Low: ء ه</text>
    <!-- Jawf / Empty Space -->
    <rect x="36" y="136" width="198" height="34" rx="10" fill="#1d4ed8" fill-opacity="0.15" stroke="#1d4ed8" stroke-width="1.5"/>
    <text x="135" y="157" text-anchor="middle" font-size="11" font-weight="700" fill="#1d4ed8">1. Al-Jawf (جوف — Madd: ا و ي)</text>
  </svg>
</div>`;

interface GuideItem {
  title: Record<Lang, string>;
  letters?: string;
  body: Record<Lang, string>;
}

const DATA: Record<GuideTabId, GuideItem[]> = {
  makharij: [
    {
      title: { "lud-ar": "1. الجَوف (موں انے گلا نو خالی حصّو)", "lud-gu": "૧. અલ-જૌફ (મોં અને ગળાનો ખાલી ભાગ)", en: "1. Al-Jawf (Oral & Throat Cavity)" },
      letters: "ا  و  ي (حروفِ مدّ)",
      body: {
        "lud-ar": "تینے مدّ نا حروف (زبر بعد الف، پیش بعد واؤ، زیر بعد یا) یہاں سی کھُلی آواز ما نکالے چھے۔",
        "lud-gu": "ત્રણેય મદ્દના અક્ષરો (ا و ي) અહીંથી ખુલ્લા અવાજમાં નીકળે છે.",
        en: "The three elongated Madd vowels (ا و ي) flow freely from the open cavity."
      }
    },
    {
      title: { "lud-ar": "2. الحَلق (گلو — 3 حصّہ)", "lud-gu": "૨. અલ-હલ્ક (ગળું — ૩ ભાગ)", en: "2. Al-Halq (The Throat — 3 Levels)" },
      letters: "نیچے: ء ه  |  بیچ: ع ح  |  اوپر: غ خ",
      body: {
        "lud-ar": "گلا نا سب سی نیچے سی (ء ه)، بیچ سی صاف (ع ح)، انے اوپر سی (غ خ) نکالے چھے۔",
        "lud-gu": "ગળાના નીચેથી (ء ه), વચ્ચેથી (ع ح), અને ઉપરના ભાગથી (غ خ) નીકળે છે.",
        en: "Deep throat (ء ه), middle throat (ع ح), and upper throat near the mouth (غ خ)."
      }
    },
    {
      title: { "lud-ar": "3. اللِّسان (زبان — 18 حروف)", "lud-gu": "૩. અલ-લિસાન (જીભ — ૧૮ અક્ષરો)", en: "3. Al-Lisan (The Tongue — 18 Letters)" },
      letters: "ق ك  |  ج ش ي  |  ض  |  ل ن ر  |  ط د ت  |  ص ز س  |  ظ ذ ث",
      body: {
        "lud-ar": "پیچھو: ق ك | بیچ: ج ش ي | کنارو + داڑھ: ض | نوک: ل ن ر، ط د ت (دانت نی جڑ)، ص ز س (سیٹی)، ظ ذ ث (اوپر نا دانت نی نوک)۔",
        "lud-gu": "પાછળ: ق ك | વચ્ચે: ج ش ي | બાજુ: ض | ટોચ: ل ن ر, ط د ت, ص ز س, અને ઉપરના દાંતને અડીને ظ ذ ث.",
        en: "Back (ق ك), middle (ج ش ي), side edge (ض), and tip zones (ل ن ر / ط د ت / ص ز س / ظ ذ ث)."
      }
    },
    {
      title: { "lud-ar": "4. الشَّفَتان (ہونٹ — 4 حروف)", "lud-gu": "૪. અશ-શફતાન (હોઠ — ૪ અક્ષરો)", en: "4. Ash-Shafatan (The Lips — 4 Letters)" },
      letters: "ف  ب  م  و",
      body: {
        "lud-ar": "«ف» اوپر نا دانت نیچے نا ہونٹ پر؛ «ب م» دونوں ہونٹ ملاوی نے؛ «و» ہونٹ گول کرینی۔",
        "lud-gu": "'ف' ઉપરના દાંત નીચેના હોઠ પર; 'ب م' બંને હોઠ ભેગા કરીને; 'و' હોઠ ગોળ કરીને.",
        en: "ف (upper teeth on lower lip), ب & م (lips together), و (lips rounded)."
      }
    },
    {
      title: { "lud-ar": "5. الخَيشوم (ناک نو بانسو)", "lud-gu": "૫. અલ-ખૈશૂમ (નાકનો ભાગ)", en: "5. Al-Khayshum (Nasal Passage)" },
      letters: "غُنّہ (نّ  مّ  إخفاء  إدغام  إقلاب)",
      body: {
        "lud-ar": "غُنّہ نی آواز ناک سی نکالے چھے — نون انے میم نا احکام ما 2 حرکات تک روکوانو ہوئے چھے۔",
        "lud-gu": "ગુન્નાહનો અવાજ નાકમાંથી નીકળે છે — ૨ હરકાત સુધી રોકવાનું હોય છે.",
        en: "Source of all Ghunnah nasal resonance (2 counts on نّ, مّ, Ikhfa, Idgham with Ghunnah, Iqlab)."
      }
    }
  ],
  sifat: [
    {
      title: { "lud-ar": "تفخیم و ترقیق (بھاری / ہلکو)", "lud-gu": "તફ્ખીમ અને તરકીક (ભારે / હળવું)", en: "Isti'la (Heavy) vs Istifal (Light)" },
      letters: "مفخّم: خ ص ض غ ط ق ظ",
      body: {
        "lud-ar": "آ 7 حروف ہمیشہ بھاری (مفخّم) پڑھاے چھے۔ اللّٰه نو لام انے «ر» زبر/پیش ساتھے بھاری انے زیر ساتھے ہلکو (مرقّق) ہوئے چھے۔",
        "lud-gu": "આ ૭ અક્ષરો હંમેશા ભારે (મુફખ્ખમ) બોલાય છે. 'અલ્લાહ' અને 'ر' ઝબર/પેશ સાથે ભારે અને ઝેર સાથે હળવા બોલાય છે.",
        en: "These 7 letters are always heavy. ر and Ismul Jalalat (اللّٰه) are heavy with fatha/damma and light with kasra."
      }
    },
    {
      title: { "lud-ar": "ہمس (ہوا چلوی) vs جہر (آواز مضبوط)", "lud-gu": "હમ્સ (હવા વહેવી) vs જહ્ર", en: "Hams (Breath) vs Jahr (Voiced)" },
      letters: "ہمس: ف ح ث ه ش خ ص س ك ت",
      body: {
        "lud-ar": "آ 10 حروف (فحثه شخص سكت) پڑھوا وقت ہلکی ہوا جاری رہے چھے؛ باقی حروف ما ہوا بند رہی آواز مضبوط نکالے چھے۔",
        "lud-gu": "આ ૧૦ અક્ષરો બોલતી વખતે હળવી હવા વહે છે; બાકીના અક્ષરોમાં અવાજ મજબૂત રહે છે.",
        en: "Gentle breath flows on these 10 letters (especially with sukoon); all other letters are voiced without breath."
      }
    },
    {
      title: { "lud-ar": "قلقلہ، صفیر، تفشّی انے استطالت", "lud-gu": "કલકલાહ, સફીર, તફશ્શી અને ઇસ્તિતાલત", en: "Qalqalah, Safeer, Tafashshi & Istitalah" },
      letters: "قلقلہ: ق ط ب ج د  |  صفیر: ص ز س  |  تفشّی: ش  |  استطالت: ض",
      body: {
        "lud-ar": "قلقلہ = جزم پر گُونج؛ صفیر = سیٹی جیوی تیز آواز؛ تفشّی = ش ما موں ما ہوا پھیلوی؛ استطالت = ض ما زبان نا کنارا نو لمباو۔",
        "lud-gu": "કલકલાહ = ગુંજ; સફીર = સીટી જેવો અવાજ; તફશ્શી = ش માં હવા ફેલાવી; ઇસ્તિતાલત = ض નો લાંબો ઉચ્ચાર.",
        en: "Qalqalah = bounce; Safeer = whistling sharpness; Tafashshi = air spreading in ش; Istitalah = lateral stretch of ض."
      }
    }
  ],
  ahkam: [
    {
      title: { "lud-ar": "نون ساکن انے تنوین نا 4 احکام", "lud-gu": "નૂન સાકિન અને તનવીનના ૪ અહકામ", en: "4 Rules of Noon Sakinah & Tanween" },
      body: {
        "lud-ar": "1) إظهار (ء ه ع ح غ خ): صاف پڑھو۔ 2) إدغام (ي ر م ل و ن): ملاوی نے پڑھو (ل ر بغیر غُنّہ)۔ 3) إقلاب (ب): میم + غُنّہ۔ 4) إخفاء (باقی 15 حروف): چُھپاوی نے غُنّہ کرو۔",
        "lud-gu": "૧) ઇઝહાર (ء ه ع ح غ خ): સ્પષ્ટ. ૨) ઇદગામ (ي ر م ل و ن): ભેળવો (ل ر ગુન્નાહ વગર). ૩) ઇકલાબ (ب): મીમ + ગુન્નાહ. ૪) ઇખ્ફા (બાકી ૧૫): છુપાવીને ગુન્નાહ.",
        en: "1) Izhar (throat letters): clear. 2) Idgham (يرملون): merge (ل/ر without ghunnah). 3) Iqlab (ب): meem + ghunnah. 4) Ikhfa (remaining 15): concealed nasal."
      }
    },
    {
      title: { "lud-ar": "میم ساکن نا 3 احکام", "lud-gu": "મીમ સાકિનના ૩ અહકામ", en: "3 Rules of Meem Sakinah" },
      body: {
        "lud-ar": "1) إخفاء شفوی (م + ب): ہلکو غُنّہ۔ 2) إدغام شفوی (م + م): ملاوی نے غُنّہ۔ 3) إظهار شفوی (باقی حروف): بالکل صاف میم پڑھو۔",
        "lud-gu": "૧) ઇખ્ફા શફવી (م + ب): હળવું ગુન્નાહ. ૨) ઇદગામ શફવી (م + م): ભેગા કરી ગુન્નાહ. ૩) ઇઝહાર શફવી (બાકી): સ્પષ્ટ મીમ.",
        en: "1) Ikhfa Shafawi before ب. 2) Idgham Shafawi before م. 3) Izhar Shafawi (clear meem) before all other letters."
      }
    },
    {
      title: { "lud-ar": "وقف نا اہم نشانات (مصحف ما رُکوانا اصول)", "lud-gu": "વક્ફની નિશાનીઓ (રોકાવાના નિયમો)", en: "Mushaf Waqf (Stopping) Signs" },
      letters: "مـ  |  لا  |  ج  |  قلى  |  صلى  |  ∴",
      body: {
        "lud-ar": "مـ = ضرور رُکو | لا = نہ رُکو | ج = رُکوانو یا ملاوانو دونوں جائز | قلى = رُکوانو بہتر | صلى = ملاوانو بہتر | ∴ = دو ما سی صرف ایک جگہ رُکو۔",
        "lud-gu": "مـ = જરૂર રોકાઓ | لا = ન રોકાઓ | ج = બંને જાઇઝ | قلى = રોકાવું બહેતર | صلى = જોડીને વાંચવું બહેતર | ∴ = બેમાંથી એક જગ્યાએ રોકાઓ.",
        en: "مـ Must stop | لا Do not stop | ج Optional | قلى Prefer stop | صلى Prefer continue | ∴ Stop at one mark only."
      }
    }
  ],
  principles: [
    {
      title: { "lud-ar": "1. ترتیل انے رفتار (آرام سی صاف تلاوت)", "lud-gu": "૧. તરતીલ (ધીમે અને સ્પષ્ટ તિલાવત)", en: "1. Tarteel (Measured, Clear Pace)" },
      body: {
        "lud-ar": "قرآن آرام سی، ہر حرف نو حق ادا کرینی پڑھو (ترتیل)۔ گھنی تیز رفتار ما حروف، مدّ انے حرکات دبی جاے چھے۔",
        "lud-gu": "કુર્આન ધીમેથી અને દરેક અક્ષરનો હક અદા કરીને વાંચો (તરતીલ). બહુ ઝડપથી વાંચવાથી અક્ષરો અને મદ્દ દબાઈ જાય છે.",
        en: "Recite calmly with Tarteel so every letter, harakah, and madd gets its full measure."
      }
    },
    {
      title: { "lud-ar": "2. استعاذہ انے بسملہ", "lud-gu": "૨. ઇસ્તિઆઝાહ અને બિસ્મિલ્લાહ", en: "2. Isti'adha & Basmala" },
      body: {
        "lud-ar": "تلاوت نی شروعات أَعُوذُ بِاللّٰهِ مِنَ الشَّيْطَانِ الرَّجِيمِ سی کرو؛ سورۃ التوبہ (9) سوا ہر سورت نی شروعات بِسْمِ اللّٰهِ سی کرو۔",
        "lud-gu": "તિલાવતની શરૂઆત અઊઝુબિલ્લાહથી કરો; સૂરત અત-તૌબા (૯) સિવાય દરેક સૂરતની શરૂઆત બિસ્મિલ્લાહથી કરો.",
        en: "Begin with Isti'adha, and recite Basmala at the start of every Surah except Surah At-Tawbah (9)."
      }
    },
    {
      title: { "lud-ar": "3. وقف انے ابتداء نو اصول", "lud-gu": "૩. વક્ફ અને ઇબ્તિદાના નિયમો", en: "3. Stopping & Resuming (Waqf & Ibtida)" },
      body: {
        "lud-ar": "جہاں رُکو وہاں آخری حرف ساکن (جزم) کرو (دو زبر پر الف مدّ عوض)۔ سانس ختم تھاے تو لفظ بیچ ما نہ توڑو، ایک دو لفظ پیچھے سی فیر سی ملاوی نے پڑھو۔",
        "lud-gu": "જ્યાં રોકાઓ ત્યાં છેલ્લા અક્ષરને સાકિન કરો. શ્વાસ ખૂટે તો શબ્દ વચ્ચેથી ન તોડો, ૧-૨ શબ્દ પાછળથી ફરી જોડીને વાંચો.",
        en: "Stop with sukoon on the last letter (or Madd Iwad on double fatha). Never split a word; resume 1–2 words back if breath runs out."
      }
    },
    {
      title: { "lud-ar": "4. لحنِ جلی انے لحنِ خفی سی بچو", "lud-gu": "૪. લહ્ને જલી અને લહ્ને ખફીથી બચો", en: "4. Avoiding Major & Minor Errors" },
      body: {
        "lud-ar": "لحنِ جلی (بڑی غلطی): حرف بدلائی جاوو (ح/ه، ض/د)، حرکت یا شَدّہ چُھوٹی جاوو۔ لحنِ خفی: غُنّہ، مدّ یا تفخیم ما کمی۔ پہلے لحنِ جلی درست کرو، پچھی تجوید نکھارو۔",
        "lud-gu": "લહ્ને જલી (મોટી ભૂલ): અક્ષર કે હરકત બદલાઈ જવી. લહ્ને ખફી: ગુન્નાહ, મદ્દ કે તફ્ખીમમાં કમી. પહેલાં અક્ષરો અને હરકાત શુદ્ધ કરો.",
        en: "First eliminate Lahn Jali (swapped letters, wrong vowels, missed shadda), then polish Lahn Khafi (madd counts, ghunnah, tafkheem)."
      }
    }
  ]
};

export function renderGuideTab(tab: GuideTabId, lang: Lang): string {
  const items = DATA[tab];
  const diagram = tab === "makharij" ? VOCAL_TRACT_SVG : "";
  const cards = items
    .map(
      (it) => `
    <div class="guide-card">
      <h4>${it.title[lang]}</h4>
      ${it.letters ? `<div class="arabic-letters" dir="rtl" lang="ar">${it.letters}</div>` : ""}
      <p>${it.body[lang]}</p>
    </div>`
    )
    .join("");
  return diagram + cards;
}
