export type Lang = "lud-ar" | "lud-gu" | "en";

export interface Strings {
  dir: "rtl" | "ltr";
  brand: string;
  modeFree: string;
  modeSurah: string;
  fromAyah: string;
  tajweedColors: string;
  pronMode: string;
  hifzMode: string;
  ownAudio: string;
  pickAudio: string;
  autoFollow: string;
  autoFollowOn: string;
  syncOffset: string;
  cdnReciter: string;
  legendTitle: string;
  listenAyah: string;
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
  reviewLabel: string;
  reviewTitle: string;
  clearAll: string;
  markDone: string;
  goTo: string;
  emptyList: string;
  wordDetails: string;
  noSpecialRule: string;
  loadingSurah: string;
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
    modeFree: "آزاد تلاوت (کوئی بھی سورت)",
    modeSurah: "آج سورت / آیت رینج (مضبوط چیک)",
    fromAyah: "آیت:",
    tajweedColors: "تجوید رنگ",
    pronMode: "تجوید و مخارج AI",
    hifzMode: "حفظ موڈ",
    ownAudio: "اپنی آڈیو",
    pickAudio: "اپنی آڈیو فائل چُنو (MP3 / WAV / M4A)",
    autoFollow: "آڈیو فالو کرو",
    autoFollowOn: "آڈیو فالو چالو چھے",
    syncOffset: "آڈیو سِنک:",
    cdnReciter: "آیت سُنوا ماٹے قاری:",
    legendTitle: "تجوید و وقف نا رنگ سمجھوا ماٹے کلک کرو",
    listenAyah: "آیت سُنو",
    startRecite: "تلاوت شروع کرو",
    stopRecite: "تلاوت بند کرو",
    starting: "تیار تھئی رہو چھے...",
    stopping: "بند تھئی رہو چھے...",
    downloading: "آف لائن AI ماڈل پہلی وار ڈاؤنلوڈ تھئی رہو چھے (~42 MB)...",
    loadingCached: "فون ما محفوظ AI ماڈل لوڈ تھئی رہو چھے...",
    ready: "تیار چھے — کوئی بھی آیت پڑھوانو شروع کرو",
    acquiring: "سُنی رہو چھے... آیت لبھی رہی چھے",
    locked: "تلاوت فالو تھئی رہی چھے",
    ambiguous: "آگے پڑھو...",
    lost: "آواز صاف ناتھی، تھوڑو زور سی پڑھو",
    micDenied: "مائیکروفون نی اجازت آپو انے فیر سی کوشش کرو۔",
    micInsecure: "مائیکروفون ماٹے HTTPS ضروری چھے۔",
    micBusy: "مائیکروفون مصروف چھے یا بند تھئی گیو — فیر سی کوشش کرو۔",
    retryReset: "ری سیٹ کرو",
    correctionsLabel: "تصحیح:",
    suspectedLabel: "چیک تھئی رہو چھے...",
    correctionsTitle: "حالیہ تلاوت نی تصحیح",
    reviewLabel: "مراجعہ",
    reviewTitle: "مراجعہ ماٹے محفوظ آیات",
    clearAll: "سب صاف کرو",
    markDone: "پُورو تھیو ✓",
    goTo: "کھولو",
    emptyList: "کوئی آیت باقی ناتھی۔",
    wordDetails: "لفظ نا احکام، تجوید و وقف",
    noSpecialRule: "آ لفظ پر کوئی خاص تجوید رنگ ناتھی — آیت سُنوا ماٹے نیچے بٹن دباو۔",
    loadingSurah: "سورت لوڈ تھئی رہی چھے...",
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
    modeFree: "આઝાદ તિલાવત (કોઈ પણ સૂરત)",
    modeSurah: "આ જ સૂરત / આયત (સચોટ ચેક)",
    fromAyah: "આયત:",
    tajweedColors: "તજવીદ રંગ",
    pronMode: "તજવીદ અને મખારિજ AI",
    hifzMode: "હિફ્ઝ મોડ",
    ownAudio: "મારી ઓડિયો",
    pickAudio: "તમારી ઓડિયો ફાઇલ પસંદ કરો (MP3 / WAV)",
    autoFollow: "ઓડિયો ફોલો કરો",
    autoFollowOn: "ઓડિયો ફોલો ચાલુ છે",
    syncOffset: "ઓડિયો સિંક:",
    cdnReciter: "આયત સાંભળવા માટે કારી:",
    legendTitle: "તજવીદ અને વક્ફના રંગ સમજવા ક્લિક કરો",
    listenAyah: "આયત સાંભળો",
    startRecite: "તિલાવત શરૂ કરો",
    stopRecite: "તિલાવત બંધ કરો",
    starting: "શરૂ થઈ રહ્યું છે...",
    stopping: "બંધ થઈ રહ્યું છે...",
    downloading: "ઓફલાઇન AI મોડલ પહેલી વાર ડાઉનલોડ થઈ રહ્યું છે (~42 MB)...",
    loadingCached: "ફોનમાં સેવ થયેલ AI મોડલ લોડ થઈ રહ્યું છે...",
    ready: "તૈયાર છે — કોઈ પણ આયત વાંચવાનું શરૂ કરો",
    acquiring: "સાંભળી રહ્યું છે... આયત શોધી રહ્યું છે",
    locked: "તિલાવત ફોલો થઈ રહી છે",
    ambiguous: "આગળ વાંચો...",
    lost: "અવાજ સ્પષ્ટ નથી, થોડું મોટેથી વાંચો",
    micDenied: "માઇક્રોફોનની પરવાનગી આપો અને ફરી પ્રયાસ કરો.",
    micInsecure: "માઇક્રોફોન માટે HTTPS જરૂરી છે.",
    micBusy: "માઇક્રોફોન વ્યસ્ત છે — ફરી પ્રયાસ કરો.",
    retryReset: "રીસેટ કરો",
    correctionsLabel: "સુધારા:",
    suspectedLabel: "તપાસ ચાલુ...",
    correctionsTitle: "આ તિલાવતના સુધારા",
    reviewLabel: "પુનરાવર્તન",
    reviewTitle: "પુનરાવર્તન માટે સાચવેલી આયતો",
    clearAll: "બધું સાફ કરો",
    markDone: "થઈ ગયું ✓",
    goTo: "ખોલો",
    emptyList: "કોઈ આયત બાકી નથી.",
    wordDetails: "શબ્દના અહકામ, તજવીદ અને વક્ફ",
    noSpecialRule: "આ શબ્દ પર કોઈ ખાસ તજવીદ રંગ નથી — આયત સાંભળવા નીચેનું બટન દબાવો.",
    loadingSurah: "સૂરત લોડ થઈ રહી છે...",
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
    modeFree: "Free Recitation (Any Surah)",
    modeSurah: "Selected Surah / Ayahs (Best Accuracy)",
    fromAyah: "Ayah:",
    tajweedColors: "Tajweed Colors",
    pronMode: "Tajweed & Makharij AI",
    hifzMode: "Hifz Mode",
    ownAudio: "My Audio",
    pickAudio: "Choose Your Audio File (MP3 / WAV / M4A)",
    autoFollow: "Auto-Follow Audio",
    autoFollowOn: "Following Audio...",
    syncOffset: "Audio Sync:",
    cdnReciter: "Reciter for Ayah Playback:",
    legendTitle: "Tap for Tajweed & Waqf color guide",
    listenAyah: "Listen to Ayah",
    startRecite: "Start Reciting",
    stopRecite: "Stop Reciting",
    starting: "Starting...",
    stopping: "Stopping...",
    downloading: "Downloading offline AI model once (~42 MB)...",
    loadingCached: "Loading cached AI model from device...",
    ready: "Ready — begin reciting any ayah",
    acquiring: "Listening... finding your place",
    locked: "Following your recitation",
    ambiguous: "Keep reciting...",
    lost: "Audio unclear — recite a little louder",
    micDenied: "Please allow microphone permission and try again.",
    micInsecure: "HTTPS is required for microphone access.",
    micBusy: "Microphone was busy or interrupted — please tap Start again.",
    retryReset: "Reset Engine",
    correctionsLabel: "Corrections:",
    suspectedLabel: "Checking...",
    correctionsTitle: "Session Corrections",
    reviewLabel: "Review",
    reviewTitle: "Saved Ayahs to Review",
    clearAll: "Clear All",
    markDone: "Done ✓",
    goTo: "Open",
    emptyList: "No saved ayahs left.",
    wordDetails: "Word Ahkam, Tajweed & Waqf",
    noSpecialRule: "No special Tajweed color on this word — tap Listen below to hear the ayah.",
    loadingSurah: "Loading Surah...",
    offlineFallbackNotice: "Network unavailable — showing built-in Surah Al-Fatihah.",
    guideTitle: "Makharij, Ahkam al-Tajweed & Recitation Principles",
    diagTitle: "Engine Diagnostics & Recovery",
    resetEngine: "Reset AI Engine",
    clearCache: "Clear Cached Models",
    engineResetDone: "AI Engine reset cleanly — ready to recite."
  }
};
