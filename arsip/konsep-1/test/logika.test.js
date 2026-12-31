import test from 'node:test';
import assert from 'node:assert/strict';
import { KONFIG as K } from '../src/config.js';
import { buatHari, langkahHari } from '../src/logic/hari.js';
import { buatBus, majukanBus } from '../src/logic/bus.js';
import { terapkanHasil } from '../src/simpanan.js';
import { buatRute } from '../src/logic/rute.js';
import { buatSupir, mainkan, SEMUA } from './supir.js';

const DIAM = { gas: false, rem: false, kiri: false, kanan: false };
const HARI = [1, 2, 3, 4, 5];

test('supir halus dan biasa memenuhi setoran, supir kasar tidak', () => {
  for (const n of HARI) {
    for (const gaya of ['halus', 'biasa']) {
      const { hasil } = mainkan(n, buatSupir(gaya)).hari;
      assert.equal(hasil.alasan, 'sampai', `${gaya} hari ${n}`);
      assert.ok(hasil.menang, `${gaya} hari ${n}`);
    }
    assert.equal(mainkan(n, buatSupir('kasar')).hari.hasil.menang, false, `kasar hari ${n}`);
  }
});

test('hari yang sama selalu sama', () => {
  const a = mainkan(3, buatSupir('biasa')).hari;
  const b = mainkan(3, buatSupir('biasa')).hari;
  assert.deepEqual(a.hasil, b.hasil);
  assert.notEqual(buatHari(1).ongkosPenuh, buatHari(2).ongkosPenuh);
});

test('bus yang diam kehabisan waktu dan kalah tanpa uang', () => {
  const { hasil } = mainkan(1, () => DIAM).hari;
  assert.equal(hasil.alasan, 'waktu');
  assert.equal(hasil.uang, 0);
  assert.equal(hasil.menang, false);
});

test('gas terus tanpa berhenti: semua halte terlewat, hari tetap berakhir', () => {
  const { hari, kejadian } = mainkan(1, () => ({ ...DIAM, gas: true }));
  assert.equal(hari.hasil.alasan, 'lewat');
  assert.equal(hari.uang, 0);
  assert.equal(kejadian.filter((e) => e.jenis === 'terlewat').length, hari.halte.length - 1);
});

test('halte terlewat: penumpangnya turun di halte berikut tanpa membayar', () => {
  const supir = buatSupir('halus');
  const { hari, kejadian } = mainkan(1, (h) => (h.berikut === 1 ? { ...supir(h), gas: h.bus.v < 12, rem: false } : supir(h)));
  const turun = kejadian.filter((e) => e.jenis === 'turun');
  const kapok = turun.filter((e) => e.bayar === 0);
  assert.ok(kapok.length > 0);
  assert.ok(kapok.every((e) => e.penumpang.asal === 0 && e.halte === 2));
  assert.equal(hari.catatan.kapok, kapok.length);
  // Setiap orang tercatat tepat satu kali
  const c = hari.catatan;
  assert.equal(c.diantar + c.kapok + c.terlewat + hari.naik.length, hari.jumlahPenumpang);
  assert.equal(hari.uang, turun.reduce((n, e) => n + e.bayar, 0));
});

test('isi bus tidak pernah melebihi kapasitas dan tempat tidak dobel', () => {
  const supir = buatSupir('biasa');
  mainkan(2, (h) => {
    assert.ok(h.naik.length <= K.penumpang.kapasitas);
    assert.equal(new Set(h.naik.map((p) => p.tempat)).size, h.naik.length);
    return supir(h);
  });
});

test('berhenti jauh dari trotoar tidak membuka pintu, tetapi memberi petunjuk', () => {
  const h = buatHari(1);
  while (h.fase === 'layan') langkahHari(h, DIAM, K.langkah);
  Object.assign(h.bus, { s: h.halte[1].s, d: -1.8, v: 0 });
  langkahHari(h, DIAM, K.langkah);
  assert.equal(h.fase, 'jalan');
  assert.equal(h.petunjuk, 'jauh');
  h.bus.s = h.halte[1].s + 5;
  langkahHari(h, DIAM, K.langkah);
  assert.equal(h.petunjuk, 'lepas');
  Object.assign(h.bus, { s: h.halte[1].s - K.halte.toleransi - 1, d: 2.5 });
  langkahHari(h, DIAM, K.langkah);
  assert.equal(h.petunjuk, 'maju');
  h.bus.s = h.halte[1].s;
  langkahHari(h, DIAM, K.langkah);
  assert.equal(h.fase, 'layan');
});

test('makin pas berhenti, makin cepat naik-turun', () => {
  const jeda = (ds, d) => {
    const h = buatHari(1);
    while (h.fase === 'layan') langkahHari(h, DIAM, K.langkah);
    Object.assign(h.bus, { s: h.halte[1].s + ds, d, v: 0 });
    langkahHari(h, DIAM, K.langkah);
    return h.layanan.jeda;
  };
  assert.ok(jeda(0, 2.6) < jeda(5, 2.6));
  assert.ok(jeda(0, 2.6) < jeda(0, 1.5));
});

test('rem penuh membuat oleng, rem bertahap tidak', () => {
  const kenyamanan = (tekan) => {
    const h = buatHari(1);
    while (h.fase === 'layan') langkahHari(h, DIAM, K.langkah);
    h.bus.d = 0;
    h.bus.v = 12;
    for (let i = 0; h.bus.v > 0 && i < 1200; i++) langkahHari(h, { ...DIAM, rem: tekan(h.bus) }, K.langkah);
    return Math.min(...h.naik.map((p) => p.nyaman));
  };
  assert.ok(kenyamanan(() => true) < 0.85);
  assert.ok(kenyamanan((b) => b.rem < 0.25) > 0.98);
});

test('bus tidak bisa keluar jalan atau menjadi NaN dengan input acak', () => {
  let benih = 9;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
  let input = DIAM;
  let i = 0;
  mainkan(4, (h) => {
    if (i++ % 20 === 0) input = { gas: acak() < 0.7, rem: acak() < 0.2, kiri: acak() < 0.4, kanan: acak() < 0.4 };
    assert.ok(Number.isFinite(h.bus.s + h.bus.d + h.bus.psi + h.bus.v));
    assert.ok(Math.abs(h.bus.d) <= K.jalan.setengahLebar - K.bus.lebar / 2 + 1e-9);
    assert.ok(h.bus.v >= 0);
    return input;
  });
});

test('gas dan rem bersamaan: rem yang menang', () => {
  const { rute } = buatHari(1);
  const bus = buatBus(50, 0);
  bus.v = 8;
  for (let i = 0; i < 60; i++) majukanBus(bus, { ...DIAM, gas: true, rem: true }, rute, K, K.langkah);
  assert.equal(bus.gas, 0);
  assert.ok(bus.v < 6);
});

test('rute tidak memotong dirinya sendiri dan halte ada di jalan lurus', () => {
  const { rute } = buatHari(1);
  const t = [];
  for (let s = 0; s <= rute.panjang; s += 5) t.push({ s, ...rute.titik(s) });
  for (const a of t) for (const b of t) {
    if (b.s - a.s > 90) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 45, `s ${a.s} dan ${b.s} terlalu dekat`);
  }
  for (const h of rute.halte) for (let u = -10; u <= 10; u += 2) assert.equal(rute.titik(h.s + u).kappa, 0, h.nama);
});

test('jumlah penunggu tidak melebihi kapasitas', () => {
  assert.ok(K.penumpang.perHalte[1] <= K.penumpang.kapasitas);
});

test('menang menambah tabungan dan hari; kalah mengulang hari', () => {
  assert.deepEqual(terapkanHasil({ hari: 2, tabungan: 500 }, { menang: true, sisa: 1000 }), { hari: 3, tabungan: 1500 });
  assert.deepEqual(terapkanHasil({ hari: 2, tabungan: 500 }, { menang: false, sisa: 0 }), { hari: 2, tabungan: 500 });
});

// Bus lurus di jalan lurus dengan penumpang di dalamnya
function siapJalan(ubah = {}) {
  const h = buatHari(1);
  while (h.fase === 'layan') langkahHari(h, DIAM, K.langkah);
  Object.assign(h.bus, { d: 0 }, ubah);
  return h;
}
const nyamanTerendah = (h) => Math.min(...h.naik.map((p) => p.nyaman));

test('gas penuh dari diam membuat oleng, gas bertahap tidak', () => {
  const coba = (gas) => {
    const h = siapJalan();
    for (let i = 0; i < 240; i++) langkahHari(h, { ...DIAM, gas: gas(h.bus) }, K.langkah);
    assert.ok(h.bus.v > 4);
    return h;
  };
  const kasar = coba(() => true);
  assert.ok(nyamanTerendah(kasar) < 1);
  assert.ok(kasar.kejadian.some((e) => e.jenis === 'oleng' && e.sebab === 'gas'));
  assert.equal(nyamanTerendah(coba((b) => b.gas < 0.6)), 1);
});

test('setir penuh di laju tinggi membuat oleng, di laju rendah tidak', () => {
  const coba = (v, detik) => {
    const h = siapJalan({ v, d: -2 });
    for (let i = 0; i < detik * 60; i++) {
      h.bus.v = v;
      langkahHari(h, { ...DIAM, kiri: true }, K.langkah);
      assert.equal(h.bus.gesek, false);
    }
    return h;
  };
  assert.ok(coba(12, 1.4).kejadian.some((e) => e.jenis === 'oleng' && e.sebab === 'belok'));
  assert.equal(nyamanTerendah(coba(4, 1.4)), 1);
});

test('menggesek trotoar mengguncang penumpang dan memperlambat; merapat pelan aman', () => {
  const coba = (v) => {
    const h = siapJalan({ v, d: 2.69 });
    for (let i = 0; i < 90; i++) langkahHari(h, { ...DIAM, kiri: true }, K.langkah);
    return h;
  };
  const cepat = coba(10);
  assert.ok(nyamanTerendah(cepat) < 0.95);
  assert.ok(cepat.bus.v < 8);
  assert.ok(nyamanTerendah(coba(2.5)) > 0.99);
});

test('menempel trotoar sepanjang hari tidak bisa menang', () => {
  for (const n of HARI) assert.equal(mainkan(n, SEMUA['nempel trotoar']()).hari.hasil.menang, false);
});

test('supir dengan reaksi manusia (0,25 dtk) masih bisa menang', () => {
  for (const n of HARI) assert.ok(mainkan(n, SEMUA['halus, reaksi 0,25']()).hari.hasil.menang, `hari ${n}`);
});

test('waktu habis saat penumpang turun di terminal akhir: semua tetap membayar', () => {
  const supir = buatSupir('halus');
  const { hari } = mainkan(1, (h) => {
    if (h.fase === 'layan' && h.berikut === h.halte.length - 1) h.sisaWaktu = Math.min(h.sisaWaktu, 0.5);
    return supir(h);
  });
  assert.equal(hari.hasil.alasan, 'sampai');
  assert.equal(hari.hasil.diantar, hari.jumlahPenumpang);
});

test('jarak dunia yang ditempuh sama dengan laju, juga di sisi dalam dan luar tikungan', () => {
  const rute = buatRute([{ lurus: 20 }, { belok: 90, radius: 40 }, { lurus: 20 }], 14);
  for (const d of [-2, 0, 2]) {
    const bus = buatBus(45, d);
    bus.v = 5;
    bus.setir = rute.titik(45).kappa;
    const a = { ...rute.posisi(bus.s, bus.d) };
    majukanBus(bus, DIAM, rute, K, K.langkah);
    const b = rute.posisi(bus.s, bus.d);
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) / (bus.v * K.langkah) - 1) < 0.01, `d ${d}`);
  }
});

test('bus penuh: sisanya tetap menunggu dan pintu tetap menutup', () => {
  const k = { ...K, penumpang: { ...K.penumpang, kapasitas: 4 } };
  const h = buatHari(1, k);
  const semula = h.halte[0].menunggu.length;
  for (let i = 0; i < 1200 && h.fase === 'layan'; i++) langkahHari(h, DIAM, K.langkah);
  assert.equal(h.fase, 'jalan');
  assert.equal(h.naik.length, 4);
  assert.equal(h.halte[0].menunggu.length, semula - 4);
});
