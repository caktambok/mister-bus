import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia, mintaKembali } from '../src/logic/dunia.js';
import { buatBus } from '../src/logic/bus.js';
import { ongkos, kapasitas, titikBus, PINTU } from '../src/logic/angkutan.js';
import { buatSupir, putaran } from './supir.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;
const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };
const jalan = (d, detik, input = DIAM) => { for (let i = 0; i < detik / DT; i++) langkahDunia(d, input, DT); };
const ambil = (d, jenis) => d.kejadian.filter((e) => e.jenis === jenis);

// Bus berhenti rapat di sisi jalan tempat seseorang menunggu, pintu sejajar orang itu
function hampiri(d, p) {
  const j = d.blok.jalanTerdekat(p.x, p.z);
  for (const arah of [j.arah, j.arah + Math.PI]) {
    const b = buatBus(0, 0, arah);
    const [dx, dz] = titikBus(b, 2.4, PINTU[1]);
    Object.assign(d.bus, b, { x: p.x - dx, z: p.z - dz });
    if (d.blok.jarakJalan(d.bus.x, d.bus.z) < -1) return;
  }
  assert.fail('tidak bisa menghampiri');
}
const penunggu = (d) => d.angkutan.tunggu.find((p) => d.angkutan.tempat.every((t) => !t.ngetem || Math.hypot(t.x - p.x, t.z - p.z) > 40) && d.blok.jalanTerdekat(p.x, p.z).jalan.jenis === 'aspal');

test('orang menunggu di luar jalan, tujuannya jauh, dan tidak ada yang muncul di dekat bus', () => {
  const d = buatDunia(DATA, K);
  assert.ok(d.angkutan.tunggu.length >= K.angkutan.menunggu);
  for (const p of d.angkutan.tunggu) {
    assert.ok(d.blok.jarakJalan(p.x, p.z) > 0);
    const t = d.angkutan.tempat[p.ke];
    assert.ok(Math.hypot(t.x - p.x, t.z - p.z) > 80);
  }
  const lama = new Set(d.angkutan.tunggu);
  d.angkutan.tunggu.length = 0;
  for (let i = 0; i < 30 / DT; i++) {
    langkahDunia(d, DIAM, DT);
    for (const p of d.angkutan.tunggu) if (!lama.has(p)) { lama.add(p); if (!p.panggil) assert.ok(Math.hypot(p.x - d.bus.x, p.z - d.bus.z) > K.angkutan.munculJauh - 2); }
  }
  assert.ok(d.angkutan.tunggu.length > 8);
});

test('melambai saat bus mendekat, naik setelah bus berhenti di dekatnya', () => {
  const d = buatDunia(DATA, K);
  const p = penunggu(d);
  hampiri(d, p);
  jalan(d, 0.2);
  assert.equal(p.melambai, true);
  jalan(d, 5);
  assert.equal(p.keadaan, 'naik');
  assert.ok(ambil(d, 'kata').some((e) => e.siapa === 'kernet'));
});

test('bus yang lewat tanpa berhenti tidak menaikkan siapa pun', () => {
  const d = buatDunia(DATA, K);
  const t = putaran(d.blok, ['Jl. Pasar Lama', 'Jl. Kenari', 'Jl. Tepi Rel']);
  const s = buatSupir(t, 8);
  for (let i = 0; i < 25 / DT; i++) { langkahDunia(d, { ...s(d), rem: false }, DT); if (d.bus.u > 1) assert.equal(d.angkutan.naik.length, 0); }
});

function naikkan(d) {
  const p = penunggu(d);
  hampiri(d, p);
  jalan(d, 5);
  assert.equal(p.keadaan, 'naik');
  for (const q of [...d.angkutan.naik]) if (q !== p) d.angkutan.naik.splice(d.angkutan.naik.indexOf(q), 1);
  d.kejadian.length = 0;
  return p;
}
// Pindahkan bus ke tepi jalan dekat suatu tempat
function keTempat(d, t, mundur = 0) {
  const g = t.jalan.jenis === 'aspal' ? t.jalan.lebar / 2 - 1.4 : 0.6;
  Object.assign(d.bus, buatBus(t.x + Math.cos(t.arah) * g - Math.sin(t.arah) * mundur, t.z - Math.sin(t.arah) * g - Math.cos(t.arah) * mundur, t.arah));
}

test('dekat tujuan berseru "Kiri!", turun setelah berhenti, dan membayar penuh', () => {
  const d = buatDunia(DATA, K);
  const p = naikkan(d);
  const penuh = ongkos(p, d.angkutan, K);
  keTempat(d, d.angkutan.tempat[p.ke], 8);
  d.bus.u = 3;
  jalan(d, 0.1);
  assert.equal(p.kiri, 'sampai');
  assert.equal(ambil(d, 'kiri').length, 1);
  assert.equal(d.angkutan.uang, 0);
  jalan(d, 4, { ...DIAM, rem: true });
  Object.assign(d.bus, { u: 0, mundur: false });
  assert.ok(!d.angkutan.naik.includes(p));
  assert.ok(d.angkutan.uang >= penuh && d.angkutan.uang <= penuh * (1 + K.angkutan.bagianTip[1]) + K.angkutan.pembulatan);
  assert.equal(d.angkutan.diantar, 1);
});

test('kebablasan: tetap turun, tetapi hanya membayar sebagian', () => {
  const d = buatDunia(DATA, K);
  const p = naikkan(d);
  const penuh = ongkos(p, d.angkutan, K);
  keTempat(d, d.angkutan.tempat[p.ke]);
  d.bus.u = 2;
  jalan(d, 0.05);
  assert.equal(p.kiri, 'sampai');
  const jarak = d.bus.jarak + K.angkutan.toleransiKiri + 5;
  // Baru berhenti jauh di depan tujuan, masih di jalan yang sama
  const t = d.angkutan.tempat[p.ke];
  keTempat(d, t, d.blok.jalanTerdekat(t.x + Math.sin(t.arah) * 45, t.z + Math.cos(t.arah) * 45, d.blok.jalanDalam).d < -1 ? -45 : 45);
  d.bus.jarak = jarak;
  jalan(d, 1.5);
  assert.equal(d.angkutan.kebablasan, 1);
  assert.ok(d.angkutan.uang > 0 && d.angkutan.uang < penuh * 0.65);
});

test('berhenti di tengah jalan besar: tidak ada yang turun sampai bus menepi', () => {
  const d = buatDunia(DATA, K);
  const p = naikkan(d);
  p.ke = 0; // Pasar, di jalan besar
  const t = d.angkutan.tempat[0];
  const kanan = -t.jalan.lebar / 2 + 1.4;
  Object.assign(d.bus, buatBus(t.x + Math.cos(t.arah) * kanan, t.z - Math.sin(t.arah) * kanan, t.arah));
  jalan(d, 3);
  assert.equal(p.kiri, 'sampai');
  assert.ok(d.angkutan.naik.includes(p));
  assert.ok(ambil(d, 'kata').some((e) => /Minggir/.test(e.teks)));
  keTempat(d, t);
  jalan(d, 2);
  assert.ok(!d.angkutan.naik.includes(p));
});

test('ngetem di pasar mengisi bus, tetapi terlalu lama membuat penumpang kabur tanpa membayar', () => {
  const d = buatDunia(DATA, K);
  keTempat(d, d.angkutan.tempat[0]);
  const isi = [];
  let kabur = null;
  for (let s = 10; s <= 240; s += 10) {
    jalan(d, 10);
    isi.push(d.angkutan.naik.length);
    assert.ok(d.angkutan.naik.length <= kapasitas(K));
    if (d.angkutan.kecewa) kabur ??= s;
  }
  assert.ok(isi[3] >= 6, `40 dtk: ${isi[3]}`);
  assert.ok(Math.max(...isi) >= K.angkutan.kursi, `tidak pernah penuh: ${isi}`);
  assert.ok(isi.findIndex((n) => n >= K.angkutan.kursi) * 10 < kabur + 10, `orang kabur (${kabur}) jauh sebelum penuh: ${isi}`);
  assert.ok(d.angkutan.kecewa > 0);
  assert.equal(d.angkutan.uang, 0);
  assert.equal(new Set(d.angkutan.naik.map((p) => p.tempatDuduk)).size, d.angkutan.naik.length);
  // Di luar titik ngetem tidak ada yang datang
  const e = buatDunia(DATA, K);
  e.angkutan.tunggu.length = 0;
  keTempat(e, e.angkutan.tempat[5]);
  jalan(e, 40);
  assert.equal(e.angkutan.naik.length, 0);
});

test('rem mendadak mengurangi kenyamanan yang berdiri lebih banyak daripada yang duduk', () => {
  const d = buatDunia(DATA, K);
  const p = naikkan(d);
  const q = { ...p, id: 9999, tempatDuduk: K.angkutan.kursi };
  d.angkutan.naik.push(q);
  Object.assign(d.bus, buatBus(-106, -55, 3.3), { u: 12 });
  p.ke = q.ke = 9;
  jalan(d, 1.2, { ...DIAM, rem: true });
  assert.ok(q.nyaman < 0.97, `berdiri ${q.nyaman}`);
  assert.ok(q.nyaman < p.nyaman);
});

test('ngetem dengan pintu di sisi yang salah: tidak ada yang datang, kernet menyuruh menepi', () => {
  const d = buatDunia(DATA, K);
  const t = d.angkutan.tempat[1];
  const kanan = -t.jalan.lebar / 2 + 1.5;
  Object.assign(d.bus, buatBus(t.x + Math.cos(t.arah) * kanan, t.z - Math.sin(t.arah) * kanan, t.arah));
  jalan(d, 20);
  assert.equal(d.angkutan.tunggu.filter((p) => p.panggil).length, 0);
  assert.ok(ambil(d, 'kata').some((e) => e.topik === 'pepet'));
  assert.ok(!ambil(d, 'kata').some((e) => e.topik === 'panggil'));
});

test('orang yang ditinggal saat menghampiri kembali ke trotoar', () => {
  for (let benih = 1; benih < 7; benih++) {
    const d = buatDunia(DATA, K, benih);
    const p = penunggu(d);
    hampiri(d, p);
    const s = Math.sin(d.bus.arah), c = Math.cos(d.bus.arah);
    d.bus.x -= c * 1.2;
    d.bus.z += s * 1.2;
    jalan(d, 1);
    if (p.keadaan === 'naik') continue;
    // Orang lebih dari 90 m dari bus dibekukan, jadi bus dipindah tidak terlalu jauh
    const j = d.blok.jalanDalam.flatMap((q) => q.titik).find(([x, z]) => { const r = Math.hypot(x - p.x, z - p.z); return r > 40 && r < 70; });
    Object.assign(d.bus, { x: j[0], z: j[1] });
    d.bus.u = 2;
    jalan(d, 8);
    assert.ok(d.blok.jarakJalan(p.x, p.z) > 0, `benih ${benih}: ${d.blok.jarakJalan(p.x, p.z)}`);
  }
});

test('dari jalan samping: seruan menunggu bus masuk jalan yang benar, dan berhenti di papan dibayar penuh', () => {
  for (const [rute, ke] of [[['Gg. Tikus', 'Jl. Tepi Rel'], 1], [['Jl. Pangkalan', 'Jl. Tepi Rel'], 9]]) for (const laju of [6, 10]) {
    const d = buatDunia(DATA, K);
    const p = naikkan(d);
    p.ke = ke;
    p.sabar = 1;
    const t = d.angkutan.tempat[ke];
    const j = d.blok.jalan.find((q) => q.nama === rute[0]);
    const jalur = [];
    for (let s = 12; s < d.blok.panjangJalan(j); s += 4) jalur.push(d.blok.diJalan(j, s));
    Object.assign(d.bus, buatBus(jalur[0].x, jalur[0].z, jalur[0].arah));
    const supir = buatSupir([...jalur.map((q) => [q.x, q.z]), [t.x, t.z]], laju);
    let berseruDi = null;
    for (let i = 0; i < 60 / DT && d.angkutan.naik.includes(p); i++) {
      const jauh = Math.hypot(t.x - d.bus.x, t.z - d.bus.z);
      langkahDunia(d, jauh < 9 ? { ...DIAM, rem: d.bus.u > 0.2 } : supir(d), DT);
      if (p.kiri && !berseruDi) berseruDi = d.blok.jalanTerdekat(d.bus.x, d.bus.z).jalan.nama;
      if (jauh < 9 && Math.abs(d.bus.u) < 0.4 && i % 240 === 0) keTempat(d, t); // rapatkan ke tepi
    }
    assert.equal(d.angkutan.kebablasan, 0, `${rute[0]} ${laju} m/s`);
    assert.equal(d.angkutan.diantar, 1, `${rute[0]} ${laju} m/s`);
    assert.equal(berseruDi, 'Jl. Tepi Rel');
  }
});

test('seruan kiri tetap terdengar walau penumpang lain baru bicara', () => {
  const d = buatDunia(DATA, K);
  const p = naikkan(d);
  d.angkutan.kataTerakhir = d.waktu;
  keTempat(d, d.angkutan.tempat[p.ke], 8);
  d.bus.u = 3;
  jalan(d, 0.1);
  assert.ok(ambil(d, 'kata').some((e) => e.siapa === 'penumpang' && e.penting === 3));
});

test('tombol kembali ditolak saat melaju, dan menahan naik-turun sebentar', () => {
  const d = buatDunia(DATA, K);
  d.bus.u = 10;
  assert.equal(mintaKembali(d), false);
  assert.equal(d.bus.u, 10);
  d.bus.u = 0;
  assert.equal(mintaKembali(d), true);
  assert.ok(d.angkutan.tahanSampai > d.waktu + 2);
});
