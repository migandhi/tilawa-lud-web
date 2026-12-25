export type Lang = "lud-ar" | "lud-gu" | "en";

export interface Strings {
  dir: "rtl" | "ltr";
  brand: string;
  tajweedColors: string;
  pronMode: string;
  lockSurah: string;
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
  downloading: string;
  loadingCached: string;
  ready: string;
  acquiring: string;
  locked: string;
  ambiguous: string;
  lost: string;
  micDenied: string;
  micInsecure: string;
  correctionsLabel: string;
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
}

export const I18N: Record<Lang, Strings> = {
  "lud-ar": {
    dir: "rtl",
    brand: "تلاوتِ قرآن",
    tajweedColors: "تجوید رنگ",
    pronMode: "تجوید و مخارج چیک",
    lockSurah: "آج سورت (تیز فالو)",
    hifzMode: "حفظ موڈ",
    ownAudio: "اپنی آڈیو",
    pickAudio: "اپنی آڈیو فائل چُنو (MP3 / WAV / M4A)",
    autoFollow: "آڈیو فالو کرو",
    autoFollowOn: "آڈیو فالو چالو چھے",
    syncOffset: "آڈیو سِنک:",
    cdnReciter: "آیت سُنوا ماٹے قاری:",
    legendTitle: "تجوید نا رنگ سمجھوا ماٹے کلک کرو (کوئی بھی رنگ پر ٹیپ کرو)",
    listenAyah: "آیت سُنو",
    startRecite: "تلاوت شروع کرو",
    stopRecite: "تلاوت بند کرو",
    downloading: "آف لائن AI ماڈل پہلی وار ڈاؤنلوڈ تھئی رہو چھے (~42 MB)...",
    loadingCached: "فون ما محفوظ AI ماڈل لوڈ تھئی رہو چھے...",
    ready: "تیار چھے — کوئی بھی آیت پڑھوانو شروع کرو",
    acquiring: "سُنی رہو چھے... آیت لبھی رہی چھے",
    locked: "تلاوت فالو تھئی رہی چھے",
    ambiguous: "آگے پڑھو...",
    lost: "آواز صاف ناتھی، تھوڑو زور سی پڑھو",
    micDenied: "مائیکروفون نی اجازت آپو انے فیر سی کوشش کرو۔",
    micInsecure: "مائیکروفون ماٹے HTTPS ضروری چھے۔",
    correctionsLabel: "تصحیح / نوٹس:",
    correctionsTitle: "حالیہ تلاوت نی تصحیح",
    reviewLabel: "مراجعہ",
    reviewTitle: "مراجعہ ماٹے محفوظ آیات",
    clearAll: "سب صاف کرو",
    markDone: "پُورو تھیو ✓",
    goTo: "کھولو",
    emptyList: "کوئی آیت باقی ناتھی۔",
    wordDetails: "لفظ نا احکام و تجوید",
    noSpecialRule: "آ لفظ پر کوئی خاص تجوید رنگ ناتھی — آیت سُنوا ماٹے نیچے بٹن دباو۔",
    loadingSurah: "سورت لوڈ تھئی رہی چھے..."
  },
  "lud-gu": {
    dir: "ltr",
    brand: "તિલાવતે કુર્આન",
    tajweedColors: "તજવીદ રંગ",
    pronMode: "તજવીદ અને મખારિજ ચેક",
    lockSurah: "આ જ સૂરત (ઝડપી ફોલો)",
    hifzMode: "હિફ્ઝ મોડ",
    ownAudio: "મારી ઓડિયો",
    pickAudio: "તમારી ઓડિયો ફાઇલ પસંદ કરો (MP3 / WAV)",
    autoFollow: "ઓડિયો ફોલો કરો",
    autoFollowOn: "ઓડિયો ફોલો ચાલુ છે",
    syncOffset: "ઓડિયો સિંક:",
    cdnReciter: "આયત સાંભળવા માટે કારી:",
    legendTitle: "તજવીદના રંગ સમજવા ક્લિક કરો (કોઈ પણ રંગ પર ટેપ કરો)",
    listenAyah: "આયત સાંભળો",
    startRecite: "તિલાવત શરૂ કરો",
    stopRecite: "તિલાવત બંધ કરો",
    downloading: "ઓફલાઇન AI મોડલ પહેલી વાર ડાઉનલોડ થઈ રહ્યું છે (~42 MB)...",
    loadingCached: "ફોનમાં સેવ થયેલ AI મોડલ લોડ થઈ રહ્યું છે...",
    ready: "તૈયાર છે — કોઈ પણ આયત વાંચવાનું શરૂ કરો",
    acquiring: "સાંભળી રહ્યું છે... આયત શોધી રહ્યું છે",
    locked: "તિલાવત ફોલો થઈ રહી છે",
    ambiguous: "આગળ વાંચો...",
    lost: "અવાજ સ્પષ્ટ નથી, થોડું મોટેથી વાંચો",
    micDenied: "માઇક્રોફોનની પરવાનગી આપો અને ફરી પ્રયાસ કરો.",
    micInsecure: "માઇક્રોફોન માટે HTTPS જરૂરી છે.",
    correctionsLabel: "સુધારા:",
    correctionsTitle: "આ તિલાવતના સુધારા",
    reviewLabel: "પુનરાવર્તન",
    reviewTitle: "પુનરાવર્તન માટે સાચવેલી આયતો",
    clearAll: "બધું સાફ કરો",
    markDone: "થઈ ગયું ✓",
    goTo: "ખોલો",
    emptyList: "કોઈ આયત બાકી નથી.",
    wordDetails: "શબ્દના અહકામ અને તજવીદ",
    noSpecialRule: "આ શબ્દ પર કોઈ ખાસ તજવીદ રંગ નથી — આયત સાંભળવા નીચેનું બટન દબાવો.",
    loadingSurah: "સૂરત લોડ થઈ રહી છે..."
  },
  en: {
    dir: "ltr",
    brand: "Tilawa Quran",
    tajweedColors: "Tajweed Colors",
    pronMode: "Tajweed & Makharij AI",
    lockSurah: "Current Surah (Faster)",
    hifzMode: "Hifz Mode",
    ownAudio: "My Audio",
    pickAudio: "Choose Your Audio File (MP3 / WAV / M4A)",
    autoFollow: "Auto-Follow Audio",
    autoFollowOn: "Following Audio...",
    syncOffset: "Audio Sync:",
    cdnReciter: "Reciter for Ayah Playback:",
    legendTitle: "Tap to open Tajweed color guide (tap any color for its rule)",
    listenAyah: "Listen to Ayah",
    startRecite: "Start Reciting",
    stopRecite: "Stop Reciting",
    downloading: "Downloading offline AI model once (~42 MB)...",
    loadingCached: "Loading cached AI model from device...",
    ready: "Ready — begin reciting any ayah",
    acquiring: "Listening... finding your place",
    locked: "Following your recitation",
    ambiguous: "Keep reciting...",
    lost: "Audio unclear — recite a little louder",
    micDenied: "Please allow microphone permission and try again.",
    micInsecure: "HTTPS is required for microphone access.",
    correctionsLabel: "Corrections:",
    correctionsTitle: "Session Corrections",
    reviewLabel: "Review",
    reviewTitle: "Saved Ayahs to Review",
    clearAll: "Clear All",
    markDone: "Done ✓",
    goTo: "Open",
    emptyList: "No saved ayahs left.",
    wordDetails: "Word Ahkam & Tajweed",
    noSpecialRule: "No special Tajweed color on this word — tap Listen below to hear the ayah.",
    loadingSurah: "Loading Surah..."
  }
};
