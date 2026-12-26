import { loadReferenceIndex } from "@tilawa/core";

export interface HeardPhoneme {
  token: string;
  raw: string;
  conf: number;
  startMs: number;
  endMs: number;
}

export interface RefWordTokens {
  surah: number;
  ayah: number;
  word: number;
  key: string;
  isAyahEnd: boolean;
  tokens: string[];
}

export interface StrictAuditMistake {
  key: string;
  surah: number;
  ayah: number;
  word: number;
  errorClass: string;
  confidence: number;
  expected: string;
  observed: string;
  timeMs?: number;
  detail?: string;
}

export interface StrictUpdateResult {
  currentWord: { surah: number; ayah: number; word: number } | null;
  newMistakes: StrictAuditMistake[];
  heardTailRaw: string;
  basmalaPending: boolean;
  totalHeard: number;
}

const VOWELS = new Set(["a", "i", "u", "ā", "ī", "ū"]);
const SHORT_VOWELS = new Set(["a", "i", "u"]);

const CONFUSABLE_PAIRS: Array<[string, string, string]> = [
  ["ح", "ه", "consonant_h_ha"],
  ["ع", "ء", "consonant_ain_hamza"],
  ["ص", "س", "consonant_sad_sin"],
  ["ض", "د", "consonant_dad_dal"],
  ["ط", "ت", "consonant_ta_ta"],
  ["ق", "ك", "consonant_qaf_kaf"],
  ["ذ", "ز", "consonant_dhal_zay"],
  ["ث", "س", "consonant_tha_sin"],
  ["ظ", "ذ", "consonant_zha_dhal"],
  ["خ", "ح", "consonant_kha_ha"],
  ["ش", "س", "consonant_shin_sin"]
];

const CANON_MAP: Record<string, string> = {
  // Normalize mixed Latin/Arabic consonant symbols into one unified alphabet
  r: "ر", l: "ل", m: "م", n: "ن", b: "ب", t: "ت", d: "د",
  s: "س", z: "ز", f: "ف", k: "ك", q: "ق", h: "ه", w: "و",
  y: "ي", j: "ج", g: "غ", x: "خ", "ħ": "ح", "ḥ": "ح", "ʕ": "ع",
  "ʿ": "ع", "ʔ": "ء", "'": "ء", "ṣ": "ص", "ḍ": "ض", "ṭ": "ط", "ẓ": "ظ",
  "أ": "ء", "إ": "ء", "ؤ": "ء", "ئ": "ء", "ة": "ه",
  "ى": "ā", "ا": "ā", "آ": "ā", "ـٰ": "ā",
  "ں": "ن", "۾": "م",
  "\u064E": "a", "\u0650": "i", "\u064F": "u",
  "aa": "ā", "ii": "ī", "uu": "ū",
  "th": "ث", "dh": "ذ", "sh": "ش", "kh": "خ", "gh": "غ"
};

const SKIP_TOKENS = new Set(["", " ", "|", "<blk>", "<blank>", "<pad>", "<sil>", "sil", "sp", "_", "~", ":", "foreign", "<unk>"]);

export function canonicalizeToken(raw: string): string | null {
  const s = String(raw || "").trim();
  if (!s || SKIP_TOKENS.has(s.toLowerCase())) return null;
  if (s in CANON_MAP) return CANON_MAP[s];
  // Handle single-char Arabic letters and vowels directly
  if (s.length === 1) {
    if (VOWELS.has(s)) return s;
    if (s >= "\u0621" && s <= "\u064A") return s;
  }
  return null;
}

function pairClass(e: string, h: string): string | null {
  for (const [a, b, cls] of CONFUSABLE_PAIRS) {
    if ((e === a && h === b) || (e === b && h === a)) return cls;
  }
  return null;
}

function subCost(e: string, h: string): number {
  if (e === h) return 0;
  // Same vowel quality short <-> long (madd head grades duration separately)
  if (
    (e === "a" && h === "ā") || (e === "ā" && h === "a") ||
    (e === "i" && h === "ī") || (e === "ī" && h === "i") ||
    (e === "u" && h === "ū") || (e === "ū" && h === "u")
  ) {
    return 3;
  }
  if (SHORT_VOWELS.has(e) && SHORT_VOWELS.has(h)) return 6;
  if (VOWELS.has(e) && VOWELS.has(h)) return 7;
  if (pairClass(e, h)) return 6;
  if (VOWELS.has(e) !== VOWELS.has(h)) return 14;
  return 10;
}

/**
 * Deterministic Hafs Uthmani word -> canonical phoneme sequence fallback.
 * Used if ref-v6-45.json is unavailable or uses an unrecognized packed schema.
 */
const SUN_LETTERS = new Set(["ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن"]);

export function phonemizeUthmaniWord(plainArabic: string, isFirstWordOfAyah: boolean): string[] {
  const w = plainArabic
    .replace(/[\u06D6-\u06ED\u0640]/g, "") // strip waqf marks & tatweel
    .trim();
  const out: string[] = [];
  const chars = Array.from(w);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1] || "";

    // Combining diacritics
    if (ch === "\u064E") { out.push("a"); continue; }
    if (ch === "\u0650") { out.push("i"); continue; }
    if (ch === "\u064F") { out.push("u"); continue; }
    if (ch === "\u064B") { out.push("a", "ن"); continue; }
    if (ch === "\u064D") { out.push("i", "ن"); continue; }
    if (ch === "\u064C") { out.push("u", "ن"); continue; }
    if (ch === "\u0670") {
      if (out[out.length - 1] === "a") out[out.length - 1] = "ā";
      else out.push("ā");
      continue;
    }
    if (ch === "\u0651") {
      // Shadda doubles the previous consonant
      const prev = out[out.length - 1];
      if (prev && !VOWELS.has(prev)) out.push(prev);
      continue;
    }
    if (ch === "\u0652" || ch === "\u0653" || ch === "\u0654" || ch === "\u0655") continue;

    // Hamzat al-wasl (ٱ)
    if (ch === "ٱ") {
      if (isFirstWordOfAyah && i === 0) out.push("ء", "a");
      continue;
    }

    // Silent Laam Shamsiyyah before sun letter with shadda
    if (ch === "ل" && i <= 2 && SUN_LETTERS.has(next) && chars[i + 2] === "\u0651") {
      continue;
    }

    // Alif after fatha -> long ā
    if (ch === "ا" || ch === "ى") {
      if (i === 0 && isFirstWordOfAyah) {
        out.push("ء", "a");
      } else if (out[out.length - 1] === "a") {
        out[out.length - 1] = "ā";
      } else if (next !== "\u0652" && i > 0) {
        out.push("ā");
      }
      continue;
    }
    if (ch === "آ") { out.push("ء", "ā"); continue; }

    // Waw / Ya acting as long vowel after damma / kasra when no vowel follows
    const nextIsVowel = ["\u064E", "\u0650", "\u064F", "\u064B", "\u064D", "\u064C", "\u0651"].includes(next);
    if (ch === "و" && out[out.length - 1] === "u" && !nextIsVowel) {
      out[out.length - 1] = "ū";
      continue;
    }
    if (ch === "ي" && out[out.length - 1] === "i" && !nextIsVowel) {
      out[out.length - 1] = "ī";
      continue;
    }

    const mapped = canonicalizeToken(ch);
    if (mapped) out.push(mapped);
  }

  return out;
}

/**
 * Loads Tilawa's official ref-v6-45.json (preferring browser CacheStorage so zero extra network cost).
 */
let cachedRefRaw: any = null;
let cachedRefIndex: any = null;
let cachedRefAttempted = false;

export async function loadOfficialReference(): Promise<{ raw: any; index: any; source: string }> {
  if (cachedRefRaw || cachedRefIndex) {
    return { raw: cachedRefRaw, index: cachedRefIndex, source: cachedRefIndex ? "ref-v6-45-index" : "ref-v6-45-raw" };
  }
  if (cachedRefAttempted) return { raw: null, index: null, source: "uthmani-fallback" };
  cachedRefAttempted = true;

  try {
    let raw: any = null;
    // 1. Check CacheStorage first (createTilawa already cached ref-v6-45.json!)
    if ("caches" in window) {
      const names = await caches.keys();
      for (const name of names) {
        if (name.startsWith("tilawa-lud-shell-")) continue;
        const c = await caches.open(name);
        const reqs = await c.keys();
        const hit = reqs.find((r) => r.url.includes("ref-v6-45.json"));
        if (hit) {
          const res = await c.match(hit);
          if (res?.ok) {
            raw = await res.json();
            break;
          }
        }
      }
    }
    // 2. Fallback direct fetch
    if (!raw) {
      const res = await fetch("https://tilawa.dev/v6/reference/ref-v6-45.json", { cache: "force-cache" });
      if (res.ok) raw = await res.json();
    }
    if (raw) {
      cachedRefRaw = raw;
      try {
        cachedRefIndex = loadReferenceIndex(raw);
      } catch {
        cachedRefIndex = null;
      }
      return { raw: cachedRefRaw, index: cachedRefIndex, source: cachedRefIndex ? "ref-v6-45-index" : "ref-v6-45-raw" };
    }
  } catch {}

  return { raw: null, index: null, source: "uthmani-fallback" };
}

function decodePhonemeField(field: any, vocab?: string[]): string[] {
  if (!field) return [];
  if (typeof field === "string") {
    const parts = field.includes(" ") ? field.split(/\s+/) : Array.from(field);
    return parts.map((p) => canonicalizeToken(p)).filter((x): x is string => Boolean(x));
  }
  if (Array.isArray(field)) {
    const out: string[] = [];
    for (const item of field) {
      if (typeof item === "number" && vocab && vocab[item]) {
        const c = canonicalizeToken(vocab[item]);
        if (c) out.push(c);
      } else if (typeof item === "string") {
        const c = canonicalizeToken(item);
        if (c) out.push(c);
      } else if (item && typeof item === "object") {
        const sym = item.symbol ?? item.token ?? item.p ?? item.phoneme;
        const c = canonicalizeToken(sym);
        if (c) out.push(c);
      }
    }
    return out;
  }
  return [];
}

/**
 * Extracts exact word-level canonical phoneme arrays for a declared passage,
 * using Tilawa's official ref-v6-45 ReferenceIndex first and seamlessly falling back
 * to our Hafs Uthmani phonemizer if needed.
 */
export function buildPassageRefWords(
  surahNum: number,
  fromAyah: number,
  toAyah: number,
  ayahsPlainWords: Array<{ numberInSurah: number; plainWords: string[] }>,
  refObj: { raw: any; index: any }
): { words: RefWordTokens[]; source: string } {
  const officialMap = new Map<string, string[]>();
  const vocab: string[] | undefined =
    refObj.index?.tokens || refObj.index?.alphabet || refObj.raw?.tokens || refObj.raw?.alphabet || refObj.raw?.vocab;

  // Attempt 1: Extract from loadReferenceIndex() unpacked words / ayahs
  const idx = refObj.index;
  if (idx && Array.isArray(idx.words) && idx.words.length > 0) {
    const flatPh = idx.phonemes || idx.tokensFlat || null;
    for (const w of idx.words) {
      const s = Number(w.surah ?? w.s);
      const a = Number(w.ayah ?? w.a);
      const wi = Number(w.word ?? w.w ?? w.index);
      if (s !== surahNum || a < fromAyah || a > toAyah) continue;
      let toks: string[] = [];
      if (w.phonemes || w.p || w.tokens) {
        toks = decodePhonemeField(w.phonemes ?? w.p ?? w.tokens, vocab);
      } else if (flatPh && typeof w.start === "number" && typeof w.end === "number") {
        toks = decodePhonemeField(flatPh.slice(w.start, w.end), vocab);
      }
      if (toks.length > 0) officialMap.set(`${s}:${a}:${wi}`, toks);
    }
  }

  // Attempt 2: Extract from raw ref-v6-45.json ayahs array
  if (officialMap.size === 0 && Array.isArray(refObj.raw?.ayahs)) {
    for (const ay of refObj.raw.ayahs) {
      const s = Number(ay.surah ?? ay.s);
      const a = Number(ay.ayah ?? ay.a);
      if (s !== surahNum || a < fromAyah || a > toAyah) continue;
      const ayPh = ay.phonemes ?? ay.p ?? ay.c;
      const wList = ay.words ?? ay.w;
      if (Array.isArray(wList)) {
        wList.forEach((wItem: any, i: number) => {
          let toks: string[] = [];
          if (typeof wItem === "string" || Array.isArray(wItem)) {
            if (Array.isArray(wItem) && wItem.length === 2 && typeof wItem[0] === "number" && ayPh) {
              toks = decodePhonemeField(ayPh.slice(wItem[0], wItem[1]), vocab);
            } else {
              toks = decodePhonemeField(wItem, vocab);
            }
          } else if (wItem && typeof wItem === "object") {
            if (wItem.phonemes || wItem.p) {
              toks = decodePhonemeField(wItem.phonemes ?? wItem.p, vocab);
            } else if (typeof wItem.start === "number" && typeof wItem.end === "number" && ayPh) {
              toks = decodePhonemeField(ayPh.slice(wItem.start, wItem.end), vocab);
            }
          }
          if (toks.length > 0) officialMap.set(`${s}:${a}:${i + 1}`, toks);
        });
      }
    }
  }

  let usedOfficial = 0;
  const words: RefWordTokens[] = [];
  for (const ay of ayahsPlainWords) {
    if (ay.numberInSurah < fromAyah || ay.numberInSurah > toAyah) continue;
    ay.plainWords.forEach((pw, wi) => {
      const key = `${surahNum}:${ay.numberInSurah}:${wi + 1}`;
      const off = officialMap.get(key);
      if (off && off.length > 0) usedOfficial++;
      const tokens = off && off.length > 0 ? off : phonemizeUthmaniWord(pw, wi === 0);
      words.push({
        surah: surahNum,
        ayah: ay.numberInSurah,
        word: wi + 1,
        key,
        isAyahEnd: wi === ay.plainWords.length - 1,
        tokens
      });
    });
  }

  const source = usedOfficial >= words.length * 0.8 ? "ref-v6-45" : "uthmani-phonemizer";
  return { words, source };
}

/**
 * Extracts a clean, flat, de-duplicated array of HeardPhoneme objects from `session.evidence()`.
 */
export function extractHeardPhonemes(evidenceRes: any): HeardPhoneme[] {
  if (!evidenceRes) return [];
  const chunks = Array.isArray(evidenceRes) ? evidenceRes : [evidenceRes];
  const out: HeardPhoneme[] = [];
  let lastEndFrame = -1;

  for (const chunk of chunks) {
    if (!chunk || typeof chunk !== "object") continue;
    const frameMs = Number(chunk.frameMs ?? chunk.strideMs ?? 40);
    const list = chunk.phonemes ?? chunk.tokens ?? chunk.items;
    if (!Array.isArray(list)) continue;

    for (const p of list) {
      if (typeof p === "string") {
        const tok = canonicalizeToken(p);
        if (tok) out.push({ token: tok, raw: p, conf: 0.8, startMs: out.length * frameMs, endMs: (out.length + 1) * frameMs });
        continue;
      }
      if (!p || typeof p !== "object") continue;
      const rawSym = String(p.symbol ?? p.token ?? p.p ?? p.phoneme ?? p.text ?? "");
      const tok = canonicalizeToken(rawSym);
      if (!tok) continue;

      const startFrame = typeof p.startFrame === "number" ? p.startFrame : typeof p.start === "number" ? p.start : -1;
      const endFrame = typeof p.endFrame === "number" ? p.endFrame : typeof p.end === "number" ? p.end : startFrame;
      // Avoid double-counting overlapping frames if evidence chunks repeat boundary frames
      if (startFrame >= 0 && startFrame < lastEndFrame) continue;
      if (endFrame >= 0) lastEndFrame = endFrame;

      const startMs = typeof p.startMs === "number" ? p.startMs : startFrame >= 0 ? startFrame * frameMs : out.length * frameMs;
      const endMs = typeof p.endMs === "number" ? p.endMs : endFrame >= 0 ? endFrame * frameMs : startMs + frameMs;
      const conf = Number(p.confidence ?? p.conf ?? 0.85);

      out.push({ token: tok, raw: rawSym, conf, startMs, endMs });
    }
  }
  return out;
}

const BASMALA_TOKENS = Array.from("بiسمiللāهiرaحمāنiرaحīم");
const ISTIADHA_TOKENS = Array.from("ءaعūذuبiللāهiمiنaشaيطāنiرaجīم");

function prefixEditRatio(a: string[], b: string[]): number {
  const n = a.length;
  const m = b.length;
  if (n === 0 || m === 0) return 1;
  const dp = new Int32Array(m + 1);
  for (let j = 0; j <= m; j++) dp[j] = j;
  for (let i = 1; i <= n; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= m; j++) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[m] / Math.max(n, m);
}

/**
 * Strips leading Isti'adha and/or Basmala from heard tokens when reciting Surahs 2..114 (except 9) from Ayah 1,
 * so the forced aligner anchors directly onto Word 1 without false alarms.
 */
function stripNonPassageOpening(
  heard: HeardPhoneme[],
  allowBasmalaStrip: boolean
): { trimmed: HeardPhoneme[]; pendingPrefix: boolean } {
  let offset = 0;
  const toks = heard.map((h) => h.token);

  // Check Isti'adha first
  if (toks.length >= 6) {
    const checkLen = Math.min(toks.length, ISTIADHA_TOKENS.length);
    if (checkLen < ISTIADHA_TOKENS.length - 4) {
      if (prefixEditRatio(toks.slice(0, checkLen), ISTIADHA_TOKENS.slice(0, checkLen)) <= 0.32) {
        return { trimmed: [], pendingPrefix: true };
      }
    } else {
      let bestEnd = -1;
      let bestRatio = 0.34;
      for (let len = ISTIADHA_TOKENS.length - 5; len <= Math.min(toks.length, ISTIADHA_TOKENS.length + 5); len++) {
        const r = prefixEditRatio(toks.slice(0, len), ISTIADHA_TOKENS);
        if (r < bestRatio) { bestRatio = r; bestEnd = len; }
      }
      if (bestEnd > 0) offset = bestEnd;
    }
  }

  // Check Basmala next (for Surahs != 1 and != 9)
  if (allowBasmalaStrip) {
    const rem = toks.slice(offset);
    if (rem.length >= 4) {
      const checkLen = Math.min(rem.length, BASMALA_TOKENS.length);
      if (checkLen < BASMALA_TOKENS.length - 4) {
        if (prefixEditRatio(rem.slice(0, checkLen), BASMALA_TOKENS.slice(0, checkLen)) <= 0.32) {
          return { trimmed: [], pendingPrefix: true };
        }
      } else {
        let bestEnd = -1;
        let bestRatio = 0.34;
        for (let len = BASMALA_TOKENS.length - 5; len <= Math.min(rem.length, BASMALA_TOKENS.length + 5); len++) {
          const r = prefixEditRatio(rem.slice(0, len), BASMALA_TOKENS);
          if (r < bestRatio) { bestRatio = r; bestEnd = len; }
        }
        if (bestEnd > 0) offset += bestEnd;
      }
    }
  }

  return { trimmed: heard.slice(offset), pendingPrefix: false };
}

interface AlignOp {
  op: "eq" | "sub" | "del" | "ins";
  refIdx: number;   // -1 for ins
  heardIdx: number; // -1 for del
}

/**
 * Fast Prefix Forced Alignment DP:
 * Anchors strictly at ref[0] (Word 1 of declared Surah/Ayah) and consumes all heard phonemes.
 */
function alignPrefixDP(refTokens: string[], heardTokens: string[]): { endRefIdx: number; ops: AlignOp[] } {
  const H = heardTokens.length;
  const R = refTokens.length;
  if (H === 0 || R === 0) return { endRefIdx: 0, ops: [] };

  const maxJ = Math.min(R, H + 32);
  const cols = maxJ + 1;
  const INF = 1e9;
  const dp = new Int32Array((H + 1) * cols);
  const bt = new Uint8Array((H + 1) * cols); // 1=diag, 2=del(ref), 3=ins(heard)

  dp.fill(INF);
  dp[0] = 0;
  for (let j = 1; j <= maxJ; j++) {
    const delC = VOWELS.has(refTokens[j - 1]) ? 5 : 8;
    dp[j] = dp[j - 1] + delC;
    bt[j] = 2;
  }

  for (let i = 1; i <= H; i++) {
    const rowOff = i * cols;
    const prevOff = (i - 1) * cols;
    const hTok = heardTokens[i - 1];
    const insC = VOWELS.has(hTok) ? 5 : 8;
    dp[rowOff] = dp[prevOff] + insC;
    bt[rowOff] = 3;

    // Band around diagonal for O(H * band) speed even on long Surahs
    const jMin = Math.max(1, i - 36);
    const jMax = Math.min(maxJ, i + 36);
    for (let j = jMin; j <= jMax; j++) {
      const eTok = refTokens[j - 1];
      const delC = VOWELS.has(eTok) ? 5 : 8;
      const cDiag = dp[prevOff + j - 1] + subCost(eTok, hTok);
      const cDel = dp[rowOff + j - 1] + delC;
      const cIns = dp[prevOff + j] + insC;

      if (cDiag <= cDel && cDiag <= cIns) {
        dp[rowOff + j] = cDiag;
        bt[rowOff + j] = 1;
      } else if (cDel <= cIns) {
        dp[rowOff + j] = cDel;
        bt[rowOff + j] = 2;
      } else {
        dp[rowOff + j] = cIns;
        bt[rowOff + j] = 3;
      }
    }
  }

  let bestJ = 1;
  let bestCost = INF;
  const lastRow = H * cols;
  for (let j = 1; j <= maxJ; j++) {
    if (dp[lastRow + j] < bestCost) {
      bestCost = dp[lastRow + j];
      bestJ = j;
    }
  }

  const ops: AlignOp[] = [];
  let i = H;
  let j = bestJ;
  while (i > 0 || j > 0) {
    const b = bt[i * cols + j];
    if (b === 1 && i > 0 && j > 0) {
      ops.push({
        op: refTokens[j - 1] === heardTokens[i - 1] ? "eq" : "sub",
        refIdx: j - 1,
        heardIdx: i - 1
      });
      i--;
      j--;
    } else if (b === 2 && j > 0) {
      ops.push({ op: "del", refIdx: j - 1, heardIdx: -1 });
      j--;
    } else if (i > 0) {
      ops.push({ op: "ins", refIdx: -1, heardIdx: i - 1 });
      i--;
    } else {
      break;
    }
  }
  ops.reverse();
  return { endRefIdx: bestJ, ops };
}

export class StrictPassageAuditor {
  private words: RefWordTokens[];
  private refFlat: string[] = [];
  private wordSpans: Array<{ word: RefWordTokens; start: number; end: number }> = [];
  private refIdxToWordIdx: number[] = [];
  private auditedWordIndices = new Set<number>();
  private allowBasmalaStrip: boolean;
  private sensitivity: "sensitive" | "balanced" | "strict";
  public refSource: string;

  constructor(
    words: RefWordTokens[],
    refSource: string,
    allowBasmalaStrip: boolean,
    sensitivity: "sensitive" | "balanced" | "strict"
  ) {
    this.words = words;
    this.refSource = refSource;
    this.allowBasmalaStrip = allowBasmalaStrip;
    this.sensitivity = sensitivity;

    words.forEach((w, wIdx) => {
      const start = this.refFlat.length;
      for (const tok of w.tokens) {
        this.refFlat.push(tok);
        this.refIdxToWordIdx.push(wIdx);
      }
      this.wordSpans.push({ word: w, start, end: this.refFlat.length });
    });
  }

  public describeFirstWords(): string {
    return this.words
      .slice(0, 3)
      .map((w) => `${w.key}=[${w.tokens.join("")}]`)
      .join(" ");
  }

  public update(heardAll: HeardPhoneme[], isFinal: boolean): StrictUpdateResult {
    const empty: StrictUpdateResult = {
      currentWord: null,
      newMistakes: [],
      heardTailRaw: heardAll.slice(-14).map((h) => h.token).join(""),
      basmalaPending: false,
      totalHeard: heardAll.length
    };
    if (this.words.length === 0 || heardAll.length < 2) return empty;

    const { trimmed, pendingPrefix } = stripNonPassageOpening(heardAll, this.allowBasmalaStrip);
    if (pendingPrefix) {
      return { ...empty, basmalaPending: true };
    }
    if (trimmed.length < 2) return empty;

    const heardTokens = trimmed.map((h) => h.token);
    const { endRefIdx, ops } = alignPrefixDP(this.refFlat, heardTokens);
    if (endRefIdx <= 0) return empty;

    const currentWordIdx = this.refIdxToWordIdx[Math.min(endRefIdx - 1, this.refIdxToWordIdx.length - 1)] ?? 0;
    const curW = this.words[currentWordIdx];

    // Audit every word strictly BEFORE currentWordIdx (plus currentWordIdx when session ends)
    const auditLimit = isFinal ? currentWordIdx : currentWordIdx - 1;
    const newMistakes: StrictAuditMistake[] = [];

    // Do not run strict auditor in "strict" mode (user explicitly asked for major-only Tilawa defaults)
    if (this.sensitivity !== "strict") {
      for (let wIdx = 0; wIdx <= auditLimit; wIdx++) {
        if (this.auditedWordIndices.has(wIdx)) continue;
        // Require at least 2 phonemes past word end during live streaming to avoid cutting off mid-word
        const span = this.wordSpans[wIdx];
        if (!isFinal && endRefIdx < span.end + 2) continue;

        this.auditedWordIndices.add(wIdx);
        const errs = this.auditSingleWord(wIdx, ops, trimmed);
        newMistakes.push(...errs);
      }
    }

    return {
      currentWord: curW ? { surah: curW.surah, ayah: curW.ayah, word: curW.word } : null,
      newMistakes,
      heardTailRaw: trimmed.slice(-14).map((h) => h.token).join(""),
      basmalaPending: false,
      totalHeard: trimmed.length
    };
  }

  private auditSingleWord(wIdx: number, ops: AlignOp[], heard: HeardPhoneme[]): StrictAuditMistake[] {
    const { word, start, end } = this.wordSpans[wIdx];
    const wLen = end - start;
    if (wLen === 0) return [];

    const wOps = ops.filter((o) => o.refIdx >= start && o.refIdx < end);
    if (wOps.length === 0) return [];

    const expectedStr = word.tokens.join("");
    const heardItems: HeardPhoneme[] = [];
    for (const o of wOps) {
      if (o.heardIdx >= 0) heardItems.push(heard[o.heardIdx]);
    }
    const observedStr = heardItems.map((h) => h.token).join("");
    const meanConf =
      heardItems.length > 0 ? heardItems.reduce((acc, h) => acc + h.conf, 0) / heardItems.length : 0.75;
    const timeMs = heardItems[0]?.startMs;

    const minConfReq = this.sensitivity === "sensitive" ? 0.32 : 0.50;
    if (heardItems.length > 0 && meanConf < minConfReq) return [];

    // Count consonants matched vs total
    let totalConsonants = 0;
    let matchedConsonants = 0;
    const droppedConsonants: Array<{ tok: string; pos: number }> = [];
    const consonantSwaps: Array<{ exp: string; obs: string; conf: number }> = [];
    const vowelSwaps: Array<{ exp: string; obs: string; conf: number }> = [];

    for (const o of wOps) {
      const relPos = o.refIdx - start;
      const eTok = this.refFlat[o.refIdx];
      const isCons = !VOWELS.has(eTok);
      const isLastToken = relPos === wLen - 1;
      const isSecondLast = relPos === wLen - 2;

      // Legal waqf (end of ayah): ignore dropped final short vowel or tanween ending (iن / uن / aن)
      if (word.isAyahEnd && (isLastToken || (isSecondLast && this.refFlat[end - 1] === "ن"))) {
        if (o.op === "del") continue;
      }

      // Cross-word assimilation on final noon/tanween (idgham/iqlab/ikhfa into next word)
      if (isLastToken && eTok === "ن") {
        if (o.op === "del" || (o.op === "sub" && ["م", "ل", "ر", "ي", "و"].includes(heard[o.heardIdx]?.token))) {
          continue;
        }
      }

      // Doubled shadda geminate token collapse (handled by Tilawa's shadda verifier)
      if (isCons && relPos > 0 && this.refFlat[o.refIdx - 1] === eTok && o.op === "del") {
        continue;
      }

      if (isCons) {
        totalConsonants++;
        if (o.op === "eq") {
          matchedConsonants++;
        } else if (o.op === "del") {
          droppedConsonants.push({ tok: eTok, pos: relPos });
        } else if (o.op === "sub" && o.heardIdx >= 0) {
          const hItem = heard[o.heardIdx];
          if (!VOWELS.has(hItem.token)) {
            consonantSwaps.push({ exp: eTok, obs: hItem.token, conf: hItem.conf });
          } else {
            droppedConsonants.push({ tok: eTok, pos: relPos });
          }
        }
      } else if (o.op === "sub" && o.heardIdx >= 0) {
        const hItem = heard[o.heardIdx];
        // Strict short-vowel swap (zer / zabar / pesh) inside word (not word-final waqf)
        if (!isLastToken && SHORT_VOWELS.has(eTok) && SHORT_VOWELS.has(hItem.token) && hItem.conf >= minConfReq + 0.08) {
          vowelSwaps.push({ exp: eTok, obs: hItem.token, conf: hItem.conf });
        }
      }
    }

    const results: StrictAuditMistake[] = [];
    const base = {
      key: word.key,
      surah: word.surah,
      ayah: word.ayah,
      word: word.word,
      expected: expectedStr,
      observed: observedStr,
      timeMs
    };

    // 1. Whole word completely skipped
    if (totalConsonants >= 2 && matchedConsonants === 0 && consonantSwaps.length === 0) {
      results.push({ ...base, errorClass: "omitted_word", confidence: 0.92 });
      return results;
    }

    // 2. Dropped opening or medial consonant (catches أَلَمْ -> لَمْ on 105:1:1 & 105:2:1, كَعَصْفٍ -> كَصْفٍ, مَّأْكُولٍ -> مَاكُولٍ!)
    if (droppedConsonants.length > 0) {
      const importantDrop = droppedConsonants.find((d) => d.pos === 0 || ["ء", "ع", "ح", "ه", "ق", "ص", "ض", "ط", "ظ"].includes(d.tok));
      if (importantDrop || droppedConsonants.length >= 2) {
        const dropTok = (importantDrop || droppedConsonants[0]).tok;
        const cls = dropTok === "ع" ? "consonant_ain_hamza" : "dropped_letter";
        results.push({
          ...base,
          errorClass: cls,
          confidence: Math.min(0.95, Math.max(0.75, meanConf)),
          detail: `Dropped ${dropTok}`
        });
      }
    }

    // 3. Consonant Makhraj substitution (ص/س, ط/ت, ض/د, ح/ه, ع/ء, ق/ك, etc.)
    for (const sw of consonantSwaps) {
      const pCls = pairClass(sw.exp, sw.obs) || "consonant_other";
      if (!results.some((r) => r.errorClass === pCls)) {
        results.push({
          ...base,
          errorClass: pCls,
          confidence: Math.min(0.96, Math.max(0.68, sw.conf)),
          detail: `${sw.exp} -> ${sw.obs}`
        });
      }
    }

    // 4. Short vowel (zer / zabar / pesh) substitution
    if (vowelSwaps.length > 0 && !results.some((r) => r.errorClass === "omitted_word")) {
      const bestV = vowelSwaps.sort((a, b) => b.conf - a.conf)[0];
      results.push({
        ...base,
        errorClass: "short_vowel",
        confidence: Math.min(0.94, Math.max(0.65, bestV.conf)),
        detail: `${bestV.exp} -> ${bestV.obs}`
      });
    }

    return results;
  }
}
