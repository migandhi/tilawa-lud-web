# Tilawa Lisan-ud-Dawat Web (v4.0)

Offline-capable, on-device Quran recitation, Tajweed, Makharij, and mistake-correction web app in Lisan-ud-Dawat, Gujarati, and English.

- **Real-Time Forced-Alignment & Strict Phoneme Auditor (v4.0):** Enables `recordEvidence: true` and runs a banded Prefix DP Forced Aligner directly on Tilawa's live raw phoneme stream (`session.evidence()`), locking onto **Word 1 of Ayah 1** in ~250ms (zero waiting for Surah-89 disambiguation) and catching dropped opening/medial letters (`أَلَمْ → لَمْ`, `كَعَصْفٍ → كَصْفٍ`, `مَّأْكُولٍ → مَاكُولٍ`), short-vowel (`zer/zabar/pesh`) swaps, and Makharij substitutions live and in uploaded audio.
- **Crystal-Clear Voice Comparison (`🎤 Hear Myself` vs Qari):** Fixed `session.onAudio(pcm16k, startMs)` 16 kHz capture for crisp side-by-side playback against 10 Qaris (Husary, Minshawi, Alafasy, Abdul Basit, etc.) at 1.0× or 0.8× speed.
- **Complete Tajweed, Makharij & Correction Workflow:** Hovering floating player dock, Fix & Master Drill Studio with auto-mastery, 21 visual Ahkam/Waqf rules, and 4-tab Guide.
