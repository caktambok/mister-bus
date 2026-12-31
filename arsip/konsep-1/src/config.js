// Semua angka penyeimbang ada di sini. Satuan: meter, detik, rupiah, kecuali disebut lain.
export const KONFIG = {
  langkah: 1 / 60, // langkah waktu logika

  jalan: {
    setengahLebar: 3.9, // dua lajur searah
    tengahLajur: 1.8,
    transisiTikungan: 14, // panjang jalan sampai tikungan mencapai lengkung penuh
  },

  bus: {
    panjang: 9,
    lebar: 2.4,
    tarikan: 3, // m/s2 saat gas penuh dari diam
    daya: 24, // membatasi tarikan di kecepatan tinggi (tarikan = daya / v)
    hambatanTetap: 0.3,
    hambatanAngin: 0.0042,
    remMaks: 7, // m/s2 saat pedal rem penuh
    pedalGasNaik: 0.8, // detik dari kosong ke penuh selama tombol ditahan
    pedalGasTurun: 0.35,
    pedalRemNaik: 1.5,
    pedalRemTurun: 0.35,
    lembutBerhenti: 1.2, // m/s; di bawah ini rem melunak sendiri supaya tidak menyentak
    remPalingLunak: 0.35, // bagian rem yang tersisa tepat sebelum berhenti
    setirMaks: 1 / 13, // lengkung terbesar (1 / radius putar)
    sampingMaks: 3.2, // m/s2; membatasi setir di kecepatan tinggi
    setirNaik: 0.7, // detik dari lurus ke belok penuh
    setirTurun: 0.25,
    gesekTrotoar: 1.6, // perlambatan saat bodi menggesek trotoar
    lurusTrotoar: 5, // seberapa cepat trotoar meluruskan bus
  },

  penumpang: {
    kapasitas: 12,
    perHalte: [5, 9], // paling sedikit dan paling banyak yang menunggu
    ambangOleng: 2.7, // ayunan (setara m/s2) sebelum kenyamanan mulai turun
    variasiAmbang: 0.12,
    frekuensi: 4.6, // rad/s, seberapa cepat badan mengayun
    variasiFrekuensi: 0.12,
    redaman: 0.4, // di bawah 1 berarti badan sempat terlempar melewati titik seimbang
    lajuTurun: 0.065, // kenyamanan hilang per detik per kelebihan 1 m/s2
    gesekAman: 3, // m/s; merapat ke halte di bawah laju ini tidak mengganggu penumpang
    gesekTurun: 0.012, // kenyamanan hilang per detik per 1 m/s di atas gesekAman
  },

  halte: {
    toleransi: 7, // meter di depan atau belakang titik halte
    posisiPas: 1.5,
    jarakTrotoarPas: 0.45,
    jarakTrotoarBuruk: 1.6, // sejauh ini mutu merapat sudah nol
    jarakTrotoarMaks: 2.8, // lebih jauh dari ini pintu tidak dibuka
    ruangMerapat: 5, // meter zona yang masih dibutuhkan untuk merapat dari lajur kanan
    bobotPosisi: 0.5,
    bobotRapat: 0.5,
    mutuPas: 0.85,
    mutuCukup: 0.5,
    detikPerOrangCepat: 0.3,
    detikPerOrangLambat: 0.85,
    bukaPintu: 0.6,
    tutupPintu: 0.5,
  },

  hari: {
    waktu: 225,
    tarifPerMeter: 12, // per penumpang, saat kenyamanan 100%
    porsiSetoran: 0.65, // setoran = bagian ini dari ongkos penuh hari itu
  },

  // Rute dari terminal ke terminal. `belok` dalam derajat: positif ke kiri, negatif ke kanan.
  rute: [
    { lurus: 130, halte: 'Terminal Kenanga', di: 20, terminal: true },
    { belok: 50, radius: 60 },
    { lurus: 120, halte: 'Pasar', di: 72 },
    { belok: -75, radius: 50 },
    { lurus: 40 },
    { belok: 40, radius: 70 },
    { lurus: 110, halte: 'Sekolah', di: 65 },
    { belok: -60, radius: 55 },
    { lurus: 130, halte: 'Taman', di: 85 },
    { belok: 90, radius: 45 },
    { lurus: 110, halte: 'Stasiun', di: 68 },
    { belok: 35, radius: 80 },
    { lurus: 40 },
    { belok: -55, radius: 50 },
    { lurus: 120, halte: 'Rumah Sakit', di: 70 },
    { belok: -45, radius: 60 },
    { lurus: 125, halte: 'Terminal Cempaka', di: 90, terminal: true },
  ],
};
