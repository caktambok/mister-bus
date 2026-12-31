# Konsep 2: bus tua di kota Indonesia (nama belum ada)

Status: **disetujui user pada 30 Des 2026.** Dari user: konsep pertama "kurang menarik", contoh yang disukai Russia Drive, arah yang dipilih "kota bebas Indonesia". Selebihnya usulan AI. Konsep pertama disimpan di `KONSEP-lama.md`.

## Inti
Kamu membawa bus kota tua berkeliling kampung kota menjelang malam, saat hujan baru turun. **Kota ini tempat yang enak didatangi, bukan ujian menyetir.** Kamu bebas ke mana saja; mencari penumpang adalah alasan untuk berkeliling.

**Pembeda:** kehidupan angkutan jalanan Indonesia. Penumpang melambai di mana saja, kernet berteriak dari pintu, kamu ngetem sambil waswas disalip bus saingan.

## Yang dilakukan pemain
1. **Berkeliling.** Jalan besar, jalan kampung, pasar, dan jalan pintas. Tidak ada garis yang wajib diikuti.
2. **Cari penumpang.** Orang melambai di pinggir jalan. Menepi, mereka naik.
3. **Ngetem atau jalan?** Menunggu di depan pasar membuat bus penuh, tetapi penumpang di dalam mulai mengomel dan bus saingan mengambil orang di depan.
4. **"Kiri, Bang!"** Penumpang minta turun mendadak. Menepi di dekat situ, mereka membayar. Kebablasan, mereka menggerutu dan membayar kurang.
5. **Pulang ke pangkalan** kapan saja. Bayar setoran, sisanya untuk bus.

**Kernet** adalah pemandu sekaligus hiburan: ia memberi tahu ada penumpang, jarak belakang saat mundur, dan mengomentari cara menyetirmu. Dialognya berupa teks dulu.

## Uang dan bus
- **Setoran tidak lagi menentukan menang atau kalah.** Kalau kurang, jadi utang ke juragan. Utang besar berarti ia memberi pekerjaan yang tidak enak. Hari tidak pernah diulang.
- **Bus bisa rusak dan dirawat:** bensin, ban, rem, lampu mati, bodi penyok. Busnya mulai dari rongsokan dan perlahan jadi kebanggaan.
- **Modifikasi:** mesin, rem, suspensi, kursi, cat, stiker, lampu, klakson.
- **Penumpang oleng tetap ada**, tetapi hanya mengubah tip dan omelan, bukan syarat menang.
- **Pekerjaan lain (nanti):** carter kondangan, antar anak sekolah, angkut dagangan pasar subuh.

## Suasana dan tampilan
- **Waktu dan cuaca:** sore, magrib, malam; cerah, mendung, hujan. Hujan membuat jalan licin dan mengilap, serta penumpang lebih banyak.
- **Yang membuatnya terasa Indonesia:** ruko dan rolling door, warung tenda berlampu, kabel semrawut, gapura gang, spanduk, motor di mana-mana, polisi tidur, genangan, pos ronda, kucing.
- **Kamera:** dari luar dan **dari kursi supir**, dengan spion yang memperlihatkan penumpang.
- **Gaya:** semi-realistis. Bentuk sederhana, tetapi tekstur, cahaya, dan hujannya meyakinkan. Kekuatannya di cahaya, bukan di jumlah detail.
- **Suara:** mesin diesel, hujan di atap, klakson, pasar, azan dari kejauhan, radio dengan musik buatan sendiri.

## Kota
- Satu lingkungan sekitar 1 x 1 km. Kerangka jalannya diambil dari OpenStreetMap, lalu dirapikan. Nama jalan, toko, dan trayek dikarang.
- Lalu lintas: motor, mobil, angkot, dan satu bus saingan. Orang berjalan di pinggir jalan.
- Tidak ada darah atau korban. Pejalan kaki selalu menghindar.

## Urutan pembuatan
Tiap langkah berakhir dengan **BERHENTI** supaya user mencobanya.

| Langkah | Isi | Lanjut hanya bila |
|---|---|---|
| A. Satu blok | Sekitar 300 x 300 m, hujan sore, menyetir bebas, tabrakan, kamera luar dan kabin, suara mesin dan hujan. **Tanpa uang, tanpa penumpang.** | User betah berkeliling 5 menit tanpa tujuan |
| B. Penumpang | Melambai, naik, "kiri!", kernet, ngetem, ongkos | User mau mengulang tanpa disuruh |
| C. Kota hidup | Kota penuh, lalu lintas, bus saingan, siang-malam, cuaca | Lancar di laptop dan HP |
| D. Pangkalan | Setoran, utang, perawatan, modifikasi | - |
| E. Isi | Pekerjaan lain, dan kota kedua bila masih diinginkan | - |

Kalau Langkah A tidak enak, konsep ini diubah lagi sebelum apa pun ditambahkan.

## Teknis
- Tetap Three.js + Vite, tanpa mesin fisika pihak ketiga. Bus bergerak bebas di bidang datar, ban bisa selip, dan tabrakan memakai bentuk sederhana.
- **Dipakai lagi:** ayunan penumpang, sebagian aturan uang, simpanan, kontrol, dan cara menguji dengan supir otomatis. **Dibuat ulang:** jalan, gerak bus, kota, bus, orang, dan papan informasi.
- **Aset luar diperbolehkan** (berbeda dari konsep pertama): hanya CC0, misalnya Poly Haven dan ambientCG, dan dicatat di `LISENSI.md`. Bangunan dan bus tetap disusun lewat kode, tekstur dari luar.
- **Unduhan:** Langkah A paling banyak 10 MB, kota lengkap 30 MB. Di internet 0,2 MB/dtk, 10 MB butuh hampir satu menit.
- **Kecepatan:** 60 FPS di laptop, minimal 30 FPS di HP kelas menengah dengan mutu gambar yang diturunkan otomatis.
- OpenStreetMap wajib dicantumkan di layar awal.

## Tidak dibuat di versi 1
Bermain bersama, akun, cerita berbab, kekerasan, turun dan berjalan kaki, gigi manual, suara kernet asli, merek atau PO bus asli, tempat ibadah dan instansi asli sebagai sasaran bercanda.

## Risiko
- **Kota terlihat kosong atau murahan.** Risiko terbesar. Karena itu Langkah A hanya satu blok, dan dinilai dari suasananya.
- **Tidak akan sekaya Russia Drive.** Game itu punya unduhan 63 MB dan jauh lebih banyak isi. Kita mengejar suasana yang kuat di tempat kecil.
- **Berat di HP.** Hujan, pantulan, dan lampu malam mahal. Diukur di HP asli sejak Langkah A.
- **Terlalu mirip.** Mobil, kota, tulisan, dialog, dan menu harus karya sendiri; yang diambil hanya gagasan umum menjelajahi kota.

## Keputusan user (30 Des 2026)
1. **Kota acuan: Jakarta.**
2. **Laptop dulu**; HP diukur di setiap langkah.
3. **Tekstur CC0:** daftarnya ditunjukkan dulu, baru diunduh setelah user bilang ya. Setiap unduhan baru diperlakukan sama.

## Sumber
- Lisensi peta: [pedoman atribusi OSM](https://osmfoundation.org/wiki/Attribution), [karya turunan](https://wiki.openstreetmap.org/wiki/Open_Data_License/Produced_Work_-_Guideline).
- Lisensi aset: [Poly Haven](https://polyhaven.com/license), [ambientCG](https://docs.ambientcg.com/license).
- Pembanding: [Russia Drive](https://www.russiadrive.com/) dicoba sebentar; [Angkot d'Game](https://microsoft.com/en-us/p/angkot-dgame/9p258x8lbvn4) dan [Bus Simulator Indonesia](https://apps.apple.com/app/id6756402226) hanya dibaca. Pencarian singkat tidak menemukan game dengan ngetem, kernet, dan setoran; itu bukan bukti bahwa tidak ada.
