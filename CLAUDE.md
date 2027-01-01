# Mister Bus - ingatan kerja AI

Game browser 3D tentang supir bus. Konsep pertama (miniatur, satu rute, uji kehalusan) ditolak; konsep kedua: menyetir bebas di kampung kota Jakarta, tanpa kalah. Balas user dalam bahasa Indonesia.

## Aturan "end this session"
Bila user mengetik **"end this session"**, kerjakan semuanya, lalu lapor singkat:
1. **Rangkuman sesi:** tulis `sesi/TTTT-BB-HH.md` (tambah `-2`, `-3` bila tanggalnya sudah ada): permintaan user, yang berubah, keputusan user, hasil tes, yang belum diperiksa, dan titik mulai sesi berikutnya. Repo ini publik: jangan menulis email, kunci, atau data pribadi.
2. **Skill:** perbarui skill yang dipakai atau dibuat di proyek ini bila ada pelajaran baru. Bila tidak ada, katakan tidak ada; jangan membuat skill hanya untuk memenuhi langkah ini.
3. **Workflow:** perbarui `PIPELINE.md` bila cara kerjanya berubah atau ada pelajaran baru.
4. **`upcoming.md`:** buang yang sudah selesai, tambahkan yang baru dan yang belum diperiksa.
5. **`selesai.md`:** tambahkan yang selesai di sesi ini beserta penilaian user.
6. Cocokkan juga "Posisi sekarang" di berkas ini.
7. **Kirim ke GitHub:** periksa dulu tidak ada data pribadi atau kunci, lalu commit dan push ke `main` tanpa bertanya lagi (izin tetap dari user, 1 Jan 2027, hanya untuk perintah ini). Jangan force push; bila ditolak, lapor.

## Baca dulu
- `upcoming.md` - yang berikutnya; `selesai.md` - yang sudah jadi; `sesi/` - rangkuman sesi, baca yang terbaru
- `KONSEP.md` - desain yang disetujui user
- `PIPELINE.md` - aturan tetap, tahap kerja, dan syarat selesai

## Posisi sekarang (1 Jan 2027)
- Konsep pertama (miniatur, uji kehalusan) dinilai user "kurang menarik". Kodenya disimpan di `arsip/konsep-1/`; jangan dipakai sebagai acuan.
- Konsep kedua di `KONSEP.md` disetujui. Langkah A dinilai user: **"betah, lanjutkan"**.
- Langkah B (penumpang, kernet, ngetem) dinilai user: **"seru, lanjut C"**.
- Langkah C (lalu lintas, "Si Merah", siang-malam, cuaca) dinilai user: **"seru, lanjut D"**. Perluasan kota sengaja ditunda; tanyakan bila user ingin.
- Langkah D (pangkalan: uang tersimpan, setoran, utang, bensin, perawatan, modifikasi, gaya) selesai; sesudahnya user memilih **"Perluas kota"**.
- **Perluasan kota selesai dibuat: barat, selatan, dan seberang rel; dua perlintasan kereta; 9 tempat baru; pom bensin; peta kecil yang mengikuti bus.** Sesudahnya: kamera dari atas, dan penumpang di kanan jalan menyeberang.
- **User: "cukup sampai di situ dulu". BERHENTI: jangan mulai pekerjaan baru tanpa diminta.**
- Berikutnya kalau user setuju: Langkah E (pekerjaan lain). Sebelum rilis masih ada Tahap 5-7 di `PIPELINE.md`: nama game, HP asli, tempat rilis.
- Repo: https://github.com/caktambok/mister-bus (publik, cabang `main`). Commit memakai alamat noreply GitHub user (diatur di repo ini), bukan email asli. Commit atau push hanya bila user meminta, atau sebagai bagian dari "end this session". Riwayat dan hasil ukur ada di `CATATAN.md`.

## Keputusan user
- Tampilan 3D dengan Three.js.
- Three.js dan Vite boleh dipasang di `game/`. Paket lain dan unduhan browser untuk tes tetap minta izin dulu.
- Preview lewat pane bawaan aplikasi, jangan Chrome milik user. Jangan biarkan alat membuka browser sendiri.
- Kerja dilanjutkan di folder ini.
- Kota acuan Jakarta; laptop dulu.
- Aset luar hanya CC0. Daftar ditunjukkan dulu, baru diunduh setelah user setuju.

## Belum diputuskan
- Nama game: belum ada (nama "Narik" milik konsep pertama); nama foldernya "mister-bus". Tanyakan saat judul mulai tampil di layar (sekarang belum tampil; layar awal memakai kalimat "Sore, hujan, dan bus tua", judul tab "Prototipe game bus").
- Tempat rilis.

## Perintah (dari folder `game/`)
- `npm run dev`: server di port 5173. Untuk preview pakai konfigurasi `game` di `.claude/launch.json`.
- `npm test`: tes logika (fisika, rute, blok tertutup, penumpang, satu putaran kerja, lalu lintas, perlintasan), 20-40 detik tergantung beban komputer.
- `npm run build`: versi jadi di `game/dist/`.
- `node alat/olah-peta.mjs`: membuat ulang `src/data/blok.json` dari peta OSM. Sekitar 3 detik. Jalankan setelah mengubah daftar jalan di skrip itu atau aturan tembok di `blok.js`.

## Peta berkas (`game/`)
- `src/config.js`: angka penyetel.
- `alat/olah-peta.mjs` + `data/palmerah-osm.json` -> `src/data/blok.json`: jalan, rel, bangunan, petak kosong.
- `src/logic/` (tanpa gambar): `dunia.js` (keadaan dan satu langkah), `bus.js` (gerak dan pegas bodi), `tabrakan.js`, `blok.js` (jarak jalan, tinggi permukaan, benda padat), `isi.js` (tiang, warung, parkir, orang), `benda.js` (kursi, motor, kerucut yang terpental), `orang.js`, `bidang.js`, `angkutan.js` (penumpang, ngetem, ongkos), `nyeberang.js` (calon penumpang di kanan menyeberang ke trotoar kiri), `kernet.js` (semua ucapan), `tempat.js` (daftar tujuan), `graf.js` (jaringan jalan dan jalur), `perlintasan.js` (palang, kereta mengerem, badan kereta yang padat), `lalulintas.js` (kendaraan dan Si Merah), `alam.js` (jam dan cuaca), `usaha.js` (uang, setoran, utang, bensin, aus, modifikasi).
- `src/render/`: `adegan.js` (kamera belakang, atas, kabin; mutu, urutan gambar), `suasana.js` (sore/magrib/malam, langit, hujan), `tanah.js` (jalan basah dan pantulan), `kota.js`, `modelBus.js` (termasuk kabin dan kaca hujan), `hidup.js` (orang, benda, kereta), `kendaraan.js`, `palang.js` (lengan dan lampu palang), `garasi.js` (ruang pangkalan, terletak di x = 2000), `pembangun.js` (penggabung bentuk), `tekstur.js`.
- `src/ui/papanKerja.js`: peta kecil, uang, ucapan, label tujuan. `src/ui/pangkalan.js`: panel pangkalan. `src/simpanan.js`: localStorage, kunci `mister-bus/usaha-1`.
- `src/suara/suara.js`, `src/input/kontrol.js`, `src/main.js`, `src/ui/gaya.css`.
- `test/supir.js`: supir otomatis pengikut jalan. `test/peramban.js`: memainkan game asli dari halaman dev lewat `window.__uji`.

## Angka ekonomi sekarang
- Setoran Rp 60.000 per hari (hari pertama Rp 25.000); sehari sekitar 15 menit nyata.
- Supir otomatis dengan ngetem: sekitar Rp 15.000 per menit, bensin 30% dan ban 8% per 6 menit.
- Peningkatan pertama Rp 30.000-45.000; semua peningkatan Rp 940.000.

## Yang mudah salah
- Sumbu: x timur, z selatan. maju = (sin arah, cos arah); arah bertambah = belok kiri; di ruang bus +x = kiri. Supir duduk di kanan.
- `Pembangun.bingkai(x, z, arah)`: `arah` adalah arah hadap muka; u ke kanan pengamat, v ke arah pengamat.
- Bahan di himpunan `HALUS` (`kota.js`) ada di layer 1: tidak muncul di pantulan dan spion.
- Kendaraan lain bergerak di `Jalur` (jarak s), bukan fisika bebas; `belok` positif = ke kanan, kebalikan dari `setir` bus pemain.
- Lampu Three.js mahal: kendaraan lain dan Si Merah memakai bahan menyala, bukan lampu sungguhan.
- **Uang hanya boleh berubah lewat fungsi di `usaha.js`.** Buku harian harus selalu cocok: `saldoBuku(buku) === uang` dan `utangBuku(buku) === utang` (dijaga tes).
- Hari buku berganti jam 04.00, bukan tengah malam. Tombol T ditolak melewati batas itu selama setoran belum lunas.
- Uji di pane menulis simpanan sungguhan milik user, dan user sudah punya kemajuan sendiri: salin dulu isinya, kembalikan persis setelah menguji, dan pastikan halaman lama tidak menulisnya lagi saat ditutup.
- Aturan penumpang dihitung tiap 4 langkah (30x per detik); hanya ayunan badan yang tiap langkah.
- Letak bangku ditulis di dua tempat: `modelBus.js` dan `BANGKU` di `hidup.js`. Ubah keduanya.
- Logika menulis ke `dunia.kejadian`; `main.js` yang mengosongkan.
- **Mengukur kecepatan di pane tidak bisa dipercaya**: pane tersembunyi dibatasi ~1 FPS dan `readPixels` sendiri bisa makan 13 ms. Acuan yang benar: label FPS di layar saat user bermain.
- Pintu bus di kiri (lalu lintas kiri, seperti di Indonesia): orang di kanan jalan harus menyeberang dulu. Keadaan orang: `tunggu` -> `nyeberang` -> `tunggu`/`menuju` -> `naik`.
- Urutan `tempat.js` jangan diubah, tambahkan di akhir: simpanan memakai nomornya.
- Jalan dengan `lintas: true` menyeberangi rel: pagar, palang, dan aturan masuknya sendiri. Tembok/sayap punya tanda `rendah` di dekat rel (digambar sebagai patok).
- `terbuka` di `blok.json` (taman, kolam, pom): garis tembok memutari pom (boleh dimasuki bus) dan kolam (tidak boleh).
- `Pembangun.t()` memakai bingkai yang sedang aktif: hitung semua titik dulu sebelum memanggil `bingkai()` lagi di dalam loop.
- Jarak gambar per mutu ada di `MUTU.jarak` (`adegan.js`); kabut ikut dirapatkan.
- Tes baru perlu dibuktikan gagal pada kode lama; satu tes perlintasan pernah lulus kosong.
- Nama toko, jalan, dan trayek dikarang. Jangan memakai merek atau PO asli.
