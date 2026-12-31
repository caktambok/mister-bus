import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia, kembaliKeJalan } from '../src/logic/dunia.js';
import { buatBus } from '../src/logic/bus.js';
import { kendaraanMenimpa, JENIS_KENDARAAN } from '../src/logic/lalulintas.js';
import { titikBus } from '../src/logic/angkutan.js';
import { titikDiBus } from '../src/logic/tabrakan.js';
import { langkahAlam, lompatWaktu, gantiCuaca, namaWaktu } from '../src/logic/alam.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;
const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };
const parkir = (d, n, tambah = 0) => {
  const t = d.angkutan.tempat[n];
  const g = t.jalan.jenis === 'aspal' ? t.jalan.lebar / 2 - 1.4 : t.jalan.lebar / 2 - 1.3;
  Object.assign(d.bus, buatBus(t.x + Math.cos(t.arah) * (g - tambah), t.z - Math.sin(t.arah) * (g - tambah), t.arah));
  // Singkirkan kendaraan yang kebetulan tertimpa
  d.lalulintas.semua = d.lalulintas.semua.filter((v) => v.jenis === 'bus' || Math.hypot(v.x - d.bus.x, v.z - d.bus.z) > 14);
};

test('jaringan jalan: semua simpang punya lanjutan, kendaraan sebanyak yang diminta', () => {
  const d = buatDunia(DATA, K);
  const g = d.lalulintas.graf;
  for (const s of g.simpul) assert.ok(s.keluar.length >= 2, `simpang ${s.x.toFixed(0)},${s.z.toFixed(0)}`);
  const diminta = Object.values(JENIS_KENDARAAN).reduce((n, j) => n + Math.ceil(j.jumlah * K.lalulintas.kepadatan), 0);
  assert.ok(d.lalulintas.semua.length >= diminta * 0.95, `${d.lalulintas.semua.length} dari ${diminta}`);
});

test('kendaraan tidak menabrak bus yang diam di tengah jalan, mereka membunyikan klakson', () => {
  const d = buatDunia(DATA, K);
  parkir(d, 7, 1.9); // di tengah Jl. Kenari yang sempit
  let klakson = 0;
  for (let i = 0; i < 300 / DT && klakson < 3; i++) {
    langkahDunia(d, DIAM, DT);
    for (const e of d.kejadian.splice(0)) { if (e.jenis === 'klaksonLain') klakson++; assert.notEqual(e.jenis, 'serempet'); }
  }
  assert.ok(klakson > 0);
});

test('menabrak mobil: keduanya terdorong, tidak saling menembus, energi tidak bertambah', () => {
  for (const jenis of ['mobil', 'motor', 'bus']) for (const v0 of [4, 12]) {
    const d = buatDunia(DATA, K);
    const v = d.lalulintas.semua.find((q) => q.jenis === jenis && d.blok.jalanTerdekat(q.x, q.z).jalan.jenis === 'aspal') ?? d.lalulintas.saingan;
    if (v.jenis === 'bus') {
      // Tunggu sampai di belakang saingan lapang, lalu tahan dia di situ
      const lapang = () => [6, 9, 12].every((m) => !d.blok.padatDi(v.x - Math.sin(v.arah) * m, v.z - Math.cos(v.arah) * m, 1.3)) && Math.abs(v.belok) < 0.05;
      for (let i = 0; i < 60 / DT && (i < 200 || !lapang()); i++) langkahDunia(d, DIAM, DT);
      d.kejadian.length = 0;
      v.tunggu = 9;
    }
    const s = Math.sin(v.arah), c = Math.cos(v.arah);
    Object.assign(d.bus, buatBus(v.x - s * 9, v.z - c * 9, v.arah), { u: v0 + v.v });
    let kena = false;
    for (let i = 0; i < 6 / DT && !(kena && i > 2.5 / DT); i++) {
      const u = d.bus.u;
      langkahDunia(d, { ...DIAM, gas: !kena }, DT);
      const e = d.kejadian.splice(0).find((q) => q.jenis === 'serempet');
      if (e) { kena = true; assert.ok(d.bus.u <= u + 0.1); }
      if (kena) assert.equal(titikDiBus(v.x, v.z, d.bus, K, -0.3), false, `${jenis} di dalam bus`);
      assert.ok(Math.hypot(v.kx, v.kz) < 3.6, `terdorong ${Math.hypot(v.kx, v.kz)}`);
    }
    assert.ok(kena, `${jenis} ${v0}`);
  }
});

test('saingan menjemput orang lebih dulu, mengantar, dan mendapat uang', () => {
  const d = buatDunia(DATA, K, 4);
  parkir(d, 0);
  let direbut = 0;
  for (let i = 0; i < 260 / DT; i++) {
    langkahDunia(d, DIAM, DT);
    direbut += d.kejadian.splice(0).filter((e) => e.jenis === 'direbut').length;
    const r = d.lalulintas.saingan;
    assert.ok(r.isi.length <= K.lalulintas.muatSaingan);
    assert.equal(new Set(r.isi.map((p) => p.tempatDuduk)).size, r.isi.length);
  }
  const r = d.lalulintas.saingan;
  assert.ok(direbut >= 6, `direbut ${direbut}`);
  assert.equal(direbut, r.direbut);
  assert.ok(r.uang > 0);
  assert.equal(d.angkutan.uang, 0);
  // Tidak ada yang tertinggal dalam keadaan menggantung
  for (const p of d.angkutan.tunggu) assert.ok(p.keadaan !== 'direbut' || Math.hypot(p.x - r.x, p.z - r.z) < 16);
});

test('orang yang sudah menghampiri pemain tidak bisa direbut, dan sebaliknya', () => {
  const d = buatDunia(DATA, K);
  const a = d.angkutan, p = a.tunggu.find((q) => d.blok.jalanTerdekat(q.x, q.z).jalan.jenis === 'aspal');
  p.keadaan = 'direbut';
  const b = buatBus(0, 0, p.arah - Math.PI / 2);
  const [dx, dz] = titikBus(b, 2.4, 2.78);
  Object.assign(d.bus, b, { x: p.x - dx, z: p.z - dz });
  Object.assign(d.lalulintas.saingan, { v: 0, tunggu: 99 });
  for (let i = 0; i < 3 / DT; i++) langkahDunia(d, DIAM, DT);
  assert.ok(!a.naik.includes(p));
});

test('jam berjalan melewati malam, cuaca berganti, dan jalan kering lebih mencengkeram', () => {
  const d = buatDunia(DATA, K);
  const alam = d.alam;
  const waktu = new Set(), hujan = new Set();
  for (let s = 0; s < 1200; s++) {
    langkahAlam(alam, K, 1);
    assert.ok(alam.jam >= 0 && alam.jam < 24 && alam.hujan >= 0 && alam.hujan <= 1 && alam.basah >= 0 && alam.basah <= 1);
    waktu.add(namaWaktu(alam.jam));
    hujan.add(alam.hujan < 0.05 ? 'reda' : alam.hujan > 0.7 ? 'deras' : 'sedang');
  }
  assert.deepEqual([...waktu].sort(), ['Magrib', 'Malam', 'Pagi', 'Siang', 'Sore']);
  assert.equal(hujan.size, 3);
  alam.basah = 0;
  langkahDunia(d, DIAM, DT);
  const kering = d.bus.cengkeram;
  alam.basah = 1;
  langkahDunia(d, DIAM, DT);
  assert.ok(kering > d.bus.cengkeram + 1);
  const j = namaWaktu(alam.jam);
  lompatWaktu(alam);
  assert.notEqual(namaWaktu(alam.jam), j);
  const h = alam.hujanMau;
  gantiCuaca(alam, K);
  assert.notEqual(alam.hujanMau, h);
});

test('bus yang lama diam di tengah jalan sempit tetap bisa keluar dari kepungan', () => {
  for (const [benih, n] of [[1, 7], [2, 7], [1, 4]]) {
    const d = buatDunia(DATA, K, benih);
    parkir(d, n, 2.4);
    for (let i = 0; i < 45 / DT; i++) langkahDunia(d, DIAM, DT);
    const [x, z] = [d.bus.x, d.bus.z];
    let jauh = 0;
    // Pemain yang tidak pandai: gas, lalu mundur, bergantian
    for (let i = 0; i < 40 / DT && jauh < 22; i++) {
      const maju = Math.floor((i * DT) / 10) % 2 === 0;
      const j = d.blok.jalanTerdekat(d.bus.x + Math.sin(d.bus.arah) * 6, d.bus.z + Math.cos(d.bus.arah) * 6);
      const e = Math.atan2(j.x - d.bus.x, j.z - d.bus.z) - d.bus.arah, sudut = Math.atan2(Math.sin(e), Math.cos(e));
      langkahDunia(d, { ...DIAM, gas: maju, rem: !maju, kiri: maju && sudut > 0.05, kanan: maju && sudut < -0.05 }, DT);
      jauh = Math.max(jauh, Math.hypot(d.bus.x - x, d.bus.z - z));
    }
    assert.ok(jauh >= 22, `benih ${benih} tempat ${n}: hanya bergeser ${jauh.toFixed(1)} m`);
  }
});

test('tombol kembali tidak menaruh bus di atas kendaraan', () => {
  const d = buatDunia(DATA, K);
  for (const v of [...d.lalulintas.semua]) for (const kiri of [3.2, -3.2]) {
    Object.assign(d.bus, buatBus(v.x + Math.cos(v.arah) * kiri, v.z - Math.sin(v.arah) * kiri, v.arah));
    kembaliKeJalan(d);
    assert.equal(kendaraanMenimpa(d, d.bus, 0.3).length, 0, v.jenis);
  }
});

test('saingan tidak mengambil orang yang tidak bisa ia antar', () => {
  const d = buatDunia(DATA, K, 4);
  const gudang = d.angkutan.tempat.findIndex((t) => t.nama === 'Gudang');
  d.angkutan.tunggu.forEach((p, i) => { if (i % 2) p.ke = gudang; });
  parkir(d, 5);
  for (let i = 0; i < 160 / DT; i++) langkahDunia(d, DIAM, DT);
  assert.equal(d.lalulintas.saingan.isi.filter((p) => p.ke === gudang).length, 0);
  assert.ok(d.lalulintas.saingan.direbut > 0);
});

test('kernet bilang reda hanya setelah hujan benar-benar berhenti', () => {
  const d = buatDunia(DATA, K);
  parkir(d, 5);
  Object.assign(d.alam, { hujanMau: 0, sisa: 999 });
  for (let i = 0; i < 40 / DT; i++) {
    langkahDunia(d, DIAM, DT);
    for (const e of d.kejadian.splice(0)) if (e.topik === 'reda') assert.ok(d.alam.hujan < 0.08, `hujan ${d.alam.hujan}`);
  }
});

test('kendaraan yang buntu di depan bus mundur memberi jalan', () => {
  let mundur = 0;
  for (const benih of [1, 2]) {
    const d = buatDunia(DATA, K, benih);
    parkir(d, 7, 2.4);
    const puncak = new Map();
    for (let i = 0; i < 50 / DT; i++) {
      langkahDunia(d, DIAM, DT);
      if (i % 30) continue;
      for (const v of d.lalulintas.semua) {
        puncak.set(v, Math.max(puncak.get(v) ?? v.s, v.s));
        mundur = Math.max(mundur, puncak.get(v) - v.s);
      }
    }
  }
  assert.ok(mundur > 2.5, `mundur terjauh ${mundur.toFixed(1)} m`);
});
