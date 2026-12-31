import { buatAcak } from './acak.js';
import { majukanOrang } from './orang.js';
import { keluarkan } from './benda.js';
import { kataKernet, pilihan, KATA } from './kernet.js';
import { buatTempat } from './tempat.js';
import { mulaiMenyeberang, langkahMenyeberang, lanjutMenyeberang } from './nyeberang.js';

export const PINTU = [1.35, 2.78]; // (kiri, maju) dari titik berat bus, di luar pintu depan

export function buatAngkutan(blok, k, benih = 17) {
  const a = {
    acak: buatAcak(benih), tempat: buatTempat(blok), nomor: 5000,
    tunggu: [], naik: [], pergi: [],
    uang: 0, diantar: 0, kecewa: 0, kebablasan: 0,
    diam: 0, jedaPintu: 0, ngetem: null, jedaDatang: 0, cekMuncul: 0,
    turunDari,
    tambahPenumpang(isi) { a.naik.push({ ...buatPenumpang(a, { x: 0, z: 0, arah: 0 }, isi.ke), keadaan: 'naik', payung: false, umurNaik: 1, ...isi }); },
    kernet: { sabarBicara: 2.5, terakhir: {}, mundur: null },
  };
  for (let i = 0; i < 400 && a.tunggu.length < k.angkutan.menunggu; i++) munculkan(a, blok, k, null);
  return a;
}

export const kapasitas = (k) => k.angkutan.kursi + k.angkutan.berdiri;

// Titik kosong di pinggir jalan, atau null
function pinggir(blok, j, s, sisi) {
  const d = sisi * (j.lebar / 2 + (j.jenis === 'aspal' ? 0.6 : 0.3));
  const p = blok.diJalan(j, s, d);
  if (blok.jarakJalan(p.x, p.z) < 0.15 || blok.padatDi(p.x, p.z, 0.35)) return null;
  // Menghadap ke jalan
  return { x: p.x, z: p.z, arah: p.arah + (sisi > 0 ? Math.PI / 2 : -Math.PI / 2) };
}

function buatPenumpang(a, p, tujuan) {
  return {
    id: a.nomor++, x: p.x, z: p.z, arah: p.arah, jejak: [[p.x, p.z]], tujuan: 0, laju: 0, kaget: 0, dx: 0, dz: 0,
    payung: a.acak() < 0.45, ke: tujuan, asal: [p.x, p.z], keadaan: 'tunggu', melambai: false,
    sabar: 1, nyaman: 1, kiri: null, jarakKiri: 0, tempatDuduk: -1, omel: false,
    condongDepan: 0, lajuDepan: 0, condongSisi: 0, lajuSisi: 0,
  };
}

function pilihTujuan(a, x, z, bukan = -1, jauh = 260) {
  // Tempat ramai lebih sering dituju
  for (let n = 0; n < 60; n++) {
    const ramai = a.tempat.filter((q) => q.ngetem);
    const t = a.acak() < 0.35 ? ramai[Math.floor(a.acak() * ramai.length)] : a.tempat[Math.floor(a.acak() * a.tempat.length)];
    const i = a.tempat.indexOf(t), d = Math.hypot(t.x - x, t.z - z);
    // Tujuan jauh boleh, tetapi jarang
    if (i !== bukan && d > 85 && a.acak() < Math.exp(-(d - 85) / jauh)) return i;
  }
  return -1;
}

function munculkan(a, blok, k, bus, dunia) {
  const daftar = blok.jalanDalam;
  // Jalan panjang mendapat lebih banyak orang; perlintasan tidak dipakai menunggu
  const berat = daftar.map((q) => (q.lintas ? 0 : blok.panjangJalan(q)));
  let undi = a.acak() * berat.reduce((p, q) => p + q, 0), n = 0;
  while (undi > berat[n]) undi -= berat[n++];
  const j = daftar[n];
  const L = blok.panjangJalan(j);
  const p = pinggir(blok, j, 8 + a.acak() * (L - 16), a.acak() < 0.5 ? 1 : -1);
  const d = p && bus ? Math.hypot(p.x - bus.x, p.z - bus.z) : 0;
  if (!p || (bus && (d < k.angkutan.munculJauh || (d > k.angkutan.munculDekat && a.acak() < 0.75 && !(dunia && Math.hypot(p.x - dunia.lalulintas.saingan.x, p.z - dunia.lalulintas.saingan.z) < 150))))) return;
  if (a.tunggu.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 16)) return;
  const t = pilihTujuan(a, p.x, p.z, -1, k.angkutan.jarakTujuan);
  if (t < 0) return;
  // Kadang berdua dengan tujuan sama
  a.tunggu.push(buatPenumpang(a, p, t));
  if (a.acak() < 0.3) a.tunggu.push(buatPenumpang(a, { x: p.x + 0.55 * Math.cos(p.arah), z: p.z - 0.55 * Math.sin(p.arah), arah: p.arah }, t));
}

export const titikBus = (bus, kiri, maju) => {
  const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
  return [bus.x + c * kiri + s * maju, bus.z - s * kiri + c * maju];
};

function tempatKosong(a, k) {
  const isi = new Set(a.naik.map((p) => p.tempatDuduk));
  for (let i = 0; i < kapasitas(k); i++) if (!isi.has(i)) return i;
  return -1;
}

const bulat = (n, k) => Math.round(n / k.angkutan.pembulatan) * k.angkutan.pembulatan;
export function ongkos(p, a, k) {
  const t = a.tempat[p.ke];
  return bulat(k.angkutan.ongkosDasar + Math.hypot(t.x - p.asal[0], t.z - p.asal[1]) * k.angkutan.ongkosPerMeter, k);
}

function kata(dunia, p, daftar, penting = 1) {
  // Beri jeda supaya satu rombongan tidak bicara serempak
  const a = dunia.angkutan;
  // Yang mendesak hanya ditahan bila orang lain baru saja menyerukan hal yang sama.
  const kunci = penting >= 3 ? `${p.kiri}${p.ke}` : '';
  if (dunia.waktu - (a.kataTerakhir ?? -99) < 2.2 && (penting < 3 || a.kunciTerakhir === kunci)) return;
  a.kataTerakhir = dunia.waktu;
  a.kunciTerakhir = kunci;
  daftar = pilihan(daftar, a.naik.length, dunia.k.angkutan);
  dunia.kejadian.push({ jenis: 'kata', siapa: 'penumpang', teks: daftar[Math.floor(a.acak() * daftar.length)].replaceAll('{t}', a.tempat[p.ke].nama), penting });
}

function serukan(dunia, p, sebab) {
  p.kiri = sebab;
  p.jarakKiri = dunia.bus.jarak;
  dunia.kejadian.push({ jenis: 'kiri', sebab });
  kata(dunia, p, sebab === 'bosan' ? KATA.bosan : KATA.kiri, 3);
}

function turunkan(dunia, p, sebab) {
  const { angkutan: a, k, bus, blok } = dunia;
  a.naik.splice(a.naik.indexOf(p), 1);
  const penuh = ongkos(p, a, k);
  let bayar = 0;
  if (sebab === 'kabur') {
    a.kecewa++;
    kata(dunia, p, KATA.kabur, 2);
  } else if (sebab === 'bosan') {
    if (bus.jarak - p.jarakNaik >= k.angkutan.jarakBosan) bayar = bulat(penuh * k.angkutan.potonganBosan, k);
    a.kecewa++;
  } else if (bus.jarak - p.jarakKiri > k.angkutan.toleransiKiri && Math.hypot(a.tempat[p.ke].x - bus.x, a.tempat[p.ke].z - bus.z) > k.angkutan.dekatTujuan) {
    bayar = bulat(penuh * k.angkutan.potonganLewat, k);
    a.kebablasan++;
    kata(dunia, p, KATA.kebablasan, 2);
  } else {
    bayar = penuh;
    a.diantar++;
    // Makin nyaman perjalanannya, makin sering dan makin besar tipnya
    const g = k.angkutan, puas = Math.max(0, (p.nyaman - g.nyamanTip) / (1 - g.nyamanTip));
    if (p.sabar > 0.3 && a.acak() < g.peluangTip * puas * (0.5 + 0.5 * dunia.usaha.kondisi.bodi)) {
      bayar += Math.max(k.angkutan.pembulatan, bulat(penuh * (g.bagianTip[0] + (g.bagianTip[1] - g.bagianTip[0]) * puas), k));
      kata(dunia, p, KATA.tip, 2);
    } else if (p.nyaman < 0.5) kata(dunia, p, KATA.mual, 2);
    else if (a.acak() < 0.35) kata(dunia, p, KATA.turun, 1);
  }
  a.uang += bayar;
  dunia.kejadian.push({ jenis: 'turun', sebab, bayar });

  turunDari(dunia, p, titikBus(bus, PINTU[0] + 0.25, PINTU[1]));
}

// Berjalan menjauh menyusuri tepi jalan setelah turun dari bus pemain atau saingan
export function turunDari(dunia, p, pintu) {
  const { angkutan: a, blok } = dunia;
  [p.x, p.z] = pintu;
  Object.assign(p, { kaget: 0, laju: 0, melambai: false });
  p.keadaan = 'pergi';
  p.umur = 0;
  p.payung = false;
  const j = blok.jalanTerdekat(p.x, p.z);
  const garis = { titik: j.jalan.titik };
  const s = blok.panjangJalan({ titik: j.jalan.titik.slice(0, j.i + 1) }) + j.t * 3;
  const sisi = -Math.cos(j.arah) * (p.x - j.x) + Math.sin(j.arah) * (p.z - j.z) > 0 ? 1 : -1;
  const acak = a.acak() < 0.5 ? 1 : -1;
  const L = blok.panjangJalan(garis);
  const d = sisi * (j.jalan.lebar / 2 + (j.jalan.jenis === 'aspal' ? 0.9 : 0.35));
  const susun = (arah) => [0, 4, 8, 12, 16, 20, 24].map((u) => blok.diJalan(garis, Math.max(1, Math.min(L - 1, s + arah * (u + 2))), d)).map((q) => [q.x, q.z]);
  const dekatRel = (t) => Math.min(...t.map((q) => blok.jarakRel(...q)));
  // Jangan menyeberangi rel: pilih arah yang menjauhinya
  p.jejak = susun(acak);
  if (dekatRel(p.jejak) < 3.2) {
    const lain = susun(-acak);
    if (blok.jarakRel(...lain.at(-1)) > blok.jarakRel(...p.jejak.at(-1)) || dekatRel(lain) >= 3.2) p.jejak = lain;
    const potong = blok.jarakRel(p.x, p.z) > 3.2 ? p.jejak.findIndex((q) => blok.jarakRel(...q) < 3.2) : -1;
    if (potong >= 0) p.jejak = potong ? p.jejak.slice(0, potong) : [[p.x, p.z]];
  }
  p.tujuan = 0;
  a.pergi.push(p);
}

function ayunkan(p, bus, k, dt) {
  const g = k.angkutan, w = g.ayun, r = 2 * g.redamAyun * w;
  p.lajuDepan += (w * w * (-bus.aMaju - p.condongDepan) - r * p.lajuDepan) * dt;
  p.lajuSisi += (w * w * (-bus.aSamping - p.condongSisi) - r * p.lajuSisi) * dt;
  p.condongDepan += p.lajuDepan * dt;
  p.condongSisi += p.lajuSisi * dt;
  const lebih = Math.hypot(p.condongDepan, p.condongSisi) - g.ambangOleng * (p.tempatDuduk < g.kursi ? 1.5 : 1) * (bus.sifat?.tahanOleng ?? 1);
  p.oleng = lebih > 0;
  if (p.oleng) p.nyaman = Math.max(0, p.nyaman - g.turunOleng * lebih * dt);
}

// Ayunan badan butuh langkah halus; sisanya cukup 30 kali per detik
const SELANG = 4;
export function langkahAngkutan(dunia, dt) {
  const { angkutan: a, bus, k } = dunia;
  for (const p of a.naik) ayunkan(p, bus, k, dt);
  a.hitung = (a.hitung ?? 0) + 1;
  if (a.hitung % SELANG === 0) aturAngkutan(dunia, dt * SELANG);
}

function aturAngkutan(dunia, dt) {
  const { angkutan: a, bus, blok, k } = dunia;
  const g = k.angkutan;
  const laju = Math.hypot(bus.u, bus.w);
  const berhenti = laju < g.lajuBerhenti;
  a.diam = berhenti ? a.diam + dt : 0;
  const pintu = titikBus(bus, ...PINTU);
  // Jarak pintu ke tepi jalan di sisi kiri bus; negatif berarti pintu sudah di atas trotoar
  const jalanKini = blok.jalanTerdekat(...pintu);
  const sejajar = Math.abs(Math.cos(jalanKini.arah - bus.arah)) > 0.6;
  const geser = (pintu[0] - jalanKini.x) * Math.cos(bus.arah) - (pintu[1] - jalanKini.z) * Math.sin(bus.arah);
  const keTepi = sejajar ? jalanKini.jalan.lebar / 2 - geser : -jalanKini.d;
  const sempit = jalanKini.jalan.jenis === 'beton';

  // ---- Yang menunggu dan yang sudah turun
  majukanOrang(a.tunggu.filter((p) => p.keadaan === 'tunggu' || p.keadaan === 'nyeberang'), bus, blok, k, dt, dunia.kejadian);
  majukanOrang(a.pergi, bus, blok, k, dt, dunia.kejadian);
  for (const p of a.tunggu) {
    const d = Math.hypot(p.x - bus.x, p.z - bus.z);
    // Yang menyeberang mengangkat tangan supaya kendaraan mengalah
    p.melambai = p.kaget <= 0 && ((p.keadaan === 'tunggu' && d < 42) || p.keadaan === 'nyeberang');
    if (d > 45) p.susul = false;
    if (p.melambai && !p.laju) {
      const beda = Math.atan2(bus.x - p.x, bus.z - p.z) - p.arah;
      p.arah += Math.atan2(Math.sin(beda), Math.cos(beda)) * (1 - Math.exp(-4 * dt));
    }
  }
  const seberang = { diam: a.diam, tepi: keTepi <= g.jarakTepi, muat: tempatKosong(a, k) >= 0 && dunia.waktu >= (a.tahanSampai ?? 0), pinggir, pintu };
  for (const p of a.tunggu) {
    if (p.keadaan === 'nyeberang') langkahMenyeberang(dunia, p, dt, seberang);
    else if (p.keadaan === 'tunggu' && (p.lirik = (p.lirik ?? (p.id % 8) * 0.03) - dt) <= 0) {
      p.lirik = 0.25;
      mulaiMenyeberang(dunia, p, seberang);
    }
  }
  for (let i = a.pergi.length - 1; i >= 0; i--) {
    const p = a.pergi[i];
    p.umur += dt;
    const jauh = Math.hypot(p.x - bus.x, p.z - bus.z) > 30;
    if (p.umur > 40 || (p.umur > 9 && jauh)) a.pergi.splice(i, 1);
    else if (p.tujuan === 0 && p.umur > 6) p.jejak = p.jejak.slice(-1); // sampai: berdiri di sana
  }
  if ((a.cekMuncul -= dt) <= 0) {
    a.cekMuncul = 0.35;
    // Yang menunggu terlalu jauh dari bus dan saingan digantikan orang di tempat lain
    const r = dunia.lalulintas.saingan;
    const i = a.tunggu.findIndex((p) => p.keadaan === 'tunggu' && Math.hypot(p.x - bus.x, p.z - bus.z) > 380 && Math.hypot(p.x - r.x, p.z - r.z) > 200);
    if (i >= 0 && a.acak() < 0.15) a.tunggu.splice(i, 1);
    if (a.tunggu.length < g.menunggu + k.alam.tambahMenunggu * dunia.alam.hujan) munculkan(a, blok, k, bus, dunia);
  }

  // ---- Penumpang di dalam
  const jalanBus = blok.jalanTerdekat(bus.x, bus.z).jalan;
  const omel = a.diam > g.maklumDiam ? g.bosanDiam : 1;
  for (const p of a.naik) {
    p.sabar = Math.max(0, p.sabar - (dt / (g.sabar * (bus.sifat?.sabar ?? 1))) * omel);
    if (!p.omel && p.sabar < g.mengomelDi && !p.kiri) {
      p.omel = true;
      // Jangan semua mengomel bersamaan
      if (dunia.waktu - (a.omelTerakhir ?? -99) > 6) {
        a.omelTerakhir = dunia.waktu;
        kata(dunia, p, a.diam > g.maklumDiam ? KATA.lamaNgetem : KATA.lamaJalan, 1);
      }
    }
    if (p.kiri) continue;
    const t = a.tempat[p.ke];
    // Hanya dihitung bila bus sudah di jalan yang sama, atau tinggal selangkah lagi
    const dt2 = Math.hypot(t.x - bus.x, t.z - bus.z);
    if (dt2 < 14 || (jalanBus.nama === t.jalan.nama && dt2 < g.seruKiri + laju * g.seruKiriPerLaju)) serukan(dunia, p, 'sampai');
    else if (p.sabar === 0 && a.diam < g.maklumDiam) serukan(dunia, p, 'bosan');
  }

  // ---- Ngetem
  const t = berhenti ? a.tempat.find((q) => q.ngetem && Math.hypot(q.x - bus.x, q.z - bus.z) < g.radiusNgetem) : null;
  a.salahSisi = !!t && keTepi > g.jarakTepi;
  if (t && !a.salahSisi && a.diam > 1.2) {
    if (a.ngetem !== t) {
      a.ngetem = t;
      a.jedaDatang = 0.6;
      dunia.kejadian.push({ jenis: 'ngetem', tempat: t.nama });
    }
    const calon = a.tunggu.filter((p) => p.panggil && Math.hypot(p.x - pintu[0], p.z - pintu[1]) < 60).length;
    if ((a.jedaDatang -= dt) <= 0 && calon < 10 && a.naik.length + calon < kapasitas(k)) {
      a.jedaDatang = g.jedaNgetem[0] + a.acak() * (g.jedaNgetem[1] - g.jedaNgetem[0]);
      datangkan(dunia, t);
    }
  } else {
    // Yang tadinya dipanggil kini menunggu seperti orang lain, dan boleh direbut
    if (a.ngetem) for (const p of a.tunggu) p.panggil = false;
    a.ngetem = null;
  }

  // ---- Naik dan turun, satu per satu lewat pintu depan
  a.jedaPintu -= dt;
  if (dunia.waktu < (a.tahanSampai ?? 0)) return kataKernet(dunia, dt, { laju, keTepi, pintu });
  if (!berhenti) {
    // Bus jalan lagi: yang sedang menghampiri kembali menunggu di tempatnya sekarang
    for (const p of a.tunggu) if (p.keadaan === 'menuju') {
      // Yang sudah turun ke jalan kembali ke tempatnya semula di trotoar
      p.keadaan = 'tunggu';
      if (blok.jarakJalan(p.x, p.z) > 0.1) { p.jejak = [[p.x, p.z]]; p.garis = null; p.lajuJalan = undefined; }
      else if (p.garis) lanjutMenyeberang(p);
    }
    a.tahan = false;
    return kataKernet(dunia, dt, { laju, keTepi, pintu });
  }

  const mauTurun = a.naik.filter((p) => p.kiri);
  const kabur = a.naik.find((p) => p.sabar === 0 && !p.kiri);
  if (mauTurun.length && keTepi > g.jarakTepi) {
    if (!a.tahan) {
      a.tahan = true;
      dunia.kejadian.push({ jenis: 'kata', siapa: 'kernet', teks: 'Minggir dulu, Bang! Jangan turun di tengah jalan.', penting: 3 });
    }
  } else if (a.jedaPintu <= 0 && (mauTurun.length || kabur)) {
    const p = mauTurun[0] ?? kabur;
    // Tidak betah menunggu ngetem: turun tanpa membayar
    turunkan(dunia, p, p.kiri ?? 'kabur');
    a.jedaPintu = g.jedaTurun;
  }

  for (let i = a.tunggu.length - 1; i >= 0; i--) {
    const p = a.tunggu[i];
    if (p.kaget > 0 || p.keadaan === 'direbut' || p.keadaan === 'nyeberang') continue;
    const J = Math.hypot(p.x - pintu[0], p.z - pintu[1]);
    const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
    const dx = p.x - bus.x, dz = p.z - bus.z;
    const kiri = dx * c - dz * s, maju = dx * s + dz * c;
    if (p.keadaan === 'tunggu') {
      // Di jalan besar hanya dari sisi kiri; di jalan kampung boleh menyeberang di depan bus
      const terjangkau = J < (p.susul ? g.jangkauSusul : g.jangkauNaik) + (p.panggil ? 60 : 0) && (kiri > 0.6 || sempit);
      if (terjangkau && a.diam > 0.35 && tempatKosong(a, k) >= 0) { p.keadaan = 'menuju'; p.lamaMenuju = p.selip = 0; p.posLama = null; }
      continue;
    }
    if (J > 75) { p.keadaan = 'tunggu'; continue; } // busnya sudah terlalu jauh
    // Menghampiri pintu, memutari moncong bila datang dari kanan
    let [tx, tz] = pintu;
    if (kiri < 1) {
      const L = k.bus.panjang / 2 + 0.7;
      [tx, tz] = maju < L - 0.1 && kiri < -0.2 ? titikBus(bus, Math.min(kiri, -1.6), L) : titikBus(bus, 1.6, L);
    }
    const ex = tx - p.x, ez = tz - p.z, E = Math.hypot(ex, ez);
    if (J < 0.45) {
      p.laju = 0;
      const n = tempatKosong(a, k);
      if (n < 0) { p.keadaan = 'tunggu'; continue; }
      if (a.jedaPintu > 0 || mauTurun.length) continue;
      a.tunggu.splice(i, 1);
      Object.assign(p, { keadaan: 'naik', jarakNaik: bus.jarak, tempatDuduk: n, payung: false, melambai: false, sabar: 1, dari: [p.x, p.z], umurNaik: 0, condongDepan: 0, condongSisi: 0, lajuDepan: 0, lajuSisi: 0 });
      a.naik.push(p);
      a.jedaPintu = g.jedaNaik;
      dunia.kejadian.push({ jenis: 'naik' });
      if (a.acak() < 0.5) kata(dunia, p, KATA.naik, 1);
    } else if (E > 0.02) {
      const laju2 = p.panggil && J > 5 ? g.lajuPanggil : g.lajuJalan;
      const v = Math.min(laju2 * dt, E);
      p.x += (ex / E) * v;
      p.z += (ez / E) * v;
      p.laju = laju2;
      p.arah = Math.atan2(ex, ez);
      // Menyusuri tiang dan mobil parkir. Kalau lama tersangkut, dibiarkan lewat supaya bus tidak menunggu selamanya.
      p.lamaMenuju = (p.lamaMenuju ?? 0) + dt;
      // Yang terjepit di antara moncong dan mobil parkir menyelip lewat
      if ((p.cekSelip = (p.cekSelip ?? 1) - dt) <= 0) {
        p.cekSelip = 1;
        if (p.posLama && Math.hypot(p.x - p.posLama[0], p.z - p.posLama[1]) < 0.3) p.selip = p.lamaMenuju + 2.5;
        p.posLama = [p.x, p.z];
      }
      // Tiang kecil dilewati saja.
      if (p.lamaMenuju < 16 && !(p.lamaMenuju < p.selip)) for (const b of blok.sekitar(p.x, p.z, 0.3)) if (b.poli) keluarkan(p, b);
    }
  }
  kataKernet(dunia, dt, { laju, keTepi, pintu });
}

// Orang yang datang menghampiri bus yang ngetem, dari kejauhan di sepanjang trotoar
function datangkan(dunia, t) {
  const { angkutan: a, blok, bus } = dunia;
  const garis = { titik: t.jalan.titik };
  const L = blok.panjangJalan(garis);
  const j = blok.jalanTerdekat(bus.x, bus.z, blok.jalanDalam);
  const s = blok.panjangJalan({ titik: j.jalan.titik.slice(0, j.i + 1) });
  const pintu = titikBus(bus, ...PINTU);
  const sisi = -Math.cos(j.arah) * (pintu[0] - j.x) + Math.sin(j.arah) * (pintu[1] - j.z) > 0 ? 1 : -1;
  for (let n = 0; n < 12; n++) {
    const q = s + (a.acak() < 0.5 ? 1 : -1) * (28 + a.acak() * 14);
    if (q < 4 || q > L - 4) continue;
    const p = pinggir(blok, garis.titik === j.jalan.titik ? j.jalan : t.jalan, q, sisi);
    if (!p) continue;
    const ke = pilihTujuan(a, p.x, p.z, a.tempat.indexOf(t));
    if (ke < 0) return;
    const b = buatPenumpang(a, p, ke);
    b.panggil = true;
    a.tunggu.push(b);
    return;
  }
}
