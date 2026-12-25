const KEY = "tilawa_lud_review_v1";

export interface WeakAyah {
  surah: number;
  ayah: number;
  count: number;
  lastSeen: number;
}

export function getWeakAyahs(): WeakAyah[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function saveWeakAyahs(list: WeakAyah[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

export function recordWeakAyah(surah: number, ayah: number): WeakAyah[] {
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
