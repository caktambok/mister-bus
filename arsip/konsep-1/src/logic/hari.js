import { KONFIG } from '../config.js';
import { buatAcak, jepit, campur } from './acak.js';
import { buatRute } from './rute.js';
import { buatBus, majukanBus, jarakTrotoar } from './bus.js';
import { buatPenumpang, ayunkan, ongkos } from './penumpang.js';

// Satu hari kerja. Fase: 'layan' (pintu terbuka), 'jalan', 'selesai'.
// Kejadian untuk layar ditumpuk di `hari.kejadian`; pemakainya yang mengosongkan.
export function buatHari(nomor, k = KONFIG) {
  const acak = buatAcak(nomor);
  const rute = buatRute(k.rute, k.jalan.transisiTikungan);
  const halte = rute.halte.map((h) => ({ ...h, menunggu: [], status: 'belum' }));

  // Tahap 2: semua orang turun di halte berikutnya. Tujuan yang berbeda-beda masuk di mekanik 3.
  const [sedikit, banyak] = k.penumpang.perHalte;
  let id = 0;
  let penuh = 0;
  for (let i = 0; i < halte.length - 1; i++) {
    const n = sedikit + Math.floor(acak() * (banyak - sedikit + 1));
    for (let j = 0; j < n; j++) halte[i].menunggu.push(buatPenumpang(id++, i, i + 1, acak, k));
    penuh += n * ongkos(halte[i + 1].s - halte[i].s, 1, k);
  }

  const hari = {
    nomor, k, rute, halte,
    setoran: Math.round((penuh * k.hari.porsiSetoran) / 1000) * 1000,
    ongkosPenuh: penuh,
    jumlahPenumpang: id,
    bus: buatBus(halte[0].s, k.jalan.setengahLebar - k.bus.lebar / 2 - 0.15),
    naik: [],
    uang: 0,
    waktu: 0,
    sisaWaktu: k.hari.waktu,
    berikut: 0, // halte yang sedang dituju atau dilayani
    fase: 'jalan',
    layanan: null,
    petunjuk: null, // saat berhenti tanpa dilayani: 'maju', 'jauh', atau 'lepas'
    catatan: { diantar: 0, hilang: 0, jumlahNyaman: 0, terlewat: 0, kapok: 0, pas: 0 },
    kejadian: [],
    hasil: null,
  };
  bukaPintu(hari, 1);
  return hari;
}

function tempatKosong(hari) {
  for (let t = 0; t < hari.k.penumpang.kapasitas; t++) {
    if (!hari.naik.some((p) => p.tempat === t)) return t;
  }
  return -1;
}

function bukaPintu(hari, mutu) {
  const { k, halte, berikut: i } = hari;
  const turun = hari.naik.filter((p) => p.tujuan <= i);
  hari.fase = 'layan';
  hari.petunjuk = null;
  hari.layanan = {
    mutu,
    jeda: campur(k.halte.detikPerOrangLambat, k.halte.detikPerOrangCepat, mutu),
    tunggu: k.halte.bukaPintu,
    turun,
    total: turun.length + halte[i].menunggu.length,
    selesai: 0,
    uang: 0, nyaman: 0, membayar: 0,
    menutup: false,
  };
  if (i > 0 && mutu >= k.halte.mutuPas) hari.catatan.pas++;
  hari.kejadian.push({ jenis: 'berhenti', halte: i, mutu });
}

function layani(hari, dt) {
  const { k, layanan: l, halte, berikut: i } = hari;
  l.tunggu -= dt;
  while (l.tunggu <= 0) {
    if (l.menutup) return tutupPintu(hari);

    if (l.turun.length) {
      const p = l.turun.shift();
      hari.naik.splice(hari.naik.indexOf(p), 1);
      let bayar = 0;
      if (p.tujuan === i) {
        bayar = ongkos(halte[i].s - halte[p.asal].s, p.nyaman, k);
        hari.uang += bayar;
        hari.catatan.hilang += ongkos(halte[i].s - halte[p.asal].s, 1, k) - bayar;
        hari.catatan.diantar++;
        hari.catatan.jumlahNyaman += p.nyaman;
        l.uang += bayar;
        l.nyaman += p.nyaman;
        l.membayar++;
      } else {
        hari.catatan.kapok++;
      }
      hari.kejadian.push({ jenis: 'turun', penumpang: p, halte: i, bayar });
    } else if (halte[i].menunggu.length && tempatKosong(hari) >= 0) {
      const p = halte[i].menunggu.shift();
      p.tempat = tempatKosong(hari);
      hari.naik.push(p);
      hari.kejadian.push({ jenis: 'naik', penumpang: p, halte: i });
    } else {
      l.menutup = true;
      l.tunggu += k.halte.tutupPintu;
      continue;
    }
    l.selesai++;
    l.tunggu += l.jeda;
  }
}

function tutupPintu(hari) {
  const l = hari.layanan;
  const i = hari.berikut;
  hari.halte[i].status = 'dilayani';
  hari.layanan = null;
  hari.kejadian.push({
    jenis: 'berangkat', halte: i, uang: l.uang, membayar: l.membayar,
    nyaman: l.membayar ? l.nyaman / l.membayar : null,
  });
  if (i === hari.halte.length - 1) return akhiri(hari, 'sampai');
  hari.fase = 'jalan';
  hari.berikut++;
}

function periksaHalte(hari) {
  const { k, bus, halte, berikut: i } = hari;
  const selisih = bus.s - halte[i].s;
  hari.petunjuk = null;

  if (selisih > k.halte.toleransi) {
    halte[i].status = 'terlewat';
    hari.catatan.terlewat += halte[i].menunggu.length;
    hari.kejadian.push({ jenis: 'terlewat', halte: i });
    if (i === halte.length - 1) return akhiri(hari, 'lewat');
    hari.berikut++;
    return;
  }
  if (bus.v > 0.02) return;
  if (selisih < -k.halte.toleransi) {
    // Moncong bus sudah di kotak, titik tengahnya belum
    if (selisih > -k.halte.toleransi - k.bus.panjang / 2) hari.petunjuk = 'maju';
    return;
  }

  const celah = jarakTrotoar(bus, k);
  if (celah > k.halte.jarakTrotoarMaks) {
    hari.petunjuk = k.halte.toleransi - selisih >= k.halte.ruangMerapat ? 'jauh' : 'lepas';
    return;
  }
  const { posisiPas, toleransi, jarakTrotoarPas, jarakTrotoarBuruk, bobotPosisi, bobotRapat } = k.halte;
  const melesetMaju = jepit((Math.abs(selisih) - posisiPas) / (toleransi - posisiPas), 0, 1);
  const melesetSamping = jepit((celah - jarakTrotoarPas) / (jarakTrotoarBuruk - jarakTrotoarPas), 0, 1);
  bukaPintu(hari, 1 - bobotPosisi * melesetMaju - bobotRapat * melesetSamping);
}

function akhiri(hari, alasan) {
  const c = hari.catatan;
  hari.fase = 'selesai';
  Object.assign(hari.bus, { v: 0, gas: 0, rem: 0, aMaju: 0, aSamping: 0, gesek: false });
  hari.layanan = null;
  hari.petunjuk = null;
  hari.hasil = {
    menang: hari.uang >= hari.setoran,
    alasan, // 'sampai', 'lewat' (terminal akhir terlewat), atau 'waktu'
    uang: hari.uang,
    setoran: hari.setoran,
    sisa: Math.max(0, hari.uang - hari.setoran),
    diantar: c.diantar,
    hilang: c.hilang,
    jumlahPenumpang: hari.jumlahPenumpang,
    nyaman: c.diantar ? c.jumlahNyaman / c.diantar : 0,
    pas: c.pas,
  };
  hari.kejadian.push({ jenis: 'selesai' });
}

export function langkahHari(hari, input, dt) {
  if (hari.fase === 'selesai') return;
  const { k, bus } = hari;

  hari.waktu += dt;
  // Jam berhenti begitu pintu terbuka di terminal akhir: yang sudah sampai pasti membayar
  const diTerminalAkhir = hari.fase === 'layan' && hari.berikut === hari.halte.length - 1;
  if (!diTerminalAkhir) hari.sisaWaktu = Math.max(0, hari.sisaWaktu - dt);
  if (hari.sisaWaktu === 0) return akhiri(hari, 'waktu');

  majukanBus(bus, input, hari.rute, k, dt, hari.fase === 'layan');
  const kasarTrotoar = bus.gesek ? Math.max(0, bus.v - k.penumpang.gesekAman) : 0;
  for (const p of hari.naik) {
    const tadinyaOleng = p.oleng;
    ayunkan(p, bus.aMaju, bus.aSamping, kasarTrotoar, k, dt);
    if (p.oleng && !tadinyaOleng) {
      const depan = p.condongDepan;
      const sebab = kasarTrotoar > 0 ? 'trotoar' : Math.abs(p.condongKiri) > Math.abs(depan) ? 'belok' : depan > 0 ? 'rem' : 'gas';
      hari.kejadian.push({ jenis: 'oleng', penumpang: p, sebab });
    }
  }

  if (hari.fase === 'layan') layani(hari, dt);
  else periksaHalte(hari);
}
