export type Lang = "lud-ar" | "lud-gu" | "en";

export interface Strings {
  dir: "rtl" | "ltr";
  brand: string;
  tajweedColors: string;
  pronMode: string;
  hifzMode: string;
  ownAudio: string;
  pickAudio: string;
  autoFollow: string;
  autoFollowOn: string;
  cdnReciter: string;
  legendTitle: string;
  listenAyah: string;
  startRecite: string;
  stopRecite: string;
  downloading: string;
  ready: string;
  acquiring: string;
  locked: string;
  ambiguous: string;
  lost: string;
  micDenied: string;
  micInsecure: string;
  mistakesLabel: string;
  reviewLabel: string;
  loadingSurah: string;
}

export const I18N: Record<Lang, Strings> = {
  "lud-ar": {
    dir: "rtl",
    brand: "تلاوتِ قرآن",
    tajweedColors: "تجوید رنگ",
    pronMode: "تجوید و مخارج چیک",
    hifzMode: "حفظ موڈ",
    ownAudio: "اپنی آڈیو",
    pickAudio: "اپنی آڈیو فائل چُنو (MP3 / WAV / M4A)",
    autoFollow: "آڈیو فالو کرو",
    autoFollowOn: "آڈیو فالو چالو چھے",
    cdnReciter: "آیت سُنوا ماٹے قاری:",
    legendTitle: "تجوید نا رنگ سمجھوا ماٹے یہاں کلک کرو",
    listenAyah: "آیت سُنو",
    startRecite: "تلاوت شروع کرو",
    stopRecite: "تلاوت بند کرو",
    downloading: "آف لائن ماڈل ڈاؤنلوڈ تھئی رہو چھے (ایک ج وار)...",
    ready: "تیار چھے — کوئی بھی آیت پڑھوانو شروع کرو",
    acquiring: "سُنی رہو چھے... آیت لبھی رہی چھے",
    locked: "تلاوت فالو تھئی رہی چھے",
    ambiguous: "آگے پڑھو...",
    lost: "آواز صاف ناتھی، تھوڑو زور سی پڑھو",
    micDenied: "مائیکروفون نی اجازت آپو انے فیر سی کوشش کرو۔",
    micInsecure: "مائیکروفون ماٹے HTTPS ضروری چھے۔",
    mistakesLabel: "نوٹس:",
    reviewLabel: "مراجعہ",
    loadingSurah: "سورت لوڈ تھئی رہی چھے..."
  },
  "lud-gu": {
    dir: "ltr",
    brand: "તિલાવતે કુર્આન",
    tajweedColors: "તજવીદ રંગ",
    pronMode: "તજવીદ અને મખારિજ ચેક",
    hifzMode: "હિફ્ઝ મોડ",
    ownAudio: "મારી ઓડિયો",
    pickAudio: "તમારી ઓડિયો ફાઇલ પસંદ કરો (MP3 / WAV)",
    autoFollow: "ઓડિયો ફોલો કરો",
    autoFollowOn: "ઓડિયો ફોલો ચાલુ છે",
    cdnReciter: "આયત સાંભળવા માટે કારી:",
    legendTitle: "તજવીદના રંગ સમજવા અહીં ક્લિક કરો",
    listenAyah: "આયત સાંભળો",
    startRecite: "તિલાવત શરૂ કરો",
    stopRecite: "તિલાવત બંધ કરો",
    downloading: "ઓફલાઇન મોડલ ડાઉનલોડ થઈ રહ્યું છે (એક જ વાર)...",
    ready: "તૈયાર છે — કોઈ પણ આયત વાંચવાનું શરૂ કરો",
    acquiring: "સાંભળી રહ્યું છે... આયત શોધી રહ્યું છે",
    locked: "તિલાવત ફોલો થઈ રહી છે",
    ambiguous: "આગળ વાંચો...",
    lost: "અવાજ સ્પષ્ટ નથી, થોડું મોટેથી વાંચો",
    micDenied: "માઇક્રોફોનની પરવાનગી આપો અને ફરી પ્રયાસ કરો.",
    micInsecure: "માઇક્રોફોન માટે HTTPS જરૂરી છે.",
    mistakesLabel: "નોંધ:",
    reviewLabel: "પુનરાવર્તન",
    loadingSurah: "સૂરત લોડ થઈ રહી છે..."
  },
  en: {
    dir: "ltr",
    brand: "Tilawa Quran",
    tajweedColors: "Tajweed Colors",
    pronMode: "Tajweed & Makharij AI",
    hifzMode: "Hifz Mode",
    ownAudio: "My Audio",
    pickAudio: "Choose Your Audio File (MP3 / WAV / M4A)",
    autoFollow: "Auto-Follow Audio",
    autoFollowOn: "Following Audio...",
    cdnReciter: "Reciter for Ayah Playback:",
    legendTitle: "Tap to see Tajweed color guide",
    listenAyah: "Listen to Ayah",
    startRecite: "Start Reciting",
    stopRecite: "Stop Reciting",
    downloading: "Downloading offline AI model once (~42 MB)...",
    ready: "Ready — begin reciting any ayah",
    acquiring: "Listening... finding your place",
    locked: "Following your recitation",
    ambiguous: "Keep reciting...",
    lost: "Audio unclear — recite a little louder",
    micDenied: "Please allow microphone permission and try again.",
    micInsecure: "HTTPS is required for microphone access.",
    mistakesLabel: "Notes:",
    reviewLabel: "Review",
    loadingSurah: "Loading Surah..."
  }
};
