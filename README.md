# Tilawa Lisan-ud-Dawat Web (v4.1)

Offline-capable, on-device Quran recitation, Tajweed, Makharij, and mistake-correction web app in Lisan-ud-Dawat, Gujarati, and English.

- **Pure Calibrated Tilawa v6 Detection (v4.1):** Removed the experimental custom phoneme aligner that caused false "missed word" flags; defaults to **Balanced** precision (`minConfidence: 0.55`, `check >= 0.78`) using Tilawa v6's own verified acoustic verifier.
- **Smart Basmala Opening Gate:** For Surahs where Bismillah is not a numbered ayah (Surahs 2–8 and 10–114 starting at Ayah 1), reciting Bismillah softly highlights the Bismillah banner and waits for Ayah 1 without jumping to Surah 1 or generating false mistakes — while Surah 1 (Al-Fatihah) tracks Bismillah normally as Ayah 1.
- **Complete Learning Experience:** 10 Qaris (Husary & Minshawi default), hovering floating player dock, Fix & Master Drill Studio with 16 kHz `Hear Myself` vs `Hear Qari (1.0× / 0.8×)`, BiDi-safe Expected/Heard phonemes, 21 visual Ahkam/Waqf rules, and 4-tab Guide.
