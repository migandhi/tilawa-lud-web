import "./style.css";
import { createTilawa } from "@tilawa/core/web";
import { I18N, type Lang } from "./i18n";
import { TAJWEED_RULES, buildTajweedWords, type WordEntry } from "./tajweed";
import { explainMistake } from "./coaching";
import { getWeakAyahs, recordWeakAyah, removeWeakAyah, clearWeakAyahs } from "./storage";

interface AyahData {
  number: number;
  numberInSurah: number;
  words: WordEntry[];
}

interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
}

const state = {
  lang: (localStorage.getItem("tilawa_lang") as Lang) || "lud-ar",
  surah: Number(localStorage.getItem("tilawa_surah")) || 1,
  reciter: localStorage.getItem("tilawa_reciter") || "ar.alafasy",
  fontSize: Number(localStorage.getItem("tilawa_font")) || 32,
  dark: localStorage.getItem("tilawa_dark") === "1",
  syncDelaySec: Number(localStorage.getItem("tilawa_sync_delay") ?? 0.55),
  surahs: [] as SurahMeta[],
  ayahs: [] as AyahData[],
  surahCache: new Map<number, AyahData[]>(),
  loadingSurah: null as number | null,
  pendingWord: null as { surah: number; ayah: number; word: number } | null,
  tilawa: null as any,
  session: null as any,
  mic: null as any,
  wakeLock: null as any,
  listening: false,
  followingLocalAudio: false,
  mistakesByKey: new Map<string, any>(),
  wordRulesByKey: new Map<string, { html: string; rules: string[]; globalAyah: number }>(),
  activeCoachGlobalAyah: 1,
  loopA: null as number | null,
  loopB: null as number | null,
  speedIdx: 1
};

const SPEEDS = [0.75, 1.0, 1.25];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const langSelect = $<HTMLSelectElement>("langSelect");
const surahSelect = $<HTMLSelectElement>("surahSelect");
const reciterSelect = $<HTMLSelectElement>("reciterSelect");
const mushaf = $<HTMLElement>("mushaf");
const tajweedColorToggle = $<HTMLInputElement>("tajweedColorToggle");
const pronunciationToggle = $<HTMLInputElement>("pronunciationToggle");
const lockSurahToggle = $<HTMLInputElement>("lockSurahToggle");
const hifzToggle = $<HTMLInputElement>("hifzToggle");
const reciteBtn = $<HTMLButtonElement>("reciteBtn");
const reciteBtnText = $<HTMLElement>("reciteBtnText");
const trackerState = $<HTMLElement>("trackerState");
const mistakeCounterBtn = $<HTMLButtonElement>("mistakeCounterBtn");
const statusBar = $<HTMLElement>("statusBar");
const statusText = $<HTMLElement>("statusText");
const progressFill = $<HTMLElement>("progressFill");
const coachDrawer = $<HTMLElement>("coachDrawer");
const listDrawer = $<HTMLElement>("listDrawer");
const cdnAudioEl = $<HTMLAudioElement>("cdnAudioEl");
const localAudioEl = $<HTMLAudioElement>("localAudioEl");
const localAudioInput = $<HTMLInputElement>("localAudioInput");
const localAudioControls = $<HTMLElement>("localAudioControls");
const syncControlRow = $<HTMLElement>("syncControlRow");
const syncDelaySlider = $<HTMLInputElement>("syncDelaySlider");
const syncDelayVal = $<HTMLElement>("syncDelayVal");
const localAudioName = $<HTMLElement>("localAudioName");
const autoFollowAudioBtn = $<HTMLButtonElement>("autoFollowAudioBtn");
const reviewBtn = $<HTMLButtonElement>("reviewBtn");

let audioCtxForLocal: AudioContext | null = null;
let localMediaSource: MediaElementAudioSourceNode | null = null;
let localDelayNode: DelayNode | null = null;
let localSilentGain: GainNode | null = null;
let localProcessor: ScriptProcessorNode | null = null;
let localObjectUrl: string | null = null;

function t() {
  return I18N[state.lang];
}

function surahLabel(num: number): string {
  const meta = state.surahs.find((s) => s.number === num);
  return meta ? `${num}. ${meta.name}` : `Surah ${num}`;
}

function applyLang() {
  const s = t();
  document.documentElement.dir = s.dir;
  $("brandTitle").textContent = s.brand;
  $("lblTajweedColors").textContent = s.tajweedColors;
  $("lblPronMode").textContent = s.pronMode;
  $("lblLockSurah").textContent = s.lockSurah;
  $("lblHifzMode").textContent = s.hifzMode;
  $("lblOwnAudio").textContent = s.ownAudio;
  $("lblPickAudio").textContent = s.pickAudio;
  $("lblAutoFollow").textContent = state.followingLocalAudio ? s.autoFollowOn : s.autoFollow;
  $("lblSyncOffset").textContent = s.syncOffset;
  $("lblCdnReciter").textContent = s.cdnReciter;
  $("lblLegendTitle").textContent = s.legendTitle;
  $("lblListenAyah").textContent = s.listenAyah;
  reciteBtnText.textContent = state.listening ? s.stopRecite : s.startRecite;
  if (!state.listening && !state.followingLocalAudio) trackerState.textContent = s.ready;
  renderLegend();
  updateReviewBtn();
  updateMistakeCounter();
}

function renderLegend() {
  const box = $("legendBody");
  const keys = ["qalqalah", "ghunna", "ikhfa", "idgham", "iqlab", "madd2", "madd4", "madd6", "mufakkham", "muraqqaq", "jalalat_heavy", "jalalat_light", "silent"];
  box.innerHTML = keys
    .map((k) => {
      const r = TAJWEED_RULES[k];
      return `<button type="button" class="legend-item" data-legend-rule="${k}"><span class="swatch" style="background:${r.color}"></span>${r.title[state.lang]}</button>`;
    })
    .join("");
}

function updateMistakeCounter() {
  const count = state.mistakesByKey.size;
  if (count > 0) {
    mistakeCounterBtn.textContent = `${t().correctionsLabel} ${count}`;
    mistakeCounterBtn.classList.remove("hidden");
  } else {
    mistakeCounterBtn.classList.add("hidden");
  }
}

function updateReviewBtn() {
  const weak = getWeakAyahs();
  if (weak.length === 0) {
    reviewBtn.classList.add("hidden");
  } else {
    reviewBtn.classList.remove("hidden");
    reviewBtn.textContent = `⭐ ${t().reviewLabel} (${weak.length})`;
  }
}

async function fetchSurahList() {
  const cached = localStorage.getItem("tilawa_surah_list_v1");
  if (cached) {
    state.surahs = JSON.parse(cached);
  } else {
    const res = await fetch("https://api.alquran.cloud/v1/surah");
    const json = await res.json();
    state.surahs = json.data;
    try { localStorage.setItem("tilawa_surah_list_v1", JSON.stringify(state.surahs)); } catch {}
  }
  surahSelect.innerHTML = state.surahs
    .map((s) => `<option value="${s.number}">${s.number}. ${s.name} — ${s.englishName}</option>`)
    .join("");
  surahSelect.value = String(state.surah);
}

async function fetchSurahData(surahNum: number): Promise<AyahData[]> {
  const hit = state.surahCache.get(surahNum);
  if (hit) return hit;

  const url = `https://api.alquran.cloud/v1/surah/${surahNum}/editions/quran-uthmani,quran-tajweed`;
  const res = await fetch(url);
  const json = await res.json();
  const uthmaniAyahs = json.data[0].ayahs;
  const tajweedAyahs = json.data[1].ayahs;

  const parsed: AyahData[] = uthmaniAyahs.map((u: any, i: number) => ({
    number: u.number,
    numberInSurah: u.numberInSurah,
    words: buildTajweedWords(u.text, tajweedAyahs[i].text, surahNum !== 1 && surahNum !== 9 && u.numberInSurah === 1)
  }));
  state.surahCache.set(surahNum, parsed);
  return parsed;
}

function prefetchSurah(surahNum: number) {
  if (surahNum < 1 || surahNum > 114 || state.surahCache.has(surahNum)) return;
  void fetchSurahData(surahNum).catch(() => {});
}

async function loadSurah(surahNum: number, scrollToAyah?: number) {
  if (state.loadingSurah === surahNum) return;
  state.loadingSurah = surahNum;
  state.surah = surahNum;
  localStorage.setItem("tilawa_surah", String(surahNum));
  surahSelect.value = String(surahNum);

  if (!state.surahCache.has(surahNum)) {
    mushaf.innerHTML = `<div class="loading-box">${t().loadingSurah}</div>`;
  }

  try {
    const ayahs = await fetchSurahData(surahNum);
    if (state.surah !== surahNum) return;
    state.ayahs = ayahs;
    renderMushaf();

    if (state.pendingWord && state.pendingWord.surah === surahNum) {
      highlightWord(state.pendingWord.surah, state.pendingWord.ayah, state.pendingWord.word);
      state.pendingWord = null;
    } else if (scrollToAyah) {
      const el = document.querySelector(`[data-ayah-marker="${surahNum}:${scrollToAyah}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  } finally {
    if (state.loadingSurah === surahNum) state.loadingSurah = null;
  }
}

function renderMushaf() {
  state.wordRulesByKey.clear();
  const showBasmala = state.surah !== 1 && state.surah !== 9;
  let html = showBasmala ? `<div class="bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>` : "";

  for (const a of state.ayahs) {
    html += `<span class="ayah-block">`;
    a.words.forEach((w, idx) => {
      const key = `${state.surah}:${a.numberInSurah}:${idx + 1}`;
      state.wordRulesByKey.set(key, { html: w.html, rules: w.rules, globalAyah: a.number });
      const err = state.mistakesByKey.get(key);
      const errCls = err ? (explainMistake(err, state.lang).isHifz ? " warn-hifz" : " warn-tajweed") : "";
      html += `<span class="qword${errCls}" data-w="${key}" data-ga="${a.number}">${w.html}</span> `;
    });
    html += `<span class="ayah-num" data-ayah-marker="${state.surah}:${a.numberInSurah}" data-ga="${a.number}" title="${t().listenAyah}">${a.numberInSurah}</span></span> `;
  }
  mushaf.innerHTML = html;
}

function highlightWord(surah: number, ayah: number, word: number) {
  const key = `${surah}:${ayah}:${word}`;
  const el = document.querySelector(`[data-w="${key}"]`) as HTMLElement | null;
  if (!el) return;
  document.querySelectorAll(".qword.active").forEach((prev) => {
    prev.classList.remove("active");
    prev.classList.add("passed");
  });
  el.classList.add("active");
  // Fast, low-jitter scroll only when word approaches viewport edge
  const rect = el.getBoundingClientRect();
  const topBound = window.innerHeight * 0.22;
  const bottomBound = window.innerHeight * 0.72;
  if (rect.top < topBound || rect.bottom > bottomBound) {
    el.scrollIntoView({ behavior: "auto", block: "center" });
  }
}

function playCdnAyah(globalAyah: number, markerEl?: Element | null) {
  document.querySelectorAll(".ayah-num.playing").forEach((el) => el.classList.remove("playing"));
  if (markerEl) markerEl.classList.add("playing");
  cdnAudioEl.src = `https://cdn.islamic.network/quran/audio/128/${state.reciter}/${globalAyah}.mp3`;
  cdnAudioEl.play().catch(() => {});
}

cdnAudioEl.addEventListener("ended", () => {
  document.querySelectorAll(".ayah-num.playing").forEach((el) => el.classList.remove("playing"));
});

function openWordCoachDrawer(key: string) {
  const info = state.wordRulesByKey.get(key);
  const aiErr = state.mistakesByKey.get(key);
  if (!info && !aiErr) return;

  listDrawer.classList.add("hidden");
  state.activeCoachGlobalAyah = info?.globalAyah ?? 1;
  $("coachTitle").textContent = t().wordDetails;

  const preview = $("coachWordPreview");
  if (info) {
    preview.innerHTML = info.html;
    preview.classList.remove("hidden");
  } else {
    preview.classList.add("hidden");
  }

  const cards: string[] = [];

  if (aiErr) {
    const m = explainMistake(aiErr, state.lang);
    cards.push(`
      <div class="coach-card ${m.isHifz ? "is-hifz" : ""}">
        <div class="coach-card-title"><span>${m.title}</span><span class="coach-badge">${m.badge}</span></div>
        <p class="coach-tip">${m.tip}</p>
        ${m.maddSummary ? `<div class="madd-bar">${m.maddSummary}</div>` : ""}
      </div>
    `);
  }

  const rules = info?.rules || [];
  for (const rKey of rules) {
    const r = TAJWEED_RULES[rKey];
    if (!r) continue;
    cards.push(`
      <div class="coach-card" style="border-inline-start-color:${r.color}">
        <div class="coach-card-title"><span class="swatch" style="background:${r.color}"></span><span>${r.title[state.lang]}</span></div>
        <p class="coach-tip">${r.tip[state.lang]}</p>
      </div>
    `);
  }

  if (cards.length === 0) {
    cards.push(`<div class="coach-card"><p class="coach-tip">${t().noSpecialRule}</p></div>`);
  }

  $("coachItems").innerHTML = cards.join("");
  coachDrawer.classList.remove("hidden");
}

function openRuleInfoDrawer(ruleKey: string) {
  const r = TAJWEED_RULES[ruleKey];
  if (!r) return;
  listDrawer.classList.add("hidden");
  $("coachTitle").textContent = r.title[state.lang];
  $("coachWordPreview").classList.add("hidden");
  $("coachItems").innerHTML = `
    <div class="coach-card" style="border-inline-start-color:${r.color}">
      <div class="coach-card-title"><span class="swatch" style="background:${r.color}"></span><span>${r.title[state.lang]}</span></div>
      <p class="coach-tip">${r.tip[state.lang]}</p>
    </div>
  `;
  coachDrawer.classList.remove("hidden");
}

function openReviewDrawer() {
  coachDrawer.classList.add("hidden");
  const weak = getWeakAyahs();
  $("listDrawerTitle").textContent = t().reviewTitle;
  const clearBtn = $("listClearAllBtn");
  clearBtn.textContent = t().clearAll;
  clearBtn.classList.toggle("hidden", weak.length === 0);
  clearBtn.onclick = () => {
    clearWeakAyahs();
    updateReviewBtn();
    openReviewDrawer();
  };

  const body = $("listDrawerBody");
  if (weak.length === 0) {
    body.innerHTML = `<p class="muted">${t().emptyList}</p>`;
  } else {
    body.innerHTML = weak
      .map(
        (w) => `
      <div class="list-row">
        <div class="list-row-info" data-jump-surah="${w.surah}" data-jump-ayah="${w.ayah}">
          <strong>${surahLabel(w.surah)} — ${w.ayah}</strong>
          <span class="muted">×${w.count}</span>
        </div>
        <div class="list-row-actions">
          <button class="mini-btn accent" data-jump-surah="${w.surah}" data-jump-ayah="${w.ayah}">${t().goTo}</button>
          <button class="mini-btn" data-done-surah="${w.surah}" data-done-ayah="${w.ayah}">${t().markDone}</button>
        </div>
      </div>`
      )
      .join("");
  }
  listDrawer.classList.remove("hidden");
}

function openCorrectionsDrawer() {
  coachDrawer.classList.add("hidden");
  $("listDrawerTitle").textContent = t().correctionsTitle;
  $("listClearAllBtn").classList.add("hidden");

  const entries = Array.from(state.mistakesByKey.entries());
  const body = $("listDrawerBody");
  if (entries.length === 0) {
    body.innerHTML = `<p class="muted">${t().emptyList}</p>`;
  } else {
    body.innerHTML = entries
      .map(([key, ev]) => {
        const m = explainMistake(ev, state.lang);
        const [s, a] = key.split(":").map(Number);
        return `
      <div class="list-row">
        <div class="list-row-info" data-open-word="${key}">
          <strong>${m.title} (${surahLabel(s)}:${a})</strong>
          <span class="muted">${m.badge}</span>
        </div>
        <button class="mini-btn accent" data-open-word="${key}">${t().goTo}</button>
      </div>`;
      })
      .join("");
  }
  listDrawer.classList.remove("hidden");
}

async function isModelLikelyCached(): Promise<boolean> {
  if (!("caches" in window)) return false;
  try {
    const keys = await caches.keys();
    return keys.some((k) => k.toLowerCase().includes("tilawa") && !k.startsWith("tilawa-lud-shell-"));
  } catch {
    return false;
  }
}

async function ensureTilawa() {
  if (state.tilawa) return state.tilawa;
  statusBar.classList.remove("hidden");
  const cached = await isModelLikelyCached();
  statusText.textContent = cached ? t().loadingCached : t().downloading;
  progressFill.style.width = cached ? "40%" : "5%";
  try {
    state.tilawa = await createTilawa({
      telemetry: false,
      onProgress: (p: any) => {
        const pct = Math.max(5, Math.min(100, Math.round((p.fraction || 0) * 100)));
        progressFill.style.width = `${pct}%`;
      }
    });
    statusBar.classList.add("hidden");
    return state.tilawa;
  } catch (err: any) {
    statusText.textContent = `Error: ${err?.message || err}`;
    throw err;
  }
}

function handleEngineEvent(e: any) {
  if (e.type === "position") {
    const s = t();
    const topWord = e.observed?.[0]?.word as { surah: number; ayah: number; word: number } | undefined;

    // Pre-fetch candidate Surah in RAM while still acquiring so switching is instant once locked
    if (topWord && topWord.surah !== state.surah) {
      prefetchSurah(topWord.surah);
    }

    if (e.state === "acquiring") {
      trackerState.textContent = s.acquiring;
    } else if (e.state === "ambiguous") {
      trackerState.textContent = s.ambiguous;
    } else if (e.state === "lost") {
      trackerState.textContent = s.lost;
    } else if (e.state === "locked" && topWord) {
      trackerState.textContent = s.locked;
      if (topWord.surah !== state.surah) {
        state.pendingWord = topWord;
        void loadSurah(topWord.surah, topWord.ayah);
      } else {
        highlightWord(topWord.surah, topWord.ayah, topWord.word);
      }
    }
  } else if (e.type === "checker" && e.state === "confirmed" && e.location) {
    const loc = e.location as { surah: number; ayah: number; word: number };
    const key = `${loc.surah}:${loc.ayah}:${loc.word}`;
    state.mistakesByKey.set(key, e);
    updateMistakeCounter();
    recordWeakAyah(loc.surah, loc.ayah);
    updateReviewBtn();

    const msg = explainMistake(e, state.lang);
    const el = document.querySelector(`[data-w="${key}"]`) as HTMLElement | null;
    if (el) {
      el.classList.add(msg.isHifz ? "warn-hifz" : "warn-tajweed");
    }
  }
}

async function stopAllSessions() {
  if (state.mic) {
    try { await state.mic.stop(); } catch {}
    state.mic = null;
  }
  if (localProcessor) {
    localProcessor.disconnect();
    localProcessor = null;
  }
  if (localDelayNode && audioCtxForLocal) {
    localDelayNode.delayTime.setValueAtTime(0, audioCtxForLocal.currentTime);
  }
  if (state.session) {
    try { await state.session.end(); } catch {}
    try { state.session.dispose(); } catch {}
    state.session = null;
  }
  if (state.wakeLock) {
    try { await state.wakeLock.release(); } catch {}
    state.wakeLock = null;
  }
  state.listening = false;
  state.followingLocalAudio = false;
  reciteBtn.classList.remove("listening");
  autoFollowAudioBtn.classList.remove("active");
  applyLang();
}

reciteBtn.addEventListener("click", async () => {
  if (state.listening) {
    await stopAllSessions();
    return;
  }
  if (state.followingLocalAudio) await stopAllSessions();

  try {
    const tilawa = await ensureTilawa();
    state.mistakesByKey.clear();
    updateMistakeCounter();
    document.querySelectorAll(".qword").forEach((el) => el.classList.remove("active", "passed", "warn-hifz", "warn-tajweed"));

    const opts = {
      pronunciation: pronunciationToggle.checked,
      confirm: { after: "next-word" as const }
    };

    const meta = state.surahs.find((s) => s.number === state.surah);
    const session =
      lockSurahToggle.checked && meta
        ? tilawa.startMemorization({ surah: state.surah, fromAyah: 1, toAyah: meta.numberOfAyahs }, opts)
        : tilawa.startFreeRecitation(opts);

    session.subscribe((e: any) => handleEngineEvent(e));
    const mic = await tilawa.listen(session);

    state.session = session;
    state.mic = mic;
    state.listening = true;
    reciteBtn.classList.add("listening");
    reciteBtnText.textContent = t().stopRecite;
    trackerState.textContent = t().acquiring;

    if ("wakeLock" in navigator) {
      try { state.wakeLock = await (navigator as any).wakeLock.request("screen"); } catch {}
    }
  } catch (err: any) {
    statusBar.classList.remove("hidden");
    if (err?.reason === "insecure-context") statusText.textContent = t().micInsecure;
    else if (err?.reason === "denied") statusText.textContent = t().micDenied;
    else statusText.textContent = err?.message || String(err);
  }
});

// Own Audio Panel + A-B Loop + Synced Auto-Follow
$("ownAudioBtn").addEventListener("click", () => {
  $("ownAudioPanel").classList.toggle("hidden");
  $("ownAudioBtn").classList.toggle("active");
});

localAudioInput.addEventListener("change", () => {
  const file = localAudioInput.files?.[0];
  if (!file) return;
  if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
  localObjectUrl = URL.createObjectURL(file);
  localAudioEl.src = localObjectUrl;
  localAudioName.textContent = file.name;
  localAudioEl.classList.remove("hidden");
  localAudioControls.classList.remove("hidden");
  syncControlRow.classList.remove("hidden");
  state.loopA = null;
  state.loopB = null;
});

syncDelaySlider.value = String(state.syncDelaySec);
syncDelayVal.textContent = `${state.syncDelaySec.toFixed(2)}s`;
syncDelaySlider.addEventListener("input", () => {
  state.syncDelaySec = Number(syncDelaySlider.value);
  syncDelayVal.textContent = `${state.syncDelaySec.toFixed(2)}s`;
  localStorage.setItem("tilawa_sync_delay", String(state.syncDelaySec));
  if (state.followingLocalAudio && localDelayNode && audioCtxForLocal) {
    localDelayNode.delayTime.setValueAtTime(state.syncDelaySec, audioCtxForLocal.currentTime);
  }
});

localAudioEl.addEventListener("pause", () => {
  if (localDelayNode && audioCtxForLocal) {
    localDelayNode.delayTime.setValueAtTime(0, audioCtxForLocal.currentTime);
  }
});
localAudioEl.addEventListener("play", () => {
  if (state.followingLocalAudio && localDelayNode && audioCtxForLocal) {
    localDelayNode.delayTime.setValueAtTime(state.syncDelaySec, audioCtxForLocal.currentTime);
  }
});

$("skipBackBtn").addEventListener("click", () => { localAudioEl.currentTime = Math.max(0, localAudioEl.currentTime - 5); });
$("skipFwdBtn").addEventListener("click", () => { localAudioEl.currentTime += 5; });
$("speedBtn").addEventListener("click", () => {
  state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
  localAudioEl.playbackRate = SPEEDS[state.speedIdx];
  $("speedBtn").textContent = `${SPEEDS[state.speedIdx]}x`;
});
$("loopABtn").addEventListener("click", () => {
  state.loopA = localAudioEl.currentTime;
  $("loopABtn").classList.add("active");
});
$("loopBBtn").addEventListener("click", () => {
  state.loopB = localAudioEl.currentTime;
  $("loopBBtn").classList.add("active");
});
$("loopClearBtn").addEventListener("click", () => {
  state.loopA = null;
  state.loopB = null;
  $("loopABtn").classList.remove("active");
  $("loopBBtn").classList.remove("active");
});
localAudioEl.addEventListener("timeupdate", () => {
  if (state.loopA !== null && state.loopB !== null && state.loopB > state.loopA) {
    if (localAudioEl.currentTime >= state.loopB) {
      localAudioEl.currentTime = state.loopA;
    }
  }
});

// Synced Auto-Follow: feeds audio to Tilawa ~0.55s ahead of speaker playback so highlight lands right on time
autoFollowAudioBtn.addEventListener("click", async () => {
  if (state.followingLocalAudio) {
    await stopAllSessions();
    return;
  }
  if (!localAudioEl.src) return;
  if (state.listening) await stopAllSessions();

  try {
    const tilawa = await ensureTilawa();
    if (!audioCtxForLocal) {
      audioCtxForLocal = new AudioContext();
      localMediaSource = audioCtxForLocal.createMediaElementSource(localAudioEl);
      localDelayNode = audioCtxForLocal.createDelay(2.0);
      localSilentGain = audioCtxForLocal.createGain();
      localSilentGain.gain.value = 0;
      localMediaSource.connect(localDelayNode);
      localDelayNode.connect(audioCtxForLocal.destination);
      localSilentGain.connect(audioCtxForLocal.destination);
    }
    if (audioCtxForLocal.state === "suspended") await audioCtxForLocal.resume();
    localDelayNode!.delayTime.setValueAtTime(state.syncDelaySec, audioCtxForLocal.currentTime);

    const session = tilawa.startFreeRecitation({ pronunciation: false });
    session.subscribe((e: any) => handleEngineEvent(e));

    // Smaller 2048-sample buffer cuts chunk latency in half (~42ms)
    localProcessor = audioCtxForLocal.createScriptProcessor(2048, 1, 1);
    localProcessor.onaudioprocess = (ev) => {
      if (localAudioEl.paused || !state.session) return;
      const input = ev.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input.length);
      copy.set(input);
      state.session.pushAudio(copy, audioCtxForLocal!.sampleRate).catch(() => {});
    };
    localMediaSource!.connect(localProcessor);
    localProcessor.connect(localSilentGain!);

    state.session = session;
    state.followingLocalAudio = true;
    autoFollowAudioBtn.classList.add("active");
    applyLang();
    localAudioEl.play().catch(() => {});
  } catch (err: any) {
    statusBar.classList.remove("hidden");
    statusText.textContent = err?.message || String(err);
  }
});

// Whole-word tap opens Ahkam / Tajweed / AI Coaching drawer; Ayah number circle plays audio directly
mushaf.addEventListener("click", (ev) => {
  const target = ev.target as HTMLElement;

  const marker = target.closest(".ayah-num") as HTMLElement | null;
  if (marker?.dataset.ga) {
    playCdnAyah(Number(marker.dataset.ga), marker);
    return;
  }

  const wordEl = target.closest(".qword") as HTMLElement | null;
  if (!wordEl?.dataset.w) return;
  openWordCoachDrawer(wordEl.dataset.w);
});

$("legendBody").addEventListener("click", (ev) => {
  const btn = (ev.target as HTMLElement).closest("[data-legend-rule]") as HTMLElement | null;
  if (btn?.dataset.legendRule) openRuleInfoDrawer(btn.dataset.legendRule);
});

$("coachListenBtn").addEventListener("click", () => playCdnAyah(state.activeCoachGlobalAyah));
$("coachClose").addEventListener("click", () => coachDrawer.classList.add("hidden"));
$("coachDismissBtn").addEventListener("click", () => coachDrawer.classList.add("hidden"));
$("listCloseBtn").addEventListener("click", () => listDrawer.classList.add("hidden"));

reviewBtn.addEventListener("click", () => openReviewDrawer());
mistakeCounterBtn.addEventListener("click", () => openCorrectionsDrawer());

$("listDrawerBody").addEventListener("click", async (ev) => {
  const target = ev.target as HTMLElement;
  const doneBtn = target.closest("[data-done-surah]") as HTMLElement | null;
  if (doneBtn) {
    removeWeakAyah(Number(doneBtn.dataset.doneSurah), Number(doneBtn.dataset.doneAyah));
    updateReviewBtn();
    openReviewDrawer();
    return;
  }
  const jumpEl = target.closest("[data-jump-surah]") as HTMLElement | null;
  if (jumpEl) {
    listDrawer.classList.add("hidden");
    await loadSurah(Number(jumpEl.dataset.jumpSurah), Number(jumpEl.dataset.jumpAyah));
    return;
  }
  const wordEl = target.closest("[data-open-word]") as HTMLElement | null;
  if (wordEl?.dataset.openWord) {
    const key = wordEl.dataset.openWord;
    const [s, a] = key.split(":").map(Number);
    listDrawer.classList.add("hidden");
    if (s !== state.surah) await loadSurah(s, a);
    openWordCoachDrawer(key);
  }
});

// UI controls
langSelect.value = state.lang;
langSelect.addEventListener("change", () => {
  state.lang = langSelect.value as Lang;
  localStorage.setItem("tilawa_lang", state.lang);
  applyLang();
});
surahSelect.addEventListener("change", () => void loadSurah(Number(surahSelect.value)));
reciterSelect.value = state.reciter;
reciterSelect.addEventListener("change", () => {
  state.reciter = reciterSelect.value;
  localStorage.setItem("tilawa_reciter", state.reciter);
});
tajweedColorToggle.addEventListener("change", () => {
  mushaf.classList.toggle("no-tj-colors", !tajweedColorToggle.checked);
});
hifzToggle.addEventListener("change", () => {
  mushaf.classList.toggle("hifz-mode", hifzToggle.checked);
});
$("fontPlus").addEventListener("click", () => {
  state.fontSize = Math.min(48, state.fontSize + 3);
  document.documentElement.style.setProperty("--quran-size", `${state.fontSize}px`);
  localStorage.setItem("tilawa_font", String(state.fontSize));
});
$("fontMinus").addEventListener("click", () => {
  state.fontSize = Math.max(20, state.fontSize - 3);
  document.documentElement.style.setProperty("--quran-size", `${state.fontSize}px`);
  localStorage.setItem("tilawa_font", String(state.fontSize));
});
$("themeToggle").addEventListener("click", () => {
  state.dark = !state.dark;
  document.body.classList.toggle("dark", state.dark);
  localStorage.setItem("tilawa_dark", state.dark ? "1" : "0");
});

document.documentElement.style.setProperty("--quran-size", `${state.fontSize}px`);
if (state.dark) document.body.classList.add("dark");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
applyLang();
fetchSurahList().then(() => loadSurah(state.surah));
