import "./style.css";
import { createTilawa } from "@tilawa/core/web";
import { I18N, type Lang } from "./i18n";
import { TAJWEED_RULES, buildTajweedWords, FALLBACK_FATIHAH, type WordEntry } from "./tajweed";
import { explainMistake } from "./coaching";
import { GUIDE_TABS, renderGuideTab, type GuideTabId } from "./guide";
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

interface WordCoord {
  surah: number;
  ayah: number;
  word: number;
}

const FALLBACK_SURAH_META: SurahMeta[] = [
  { number: 1, name: "سُورَةُ ٱلْفَاتِحَةِ", englishName: "Al-Faatiha", numberOfAyahs: 7 }
];

const state = {
  lang: (localStorage.getItem("tilawa_lang") as Lang) || "lud-ar",
  surah: Math.max(1, Math.min(114, Number(localStorage.getItem("tilawa_surah")) || 1)),
  sessionMode: (localStorage.getItem("tilawa_mode") as "free" | "surah") || "free",
  reciter: localStorage.getItem("tilawa_reciter") || "ar.alafasy",
  fontSize: Number(localStorage.getItem("tilawa_font")) || 32,
  dark: localStorage.getItem("tilawa_dark") === "1",
  syncDelaySec: Number(localStorage.getItem("tilawa_sync_delay") ?? 0.55),
  surahs: [] as SurahMeta[],
  ayahs: [] as AyahData[],
  surahCache: new Map<number, AyahData[]>(),
  loadingSurah: null as number | null,
  pendingWord: null as WordCoord | null,
  tilawa: null as any,
  tilawaLoadingPromise: null as Promise<any> | null,
  capabilities: null as any,
  session: null as any,
  unsubscribe: null as (() => void) | null,
  mic: null as any,
  wakeLock: null as any,
  listening: false,
  followingLocalAudio: false,
  busy: false,
  sessionEpoch: 0,
  consecutivePushErrors: 0,
  mistakesByKey: new Map<string, any>(),
  suspectedById: new Map<string, string>(),
  wordRulesByKey: new Map<string, { html: string; rules: string[]; globalAyah: number }>(),
  activeCoachGlobalAyah: 1,
  activeGuideTab: "makharij" as GuideTabId,
  loopA: null as number | null,
  loopB: null as number | null,
  speedIdx: 1,
  logs: [] as string[]
};

const SPEEDS = [0.75, 1.0, 1.25];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const langSelect = $<HTMLSelectElement>("langSelect");
const surahSelect = $<HTMLSelectElement>("surahSelect");
const sessionModeSelect = $<HTMLSelectElement>("sessionModeSelect");
const ayahRangeBox = $<HTMLElement>("ayahRangeBox");
const fromAyahInput = $<HTMLInputElement>("fromAyahInput");
const toAyahInput = $<HTMLInputElement>("toAyahInput");
const reciterSelect = $<HTMLSelectElement>("reciterSelect");
const mushaf = $<HTMLElement>("mushaf");
const tajweedColorToggle = $<HTMLInputElement>("tajweedColorToggle");
const pronunciationToggle = $<HTMLInputElement>("pronunciationToggle");
const hifzToggle = $<HTMLInputElement>("hifzToggle");
const reciteBtn = $<HTMLButtonElement>("reciteBtn");
const reciteBtnText = $<HTMLElement>("reciteBtnText");
const trackerState = $<HTMLElement>("trackerState");
const mistakeCounterBtn = $<HTMLButtonElement>("mistakeCounterBtn");
const suspectedChip = $<HTMLElement>("suspectedChip");
const statusBar = $<HTMLElement>("statusBar");
const statusText = $<HTMLElement>("statusText");
const statusRetryBtn = $<HTMLButtonElement>("statusRetryBtn");
const progressTrack = $<HTMLElement>("progressTrack");
const progressFill = $<HTMLElement>("progressFill");
const coachDrawer = $<HTMLElement>("coachDrawer");
const listDrawer = $<HTMLElement>("listDrawer");
const guideModal = $<HTMLElement>("guideModal");
const diagModal = $<HTMLElement>("diagModal");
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

// Local audio WebAudio graph + single-flight backpressure queue (prevents OOM & ONNX crashes)
let audioCtxForLocal: AudioContext | null = null;
let localMediaSource: MediaElementAudioSourceNode | null = null;
let localDelayNode: DelayNode | null = null;
let localSilentGain: GainNode | null = null;
let localProcessor: ScriptProcessorNode | null = null;
let localObjectUrl: string | null = null;
let pcmBufferQueue: Float32Array[] = [];
let pcmQueuedSamples = 0;
let pcmInFlight = false;
let lastAudioTime = 0;

function logEvent(msg: string) {
  const ts = new Date().toTimeString().slice(0, 8);
  state.logs.unshift(`[${ts}] ${msg}`);
  if (state.logs.length > 40) state.logs.length = 40;
  if (!diagModal.classList.contains("hidden")) renderDiagnostics();
}

function t() {
  return I18N[state.lang];
}

function surahLabel(num: number): string {
  const meta = state.surahs.find((s) => s.number === num);
  return meta ? `${num}. ${meta.name}` : `Surah ${num}`;
}

function showStatus(msg: string, isError = false, showProgress = false, showReset = false) {
  statusBar.classList.remove("hidden");
  statusBar.classList.toggle("is-error", isError);
  statusText.textContent = msg;
  progressTrack.classList.toggle("hidden", !showProgress);
  statusRetryBtn.textContent = t().retryReset;
  statusRetryBtn.classList.toggle("hidden", !showReset);
}

function hideStatus() {
  statusBar.classList.add("hidden");
  statusBar.classList.remove("is-error");
}

/** Robustly extract { surah, ayah, word } from any Tilawa event location shape */
function normalizeWordCoord(loc: any): WordCoord | null {
  if (!loc || typeof loc !== "object") return null;
  const candidate = loc.word && typeof loc.word === "object" ? loc.word : loc.start && typeof loc.start === "object" ? loc.start : loc;
  const surah = Number(candidate.surah);
  const ayah = Number(candidate.ayah);
  const word = Number(candidate.word ?? 1);
  if (!Number.isFinite(surah) || !Number.isFinite(ayah) || surah < 1 || surah > 114 || ayah < 1) return null;
  return { surah, ayah, word: Number.isFinite(word) && word >= 1 ? word : 1 };
}

function applyLang() {
  const s = t();
  document.documentElement.dir = s.dir;
  $("brandTitle").textContent = s.brand;
  $("optModeFree").textContent = s.modeFree;
  $("optModeSurah").textContent = s.modeSurah;
  $("lblFromAyah").textContent = s.fromAyah;
  $("lblTajweedColors").textContent = s.tajweedColors;
  $("lblPronMode").textContent = s.pronMode;
  $("lblHifzMode").textContent = s.hifzMode;
  $("lblOwnAudio").textContent = s.ownAudio;
  $("lblPickAudio").textContent = s.pickAudio;
  $("lblAutoFollow").textContent = state.followingLocalAudio ? s.autoFollowOn : s.autoFollow;
  $("lblSyncOffset").textContent = s.syncOffset;
  $("lblCdnReciter").textContent = s.cdnReciter;
  $("lblLegendTitle").textContent = s.legendTitle;
  $("lblListenAyah").textContent = s.listenAyah;
  $("guideModalTitle").textContent = s.guideTitle;
  $("diagTitle").textContent = s.diagTitle;
  $("lblResetEngine").textContent = s.resetEngine;
  $("lblClearCache").textContent = s.clearCache;
  reciteBtnText.textContent = state.busy
    ? state.listening
      ? s.stopping
      : s.starting
    : state.listening
      ? s.stopRecite
      : s.startRecite;
  if (!state.listening && !state.followingLocalAudio) trackerState.textContent = s.ready;
  renderLegend();
  updateReviewBtn();
  updateMistakeCounter();
  if (!guideModal.classList.contains("hidden")) renderGuideModal();
}

function renderLegend() {
  const box = $("legendBody");
  const keys = [
    "qalqalah",
    "ghunna",
    "ikhfa",
    "ikhfa_shafawi",
    "idgham_ghunna",
    "idgham_no_ghunna",
    "izhar_halqi",
    "iqlab",
    "madd2",
    "madd4",
    "madd6",
    "mufakkham",
    "muraqqaq",
    "jalalat_heavy",
    "jalalat_light",
    "hamzat_wasl",
    "lam_shamsiyyah",
    "waqf_lazim",
    "waqf_la",
    "waqf_jaiz",
    "waqf_muanaqah"
  ];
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
  if (state.suspectedById.size > 0 && state.listening) {
    suspectedChip.textContent = `${t().suspectedLabel} (${state.suspectedById.size})`;
    suspectedChip.classList.remove("hidden");
  } else {
    suspectedChip.classList.add("hidden");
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

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<any> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchSurahList() {
  const cached = localStorage.getItem("tilawa_surah_list_v1");
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length === 114) state.surahs = parsed;
    } catch {}
  }
  if (state.surahs.length === 0) {
    try {
      const json = await fetchJsonWithTimeout("https://api.alquran.cloud/v1/surah");
      if (Array.isArray(json?.data) && json.data.length === 114) {
        state.surahs = json.data;
        try { localStorage.setItem("tilawa_surah_list_v1", JSON.stringify(state.surahs)); } catch {}
      }
    } catch (err: any) {
      logEvent(`Surah list fetch failed: ${err?.message || err}`);
      state.surahs = FALLBACK_SURAH_META;
    }
  }
  surahSelect.innerHTML = state.surahs
    .map((s) => `<option value="${s.number}">${s.number}. ${s.name} — ${s.englishName}</option>`)
    .join("");
  if (!state.surahs.some((s) => s.number === state.surah)) state.surah = 1;
  surahSelect.value = String(state.surah);
  syncAyahRangeInputs();
}

function syncAyahRangeInputs() {
  const meta = state.surahs.find((s) => s.number === state.surah);
  const max = meta?.numberOfAyahs || 7;
  fromAyahInput.max = String(max);
  toAyahInput.max = String(max);
  fromAyahInput.value = "1";
  toAyahInput.value = String(max);
  ayahRangeBox.classList.toggle("hidden", state.sessionMode !== "surah");
}

async function fetchSurahData(surahNum: number): Promise<AyahData[]> {
  const hit = state.surahCache.get(surahNum);
  if (hit) return hit;

  const url = `https://api.alquran.cloud/v1/surah/${surahNum}/editions/quran-uthmani,quran-tajweed`;
  let json: any;
  try {
    json = await fetchJsonWithTimeout(url, 8000);
  } catch {
    // One automatic retry before falling back
    json = await fetchJsonWithTimeout(url, 10000);
  }
  if (!json?.data?.[0]?.ayahs || !json?.data?.[1]?.ayahs) {
    throw new Error("Invalid Quran API response");
  }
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
  syncAyahRangeInputs();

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
  } catch (err: any) {
    logEvent(`Surah ${surahNum} load error: ${err?.message || err}`);
    if (surahNum === 1 || state.ayahs.length === 0) {
      state.surah = 1;
      surahSelect.value = "1";
      state.ayahs = FALLBACK_FATIHAH.map((f) => ({
        number: f.number,
        numberInSurah: f.numberInSurah,
        words: buildTajweedWords(f.u, f.t, false)
      }));
      renderMushaf();
      showStatus(t().offlineFallbackNotice, false, false, false);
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
  const rect = el.getBoundingClientRect();
  if (rect.top < window.innerHeight * 0.22 || rect.bottom > window.innerHeight * 0.72) {
    el.scrollIntoView({ behavior: "auto", block: "center" });
  }
}

function playCdnAyah(globalAyah: number, markerEl?: Element | null) {
  document.querySelectorAll(".ayah-num.playing").forEach((el) => el.classList.remove("playing"));
  if (markerEl) markerEl.classList.add("playing");
  cdnAudioEl.src = `https://cdn.islamic.network/quran/audio/128/${state.reciter}/${globalAyah}.mp3`;
  cdnAudioEl.play().catch((err) => logEvent(`CDN audio play blocked: ${err?.message || err}`));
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

  for (const rKey of info?.rules || []) {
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

function renderGuideModal() {
  $("guideModalTitle").textContent = t().guideTitle;
  $("guideTabs").innerHTML = GUIDE_TABS.map(
    (tab) =>
      `<button type="button" class="guide-tab ${tab.id === state.activeGuideTab ? "active" : ""}" data-gtab="${tab.id}">${tab.label[state.lang]}</button>`
  ).join("");
  $("guideBody").innerHTML = renderGuideTab(state.activeGuideTab, state.lang);
}

function renderDiagnostics() {
  const cap = state.capabilities;
  const supported = Array.isArray(cap?.supported) ? cap.supported.join(", ") : cap?.errorClasses ? Object.keys(cap.errorClasses).join(", ") : "Not started yet";
  $("diagSummary").innerHTML = `
    <div><strong>Engine loaded:</strong> ${state.tilawa ? "Yes" : "No"} | <strong>Active:</strong> ${state.listening ? "Mic" : state.followingLocalAudio ? "Audio" : "Idle"}</div>
    <div><strong>Model:</strong> ${cap?.modelVersion || "-"} (${cap?.tier || "-"}) | <strong>Backend:</strong> ${cap?.backend || "-"}</div>
    <div><strong>Session Corrections:</strong> ${state.mistakesByKey.size} | <strong>Saved Reviews:</strong> ${getWeakAyahs().length}</div>
    <div style="margin-top:4px;"><strong>AI Capabilities:</strong> ${supported}</div>
  `;
  $("diagLogs").textContent = state.logs.join("\n") || "No events logged yet.";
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

async function disposeTilawaEngine() {
  const inst = state.tilawa;
  state.tilawa = null;
  state.tilawaLoadingPromise = null;
  if (inst) {
    try { await inst.dispose(); } catch {}
  }
  logEvent("Tilawa ONNX engine disposed");
}

async function ensureTilawa() {
  if (state.tilawa) return state.tilawa;
  if (state.tilawaLoadingPromise) return state.tilawaLoadingPromise;

  const cached = await isModelLikelyCached();
  showStatus(cached ? t().loadingCached : t().downloading, false, true, false);
  progressFill.style.width = cached ? "40%" : "5%";

  state.tilawaLoadingPromise = (async () => {
    try {
      logEvent(cached ? "Loading cached Tilawa v6 model..." : "Downloading Tilawa v6 model...");
      const instance = await createTilawa({
        telemetry: false,
        onProgress: (p: any) => {
          const pct = Math.max(5, Math.min(100, Math.round((p?.fraction || 0) * 100)));
          progressFill.style.width = `${pct}%`;
        }
      });
      state.tilawa = instance;
      hideStatus();
      logEvent("Tilawa v6 engine ready");
      return instance;
    } catch (err: any) {
      state.tilawa = null;
      const msg = err?.message || String(err);
      logEvent(`Engine load failed: ${msg}`);
      showStatus(`Error: ${msg}`, true, false, true);
      throw err;
    } finally {
      state.tilawaLoadingPromise = null;
    }
  })();

  return state.tilawaLoadingPromise;
}

function recordConfirmedMistake(ev: any) {
  const loc = normalizeWordCoord(ev?.location);
  if (!loc) {
    logEvent(`Skipped mistake without valid location: ${JSON.stringify(ev?.errorClass)}`);
    return;
  }
  const key = `${loc.surah}:${loc.ayah}:${loc.word}`;
  const isNew = !state.mistakesByKey.has(key);
  state.mistakesByKey.set(key, ev);

  if (isNew) {
    recordWeakAyah(loc.surah, loc.ayah);
    logEvent(`Confirmed [${ev.errorClass}] at ${key}`);
  }
  updateMistakeCounter();
  updateReviewBtn();

  const msg = explainMistake(ev, state.lang);
  const el = document.querySelector(`[data-w="${key}"]`) as HTMLElement | null;
  if (el) {
    el.classList.remove("warn-suspected");
    el.classList.add(msg.isHifz ? "warn-hifz" : "warn-tajweed");
  }
}

function handleEngineEvent(e: any, epoch: number) {
  if (epoch !== state.sessionEpoch) return; // Ignore stale events from ended sessions
  try {
    if (e.type === "capabilities") {
      state.capabilities = e;
      logEvent(`Capabilities: model=${e.modelVersion || "?"} backend=${e.backend || "?"}`);
      return;
    }

    if (e.type === "position") {
      const s = t();
      const topWord = normalizeWordCoord(e.observed?.[0]?.word || e.observed?.[0]);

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
      return;
    }

    if (e.type === "checker") {
      const id = String(e.id || "");
      const loc = normalizeWordCoord(e.location);
      const key = loc ? `${loc.surah}:${loc.ayah}:${loc.word}` : "";

      if (e.state === "suspected") {
        if (id && key) {
          state.suspectedById.set(id, key);
          document.querySelector(`[data-w="${key}"]`)?.classList.add("warn-suspected");
          updateMistakeCounter();
        }
      } else if (e.state === "resolved" || e.state === "uncertain") {
        const oldKey = state.suspectedById.get(id) || key;
        if (id) state.suspectedById.delete(id);
        if (oldKey) document.querySelector(`[data-w="${oldKey}"]`)?.classList.remove("warn-suspected");
        updateMistakeCounter();
      } else if (e.state === "confirmed") {
        if (id) state.suspectedById.delete(id);
        recordConfirmedMistake(e);
      }
    }
  } catch (err: any) {
    logEvent(`Event handler error: ${err?.message || err}`);
  }
}

function disconnectLocalProcessor() {
  pcmBufferQueue = [];
  pcmQueuedSamples = 0;
  if (localProcessor) {
    localProcessor.onaudioprocess = null;
    try { localMediaSource?.disconnect(localProcessor); } catch {}
    try { localProcessor.disconnect(); } catch {}
    localProcessor = null;
  }
  if (localDelayNode && audioCtxForLocal) {
    try { localDelayNode.delayTime.setValueAtTime(0, audioCtxForLocal.currentTime); } catch {}
  }
}

function setButtonsBusy(busy: boolean) {
  state.busy = busy;
  reciteBtn.disabled = busy;
  autoFollowAudioBtn.disabled = busy;
  applyLang();
}

async function stopAllSessions(disposeEngineOnFault = false) {
  state.sessionEpoch += 1; // Immediately invalidate any late callbacks
  disconnectLocalProcessor();

  const mic = state.mic;
  state.mic = null;
  if (mic) {
    try { await mic.stop(); } catch (err: any) { logEvent(`mic.stop note: ${err?.message || err}`); }
  }

  const session = state.session;
  state.session = null;
  if (session) {
    try { await session.end(); } catch (err: any) { logEvent(`session.end note: ${err?.message || err}`); }
    // Sweep final confirmed mistakes produced during end() drain
    try {
      const finalMistakes = typeof session.mistakes === "function" ? session.mistakes() : [];
      if (Array.isArray(finalMistakes)) {
        for (const m of finalMistakes) recordConfirmedMistake(m);
      }
    } catch {}
    try { state.unsubscribe?.(); } catch {}
    state.unsubscribe = null;
    try { session.dispose(); } catch {}
  }

  if (state.wakeLock) {
    try { await state.wakeLock.release(); } catch {}
    state.wakeLock = null;
  }

  state.suspectedById.clear();
  document.querySelectorAll(".qword.warn-suspected").forEach((el) => el.classList.remove("warn-suspected"));
  state.listening = false;
  state.followingLocalAudio = false;
  reciteBtn.classList.remove("listening");
  autoFollowAudioBtn.classList.remove("active");

  if (disposeEngineOnFault) {
    await disposeTilawaEngine();
  }
  applyLang();
}

function createConfiguredSession(tilawa: any, forLocalAudio: boolean) {
  const opts: any = {
    pronunciation: forLocalAudio ? false : pronunciationToggle.checked,
    confirm: { after: "next-word" }
  };
  if (!forLocalAudio && state.sessionMode === "surah") {
    const meta = state.surahs.find((s) => s.number === state.surah);
    const maxAyah = meta?.numberOfAyahs || 7;
    const fromAyah = Math.max(1, Math.min(maxAyah, Number(fromAyahInput.value) || 1));
    const toAyah = Math.max(fromAyah, Math.min(maxAyah, Number(toAyahInput.value) || maxAyah));
    logEvent(`Starting memorization session: Surah ${state.surah} (${fromAyah}-${toAyah}), pron=${opts.pronunciation}`);
    return tilawa.startMemorization({ surah: state.surah, fromAyah, toAyah }, opts);
  }
  logEvent(`Starting free recitation session, pron=${opts.pronunciation}`);
  return tilawa.startFreeRecitation(opts);
}

// Live Microphone Recitation with mutex + auto-recovery on 2nd start
reciteBtn.addEventListener("click", async () => {
  if (state.busy) return;
  setButtonsBusy(true);

  try {
    if (state.listening) {
      await stopAllSessions();
      // Small grace delay so Android Chrome cleanly frees hardware mic before next tap
      await new Promise((r) => setTimeout(r, 200));
      return;
    }

    if (state.followingLocalAudio) {
      localAudioEl.pause();
      await stopAllSessions();
    }

    hideStatus();
    let tilawa = await ensureTilawa();

    state.mistakesByKey.clear();
    state.suspectedById.clear();
    updateMistakeCounter();
    document.querySelectorAll(".qword").forEach((el) =>
      el.classList.remove("active", "passed", "warn-hifz", "warn-tajweed", "warn-suspected")
    );

    const startAttempt = async (engine: any) => {
      const epoch = ++state.sessionEpoch;
      const session = createConfiguredSession(engine, false);
      const unsub = session.subscribe((e: any) => handleEngineEvent(e, epoch));
      const mic = await engine.listen(session);
      state.session = session;
      state.unsubscribe = typeof unsub === "function" ? unsub : null;
      state.mic = mic;
    };

    try {
      await startAttempt(tilawa);
    } catch (firstErr: any) {
      // Do not retry if user explicitly denied mic or HTTP insecure
      if (firstErr?.reason === "denied" || firstErr?.reason === "insecure-context") throw firstErr;
      logEvent(`First mic start failed (${firstErr?.message || firstErr}), recovering engine...`);
      await stopAllSessions(true);
      await new Promise((r) => setTimeout(r, 250));
      tilawa = await ensureTilawa();
      await startAttempt(tilawa);
    }

    state.listening = true;
    reciteBtn.classList.add("listening");
    trackerState.textContent = t().acquiring;

    if ("wakeLock" in navigator) {
      try { state.wakeLock = await (navigator as any).wakeLock.request("screen"); } catch {}
    }
  } catch (err: any) {
    await stopAllSessions(false);
    logEvent(`Recite start error: ${err?.reason || ""} ${err?.message || err}`);
    if (err?.reason === "insecure-context") showStatus(t().micInsecure, true, false, false);
    else if (err?.reason === "denied") showStatus(t().micDenied, true, false, false);
    else showStatus(`${t().micBusy} (${err?.message || err})`, true, false, true);
  } finally {
    setButtonsBusy(false);
  }
});

// Single-flight pump for local audio -> Tilawa (prevents promise buildup & ONNX crash)
async function pumpLocalPcm(sampleRate: number, epoch: number) {
  if (pcmInFlight) return;
  pcmInFlight = true;
  try {
    while (pcmBufferQueue.length > 0 && state.followingLocalAudio && state.session && epoch === state.sessionEpoch) {
      // Merge buffered frames into one chunk (~160-320ms) for smooth ONNX efficiency
      const chunks = pcmBufferQueue;
      pcmBufferQueue = [];
      const total = pcmQueuedSamples;
      pcmQueuedSamples = 0;

      const merged = new Float32Array(total);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.length;
      }

      try {
        await state.session.pushAudio(merged, sampleRate);
        state.consecutivePushErrors = 0;
      } catch (err: any) {
        if (epoch !== state.sessionEpoch) break;
        state.consecutivePushErrors += 1;
        logEvent(`pushAudio error #${state.consecutivePushErrors}: ${err?.message || err}`);
        if (state.consecutivePushErrors >= 3) {
          showStatus(`Auto-Follow reset needed: ${err?.message || err}`, true, false, true);
          await stopAllSessions(true);
          break;
        }
      }
    }
  } finally {
    pcmInFlight = false;
  }
}

async function restartLocalFollowSession() {
  if (!state.followingLocalAudio || !state.tilawa || state.busy) return;
  pcmBufferQueue = [];
  pcmQueuedSamples = 0;
  const old = state.session;
  state.sessionEpoch += 1;
  const epoch = state.sessionEpoch;
  state.session = null;
  if (old) {
    try { state.unsubscribe?.(); } catch {}
    try { await old.end(); } catch {}
    try { old.dispose(); } catch {}
  }
  const session = createConfiguredSession(state.tilawa, true);
  const unsub = session.subscribe((e: any) => handleEngineEvent(e, epoch));
  state.session = session;
  state.unsubscribe = typeof unsub === "function" ? unsub : null;
  trackerState.textContent = t().acquiring;
  logEvent("Seek detected — restarted Auto-Follow tracker for fast re-lock");
}

// Own Audio Panel + A-B Loop + Synced Auto-Follow
$("ownAudioBtn").addEventListener("click", () => {
  $("ownAudioPanel").classList.toggle("hidden");
  $("ownAudioBtn").classList.toggle("active");
});

localAudioInput.addEventListener("change", async () => {
  const file = localAudioInput.files?.[0];
  if (!file) return;
  if (state.followingLocalAudio) await stopAllSessions();
  if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
  localObjectUrl = URL.createObjectURL(file);
  localAudioEl.src = localObjectUrl;
  localAudioName.textContent = file.name;
  localAudioEl.classList.remove("hidden");
  localAudioControls.classList.remove("hidden");
  syncControlRow.classList.remove("hidden");
  state.loopA = null;
  state.loopB = null;
  lastAudioTime = 0;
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
  pcmBufferQueue = [];
  pcmQueuedSamples = 0;
  if (localDelayNode && audioCtxForLocal) {
    localDelayNode.delayTime.setValueAtTime(0, audioCtxForLocal.currentTime);
  }
});

localAudioEl.addEventListener("play", () => {
  if (state.followingLocalAudio && localDelayNode && audioCtxForLocal) {
    localDelayNode.delayTime.setValueAtTime(state.syncDelaySec, audioCtxForLocal.currentTime);
  }
});

localAudioEl.addEventListener("seeked", () => {
  const jump = Math.abs(localAudioEl.currentTime - lastAudioTime);
  lastAudioTime = localAudioEl.currentTime;
  if (state.followingLocalAudio && jump > 4) {
    void restartLocalFollowSession();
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
  lastAudioTime = localAudioEl.currentTime;
  if (state.loopA !== null && state.loopB !== null && state.loopB > state.loopA) {
    if (localAudioEl.currentTime >= state.loopB) {
      localAudioEl.currentTime = state.loopA;
    }
  }
});

autoFollowAudioBtn.addEventListener("click", async () => {
  if (state.busy) return;
  if (!localAudioEl.src) return;
  setButtonsBusy(true);

  try {
    if (state.followingLocalAudio) {
      await stopAllSessions();
      return;
    }
    if (state.listening) await stopAllSessions();

    hideStatus();
    const tilawa = await ensureTilawa();
    if (!audioCtxForLocal || audioCtxForLocal.state === "closed") {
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

    const epoch = ++state.sessionEpoch;
    const session = createConfiguredSession(tilawa, true);
    const unsub = session.subscribe((e: any) => handleEngineEvent(e, epoch));
    state.session = session;
    state.unsubscribe = typeof unsub === "function" ? unsub : null;
    state.consecutivePushErrors = 0;

    const sampleRate = audioCtxForLocal.sampleRate;
    const maxQueueSamples = Math.floor(sampleRate * 0.8); // Cap queue at 0.8s to guarantee zero OOM
    localProcessor = audioCtxForLocal.createScriptProcessor(4096, 1, 1);
    localProcessor.onaudioprocess = (ev) => {
      if (localAudioEl.paused || !state.followingLocalAudio || epoch !== state.sessionEpoch) return;
      const input = ev.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input.length);
      copy.set(input);
      if (pcmQueuedSamples > maxQueueSamples) {
        pcmBufferQueue.shift();
        pcmQueuedSamples = pcmBufferQueue.reduce((acc, c) => acc + c.length, 0);
      }
      pcmBufferQueue.push(copy);
      pcmQueuedSamples += copy.length;
      if (pcmQueuedSamples >= Math.floor(sampleRate * 0.16)) {
        void pumpLocalPcm(sampleRate, epoch);
      }
    };
    localMediaSource!.connect(localProcessor);
    localProcessor.connect(localSilentGain!);

    state.followingLocalAudio = true;
    autoFollowAudioBtn.classList.add("active");
    trackerState.textContent = t().acquiring;
    localAudioEl.play().catch(() => {});
  } catch (err: any) {
    await stopAllSessions(true);
    logEvent(`Auto-Follow error: ${err?.message || err}`);
    showStatus(`Error: ${err?.message || err}`, true, false, true);
  } finally {
    setButtonsBusy(false);
  }
});

// Tap interactions on Mushaf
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

// Guide Modal
$("guideBtn").addEventListener("click", () => {
  renderGuideModal();
  guideModal.classList.remove("hidden");
});
$("guideCloseBtn").addEventListener("click", () => guideModal.classList.add("hidden"));
guideModal.addEventListener("click", (ev) => {
  if (ev.target === guideModal) guideModal.classList.add("hidden");
});
$("guideTabs").addEventListener("click", (ev) => {
  const btn = (ev.target as HTMLElement).closest("[data-gtab]") as HTMLElement | null;
  if (!btn?.dataset.gtab) return;
  state.activeGuideTab = btn.dataset.gtab as GuideTabId;
  renderGuideModal();
});

// Diagnostics & Recovery Modal
async function fullEngineReset() {
  setButtonsBusy(true);
  try {
    await stopAllSessions(true);
    showStatus(t().engineResetDone, false, false, false);
    renderDiagnostics();
  } finally {
    setButtonsBusy(false);
  }
}

$("diagBtn").addEventListener("click", () => {
  renderDiagnostics();
  diagModal.classList.remove("hidden");
});
$("diagCloseBtn").addEventListener("click", () => diagModal.classList.add("hidden"));
diagModal.addEventListener("click", (ev) => {
  if (ev.target === diagModal) diagModal.classList.add("hidden");
});
$("diagResetEngineBtn").addEventListener("click", () => void fullEngineReset());
statusRetryBtn.addEventListener("click", () => void fullEngineReset());
$("diagClearCacheBtn").addEventListener("click", async () => {
  setButtonsBusy(true);
  try {
    await stopAllSessions(true);
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    logEvent("All browser caches cleared");
    showStatus(t().engineResetDone, false, false, false);
    renderDiagnostics();
  } finally {
    setButtonsBusy(false);
  }
});

// Global Error Boundaries (never silently crash during a demo)
window.addEventListener("error", (ev) => {
  logEvent(`Unhandled error: ${ev.message}`);
  showStatus(`Recovered from error: ${ev.message}`, true, false, true);
});
window.addEventListener("unhandledrejection", (ev) => {
  const reason = (ev.reason as any)?.message || String(ev.reason);
  logEvent(`Unhandled promise: ${reason}`);
  if (state.listening || state.followingLocalAudio) {
    showStatus(`Engine alert: ${reason}`, true, false, true);
  }
});
document.addEventListener("visibilitychange", () => {
  // Pause mic cleanly if user switches apps on mobile so Android doesn't leave a zombie mic handle
  if (document.hidden && state.listening) {
    logEvent("App backgrounded — stopping mic cleanly");
    void stopAllSessions();
  }
});

// UI controls
langSelect.value = state.lang;
langSelect.addEventListener("change", () => {
  state.lang = langSelect.value as Lang;
  localStorage.setItem("tilawa_lang", state.lang);
  applyLang();
});
sessionModeSelect.value = state.sessionMode;
sessionModeSelect.addEventListener("change", () => {
  state.sessionMode = sessionModeSelect.value as "free" | "surah";
  localStorage.setItem("tilawa_mode", state.sessionMode);
  syncAyahRangeInputs();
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
