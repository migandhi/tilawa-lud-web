export type Lang = "lud-ar" | "lud-gu" | "en";

export interface Strings {
  dir: "rtl" | "ltr";
  brand: string;
  tabSurah: string;
  tabFree: string;
  tabAudio: string;
  fromAyah: string;
  sensSensitive: string;
  sensBalanced: string;
  sensStrict: string;
  tajweedColors: string;
  pronMode: string;
  hifzMode: string;
  chimeLabel: string;
  prePrimeLabel: string;
  qariSectionTitle: string;
  uploadSectionTitle: string;
  playSurahBtn: string;
  repeatLabel: string;
  pickAudio: string;
  audioMatchSurah: string;
  scanPlay: string;
  stopScan: string;
  syncOffset: string;
  cdnReciter: string;
  legendTitle: string;
  listenQari: string;
  listenSlowQari: string;
  hearMyself: string;
  hearInAudio: string;
  fixMistake: string;
  startRecite: string;
  stopRecite: string;
  starting: string;
  stopping: string;
  primingStatus: string;
  speakNowLocked: string;
  auditingOpening: string;
  downloading: string;
  loadingCached: string;
  ready: string;
  acquiring: string;
  locked: string;
  ambiguous: string;
  lost: string;
  micDenied: string;
  micInsecure: string;
  micBusy: string;
  retryReset: string;
  correctionsLabel: string;
  suspectedLabel: string;
  correctionsTitle: string;
  summaryTitle: string;
  summaryPerfect: string;
  masteredBanner: string;
  reviewLabel: string;
  reviewTitle: string;
  weaknessTitle: string;
  clearAll: string;
  markDone: string;
  goTo: string;
  jumpAudio: string;
  emptyList: string;
  wordDetails: string;
  noSpecialRule: string;
  loadingSurah: string;
  decodingAudio: string;
  scanningAudio: string;
  scanComplete: string;
  offlineFallbackNotice: string;
  guideTitle: string;
  diagTitle: string;
  resetEngine: string;
  clearCache: string;
  engineResetDone: string;
  drillStudioTitle: string;
  drillStep1: string;
  drillStep2: string;
  drillStartCheck: string;
  expectedLbl: string;
  heardLbl: string;
  wordLbl: string;
  reciteFromStart: string;
  basmalaWaiting: string;
}

export const I18N: Record<Lang, Strings> = {
  "lud-ar": {
    dir: "rtl",
    brand: "تلاوتِ قرآن",
    tabSurah: "سورت مشق (مضبوط)",
    tabFree: "آزاد تلاوت",
    tabAudio: "قاری / میری آڈیو",
    fromAyah: "آیت:",
    sensSensitive: "زیادہ حساس (سیکھوا ماٹے)",
    sensBalanced: "متوازن چیک",
    sensStrict: "صرف بڑی غلطیاں",
    tajweedColors: "تجوید رنگ",
    pronMode: "تجوید و مخارج AI",
    hifzMode: "حفظ موڈ",
    chimeLabel: "غلطی الرٹ",
    prePrimeLabel: "پہلی آیت فوری لاک",
    qariSectionTitle: "قاری نی تلاوت سُنو (حصری / منشاوی وغیرہ)",
    uploadSectionTitle: "اپنی آڈیو فائل چیک کرو",
    playSurahBtn: "سورت / آیات سُنو",
    repeatLabel: "تکرار:",
    pickAudio: "آڈیو فائل چُنو (MP3 / WAV / M4A)",
    audioMatchSurah: "کھُلی سورت سی ملاوی غلطیاں پکڑو (2× بہتر)",
    scanPlay: "فوری فالو + غلطی چیک",
    stopScan: "بند کرو",
    syncOffset: "ہائی لائٹ ٹائمنگ:",
    cdnReciter: "قاری چُنو:",
    legendTitle: "تجوید و وقف نا رنگ سمجھوا ماٹے کلک کرو",
    listenQari: "قاری سُنو",
    listenSlowQari: "آہستہ (0.8×)",
    hearMyself: "اپنی آواز سُنو",
    hearInAudio: "فائل ما سُنو",
    fixMistake: "درست کرو (مشق)",
    startRecite: "تلاوت شروع کرو",
    stopRecite: "تلاوت بند کرو",
    starting: "تیار تھئی رہو چھے...",
    stopping: "جانچ پُوری تھئی رہی چھے...",
    primingStatus: "پہلی آیت ماٹے فوری لاک تیار تھئی رہو چھے...",
    speakNowLocked: "🟢 تیار چھے! پہلی آیت سی صاف پڑھو",
    auditingOpening: "شروعاتی آیت نی اضافی جانچ تھئی رہی چھے...",
    downloading: "آف لائن AI ماڈل پہلی وار ڈاؤنلوڈ تھئی رہو چھے (~42 MB)...",
    loadingCached: "فون ما محفوظ AI ماڈل لوڈ تھئی رہو چھے...",
    ready: "تیار چھے — آیت پڑھوانو شروع کرو",
    acquiring: "سُنی رہو چھے... پہلا لفظ لاک تھئی رہو چھے",
    locked: "تلاوت لائیو فالو تھئی رہی چھے",
    ambiguous: "آگے پڑھو...",
    lost: "آواز کم چھے، مائیک نی نزدیک صاف پڑھو",
    micDenied: "مائیکروفون نی اجازت آپو انے فیر سی کوشش کرو۔",
    micInsecure: "مائیکروفون ماٹے HTTPS ضروری چھے۔",
    micBusy: "مائیکروفون مصروف چھے — فیر سی کوشش کرو۔",
    retryReset: "ری سیٹ کرو",
    correctionsLabel: "غلطیاں / تصحیح:",
    suspectedLabel: "چیک تھئی رہو چھے...",
    correctionsTitle: "تلاوت نی تصحیح انے رپورٹ",
    summaryTitle: "تلاوت نو خلاصہ",
    summaryPerfect: "ماشاء اللہ! کوئی واضح غلطی ناتھی ملی۔",
    masteredBanner: "ماشاء اللہ! آ آیت درست پڑھی گئی — مراجعہ سی ہٹاوی دیو۔",
    reviewLabel: "مراجعہ",
    reviewTitle: "مراجعہ ماٹے محفوظ آیات انے کمزوریاں",
    weaknessTitle: "توماری خاص توجہ نا شعبہ:",
    clearAll: "سب صاف کرو",
    markDone: "پُورو تھیو ✓",
    goTo: "کھولو",
    jumpAudio: "▶ سُنو",
    emptyList: "کوئی آیت باقی ناتھی۔",
    wordDetails: "لفظ نا احکام، تجوید و اصلاح",
    noSpecialRule: "آ لفظ پر کوئی خاص تجوید رنگ ناتھی — قاری سُنوا ماٹے نیچے بٹن دباو۔",
    loadingSurah: "سورت لوڈ تھئی رہی چھے...",
    decodingAudio: "آڈیو فائل کھولی رہی چھے...",
    scanningAudio: "تیزی سی AI اسکین + فوری فالو چالو چھے...",
    scanComplete: "مکمل آڈیو اسکین تھی گیو — فوری فالو تیار چھے!",
    offlineFallbackNotice: "انٹرنیٹ دھیما چھے — محفوظ سورت الفاتحہ دکھاوائی رہی چھے۔",
    guideTitle: "مخارج، احکامِ تجوید انے تلاوت نا اصول",
    diagTitle: "انجن اسٹیٹس انے ری سیٹ",
    resetEngine: "AI انجن ری سیٹ کرو",
    clearCache: "محفوظ ماڈل صاف کرو",
    engineResetDone: "AI انجن تازہ تھئی گیو چھے — ہاوے تلاوت شروع کرو۔",
    drillStudioTitle: "غلطی درست کروا نی مشق (سُنو ← پڑھو ← چیک)",
    drillStep1: "1️⃣ پہلے اپنی آواز انے قاری (حصری / منشاوی) نی آواز نو فرق سُنو:",
    drillStep2: "2️⃣ ہاوے صرف آ آیت فیر سی پڑھو جب تک 0 غلطی نہ آوے:",
    drillStartCheck: "آ آیت چیک کرو",
    expectedLbl: "صحیح:",
    heardLbl: "سُنایو:",
    wordLbl: "لفظ:",
    reciteFromStart: "🟢 مائیک چالو چھے — پہلا لفظ سی صاف پڑھو",
    basmalaWaiting: "✨ بسم اللہ سُنائی — پہلی آیت نو انتظار چھے..."
  },
  "lud-gu": {
    dir: "ltr",
    brand: "તિલાવતે કુર્આન",
    tabSurah: "સૂરત પ્રેક્ટિસ (સચોટ)",
    tabFree: "આઝાદ તિલાવત",
    tabAudio: "કારી / મારી ઓડિયો",
    fromAyah: "આયત:",
    sensSensitive: "વધુ સચોટ (શીખવા માટે)",
    sensBalanced: "સંતુલિત ચેક",
    sensStrict: "ફક્ત મોટી ભૂલો",
    tajweedColors: "તજવીદ રંગ",
    pronMode: "તજવીદ અને મખારિજ AI",
    hifzMode: "હિફ્ઝ મોડ",
    chimeLabel: "ભૂલ એલર્ટ",
    prePrimeLabel: "પહેલી આયત ઝડપી લોક",
    qariSectionTitle: "કારીની તિલાવત સાંભળો (હુસરી / મિન્શાવી વગેરે)",
    uploadSectionTitle: "તમારી ઓડિયો ફાઇલ ચેક કરો",
    playSurahBtn: "સૂરત / આયતો સાંભળો",
    repeatLabel: "રિપીટ:",
    pickAudio: "ઓડિયો ફાઇલ પસંદ કરો (MP3 / WAV)",
    audioMatchSurah: "ખુલ્લી સૂરત સાથે મેળવી ભૂલો પકડો (2× બહેતર)",
    scanPlay: "ઝડપી ફોલો + ભૂલ ચેક",
    stopScan: "બંધ કરો",
    syncOffset: "હાઇલાઇટ ટાઇમિંગ:",
    cdnReciter: "કારી પસંદ કરો:",
    legendTitle: "તજવીદ અને વક્ફના રંગ સમજવા ક્લિક કરો",
    listenQari: "કારી સાંભળો",
    listenSlowQari: "ધીમે (0.8×)",
    hearMyself: "મારો અવાજ સાંભળો",
    hearInAudio: "ફાઇલમાં સાંભળો",
    fixMistake: "સુધારો (પ્રેક્ટિસ)",
    startRecite: "તિલાવત શરૂ કરો",
    stopRecite: "તિલાવત બંધ કરો",
    starting: "તૈયાર થઈ રહ્યું છે...",
    stopping: "તપાસ પૂરી થઈ રહી છે...",
    primingStatus: "પહેલી આયત માટે ઝડપી લોક તૈયાર થઈ રહ્યું છે...",
    speakNowLocked: "🟢 તૈયાર છે! પહેલી આયતથી સ્પષ્ટ વાંચો",
    auditingOpening: "શરૂઆતની આયતની વધારાની તપાસ થઈ રહી છે...",
    downloading: "ઓફલાઇન AI મોડલ પહેલી વાર ડાઉનલોડ થઈ રહ્યું છે (~42 MB)...",
    loadingCached: "ફોનમાં સેવ થયેલ AI મોડલ લોડ થઈ રહ્યું છે...",
    ready: "તૈયાર છે — આયત વાંચવાનું શરૂ કરો",
    acquiring: "સાંભળી રહ્યું છે... પહેલો શબ્દ લોક થઈ રહ્યો છે",
    locked: "તિલાવત લાઇવ ફોલો થઈ રહી છે",
    ambiguous: "આગળ વાંચો...",
    lost: "અવાજ ધીમો છે, માઇક પાસે સ્પષ્ટ વાંચો",
    micDenied: "માઇક્રોફોનની પરવાનગી આપો અને ફરી પ્રયાસ કરો.",
    micInsecure: "માઇક્રોફોન માટે HTTPS જરૂરી છે.",
    micBusy: "માઇક્રોફોન વ્યસ્ત છે — ફરી પ્રયાસ કરો.",
    retryReset: "રીસેટ કરો",
    correctionsLabel: "ભૂલો / સુધારા:",
    suspectedLabel: "તપાસ ચાલુ...",
    correctionsTitle: "તિલાવતના સુધારા અને રિપોર્ટ",
    summaryTitle: "તિલાવતનો સારાંશ",
    summaryPerfect: "માશાઅલ્લાહ! કોઈ મોટી ભૂલ મળી નથી.",
    masteredBanner: "માશાઅલ્લાહ! આ આયત સાચી વંચાઈ — પુનરાવર્તનમાંથી પૂરી થઈ!",
    reviewLabel: "પુનરાવર્તન",
    reviewTitle: "પુનરાવર્તન માટે સાચવેલી આયતો",
    weaknessTitle: "તમારા મુખ્ય ધ્યાનના વિષયો:",
    clearAll: "બધું સાફ કરો",
    markDone: "થઈ ગયું ✓",
    goTo: "ખોલો",
    jumpAudio: "▶ સાંભળો",
    emptyList: "કોઈ આયત બાકી નથી.",
    wordDetails: "શબ્દના અહકામ, તજવીદ અને સુધારો",
    noSpecialRule: "આ શબ્દ પર કોઈ ખાસ તજવીદ રંગ નથી — કારી સાંભળવા નીચેનું બટન દબાવો.",
    loadingSurah: "સૂરત લોડ થઈ રહી છે...",
    decodingAudio: "ઓડિયો ફાઇલ ખુલી રહી છે...",
    scanningAudio: "ઝડપથી AI સ્કેન + લાઇવ ફોલો ચાલુ છે...",
    scanComplete: "આખી ઓડિયો સ્કેન થઈ ગઈ — ઝડપી ફોલો તૈયાર!",
    offlineFallbackNotice: "ઇન્ટરનેટ ધીમું છે — ઓફલાઇન સૂરત અલ-ફાતિહા બતાવી રહ્યા છીએ.",
    guideTitle: "મખારિજ, અહકામે તજવીદ અને તિલાવતના ઉસૂલ",
    diagTitle: "એન્જિન સ્ટેટસ અને રીસેટ",
    resetEngine: "AI એન્જિન રીસેટ કરો",
    clearCache: "સેવ મોડલ સાફ કરો",
    engineResetDone: "AI એન્જિન રીસેટ થઈ ગયું — હવે તિલાવત શરૂ કરો.",
    drillStudioTitle: "ભૂલ સુધારવાની પ્રેક્ટિસ (સાંભળો → વાંચો → ચેક)",
    drillStep1: "1️⃣ પહેલાં તમારો અવાજ અને કારી (હુસરી / મિન્શાવી) વચ્ચેનો ફર્ક સાંભળો:",
    drillStep2: "2️⃣ હવે ફક્ત આ આયત ફરી વાંચો જ્યાં સુધી 0 ભૂલ ન આવે:",
    drillStartCheck: "આ આયત ચેક કરો",
    expectedLbl: "સાચું:",
    heardLbl: "સંભળાયું:",
    wordLbl: "શબ્દ:",
    reciteFromStart: "🟢 માઇક ચાલુ છે — પહેલા શબ્દથી સ્પષ્ટ વાંચો",
    basmalaWaiting: "✨ બિસ્મિલ્લાહ સંભળાયું — પહેલી આયતની રાહ..."
  },
  en: {
    dir: "ltr",
    brand: "Tilawa Quran",
    tabSurah: "Practice Surah (Best)",
    tabFree: "Free Recitation",
    tabAudio: "Qari & My Audio",
    fromAyah: "Ayah:",
    sensSensitive: "Sensitive (Learner)",
    sensBalanced: "Balanced",
    sensStrict: "Strict (Major Only)",
    tajweedColors: "Tajweed Colors",
    pronMode: "Tajweed & Makharij AI",
    hifzMode: "Hifz Mode",
    chimeLabel: "Live Alert",
    prePrimeLabel: "Instant First-Ayah Lock",
    qariSectionTitle: "Listen to Qari (Husary, Minshawi & 10 Reciters)",
    uploadSectionTitle: "Check & Follow Your Uploaded Audio",
    playSurahBtn: "Play Surah / Range",
    repeatLabel: "Repeat:",
    pickAudio: "Choose Audio File (MP3 / WAV / M4A)",
    audioMatchSurah: "Check against open Surah (2× better error catch)",
    scanPlay: "Instant Follow + Check Errors",
    stopScan: "Stop",
    syncOffset: "Highlight Lead:",
    cdnReciter: "Select Qari:",
    legendTitle: "Tap for Tajweed & Waqf color guide",
    listenQari: "Hear Qari",
    listenSlowQari: "Slow (0.8×)",
    hearMyself: "Hear Myself",
    hearInAudio: "Hear in File",
    fixMistake: "Fix & Master",
    startRecite: "Start Reciting",
    stopRecite: "Stop Reciting",
    starting: "Starting...",
    stopping: "Finishing audit...",
    primingStatus: "Pre-locking AI onto opening ayah...",
    speakNowLocked: "🟢 Ready & Locked — Recite clearly now!",
    auditingOpening: "Auditing opening words so nothing was missed...",
    downloading: "Downloading offline AI model once (~42 MB)...",
    loadingCached: "Loading cached AI model from device...",
    ready: "Ready — begin reciting",
    acquiring: "Listening... locking onto opening words",
    locked: "Following live",
    ambiguous: "Keep reciting...",
    lost: "Audio too quiet — speak clearly near mic",
    micDenied: "Please allow microphone permission and try again.",
    micInsecure: "HTTPS is required for microphone access.",
    micBusy: "Microphone was busy — please tap Start again.",
    retryReset: "Reset Engine",
    correctionsLabel: "Mistakes:",
    suspectedLabel: "Checking...",
    correctionsTitle: "Mistakes & Improvement Report",
    summaryTitle: "Session Summary",
    summaryPerfect: "MashaAllah! No mistakes detected.",
    masteredBanner: "MashaAllah! Ayah recited cleanly — marked Mastered & cleared from Review!",
    reviewLabel: "Review",
    reviewTitle: "Saved Ayahs & Focus Areas",
    weaknessTitle: "Your Top Areas to Improve:",
    clearAll: "Clear All",
    markDone: "Done ✓",
    goTo: "Open",
    jumpAudio: "▶ Hear",
    emptyList: "No saved ayahs left.",
    wordDetails: "Word Ahkam, Tajweed & Correction",
    noSpecialRule: "No special Tajweed color on this word — tap Hear Qari below.",
    loadingSurah: "Loading Surah...",
    decodingAudio: "Decoding your audio file...",
    scanningAudio: "High-speed AI scan & instant sync active...",
    scanComplete: "Full audio scan complete — 0ms instant sync ready!",
    offlineFallbackNotice: "Network unavailable — showing built-in Surah Al-Fatihah.",
    guideTitle: "Makharij, Ahkam al-Tajweed & Recitation Principles",
    diagTitle: "Engine Diagnostics & Recovery",
    resetEngine: "Reset AI Engine",
    clearCache: "Clear Cached Models",
    engineResetDone: "AI Engine reset cleanly — ready to recite.",
    drillStudioTitle: "Fix & Master Drill (Compare → Repeat → Verify)",
    drillStep1: "1️⃣ Compare your own voice side-by-side with the Qari (normal or 0.8× slow):",
    drillStep2: "2️⃣ Now recite this single ayah cleanly until you score 0 mistakes:",
    drillStartCheck: "Recite & Verify This Ayah",
    expectedLbl: "Expected:",
    heardLbl: "Heard:",
    wordLbl: "Word:",
    reciteFromStart: "🟢 Mic Live — Recite clearly from Word 1",
    basmalaWaiting: "✨ Basmala heard — waiting for Ayah 1..."
  }
};
