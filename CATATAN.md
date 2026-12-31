# Catatan kerja

## 30 Des 2026 - Tahap 1 dan 2

**Dibuat:** kerangka Three.js + Vite, satu rute 1,5 km dengan 7 perhentian, setir/gas/rem lewat keyboard dan sentuh, berhenti di halte, penumpang oleng, ongkos x kenyamanan, setoran, menang/kalah, main ulang, tabungan tersimpan.

**Tes:** 22 tes logika lulus. Enam bug yang sengaja dimasukkan semuanya tertangkap. Di pane preview: satu hari penuh sampai menang dan sampai kalah, main ulang, dan simpanan setelah muat ulang; tanpa error konsol. Ukuran 375x812, 667x375, dan 812x375 sudah dilihat.

**Kinerja (Mac milik user, lewat `ukurGambar`):** 6,2 ms per bingkai (tengah) dan 8,0 ms (p95) di kanvas 1420x1500; setara di atas 60 FPS. Satu bingkai tersendat 567 ms di awal pengukuran, belum diselidiki. 207 perintah gambar, 152 ribu segitiga. FPS nyata di layar belum tercatat karena pane dibatasi saat tersembunyi.

**Hasil supir otomatis, 20 hari:**

| Gaya | Menang | Uang/setoran | Nyaman |
|---|---|---|---|
| halus | 20 | 1,54 | 100% |
| biasa | 20 | 1,41 | 91% |
| halus, reaksi 0,25 dtk | 20 | 1,27 | 83% |
| halus, reaksi 0,30 dtk | 20 | 1,12 | 73% |
| satu halte terlewat | 14 | 1,03 | 100% |
| lambat (22 km/jam) | 15 | 1,05 | 100% |
| kasar | 0 | 0,15 | 11% |
| menempel trotoar | 0 | 0,04 | 3% |

**Berubah setelah tinjauan agen terpisah:** menggesek trotoar kini mengguncang penumpang (sebelumnya selalu menang), setir dilunakkan (sebelumnya reaksi manusia hampir selalu kalah), gas penuh kini membuat oleng, waktu 210 ke 225 detik, setoran 75% ke 65%.

**Belum dites:** HP asli (rasa setir, FPS, tombol sentuh dengan jari sungguhan), Safari dan Firefox, pesan kegagalan WebGL.

## 30 Des 2026 - Penilaian user atas Tahap 2

User: "kurang menarik", dan menunjuk Russia Drive (russiadrive.com) sebagai contoh. Kembali ke Tahap 0.

Yang terlihat di Russia Drive (dicoba sebentar, versi tanpa kekerasan): lingkungan perumahan dari peta OpenStreetMap yang bebas dijelajahi, suasana malam bersalju yang kuat, kamera luar dan dalam kabin, daftar pekerjaan bebas dipilih, bensin, garasi, pemain lain di jalan yang sama. Unduhan 62,8 MB. Pembuatnya menulis bahwa game itu memakai Three.js dan Claude Code, dan sebagian besar gambar serta modelnya dibuat dengan AI.

User memilih arah "kota bebas Indonesia". Konsep kedua ditulis di `KONSEP.md` dan menunggu persetujuan; belum ada kode.

User menyetujui konsep kedua: Jakarta, laptop dulu. Daftar unduhan Langkah A ada di `ASET.md`.

## 30 Des 2026 - Langkah A: satu blok Jakarta

**Dibuat:** blok sekitar 300 x 420 m dengan kerangka jalan Palmerah dari OSM (8 ruas, semua membentuk putaran), 696 bangunan, stasiun dan kereta lewat, 154 orang, 480 benda yang bisa tersenggol. Bus bergerak bebas (selip, rem tangan, mundur), kamera luar dan kabin dengan dua spion, wiper, sore/magrib/malam, hujan, jalan memantul, suara mesin dan hujan buatan.

**Ditambahkan di luar daftar Langkah A:** pilihan waktu (tombol T), kereta, dan orang di trotoar, karena blok tanpa itu terasa kosong.

**Tes:** 18 tes logika lulus. Tiga bug yang sengaja dimasukkan ke pengurung blok, tombol kembali, dan setir diam tertangkap semua.

**Kinerja di Mac user:** label di layar menunjukkan 60 FPS, bingkai terlama 18 ms, mutu tinggi, saat layar awal di pane. Selama menyetir belum tercatat, karena pane dibatasi sistem saat diuji. CPU di bawah 5 ms per bingkai. Emulasi ukuran HP: 60 FPS mutu rendah, tetapi memakai GPU Mac, bukan HP.

**Tinjauan agen terpisah:** 22 temuan, 21 terbukti dan diperbaiki. Yang terpenting: bus bisa keluar kota lewat sela bangunan, tombol R menaruh bus di luar blok atau menimpa mobil parkir, bus diam berputar saat setir ditahan, dan mutu gambar bisa turun permanen tanpa alasan.

**Belum dites:** HP asli, Safari dan Firefox, suara (tidak bisa didengar dari alat uji), rasa menyetir oleh manusia.

## 30 Des 2026 - Langkah B: penumpang, kernet, ngetem

User menilai Langkah A: "betah, lanjutkan".

**Dibuat:** orang melambai di pinggir jalan dengan label tujuan, naik lewat pintu depan, duduk atau berdiri di dalam (terlihat di spion), berseru "Kiri, Bang!", turun dan membayar. Ngetem di Pasar dan Stasiun. Kernet di pintu yang memberi tahu ada sewa, memandu mundur, dan mengomentari. Sepuluh tempat tujuan dengan papan nama, peta kecil, dan uang.

**Aturan ongkos:** Rp 2.000 ditambah Rp 12 per meter. Kebablasan atau bosan di jalan: bayar separuh. Kabur saat ngetem terlalu lama: tidak membayar. Kadang ada tip kalau halus dan cepat.

**Ngetem (simulasi):** bus penuh 26 orang dalam sekitar 65 detik; penumpang pertama kabur sesudah itu.

**Tes:** 32 tes lulus, sekitar 8 detik. Empat bug yang sengaja dimasukkan tertangkap.

**Tinjauan agen terpisah:** 20 temuan, semuanya terbukti dan diperbaiki (dua di antaranya sama). Yang terpenting: penumpang dari jalan samping selalu dianggap kebablasan, orang yang ditinggal berdiri di tengah jalan, dan tombol R bisa dipakai sebagai rem.

**Belum dites:** HP asli, suara, dan apakah iramanya menyenangkan. Uang belum disimpan; hilang saat halaman dimuat ulang.

## 30 Des 2026 - Langkah C: lalu lintas, Si Merah, siang-malam, cuaca

User menilai Langkah B: "seru, lanjut C".

**Dibuat:** 27 kendaraan (motor, mobil, angkot, bajaj) yang menyalip, mengalah, mengklakson, dan mundur bila buntu. Bus saingan "Si Merah" yang mencari, merebut, dan mengantar penumpang, dengan uangnya sendiri. Jam berjalan (sehari penuh sekitar 15 menit), hujan yang datang dan reda, jalan kering lebih mencengkeram, lebih banyak orang menunggu saat hujan.

**Tidak dikerjakan:** memperluas kota. `KONSEP.md` menyebut "kota penuh" di langkah ini; ditunda sampai user menilai persaingannya.

**Persaingan (simulasi 3 menit, supir otomatis sederhana, 2 acakan):** pemain Rp 3.500 dan Rp 11.000; Si Merah Rp 6.000 dan Rp 3.500. Terlalu sedikit untuk menyimpulkan keseimbangan; perlu dinilai user.

**Kinerja di Mac user:** label di layar menunjukkan 60 FPS, terlama 18 ms, mutu tinggi, saat permainan berjalan di magrib dan hujan. Sekitar 640 perintah gambar dan 465 ribu segitiga; mutu rendah 360 dan 284 ribu.

**Tes:** 45 tes. Tiga bug yang sengaja dimasukkan tertangkap (tes pertama untuk kepungan ternyata tidak membuktikan apa-apa dan diganti).

**Tinjauan agen terpisah:** 16 temuan, semuanya diperbaiki. Yang terpenting: bus bisa terkepung di jalan kampung dan tombol R menaruh bus di atas kendaraan.

**Belum dites:** HP asli, suara, dan permainan panjang oleh manusia.

## 31 Des 2026 - Langkah D: pangkalan

User menilai Langkah C: "seru, lanjut D".

**Dibuat:** uang tersimpan di browser bersama letak bus dan penumpangnya; setoran harian yang bisa dicicil; kekurangan menjadi utang tanpa bunga saat ganti hari jam 04.00; bensin, bon bensin, dan derek; ban, rem, mesin, bodi, dan lampu yang aus atau rusak; empat peningkatan bertingkat; cat, stiker kaca, lampu kabin, dan klakson. Garasi 3D dengan bus yang bisa diputar. Karat di bodi mengikuti keadaannya.

**Pendapat konsultan keuangan** (agen milik user) dipakai untuk istilah di layar, pemisahan biaya yang ditalangi, dan pasangan rumus saldo dan utang yang diuji.

**Perbedaan dari KONSEP:** utang besar mengunci modifikasi, bukan memberi "pekerjaan yang tidak enak", karena pekerjaan lain baru ada di Langkah E. Kursi menambah kesabaran penumpang, bukan jumlah tempat duduk.

**Tes:** 58 lulus, termasuk 1.500 transaksi acak dengan buku yang selalu cocok. Tiga bug yang sengaja dimasukkan tertangkap.

**Tinjauan agen terpisah:** 18 temuan, 17 terbukti dan diperbaiki. Yang terpenting: rem dan mesin yang ditingkatkan membuat penumpang lebih mual, uang bisa didapat dengan menggeser bus saat ngetem, penumpang hilang saat halaman dimuat ulang, dan tab kedua bisa menimpa simpanan.

**Belum dites:** HP asli, suara, dan keseimbangan harga oleh manusia.

## 31 Des 2026 - Perluasan kota

User memilih "Perluas kota" setelah Langkah D.

**Dibuat:** 13 jalan baru di barat, selatan, dan seberang rel (kerangka dari data OSM yang sudah diunduh, tanpa unduhan baru); dua perlintasan kereta dengan palang, lampu, dan lonceng; 9 tempat baru (Terminal, Plaza, Kampung Melati, Posyandu, Kolam Pancing, Pabrik, Taman Kota, Rumah Sakit, Pom Bensin); isi bensin di pom; peta kecil mengikuti bus dan peta besar (Q atau ketuk peta). Kota kini 1.456 bangunan dan 47 kendaraan; penumpang, tujuan, dan Si Merah disesuaikan supaya tetap dekat pemain.

**Tinjauan dua agen terpisah:** 14 temuan, semuanya terbukti dan diperbaiki. Yang terberat: kereta bisa menembus bus yang berhenti rapat di palang atau berekor di rel; mobil bisa berhenti di atas rel; penumpang yang turun di perlintasan menyeberangi rel; bibir kolam tercecer sampai ke jalan; pagar menjorok ke jalan; tembok berdiri di rel; harga di ajakan pom salah saat uang habis.

**Tes:** 74 lulus. Tiga perbaikan perlintasan (kereta dan bus, mobil di rel, penumpang turun) dibuktikan gagal bila perbaikannya dicabut. Uji banjir: bus tidak bisa keluar dari kota atau naik ke rel. Tembok berkurang dari 5.475 menjadi 1.035 potongan, `blok.json` dari 337 menjadi 225 KB.

**Kinerja:** logika 0,10 ms per langkah; label FPS di pane 60 FPS, mutu tinggi, saat pane tampil di Mac user. Jarak gambar dibatasi per mutu (170/270/480 m).

**Belum dites:** HP asli (FPS, memori, jari sungguhan), Safari dan Firefox, bunyi lonceng palang (hanya diperiksa dari kode), dan keseimbangan ekonomi di kota yang lebih luas saat dimainkan manusia.

## 31 Des 2026 - Kamera dari atas

User meminta busnya bisa dilihat dari atas tetapi tidak terlalu jauh. Tombol C kini bergilir: belakang, atas, kursi supir. Kamera atas setinggi 13-15 m, naik sedikit saat kencang, bisa digeser dengan mouse antara 10 dan 19 m. 74 tes lulus; dilihat di pane siang, malam, dan ukuran 812x375.

## 31 Des 2026 - Penumpang di kanan jalan menyeberang

User: penumpang di kanan jalan tidak mau datang; karena lalu lintas Indonesia di kiri, seharusnya ia menyeberang dulu ke kiri. Sebelumnya, di jalan besar orang di kanan memang tidak pernah naik.

Sekarang: mulai menyeberang bila bus terlihat dalam 70 m dan masih sempat, atau bila bus berhenti dalam 32 m. Ia menunggu kendaraan lewat, mengangkat tangan, dan kendaraan mengalah. Setelah sampai di trotoar kiri ia menunggu; kalau bus sudah berhenti di dekatnya, ia langsung ke pintu lewat depan moncong. Tidak menyeberang bila bus penuh atau terlalu dekat dan kencang. Kalimat kernet "putar balik" diganti.

Dua cacat ikut ditemukan dan diperbaiki: orang di tikungan terlambat dikenali berada di kanan, dan orang tersangkut belasan detik di antara moncong bus dan mobil parkir. 78 tes lulus; biaya logika tidak berubah (0,11 ms per langkah). Pendapatan akan naik karena calon penumpang di kedua sisi kini bisa naik; angka ekonomi belum disetel ulang.
