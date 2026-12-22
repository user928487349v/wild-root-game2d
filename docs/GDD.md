# Wildroot — Mini Game Design Document (GDD)

## 1. Ringkasan Konsep
* **Genre:** 2D Top-Down 3/4 Pixel-Art Open-World Action RPG + Micro-Farming
* **Platform:** Web Browser (Single-Player, offline-capable via IndexedDB)
* **Protagonis:** Petualang laki-laki
* **Arah Fokus:** Eksplorasi open-world, berburu monster yang *respawn* untuk *grinding* material, *crafting/upgrade* gear, serta *micro-farming* cepat sebagai penunjang *potion* dan *buff*.

---

## 2. Core Gameplay Loop
1. **Explore & Grind:** Jelajahi 4 biome open-world, lawan monster (*Slime*, *Wild Boar*, *Stone Golem*) dan tebang/tambang resource (*Wood*, *Stone*, *Iron*).
2. **Collect & Respawn:** Kumpulkan material yang jatuh. Monster dan resource di tiap zona akan *respawn* otomatis berdasarkan timer dan batas populasi zona.
3. **Micro-Farm:** Tanam bibit (*Herb Seed*, *Berry Seed*) di lahan *Homestead*. Siram untuk mempercepat tumbuh (~15–25 detik real-time) sambil kamu berburu di luar.
4. **Craft & Upgrade:** Olah hasil panen dan drop monster menjadi *Healing Potion*, *Attack Brew*, serta pedang dan armor yang lebih kuat untuk menembus biome Tier tinggi.

---

## 3. Struktur Biome Open World
1. **Homestead (Safe Zone):** Markas awal tanpa monster. Terdapat api unggun (pemulihan HP/Stamina), meja *crafting*, dan petak lahan *micro-farming*.
2. **Whispering Meadow (Tier 1):** Padang rumput luas. Monster: *Green Slime*. Drop: *Slime Gel*, *Herb Seed*.
3. **Mossy Woods (Tier 2):** Hutan lebat. Monster: *Wild Boar*. Drop: *Beast Fang*, *Tough Hide*, *Berry Seed*.
4. **Iron Crag Ruins (Tier 3):** Reruntuhan berbatu. Monster: *Stone Golem*. Drop: *Iron Shard*, *Ancient Core*.

---

## 4. Kontrol Utama
| Input | Aksi |
| :--- | :--- |
| `W A S D` / Panah | Gerak 4 arah |
| `Klik Kiri` / `Spasi` | Tebas Pedang / Serang |
| `Shift` | Dash / Dodge |
| `F` | Interaksi (Chest, NPC Bounty, Tanam, Siram, Panen, Rest Campfire, Crafting) |
| `1 - 6` | Pilih Slot Hotbar / Pakai Item Consumable |
| `I` | Buka / Tutup Inventory |
| `C` | Buka / Tutup Crafting & Upgrade |

---

## 5. Tech Stack
* **Engine & Bahasa:** Phaser 3 + TypeScript
* **UI Overlay:** React + Tailwind CSS + Zustand
* **Build Tool:** Vite
* **Audio:** Web Audio API (Retro SFX Synthesizer)
* **Save System:** IndexedDB (`idb-keyval`) + Export/Import `.json`
