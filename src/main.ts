import "./style.css";
import { createTilawa, prepareMicrophone } from "@tilawa/core/web";
import { I18N, type Lang } from "./i18n";
import { RECITERS, DEFAULT_RECITER_ID, getReciter, getAyahAudioUrl } from "./reciters";
import { TAJWEED_RULES, buildTajweedWords, FALLBACK_FATIHAH, type WordEntry } from "./tajweed";
import { explainMistake } from "./coaching";
import { formatTilawaPhonemes } from "./phonemes";
import {
  StrictPassageAuditor,
  loadOfficialReference,
  buildPassageRefWords,
  extractHeardPhonemes
} from "./strict-auditor";
import { GUIDE_TABS, renderGuideTab, type GuideTabId } from "./guide";
import {
  getWeakAyahs,
  recordWeakAyah,
  removeWeakAyah,
  clearWeakAyahs,
  getMistakeStats,
  recordMistakeCategory,
  recordMasteredAyah,
  resetMistakeStats
} from "./storage";
import {
  decodeBufferTo16kMono,
  decodeTo16kMono,
  resampleChunkTo16k,
  encodePcm16kToWavBlob,
  playSoftAlertTone,
  formatTimeSec
} from "./audio-utils";

interface AyahData {
  number: number; // global ayah 1..6236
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
  source: "mic" | "audio" | "strict";
}

type AppMode = "surah" | "free" | "audio";
type Sensitivity = "sensitive" | "balanced" | "strict";
type FloatingSource = "none" | "qari" | "local";

const SENSITIVITY_MAP: Record<
  Sensitivity,
  { minConfidence: number; uncertainMinConf: number; countSelfCorrections: boolean }
> = {
  sensitive: { minConfidence: 0.25, uncertainMinConf: 0.45, countSelfCorrections: true },
  balanced: { minConfidence: 0.45, uncertainMinConf: 0.65, countSelfCorrections: false },
  strict: { minConfidence: 0.6, uncertainMinConf: 1.01, countSelfCorrections: false }
};

const FALLBACK_SURAH_META: SurahMeta[] = [
  { number: 1, name: "سُورَةُ ٱلْفَاتِحَةِ", englishName: "Al-Faatiha", numberOfAyahs: 7 }
];

const SPEEDS = [0.75, 0.85, 1.0, 1.25];
const QARI_REPEATS = [1, 2, 3, 0];

const state = {
  lang: (localStorage.getItem("tilawa_lang") as Lang) || "lud-ar",
  mode: (localStorage.getItem("tilawa_app_mode") as AppMode) || "surah",
  sensitivity: (localStorage.getItem("tilawa_sensitivity") as Sensitivity) || "sensitive",
  surah: Math.max(1, Math.min(114, Number(localStorage.getItem("tilawa_surah")) || 1)),
  reciter: localStorage.getItem("tilawa_reciter") || DEFAULT_RECITER_ID,
  fontSize: Number(localStorage.getItem("tilawa_font")) || 32,
  dark: localStorage.getItem("tilawa_dark") === "1",
  syncLeadMs: Number(localStorage.getItem("tilawa_sync_lead_ms") ?? 150),
  surahs: [] as SurahMeta[],
  ayahs: [] as AyahData[],
  surahCache: new Map<number, AyahData[]>(),
  primePcmCache: new Map<number, Float32Array>(),
  officialRef: { raw: null as any, index: null as any, source: "pending" },
  loadingSurah: null as number | null,
  pendingWord: null as WordCoord | null,
  tilawa: null as any,
  tilawaLoadingPromise: null as Promise<any> | null,
  capabilities: null as any,
  session: null as any,
  unsubscribe: null as (() => void) | null,
  mic: null as any,
  strictAuditor: null as StrictPassageAuditor | null,
  wakeLock: null as any,
  listening: false,
  isPriming: false,
  primeOffsetMs: 0,
  firstLockedWord: null as WordCoord | null,
  activeSessionRange: null as { surah: number; fromAyah: number; toAyah: number } | null,
  isSingleAyahDrill: false,
  scanningAudio: false,
  audioSyncActive: false,
  busy: false,
  sessionEpoch: 0,
  wordsTrackedCount: 0,
  lastEvidenceCount: 0,
  mistakesByKey: new Map<string, RecordedMistake[]>(),
  suspectedById: new Map<string, string>(),
  wordRulesByKey: new Map<string, { html: string; plain: string; rules: string[]; globalAyah: number }>(),
  activeCoachKey: "",
  activeCoachGlobalAyah: 1,
  activeCoachSurah: 1,
  activeCoachAyah: 1,
  activeGuideTab: "makharij" as GuideTabId,
  recordedMicChunks: [] as Float32Array[],
  recordedMicSamples: 0,
  audioTapSource: "none",
  lastTakeUrl: null as string | null,
  localFile: null as File | null,
  audioTimeline: [] as TimelinePoint[],
  audioScanDurationMs: 0,
  audioScannedMs: 0,
  lastToastAudioIdx: -1,
  lastHighlightedKey: "",
  loopA: null as number | null,
  loopB: null as number | null,
  speedIdx: 2,
  floatingSource: "none" as FloatingSource,
  qariPlaying: false,
  qariSurahActive: false,
  qariAyahIdx: 0,
  qariRangeEndIdx: 0,
  qariRepeatTarget: 1,
  qariRepeatDone: 0,
  qariSpeedIdx: 2,
  logs: [] as string[]
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const langSelect = $<HTMLSelectElement>("langSelect");
const surahSelect = $<HTMLSelectElement>("surahSelect");
const sensitivitySelect = $<HTMLSelectElement>("sensitivitySelect");
const ayahRangeBox = $<HTMLElement>("ayahRangeBox");
const fromAyahInput = $<HTMLInputElement>("fromAyahInput");
const toAyahInput = $<HTMLInputElement>("toAyahInput");
const reciterSelect = $<HTMLSelectElement>("reciterSelect");
const fpReciterSelect = $<HTMLSelectElement>("fpReciterSelect");
const qariRepeatSelect = $<HTMLSelectElement>("qariRepeatSelect");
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
const hearLastTakeBtn = $<HTMLButtonElement>("hearLastTakeBtn");
const suspectedChip = $<HTMLElement>("suspectedChip");
const liveHeardChip = $<HTMLElement>("liveHeardChip");
const statusBar = $<HTMLElement>("statusBar");
const statusText = $<HTMLElement>("statusText");
const statusRetryBtn = $<HTMLButtonElement>("statusRetryBtn");
const progressTrack = $<HTMLElement>("progressTrack");
const progressFill = $<HTMLElement>("progressFill");
const liveToast = $<HTMLElement>("liveToast");
const coachDrawer = $<HTMLElement>("coachDrawer");
const drillModal = $<HTMLElement>("drillModal");
const listDrawer = $<HTMLElement>("listDrawer");
const guideModal = $<HTMLElement>("guideModal");
const diagModal = $<HTMLElement>("diagModal");
const cdnAudioEl = $<HTMLAudioElement>("cdnAudioEl");
const myTakeAudioEl = $<HTMLAudioElement>("myTakeAudioEl");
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
const floatingPlayer = $<HTMLElement>("floatingPlayer");

let localObjectUrl: string | null = null;
let audioSyncRaf = 0;
let liveEvidenceTimer = 0;
let toastTimer = 0;
let lastToastKey = "";
let myTakeClipStopTimer = 0;
let micAnalyserCtx: AudioContext | null = null;
let micAnalyserRaf = 0;

function logEvent(msg: string) {
  const ts = new Date().toTimeString().slice(0, 8);
  state.logs.unshift(`[${ts}] ${msg}`);
  if (state.logs.length > 90) state.logs.length = 90;
  if (!diagModal.classList.contains("hidden")) renderDiagnostics();
}

function t() {
  return I18N[state.lang];
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, "").trim();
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
  const prefix = rec.source === "strict" ? "⚡ " : "";
  if (rec.level === "confirmed") {
    return prefix + (state.lang === "lud-ar" ? `پکّی${pct}` : state.lang === "lud-gu" ? `પાક્કું${pct}` : `Confirmed${pct}`);
  }
  if (rec.level === "resolved") {
    return state.lang === "lud-ar" ? "خود درست کیو" : state.lang === "lud-gu" ? "જાતે સુધાર્યું" : "Self-Corrected";
  }
  return prefix + (state.lang === "lud-ar" ? `چیک${pct}` : state.lang === "lud-gu" ? `તપાસો${pct}` : `Check${pct}`);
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
  const wordInfo = state.wordRulesByKey.get(rec.key);
  lastToastKey = rec.key;
  liveToast.classList.toggle("is-tajweed", !msg.isHifz);
  const wPrefix = wordInfo?.plain ? `${wordInfo.plain} — ` : "";
  $("liveToastTitle").textContent = `${wPrefix}${msg.title} (${levelTag(rec)})`;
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

function populateReciterSelects() {
  const optsHtml = RECITERS.map(
    (r) => `<option value="${r.id}">${state.lang === "lud-ar" ? r.arabicName : r.name}</option>`
  ).join("");
  reciterSelect.innerHTML = optsHtml;
  fpReciterSelect.innerHTML = optsHtml;
  const valid = getReciter(state.reciter).id;
  state.reciter = valid;
  reciterSelect.value = valid;
  fpReciterSelect.value = valid;
}

function applyModeUI() {
  document.querySelectorAll(".mode-tab").forEach((el) => {
    const m = (el as HTMLElement).dataset.mode;
    el.classList.toggle("active", m === state.mode);
  });
  ayahRangeBox.classList.toggle("hidden", state.mode === "free");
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
  $("lblQariSection").textContent = s.qariSectionTitle;
  $("lblUploadSection").textContent = s.uploadSectionTitle;
  $("lblPlaySurah").textContent = s.playSurahBtn;
  $("lblRepeat").textContent = s.repeatLabel;
  $("lblPickAudio").textContent = s.pickAudio;
  $("lblAudioMatchSurah").textContent = s.audioMatchSurah;
  $("lblScanPlay").textContent = s.scanPlay;
  $("lblStopScan").textContent = s.stopScan;
  $("lblSyncOffset").textContent = s.syncOffset;
  $("lblCdnReciter").textContent = s.cdnReciter;
  $("lblLegendTitle").textContent = s.legendTitle;
  $("lblListenQari").textContent = s.listenQari;
  $("lblListenSlow").textContent = s.listenSlowQari;
  $("lblHearMyself").textContent = s.hearMyself;
  $("lblHearInAudio").textContent = s.hearInAudio;
  $("lblFixMistake").textContent = s.fixMistake;
  $("drillModalTitle").textContent = s.drillStudioTitle;
  $("drillStep1Text").textContent = s.drillStep1;
  $("drillStep2Text").textContent = s.drillStep2;
  $("lblDrillMe").textContent = s.hearMyself;
  $("lblDrillQari").textContent = s.listenQari;
  $("lblDrillSlow").textContent = s.listenSlowQari;
  $("lblDrillStartCheck").textContent = s.drillStartCheck;
  $("guideModalTitle").textContent = s.guideTitle;
  $("diagTitle").textContent = s.diagTitle;
  $("lblResetEngine").textContent = s.resetEngine;
  $("lblClearCache").textContent = s.clearCache;
  hearLastTakeBtn.textContent = `🎤 ${s.hearMyself}`;
  reciteBtnText.textContent = state.busy
    ? state.listening
      ? s.stopping
      : s.starting
    : state.listening
      ? s.stopRecite
      : s.startRecite;
  if (!state.listening && !state.scanningAudio && !state.audioSyncActive) trackerState.textContent = s.ready;
  populateReciterSelects();
  renderLegend();
  updateReviewBtn();
  updateMistakeCounter();
  updateFloatingPlayerUI();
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
  hearLastTakeBtn.classList.toggle("hidden", !state.lastTakeUrl || state.listening);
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

// =========================================================================
// HOVERING FLOATING PLAYBACK DOCK
// =========================================================================

function updateFloatingPlayerUI() {
  if (state.floatingSource === "none") {
    floatingPlayer.classList.add("hidden");
    document.body.classList.remove("has-floating-player");
    return;
  }

  floatingPlayer.classList.remove("hidden");
  document.body.classList.add("has-floating-player");

  if (state.floatingSource === "qari") {
    const r = getReciter(state.reciter);
    const ayah = state.ayahs[state.qariAyahIdx];
    $("fpBadge").textContent = "🕌 QARI";
    $("fpTitle").textContent = `${surahLabel(state.surah)}:${ayah?.numberInSurah ?? 1} — ${state.lang === "lud-ar" ? r.arabicName : r.name.split(" (")[0]}`;
    fpReciterSelect.classList.remove("hidden");
    fpReciterSelect.value = state.reciter;
    $("fpPrevBtn").textContent = "⏮";
    $("fpNextBtn").textContent = "⏭";
    $("fpPlayPauseBtn").textContent = cdnAudioEl.paused ? "▶" : "⏸";
    $("fpSpeedBtn").textContent = `${SPEEDS[state.qariSpeedIdx]}x`;
    $("fpRepeatBtn").textContent = state.qariRepeatTarget === 0 ? "🔁 ∞" : `🔁 ${state.qariRepeatTarget}×`;
  } else {
    $("fpBadge").textContent = state.audioSyncActive ? "⚡ SYNC" : "🎧 FILE";
    const cur = formatTimeSec(localAudioEl.currentTime || 0);
    const dur = formatTimeSec(localAudioEl.duration || 0);
    $("fpTitle").textContent = `${state.localFile?.name || "Audio"} (${cur} / ${dur})`;
    fpReciterSelect.classList.add("hidden");
    $("fpPrevBtn").textContent = "-5s";
    $("fpNextBtn").textContent = "+5s";
    $("fpPlayPauseBtn").textContent = localAudioEl.paused ? "▶" : "⏸";
    $("fpSpeedBtn").textContent = `${SPEEDS[state.speedIdx]}x`;
    $("fpRepeatBtn").textContent = state.loopA !== null && state.loopB !== null ? "🔁 A-B" : "⚡ Sync";
  }
}

function clearPlayingAyahHighlight() {
  document.querySelectorAll(".ayah-num.playing").forEach((el) => el.classList.remove("playing"));
  document.querySelectorAll(".ayah-block.ayah-playing").forEach((el) => el.classList.remove("ayah-playing"));
}

function playQariAyahByIndex(idx: number, continuousRangeEndIdx?: number, rate?: number) {
  if (idx < 0 || idx >= state.ayahs.length) return;
  localAudioEl.pause();
  myTakeAudioEl.pause();

  state.qariAyahIdx = idx;
  if (typeof continuousRangeEndIdx === "number") {
    state.qariSurahActive = true;
    state.qariRangeEndIdx = continuousRangeEndIdx;
  }
  state.floatingSource = "qari";
  const ayah = state.ayahs[idx];

  clearPlayingAyahHighlight();
  const marker = document.querySelector(`.ayah-num[data-ga="${ayah.number}"]`);
  marker?.classList.add("playing");
  marker?.closest(".ayah-block")?.classList.add("ayah-playing");
  marker?.scrollIntoView({ behavior: "smooth", block: "center" });

  cdnAudioEl.src = getAyahAudioUrl(state.reciter, ayah.number);
  cdnAudioEl.playbackRate = rate ?? SPEEDS[state.qariSpeedIdx];
  cdnAudioEl.play().catch((err) => logEvent(`Qari audio play blocked: ${err?.message || err}`));
  state.qariPlaying = true;
  updateFloatingPlayerUI();
}

function playSingleGlobalAyah(globalAyah: number, rate = 1.0) {
  const idx = state.ayahs.findIndex((a) => a.number === globalAyah);
  if (idx >= 0) {
    state.qariSurahActive = false;
    state.qariRepeatDone = 0;
    playQariAyahByIndex(idx, undefined, rate);
    return;
  }
  localAudioEl.pause();
  myTakeAudioEl.pause();
  cdnAudioEl.src = getAyahAudioUrl(state.reciter, globalAyah);
  cdnAudioEl.playbackRate = rate;
  cdnAudioEl.play().catch(() => {});
}

function playMyVoiceClip(centerTimeMs?: number) {
  if (!state.lastTakeUrl) return;
  cdnAudioEl.pause();
  localAudioEl.pause();
  window.clearTimeout(myTakeClipStopTimer);

  if (myTakeAudioEl.src !== state.lastTakeUrl) {
    myTakeAudioEl.src = state.lastTakeUrl;
  }
  const startSec = typeof centerTimeMs === "number" ? Math.max(0, centerTimeMs / 1000 - 1.5) : 0;
  myTakeAudioEl.currentTime = startSec;
  myTakeAudioEl.play().catch(() => {});

  if (typeof centerTimeMs === "number") {
    myTakeClipStopTimer = window.setTimeout(() => {
      try { myTakeAudioEl.pause(); } catch {}
    }, 4500);
  }
}

cdnAudioEl.addEventListener("play", () => updateFloatingPlayerUI());
cdnAudioEl.addEventListener("pause", () => updateFloatingPlayerUI());
cdnAudioEl.addEventListener("ended", () => {
  if (state.qariSurahActive) {
    state.qariRepeatDone += 1;
    const infinite = state.qariRepeatTarget === 0;
    if (infinite || state.qariRepeatDone < state.qariRepeatTarget) {
      cdnAudioEl.currentTime = 0;
      cdnAudioEl.play().catch(() => {});
      return;
    }
    state.qariRepeatDone = 0;
    if (state.qariAyahIdx < state.qariRangeEndIdx && state.qariAyahIdx + 1 < state.ayahs.length) {
      playQariAyahByIndex(state.qariAyahIdx + 1, state.qariRangeEndIdx);
      return;
    }
    state.qariSurahActive = false;
  }
  state.qariPlaying = false;
  clearPlayingAyahHighlight();
  updateFloatingPlayerUI();
});

$("fpPlayPauseBtn").addEventListener("click", () => {
  if (state.floatingSource === "qari") {
    if (cdnAudioEl.paused) {
      if (!cdnAudioEl.src) playQariAyahByIndex(state.qariAyahIdx, state.ayahs.length - 1);
      else cdnAudioEl.play().catch(() => {});
    } else {
      cdnAudioEl.pause();
    }
  } else if (state.floatingSource === "local") {
    if (localAudioEl.paused) localAudioEl.play().catch(() => {});
    else localAudioEl.pause();
  }
  updateFloatingPlayerUI();
});

$("fpPrevBtn").addEventListener("click", () => {
  if (state.floatingSource === "qari") {
    state.qariRepeatDone = 0;
    playQariAyahByIndex(Math.max(0, state.qariAyahIdx - 1), state.qariSurahActive ? state.qariRangeEndIdx : undefined);
  } else if (state.floatingSource === "local") {
    localAudioEl.currentTime = Math.max(0, localAudioEl.currentTime - 5);
  }
});

$("fpNextBtn").addEventListener("click", () => {
  if (state.floatingSource === "qari") {
    state.qariRepeatDone = 0;
    playQariAyahByIndex(Math.min(state.ayahs.length - 1, state.qariAyahIdx + 1), state.qariSurahActive ? state.qariRangeEndIdx : undefined);
  } else if (state.floatingSource === "local") {
    localAudioEl.currentTime += 5;
  }
});

$("fpSpeedBtn").addEventListener("click", () => {
  if (state.floatingSource === "qari") {
    state.qariSpeedIdx = (state.qariSpeedIdx + 1) % SPEEDS.length;
    cdnAudioEl.playbackRate = SPEEDS[state.qariSpeedIdx];
  } else {
    state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
    localAudioEl.playbackRate = SPEEDS[state.speedIdx];
    $("speedBtn").textContent = `${SPEEDS[state.speedIdx]}x`;
  }
  updateFloatingPlayerUI();
});

$("fpRepeatBtn").addEventListener("click", () => {
  if (state.floatingSource === "qari") {
    const idx = QARI_REPEATS.indexOf(state.qariRepeatTarget);
    state.qariRepeatTarget = QARI_REPEATS[(idx + 1) % QARI_REPEATS.length];
    qariRepeatSelect.value = String(state.qariRepeatTarget);
    state.qariRepeatDone = 0;
    updateFloatingPlayerUI();
  } else {
    scanPlayAudioBtn.click();
  }
});

$("fpOpenAudioTabBtn").addEventListener("click", () => {
  state.mode = "audio";
  localStorage.setItem("tilawa_app_mode", "audio");
  applyModeUI();
  ownAudioPanel.scrollIntoView({ behavior: "smooth", block: "start" });
});

$("fpCloseBtn").addEventListener("click", () => {
  cdnAudioEl.pause();
  localAudioEl.pause();
  state.qariSurahActive = false;
  state.qariPlaying = false;
  clearPlayingAyahHighlight();
  state.floatingSource = "none";
  updateFloatingPlayerUI();
});

fpReciterSelect.addEventListener("change", () => {
  state.reciter = fpReciterSelect.value;
  reciterSelect.value = state.reciter;
  localStorage.setItem("tilawa_reciter", state.reciter);
  if (state.floatingSource === "qari" && !cdnAudioEl.paused) {
    playQariAyahByIndex(state.qariAyahIdx, state.qariSurahActive ? state.qariRangeEndIdx : undefined);
  }
});

// =========================================================================
// QURAN TEXT FETCHING & MUSHAF RENDERING
// =========================================================================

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
      state.wordRulesByKey.set(key, { html: w.html, plain: stripTags(w.html), rules: w.rules, globalAyah: a.number });
      const cls = wordWarnClass(state.mistakesByKey.get(key));
      html += `<span class="qword${cls ? " " + cls : ""}" data-w="${key}" data-ga="${a.number}">${w.html}</span> `;
    });
    html += `<span class="ayah-num" data-ayah-marker="${state.surah}:${a.numberInSurah}" data-ga="${a.number}" title="${t().listenQari}">${a.numberInSurah}</span></span> `;
  }
  mushaf.innerHTML = html;
}

function highlightWord(surah: number, ayah: number, word: number, isPreview: boolean) {
  const key = `${surah}:${ayah}:${word}`;
  if (!isPreview && key === state.lastHighlightedKey) return;
  const el = document.querySelector(`[data-w="${key}"]`) as HTMLElement | null;
  if (!el) return;

  document.querySelectorAll(".qword.start-cue").forEach((p) => p.classList.remove("start-cue"));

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

// =========================================================================
// COACHING DRAWER, FIX & MASTER STUDIO, AND CLEAN BIDI-SAFE PHONEME CARDS
// =========================================================================

function buildPhonemeCompareHtml(
  expectedView: { arabic: string; latin: string } | null | undefined,
  heardView: { arabic: string; latin: string } | null | undefined
): string {
  if (!expectedView && !heardView) return "";
  const s = t();
  const rows: string[] = [];
  if (expectedView) {
    rows.push(`
      <div class="phoneme-row is-expected">
        <span class="phoneme-lbl">${s.expectedLbl}</span>
        ${expectedView.arabic ? `<bdi class="phoneme-ar" dir="rtl" lang="ar">${expectedView.arabic}</bdi>` : ""}
        ${expectedView.latin ? `<bdi class="phoneme-lat" dir="ltr">${expectedView.latin}</bdi>` : ""}
      </div>`);
  }
  if (heardView) {
    rows.push(`
      <div class="phoneme-row is-heard">
        <span class="phoneme-lbl">${s.heardLbl}</span>
        ${heardView.arabic ? `<bdi class="phoneme-ar" dir="rtl" lang="ar">${heardView.arabic}</bdi>` : ""}
        ${heardView.latin ? `<bdi class="phoneme-lat" dir="ltr">${heardView.latin}</bdi>` : ""}
      </div>`);
  }
  return `<div class="phoneme-compare">${rows.join("")}</div>`;
}

function buildMistakeCardsHtml(recs: RecordedMistake[], includeWordPill = false): string {
  return recs
    .map((rec) => {
      const m = explainMistake(rec.event, state.lang);
      const wordInfo = state.wordRulesByKey.get(rec.key);
      const tsBadge = typeof rec.timeMs === "number" ? ` • ${formatTimeSec(rec.timeMs / 1000)}` : "";
      const cardCls = m.isHifz ? "is-hifz" : rec.level === "possible" ? "is-possible" : "";
      const wordPill =
        includeWordPill && wordInfo?.plain
          ? `<bdi class="mistake-word-pill" dir="rtl" lang="ar">${wordInfo.plain}</bdi>`
          : "";
      return `
      <div class="coach-card ${cardCls}">
        <div class="coach-card-title">
          ${wordPill}
          <span>${m.title}</span>
          <span class="coach-badge">${m.badge}</span>
          <span class="coach-badge">${levelTag(rec)}${tsBadge}</span>
        </div>
        <p class="coach-tip">${m.tip}</p>
        ${m.maddSummary ? `<div class="madd-bar">${m.maddSummary}</div>` : ""}
        ${buildPhonemeCompareHtml(m.expectedView, m.heardView)}
      </div>`;
    })
    .join("");
}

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

  const hasMicAudio = Boolean(state.lastTakeUrl && recs.some((r) => r.source === "mic" || r.source === "strict"));
  const hasFileAudio = Boolean(localAudioEl.src && recs.some((r) => r.source === "audio" && typeof r.timeMs === "number"));
  $("coachHearMyselfBtn").classList.toggle("hidden", !hasMicAudio);
  $("coachJumpAudioBtn").classList.toggle("hidden", !hasFileAudio);

  const preview = $("coachWordPreview");
  if (info) {
    preview.innerHTML = info.html;
    preview.classList.remove("hidden");
  } else {
    preview.classList.add("hidden");
  }

  let cardsHtml = buildMistakeCardsHtml(recs, false);

  for (const rKey of info?.rules || []) {
    const r = TAJWEED_RULES[rKey];
    if (!r) continue;
    cardsHtml += `
      <div class="coach-card" style="border-inline-start-color:${r.color}">
        <div class="coach-card-title"><span class="swatch" style="background:${r.color}"></span><span>${r.title[state.lang]}</span></div>
        <p class="coach-tip">${r.tip[state.lang]}</p>
      </div>`;
  }

  if (!cardsHtml) {
    cardsHtml = `<div class="coach-card"><p class="coach-tip">${t().noSpecialRule}</p></div>`;
  }

  $("coachItems").innerHTML = cardsHtml;
  coachDrawer.classList.remove("hidden");
}

function openFixAndMasterStudio(surahNum: number, ayahNum: number) {
  coachDrawer.classList.add("hidden");
  listDrawer.classList.add("hidden");
  state.activeCoachSurah = surahNum;
  state.activeCoachAyah = ayahNum;

  const ayahObj = state.ayahs.find((a) => a.numberInSurah === ayahNum && state.surah === surahNum);
  if (ayahObj) {
    state.activeCoachGlobalAyah = ayahObj.number;
    $("drillAyahPreview").innerHTML = ayahObj.words.map((w) => w.html).join(" ");
  } else {
    $("drillAyahPreview").textContent = `${surahLabel(surahNum)} : ${ayahNum}`;
  }

  const ayahMistakes = allRecordedMistakes().filter((m) => m.key.startsWith(`${surahNum}:${ayahNum}:`));
  $("drillMistakeCards").innerHTML =
    ayahMistakes.length > 0
      ? buildMistakeCardsHtml(ayahMistakes, true)
      : `<div class="coach-card"><p class="coach-tip">${t().drillStep1}</p></div>`;

  const hasMicTake = Boolean(state.lastTakeUrl);
  $("drillHearMeBtn").classList.toggle("hidden", !hasMicTake);
  drillModal.classList.remove("hidden");
}

function openRuleInfoDrawer(ruleKey: string) {
  const r = TAJWEED_RULES[ruleKey];
  if (!r) return;
  listDrawer.classList.add("hidden");
  $("coachHearMyselfBtn").classList.add("hidden");
  $("coachJumpAudioBtn").classList.add("hidden");
  $("coachTitle").textContent = r.title[state.lang];
  $("coachWordPreview").classList.add("hidden");
  $("coachItems").innerHTML = `
    <div class="coach-card" style="border-inline-start-color:${r.color}">
      <div class="coach-card-title"><span class="swatch" style="background:${r.color}"></span><span>${r.title[state.lang]}</span></div>
      <p class="coach-tip">${r.tip[state.lang]}</p>
    </div>`;
  coachDrawer.classList.remove("hidden");
}

function openReviewDrawer() {
  coachDrawer.classList.add("hidden");
  const weak = getWeakAyahs();
  const stats = getMistakeStats();
  $("listDrawerTitle").textContent = t().reviewTitle;

  const clearBtn = $("listClearAllBtn");
  clearBtn.textContent = t().clearAll;
  clearBtn.classList.toggle("hidden", weak.length === 0 && stats.hifz + stats.madd + stats.harakat + stats.makharij + stats.tajweed === 0);
  clearBtn.onclick = () => {
    clearWeakAyahs();
    resetMistakeStats();
    updateReviewBtn();
    openReviewDrawer();
  };

  const summaryEl = $("listDrawerSummary");
  const totalStats = stats.hifz + stats.madd + stats.harakat + stats.makharij + stats.tajweed;
  if (totalStats > 0 || stats.masteredAyahs > 0) {
    const tags = [
      { lbl: "Makharij", val: stats.makharij },
      { lbl: "Harakat", val: stats.harakat },
      { lbl: "Madd", val: stats.madd },
      { lbl: "Hifz", val: stats.hifz },
      { lbl: "Tajweed", val: stats.tajweed }
    ]
      .filter((x) => x.val > 0)
      .sort((a, b) => b.val - a.val)
      .map((x) => `<span class="weakness-tag">${x.lbl}: ${x.val}</span>`)
      .join("");
    summaryEl.innerHTML = `
      <div style="width:100%;">
        <strong>📊 ${t().weaknessTitle}</strong>
        <div class="weakness-tags">
          ${tags}
          ${stats.masteredAyahs > 0 ? `<span class="weakness-tag" style="border-color:var(--green);color:var(--green);">✅ Mastered: ${stats.masteredAyahs}</span>` : ""}
        </div>
      </div>`;
    summaryEl.classList.remove("hidden");
  } else {
    summaryEl.classList.add("hidden");
  }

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
          <button class="mini-btn accent" data-fix-surah="${w.surah}" data-fix-ayah="${w.ayah}">🎯 ${t().fixMistake}</button>
          <button class="mini-btn" data-done-surah="${w.surah}" data-done-ayah="${w.ayah}">${t().markDone}</button>
        </div>
      </div>`
      )
      .join("");
  }
  listDrawer.classList.remove("hidden");
}

function openCorrectionsDrawer(showSummary = false, masteredNotice = false) {
  coachDrawer.classList.add("hidden");
  $("listDrawerTitle").textContent = showSummary ? t().summaryTitle : t().correctionsTitle;
  $("listClearAllBtn").classList.add("hidden");

  const entries = allRecordedMistakes();
  const summaryEl = $("listDrawerSummary");
  if (masteredNotice) {
    summaryEl.innerHTML = `<strong>🎉 ${t().masteredBanner}</strong>`;
    summaryEl.classList.remove("hidden");
  } else if (showSummary || entries.length > 0) {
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
        const wordInfo = state.wordRulesByKey.get(rec.key);
        const [s, a, w] = rec.key.split(":").map(Number);
        const wordTxt = wordInfo?.plain ? `${wordInfo.plain} • ` : "";
        const hearMeBtn =
          (rec.source === "mic" || rec.source === "strict") && state.lastTakeUrl
            ? `<button class="mini-btn" data-my-ms="${rec.timeMs ?? 0}">🎤</button>`
            : "";
        const hearFileBtn =
          rec.source === "audio" && typeof rec.timeMs === "number" && localAudioEl.src
            ? `<button class="mini-btn" data-audio-ms="${rec.timeMs}">${t().jumpAudio} ${formatTimeSec(rec.timeMs / 1000)}</button>`
            : "";
        return `
      <div class="list-row">
        <div class="list-row-info" data-open-word="${rec.key}">
          <strong>${wordTxt}${m.title} (${surahLabel(s)}:${a} #${w})</strong>
          <span class="muted">${m.badge} • ${levelTag(rec)}${m.maddSummary ? ` • ${m.maddSummary}` : ""}</span>
        </div>
        <div class="list-row-actions">
          ${hearMeBtn}
          ${hearFileBtn}
          <button class="mini-btn accent" data-fix-surah="${s}" data-fix-ayah="${a}">🎯</button>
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
    <div><strong>Engine:</strong> ${state.tilawa ? "Loaded" : "Idle"} | <strong>Mode:</strong> ${state.mode} | <strong>Sensitivity:</strong> ${state.sensitivity} (minConf=${sens.minConfidence}, check>=${sens.uncertainMinConf})</div>
    <div><strong>Model:</strong> ${cap?.modelVersion || "-"} | <strong>Strict Ref:</strong> ${state.strictAuditor?.refSource || state.officialRef.source} | <strong>Evidence Tokens:</strong> ${state.lastEvidenceCount}</div>
    <div><strong>Audio Tap:</strong> ${state.audioTapSource} | <strong>Mistakes:</strong> ${totalMistakeCount()} | <strong>Tracked Words:</strong> ${state.wordsTrackedCount}</div>
    <div style="margin-top:4px;"><strong>Supported AI Checks:</strong> ${supported}</div>
  `;
  $("diagLogs").textContent = state.logs.join("\n") || "No events logged yet.";
}

// =========================================================================
// TILAWA ENGINE LIFECYCLE + REAL-TIME FORCED ALIGNMENT STRICT AUDITOR
// =========================================================================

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
      // CRITICAL: recordEvidence: true unlocks session.evidence() for real-time Word-1 forced alignment & strict mistake auditing!
      const instance = await createTilawa({
        telemetry: false,
        recordEvidence: true,
        onProgress: (p: any) => {
          const pct = Math.max(5, Math.min(100, Math.round((p?.fraction || 0) * 100)));
          progressFill.style.width = `${pct}%`;
        }
      });
      state.tilawa = instance;
      // Also load cached ref-v6-45.json for exact phoneme alignment
      state.officialRef = await loadOfficialReference();
      hideStatus();
      logEvent(`Tilawa v6 ready (recordEvidence=true, ref=${state.officialRef.source})`);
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

async function fetchPrimePcm16k(globalAyah: number): Promise<Float32Array | null> {
  const hit = state.primePcmCache.get(globalAyah);
  if (hit) return hit;

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 3000);
  try {
    const url = getAyahAudioUrl("ar.husary", globalAyah);
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const { pcm16k } = await decodeBufferTo16kMono(buf);
    state.primePcmCache.set(globalAyah, pcm16k);
    return pcm16k;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function prePrimeSameSurahOnly(session: any, surahNum: number, fromAyah: number): Promise<number> {
  if (fromAyah <= 1) return 0;
  const prevAyah = state.ayahs.find((a) => a.numberInSurah === fromAyah - 1);
  if (!prevAyah) return 0;

  state.isPriming = true;
  let pushedSamples = 0;
  try {
    const pcm = await fetchPrimePcm16k(prevAyah.number);
    if (pcm && pcm.length > 0) {
      const maxSamples = 16000 * 5;
      const slice = pcm.length > maxSamples ? pcm.subarray(pcm.length - maxSamples) : pcm;
      const CHUNK = 4800;
      for (let i = 0; i < slice.length; i += CHUNK) {
        await session.pushAudio(slice.subarray(i, Math.min(i + CHUNK, slice.length)), 16000);
        pushedSamples += Math.min(CHUNK, slice.length - i);
      }
      const gap = new Float32Array(3200);
      await session.pushAudio(gap, 16000);
      pushedSamples += gap.length;
      logEvent(`Pre-locked mid-surah using Ayah ${surahNum}:${fromAyah - 1}`);
    }
  } catch (err: any) {
    logEvent(`Same-surah prime skipped: ${err?.message || err}`);
  } finally {
    state.isPriming = false;
  }
  return (pushedSamples / 16000) * 1000;
}

/**
 * FIXED audio tap: session.onAudio receives (pcm16k: Float32Array, startMs: number) —
 * samples are ALREADY 16 kHz mono! Copy directly with ZERO broken resampling!
 */
function attachPassiveAudioTap(session: any, epoch: number) {
  const maxRecordSamples = 16000 * 300;
  const capturePcm16k = (pcm16k: Float32Array) => {
    if (!state.listening || state.isPriming || epoch !== state.sessionEpoch || !pcm16k?.length) return;
    let sum = 0;
    const step = Math.max(1, Math.floor(pcm16k.length / 64));
    let count = 0;
    for (let i = 0; i < pcm16k.length; i += step) {
      sum += pcm16k[i] * pcm16k[i];
      count++;
    }
    const rms = Math.sqrt(sum / Math.max(1, count));
    micMeterWrap.classList.remove("hidden");
    micMeterBar.style.width = `${Math.max(4, Math.min(100, Math.round(rms * 420)))}%`;

    if (state.recordedMicSamples < maxRecordSamples) {
      const copy = new Float32Array(pcm16k.length);
      copy.set(pcm16k);
      state.recordedMicChunks.push(copy);
      state.recordedMicSamples += copy.length;
    }
  };

  try {
    if (typeof session.onAudio === "function") {
      session.onAudio((pcm16k: Float32Array, _startMs: number) => capturePcm16k(pcm16k));
      state.audioTapSource = "session.onAudio(16k)";
      return;
    }
  } catch {}

  try {
    if (typeof session.pushAudio === "function") {
      const origPush = session.pushAudio.bind(session);
      session.pushAudio = (samples: Float32Array, sampleRate: number) => {
        try {
          const pcm16 = sampleRate && sampleRate !== 16000 ? resampleChunkTo16k(samples, sampleRate) : samples;
          capturePcm16k(pcm16);
        } catch {}
        return origPush(samples, sampleRate);
      };
      state.audioTapSource = "pushAudio-wrap";
    }
  } catch {
    state.audioTapSource = "none";
  }
}

function startFallbackStreamMeter(stream?: MediaStream) {
  stopFallbackStreamMeter();
  if (!stream) return;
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
      micMeterBar.style.width = `${Math.max(4, Math.min(100, Math.round(rms * 420)))}%`;
      micAnalyserRaf = requestAnimationFrame(tick);
    };
    micAnalyserRaf = requestAnimationFrame(tick);
  } catch {}
}

function stopFallbackStreamMeter() {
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

/** Runs our Real-Time Forced Alignment Strict Auditor on `session.evidence()` */
function runStrictEvidencePoll(isFinal: boolean, sourceTag: "strict" | "audio", notifyLive: boolean) {
  const session = state.session;
  const auditor = state.strictAuditor;
  if (!session || !auditor || state.isPriming) return;
  if (typeof session.evidence !== "function") return;

  try {
    const rawEv = session.evidence();
    let heard = extractHeardPhonemes(rawEv);
    // Filter out any primed phonemes before primeOffsetMs
    if (state.primeOffsetMs > 0) {
      heard = heard.filter((h) => h.startMs >= state.primeOffsetMs - 80);
    }

    if (!isFinal && heard.length === state.lastEvidenceCount) return;
    if (state.lastEvidenceCount === 0 && heard.length > 0) {
      logEvent(`Live evidence flowing! First phonemes: [${heard.slice(0, 12).map((h) => h.token).join("")}]`);
    }
    state.lastEvidenceCount = heard.length;

    const res = auditor.update(heard, isFinal);

    // Update live heard strip in clean Arabic so user sees immediate acoustic feedback
    if (res.heardTailRaw && state.listening) {
      const clean = formatTilawaPhonemes(res.heardTailRaw);
      if (clean?.arabic) {
        liveHeardChip.textContent = `👂 ${clean.arabic}`;
        liveHeardChip.classList.remove("hidden");
      }
    }

    // INSTANT REAL-TIME WORD-1 TRACKING (zero waiting for Surah 89 disambiguation!)
    if (res.currentWord && state.listening && !isFinal) {
      trackerState.textContent = t().locked;
      highlightWord(res.currentWord.surah, res.currentWord.ayah, res.currentWord.word, false);
    }

    // Emit any newly caught strict mistakes (lam tara, 2nd lam yaj'al, kasfin makul, zer/zabar, Makharij!)
    for (const m of res.newMistakes) {
      const syntheticEv = {
        type: "checker",
        state: "confirmed",
        errorClass: m.errorClass,
        confidence: m.confidence,
        location: { surah: m.surah, ayah: m.ayah, word: m.word },
        expected: m.expected,
        observed: m.observed,
        timeMs: typeof m.timeMs === "number" ? Math.max(0, m.timeMs - state.primeOffsetMs) : undefined
      };
      const lvl = m.confidence >= 0.72 ? "confirmed" : "possible";
      recordMistakeEvent(syntheticEv, sourceTag, lvl, notifyLive);
    }
  } catch (err: any) {
    logEvent(`Strict auditor poll note: ${err?.message || err}`);
  }
}

function stopLiveEvidenceTimer() {
  if (liveEvidenceTimer) {
    window.clearInterval(liveEvidenceTimer);
    liveEvidenceTimer = 0;
  }
  liveHeardChip.classList.add("hidden");
}

function recordMistakeEvent(
  ev: any,
  source: "mic" | "audio" | "strict",
  level: "confirmed" | "possible" | "resolved",
  notifyLive: boolean
) {
  const loc = normalizeWordCoord(ev?.location);
  if (!loc) return;
  const key = `${loc.surah}:${loc.ayah}:${loc.word}`;
  const errorClass = String(ev?.errorClass || "unknown");
  const confidence = Number(ev?.confidence ?? 0);

  let adjustedTimeMs: number | undefined = typeof ev?.timeMs === "number" ? ev.timeMs : undefined;
  if (source === "mic" && typeof adjustedTimeMs === "number") {
    adjustedTimeMs = Math.max(0, adjustedTimeMs - state.primeOffsetMs);
  }

  const existingList = state.mistakesByKey.get(key) || [];
  // Deduplicate dropped_letter & consonant_other on the same word so user doesn't get duplicate cards for the same missing letter
  const existingIdx = existingList.findIndex(
    (m) =>
      m.errorClass === errorClass ||
      ((m.errorClass === "consonant_other" || m.errorClass === "dropped_letter") &&
        (errorClass === "consonant_other" || errorClass === "dropped_letter"))
  );

  let isNewOrUpgraded = false;
  let savedRec: RecordedMistake;

  if (existingIdx >= 0) {
    const prev = existingList[existingIdx];
    const rank = { resolved: 0, possible: 1, confirmed: 2 };
    // Prefer specific dropped_letter over generic consonant_other, or higher confirmation rank
    const preferNew =
      rank[level] > rank[prev.level] ||
      (prev.errorClass === "consonant_other" && errorClass === "dropped_letter") ||
      confidence > prev.confidence;
    if (preferNew) {
      savedRec = { key, errorClass, level, confidence, event: ev, timeMs: adjustedTimeMs ?? prev.timeMs, source };
      existingList[existingIdx] = savedRec;
      isNewOrUpgraded = rank[level] > rank[prev.level];
    } else {
      savedRec = prev;
    }
  } else {
    savedRec = { key, errorClass, level, confidence, event: ev, timeMs: adjustedTimeMs, source };
    existingList.push(savedRec);
    state.mistakesByKey.set(key, existingList);
    isNewOrUpgraded = true;
  }

  if (isNewOrUpgraded) {
    if (level !== "resolved") {
      recordWeakAyah(loc.surah, loc.ayah);
      recordMistakeCategory(errorClass);
    }
    logEvent(`${source.toUpperCase()} ${level.toUpperCase()} [${errorClass}] at ${key} (conf=${confidence.toFixed(2)})`);
    if (notifyLive && (level === "confirmed" || (level === "possible" && confidence >= 0.65))) {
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

function pickDeclaredSurahCandidate(e: any): WordCoord | null {
  if (state.mode !== "surah" || !state.activeSessionRange) return null;
  const targetSurah = state.activeSessionRange.surah;
  if (Array.isArray(e.observed)) {
    for (const cand of e.observed) {
      const w = normalizeWordCoord(cand?.word || cand);
      if (w && w.surah === targetSurah) return w;
    }
  }
  const exp = normalizeWordCoord(e.expected);
  if (exp && exp.surah === targetSurah) return exp;
  return null;
}

function handleLiveEngineEvent(e: any, epoch: number) {
  if (epoch !== state.sessionEpoch || state.isPriming) return;
  try {
    if (e.type === "capabilities") {
      state.capabilities = e;
      logEvent(`Capabilities: model=${e.modelVersion || "?"} backend=${e.backend || "?"}`);
      return;
    }

    if (e.type === "position") {
      // Trigger an immediate strict evidence check on every engine position update too
      if (state.strictAuditor) runStrictEvidencePoll(false, "strict", true);

      const s = t();
      const observedWord = normalizeWordCoord(e.observed?.[0]?.word || e.observed?.[0]);

      if (observedWord && observedWord.surah !== state.surah) {
        prefetchSurah(observedWord.surah);
      }

      if (e.state === "locked" && observedWord) {
        if (!state.firstLockedWord) {
          state.firstLockedWord = observedWord;
          logEvent(`Tilawa tracker locked at ${observedWord.surah}:${observedWord.ayah}:${observedWord.word}`);
        }
        trackerState.textContent = s.locked;
        if (observedWord.surah !== state.surah) {
          state.pendingWord = observedWord;
          void loadSurah(observedWord.surah, observedWord.ayah, true);
        } else {
          highlightWord(observedWord.surah, observedWord.ayah, observedWord.word, false);
        }
        return;
      }

      // If strict forced aligner isn't active (Free mode), fall back to Tilawa's acquiring/ambiguous status
      if (!state.strictAuditor) {
        if (e.state === "acquiring" || e.state === "ambiguous") {
          const surahCand = pickDeclaredSurahCandidate(e);
          if (surahCand) {
            trackerState.textContent = s.locked;
            highlightWord(surahCand.surah, surahCand.ayah, surahCand.word, false);
          } else {
            trackerState.textContent = e.state === "ambiguous" ? s.ambiguous : s.acquiring;
          }
        } else if (e.state === "lost") {
          trackerState.textContent = s.lost;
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
  const prevRange = state.activeSessionRange;
  const wasDrill = state.isSingleAyahDrill;

  state.sessionEpoch += 1;
  state.listening = false;
  stopLiveEvidenceTimer();
  stopAudioSyncLoop();
  stopFallbackStreamMeter();

  const mic = state.mic;
  state.mic = null;
  if (mic) {
    try { await mic.stop(); } catch (err: any) { logEvent(`mic.stop note: ${err?.message || err}`); }
  }

  const session = state.session;
  if (session) {
    try { await session.end(); } catch (err: any) { logEvent(`session.end note: ${err?.message || err}`); }

    // Run FINAL strict audit on session.evidence() AFTER session.end() (which re-decodes gaps & final words!)
    if (wasListening && state.strictAuditor) {
      runStrictEvidencePoll(true, "strict", false);
    }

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
    state.session = null;
  }
  state.strictAuditor = null;

  if (state.wakeLock) {
    try { await state.wakeLock.release(); } catch {}
    state.wakeLock = null;
  }

  // Finalize clean 16 kHz WAV Blob for crystal-clear "Hear Myself" playback!
  if (wasListening && state.recordedMicSamples > 4000) {
    const encoded = encodePcm16kToWavBlob(state.recordedMicChunks);
    if (state.lastTakeUrl) URL.revokeObjectURL(state.lastTakeUrl);
    state.lastTakeUrl = URL.createObjectURL(encoded.blob);
    logEvent(`Saved user voice take (${(encoded.pcm16k.length / 16000).toFixed(1)}s @ 16kHz via ${state.audioTapSource})`);
  }
  state.recordedMicChunks = [];
  state.recordedMicSamples = 0;

  state.suspectedById.clear();
  document.querySelectorAll(".qword.warn-suspected, .qword.preview, .qword.start-cue").forEach((el) =>
    el.classList.remove("warn-suspected", "preview", "start-cue")
  );
  reciteBtn.classList.remove("listening");

  if (disposeEngineOnFault) {
    await disposeTilawaEngine();
  }

  let mastered = false;
  if (wasListening && wasDrill && prevRange && state.wordsTrackedCount > 0 && totalMistakeCount() === 0) {
    removeWeakAyah(prevRange.surah, prevRange.fromAyah);
    recordMasteredAyah();
    mastered = true;
    logEvent(`Mastered Surah ${prevRange.surah}:${prevRange.fromAyah}!`);
  }
  state.isSingleAyahDrill = false;

  applyLang();

  if (showSummaryAfterMic && wasListening && (state.wordsTrackedCount > 0 || totalMistakeCount() > 0 || mastered)) {
    openCorrectionsDrawer(true, mastered);
  }
}

function buildSessionPolicy(): any {
  const sens = SENSITIVITY_MAP[state.sensitivity];
  return {
    pronunciation: pronunciationToggle.checked,
    confirm: { after: "next-word" },
    minConfidence: sens.minConfidence,
    countSelfCorrections: sens.countSelfCorrections
  };
}

function createStrictAuditorForRange(range: { surah: number; fromAyah: number; toAyah: number }): StrictPassageAuditor | null {
  if (state.ayahs.length === 0) return null;
  const plainAyahs = state.ayahs.map((a) => ({
    numberInSurah: a.numberInSurah,
    plainWords: a.words.map((w) => stripTags(w.html))
  }));
  const { words, source } = buildPassageRefWords(range.surah, range.fromAyah, range.toAyah, plainAyahs, state.officialRef);
  if (words.length === 0) return null;
  const allowBasmalaStrip = range.surah !== 1 && range.surah !== 9 && range.fromAyah === 1;
  const auditor = new StrictPassageAuditor(words, source, allowBasmalaStrip, state.sensitivity);
  logEvent(`StrictAuditor (${source}): ${auditor.describeFirstWords()}`);
  return auditor;
}

function createConfiguredSession(tilawa: any, useDeclaredSurah: boolean) {
  const policy = buildSessionPolicy();
  if (useDeclaredSurah) {
    const meta = state.surahs.find((s) => s.number === state.surah);
    const maxAyah = meta?.numberOfAyahs || 7;
    const fromAyah = Math.max(1, Math.min(maxAyah, Number(fromAyahInput.value) || 1));
    const toAyah = Math.max(fromAyah, Math.min(maxAyah, Number(toAyahInput.value) || maxAyah));
    state.activeSessionRange = { surah: state.surah, fromAyah, toAyah };
    state.strictAuditor = createStrictAuditorForRange(state.activeSessionRange);
    logEvent(`Session: Declared Surah ${state.surah} (${fromAyah}-${toAyah}), pron=${policy.pronunciation}, sens=${state.sensitivity}`);
    return tilawa.startMemorization({ surah: state.surah, fromAyah, toAyah }, policy);
  }
  state.activeSessionRange = null;
  state.strictAuditor = null;
  logEvent(`Session: Free Recitation, pron=${policy.pronunciation}, sens=${state.sensitivity}`);
  return tilawa.startFreeRecitation(policy);
}

// Live Microphone Recitation Start / Stop
reciteBtn.addEventListener("click", async () => {
  if (state.busy) return;
  setButtonsBusy(true);

  try {
    if (state.listening) {
      await stopAllSessions(false, true);
      await new Promise((r) => setTimeout(r, 200));
      return;
    }

    cdnAudioEl.pause();
    localAudioEl.pause();
    myTakeAudioEl.pause();
    if (state.scanningAudio || state.audioSyncActive) {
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
    state.recordedMicChunks = [];
    state.recordedMicSamples = 0;
    state.wordsTrackedCount = 0;
    state.lastEvidenceCount = 0;
    state.firstLockedWord = null;
    state.lastHighlightedKey = "";
    state.primeOffsetMs = 0;
    updateMistakeCounter();
    document.querySelectorAll(".qword").forEach((el) =>
      el.classList.remove("active", "passed", "preview", "start-cue", "warn-hifz", "warn-tajweed", "warn-possible", "warn-suspected")
    );

    const useDeclared = state.mode === "surah";

    const startAttempt = async (engine: any, prep: any) => {
      const epoch = ++state.sessionEpoch;
      const session = createConfiguredSession(engine, useDeclared);
      const unsub = session.subscribe((e: any) => handleLiveEngineEvent(e, epoch));
      state.session = session;
      state.unsubscribe = typeof unsub === "function" ? unsub : null;

      if (useDeclared && state.activeSessionRange && state.activeSessionRange.fromAyah > 1) {
        trackerState.textContent = t().primingStatus;
        state.primeOffsetMs = await prePrimeSameSurahOnly(session, state.activeSessionRange.surah, state.activeSessionRange.fromAyah);
      }

      attachPassiveAudioTap(session, epoch);

      const listenOpts: any = {
        onError: (err: any) => {
          logEvent(`Mic inference error: ${err?.message || err}`);
          showStatus(`Engine alert: ${err?.message || err}`, true, false, true);
        }
      };
      if (prep) listenOpts.prepared = prep;

      state.listening = true;
      const mic = await engine.listen(session, listenOpts);
      state.mic = mic;
      if (prep?.stream && state.audioTapSource === "none") startFallbackStreamMeter(prep.stream);

      // Real-Time 160ms Forced-Alignment Polling Loop (instant Word-1 tracking & live lam-tara detection!)
      stopLiveEvidenceTimer();
      if (state.strictAuditor) {
        liveEvidenceTimer = window.setInterval(() => {
          if (state.listening && epoch === state.sessionEpoch) {
            runStrictEvidencePoll(false, "strict", true);
          }
        }, 160);
      }
    };

    try {
      await startAttempt(tilawa, prepared);
    } catch (firstErr: any) {
      state.listening = false;
      stopLiveEvidenceTimer();
      prepared?.release?.();
      if (firstErr?.reason === "denied" || firstErr?.reason === "insecure-context") throw firstErr;
      logEvent(`First mic start failed (${firstErr?.message || firstErr}), recovering engine...`);
      await stopAllSessions(true);
      await new Promise((r) => setTimeout(r, 250));
      tilawa = await ensureTilawa();
      await startAttempt(tilawa, null);
    }

    if (useDeclared && state.activeSessionRange) {
      const startKey = `${state.activeSessionRange.surah}:${state.activeSessionRange.fromAyah}:1`;
      const startEl = document.querySelector(`[data-w="${startKey}"]`);
      if (startEl) {
        startEl.classList.add("start-cue");
        startEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }

    reciteBtn.classList.add("listening");
    trackerState.textContent = t().reciteFromStart;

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
// UPLOADED AUDIO: 16x LOOKAHEAD SCAN + STRICT PHONEME AUDIT + 0ms SYNC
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
  state.floatingSource = "local";
  updateFloatingPlayerUI();

  let frameCount = 0;
  const tick = () => {
    if (!state.audioSyncActive) return;
    frameCount++;
    if (frameCount % 15 === 0 && state.floatingSource === "local") updateFloatingPlayerUI();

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
  cdnAudioEl.pause();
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
  state.floatingSource = "local";
  updateFloatingPlayerUI();
});

localAudioEl.addEventListener("play", () => {
  cdnAudioEl.pause();
  state.floatingSource = "local";
  updateFloatingPlayerUI();
});
localAudioEl.addEventListener("pause", () => updateFloatingPlayerUI());
localAudioEl.addEventListener("timeupdate", () => {
  if (state.loopA !== null && state.loopB !== null && state.loopB > state.loopA) {
    if (localAudioEl.currentTime >= state.loopB) {
      localAudioEl.currentTime = state.loopA;
    }
  }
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
  updateFloatingPlayerUI();
});
$("loopABtn").addEventListener("click", () => {
  state.loopA = localAudioEl.currentTime;
  $("loopABtn").classList.add("active");
  updateFloatingPlayerUI();
});
$("loopBBtn").addEventListener("click", () => {
  state.loopB = localAudioEl.currentTime;
  $("loopBBtn").classList.add("active");
  updateFloatingPlayerUI();
});
$("loopClearBtn").addEventListener("click", () => {
  state.loopA = null;
  state.loopB = null;
  $("loopABtn").classList.remove("active");
  $("loopBBtn").classList.remove("active");
  updateFloatingPlayerUI();
});

stopScanBtn.addEventListener("click", async () => {
  localAudioEl.pause();
  await stopAllSessions();
});

scanPlayAudioBtn.addEventListener("click", async () => {
  if (state.busy || !state.localFile) return;
  setButtonsBusy(true);

  try {
    cdnAudioEl.pause();
    if (state.listening || state.scanningAudio) await stopAllSessions();

    hideStatus();
    liveToast.classList.add("hidden");
    scanProgressWrap.classList.remove("hidden");
    scanProgressText.textContent = t().decodingAudio;
    scanProgressFill.style.width = "5%";
    scanMistakeCount.textContent = "";

    const tilawa = await ensureTilawa();
    const { pcm16k, durationSec } = await decodeTo16kMono(state.localFile);
    logEvent(`Decoded uploaded audio: ${durationSec.toFixed(1)}s`);

    state.mistakesByKey.clear();
    state.suspectedById.clear();
    state.audioTimeline = [];
    state.audioScanDurationMs = durationSec * 1000;
    state.audioScannedMs = 0;
    state.lastEvidenceCount = 0;
    state.lastHighlightedKey = "";
    state.lastToastAudioIdx = -1;
    updateMistakeCounter();
    document.querySelectorAll(".qword").forEach((el) =>
      el.classList.remove("active", "passed", "preview", "start-cue", "warn-hifz", "warn-tajweed", "warn-possible", "warn-suspected")
    );

    const epoch = ++state.sessionEpoch;
    const useDeclared = audioMatchSurahToggle.checked;
    const session = createConfiguredSession(tilawa, useDeclared);
    state.session = session;
    state.scanningAudio = true;
    stopScanBtn.classList.remove("hidden");
    scanProgressText.textContent = t().scanningAudio;

    let primeMs = 0;
    const recordScanEvent = (e: any) => {
      if (epoch !== state.sessionEpoch || state.isPriming) return;
      if (e.type === "capabilities") {
        state.capabilities = e;
        return;
      }
      if (e.type === "position") {
        const w =
          e.state === "locked"
            ? normalizeWordCoord(e.observed?.[0]?.word || e.observed?.[0])
            : useDeclared
              ? pickDeclaredSurahCandidate(e)
              : null;
        if (w) {
          prefetchSurah(w.surah);
          const rawMs = typeof e.timeMs === "number" ? e.timeMs : state.audioScannedMs + primeMs;
          const timeMs = Math.max(0, rawMs - primeMs);
          const prev = state.audioTimeline[state.audioTimeline.length - 1];
          if (!prev || prev.word.surah !== w.surah || prev.word.ayah !== w.ayah || prev.word.word !== w.word) {
            state.audioTimeline.push({ timeMs, word: w });
          }
        }
      } else if (e.type === "checker") {
        const evCopy = { ...e };
        if (typeof evCopy.timeMs === "number") evCopy.timeMs = Math.max(0, evCopy.timeMs - primeMs);
        handleCheckerEvent(evCopy, "audio", false);
        scanMistakeCount.textContent = `${t().correctionsLabel} ${totalMistakeCount()}`;
      }
    };

    const unsub = session.subscribe(recordScanEvent);
    state.unsubscribe = typeof unsub === "function" ? unsub : null;

    if (useDeclared && state.activeSessionRange && state.activeSessionRange.fromAyah > 1) {
      primeMs = await prePrimeSameSurahOnly(session, state.activeSessionRange.surah, state.activeSessionRange.fromAyah);
      state.primeOffsetMs = primeMs;
    }

    setButtonsBusy(false);

    const CHUNK = 4800; // 300ms @ 16kHz
    let playbackStarted = false;
    const totalSamples = pcm16k.length;

    for (let i = 0; i < totalSamples; i += CHUNK) {
      if (epoch !== state.sessionEpoch || !state.scanningAudio) break;
      const slice = pcm16k.subarray(i, Math.min(i + CHUNK, totalSamples));
      await session.pushAudio(slice, 16000);
      state.audioScannedMs = ((i + slice.length) / 16000) * 1000;

      // Also feed strict auditor incrementally during audio scan so Word 1 timestamps appear immediately!
      if (useDeclared && state.strictAuditor) {
        const rawEv = typeof session.evidence === "function" ? session.evidence() : [];
        let heard = extractHeardPhonemes(rawEv);
        if (primeMs > 0) heard = heard.filter((h) => h.startMs >= primeMs - 80);
        const res = state.strictAuditor.update(heard, false);
        if (res.currentWord) {
          const prev = state.audioTimeline[state.audioTimeline.length - 1];
          if (
            !prev ||
            prev.word.surah !== res.currentWord.surah ||
            prev.word.ayah !== res.currentWord.ayah ||
            prev.word.word !== res.currentWord.word
          ) {
            state.audioTimeline.push({ timeMs: Math.max(0, state.audioScannedMs - 250), word: res.currentWord });
          }
        }
        for (const m of res.newMistakes) {
          recordMistakeEvent(
            {
              type: "checker",
              state: "confirmed",
              errorClass: m.errorClass,
              confidence: m.confidence,
              location: { surah: m.surah, ayah: m.ayah, word: m.word },
              expected: m.expected,
              observed: m.observed,
              timeMs: typeof m.timeMs === "number" ? Math.max(0, m.timeMs - primeMs) : undefined
            },
            "audio",
            m.confidence >= 0.72 ? "confirmed" : "possible",
            false
          );
          scanMistakeCount.textContent = `${t().correctionsLabel} ${totalMistakeCount()}`;
        }
      }

      const pct = Math.min(100, Math.round((state.audioScannedMs / Math.max(1, state.audioScanDurationMs)) * 100));
      scanProgressFill.style.width = `${pct}%`;

      if (!playbackStarted && (state.audioScannedMs >= 2600 || i + CHUNK >= totalSamples)) {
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
        if (useDeclared && state.strictAuditor) {
          runStrictEvidencePoll(true, "audio", false);
        }
        const finalMistakes = typeof session.mistakes === "function" ? session.mistakes() : [];
        if (Array.isArray(finalMistakes)) {
          for (const m of finalMistakes) {
            const evCopy = { ...m };
            if (typeof evCopy.timeMs === "number") evCopy.timeMs = Math.max(0, evCopy.timeMs - primeMs);
            const lvl = m?.state === "resolved" ? "resolved" : "confirmed";
            recordMistakeEvent(evCopy, "audio", lvl, false);
          }
        }
      } catch {}
      try { state.unsubscribe?.(); } catch {}
      state.unsubscribe = null;
      try { session.dispose(); } catch {}
      state.session = null;
      state.strictAuditor = null;
      state.scanningAudio = false;
      stopScanBtn.classList.add("hidden");
      scanProgressFill.style.width = "100%";
      scanProgressText.textContent = t().scanComplete;
      scanMistakeCount.textContent = `${t().correctionsLabel} ${totalMistakeCount()}`;
      logEvent(`Audio scan complete: ${state.audioTimeline.length} timestamps, ${totalMistakeCount()} mistakes`);
      if (totalMistakeCount() > 0) openCorrectionsDrawer(true);
    }
  } catch (err: any) {
    await stopAllSessions(true);
    logEvent(`Audio scan error: ${err?.message || err}`);
    showStatus(`Error: ${err?.message || err}`, true, false, true);
    setButtonsBusy(false);
  }
});

// =========================================================================
// UI EVENTS & LEARNING STUDIO HANDLERS
// =========================================================================

$("playQariSurahBtn").addEventListener("click", () => {
  if (state.ayahs.length === 0) return;
  const fromAyah = Math.max(1, Number(fromAyahInput.value) || 1);
  const toAyah = Math.max(fromAyah, Math.min(state.ayahs.length, Number(toAyahInput.value) || state.ayahs.length));
  state.qariRepeatTarget = Number(qariRepeatSelect.value);
  state.qariRepeatDone = 0;
  playQariAyahByIndex(fromAyah - 1, toAyah - 1);
});

qariRepeatSelect.addEventListener("change", () => {
  state.qariRepeatTarget = Number(qariRepeatSelect.value);
  state.qariRepeatDone = 0;
  updateFloatingPlayerUI();
});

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
    const ga = Number(marker.dataset.ga);
    const idx = state.ayahs.findIndex((a) => a.number === ga);
    if (idx >= 0) {
      state.qariRepeatDone = 0;
      playQariAyahByIndex(idx, state.ayahs.length - 1);
    } else {
      playSingleGlobalAyah(ga);
    }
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

$("coachListenBtn").addEventListener("click", () => playSingleGlobalAyah(state.activeCoachGlobalAyah, 1.0));
$("coachListenSlowBtn").addEventListener("click", () => playSingleGlobalAyah(state.activeCoachGlobalAyah, 0.8));
$("coachHearMyselfBtn").addEventListener("click", () => {
  const recs = state.mistakesByKey.get(state.activeCoachKey) || [];
  const micRec = recs.find((r) => r.source === "mic" || r.source === "strict");
  playMyVoiceClip(micRec?.timeMs);
});
$("coachJumpAudioBtn").addEventListener("click", () => {
  const recs = state.mistakesByKey.get(state.activeCoachKey) || [];
  const audioRec = recs.find((r) => r.source === "audio" && typeof r.timeMs === "number");
  if (audioRec && localAudioEl.src) {
    coachDrawer.classList.add("hidden");
    state.floatingSource = "local";
    localAudioEl.currentTime = Math.max(0, audioRec.timeMs! / 1000 - 1.5);
    if (!state.audioSyncActive && state.audioTimeline.length > 0) startAudioTimelineSyncLoop();
    localAudioEl.play().catch(() => {});
    updateFloatingPlayerUI();
  }
});
$("coachFixMistakeBtn").addEventListener("click", () => {
  openFixAndMasterStudio(state.activeCoachSurah, state.activeCoachAyah);
});
$("coachClose").addEventListener("click", () => coachDrawer.classList.add("hidden"));

$("drillCloseBtn").addEventListener("click", () => drillModal.classList.add("hidden"));
drillModal.addEventListener("click", (ev) => {
  if (ev.target === drillModal) drillModal.classList.add("hidden");
});
$("drillHearMeBtn").addEventListener("click", () => {
  const ayahRec = allRecordedMistakes().find(
    (m) => m.key.startsWith(`${state.activeCoachSurah}:${state.activeCoachAyah}:`) && typeof m.timeMs === "number"
  );
  playMyVoiceClip(ayahRec?.timeMs);
});
$("drillHearQariBtn").addEventListener("click", () => playSingleGlobalAyah(state.activeCoachGlobalAyah, 1.0));
$("drillHearSlowBtn").addEventListener("click", () => playSingleGlobalAyah(state.activeCoachGlobalAyah, 0.8));

async function startSingleAyahDrill(surahNum: number, ayahNum: number) {
  drillModal.classList.add("hidden");
  coachDrawer.classList.add("hidden");
  listDrawer.classList.add("hidden");
  if (state.listening || state.scanningAudio) await stopAllSessions();
  state.mode = "surah";
  state.isSingleAyahDrill = true;
  localStorage.setItem("tilawa_app_mode", "surah");
  applyModeUI();
  await loadSurah(surahNum, ayahNum, true);
  syncAyahRangeInputs(ayahNum, ayahNum);
  reciteBtn.click();
}

$("drillStartReciteBtn").addEventListener("click", () => {
  void startSingleAyahDrill(state.activeCoachSurah, state.activeCoachAyah);
});

$("listCloseBtn").addEventListener("click", () => listDrawer.classList.add("hidden"));
reviewBtn.addEventListener("click", () => openReviewDrawer());
mistakeCounterBtn.addEventListener("click", () => openCorrectionsDrawer(false));
hearLastTakeBtn.addEventListener("click", () => playMyVoiceClip(undefined));

$("listDrawerBody").addEventListener("click", async (ev) => {
  const target = ev.target as HTMLElement;
  const myMsBtn = target.closest("[data-my-ms]") as HTMLElement | null;
  if (myMsBtn?.dataset.myMs) {
    playMyVoiceClip(Number(myMsBtn.dataset.myMs));
    return;
  }
  const audioMsBtn = target.closest("[data-audio-ms]") as HTMLElement | null;
  if (audioMsBtn?.dataset.audioMs && localAudioEl.src) {
    const ms = Number(audioMsBtn.dataset.audioMs);
    listDrawer.classList.add("hidden");
    state.floatingSource = "local";
    localAudioEl.currentTime = Math.max(0, ms / 1000 - 1.5);
    if (!state.audioSyncActive && state.audioTimeline.length > 0) startAudioTimelineSyncLoop();
    localAudioEl.play().catch(() => {});
    updateFloatingPlayerUI();
    return;
  }
  const fixBtn = target.closest("[data-fix-surah]") as HTMLElement | null;
  if (fixBtn) {
    const s = Number(fixBtn.dataset.fixSurah);
    const a = Number(fixBtn.dataset.fixAyah);
    if (s !== state.surah) await loadSurah(s, a, true);
    openFixAndMasterStudio(s, a);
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

// Diagnostics & Recovery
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
    state.primePcmCache.clear();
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
    void stopAllSessions(false, false);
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
reciterSelect.addEventListener("change", () => {
  state.reciter = reciterSelect.value;
  fpReciterSelect.value = state.reciter;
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
