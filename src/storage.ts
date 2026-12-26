const REVIEW_KEY = "tilawa_lud_review_v1";
const STATS_KEY = "tilawa_lud_stats_v1";

export interface WeakAyah {
  surah: number;
  ayah: number;
  count: number;
  lastSeen: number;
}

export interface MistakeStats {
  hifz: number;
  madd: number;
  harakat: number;
  makharij: number;
  tajweed: number;
  masteredAyahs: number;
}

function isValidWeak(x: any): x is WeakAyah {
  return (
    x &&
    typeof x.surah === "number" &&
    Number.isFinite(x.surah) &&
    x.surah >= 1 &&
    x.surah <= 114 &&
    typeof x.ayah === "number" &&
    Number.isFinite(x.ayah) &&
    x.ayah >= 1
  );
}

export function getWeakAyahs(): WeakAyah[] {
  try {
    const raw = JSON.parse(localStorage.getItem(REVIEW_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    const cleaned = raw.filter(isValidWeak);
    if (cleaned.length !== raw.length) saveWeakAyahs(cleaned);
    return cleaned;
  } catch {
    return [];
  }
}

function saveWeakAyahs(list: WeakAyah[]) {
  try { localStorage.setItem(REVIEW_KEY, JSON.stringify(list)); } catch {}
}

export function recordWeakAyah(surah: number, ayah: number): WeakAyah[] {
  if (!Number.isFinite(surah) || !Number.isFinite(ayah) || surah < 1 || surah > 114 || ayah < 1) {
    return getWeakAyahs();
  }
  const list = getWeakAyahs();
  const idx = list.findIndex((x) => x.surah === surah && x.ayah === ayah);
  if (idx >= 0) {
    list[idx].count += 1;
    list[idx].lastSeen = Date.now();
  } else {
    list.unshift({ surah, ayah, count: 1, lastSeen: Date.now() });
  }
  const trimmed = list.slice(0, 40);
  saveWeakAyahs(trimmed);
  return trimmed;
}

export function removeWeakAyah(surah: number, ayah: number): WeakAyah[] {
  const filtered = getWeakAyahs().filter((x) => !(x.surah === surah && x.ayah === ayah));
  saveWeakAyahs(filtered);
  return filtered;
}

export function clearWeakAyahs(): WeakAyah[] {
  saveWeakAyahs([]);
  return [];
}

export function getMistakeStats(): MistakeStats {
  const empty: MistakeStats = { hifz: 0, madd: 0, harakat: 0, makharij: 0, tajweed: 0, masteredAyahs: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
    return {
      hifz: Number(raw.hifz) || 0,
      madd: Number(raw.madd) || 0,
      harakat: Number(raw.harakat) || 0,
      makharij: Number(raw.makharij) || 0,
      tajweed: Number(raw.tajweed) || 0,
      masteredAyahs: Number(raw.masteredAyahs) || 0
    };
  } catch {
    return empty;
  }
}

export function recordMistakeCategory(errorClass: string) {
  const st = getMistakeStats();
  if (["wrong_word", "omitted_word", "added_word", "skipped_passage"].includes(errorClass)) st.hifz += 1;
  else if (errorClass.includes("madd")) st.madd += 1;
  else if (errorClass.includes("vowel")) st.harakat += 1;
  else if (errorClass.startsWith("consonant_")) st.makharij += 1;
  else st.tajweed += 1;
  try { localStorage.setItem(STATS_KEY, JSON.stringify(st)); } catch {}
}

export function recordMasteredAyah() {
  const st = getMistakeStats();
  st.masteredAyahs += 1;
  try { localStorage.setItem(STATS_KEY, JSON.stringify(st)); } catch {}
}

export function resetMistakeStats() {
  try { localStorage.removeItem(STATS_KEY); } catch {}
}
