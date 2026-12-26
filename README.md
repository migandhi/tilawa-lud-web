# Tilawa Lisan-ud-Dawat Web (v3.1)

Offline-capable, on-device Quran recitation, Tajweed, Makharij, and mistake-correction web app in Lisan-ud-Dawat, Gujarati, and English.

- **Fixed First-Ayah Detection & Word-1 Tracking (v3.1):** Uses Tilawa's native `tilawa.listen()` audio pipeline (no Basmala hijacking, no linear resampling distortion), tracks Word 1..5 live even on shared openings like Surah Al-Fil (`105:1` vs `89:6`), uses `next-word` confirmation with high-sensitivity thresholds (`0.25` / `0.45`), and runs a clean opening audit if live lock starts late.
- **Zero Garbled Phonemes:** Cleanly converts Tilawa's mixed Arabic+Latin `tilawa-hafs-v6-45` phoneme stream into BiDi-isolated pure Arabic (`تَرَ` vs `طَرَ`) and pure Latin (`tara` vs `ṭara`), paired with the exact Mushaf word pill on every mistake card.
- **10 Qaris + Hovering Player + Fix & Master Studio:** Husary, Minshawi, Alafasy, Abdul Basit, Hudhaify, and more — with side-by-side **Hear Myself** vs **Hear Qari (1.0× / 0.8×)** comparison.
