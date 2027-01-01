# Pipeline Kerja AI: Membuat Browser Game dengan Claude Code

Draf 1, 30 Desember 2026. Dokumen ini adalah perintah kerja untuk AI (Claude Code atau agen sejenis).
Dasarnya riset 30 Nov - 30 Des 2026; sumber dan batasnya ada di bagian 8.

Penanda: **[R]** = didukung temuan riset. **[U]** = usulan perancang pipeline, belum ada buktinya, boleh diubah. **[P]** = pelajaran dari pengerjaan proyek ini.

---

## 1. Cara memakai

1. User mengisi Brief (bagian 2). Bagian yang kosong memakai nilai bawaan.
2. User berkata: `Baca PIPELINE.md, kerjakan Tahap N.`
3. AI mengerjakan satu tahap, menjalankan pemeriksaannya, lalu melapor.
4. Di titik bertanda **BERHENTI**, AI menunggu keputusan user. Di luar itu AI lanjut sendiri.

## 2. Brief game (diisi user)

| Hal | Isi | Nilai bawaan |
|---|---|---|
| Nama game | belum ada | nama sementara |
| Ide dalam satu kalimat | Bawa bus kota tua berkeliling bebas di kampung kota Jakarta saat hujan sore, cari penumpang, dan rawat busnya | **wajib diisi** |
| Yang dilakukan pemain berulang-ulang | Berkeliling, menepi untuk penumpang yang melambai, ngetem atau jalan, turunkan saat diminta, pulang ke pangkalan | **wajib diisi** |
| Syarat menang / kalah | Tidak ada kalah; setoran kurang menjadi utang (usulan AI, disetujui) | **wajib diisi** |
| Pemain sasaran | _belum diisi_ | umum, main santai |
| Lama satu ronde | _belum diisi_ | 2-3 menit |
| Tampilan | 3D semi-realistis, kuat di cahaya dan hujan | 2D |
| Perangkat | Laptop dulu, HP diukur di setiap langkah | HP (sentuh) dan desktop |
| Tempat rilis | _belum diisi_ | hosting statis |
| Yang tidak boleh ada | Merek, livery, atau nama PO bus asli; tampilan yang meniru game bus lain | - |

## 3. Aturan tetap untuk AI

1. **Pembagian peran.** User memutuskan desain dan menilai seru atau tidak. AI menulis kode dan membuktikan kodenya jalan. AI tidak boleh menyatakan game "seru" atau "bagus". **[R]**
2. **Game harus orisinal.** Genre dan mekanik umum boleh; meniru game tertentu (nama, karakter, level, tampilan, musik) tidak boleh. **[R]**
3. **Satu mekanik per langkah.** Buat, tes, mainkan, baru tambah yang berikutnya. **[R, bukti lemah]**
4. **Mulai tanpa berkas aset.** Gambar digambar lewat kode, suara lewat Web Audio API. **[R]**
5. **Cek lisensi** sebelum memakai aset atau kode orang lain, dan catat di `LISENSI.md`. Aset non-komersial (CC BY-NC) ditolak kalau game akan dimonetisasi. **[R]**
6. **Logika terpisah dari gambar.** Aturan game tidak boleh bergantung pada layar, supaya bisa dites tanpa tampilan. **[R]**
7. **Angka penyeimbang di satu berkas** (`src/config.js`), tidak tersebar di kode. **[R]**
8. **`CLAUDE.md` diperbarui setiap ada perubahan** pada konsep, struktur, atau angka penting. **[R]**
9. **Preview lewat pane bawaan aplikasi**, bukan Chrome milik user. Pakai `--no-open` bila alat biasa membuka browser sendiri.
10. **Minta izin dulu** sebelum memasang paket, mengunduh browser untuk tes, membuat akun, atau memublikasikan apa pun.
11. **Lapor apa adanya.** Tes gagal ditulis gagal. Yang belum dites ditulis belum dites.
12. **Simpanan user dijaga.** Sebelum menguji di pane, salin isi localStorage; sesudahnya kembalikan persis dan periksa. **[P]**
13. **Repo ini publik.** Periksa data pribadi dan kunci sebelum setiap push. **[P]**
14. **Sesi ditutup dengan "end this session".** Langkahnya ada di `CLAUDE.md`. **[P]**

## 4. Pilihan teknologi

| Kebutuhan | Pilihan | Catatan |
|---|---|---|
| 2D sederhana (bawaan bila Brief tidak menentukan) | JavaScript murni + Canvas 2D | Contoh nyata: game jadi sekitar 80 KB zip, tanpa berkas aset **[R]** |
| 2D arcade dengan banyak fisika/scene | Phaser 3 + Vite | Dipakai untuk runner anak-anak **[R]** |
| 3D (**dipakai proyek ini**) | Three.js + Vite | Ukur FPS sejak awal; satu proyek mulai dari 17 FPS di grafis terintegrasi **[R]** |

Pindah dari pilihan bawaan hanya kalau Brief memang membutuhkannya, dan alasannya ditulis di `CLAUDE.md`.

## 5. Pipeline

```
0 Konsep -> 1 Kerangka -> 2 Inti main -> 3 Bot & tes -> 4 Isi -> 5 Poles -> 6 Tinjau -> 7 Rilis
   |                         |                          ^  |                              |
BERHENTI                  BERHENTI                      |__| ulang per mekanik         BERHENTI
```

### Tahap 0 - Konsep
- **Masukan:** Brief.
- **Kerjakan:** tulis `KONSEP.md` maksimal satu halaman: aturan inti, kontrol, menang/kalah, daftar mekanik berurutan dari yang paling penting, dan daftar yang TIDAK dibuat di versi 1.
- **Selesai bila:** orang yang belum tahu gamenya bisa menjelaskan cara mainnya setelah membaca.
- **BERHENTI:** user menyetujui konsep.

### Tahap 1 - Kerangka
- **Kerjakan:** struktur folder (bagian 6), `CLAUDE.md`, loop game, input sentuh dan keyboard, layar kosong yang menyesuaikan ukuran.
- **Selesai bila:** halaman terbuka di pane preview tanpa error konsol, di ukuran HP dan desktop. Untuk 3D, FPS sudah tampil dan tercatat.

### Tahap 2 - Inti main
- **Kerjakan:** hanya mekanik nomor 1, plus menang, kalah, dan main ulang. Bentuk dasar sudah cukup. Untuk proyek ini, ikuti langkah A-E di `KONSEP.md`; tiap langkah berakhir dengan BERHENTI.
- **Selesai bila:** satu ronde bisa dimainkan dari awal sampai akhir, lalu diulang tanpa memuat ulang halaman.
- **BERHENTI:** user memainkannya. Kalau intinya tidak menarik, kembali ke Tahap 0; jangan ditutupi dengan efek atau konten.

### Tahap 3 - Bot dan tes
- **Kerjakan:**
  - Bot yang memainkan game asli lebih cepat dari waktu nyata. Minimal dua: bot "mahir" dan bot "pemula" yang kadang salah gerak atau diam. **[R]**
  - Halaman `?demo` untuk mencoba tiap mekanik tanpa harus bermain sampai ke sana. **[R]**
  - Satu perintah tes yang memeriksa semuanya dan ditutup `SEMUA OK` atau daftar kegagalan. **[R]**
- **Yang diperiksa:** tidak ada error konsol, ronde selalu bisa selesai, simpanan tetap ada setelah muat ulang, tampilan tidak terpotong di berbagai ukuran layar, FPS.
- **Selesai bila:** perintah tes lulus, dan tes terbukti bisa gagal ketika satu bug sengaja dimasukkan. **[U]**

### Tahap 4 - Isi (diulang per mekanik)
1. Ambil satu mekanik berikutnya dari `KONSEP.md`.
2. Buat, lalu tambahkan ke `?demo` dan ke tes.
3. Jalankan seluruh tes. Kalau ada yang rusak, perbaiki sebelum lanjut.
4. Bandingkan hasil bot sebelum dan sesudah (tingkat menang, lama ronde), lalu laporkan perubahannya.
5. Perbarui `CLAUDE.md` dan `CATATAN.md`.
6. Buktikan tes baru gagal bila perbaikannya dicabut. Satu tes perlintasan pernah lulus tanpa menguji apa pun. **[P]**
7. Kalau tes gagal, periksa jejaknya dulu: kadang yang salah supir otomatisnya, kadang jejak itu menunjukkan cacat lain. **[P]**
8. Untuk langkah besar, langsung lakukan Tahap 6 pada bagian itu; jangan ditumpuk sampai akhir. Di perluasan kota cara ini menemukan 14 cacat yang lolos dari tes. **[P]**

**Selesai bila:** semua mekanik versi 1 masuk dan tes lulus. Siapkan waktu untuk merombak: satu pembuat merombak sebagian besar hasil hari pertamanya di hari kedua. **[R]**

### Tahap 5 - Poles
- **Kerjakan:** gambar, animasi, suara, umpan balik saat kena/menang/kalah, petunjuk main singkat.
- **Cara kerja:** AI membuat 2-3 variasi, user memilih. Jangan memilih sendiri, karena AI terbukti kurang tepat menilai efek visual. **[R]**
- **Selesai bila:** user setuju dan tes tetap lulus.

### Tahap 6 - Tinjau
- **Kerjakan:** tinjauan kode oleh agen baru yang tidak ikut menulis. Temuan diurutkan dari paling parah, lalu diperbaiki satu per satu. **[R]**
- **Cari khusus:** fungsi yang dipanggil tapi tidak ada, penanda yang dibuat tapi tidak pernah dibaca, skor yang dibaca setelah di-reset, data yang bocor antar ronde. **[R]**
- **Selesai bila:** tidak ada temuan parah tersisa dan tes lulus.

### Tahap 7 - Rilis
- **Kerjakan:** build akhir, cek ukuran, judul, ikon, gambar pratinjau, `LISENSI.md`.
- **Selesai bila:** versi build (bukan versi pengembangan) lulus tes yang sama.
- **BERHENTI:** user menyetujui sebelum dipublikasikan ke mana pun.

## 6. Struktur folder

```
mister-bus/
  PIPELINE.md      dokumen ini
  KONSEP.md        desain yang disetujui user
  CLAUDE.md        ingatan kerja AI: peta kode, angka penting, perintah
  CATATAN.md       log: apa yang berubah, hasil tes, keputusan user
  LISENSI.md       asal dan lisensi aset
  upcoming.md      yang akan dikerjakan dan yang belum diperiksa
  selesai.md       yang sudah jadi dan penilaian user
  sesi/            rangkuman tiap sesi
  game/
    package.json   Three.js dan Vite
    index.html
    src/config.js  semua angka penyeimbang
    src/logic/     aturan game, tanpa gambar
    src/render/    gambar dan suara
    src/input/     sentuh dan keyboard
    test/          bot dan skrip tes
```

Isi minimal `CLAUDE.md`: konsep dalam tiga kalimat, peta berkas, angka target keseimbangan, perintah menjalankan dan mengetes, masukan user yang belum dikerjakan.

## 7. Perintah siap pakai

**Mulai**
> Baca PIPELINE.md dan isi Brief-nya. Kerjakan Tahap 0. Kalau baris wajib masih kosong, tanyakan itu saja.

**Lanjut tahap**
> Baca PIPELINE.md, CLAUDE.md, dan CATATAN.md. Kerjakan tahap berikutnya sampai syarat selesainya terpenuhi atau sampai BERHENTI.

**Tambah satu mekanik**
> Tambahkan mekanik [nama] dengan langkah Tahap 4. Laporkan perubahan tingkat menang dan lama ronde dari bot.

**Perbaiki bug**
> Bug: [apa yang terjadi, seharusnya apa]. Tulis dulu tes yang gagal karena bug ini, baru perbaiki, lalu jalankan semua tes.

**Tinjau**
> Kerjakan Tahap 6 dengan agen baru. Tampilkan temuan terurut dari paling parah sebelum memperbaiki.

**Format laporan tiap tahap**
> Tahap: ... / Hasil: ... / Tes: lulus atau gagal beserta keluarannya / Belum dites: ... / Butuh keputusan user: ...

## 8. Dasar riset

| Temuan | Sumber | Kekuatan |
|---|---|---|
| Tanpa engine, tanpa berkas aset, CLAUDE.md hidup, bot penguji, satu skrip tes | [dev.to, 23 Des 2026](https://dev.to/robert_grkikyan/i-built-a-browser-game-with-claude-code-claudemd-test-bots-and-one-build-for-every-game-portal-4e8e) | Dibaca dan diperiksa ulang |
| `?demo`, tinjauan urut keparahan, 17 ke 60 FPS, AI lemah menilai visual, lisensi aset | [terryl.in, 2 Des 2026](https://terryl.in/en/blog/claude-code-survivor-game) | Dibaca dan diperiksa ulang |
| Phaser 3 + Vite, angka di satu berkas config | [Higgsfield, 5 Des 2026](https://higgsfield.ai/@slowjow/blogs/i-built-a-silly-browser-game-with-claude-code-and-published-it-on-higgsfield) | Dibaca dan diperiksa ulang |
| Menilai "seru" paling sulit; game yang terasa tiruan dikritik | [Hacker News, Des 2026](https://news.ycombinator.com/item?id=50854572) | Dibaca dan diperiksa ulang |
| Jenis bug diam-diam di Tahap 6 | [Gonzo ML, 25 Mar 2026](https://gonzoml.substack.com/p/how-we-built-a-full-browser-game) | Dibaca; di luar rentang 30 hari |
| Logika terpisah dari gambar | [DeepLearning.AI Community](https://community.deeplearning.ai/t/lessons-from-shipping-4-production-webgl2-html5-browser-games-with-heavy-claude-ai-assistance/896779) | Cuplikan pencarian saja, tanggal tidak diketahui |
| Satu mekanik per langkah | [dev.to, pickuma](https://dev.to/pickuma/building-addictive-web-games-with-claude-opus-47-a-2-day-solo-dev-case-study-24ao) | Cuplikan pencarian saja, tanggal tidak diketahui |
| Claude Code menolak membuat ulang game tertentu | [cellcog.ai](https://cellcog.ai/blog/claude-code-game-recreation-rule/) | Cuplikan pencarian saja |

**Batas riset:** Reddit dan Polymarket tidak bisa diakses, X dan YouTube belum diatur. Sebagian besar anjuran bertumpu pada pengalaman satu-dua pembuat, bukan perbandingan terukur.

**Alat jadi yang bisa dilirik (belum diuji):** [game-creator](https://github.com/PlayableIntelligence/game-creator) (Phaser/Three.js), [ai-browser-game-starter](https://github.com/JorritBoumann/ai-browser-game-starter) (Three.js), [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (82 skill), [Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) (49 agen). Pipeline ini tidak bergantung pada satu pun dari mereka.
