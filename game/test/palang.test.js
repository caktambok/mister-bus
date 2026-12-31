import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia, bisaIsiPom } from '../src/logic/dunia.js';
import { buatBus } from '../src/logic/bus.js';
import { letakKereta, diAntaraPalang } from '../src/logic/perlintasan.js';
import { jarakGaris } from '../src/logic/bidang.js';
import { Jalur } from '../src/logic/graf.js';
import { turunDari } from '../src/logic/angkutan.js';
import { buatUsaha, tawaranBensin, isiBensin } from '../src/logic/usaha.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;
const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };
const buat = () => { const d = buatDunia(DATA, K); d.lalulintas.semua = []; return d; };
const diRel = (d, l, geser = 0) => Object.assign(d.bus, buatBus(l.x + Math.sin(l.arah) * geser, l.z + Math.cos(l.arah) * geser, l.arah));

test('ada dua perlintasan; palang sudah turun sebelum kereta tiba dan naik setelah lewat, dari dua arah', () => {
  const d = buat();
  assert.equal(d.perlintasan.length, 2);
  const lewat = new Set();
  for (let i = 0; i < 260 / DT; i++) {
    langkahDunia(d, DIAM, DT);
    for (const l of d.perlintasan) {
      const r = d.kereta;
      if (r.tunggu > 0) continue;
      const { keSini, ekor } = letakKereta(d, l);
      if (keSini < 6 && ekor < 0) { assert.ok(l.tutup > 0.95, `${l.nama} tutup ${l.tutup}`); lewat.add(l.nama + r.arah); }
      if (ekor > 40) assert.ok(l.tutup < 0.1, `${l.nama} belum naik`);
    }
  }
  assert.equal(lewat.size, 4);
});

test('palang menahan bus dari luar, tetapi yang telanjur di rel bisa keluar', () => {
  for (const n of [0, 1]) for (const sisi of [-1, 1]) {
    const d = buat(), l = d.perlintasan[n];
    d.kereta.tunggu = 0;
    d.kereta.arah = 1;
    d.kereta.s = l.sRel[0] - 60;
    const p = l.palang[sisi < 0 ? 0 : 1];
    Object.assign(d.bus, buatBus(p.x + Math.sin(p.arah) * sisi * 9, p.z + Math.cos(p.arah) * sisi * 9, p.arah + (sisi > 0 ? Math.PI : 0)));
    for (let i = 0; i < 6 / DT; i++) langkahDunia(d, { ...DIAM, gas: i > 2.4 / DT }, DT);
    assert.equal(diAntaraPalang(l, d.bus.x, d.bus.z), false, 'menerobos palang');

    const e = buat(), q = e.perlintasan[n];
    diRel(e, q);
    e.kereta.tunggu = 0;
    e.kereta.arah = 1;
    e.kereta.s = q.sRel[0] - 100;
    for (let i = 0; i < 9 / DT; i++) langkahDunia(e, { ...DIAM, gas: true }, DT);
    assert.equal(diAntaraPalang(q, e.bus.x, e.bus.z), false, 'terkurung di rel');
  }
});

test('kereta mengerem dan tidak pernah menabrak bus yang mogok di rel, lalu jalan lagi', () => {
  for (const n of [0, 1]) for (const arah of [1, -1]) {
    const d = buat(), l = d.perlintasan[n];
    diRel(d, l);
    Object.assign(d.kereta, { tunggu: 0, arah, s: 1, v: K.kereta.laju });
    for (let i = 0; i < 70 / DT; i++) {
      langkahDunia(d, DIAM, DT);
      assert.ok(letakKereta(d, l).keSini > 5, `kereta ${letakKereta(d, l).keSini.toFixed(1)} m dari bus`);
    }
    assert.ok(d.kejadian.some((e) => e.jenis === 'bahayaKereta'));
    diRel(d, l, 30);
    const s = d.kereta.s;
    for (let i = 0; i < 8 / DT; i++) langkahDunia(d, DIAM, DT);
    assert.ok(d.kereta.s > s + 25);
  }
});

test('lalu lintas berhenti di palang dan tidak ada yang berada di rel saat kereta lewat', () => {
  const d = buatDunia(DATA, K, 2);
  let kena = 0, antre = 0;
  for (let i = 0; i < 220 / DT; i++) {
    langkahDunia(d, DIAM, DT);
    if (i % 12 || d.kereta.tunggu > 0) continue;
    for (const l of d.perlintasan) {
      const { keSini, ekor } = letakKereta(d, l);
      for (const v of d.lalulintas.semua) {
        if (v.antrePalang) antre++;
        if (keSini < 2 && ekor < 0 && d.blok.jarakRel(v.x, v.z) < 1.2 && Math.hypot(v.x - l.x, v.z - l.z) < 12) kena++;
      }
    }
  }
  assert.ok(antre > 0);
  assert.equal(kena, 0);
});

test('pom bensin melayani hanya bila bus berhenti di depannya dan tangkinya belum penuh', () => {
  const d = buat(), t = d.angkutan.tempat.find((q) => q.pom);
  Object.assign(d.bus, buatBus(t.x, t.z, t.arah));
  assert.equal(bisaIsiPom(d), true);
  d.usaha.bensin = 1;
  assert.equal(bisaIsiPom(d), false);
  d.usaha.bensin = 0.4;
  d.bus.u = 5;
  assert.equal(bisaIsiPom(d), false);
});

// Bagian badan bus yang berada di dalam gerbong yang sedang lewat
const tertabrak = (d, l) => {
  const { keSini, ekor } = letakKereta(d, l), rel = DATA.rel[d.kereta.arah > 0 ? 0 : 1], b = d.bus;
  if (d.kereta.tunggu > 0 || keSini > 0 || ekor > 0) return false;
  return [-0.5, -0.4, -0.25, 0, 0.25, 0.4, 0.5].some((n) => jarakGaris(b.x + Math.sin(b.arah) * K.bus.panjang * n, b.z + Math.cos(b.arah) * K.bus.panjang * n, rel).jarak < 1.15);
};

test('bus yang berhenti rapat di palang atau berekor di rel tidak ditembus kereta', () => {
  for (const n of [0, 1]) for (const sisi of [-1, 1]) for (const arah of [1, -1]) {
    // Hidung 0,05-0,7 m sebelum palang, lalu tancap gas saat kereta sudah lewat separuh
    for (const sela of [0.05, 0.25, 0.45, 0.7]) {
      const d = buat(), l = d.perlintasan[n], p = l.palang[sisi < 0 ? 0 : 1], u = K.bus.panjang / 2 + 0.12 + sela;
      Object.assign(d.bus, buatBus(p.x + Math.sin(p.arah) * sisi * u, p.z + Math.cos(p.arah) * sisi * u, p.arah + (sisi > 0 ? Math.PI : 0)));
      Object.assign(d.kereta, { tunggu: 0, arah, v: K.kereta.laju });
      d.kereta.s += letakKereta(d, l).keSini - 60;
      for (let i = 0; i < 12 / DT; i++) {
        langkahDunia(d, { ...DIAM, gas: letakKereta(d, l).keSini < -3 }, DT);
        assert.ok(!tertabrak(d, l), `${l.nama} sisi ${sisi} arah ${arah} sela ${sela}`);
      }
    }
    // Ekor atau hidung masih tertinggal di atas rel
    for (const geser of [5.6, 6.4, 6.8, 7.2]) {
      const d = buat(), l = d.perlintasan[n];
      diRel(d, l, sisi * geser);
      Object.assign(d.kereta, { tunggu: 0, arah, v: K.kereta.laju });
      d.kereta.s += letakKereta(d, l).keSini - 80;
      for (let i = 0; i < 9 / DT; i++) {
        langkahDunia(d, DIAM, DT);
        assert.ok(!tertabrak(d, l), `${l.nama} geser ${sisi * geser} arah ${arah}`);
      }
    }
  }
});

test('mobil tidak berhenti di atas rel walau jalan keluarnya dihalangi bus pemain', () => {
  const kena = [];
  for (const n of [0, 1]) for (const maju of [1, -1]) for (const geser of [0, 1.2]) {
    const d = buatDunia(DATA, K), l = d.perlintasan[n], L = d.lalulintas, r = L.graf.ruas.find((q) => q.jalan.nama === l.nama);
    // Pemain berhenti tepat setelah palang seberang, empat mobil datang dari jalan sebelah
    const h = l.arah + (maju > 0 ? 0 : Math.PI);
    Object.assign(d.bus, buatBus(l.x + Math.sin(h) * 12.5 + Math.cos(h) * geser, l.z + Math.cos(h) * 12.5 - Math.sin(h) * geser, h));
    const e = L.graf.simpul[maju > 0 ? r.A : r.B].keluar.find((q) => q.ruas !== r);
    const mobil = L.semua = L.semua.filter((v) => v.jenis === 'mobil' || v.jenis === 'angkot').slice(0, 4);
    mobil.forEach((v, i) => {
      v.jalur = new Jalur(d.blok, v.jalur.geserDi, v.jalur.potong);
      v.jalur.sambung({ ruas: e.ruas, arah: -e.arah });
      v.s = v.jalur.ujung - 2 - i * 7;
      v.jalur.sambung({ ruas: r, arah: maju });
      Object.assign(v, { v: 3, geser: 0, geserMau: 0 });
    });
    Object.assign(d.kereta, { tunggu: 0, arah: 1, s: l.sRel[0] - K.kereta.laju * 24, v: K.kereta.laju });
    for (let i = 0; i < 33 / DT; i++) {
      langkahDunia(d, DIAM, DT);
      const { keSini, ekor } = letakKereta(d, l);
      if (keSini < -1 && ekor < 0 && mobil.some((v) => jarakGaris(v.x, v.z, DATA.rel[0]).jarak < 2.1 && Math.hypot(v.x - l.x, v.z - l.z) < 12)) { kena.push(`${l.nama} ${maju} ${geser}`); break; }
    }
  }
  assert.deepEqual(kena, []);
});

test('penumpang yang turun di perlintasan tidak berjalan menyeberangi rel', () => {
  for (const n of [0, 1]) for (const sisi of [-1, 1]) for (let benih = 1; benih <= 4; benih++) {
    const d = buatDunia(DATA, K, benih), l = d.perlintasan[n];
    d.lalulintas.semua = [];
    diRel(d, l, sisi * (l.jarak + 5));
    d.bus.arah = l.arah + (sisi > 0 ? Math.PI : 0);
    const orang = d.angkutan.tunggu.slice(0, 5);
    for (const p of orang) turunDari(d, p, [d.bus.x + Math.cos(d.bus.arah) * 1.6, d.bus.z - Math.sin(d.bus.arah) * 1.6]);
    for (const p of orang) assert.ok(p.jejak.length && p.jejak.every((q) => d.blok.jarakRel(...q) > 3), `${l.nama} sisi ${sisi}`);
  }
});

test('pagar tidak menjorok ke jalan, dan tembok tinggi tidak berdiri di rel', () => {
  const { blok } = buat();
  for (const [x0, z0, x1, z1] of blok.pagar) assert.ok(blok.jarakJalan(x0, z0) > 0 && blok.jarakJalan(x1, z1) > 0, `pagar di ${x0.toFixed(1)}, ${z0.toFixed(1)}`);
  for (const [x0, z0, x1, z1, rendah] of [...blok.tembok, ...blok.sayap]) assert.ok(rendah || blok.jarakRel((x0 + x1) / 2, (z0 + z1) / 2) > 2);
  // Lahan pom bisa dimasuki, dan air kolam tidak dibelah pagar
  const [pom, kolam] = ['pom', 'kolam'].map((n) => DATA.terbuka.find((t) => t.nama === n));
  for (const [x0, z0, x1, z1] of blok.tembok) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    assert.ok(Math.hypot(x - pom.x, z - pom.z) > 9.5);
    assert.ok(Math.hypot(x - kolam.x, z - kolam.z) > kolam.r * 0.76);
  }
});

test('ajakan bensin menyebut jumlah yang benar-benar dibayar atau dibonkan', () => {
  for (const uang of [0, 400, 3200, 90000]) for (const bensin of [0, 0.05, 0.4, 1]) {
    const u = buatUsaha(K);
    Object.assign(u, { uang, bensin });
    const t = tawaranBensin(u, K), utang = u.utang;
    assert.equal(isiBensin(u, K), t.jumlah);
    assert.equal(u.utang > utang, t.bon);
  }
});
