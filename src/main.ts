import "./style.css";
import { createTilawa } from "@tilawa/core/web";
import { I18N, type Lang } from "./i18n";
import { TAJWEED_RULES, buildTajweedWordsHtml } from "./tajweed";
import { explainMistake } from "./coaching";
import { getWeakAyahs, recordWeakAyah } from "./storage";

interface AyahData {
  number: number;
  numberInSurah: number;
  wordsHtml: string[];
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
  fontSize: Number(localStorage.getItem("tilawa_font")) || 30,
  dark: localStorage.getItem("tilawa_dark") === "1",
  surahs: [] as SurahMeta[],
  ayahs: [] as AyahData[],
  tilawa: null as any,
  session: null as any,
  mic: null as any,
  wakeLock: null as any,
  listening: false,
  followingLocalAudio: false,
  mistakesByKey: new Map<string, any>(),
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
const hifzToggle = $<HTMLInputElement>("hifzToggle");
const reciteBtn = $<HTMLButtonElement>("reciteBtn");
const reciteBtnText = $<HTMLElement>("reciteBtnText");
const trackerState = $<HTMLElement>("trackerState");
const mistakeCounter = $<HTMLElement>("mistakeCounter");
const statusBar = $<HTMLElement>("statusBar");
const statusText = $<HTMLElement>("statusText");
const progressFill = $<HTMLElement>("progressFill");
const coachDrawer = $<HTMLElement>("coachDrawer");
const cdnAudioEl = $<HTMLAudioElement>("cdnAudioEl");
const localAudioEl = $<HTMLAudioElement>("localAudioEl");
const localAudioInput = $<HTMLInputElement>("localAudioInput");
const localAudioControls = $<HTMLElement>("localAudioControls");
const localAudioName = $<HTMLElement>("localAudioName");
const autoFollowAudioBtn = $<HTMLButtonElement>("autoFollowAudioBtn");
const reviewBtn = $<HTMLButtonElement>("reviewBtn");

let audioCtxForLocal: AudioContext | null = null;
let localMediaSource: MediaElementAudioSourceNode | null = null;
let localProcessor: ScriptProcessorNode | null = null;
let localObjectUrl: string | null = null;

function t() {
  return I18N[state.lang];
}

function applyLang() {
  const s = t();
  document.documentElement.dir = s.dir;
  $("brandTitle").textContent = s.brand;
  $("lblTajweedColors").textContent = s.tajweedColors;
  $("lblPronMode").textContent = s.pronMode;
  $("lblHifzMode").textContent = s.hifzMode;
  $("lblOwnAudio").textContent = s.ownAudio;
  $("lblPickAudio").textContent = s.pickAudio;
  $("lblAutoFollow").textContent = state.followingLocalAudio ? s.autoFollowOn : s.autoFollow;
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
  box.innerHTML = Object.entries(TAJWEED_RULES)
    .map(
      ([k, r]) =>
        `<span class="legend-item" data-tj="${k}"><span class="swatch" style="background:${r.color}"></span>${r.title[state.lang]}</span>`
    )
    .join("");
}

function updateMistakeCounter() {
  const count = state.mistakesByKey.size;
  mistakeCounter.textContent = count > 0 ? `${t().mistakesLabel} ${count}` : "";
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

async function loadSurah(surahNum: number, scrollToAyah?: number) {
  state.surah = surahNum;
  localStorage.setItem("tilawa_surah", String(surahNum));
  surahSelect.value = String(surahNum);
  mushaf.innerHTML = `<div class="loading-box">${t().loadingSurah}</div>`;

  const url = `https://api.alquran.cloud/v1/surah/${surahNum}/editions/quran-uthmani,quran-tajweed`;
  const res = await fetch(url);
  const json = await res.json();
  const uthmaniAyahs = json.data[0].ayahs;
  const tajweedAyahs = json.data[1].ayahs;

  state.ayahs = uthmaniAyahs.map((u: any, i: number) => ({
    number: u.number,
    numberInSurah: u.numberInSurah,
    wordsHtml: buildTajweedWordsHtml(u.text, tajweedAyahs[i].text, surahNum !== 1 && surahNum !== 9 && u.numberInSurah === 1)
  }));

  renderMushaf();
  if (scrollToAyah) {
    const el = document.querySelector(`[data-ayah-marker="${surahNum}:${scrollToAyah}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function renderMushaf() {
  const showBasmala = state.surah !== 1 && state.surah !== 9;
  let html = showBasmala ? `<div class="bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>` : "";

  for (const a of state.ayahs) {
    html += `<span class="ayah-block">`;
    a.wordsHtml.forEach((wHtml, idx) => {
      const key = `${state.surah}:${a.numberInSurah}:${idx + 1}`;
      html += `<span class="qword" data-w="${key}" data-ga="${a.number}">${wHtml}</span> `;
    });
    html += `<span class="ayah-num" data-ayah-marker="${state.surah}:${a.numberInSurah}" data-ga="${a.number}" title="${t().listenAyah}">${a.numberInSurah}</span></span> `;
  }
  mushaf.innerHTML = html;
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

function showCoach(title: string, badge: string, tip: string, globalAyah: number, maddSummary?: string) {
  state.activeCoachGlobalAyah = globalAyah;
  $("coachTitle").textContent = title;
  $("coachBadge").textContent = badge;
  $("coachTip").textContent = tip;
  const bar = $("coachMaddBar");
  if (maddSummary) {
    bar.textContent = maddSummary;
    bar.classList.remove("hidden");
  } else {
    bar.classList.add("hidden");
  }
  coachDrawer.classList.remove("hidden");
}

async function ensureTilawa() {
  if (state.tilawa) return state.tilawa;
  statusBar.classList.remove("hidden");
  statusText.textContent = t().downloading;
  progressFill.style.width = "5%";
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

async function handleEngineEvent(e: any) {
  if (e.type === "position") {
    const s = t();
    if (e.state === "acquiring") trackerState.textContent = s.acquiring;
    else if (e.state === "ambiguous") trackerState.textContent = s.ambiguous;
    else if (e.state === "lost") trackerState.textContent = s.lost;
    else if (e.state === "locked" && e.observed?.[0]?.word) {
      trackerState.textContent = s.locked;
      const w = e.observed[0].word as { surah: number; ayah: number; word: number };
      if (w.surah !== state.surah) {
        await loadSurah(w.surah, w.ayah);
      }
      const key = `${w.surah}:${w.ayah}:${w.word}`;
      const el = document.querySelector(`[data-w="${key}"]`);
      if (el) {
        document.querySelectorAll(".qword.active").forEach((prev) => {
          prev.classList.remove("active");
          prev.classList.add("passed");
        });
        el.classList.add("active");
        el.scrollIntoView({ behavior: "smooth", block: "center" });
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

    const session = tilawa.startFreeRecitation({
      pronunciation: pronunciationToggle.checked,
      confirm: { after: "next-word" }
    });
    session.subscribe((e: any) => void handleEngineEvent(e));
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
  state.loopA = null;
  state.loopB = null;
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
      localMediaSource.connect(audioCtxForLocal.destination);
    }
    if (audioCtxForLocal.state === "suspended") await audioCtxForLocal.resume();

    const session = tilawa.startFreeRecitation({ pronunciation: false });
    session.subscribe((e: any) => void handleEngineEvent(e));

    localProcessor = audioCtxForLocal.createScriptProcessor(4096, 1, 1);
    localProcessor.onaudioprocess = (ev) => {
      if (localAudioEl.paused || !state.session) return;
      const input = ev.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input.length);
      copy.set(input);
      state.session.pushAudio(copy, audioCtxForLocal!.sampleRate).catch(() => {});
    };
    localMediaSource!.connect(localProcessor);
    localProcessor.connect(audioCtxForLocal.destination);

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

mushaf.addEventListener("click", (ev) => {
  const target = ev.target as HTMLElement;

  const marker = target.closest(".ayah-num") as HTMLElement | null;
  if (marker?.dataset.ga) {
    playCdnAyah(Number(marker.dataset.ga), marker);
    return;
  }

  const wordEl = target.closest(".qword") as HTMLElement | null;
  if (!wordEl) return;
  const key = wordEl.dataset.w!;
  const ga = Number(wordEl.dataset.ga || 1);

  if (state.mistakesByKey.has(key)) {
    const m = explainMistake(state.mistakesByKey.get(key), state.lang);
    showCoach(m.title, m.badge, m.tip, ga, m.maddSummary);
    return;
  }

  const tjSpan = target.closest("[data-tj]") as HTMLElement | null;
  if (tjSpan?.dataset.tj && TAJWEED_RULES[tjSpan.dataset.tj]) {
    const r = TAJWEED_RULES[tjSpan.dataset.tj];
    showCoach(r.title[state.lang], t().tajweedColors, r.tip[state.lang], ga);
    return;
  }

  playCdnAyah(ga, document.querySelector(`.ayah-num[data-ga="${ga}"]`));
});

$("coachListenBtn").addEventListener("click", () => playCdnAyah(state.activeCoachGlobalAyah));
$("coachClose").addEventListener("click", () => coachDrawer.classList.add("hidden"));
$("coachDismissBtn").addEventListener("click", () => coachDrawer.classList.add("hidden"));

reviewBtn.addEventListener("click", () => {
  const weak = getWeakAyahs();
  if (weak.length > 0) void loadSurah(weak[0].surah, weak[0].ayah);
});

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
