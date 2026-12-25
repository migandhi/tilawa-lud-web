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
  pickAudio: string;
  audioMatchSurah: string;
  scanPlay: string;
  stopScan: string;
  syncOffset: string;
  cdnReciter: string;
  legendTitle: string;
  listenAyah: string;
  hearInAudio: string;
  practiceAyah: string;
  startRecite: string;
  stopRecite: string;
  starting: string;
  stopping: string;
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
  reviewLabel: string;
  reviewTitle: string;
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
}

export const I18N: Record<Lang, Strings> = {
  "lud-ar": {
    dir: "rtl",
    brand: "تلاوتِ قرآن",
    tabSurah: "سورت مشق (بہترین چیک)",
    tabFree: "آزاد تلاوت",
    tabAudio: "میری آڈیو چیک",
    fromAyah: "آیت:",
    sensSensitive: "زیادہ حساس (سیکھوا ماٹے)",
    sensBalanced: "متوازن چیک",
    sensStrict: "صرف بڑی غلطیاں",
    tajweedColors: "تجوید رنگ",
    pronMode: "تجوید و مخارج AI",
    hifzMode: "حفظ موڈ",
    chimeLabel: "غلطی الرٹ",
    pickAudio: "اپنی آڈیو فائل چُنو (MP3 / WAV / M4A)",
    audioMatchSurah: "کھُلی سورت سی ملاوی غلطیاں پکڑو (2× بہتر)",
    scanPlay: "فوری فالو + غلطی چیک",
    stopScan: "بند کرو",
    syncOffset: "ہائی لائٹ ٹائمنگ:",
    cdnReciter: "آیت سُنوا ماٹے قاری:",
    legendTitle: "تجوید و وقف نا رنگ سمجھوا ماٹے کلک کرو",
    listenAyah: "قاری سُنو",
    hearInAudio: "اپنی آڈیو ما سُنو",
    practiceAyah: "آ آیت نی مشق",
    startRecite: "تلاوت شروع کرو",
    stopRecite: "تلاوت بند کرو",
    starting: "تیار تھئی رہو چھے...",
    stopping: "بند تھئی رہو چھے...",
    downloading: "آف لائن AI ماڈل پہلی وار ڈاؤنلوڈ تھئی رہو چھے (~42 MB)...",
    loadingCached: "فون ما محفوظ AI ماڈل لوڈ تھئی رہو چھے...",
    ready: "تیار چھے — آیت پڑھوانو شروع کرو",
    acquiring: "سُنی رہو چھے... آیت لبھی رہی چھے",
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
    reviewLabel: "مراجعہ",
    reviewTitle: "مراجعہ ماٹے محفوظ آیات",
    clearAll: "سب صاف کرو",
    markDone: "پُورو تھیو ✓",
    goTo: "کھولو",
    jumpAudio: "▶ سُنو",
    emptyList: "کوئی آیت باقی ناتھی۔",
    wordDetails: "لفظ نا احکام، تجوید و وقف",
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
    engineResetDone: "AI انجن تازہ تھئی گیو چھے — ہاوے تلاوت شروع کرو۔"
  },
  "lud-gu": {
    dir: "ltr",
    brand: "તિલાવતે કુર્આન",
    tabSurah: "સૂરત પ્રેક્ટિસ (સચોટ)",
    tabFree: "આઝાદ તિલાવત",
    tabAudio: "મારી ઓડિયો ચેક",
    fromAyah: "આયત:",
    sensSensitive: "વધુ સચોટ (શીખવા માટે)",
    sensBalanced: "સંતુલિત ચેક",
    sensStrict: "ફક્ત મોટી ભૂલો",
    tajweedColors: "તજવીદ રંગ",
    pronMode: "તજવીદ અને મખારિજ AI",
    hifzMode: "હિફ્ઝ મોડ",
    chimeLabel: "ભૂલ એલર્ટ",
    pickAudio: "તમારી ઓડિયો ફાઇલ પસંદ કરો (MP3 / WAV)",
    audioMatchSurah: "ખુલ્લી સૂરત સાથે મેળવી ભૂલો પકડો (2× બહેતર)",
    scanPlay: "ઝડપી ફોલો + ભૂલ ચેક",
    stopScan: "બંધ કરો",
    syncOffset: "હાઇલાઇટ ટાઇમિંગ:",
    cdnReciter: "આયત સાંભળવા માટે કારી:",
    legendTitle: "તજવીદ અને વક્ફના રંગ સમજવા ક્લિક કરો",
    listenAyah: "કારી સાંભળો",
    hearInAudio: "મારી ઓડિયોમાં સાંભળો",
    practiceAyah: "આ આયતની પ્રેક્ટિસ",
    startRecite: "તિલાવત શરૂ કરો",
    stopRecite: "તિલાવત બંધ કરો",
    starting: "શરૂ થઈ રહ્યું છે...",
    stopping: "બંધ થઈ રહ્યું છે...",
    downloading: "ઓફલાઇન AI મોડલ પહેલી વાર ડાઉનલોડ થઈ રહ્યું છે (~42 MB)...",
    loadingCached: "ફોનમાં સેવ થયેલ AI મોડલ લોડ થઈ રહ્યું છે...",
    ready: "તૈયાર છે — આયત વાંચવાનું શરૂ કરો",
    acquiring: "સાંભળી રહ્યું છે... આયત શોધી રહ્યું છે",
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
    reviewLabel: "પુનરાવર્તન",
    reviewTitle: "પુનરાવર્તન માટે સાચવેલી આયતો",
    clearAll: "બધું સાફ કરો",
    markDone: "થઈ ગયું ✓",
    goTo: "ખોલો",
    jumpAudio: "▶ સાંભળો",
    emptyList: "કોઈ આયત બાકી નથી.",
    wordDetails: "શબ્દના અહકામ, તજવીદ અને વક્ફ",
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
    engineResetDone: "AI એન્જિન રીસેટ થઈ ગયું — હવે તિલાવત શરૂ કરો."
  },
  en: {
    dir: "ltr",
    brand: "Tilawa Quran",
    tabSurah: "Practice Surah (Best)",
    tabFree: "Free Recitation",
    tabAudio: "Check My Audio",
    fromAyah: "Ayah:",
    sensSensitive: "Sensitive (Learner)",
    sensBalanced: "Balanced",
    sensStrict: "Strict (Major Only)",
    tajweedColors: "Tajweed Colors",
    pronMode: "Tajweed & Makharij AI",
    hifzMode: "Hifz Mode",
    chimeLabel: "Live Alert",
    pickAudio: "Choose Your Audio File (MP3 / WAV / M4A)",
    audioMatchSurah: "Check against open Surah (2× better error catch)",
    scanPlay: "Instant Follow + Check Errors",
    stopScan: "Stop",
    syncOffset: "Highlight Lead:",
    cdnReciter: "Reciter for Ayah Playback:",
    legendTitle: "Tap for Tajweed & Waqf color guide",
    listenAyah: "Listen to Qari",
    hearInAudio: "Hear in My Audio",
    practiceAyah: "Drill This Ayah",
    startRecite: "Start Reciting",
    stopRecite: "Stop Reciting",
    starting: "Starting...",
    stopping: "Stopping...",
    downloading: "Downloading offline AI model once (~42 MB)...",
    loadingCached: "Loading cached AI model from device...",
    ready: "Ready — begin reciting",
    acquiring: "Listening... locking onto your ayah",
    locked: "Following live",
    ambiguous: "Keep reciting...",
    lost: "Audio too quiet — speak clearly near mic",
    micDenied: "Please allow microphone permission and try again.",
    micInsecure: "HTTPS is required for microphone access.",
    micBusy: "Microphone was busy — please tap Start again.",
    retryReset: "Reset Engine",
    correctionsLabel: "Mistakes:",
    suspectedLabel: "Checking...",
    correctionsTitle: "Mistakes & Session Report",
    summaryTitle: "Session Summary",
    summaryPerfect: "MashaAllah! No confirmed mistakes detected.",
    reviewLabel: "Review",
    reviewTitle: "Saved Ayahs to Review",
    clearAll: "Clear All",
    markDone: "Done ✓",
    goTo: "Open",
    jumpAudio: "▶ Hear",
    emptyList: "No saved ayahs left.",
    wordDetails: "Word Ahkam, Tajweed & Waqf",
    noSpecialRule: "No special Tajweed color on this word — tap Listen below to hear the Qari.",
    loadingSurah: "Loading Surah...",
    decodingAudio: "Decoding your audio file...",
    scanningAudio: "High-speed AI scan & instant sync active...",
    scanComplete: "Full audio scan complete — 0ms instant sync ready!",
    offlineFallbackNotice: "Network unavailable — showing built-in Surah Al-Fatihah.",
    guideTitle: "Makharij, Ahkam al-Tajweed & Recitation Principles",
    diagTitle: "Engine Diagnostics & Recovery",
    resetEngine: "Reset AI Engine",
    clearCache: "Clear Cached Models",
    engineResetDone: "AI Engine reset cleanly — ready to recite."
  }
};
