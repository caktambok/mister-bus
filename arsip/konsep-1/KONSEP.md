# Konsep: Narik (nama sementara)

Status: **disetujui user pada 30 Des 2026**. Dari user: supir bus, jemput dan antar penumpang, dapat uang, modifikasi bus. Tampilan 3D dipilih user pada 30 Des 2026. Selebihnya usulan AI. Semua angka adalah tebakan awal yang akan disetel lewat bot dan uji main.

## Inti
Kamu supir bus kota. Bawa penumpang sampai tujuan **tanpa membuat mereka terguncang**, penuhi setoran, lalu pakai sisa uang untuk membangun bus impianmu.

**Pembeda:** yang diuji adalah kehalusan menyetir. Penumpang terlihat berdiri dan bergoyang di dalam bus. Rem mendadak membuat mereka oleng dan ongkos berkurang; terlalu pelan membuat waktu habis.

## Tampilan dan kontrol
3D dengan Three.js, bergaya **miniatur low-poly**: bentuk sederhana, warna cerah, seperti kota mainan. Bukan simulator realistis; gaya ini ringan di HP dan membedakannya dari game bus lain.

- **Kamera:** dari belakang agak tinggi. Atap bus bisa dibuat tembus pandang supaya penumpang yang oleng terlihat. Di garasi, kamera berputar mengelilingi bus.
- **HP:** tombol kiri dan kanan di sisi kiri layar, REM dan GAS di sisi kanan, posisi mendatar.
- **Desktop:** panah atau WASD, spasi untuk rem.
- **Jalan:** satu rute dari terminal awal ke terminal akhir, dengan tikungan dan dua lajur. Bus bebas berpindah lajur, tetapi tidak bisa keluar dari rute.

## Satu hari kerja (sekitar 3 menit)
1. Berangkat dari terminal. Setiap calon penumpang menunjukkan halte tujuannya.
2. Menepi dan berhenti di halte. Makin pas dan makin rapat ke trotoar, makin cepat naik-turun.
3. Penumpang turun di tujuannya dan membayar: **ongkos jarak x kenyamanan**. Kalau haltenya terlewat, ia turun di halte berikutnya tanpa membayar.
4. Di jalan ada tikungan, lampu merah, lubang, dan kendaraan yang berhenti mendadak. Menikung terlalu kencang juga membuat penumpang oleng.
5. Sampai terminal akhir, uang dihitung.

**Menang:** uang mencapai setoran; sisanya masuk tabungan. **Kalah:** setoran tidak tercapai, tidak ada uang masuk, hari diulang. Bus dan modifikasi tidak pernah hilang.

## Garasi

| Jenis | Contoh | Pengaruh |
|---|---|---|
| Mesin | 3 tingkat | tarikan lebih kuat |
| Rem | 3 tingkat | berhenti lebih pendek tanpa mengguncang |
| Suspensi | 3 tingkat | lubang tidak terlalu terasa |
| Kursi | 3 tingkat | muat lebih banyak, tetapi bus lebih berat |
| Gaya | cat, garis, velg, lampu, klakson | hanya tampilan |

## Urutan pembuatan
1. Bus kotak di jalan kotak: gas, rem, belok, kamera, berhenti di halte *(Tahap 2, bersama setoran, menang, dan kalah)*
2. Kenyamanan: penumpang oleng saat gas, rem, atau belok kasar *(Tahap 2, karena inilah pembedanya)*
3. Penumpang dengan tujuan berbeda dan kapasitas bus
4. Lampu merah, lubang, kendaraan lain
5. Garasi: mesin, rem, suspensi, kursi
6. Garasi: gaya bus
7. Rute kedua: pegunungan dengan tanjakan

## Aturan teknis 3D
- Three.js + Vite. Gerak bus dihitung dengan rumus sendiri di `src/logic/`, tanpa mesin fisika, supaya bot bisa bermain tanpa gambar.
- Semua model disusun dari bentuk dasar lewat kode; tidak ada model unduhan di versi 1.
- Target: 60 FPS di laptop, minimal 30 FPS di HP kelas menengah. Diukur sejak Tahap 1. HP asli harus diuji oleh user.

## Tidak dibuat di versi 1
Kota terbuka, persimpangan bebas, tampilan dari kursi supir, grafis realistis, banyak pemain, akun, iklan, pembelian uang asli, unggah livery, merek atau PO bus asli.

## Risiko
- **Cepat berulang.** Ini keluhan umum pada game bus. Penangkalnya: ronde pendek, campuran penumpang yang berubah, dan rute baru.
- **Setir terasa kaku di layar sentuh.** Ini risiko terbesar 3D. Diuji di Tahap 2; kalau benar, tambahkan bantuan menjaga lajur sebelum garasi dibuat.
- **Berat di HP.** Kalau di bawah 30 FPS, kurangi bayangan dan jumlah objek sebelum menambah isi.
- **Pekerjaan membengkak.** Karena itu rute versi 1 hanya dua, bukan tiga.
- **Uang terlalu mudah atau sulit.** Bot mahir dan pemula mengukur berapa hari sampai modifikasi pertama. Target awal: 2 hari.

## Pembanding (hasil pencarian, gamenya tidak dimainkan)
- [Bus Simulator Indonesia](https://apps.apple.com/us/app/-/id6756402226): kota dan bus Indonesia, livery buatan sendiri. Tidak ditiru.
- [Bus Simulator: EVO](https://www.crazygames.com/game/bus-simulator-evo): jemput penumpang, uang untuk bus lebih baik. Rangkaian ini umum di genrenya.
- Keluhan berulang: [ulasan pemain Bus Driver](https://www.gamespot.com/bus-driver/user-reviews/2200-55834/) dan [ringkasan Gamebrain](https://gamebrain.co/game/bus-driver).
- Belum ditemukan game yang menggabungkan gaya miniatur, ongkos berdasarkan kenyamanan, dan modifikasi. Pencariannya singkat, jadi bukan bukti bahwa tidak ada.
