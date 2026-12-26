export interface ReciterInfo {
  id: string;
  bitrate: number;
  name: string;
  arabicName: string;
  style: "Murattal" | "Mujawwad";
}

export const RECITERS: ReciterInfo[] = [
  { id: "ar.husary", bitrate: 128, name: "Mahmoud Al-Husary (Tajweed Standard)", arabicName: "محمود خليل الحصري (مرتل)", style: "Murattal" },
  { id: "ar.husarymujawwad", bitrate: 128, name: "Mahmoud Al-Husary (Mujawwad — Slow)", arabicName: "محمود خليل الحصري (مجود)", style: "Mujawwad" },
  { id: "ar.minshawi", bitrate: 128, name: "Mohamed Al-Minshawi (Murattal)", arabicName: "محمد صديق المنشاوي (مرتل)", style: "Murattal" },
  { id: "ar.minshawimujawwad", bitrate: 64, name: "Mohamed Al-Minshawi (Mujawwad)", arabicName: "محمد صديق المنشاوي (مجود)", style: "Mujawwad" },
  { id: "ar.alafasy", bitrate: 128, name: "Mishary Rashid Alafasy", arabicName: "مشاري راشد العفاسي", style: "Murattal" },
  { id: "ar.abdulbasitmurattal", bitrate: 128, name: "Abdul Basit (Murattal)", arabicName: "عبد الباسط عبد الصمد (مرتل)", style: "Murattal" },
  { id: "ar.abdulbasitmujawwad", bitrate: 192, name: "Abdul Basit (Mujawwad)", arabicName: "عبد الباسط عبد الصمد (مجود)", style: "Mujawwad" },
  { id: "ar.hudhaify", bitrate: 128, name: "Ali Al-Hudhaify", arabicName: "علي بن عبد الرحمن الحذيفي", style: "Murattal" },
  { id: "ar.mahermuaiqly", bitrate: 128, name: "Maher Al-Muaiqly", arabicName: "ماهر المعيقلي", style: "Murattal" },
  { id: "ar.muhammadayoub", bitrate: 128, name: "Muhammad Ayyoub", arabicName: "محمد أيوب", style: "Murattal" }
];

export const DEFAULT_RECITER_ID = "ar.husary";

export function getReciter(id: string): ReciterInfo {
  return RECITERS.find((r) => r.id === id) || RECITERS[0];
}

export function getAyahAudioUrl(reciterId: string, globalAyah: number): string {
  const r = getReciter(reciterId);
  return `https://cdn.islamic.network/quran/audio/${r.bitrate}/${r.id}/${globalAyah}.mp3`;
}
