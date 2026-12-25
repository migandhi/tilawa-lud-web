const REVIEW_KEY = "tilawa_lud_review_v1";

export interface WeakAyah {
  surah: number;
  ayah: number;
  count: number;
  lastSeen: number;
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
    if (cleaned.length !== raw.length) {
      saveWeakAyahs(cleaned);
    }
    return cleaned;
  } catch {
    return [];
  }
}

function saveWeakAyahs(list: WeakAyah[]) {
  try {
    localStorage.setItem(REVIEW_KEY, JSON.stringify(list));
  } catch {}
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
