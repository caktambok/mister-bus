// Semua angka penyetel. Satuan: meter, detik, radian, kecuali disebut lain.
export const KONFIG = {
  langkah: 1 / 120,
  mulai: { x: -100, z: -92 }, // Jl. Pasar Lama; arah dan lajurnya mengikuti jalan

  bus: {
    panjang: 7.4, lebar: 2.2, tinggi: 2.85,
    sumbuDepan: 2.1, sumbuBelakang: 1.75, // dari titik berat ke as roda
    inersia: 5.2, // momen putar per kg

    tarikan: 2.9, daya: 21, // m/s2, dan batas tarikan = daya / laju
    tarikanMundur: 2, lajuMundurMaks: 4.5,
    rem: 7.5, remTangan: 3,
    hambatanTetap: 0.35, hambatanAngin: 0.004,
    pedalNaik: 0.45, pedalTurun: 0.2,

    setirMaks: 0.8, setirCepat: 0.13, // sudut roda terbesar saat pelan dan saat 15 m/s ke atas
    setirNaik: 1.8, setirPulang: 2.6, // rad/detik pada setirMaks
    kakuBan: 42, // gaya samping per radian selip, per kg
    cengkeram: 6.6, // m/s2 di aspal basah
    cengkeramRemTangan: 1.8,
    setirRemTangan: 0.25, // tambahan sudut setir saat rem tangan ditarik

    pegas: 7.5, redamPegas: 0.32, // ayunan bodi: frekuensi (rad/dtk) dan redaman
    miringPerG: 0.0085, angukPerG: 0.006, // radian per m/s2
  },

  tabrakan: { pantul: 0.18, gesek: 0.35, minimalSuara: 0.5 },
  jalan: { polisiTidur: 0.09, lebarPolisiTidur: 1.1, lubang: 0.09, kerb: 0.13 },
  benda: { gravitasi: 13, pantul: 0.35, gesek: 5, tidurDi: 0.08 },

  orang: { jarakMenghindar: 5.5, lari: 3.4, jalan: 1.05 },
  angkutan: {
    kursi: 20, berdiri: 6,
    menunggu: 40, // orang yang menunggu di seluruh blok pada satu waktu
    munculJauh: 48, munculDekat: 260, // sebagian besar muncul dalam jarak ini dari bus
    jarakTujuan: 260, // tujuan yang jauh makin jarang dipilih // orang baru hanya muncul sejauh ini dari bus
    lajuBerhenti: 0.45, // m/s; di bawah ini bus dianggap berhenti
    jangkauNaik: 5.6, // dari pintu depan
    lihatBus: 70, // calon penumpang di sisi kanan mulai menyeberang bila bus sedekat ini
    jangkauKanan: 32, jangkauSusul: 20, // dari pintu: mulai menyeberang saat bus berhenti, lalu berjalan ke pintu
    jarakTepi: 4.3, // pintu paling jauh sekian meter dari tepi jalan saat menurunkan orang
    jedaNaik: 0.55, jedaTurun: 0.75,
    lajuJalan: 2.3,
    lajuPanggil: 3.3, // berlari kecil menuju bus yang ngetem

    seruKiri: 26, seruKiriPerLaju: 1.3, // jarak ke tujuan saat berseru "Kiri!" (ditambah detik x laju)
    dekatTujuan: 32, // turun sedekat ini dari tujuannya selalu dianggap sampai
    toleransiKiri: 48, // selain itu, meter setelah berseru sebelum dianggap kebablasan
    potonganLewat: 0.5, potonganBosan: 0.5, // bagian ongkos yang tetap dibayar

    ongkosDasar: 2000, ongkosPerMeter: 12, pembulatan: 500,
    // Tip sebanding dengan ongkos dan kenyamanan; di bawah nyamanTip tidak ada tip
    peluangTip: 0.6, nyamanTip: 0.4, bagianTip: [0.15, 0.45],
    jarakBosan: 80, // meter; penumpang yang bosan sebelum terbawa sejauh ini tidak membayar

    sabar: 170, // detik dari sabar penuh sampai habis selama bus berjalan
    bosanDiam: 2.1, // pengali saat bus berhenti lebih lama dari `maklumDiam`
    maklumDiam: 9,
    mengomelDi: 0.4,

    radiusNgetem: 22, jedaNgetem: [1.5, 3.1], // detik antar orang yang datang selama ngetem

    ambangOleng: 2.6, turunOleng: 0.05, // ayunan (m/s2) dan nyaman yang hilang per detik per kelebihannya
    ayun: 4.6, redamAyun: 0.4,
  },

  usaha: {
    setoran: 60000, setoranPertama: 25000, tutupJam: 4,
    batasUtang: 150000, // di atas ini juragan melarang modifikasi
    derek: 15000,
    bensinAwal: 0.7, hargaBensin: 20000, // sekali isi penuh
    bensinPerMeter: 0.00028, bensinPerDetik: 0.00005, bonBensin: 0.25,
    radiusPangkalan: 17, radiusPom: 15,

    // 1 = bagus. Bus dimulai sebagai rongsokan.
    kondisiAwal: { ban: 0.55, rem: 0.6, mesin: 0.55, bodi: 0.3, lampuKiri: 1, lampuKanan: 0 },
    servis: { ban: 22000, rem: 16000, mesin: 28000, bodi: 35000, lampuKiri: 6000, lampuKanan: 6000 }, // harga dari rusak total
    aus: { ban: 1 / 15000, selip: 0.004, rem: 1 / 2600, mesin: 1 / 19000, bodi: 0.006, lampuPecah: 5 },

    // Harga tiap tingkat
    modif: { mesin: [45000, 90000, 170000], rem: [30000, 60000, 110000], suspensi: [35000, 70000, 130000], kursi: [30000, 60000, 110000] },
    gayaAwal: { cat: 'toska', stiker: 'polos', kabin: 'kuning', klakson: 'biasa' },
    gaya: {
      cat: [
        { id: 'toska', nama: 'Toska kusam', harga: 0, bawah: 0x4fb3a5, atas: 0xf6ecd0, garis: 0xd2452d },
        { id: 'biru', nama: 'Biru laut', harga: 25000, bawah: 0x1f5fa8, atas: 0xeef2f4, garis: 0xf2b632 },
        { id: 'kuning', nama: 'Kuning kunyit', harga: 25000, bawah: 0xe3a51c, atas: 0xfaf1d8, garis: 0x7a2b1d },
        { id: 'hijau', nama: 'Hijau daun', harga: 25000, bawah: 0x2f7d46, atas: 0xf1efd6, garis: 0xf0cf3a },
        { id: 'ungu', nama: 'Ungu manggis', harga: 40000, bawah: 0x5b2a66, atas: 0xf3dfe9, garis: 0xe86a92 },
        { id: 'hitam', nama: 'Hitam malam', harga: 60000, bawah: 0x1c2026, atas: 0x2f353d, garis: 0xe2572b },
      ],
      stiker: [
        { id: 'polos', nama: 'Tanpa stiker', harga: 0, teks: '' },
        { id: 'ibu', nama: 'Doa Ibu', harga: 8000, teks: 'DOA IBU' },
        { id: 'sabar', nama: 'Sabar, Ini Ujian', harga: 8000, teks: 'SABAR, INI UJIAN' },
        { id: 'pulang', nama: 'Pulang Malu', harga: 12000, teks: 'PULANG MALU, TAK PULANG RINDU' },
        { id: 'cicil', nama: 'Belum Lunas', harga: 12000, teks: 'MAAF, BELUM LUNAS' },
        { id: 'raja', nama: 'Raja Pasar Lama', harga: 20000, teks: 'RAJA PASAR LAMA' },
      ],
      kabin: [
        { id: 'kuning', nama: 'Bohlam kuning', harga: 0, warna: 0xffdfae },
        { id: 'putih', nama: 'Neon putih', harga: 10000, warna: 0xe8f4ff },
        { id: 'biru', nama: 'Biru dangdut', harga: 15000, warna: 0x4f8dff },
        { id: 'merah', nama: 'Merah muda', harga: 15000, warna: 0xff5fa2 },
        { id: 'hijau', nama: 'Hijau toska', harga: 15000, warna: 0x3fe0a8 },
      ],
      klakson: [
        { id: 'biasa', nama: 'Bawaan', harga: 0 },
        { id: 'kapal', nama: 'Kapal', harga: 15000 },
        { id: 'cempreng', nama: 'Cempreng', harga: 10000 },
        { id: 'lagu', nama: 'Lima nada', harga: 45000 },
      ],
    },
  },
  lalulintas: {
    kepadatan: 1.65, // pengali jumlah kendaraan
    muatSaingan: 20,
  },
  alam: {
    mulaiJam: 16.7, detikPerJam: 50, detikPerJamMalam: 20,
    hujanAwal: 150, lamaCuaca: [70, 160], lajuCuaca: 0.045, lajuKering: 0.012,
    cengkeramKering: 8.6, // m/s2; saat basah memakai bus.cengkeram
    tambahMenunggu: 7, // orang tambahan yang menunggu saat hujan deras
  },

  kereta: {
    jeda: 38, laju: 13, gerbong: 6, panjangGerbong: 19,
    palangTurun: 9, // detik sebelum kereta tiba
    jarakRem: 55, rem: 5, // kereta berhenti bila bus masih di atas rel
  },
};
