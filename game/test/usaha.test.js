import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia, bisaMasukPangkalan, derek, isiSimpanan } from '../src/logic/dunia.js';
import * as U from '../src/logic/usaha.js';
import { buatBus, majukanBus } from '../src/logic/bus.js';
import { lompatWaktu } from '../src/logic/alam.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;
const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };
const cocok = (u) => {
  assert.equal(U.saldoBuku(u.buku), u.uang, 'buku tidak cocok dengan saldo');
  assert.equal(U.utangBuku(u.buku), u.utang, 'buku tidak cocok dengan utang');
  for (const n of ['uang', 'utang', 'terbayar']) assert.ok(Number.isSafeInteger(u[n]) && u[n] >= 0, `${n} = ${u[n]}`);
  assert.ok(u.terbayar <= u.setoranHari);
};
const kaya = (n) => { const u = U.buatUsaha(K); U.terimaOngkos(u, n); return u; };

test('setoran bisa dicicil, tidak bisa lebih, dan kekurangannya menjadi utang saat tutup buku', () => {
  const u = kaya(20000);
  assert.equal(U.bayarSetoran(u, 5000), 5000);
  assert.equal(U.bayarSetoran(u), 15000);
  assert.equal(U.bayarSetoran(u), 0);
  cocok(u);
  assert.equal(U.tutupBuku(u, K), 5000);
  assert.equal(u.utang, 5000);
  assert.equal(u.setoranHari, K.usaha.setoran);
  assert.equal(u.terbayar, 0);
  assert.equal(u.kemarin.jadiUtang, 5000);
  U.terimaOngkos(u, 100000);
  assert.equal(U.bayarSetoran(u), 60000);
  assert.equal(U.bayarUtang(u), 5000);
  assert.equal(u.utang, 0);
  assert.equal(U.bayarUtang(u), 0);
  cocok(u);
});

test('1.500 transaksi acak: buku selalu cocok, tidak ada saldo minus, utang bertambah tepat sebesar kewajiban', () => {
  let n = 5;
  const acak = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const u = U.buatUsaha(K);
  let kewajiban = 0, dibayar = 0;
  for (let i = 0; i < 1500; i++) {
    const r = acak(), utang = u.utang, talangan = u.buku.talangan;
    if (r < 0.4) U.terimaOngkos(u, Math.floor(acak() * 60) * 500);
    else if (r < 0.5) U.bayarSetoran(u, acak() < 0.5 ? 10000 : undefined);
    else if (r < 0.58) dibayar += U.bayarUtang(u, acak() < 0.5 ? 10000 : undefined);
    else if (r < 0.68) { u.bensin = acak(); U.isiBensin(u, K); }
    else if (r < 0.78) { const b = U.BAGIAN[Math.floor(acak() * 6)]; u.kondisi[b] = acak(); U.servis(u, K, b); }
    else if (r < 0.86) U.pasangModif(u, K, ['mesin', 'rem', 'suspensi', 'kursi'][Math.floor(acak() * 4)]);
    else if (r < 0.93) { const j = ['cat', 'stiker', 'kabin', 'klakson'][Math.floor(acak() * 4)], d = K.usaha.gaya[j]; U.pakaiGaya(u, K, j, d[Math.floor(acak() * d.length)].id); }
    else if (r < 0.96) U.bayarDerek(u, K);
    else { cocok(u); kewajiban += U.tutupBuku(u, K); assert.equal(u.buku.saldoAwal, u.uang); }
    if (r < 0.96 && u.utang > utang) kewajiban += u.buku.talangan - talangan;
    cocok(u);
    assert.ok(u.bensin >= 0 && u.bensin <= 1);
  }
  assert.equal(u.utang, kewajiban - dibayar);
});

test('derek dan bon bensin tetap bisa walau tidak punya uang', () => {
  const u = U.buatUsaha(K);
  assert.equal(U.bayarDerek(u, K), K.usaha.derek);
  assert.equal(u.uang, 0);
  assert.equal(u.utang, K.usaha.derek);
  u.bensin = 0;
  assert.ok(U.isiBensin(u, K) > 0);
  assert.ok(u.bensin >= K.usaha.bonBensin);
  assert.equal(U.isiBensin(u, K), 0); // sudah cukup untuk narik, tidak bisa dibon terus
  cocok(u);
});

test('servis dan modifikasi: ditolak bila uang kurang atau utang besar, dan pengaruhnya nyata', () => {
  const u = U.buatUsaha(K);
  assert.equal(U.servis(u, K, 'mesin'), false);
  assert.equal(U.pasangModif(u, K, 'mesin'), false);
  U.terimaOngkos(u, 2000000);
  const awal = U.sifatBus(u);
  for (const b of U.BAGIAN) { const perlu = u.kondisi[b] < 1; assert.equal(U.servis(u, K, b), perlu, b); }
  const baru = U.sifatBus(u);
  for (const n of ['tarikan', 'rem', 'cengkeram']) assert.ok(baru[n] > awal[n], n);
  assert.equal(U.servis(u, K, 'mesin'), false); // sudah bagus, tidak ditagih lagi
  u.utang = K.usaha.batasUtang + 1;
  assert.equal(U.pasangModif(u, K, 'mesin'), false);
  u.utang = K.usaha.batasUtang;
  for (const j in K.usaha.modif) {
    for (let i = 0; i < 3; i++) assert.equal(U.pasangModif(u, K, j), true, `${j} ${i}`);
    assert.equal(U.pasangModif(u, K, j), false);
  }
  const jadi = U.sifatBus(u);
  assert.ok(jadi.tarikan > baru.tarikan && jadi.sabar > baru.sabar && jadi.tahanOleng > baru.tahanOleng && jadi.miring < baru.miring);
});

test('gaya yang sudah dibeli bisa dipakai lagi gratis', () => {
  const u = kaya(100000);
  assert.ok(U.pakaiGaya(u, K, 'cat', 'biru'));
  const sisa = u.uang;
  assert.ok(U.pakaiGaya(u, K, 'cat', 'toska'));
  assert.ok(U.pakaiGaya(u, K, 'cat', 'biru'));
  assert.equal(u.uang, sisa);
  assert.equal(U.pakaiGaya(u, K, 'cat', 'tidak-ada'), false);
});

test('bensin habis: bus hanya bisa didorong pelan, dan derek membawanya ke pangkalan', () => {
  const d = buatDunia(DATA, K);
  d.lalulintas.semua = [];
  d.usaha.bensin = 0.0001;
  for (let i = 0; i < 12 / DT; i++) langkahDunia(d, { ...DIAM, gas: true }, DT);
  assert.equal(d.usaha.bensin, 0);
  assert.ok(d.bus.u > 0.5 && d.bus.u < 2, `laju ${d.bus.u}`);
  assert.ok(d.kejadian.some((e) => e.jenis === 'bensinHabis'));
  assert.equal(bisaMasukPangkalan(d), false);
  derek(d);
  assert.equal(bisaMasukPangkalan(d), true);
  cocok(d.usaha);
});

test('mesin dan rem yang bagus terasa: lebih cepat dan berhenti lebih pendek', () => {
  const coba = (sifat) => {
    const b = Object.assign(buatBus(0, 0, 0), { sifat });
    for (let i = 0; i < 5 / DT; i++) majukanBus(b, { ...DIAM, gas: true }, K, DT);
    const v = b.u, z = b.z;
    b.u = 10;
    while (b.u > 0.05) majukanBus(b, { ...DIAM, rem: true }, K, DT);
    return [v, b.z - z];
  };
  const u = U.buatUsaha(K);
  const [v0, j0] = coba(U.sifatBus(u));
  for (const b of U.BAGIAN) u.kondisi[b] = 1;
  Object.assign(u.modif, { mesin: 3, rem: 3 });
  const [v1, j1] = coba(U.sifatBus(u));
  assert.ok(v1 > v0 * 1.2 && j1 < j0 * 0.85, `${v0} ${v1} ${j0} ${j1}`);
});

test('hari berganti sekali setelah jam 4, dan waktu tidak bisa dilompati selama belum setor', () => {
  const d = buatDunia(DATA, K);
  d.lalulintas.semua = [];
  const { alam, usaha: u } = d;
  Object.assign(alam, { jam: 23.9 });
  let ganti = 0;
  for (let i = 0; i < 100 / DT; i++) {
    langkahDunia(d, DIAM, DT);
    ganti += d.kejadian.splice(0).filter((e) => e.jenis === 'hariBaru').length;
  }
  assert.ok(alam.jam > 4 && alam.jam < 6);
  assert.equal(ganti, 1);
  assert.equal(u.hari, 2);
  assert.equal(u.utang, K.usaha.setoranPertama);
  alam.jam = 20;
  const lunas = () => U.sisaSetoran(u) === 0;
  assert.equal(lompatWaktu(alam, lunas), false);
  assert.equal(alam.jam, 20);
  U.terimaOngkos(u, 60000);
  U.bayarSetoran(u);
  assert.equal(lompatWaktu(alam, lunas), true);
  langkahDunia(d, DIAM, DT);
  assert.equal(u.hari, 3);
  assert.equal(u.utang, K.usaha.setoranPertama);
});

test('simpanan: utuh setelah dimuat, dan isi yang rusak tidak merusak permainan', () => {
  const d = buatDunia(DATA, K);
  const u = d.usaha;
  U.terimaOngkos(u, 300000);
  U.bayarSetoran(u, 9000);
  U.pasangModif(u, K, 'rem');
  U.pakaiGaya(u, K, 'cat', 'hitam');
  U.bayarDerek(u, K);
  d.alam.jam = 2;
  d.alam.hari = 2;
  const isi = JSON.parse(JSON.stringify({ usaha: u, alam: d.alam }));
  const e = buatDunia(DATA, K, undefined, isi);
  assert.deepEqual(JSON.parse(JSON.stringify(e.usaha)), isi.usaha);
  assert.equal(e.alam.jam, 2);
  assert.equal(e.alam.hari, 2);
  for (const rusak of [{}, { usaha: null }, { usaha: { uang: -5, utang: 'x', kondisi: { ban: NaN }, modif: { mesin: 99 }, gaya: { cat: 'zz' }, punya: 3, bensin: 7, hari: 1.5 }, alam: { jam: 99, hari: -4, hujan: 'a' } }]) {
    const f = buatDunia(DATA, K, undefined, rusak);
    cocok(f.usaha);
    assert.ok(f.usaha.modif.mesin <= 3 && f.usaha.gaya.cat === 'toska' && f.alam.jam < 24);
    for (let i = 0; i < 30; i++) langkahDunia(f, DIAM, DT);
    cocok(f.usaha);
  }
});

// Nyaman yang tersisa setelah gas penuh lalu rem penuh
function nyamanSetelahRem(u) {
  const d = buatDunia(DATA, K);
  d.lalulintas.semua = [];
  Object.assign(d.usaha, { kondisi: u.kondisi, modif: u.modif });
  d.angkutan.tambahPenumpang({ ke: 1, asal: [0, 0], jarakNaik: 0, tempatDuduk: K.angkutan.kursi });
  const p = d.angkutan.naik[0];
  p.ke = 5;
  Object.assign(d.bus, buatBus(d.bus.x, d.bus.z, d.bus.arah));
  langkahDunia(d, DIAM, DT);
  d.bus.u = 10;
  for (let i = 0; i < 3 / DT; i++) langkahDunia(d, { ...DIAM, rem: d.bus.u > 0.2 }, DT);
  return p.nyaman;
}
test('servis dan peningkatan tidak pernah membuat penumpang lebih oleng; suspensi paling menolong', () => {
  const u = U.buatUsaha(K);
  const awal = nyamanSetelahRem(u);
  for (const b of U.BAGIAN) u.kondisi[b] = 1;
  const servis = nyamanSetelahRem(u);
  u.modif.rem = 3;
  const rem = nyamanSetelahRem(u);
  u.modif.suspensi = 3;
  const per = nyamanSetelahRem(u);
  assert.ok(servis >= awal - 0.005 && rem >= servis - 0.005 && per > rem + 0.03, `${awal} ${servis} ${rem} ${per}`);
});

test('menggeser bus sedikit saat ngetem tidak menghasilkan uang', () => {
  const d = buatDunia(DATA, K);
  d.lalulintas.semua = [];
  const t = d.angkutan.tempat[0], g = t.jalan.lebar / 2 - 1.5;
  Object.assign(d.bus, buatBus(t.x + Math.cos(t.arah) * g, t.z - Math.sin(t.arah) * g, t.arah));
  let turun = 0;
  for (let i = 0; i < 170 / DT; i++) {
    const s = i * DT;
    const goyang = d.angkutan.naik.some((p) => p.sabar < 0.03);
    langkahDunia(d, { ...DIAM, gas: goyang && s % 4 < 0.6, rem: goyang && s % 4 > 2 && s % 4 < 2.6 }, DT);
    turun += d.kejadian.splice(0).filter((e) => e.jenis === 'turun').length;
  }
  assert.ok(turun > 3, `turun ${turun}`);
  assert.equal(d.usaha.uang, 0);
});

test('simpanan memulihkan letak bus dan penumpangnya', () => {
  const d = buatDunia(DATA, K);
  const t = d.angkutan.tempat[1], g = t.jalan.lebar / 2 - 1.5;
  Object.assign(d.bus, buatBus(t.x + Math.cos(t.arah) * g, t.z - Math.sin(t.arah) * g, t.arah));
  for (let i = 0; i < 40 / DT; i++) langkahDunia(d, DIAM, DT);
  assert.ok(d.angkutan.naik.length > 3);
  const isi = JSON.parse(JSON.stringify(isiSimpanan(d)));
  const e = buatDunia(DATA, K, undefined, isi);
  assert.equal(e.angkutan.naik.length, d.angkutan.naik.length);
  assert.deepEqual(e.angkutan.naik.map((p) => p.ke), d.angkutan.naik.map((p) => p.ke));
  assert.ok(Math.hypot(e.bus.x - d.bus.x, e.bus.z - d.bus.z) < 6);
  for (let i = 0; i < 60; i++) langkahDunia(e, DIAM, DT);
  // Isi rusak diabaikan
  const f = buatDunia(DATA, K, undefined, { ...isi, bus: { x: 'a' }, penumpang: [null, { ke: 99 }, { ke: 1, asal: [NaN, 0] }, { ke: 2, asal: [0, 0], sabar: 9 }] });
  assert.equal(f.angkutan.naik.length, 1);
  assert.equal(f.angkutan.naik[0].sabar, 1);
});

test('lampu pecah dikomentari kernet, dan derek tidak menyeret orang yang menghampiri', () => {
  const d = buatDunia(DATA, K);
  d.lalulintas.semua = [];
  d.usaha.kondisi.lampuKanan = 1;
  const p = d.blok.penutup[0], j = d.blok.kedalam(p);
  Object.assign(d.bus, buatBus(p.x + j[0] * 9, p.z + j[1] * 9, Math.atan2(-j[0], -j[1])), { u: 13 });
  for (let i = 0; i < 3 / DT; i++) langkahDunia(d, { ...DIAM, gas: true }, DT);
  assert.ok(d.kejadian.some((e) => e.jenis === 'lampuPecah'));
  assert.ok(d.kejadian.some((e) => e.topik === 'lampuPecah'));
  d.angkutan.tunggu.forEach((q) => { q.keadaan = 'menuju'; });
  derek(d);
  assert.ok(d.angkutan.tunggu.every((q) => q.keadaan === 'tunggu'));
});
