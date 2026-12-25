import "./style.css";
import { createTilawa, prepareMicrophone } from "@tilawa/core/web";
import { I18N, type Lang } from "./i18n";
import { TAJWEED_RULES, buildTajweedWords, FALLBACK_FATIHAH, type WordEntry } from "./tajweed";
import { explainMistake } from "./coaching";
import { GUIDE_TABS, renderGuideTab, type GuideTabId } from "./guide";
import { getWeakAyahs, recordWeakAyah, removeWeakAyah, clearWeakAyahs } from "./storage";
import { decodeTo16kMono, playSoftAlertTone, formatTimeSec } from "./audio-utils";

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

interface TimelinePoint {
  timeMs: number;
  word: WordCoord;
}

interface RecordedMistake {
  key: string;
  errorClass: string;
  level: "confirmed" | "possible" | "resolved";
  confidence: number;
  event: any;
  timeMs?: number;
  source: "mic" | "audio";
}

type AppMode = "surah" | "free" | "audio";
type Sensitivity = "sensitive" | "balanced" | "strict";

/**
 * Calibrated from live Tilawa v6 diagnostics:
 * Tilawa's internal logistic gate downgrades many real learner errors (conf 0.63-0.97)
 * to state="uncertain". Sensitive & Balanced modes surface those high-confidence checks
 * instead of discarding them.
 */
const SENSITIVITY_MAP: Record<
  Sensitivity,
  { minConfidence: number; uncertainMinConf: number; countSelfCorrections: boolean }
> = {
  sensitive: { minConfidence: 0.35, uncertainMinConf: 0.55, countSelfCorrections: true },
  balanced: { minConfidence: 0.48, uncertainMinConf: 0.72, countSelfCorrections: false },
  strict: { minConfidence: 0.6, uncertainMinConf: 1.01, countSelfCorrections: false }
};

const FALLBACK_SURAH_META: SurahMeta[] = [
  { number: 1, name: "سُورَةُ ٱلْفَاتِحَةِ", englishName: "Al-Faatiha", numberOfAyahs: 7 }
];

const state = {
  lang: (localStorage.getItem("tilawa_lang") as Lang) || "lud-ar",
  mode: (localStorage.getItem("tilawa_app_mode") as AppMode) || "surah",
  sensitivity: (localStorage.getItem("tilawa_sensitivity") as Sensitivity) || "sensitive",
  surah: Math.max(1, Math.min(114, Number(localStorage.getItem("tilawa_surah")) || 1)),
  reciter: localStorage.getItem("tilawa_reciter") || "ar.alafasy",
  fontSize: Number(localStorage.getItem("tilawa_font")) || 32,
  dark: localStorage.getItem("tilawa_dark") === "1",
  syncLeadMs: Number(localStorage.getItem("tilawa_sync_lead_ms") ?? 150),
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
  scanningAudio: false,
  audioSyncActive: false,
  busy: false,
  sessionEpoch: 0,
  wordsTrackedCount: 0,
  mistakesByKey: new Map<string, RecordedMistake[]>(),
  suspectedById: new Map<string, string>(),
  wordRulesByKey: new Map<string, { html: string; rules: string[]; globalAyah: number }>(),
  activeCoachKey: "" as string,
  activeCoachGlobalAyah: 1,
  activeCoachSurah: 1,
  activeCoachAyah: 1,
  activeGuideTab: "makharij" as GuideTabId,
  localFile: null as File | null,
  audioTimeline: [] as TimelinePoint[],
  audioScanDurationMs: 0,
  audioScannedMs: 0,
  lastToastAudioIdx: -1,
  lastHighlightedKey: "",
  loopA: null as number | null,
  loopB: null as number | null,
  speedIdx: 1,
  logs: [] as string[]
};

const SPEEDS = [0.75, 1.0, 1.25];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const langSelect = $<HTMLSelectElement>("langSelect");
const surahSelect = $<HTMLSelectElement>("surahSelect");
const sensitivitySelect = $<HTMLSelectElement>("sensitivitySelect");
const ayahRangeBox = $<HTMLElement>("ayahRangeBox");
const fromAyahInput = $<HTMLInputElement>("fromAyahInput");
const toAyahInput = $<HTMLInputElement>("toAyahInput");
const reciterSelect = $<HTMLSelectElement>("reciterSelect");
const mushaf = $<HTMLElement>("mushaf");
const tajweedColorToggle = $<HTMLInputElement>("tajweedColorToggle");
const pronunciationToggle = $<HTMLInputElement>("pronunciationToggle");
const hifzToggle = $<HTMLInputElement>("hifzToggle");
const chimeToggle = $<HTMLInputElement>("chimeToggle");
const reciteBtn = $<HTMLButtonElement>("reciteBtn");
const reciteBtnText = $<HTMLElement>("reciteBtnText");
const trackerState = $<HTMLElement>("trackerState");
const micMeterWrap = $<HTMLElement>("micMeterWrap");
const micMeterBar = $<HTMLElement>("micMeterBar");
const mistakeCounterBtn = $<HTMLButtonElement>("mistakeCounterBtn");
const suspectedChip = $<HTMLElement>("suspectedChip");
const statusBar = $<HTMLElement>("statusBar");
const statusText = $<HTMLElement>("statusText");
const statusRetryBtn = $<HTMLButtonElement>("statusRetryBtn");
const progressTrack = $<HTMLElement>("progressTrack");
const progressFill = $<HTMLElement>("progressFill");
const liveToast = $<HTMLElement>("liveToast");
const coachDrawer = $<HTMLElement>("coachDrawer");
const listDrawer = $<HTMLElement>("listDrawer");
const guideModal = $<HTMLElement>("guideModal");
const diagModal = $<HTMLElement>("diagModal");
const cdnAudioEl = $<HTMLAudioElement>("cdnAudioEl");
const ownAudioPanel = $<HTMLElement>("ownAudioPanel");
const localAudioEl = $<HTMLAudioElement>("localAudioEl");
const localAudioInput = $<HTMLInputElement>("localAudioInput");
const audioModeRow = $<HTMLElement>("audioModeRow");
const audioMatchSurahToggle = $<HTMLInputElement>("audioMatchSurahToggle");
const localAudioControls = $<HTMLElement>("localAudioControls");
const scanPlayAudioBtn = $<HTMLButtonElement>("scanPlayAudioBtn");
const stopScanBtn = $<HTMLButtonElement>("stopScanBtn");
const scanProgressWrap = $<HTMLElement>("scanProgressWrap");
const scanProgressText = $<HTMLElement>("scanProgressText");
const scanMistakeCount = $<HTMLElement>("scanMistakeCount");
const scanProgressFill = $<HTMLElement>("scanProgressFill");
const syncControlRow = $<HTMLElement>("syncControlRow");
const syncLeadSlider = $<HTMLInputElement>("syncLeadSlider");
const syncLeadVal = $<HTMLElement>("syncLeadVal");
const localAudioName = $<HTMLElement>("localAudioName");
const reviewBtn = $<HTMLButtonElement>("reviewBtn");

let localObjectUrl: string | null = null;
let micAnalyserCtx: AudioContext | null = null;
let micAnalyserRaf = 0;
let audioSyncRaf = 0;
let toastTimer = 0;
let lastToastKey = "";

function logEvent(msg: string) {
  const ts = new Date().toTimeString().slice(0, 8);
  state.logs.unshift(`[${ts}] ${msg}`);
  if (state.logs.length > 60) state.logs.length = 60;
  if (!diagModal.classList.contains("hidden")) renderDiagnostics();
}

function t() {
  return I18N[state.lang];
}

function allRecordedMistakes(): RecordedMistake[] {
  const out: RecordedMistake[] = [];
  for (const arr of state.mistakesByKey.values()) {
    for (const m of arr) out.push(m);
  }
  return out;
}

function totalMistakeCount(): number {
  let n = 0;
  for (const arr of state.mistakesByKey.values()) n += arr.length;
  return n;
}

function levelTag(rec: RecordedMistake): string {
  const pct = rec.confidence > 0 ? ` ${Math.round(rec.confidence * 100)}%` : "";
  if (rec.level === "confirmed") {
    return state.lang === "lud-ar" ? `پکّی${pct}` : state.lang === "lud-gu" ? `પાક્કું${pct}` : `Confirmed${pct}`;
  }
  if (rec.level === "resolved") {
    return state.lang === "lud-ar" ? "خود درست کیو" : state.lang === "lud-gu" ? "જાતે સુધાર્યું" : "Self-Corrected";
  }
  return state.lang === "lud-ar" ? `ممکنہ${pct}` : state.lang === "lud-gu" ? `શક્ય${pct}` : `Check${pct}`;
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

function showLiveToast(rec: RecordedMistake) {
  if (!chimeToggle.checked) return;
  const msg = explainMistake(rec.event, state.lang);
  lastToastKey = rec.key;
  liveToast.classList.toggle("is-tajweed", !msg.isHifz);
  $("liveToastTitle").textContent = `${msg.title} • ${levelTag(rec)}`;
  $("liveToastTip").textContent = msg.maddSummary ? `${msg.maddSummary} — ${msg.tip}` : msg.tip;
  liveToast.classList.remove("hidden");
  playSoftAlertTone(msg.isHifz);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => liveToast.classList.add("hidden"), 4500);
}

function normalizeWordCoord(loc: any): WordCoord | null {
  if (!loc || typeof loc !== "object") return null;
  const candidate =
    loc.word && typeof loc.word === "object"
      ? loc.word
      : loc.start && typeof loc.start === "object"
        ? loc.start
        : loc;
  const surah = Number(candidate.surah);
  const ayah = Number(candidate.ayah);
  const word = Number(candidate.word ?? 1);
  if (!Number.isFinite(surah) || !Number.isFinite(ayah) || surah < 1 || surah > 114 || ayah < 1) return null;
  return { surah, ayah, word: Number.isFinite(word) && word >= 1 ? word : 1 };
}

function wordWarnClass(list: RecordedMistake[] | undefined): string {
  if (!list || list.length === 0) return "";
  const hasHifzConfirmed = list.some((m) => m.level === "confirmed" && explainMistake(m.event, state.lang).isHifz);
  if (hasHifzConfirmed) return "warn-hifz";
  const hasConfirmed = list.some((m) => m.level === "confirmed");
  if (hasConfirmed) return "warn-tajweed";
  const hasHifzPossible = list.some((m) => explainMistake(m.event, state.lang).isHifz);
  return hasHifzPossible ? "warn-hifz" : "warn-possible";
}

function applyModeUI() {
  document.querySelectorAll(".mode-tab").forEach((el) => {
    const m = (el as HTMLElement).dataset.mode;
    el.classList.toggle("active", m === state.mode);
  });
  ayahRangeBox.classList.toggle("hidden", state.mode !== "surah");
  ownAudioPanel.classList.toggle("hidden", state.mode !== "audio");
}

function applyLang() {
  const s = t();
  document.documentElement.dir = s.dir;
  $("brandTitle").textContent = s.brand;
  $("lblTabSurah").textContent = s.tabSurah;
  $("lblTabFree").textContent = s.tabFree;
  $("lblTabAudio").textContent = s.tabAudio;
  $("lblFromAyah").textContent = s.fromAyah;
  $("optSensSensitive").textContent = s.sensSensitive;
  $("optSensBalanced").textContent = s.sensBalanced;
  $("optSensStrict").textContent = s.sensStrict;
  $("lblTajweedColors").textContent = s.tajweedColors;
  $("lblPronMode").textContent = s.pronMode;
  $("lblHifzMode").textContent = s.hifzMode;
  $("lblChime").textContent = s.chimeLabel;
  $("lblPickAudio").textContent = s.pickAudio;
  $("lblAudioMatchSurah").textContent = s.audioMatchSurah;
  $("lblScanPlay").textContent = s.scanPlay;
  $("lblStopScan").textContent = s.stopScan;
  $("lblSyncOffset").textContent = s.syncOffset;
  $("lblCdnReciter").textContent = s.cdnReciter;
  $("lblLegendTitle").textContent = s.legendTitle;
  $("lblListenAyah").textContent = s.listenAyah;
  $("lblHearInAudio").textContent = s.hearInAudio;
  $("lblPracticeAyah").textContent = s.practiceAyah;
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
  if (!state.listening && !state.scanningAudio && !state.audioSyncActive) trackerState.textContent = s.ready;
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
  const count = totalMistakeCount();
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

function syncAyahRangeInputs(fromVal?: number, toVal?: number) {
  const meta = state.surahs.find((s) => s.number === state.surah);
  const max = meta?.numberOfAyahs || 7;
  fromAyahInput.max = String(max);
  toAyahInput.max = String(max);
  fromAyahInput.value = String(fromVal ?? 1);
  toAyahInput.value = String(toVal ?? max);
}

async function fetchSurahData(surahNum: number): Promise<AyahData[]> {
  const hit = state.surahCache.get(surahNum);
  if (hit) return hit;

  const url = `https://api.alquran.cloud/v1/surah/${surahNum}/editions/quran-uthmani,quran-tajweed`;
  let json: any;
  try {
    json = await fetchJsonWithTimeout(url, 8000);
  } catch {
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

async function loadSurah(surahNum: number, scrollToAyah?: number, preserveRange = false) {
  if (state.loadingSurah === surahNum) return;
  state.loadingSurah = surahNum;
  state.surah = surahNum;
  localStorage.setItem("tilawa_surah", String(surahNum));
  surahSelect.value = String(surahNum);
  if (!preserveRange) syncAyahRangeInputs();

  if (!state.surahCache.has(surahNum)) {
    mushaf.innerHTML = `<div class="loading-box">${t().loadingSurah}</div>`;
  }

  try {
    const ayahs = await fetchSurahData(surahNum);
    if (state.surah !== surahNum) return;
    state.ayahs = ayahs;
    renderMushaf();

    if (state.pendingWord && state.pendingWord.surah === surahNum) {
      highlightWord(state.pendingWord.surah, state.pendingWord.ayah, state.pendingWord.word, false);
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
      const cls = wordWarnClass(state.mistakesByKey.get(key));
      html += `<span class="qword${cls ? " " + cls : ""}" data-w="${key}" data-ga="${a.number}">${w.html}</span> `;
    });
    html += `<span class="ayah-num" data-ayah-marker="${state.surah}:${a.numberInSurah}" data-ga="${a.number}" title="${t().listenAyah}">${a.numberInSurah}</span></span> `;
  }
  mushaf.innerHTML = html;
}

function highlightWord(surah: number, ayah: number, word: number, isPreview: boolean) {
  const key = `${surah}:${ayah}:${word}`;
  if (!isPreview && key === state.lastHighlightedKey) return;
  const el = document.querySelector(`[data-w="${key}"]`) as HTMLElement | null;
  if (!el) return;

  if (isPreview) {
    document.querySelectorAll(".qword.preview").forEach((p) => p.classList.remove("preview"));
    el.classList.add("preview");
    return;
  }

  state.lastHighlightedKey = key;
  state.wordsTrackedCount += 1;
  document.querySelectorAll(".qword.preview").forEach((p) => p.classList.remove("preview"));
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
  const recs = state.mistakesByKey.get(key) || [];
  if (!info && recs.length === 0) return;

  const [sNum, aNum] = key.split(":").map(Number);
  listDrawer.classList.add("hidden");
  state.activeCoachKey = key;
  state.activeCoachSurah = sNum || state.surah;
  state.activeCoachAyah = aNum || 1;
  state.activeCoachGlobalAyah = info?.globalAyah ?? 1;
  $("coachTitle").textContent = t().wordDetails;

  const audioRec = recs.find((r) => typeof r.timeMs === "number");
  $("coachJumpAudioBtn").classList.toggle("hidden", !(audioRec && localAudioEl.src));

  const preview = $("coachWordPreview");
  if (info) {
    preview.innerHTML = info.html;
    preview.classList.remove("hidden");
  } else {
    preview.classList.add("hidden");
  }

  const cards: string[] = [];

  for (const rec of recs) {
    const m = explainMistake(rec.event, state.lang);
    const tsBadge = typeof rec.timeMs === "number" ? ` • ${formatTimeSec(rec.timeMs / 1000)}` : "";
    const cardCls = m.isHifz ? "is-hifz" : rec.level === "possible" ? "is-possible" : "";
    cards.push(`
      <div class="coach-card ${cardCls}">
        <div class="coach-card-title">
          <span>${m.title}</span>
          <span class="coach-badge">${m.badge}</span>
          <span class="coach-badge">${levelTag(rec)}${tsBadge}</span>
        </div>
        <p class="coach-tip">${m.tip}</p>
        ${m.maddSummary ? `<div class="madd-bar">${m.maddSummary}</div>` : ""}
        ${m.phonemeDiff ? `<div class="phoneme-diff">${m.phonemeDiff}</div>` : ""}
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
  $("coachJumpAudioBtn").classList.add("hidden");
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
  $("listDrawerSummary").classList.add("hidden");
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
          <button class="mini-btn accent" data-drill-surah="${w.surah}" data-drill-ayah="${w.ayah}">🎯</button>
          <button class="mini-btn" data-jump-surah="${w.surah}" data-jump-ayah="${w.ayah}">${t().goTo}</button>
          <button class="mini-btn" data-done-surah="${w.surah}" data-done-ayah="${w.ayah}">${t().markDone}</button>
        </div>
      </div>`
      )
      .join("");
  }
  listDrawer.classList.remove("hidden");
}

function openCorrectionsDrawer(showSummary = false) {
  coachDrawer.classList.add("hidden");
  $("listDrawerTitle").textContent = showSummary ? t().summaryTitle : t().correctionsTitle;
  $("listClearAllBtn").classList.add("hidden");

  const entries = allRecordedMistakes();
  const summaryEl = $("listDrawerSummary");
  if (showSummary || entries.length > 0) {
    const confirmedCount = entries.filter((x) => x.level === "confirmed").length;
    const possibleCount = entries.filter((x) => x.level === "possible").length;
    summaryEl.innerHTML =
      entries.length === 0
        ? `<strong>✅ ${t().summaryPerfect}</strong>`
        : `<span><strong>${t().correctionsLabel}</strong> ${entries.length}</span> <span>Confirmed: <strong>${confirmedCount}</strong></span> <span>Check: <strong>${possibleCount}</strong></span>`;
    summaryEl.classList.remove("hidden");
  } else {
    summaryEl.classList.add("hidden");
  }

  const body = $("listDrawerBody");
  if (entries.length === 0) {
    body.innerHTML = `<p class="muted">${t().summaryPerfect}</p>`;
  } else {
    body.innerHTML = entries
      .map((rec) => {
        const m = explainMistake(rec.event, state.lang);
        const [s, a, w] = rec.key.split(":").map(Number);
        const tsBtn =
          typeof rec.timeMs === "number" && localAudioEl.src
            ? `<button class="mini-btn" data-audio-ms="${rec.timeMs}">${t().jumpAudio} ${formatTimeSec(rec.timeMs / 1000)}</button>`
            : "";
        return `
      <div class="list-row">
        <div class="list-row-info" data-open-word="${rec.key}">
          <strong>${m.title} (${surahLabel(s)}:${a} #${w})</strong>
          <span class="muted">${m.badge} • ${levelTag(rec)}${m.maddSummary ? ` • ${m.maddSummary}` : ""}</span>
        </div>
        <div class="list-row-actions">
          ${tsBtn}
          <button class="mini-btn accent" data-open-word="${rec.key}">${t().goTo}</button>
        </div>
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
  const supported = Array.isArray(cap?.supported)
    ? cap.supported.join(", ")
    : cap?.errorClasses
      ? Object.keys(cap.errorClasses).join(", ")
      : "Start a session to inspect";
  const sens = SENSITIVITY_MAP[state.sensitivity];
  $("diagSummary").innerHTML = `
    <div><strong>Engine:</strong> ${state.tilawa ? "Loaded" : "Idle"} | <strong>Mode:</strong> ${state.mode} | <strong>Sensitivity:</strong> ${state.sensitivity} (minConf=${sens.minConfidence}, checkConf>=${sens.uncertainMinConf})</div>
    <div><strong>Model:</strong> ${cap?.modelVersion || "-"} (${cap?.tier || "-"}) | <strong>Backend:</strong> ${cap?.backend || "-"}</div>
    <div><strong>Session Mistakes:</strong> ${totalMistakeCount()} (across ${state.mistakesByKey.size} words) | <strong>Timeline Points:</strong> ${state.audioTimeline.length}</div>
    <div style="margin-top:4px;"><strong>Supported AI Checks:</strong> ${supported}</div>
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

function recordMistakeEvent(
  ev: any,
  source: "mic" | "audio",
  level: "confirmed" | "possible" | "resolved",
  notifyLive: boolean
) {
  const loc = normalizeWordCoord(ev?.location);
  if (!loc) return;
  const key = `${loc.surah}:${loc.ayah}:${loc.word}`;
  const errorClass = String(ev?.errorClass || "unknown");
  const confidence = Number(ev?.confidence ?? 0);
  const timeMs = typeof ev?.timeMs === "number" ? ev.timeMs : undefined;

  const existingList = state.mistakesByKey.get(key) || [];
  const existingIdx = existingList.findIndex((m) => m.errorClass === errorClass);

  let isNewOrUpgraded = false;
  let savedRec: RecordedMistake;

  if (existingIdx >= 0) {
    const prev = existingList[existingIdx];
    const rank = { resolved: 0, possible: 1, confirmed: 2 };
    if (rank[level] > rank[prev.level] || confidence > prev.confidence) {
      savedRec = { key, errorClass, level, confidence, event: ev, timeMs: timeMs ?? prev.timeMs, source };
      existingList[existingIdx] = savedRec;
      isNewOrUpgraded = rank[level] > rank[prev.level];
    } else {
      savedRec = prev;
    }
  } else {
    savedRec = { key, errorClass, level, confidence, event: ev, timeMs, source };
    existingList.push(savedRec);
    state.mistakesByKey.set(key, existingList);
    isNewOrUpgraded = true;
  }

  if (isNewOrUpgraded) {
    if (level !== "resolved") recordWeakAyah(loc.surah, loc.ayah);
    logEvent(`${level.toUpperCase()} [${errorClass}] at ${key} (conf=${confidence.toFixed(2)})`);
    if (notifyLive && (level === "confirmed" || (level === "possible" && confidence >= 0.7))) {
      showLiveToast(savedRec);
    }
  }

  updateMistakeCounter();
  updateReviewBtn();

  const el = document.querySelector(`[data-w="${key}"]`) as HTMLElement | null;
  if (el) {
    el.classList.remove("warn-suspected", "warn-hifz", "warn-tajweed", "warn-possible");
    const cls = wordWarnClass(existingList);
    if (cls) el.classList.add(cls);
  }
}

function handleCheckerEvent(e: any, source: "mic" | "audio", notifyLive: boolean) {
  const id = String(e.id || "");
  const loc = normalizeWordCoord(e.location);
  const key = loc ? `${loc.surah}:${loc.ayah}:${loc.word}` : "";
  const conf = Number(e.confidence ?? 0);
  const sens = SENSITIVITY_MAP[state.sensitivity];

  if (e.state === "confirmed" || (e.state === "suspected" && e.due === true)) {
    if (id) state.suspectedById.delete(id);
    recordMistakeEvent(e, source, "confirmed", notifyLive);
    return;
  }

  if (e.state === "uncertain") {
    const oldKey = state.suspectedById.get(id) || key;
    if (id) state.suspectedById.delete(id);
    if (oldKey) document.querySelector(`[data-w="${oldKey}"]`)?.classList.remove("warn-suspected");

    if (conf >= sens.uncertainMinConf) {
      recordMistakeEvent(e, source, "possible", notifyLive);
    } else {
      logEvent(`Ignored low-conf uncertain [${e.errorClass}] at ${key} (conf=${conf.toFixed(2)})`);
      updateMistakeCounter();
    }
    return;
  }

  if (e.state === "suspected") {
    if (id && key) {
      state.suspectedById.set(id, key);
      document.querySelector(`[data-w="${key}"]`)?.classList.add("warn-suspected");
      updateMistakeCounter();
    }
    return;
  }

  if (e.state === "resolved") {
    const oldKey = state.suspectedById.get(id) || key;
    if (id) state.suspectedById.delete(id);
    if (oldKey) document.querySelector(`[data-w="${oldKey}"]`)?.classList.remove("warn-suspected");
    updateMistakeCounter();
  }
}

function handleLiveEngineEvent(e: any, epoch: number) {
  if (epoch !== state.sessionEpoch) return;
  try {
    if (e.type === "capabilities") {
      state.capabilities = e;
      logEvent(`Capabilities: model=${e.modelVersion || "?"} backend=${e.backend || "?"}`);
      return;
    }

    if (e.type === "position") {
      const s = t();
      const observedWord = normalizeWordCoord(e.observed?.[0]?.word || e.observed?.[0]);
      const expectedWord = normalizeWordCoord(e.expected);
      const topConf = Number(e.observed?.[0]?.confidence ?? 0);

      if (observedWord && observedWord.surah !== state.surah) {
        prefetchSurah(observedWord.surah);
      }

      if (e.state === "acquiring") {
        trackerState.textContent = s.acquiring;
        if (observedWord && observedWord.surah === state.surah && topConf >= 0.3) {
          highlightWord(observedWord.surah, observedWord.ayah, observedWord.word, true);
        } else if (expectedWord && expectedWord.surah === state.surah) {
          highlightWord(expectedWord.surah, expectedWord.ayah, expectedWord.word, true);
        }
      } else if (e.state === "ambiguous") {
        trackerState.textContent = s.ambiguous;
      } else if (e.state === "lost") {
        trackerState.textContent = s.lost;
      } else if (e.state === "locked" && observedWord) {
        trackerState.textContent = s.locked;
        if (observedWord.surah !== state.surah) {
          state.pendingWord = observedWord;
          void loadSurah(observedWord.surah, observedWord.ayah, true);
        } else {
          highlightWord(observedWord.surah, observedWord.ayah, observedWord.word, false);
        }
      }
      return;
    }

    if (e.type === "checker") {
      handleCheckerEvent(e, "mic", true);
    }
  } catch (err: any) {
    logEvent(`Event handler error: ${err?.message || err}`);
  }
}

function startMicLevelMeter(stream: MediaStream) {
  stopMicLevelMeter();
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    micAnalyserCtx = new AudioCtx();
    const src = micAnalyserCtx.createMediaStreamSource(stream);
    const analyser = micAnalyserCtx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    micMeterWrap.classList.remove("hidden");

    const tick = () => {
      if (!state.listening || !micAnalyserCtx) return;
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const pct = Math.max(4, Math.min(100, Math.round(rms * 420)));
      micMeterBar.style.width = `${pct}%`;
      micAnalyserRaf = requestAnimationFrame(tick);
    };
    micAnalyserRaf = requestAnimationFrame(tick);
  } catch {}
}

function stopMicLevelMeter() {
  if (micAnalyserRaf) {
    cancelAnimationFrame(micAnalyserRaf);
    micAnalyserRaf = 0;
  }
  micMeterWrap.classList.add("hidden");
  micMeterBar.style.width = "4%";
  if (micAnalyserCtx) {
    const c = micAnalyserCtx;
    micAnalyserCtx = null;
    try { void c.close(); } catch {}
  }
}

function stopAudioSyncLoop() {
  if (audioSyncRaf) {
    cancelAnimationFrame(audioSyncRaf);
    audioSyncRaf = 0;
  }
  state.audioSyncActive = false;
  state.scanningAudio = false;
  stopScanBtn.classList.add("hidden");
}

function setButtonsBusy(busy: boolean) {
  state.busy = busy;
  reciteBtn.disabled = busy;
  scanPlayAudioBtn.disabled = busy;
  applyLang();
}

async function stopAllSessions(disposeEngineOnFault = false, showSummaryAfterMic = false) {
  const wasListening = state.listening;
  state.sessionEpoch += 1;
  stopMicLevelMeter();
  stopAudioSyncLoop();

  const mic = state.mic;
  state.mic = null;
  if (mic) {
    try { await mic.stop(); } catch (err: any) { logEvent(`mic.stop note: ${err?.message || err}`); }
  }

  const session = state.session;
  state.session = null;
  if (session) {
    try { await session.end(); } catch (err: any) { logEvent(`session.end note: ${err?.message || err}`); }
    try {
      const finalMistakes = typeof session.mistakes === "function" ? session.mistakes() : [];
      if (Array.isArray(finalMistakes)) {
        for (const m of finalMistakes) {
          const lvl = m?.state === "resolved" ? "resolved" : "confirmed";
          recordMistakeEvent(m, wasListening ? "mic" : "audio", lvl, false);
        }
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
  document.querySelectorAll(".qword.warn-suspected, .qword.preview").forEach((el) =>
    el.classList.remove("warn-suspected", "preview")
  );
  state.listening = false;
  reciteBtn.classList.remove("listening");

  if (disposeEngineOnFault) {
    await disposeTilawaEngine();
  }
  applyLang();

  if (showSummaryAfterMic && wasListening && (state.wordsTrackedCount > 0 || state.mistakesByKey.size > 0)) {
    openCorrectionsDrawer(true);
  }
}

function buildSessionPolicy(): any {
  const sens = SENSITIVITY_MAP[state.sensitivity];
  return {
    pronunciation: pronunciationToggle.checked,
    // Time-based confirmation (900ms) confirms mistakes even on the LAST word of an ayah or Surah!
    confirm: { after: "delay", ms: 900 },
    minConfidence: sens.minConfidence,
    countSelfCorrections: sens.countSelfCorrections
  };
}

function createConfiguredSession(tilawa: any, useDeclaredSurah: boolean) {
  const policy = buildSessionPolicy();
  if (useDeclaredSurah) {
    const meta = state.surahs.find((s) => s.number === state.surah);
    const maxAyah = meta?.numberOfAyahs || 7;
    const fromAyah = Math.max(1, Math.min(maxAyah, Number(fromAyahInput.value) || 1));
    const toAyah = Math.max(fromAyah, Math.min(maxAyah, Number(toAyahInput.value) || maxAyah));
    logEvent(`Session: Declared Surah ${state.surah} (${fromAyah}-${toAyah}), pron=${policy.pronunciation}, sens=${state.sensitivity}`);
    return tilawa.startMemorization({ surah: state.surah, fromAyah, toAyah }, policy);
  }
  logEvent(`Session: Free Recitation, pron=${policy.pronunciation}, sens=${state.sensitivity}`);
  return tilawa.startFreeRecitation(policy);
}

// Live Microphone Recitation
reciteBtn.addEventListener("click", async () => {
  if (state.busy) return;
  setButtonsBusy(true);

  try {
    if (state.listening) {
      await stopAllSessions(false, true);
      await new Promise((r) => setTimeout(r, 200));
      return;
    }

    if (state.scanningAudio || state.audioSyncActive) {
      localAudioEl.pause();
      await stopAllSessions();
    }

    hideStatus();
    liveToast.classList.add("hidden");

    let prepared: any = null;
    try {
      prepared = prepareMicrophone();
    } catch (prepErr: any) {
      if (prepErr?.reason === "insecure-context") {
        showStatus(t().micInsecure, true, false, false);
        return;
      }
      prepared = null;
    }

    let tilawa: any;
    try {
      tilawa = await ensureTilawa();
    } catch (loadErr) {
      prepared?.release?.();
      throw loadErr;
    }

    state.mistakesByKey.clear();
    state.suspectedById.clear();
    state.wordsTrackedCount = 0;
    state.lastHighlightedKey = "";
    updateMistakeCounter();
    document.querySelectorAll(".qword").forEach((el) =>
      el.classList.remove("active", "passed", "preview", "warn-hifz", "warn-tajweed", "warn-possible", "warn-suspected")
    );

    const useDeclared = state.mode === "surah";

    const startAttempt = async (engine: any, prep: any) => {
      const epoch = ++state.sessionEpoch;
      const session = createConfiguredSession(engine, useDeclared);
      const unsub = session.subscribe((e: any) => handleLiveEngineEvent(e, epoch));
      const listenOpts: any = {
        onError: (err: any) => {
          logEvent(`Mic inference error: ${err?.message || err}`);
          showStatus(`Engine alert: ${err?.message || err}`, true, false, true);
        }
      };
      if (prep) listenOpts.prepared = prep;
      const mic = await engine.listen(session, listenOpts);
      state.session = session;
      state.unsubscribe = typeof unsub === "function" ? unsub : null;
      state.mic = mic;
      if (prep?.stream) startMicLevelMeter(prep.stream);
    };

    try {
      await startAttempt(tilawa, prepared);
    } catch (firstErr: any) {
      prepared?.release?.();
      if (firstErr?.reason === "denied" || firstErr?.reason === "insecure-context") throw firstErr;
      logEvent(`First mic start failed (${firstErr?.message || firstErr}), recovering engine...`);
      await stopAllSessions(true);
      await new Promise((r) => setTimeout(r, 250));
      tilawa = await ensureTilawa();
      await startAttempt(tilawa, null);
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

// =========================================================================
// UPLOADED AUDIO: 16x HIGH-SPEED LOOKAHEAD SCAN + 0ms INSTANT REAL-TIME SYNC
// =========================================================================

function findWordAtTimeMs(targetMs: number): TimelinePoint | null {
  const arr = state.audioTimeline;
  if (arr.length === 0) return null;
  let lo = 0;
  let hi = arr.length - 1;
  let best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid].timeMs <= targetMs) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best >= 0 ? arr[best] : null;
}

function startAudioTimelineSyncLoop() {
  if (audioSyncRaf) cancelAnimationFrame(audioSyncRaf);
  state.audioSyncActive = true;

  const tick = () => {
    if (!state.audioSyncActive) return;
    if (!localAudioEl.paused && state.audioTimeline.length > 0) {
      const nowMs = localAudioEl.currentTime * 1000 + state.syncLeadMs;
      const pt = findWordAtTimeMs(nowMs);
      if (pt) {
        trackerState.textContent = t().locked;
        if (pt.word.surah !== state.surah) {
          state.pendingWord = pt.word;
          void loadSurah(pt.word.surah, pt.word.ayah, true);
        } else {
          highlightWord(pt.word.surah, pt.word.ayah, pt.word.word, false);
        }
      }
      const audioMistakes = allRecordedMistakes().filter((m) => m.source === "audio" && typeof m.timeMs === "number");
      for (let i = 0; i < audioMistakes.length; i++) {
        const m = audioMistakes[i];
        if (m.timeMs! <= nowMs && nowMs - m.timeMs! < 900 && i !== state.lastToastAudioIdx) {
          state.lastToastAudioIdx = i;
          showLiveToast(m);
          break;
        }
      }
    }
    audioSyncRaf = requestAnimationFrame(tick);
  };
  audioSyncRaf = requestAnimationFrame(tick);
}

localAudioInput.addEventListener("change", async () => {
  const file = localAudioInput.files?.[0];
  if (!file) return;
  if (state.scanningAudio || state.audioSyncActive) await stopAllSessions();
  if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
  state.localFile = file;
  state.audioTimeline = [];
  state.audioScannedMs = 0;
  state.lastToastAudioIdx = -1;
  localObjectUrl = URL.createObjectURL(file);
  localAudioEl.src = localObjectUrl;
  localAudioName.textContent = file.name;
  audioModeRow.classList.remove("hidden");
  localAudioEl.classList.remove("hidden");
  localAudioControls.classList.remove("hidden");
  syncControlRow.classList.remove("hidden");
  scanProgressWrap.classList.add("hidden");
  state.loopA = null;
  state.loopB = null;
});

syncLeadSlider.value = String(state.syncLeadMs);
syncLeadVal.textContent = `${state.syncLeadMs >= 0 ? "+" : ""}${state.syncLeadMs}ms`;
syncLeadSlider.addEventListener("input", () => {
  state.syncLeadMs = Number(syncLeadSlider.value);
  syncLeadVal.textContent = `${state.syncLeadMs >= 0 ? "+" : ""}${state.syncLeadMs}ms`;
  localStorage.setItem("tilawa_sync_lead_ms", String(state.syncLeadMs));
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

stopScanBtn.addEventListener("click", async () => {
  localAudioEl.pause();
  await stopAllSessions();
});

scanPlayAudioBtn.addEventListener("click", async () => {
  if (state.busy || !state.localFile) return;
  setButtonsBusy(true);

  try {
    if (state.listening || state.scanningAudio) {
      await stopAllSessions();
    }

    hideStatus();
    liveToast.classList.add("hidden");
    scanProgressWrap.classList.remove("hidden");
    scanProgressText.textContent = t().decodingAudio;
    scanProgressFill.style.width = "5%";
    scanMistakeCount.textContent = "";

    const tilawa = await ensureTilawa();
    const { pcm16k, durationSec } = await decodeTo16kMono(state.localFile);
    logEvent(`Decoded uploaded audio: ${durationSec.toFixed(1)}s (${pcm16k.length} samples @ 16kHz)`);

    state.mistakesByKey.clear();
    state.suspectedById.clear();
    state.audioTimeline = [];
    state.audioScanDurationMs = durationSec * 1000;
    state.audioScannedMs = 0;
    state.lastHighlightedKey = "";
    state.lastToastAudioIdx = -1;
    updateMistakeCounter();
    document.querySelectorAll(".qword").forEach((el) =>
      el.classList.remove("active", "passed", "preview", "warn-hifz", "warn-tajweed", "warn-possible", "warn-suspected")
    );

    const epoch = ++state.sessionEpoch;
    const useDeclared = audioMatchSurahToggle.checked;
    const session = createConfiguredSession(tilawa, useDeclared);
    state.session = session;
    state.scanningAudio = true;
    stopScanBtn.classList.remove("hidden");
    scanProgressText.textContent = t().scanningAudio;

    const recordScanEvent = (e: any) => {
      if (epoch !== state.sessionEpoch) return;
      if (e.type === "capabilities") {
        state.capabilities = e;
        return;
      }
      if (e.type === "position" && e.state === "locked") {
        const w = normalizeWordCoord(e.observed?.[0]?.word || e.observed?.[0]);
        if (w) {
          prefetchSurah(w.surah);
          const timeMs = typeof e.timeMs === "number" ? e.timeMs : state.audioScannedMs;
          const prev = state.audioTimeline[state.audioTimeline.length - 1];
          if (!prev || prev.word.surah !== w.surah || prev.word.ayah !== w.ayah || prev.word.word !== w.word) {
            state.audioTimeline.push({ timeMs, word: w });
          }
        }
      } else if (e.type === "checker") {
        handleCheckerEvent(e, "audio", false);
        scanMistakeCount.textContent = `${t().correctionsLabel} ${totalMistakeCount()}`;
      }
    };

    const unsub = session.subscribe(recordScanEvent);
    state.unsubscribe = typeof unsub === "function" ? unsub : null;

    setButtonsBusy(false);

    const CHUNK = 4800; // 300ms @ 16kHz
    let playbackStarted = false;
    const totalSamples = pcm16k.length;

    for (let i = 0; i < totalSamples; i += CHUNK) {
      if (epoch !== state.sessionEpoch || !state.scanningAudio) break;
      const slice = pcm16k.subarray(i, Math.min(i + CHUNK, totalSamples));
      await session.pushAudio(slice, 16000);
      state.audioScannedMs = ((i + slice.length) / 16000) * 1000;

      const pct = Math.min(100, Math.round((state.audioScannedMs / Math.max(1, state.audioScanDurationMs)) * 100));
      scanProgressFill.style.width = `${pct}%`;

      if (!playbackStarted && (state.audioScannedMs >= 3000 || i + CHUNK >= totalSamples)) {
        playbackStarted = true;
        startAudioTimelineSyncLoop();
        localAudioEl.currentTime = 0;
        localAudioEl.play().catch(() => {});
      }

      if (((i / CHUNK) | 0) % 2 === 1) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    if (epoch === state.sessionEpoch && state.scanningAudio) {
      try {
        await session.end();
        const finalMistakes = typeof session.mistakes === "function" ? session.mistakes() : [];
        if (Array.isArray(finalMistakes)) {
          for (const m of finalMistakes) {
            const lvl = m?.state === "resolved" ? "resolved" : "confirmed";
            recordMistakeEvent(m, "audio", lvl, false);
          }
        }
      } catch {}
      try { state.unsubscribe?.(); } catch {}
      state.unsubscribe = null;
      try { session.dispose(); } catch {}
      state.session = null;
      state.scanningAudio = false;
      stopScanBtn.classList.add("hidden");
      scanProgressFill.style.width = "100%";
      scanProgressText.textContent = t().scanComplete;
      scanMistakeCount.textContent = `${t().correctionsLabel} ${totalMistakeCount()}`;
      logEvent(`Audio scan complete: ${state.audioTimeline.length} word timestamps, ${totalMistakeCount()} mistakes`);
      if (totalMistakeCount() > 0) {
        openCorrectionsDrawer(true);
      }
    }
  } catch (err: any) {
    await stopAllSessions(true);
    logEvent(`Audio scan error: ${err?.message || err}`);
    showStatus(`Error: ${err?.message || err}`, true, false, true);
    setButtonsBusy(false);
  }
});

// =========================================================================
// INTERACTIVE LEARNING ACTIONS & NAVIGATION
// =========================================================================

document.querySelector(".mode-tabs")?.addEventListener("click", async (ev) => {
  const btn = (ev.target as HTMLElement).closest(".mode-tab") as HTMLElement | null;
  if (!btn?.dataset.mode) return;
  const next = btn.dataset.mode as AppMode;
  if (next === state.mode) return;
  if (state.listening || state.scanningAudio) await stopAllSessions();
  state.mode = next;
  localStorage.setItem("tilawa_app_mode", next);
  applyModeUI();
});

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

$("liveToastOpenBtn").addEventListener("click", () => {
  liveToast.classList.add("hidden");
  if (lastToastKey) openWordCoachDrawer(lastToastKey);
});
$("liveToastCloseBtn").addEventListener("click", () => liveToast.classList.add("hidden"));

$("coachListenBtn").addEventListener("click", () => playCdnAyah(state.activeCoachGlobalAyah));
$("coachJumpAudioBtn").addEventListener("click", () => {
  const recs = state.mistakesByKey.get(state.activeCoachKey) || [];
  const audioRec = recs.find((r) => typeof r.timeMs === "number");
  if (audioRec && localAudioEl.src) {
    coachDrawer.classList.add("hidden");
    state.mode = "audio";
    applyModeUI();
    localAudioEl.currentTime = Math.max(0, audioRec.timeMs! / 1000 - 1.5);
    if (!state.audioSyncActive && state.audioTimeline.length > 0) startAudioTimelineSyncLoop();
    localAudioEl.play().catch(() => {});
  }
});

async function startSingleAyahDrill(surahNum: number, ayahNum: number) {
  coachDrawer.classList.add("hidden");
  listDrawer.classList.add("hidden");
  if (state.listening || state.scanningAudio) await stopAllSessions();
  state.mode = "surah";
  localStorage.setItem("tilawa_app_mode", "surah");
  applyModeUI();
  await loadSurah(surahNum, ayahNum, true);
  syncAyahRangeInputs(ayahNum, ayahNum);
  reciteBtn.click();
}

$("coachPracticeAyahBtn").addEventListener("click", () => {
  void startSingleAyahDrill(state.activeCoachSurah, state.activeCoachAyah);
});
$("coachClose").addEventListener("click", () => coachDrawer.classList.add("hidden"));
$("coachDismissBtn").addEventListener("click", () => coachDrawer.classList.add("hidden"));
$("listCloseBtn").addEventListener("click", () => listDrawer.classList.add("hidden"));

reviewBtn.addEventListener("click", () => openReviewDrawer());
mistakeCounterBtn.addEventListener("click", () => openCorrectionsDrawer(false));

$("listDrawerBody").addEventListener("click", async (ev) => {
  const target = ev.target as HTMLElement;
  const audioMsBtn = target.closest("[data-audio-ms]") as HTMLElement | null;
  if (audioMsBtn?.dataset.audioMs && localAudioEl.src) {
    const ms = Number(audioMsBtn.dataset.audioMs);
    listDrawer.classList.add("hidden");
    state.mode = "audio";
    applyModeUI();
    localAudioEl.currentTime = Math.max(0, ms / 1000 - 1.5);
    if (!state.audioSyncActive && state.audioTimeline.length > 0) startAudioTimelineSyncLoop();
    localAudioEl.play().catch(() => {});
    return;
  }
  const drillBtn = target.closest("[data-drill-surah]") as HTMLElement | null;
  if (drillBtn) {
    await startSingleAyahDrill(Number(drillBtn.dataset.drillSurah), Number(drillBtn.dataset.drillAyah));
    return;
  }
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
    if (s !== state.surah) await loadSurah(s, a, true);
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

// Global Error Boundaries
window.addEventListener("error", (ev) => {
  logEvent(`Unhandled error: ${ev.message}`);
  showStatus(`Recovered from error: ${ev.message}`, true, false, true);
});
window.addEventListener("unhandledrejection", (ev) => {
  const reason = (ev.reason as any)?.message || String(ev.reason);
  logEvent(`Unhandled promise: ${reason}`);
  if (state.listening || state.scanningAudio) {
    showStatus(`Engine alert: ${reason}`, true, false, true);
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.listening) {
    logEvent("App backgrounded — stopping mic cleanly");
    void stopAllSessions();
  }
});

// Settings & Persistence
langSelect.value = state.lang;
langSelect.addEventListener("change", () => {
  state.lang = langSelect.value as Lang;
  localStorage.setItem("tilawa_lang", state.lang);
  applyLang();
});
sensitivitySelect.value = state.sensitivity;
sensitivitySelect.addEventListener("change", () => {
  state.sensitivity = sensitivitySelect.value as Sensitivity;
  localStorage.setItem("tilawa_sensitivity", state.sensitivity);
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
applyModeUI();
applyLang();
fetchSurahList().then(() => loadSurah(state.surah));
