import * as THREE from 'three';
import { Pembangun } from './pembangun.js';
import { kotakTerkecil, jarakGaris } from '../logic/bidang.js';
import { buatAcak } from '../logic/acak.js';
import { buatPapanPlaza, buatPapanTempat, buatPapan, buatIsiToko, buatKain, buatNamaGapura, buatSorot } from './tekstur.js';

const CAT = [0xe9dcc0, 0xd9b48a, 0xa9c4b4, 0xd98f78, 0xb7c6d2, 0xe6cf8c, 0xc9b7c4, 0xdfe0d6, 0x8fb0a6, 0xd7a25e, 0xb0705c, 0xc8d3b0];
const ROLLING = [0x8fa3ad, 0x5d7f91, 0xa8553f, 0x6f8b6c, 0xc9b98c, 0x9b9b96, 0x3f6f86];
const TERPAL = [0x1f5fa8, 0xc9501f, 0x2b7d4a, 0xd9a21d, 0xa52a26];
const MOBIL = [0x2d6cb0, 0xb63226, 0x2f8a55, 0xd1a62e, 0xe5e3dc];
const HANGAT = 0xffb469, PUTIH = 0xe6f2ff, KUNING = 0xffd08a;

export function buatBahan(tek) {
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, ...o });
  const terang = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
  return {
    cat: std({ map: tek.cat, roughness: 0.8 }),
    semen: std({ map: tek.semen, normalMap: tek.semenN, roughness: 0.75 }),
    batako: std({ map: tek.batako, normalMap: tek.batakoN }),
    rolling: std({ map: tek.rolling, normalMap: tek.rollingN, roughness: 0.5, metalness: 0.35 }),
    seng: std({ map: tek.seng, normalMap: tek.sengN, roughness: 0.48, metalness: 0.3, side: THREE.DoubleSide }),
    genting: std({ map: tek.genting, roughness: 0.6 }),
    polos: std({ roughness: 0.6 }),
    kain: std({ roughness: 0.55, side: THREE.DoubleSide }),
    besi: std({ roughness: 0.42, metalness: 0.65 }),
    mobil: std({ roughness: 0.2, metalness: 0.1, envMapIntensity: 1.6 }),
    kaca: std({ roughness: 0.08, metalness: 0.2, envMapIntensity: 1.8 }),
    air: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.05, envMapIntensity: 2.2, polygonOffset: true, polygonOffsetFactor: -2 }),
    marka: std({ map: tek.beton, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    daun: std({ roughness: 0.55, flatShading: true }),
    papan: terang({ map: buatPapan() }),
    toko: terang({ map: buatIsiToko() }),
    kainTulis: std({ map: buatKain(), roughness: 0.6, side: THREE.DoubleSide }),
    lampu: terang({}),
    sorot: terang({ map: buatSorot(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4 }),
  };
}

const PUNYA_BAYANGAN = new Set(['cat', 'semen', 'batako', 'seng', 'genting', 'kain', 'mobil', 'daun']);
const HALUS = new Set(['besi', 'marka', 'air', 'polos', 'rolling']);

export function buatKota(blok, isi, bahan) {
  const b = new Pembangun();
  const acak = buatAcak(2024);
  const antara = (x, y) => x + (y - x) * acak();
  const pilih = (d) => d[Math.floor(acak() * d.length)];
  const lampu = []; // { x, y, z, warna, kuat, besar }
  const kabel = [];
  const grup = new THREE.Group();

  function nyala(u, y, v, warna, kuat = 1, besar = 1, titik = true) {
    const [x, Y, z] = b.t(u, y, v);
    lampu.push({ x, y: Y, z, warna, kuat, besar, titik });
  }
  // Cahaya yang jatuh di tanah
  function kolam(u, v, r, warna, terang) {
    b.sisi('sorot', b.t(u - r, 0.035, v + r), b.t(u + r, 0.035, v + r), b.t(u + r, 0.035, v - r), b.t(u - r, 0.035, v - r), [0, 0, 1, 1], warna, terang);
  }
  function bola(bhn, u, y, v, r, warna, gepeng = 0.8) {
    const p = (i, j) => {
      const a = (i / 7) * Math.PI * 2, e = (j / 4) * Math.PI - Math.PI / 2;
      const g = r * (0.85 + 0.3 * Math.abs(Math.sin(i * 12.9 + j * 7.7 + u * 3)));
      return b.t(u + Math.cos(a) * Math.cos(e) * g, y + Math.sin(e) * r * gepeng, v - Math.sin(a) * Math.cos(e) * g);
    };
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
      const k = (i + 1) % 7;
      b.sisi(bhn, p(i, j), p(k, j), p(k, j + 1), p(i, j + 1), [0, 0, 1, 1], warna, 0.55 + j * 0.16);
    }
  }

  // ---- Bangunan
  function muka(L, lantai, tl, gaya, warna) {
    const T = lantai * tl;
    b.tegak(gaya, 0, 0, 0, L, T, [0, 0, L / 3, T / 3], warna);
    // Lantai bawah dibagi beberapa petak
    const petak = Math.max(1, Math.round(L / 3.6));
    const w = L / petak;
    for (let i = 0; i < petak; i++) {
      const u = i * w, r = acak();
      const toko = r < 0.42, tutup = r < 0.78;
      if (toko) {
        const a = Math.floor(acak() * 8), ax = (a % 4) / 4, ay = 1 - (Math.floor(a / 4) + 1) / 2;
        const dingin = a % 3 === 1;
        b.tegak('toko', u + 0.15, 0.12, 0.03, w - 0.3, 2.5, [ax + 0.004, ay + 0.004, ax + 0.246, ay + 0.496], 0xffffff, 1.35);
        nyala(u + w / 2, 2.2, 0.5, dingin ? PUTIH : HANGAT, 1.1, 0.9);
        kolam(u + w / 2, 1.2, 2.7, dingin ? 0xbfd8e6 : HANGAT, 0.22);
      } else if (tutup) {
        b.tegak('rolling', u + 0.15, 0.08, 0.03, w - 0.3, 2.55, [0, 0, (w - 0.3) / 2.2, 1.15], pilih(ROLLING));
      } else {
        b.tegak('polos', u + w * 0.2, 0.1, 0.03, 0.95, 2.1, undefined, pilih([0x5a3a26, 0x3d5a52, 0x6b4a2c]));
        jendela(u + w * 0.55, 1, w * 0.36, 1.1, 0.5);
      }
      // Kusen di sekeliling petak
      for (const q of [u + 0.08, u + w - 0.08]) b.balok('semen', q, 0, 0.06, 0.16, 2.75, 0.14, 0xb9b2a6);
      if (tutup) {
        // Kanopi seng atau terpal
        const d = antara(1, 1.7), y = antara(2.75, 2.95), turun = 0.42;
        const kanopi = acak() < 0.6;
        const c = kanopi ? 0xffffff : pilih(TERPAL);
        b.sisi(kanopi ? 'seng' : 'kain', b.t(u, y - turun, d), b.t(u + w, y - turun, d), b.t(u + w, y, 0.02), b.t(u, y, 0.02), [0, 0, w / 2, d / 2], c);
        if (!kanopi) b.sisi('kain', b.t(u, y - turun - 0.24, d), b.t(u + w, y - turun - 0.24, d), b.t(u + w, y - turun, d), b.t(u, y - turun, d), [0, 0, 1, 1], c, 0.85);
        if (acak() < 0.8) {
          const a = Math.floor(acak() * 28), ax = (a % 4) / 4, ay = 1 - (Math.floor(a / 4) + 1) / 8;
          const pw = Math.min(w - 0.2, 4), ph = pw / 4.2;
          b.balok('polos', u + w / 2, y + 0.12, 0.1, pw + 0.06, ph + 0.06, 0.12, 0x3b3b3b);
          b.tegak('papan', u + w / 2 - pw / 2, y + 0.15, 0.175, pw, ph, [ax + 0.002, ay + 0.002, ax + 0.248, ay + 0.123], 0xffffff, toko ? 0.95 : 0.4);
        }
      }
    }
    // Lantai atas
    for (let l = 1; l < lantai; l++) {
      const y = l * tl;
      b.balok('semen', L / 2, y - 0.12, 0.05, L, 0.2, 0.16, 0xa8a196);
      const n = Math.max(1, Math.round(L / 2.3));
      const balkon = lantai < 4 && acak() < 0.35;
      for (let i = 0; i < n; i++) jendela(((i + 0.5) / n) * L - 0.55, y + (balkon ? 0.3 : 0.95), 1.1, balkon ? 1.9 : 1.25, 0.36);
      if (balkon) {
        b.balok('semen', L / 2, y - 0.1, 0.5, L - 0.2, 0.14, 1, 0xb3aba0);
        for (let u = 0.2; u < L - 0.1; u += 0.28) b.balok('besi', u, y, 0.95, 0.03, 0.85, 0.03, 0x54646a);
        b.balok('besi', L / 2, y + 0.85, 0.95, L - 0.2, 0.05, 0.05, 0x54646a);
        // Jemuran
        for (let u = 0.6; u < L - 0.6; u += 0.55) if (acak() < 0.5) b.tegak('kain', u, y + 0.28, 0.99, 0.42, 0.56, undefined, CAT[Math.floor(acak() * 12)], 0.8);
      } else if (acak() < 0.55) {
        const u = antara(0.5, Math.max(0.6, L - 0.7));
        b.balok('polos', u, y + 0.2, 0.25, 0.8, 0.55, 0.34, 0xd5d5cf);
        b.tegak('polos', u - 0.26, y + 0.24, 0.43, 0.46, 0.46, undefined, 0x30353a);
      }
    }
  }
  function jendela(u, y, w, h, peluang) {
    b.balok('polos', u + w / 2, y - 0.06, 0.03, w + 0.14, h + 0.12, 0.08, 0xe8e2d4, 0.8);
    if (acak() < peluang) {
      const hangat = acak() < 0.7;
      b.tegak('lampu', u, y, 0.08, w, h, undefined, hangat ? 0xffb765 : 0xcfe6f2, antara(0.55, 1.25));
      // Tirai
      if (acak() < 0.6) b.tegak('polos', u, y, 0.085, w * antara(0.2, 0.5), h, undefined, pilih(CAT), 0.55);
    } else b.tegak('kaca', u, y, 0.08, w, h, undefined, 0x222b31);
    b.balok('polos', u + w / 2, y, 0.09, 0.05, h, 0.03, 0xe8e2d4, 0.75);
  }

  for (const g of blok.bangunan) {
    const n = g.titik.length;
    const depan = g.titik.map((a, i) => {
      const c = g.titik[(i + 1) % n];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L;
      const d = blok.jarakJalan((a[0] + c[0]) / 2 + nx * 0.6, (a[1] + c[1]) / 2 + nz * 0.6);
      return { a, c, L, arah: Math.atan2(nx, nz), d };
    });
    const adaDepan = depan.some((e) => e.d < 4.5 && e.L > 2.5);
    const tl = g.lantai > 3 ? 3.7 : antara(3.05, 3.4);
    const T = g.lantai * tl;
    const gaya = adaDepan ? (acak() < 0.8 ? 'cat' : 'semen') : pilih(['semen', 'batako', 'cat', 'semen']);
    const warna = gaya === 'cat' ? pilih(CAT) : gaya === 'semen' ? 0xc2bbb0 : 0xc9b9a6;
    for (const e of depan) {
      b.bingkai(e.c[0], e.c[1], e.arah);
      if (e.d < 4.5 && e.L > 2.5) muka(e.L, g.lantai, tl, gaya, warna);
      else {
        b.tegak(gaya, 0, 0, 0, e.L, T, [0, 0, e.L / 3, T / 3], warna, 0.85);
        if (e.L > 3 && acak() < 0.75) for (let l = 0; l < g.lantai; l++) {
          for (let u = 0.8; u < e.L - 1.5; u += 2.7) if (acak() < 0.6) jendela(u, l * tl + 1, 1, 1.15, 0.32);
        }
      }
    }
    // Atap
    if (g.kotak && g.lantai < 4) {
      const q = kotakTerkecil(g.titik);
      const panjang = q.pa >= q.pb;
      const ux = panjang ? q.ux : -q.uz, uz = panjang ? q.uz : q.ux;
      const A = (panjang ? q.pa : q.pb) + 0.35, B = (panjang ? q.pb : q.pa) + 0.45;
      b.bingkai(q.x, q.z, Math.atan2(-uz, ux), T);
      const jenis = acak();
      if (jenis < 0.72) {
        const bhn = acak() < 0.55 ? 'seng' : 'genting';
        const h = B * (bhn === 'seng' ? 0.3 : 0.52), m = Math.hypot(B, h);
        const c = bhn === 'seng' ? pilih([0xffffff, 0xd8cabc, 0xb9c4c8]) : pilih([0xffffff, 0xd9b9a8]);
        b.sisi(bhn, b.t(-A, 0, B), b.t(A, 0, B), b.t(A, h, 0), b.t(-A, h, 0), [0, 0, A, m / 2], c);
        b.sisi(bhn, b.t(A, 0, -B), b.t(-A, 0, -B), b.t(-A, h, 0), b.t(A, h, 0), [0, 0, A, m / 2], c);
        const s = A - 0.35;
        b.sisi(gaya, b.t(s, 0, B - 0.45), b.t(s, 0, -B + 0.45), b.t(s, h * 0.93, 0), b.t(s, h * 0.93, 0), [0, 0, 1, 1], warna, 0.9);
        b.sisi(gaya, b.t(-s, 0, -B + 0.45), b.t(-s, 0, B - 0.45), b.t(-s, h * 0.93, 0), b.t(-s, h * 0.93, 0), [0, 0, 1, 1], warna, 0.9);
      } else {
        const p = A - 0.3, r = B - 0.4;
        b.sisi('semen', b.t(-p, 0, r), b.t(p, 0, r), b.t(p, 0, -r), b.t(-p, 0, -r), [0, 0, p, r], 0x9a958b);
        for (const v of [r, -r]) b.balok('semen', 0, 0, v, 2 * p, 0.7, 0.14, 0xada69a);
        for (const u of [p, -p]) b.balok('semen', u, 0, 0, 0.14, 0.7, 2 * r, 0xada69a);
        toren(p * 0.5, r * 0.3);
      }
    } else {
      const t = g.segitiga ?? [[0, 1, 2], [0, 2, 3]].slice(0, n - 2);
      const [cx, cz] = g.titik[0];
      b.bingkai(cx, cz, 0, T);
      for (const [i, j, k] of t) {
        const P = (m) => [g.titik[m][0], T, g.titik[m][1]];
        b.sisi('semen', P(i), P(k), P(j), P(j), [0, 0, 2, 2], 0x8d8980);
      }
      for (const e of depan) {
        b.bingkai(e.c[0], e.c[1], e.arah, T);
        b.balok('semen', e.L / 2, 0, -0.1, e.L, 0.8, 0.2, 0xaaa497);
      }
    }
  }
  function toren(u, v) {
    for (const [a, c] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) b.balok('besi', u + a, 0, v + c, 0.07, 1.3, 0.07, 0x5b5b58);
    b.silinder('mobil', u, 1.3, v, 0.6, 0.6, 1.25, pilih([0xd56a1e, 0x2f6fb0, 0xd8d8d2]), 1, 10);
  }

  // ---- Kerb, marka, polisi tidur, lubang
  for (const j of blok.jalan) {
    const L = blok.panjangJalan(j);
    const lain = blok.jalan.filter((q) => q !== j);
    const diLain = (p, r) => lain.some((q) => jarakGaris(p.x, p.z, q.titik).jarak < q.lebar / 2 + r);
    if (j.jenis !== 'aspal') continue;
    for (const sisi of [1, -1]) {
      for (let s = 0, i = 0; s < L - 1; s += 1, i++) {
        const p = blok.diJalan(j, s, sisi * (j.lebar / 2)), q = blok.diJalan(j, s + 1, sisi * (j.lebar / 2));
        if (diLain(p, 0.15) || diLain(q, 0.15)) continue;
        const m = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
        b.bingkai(m.x, m.z, p.arah + (sisi * Math.PI) / 2);
        b.balok('marka', 0, 0, sisi * 0.0 + -0.13, Math.hypot(p.x - q.x, p.z - q.z) + 0.03, 0.15, 0.24, Math.floor(s / 2) % 2 ? 0x2b2b2b : 0xf1eee6);
      }
    }
    for (let s = 2; s < L - 4; s += 6.5) {
      const p = blok.diJalan(j, s + 1.5);
      if (diLain(p, 1.5)) continue;
      b.bingkai(p.x, p.z, p.arah);
      b.sisi('marka', b.t(-0.07, 0.012, 1.5), b.t(0.07, 0.012, 1.5), b.t(0.07, 0.012, -1.5), b.t(-0.07, 0.012, -1.5), [0, 0, 0.1, 1], 0xe6e2d8);
    }
  }
  for (const p of blok.polisiTidur) {
    b.bingkai(p.x, p.z, p.arah);
    const h = 0.09, d = 0.5, W = p.lebar;
    for (let i = 0; i < 12; i++) {
      const a = -W / 2 + (W * i) / 12, c = a + W / 12, w = i % 2 ? 0x24211e : 0xe9b92a;
      b.sisi('marka', b.t(a, 0.005, d), b.t(c, 0.005, d), b.t(c, h, 0.14), b.t(a, h, 0.14), [0, 0, 0.3, 0.3], w);
      b.sisi('marka', b.t(a, h, 0.14), b.t(c, h, 0.14), b.t(c, h, -0.14), b.t(a, h, -0.14), [0, 0, 0.3, 0.3], w);
      b.sisi('marka', b.t(a, h, -0.14), b.t(c, h, -0.14), b.t(c, 0.005, -d), b.t(a, 0.005, -d), [0, 0, 0.3, 0.3], w);
    }
  }
  for (const l of blok.lubang) {
    b.bingkai(l.x, l.z, 0);
    const n = 11, r = (i) => l.r * (0.82 + 0.3 * Math.abs(Math.sin(i * 5.3 + l.x)));
    const P = (i, k) => b.t(Math.cos((i / n) * 6.2832) * r(i % n) * k, 0.008 + (k > 1 ? -0.002 : 0), -Math.sin((i / n) * 6.2832) * r(i % n) * k);
    for (let i = 0; i < n; i++) b.sisi('air', b.t(0, 0.008, 0), P(i, 1), P(i + 1, 1), P(i + 1, 1), [0, 0, 1, 1]);
  }

  // ---- Tiang listrik, lampu jalan, kabel semrawut
  isi.tiang.forEach((t) => {
    b.bingkai(t.x, t.z, t.arah);
    b.silinder('semen', 0, 0, 0, 0.15, 0.1, t.tinggi, 0xa39d92, 1, 7);
    b.balok('besi', 0, t.tinggi - 0.6, 0, 0.1, 0.1, 1.5, 0x4e4e4c);
    if (acak() < 0.35) b.balok('besi', 0, t.tinggi - 2.2, 0.32, 0.55, 0.8, 0.45, 0x69736f);
    if (acak() < 0.5) b.balok('polos', 0, 1.3, 0.17, 0.3, 0.42, 0.02, pilih([0xf0e6c4, 0xf6f6f6, 0xf3cf3b]));
  });
  isi.tiang.forEach((t, i) => {
    b.bingkai(t.x, t.z, blok.jalanTerdekat(t.x, t.z).arah);
    // Lengan lampu ke arah jalan
    const j = blok.jalanTerdekat(t.x, t.z);
    const ke = Math.atan2(j.x - t.x, j.z - t.z);
    b.bingkai(t.x, t.z, ke);
    if (i % (t.besar ? 1 : 2) === 0) {
      const y = t.besar ? 6.6 : 5, d = t.besar ? 1.9 : 1.1;
      b.balok('besi', 0, y, d / 2, 0.06, 0.06, d, 0x5d625f);
      b.balok('polos', 0, y - 0.05, d, 0.24, 0.1, 0.5, 0x7d8284);
      b.sisi('lampu', b.t(-0.09, y - 0.06, d - 0.2), b.t(0.09, y - 0.06, d - 0.2), b.t(0.09, y - 0.06, d + 0.2), b.t(-0.09, y - 0.06, d + 0.2), [0, 0, 1, 1], KUNING, 5);
      nyala(0, y - 0.15, d, KUNING, t.besar ? 2.6 : 1.7, 1.9);
      kolam(0, d + 0.4, t.besar ? 6.2 : 4.6, 0xffb35e, 0.2);
    }
    if (t.sambung !== null) {
      const s = isi.tiang[t.sambung];
      for (let n = 0; n < (t.besar ? 7 : 5); n++) {
        const lepas = (acak() - 0.5) * 1.3, y = t.tinggi - 0.5 - n * 0.22 - acak() * 0.2, kendur = 0.35 + acak() * 1.1;
        lengkung([s.x + Math.sin(s.arah) * lepas, s.tinggi - 0.5 - n * 0.22, s.z + Math.cos(s.arah) * lepas], [t.x + Math.sin(t.arah) * lepas, y, t.z + Math.cos(t.arah) * lepas], kendur);
      }
    }
    // Kabel ke rumah
    for (let n = 0; n < 3; n++) {
      const a = ke + Math.PI + antara(-1.2, 1.2), r = antara(3, 8);
      const seberang = acak() < 0.3;
      const A = seberang ? ke + antara(-0.5, 0.5) : a, R = seberang ? antara(9, 13) : r;
      lengkung([t.x, t.tinggi - 0.8 - acak(), t.z], [t.x + Math.sin(A) * R, antara(3.4, 6), t.z + Math.cos(A) * R], antara(0.3, 1));
    }
  });
  function lengkung(a, c, kendur) {
    const n = 7;
    let l = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const p = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - kendur * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t];
      kabel.push(...l, ...p);
      l = p;
    }
  }

  // ---- Warung tenda
  isi.warung.forEach((w, i) => {
    b.bingkai(w.x, w.z, w.arah);
    const c = TERPAL[i % 5], A = 1.7, y = 2.25;
    b.sisi('kain', b.t(-A, y - 0.15, 1.5), b.t(A, y - 0.15, 1.5), b.t(A, y + 0.35, 0), b.t(-A, y + 0.35, 0), [0, 0, 1, 1], c);
    b.sisi('kain', b.t(A, y - 0.05, -1.1), b.t(-A, y - 0.05, -1.1), b.t(-A, y + 0.35, 0), b.t(A, y + 0.35, 0), [0, 0, 1, 1], c, 0.9);
    for (const u of [-A + 0.05, A - 0.05]) for (const v of [-1, 1.4]) b.balok('besi', u, 0, v, 0.05, y - 0.1, 0.05, 0x77736a);
    // Spanduk menu yang tembus cahaya
    const a = 28 + (i % 4), ax = (a % 4) / 4, ay = 1 - (Math.floor(a / 4) + 1) / 8;
    b.tegak('papan', -A, 0.95, 0.82, 2 * A, 0.72, [ax + 0.002, ay + 0.002, ax + 0.248, ay + 0.123], 0xffffff, 1.15);
    b.balok('polos', 0, 0.85, 0.35, 3.1, 0.1, 0.9, 0x8a5b36);
    b.balok('polos', 0, 0, 0.35, 3, 0.85, 0.8, 0x4b3626);
    // Etalase, wajan, dan lampu gantung
    b.balok('kaca', -0.7, 0.95, 0.1, 1.1, 0.6, 0.45, 0x8fa0a0);
    b.silinder('besi', 0.8, 0.95, 0.15, 0.2, 0.34, 0.12, 0x2b2b2b, 1, 9);
    for (const u of [-0.8, 0.7]) {
      b.balok('besi', u, y - 0.3, 0.3, 0.015, 0.4, 0.015, 0x222222);
      b.silinder('lampu', u, y - 0.42, 0.3, 0.05, 0.06, 0.13, 0xffdf9e, 6, 6);
    }
    nyala(0, y - 0.35, 0.5, 0xffc177, 2, 1.3);
    kolam(0, 1.2, 3.8, 0xffa650, 0.34);
    b.balok('kain', 0, 0, -1.05, 3.3, y - 0.15, 0.03, c, 0.7);
  });

  // ---- Pohon
  for (const p of isi.pohon) {
    b.bingkai(p.x, p.z, acak() * 6);
    b.silinder('semen', 0, 0, 0, 0.24, 0.13, p.tinggi * 0.6, 0x6b5443, 1, 7, false);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28 + acak();
      const r = i ? p.tinggi * 0.2 : 0;
      bola('daun', Math.cos(a) * r, p.tinggi * antara(0.62, 0.9), Math.sin(a) * r, p.tinggi * antara(0.15, 0.22), pilih([0x47632f, 0x3c5a2e, 0x557339, 0x61783a]));
    }
  }

  // ---- Kendaraan parkir
  for (const m of isi.parkir) {
    b.bingkai(m.x, m.z, m.arah);
    const c = m.jenis === 'angkot' ? MOBIL[m.warna % 3] : MOBIL[m.warna];
    if (m.jenis === 'angkot') {
      b.balok('mobil', 0, 0.38, -0.1, 1.6, 0.72, 3.75, c);
      b.balok('mobil', 0, 1.1, -0.35, 1.52, 0.72, 3.1, c);
      b.balok('kaca', 0, 1.18, -0.35, 1.54, 0.5, 2.7, 0x1f272b);
      b.tegak('kaca', -0.68, 1.16, 1.215, 1.36, 0.55, undefined, 0x232c31);
      b.balok('mobil', 0, 1.82, -0.35, 1.5, 0.05, 3.0, 0xe9e4d6);
      b.balok('mobil', 0, 0.72, -0.1, 1.63, 0.12, 3.7, 0xf2ecd9);
    } else {
      b.balok('mobil', 0, 0.45, 1.1, 1.55, 1.2, 1.35, c);
      b.balok('kaca', 0, 1.08, 1.13, 1.57, 0.48, 1.36, 0x1f272b);
      b.balok('besi', 0, 0.62, -0.75, 1.6, 0.1, 2.4, 0x5a5148);
      for (const u of [-0.77, 0.77]) b.balok('mobil', u, 0.7, -0.75, 0.06, 0.45, 2.4, c, 0.8);
      b.balok('mobil', 0, 0.7, -1.93, 1.6, 0.45, 0.06, c, 0.8);
      for (let i = 0; i < 5; i++) b.balok('polos', antara(-0.5, 0.5), 0.72, antara(-1.6, 0), 0.45, antara(0.3, 0.8), 0.45, pilih([0xb08a58, 0x9b7a4e, 0x3f7f5a]));
    }
    b.balok('polos', 0, 0.28, -0.1, 1.3, 0.22, 3.6, 0x1b1c1d);
    for (const u of [-0.7, 0.7]) for (const v of [1.15, -1.2]) roda(u, v);
    for (const u of [-0.6, 0.6]) {
      b.tegak('lampu', u - 0.12, 0.72, m.jenis === 'angkot' ? 1.79 : 1.79, 0.24, 0.16, undefined, 0xfff2cf, 0.7);
      b.balok('lampu', u, 0.7, -1.98, 0.2, 0.18, 0.04, 0xb01c12, 0.8);
    }
  }
  function roda(u, v) {
    const n = 10, r = 0.3, p = (i, k) => b.t(u + k, r + Math.sin((i / n) * 6.2832) * r, v + Math.cos((i / n) * 6.2832) * r);
    const s = Math.sign(u) * 0.12;
    for (let i = 0; i < n; i++) {
      b.sisi('polos', p(i, 0.12), p(i + 1, 0.12), p(i + 1, -0.12), p(i, -0.12), [0, 0, 1, 1], 0x191919);
      b.sisi('polos', b.t(u + s, r, v), p(s > 0 ? i + 1 : i, s), p(s > 0 ? i : i + 1, s), p(s > 0 ? i : i + 1, s), [0, 0, 1, 1], 0x3b3b3b);
    }
  }

  // ---- Papan nama tempat tujuan, terbaca dari dua arah
  for (const p of isi.papanTempat) {
    b.bingkai(p.x, p.z, p.arah);
    b.balok('besi', 0, 0, 0, 0.09, 3.85, 0.09, 0xc9ced0);
    const m = new THREE.MeshBasicMaterial({ map: buatPapanTempat(p.nama, p.ngetem), color: 0xb8b8b8 });
    for (const r of [0, Math.PI]) {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.51), m);
      q.position.set(p.x + Math.sin(p.arah + r) * 0.06, 3.5, p.z + Math.cos(p.arah + r) * 0.06);
      q.rotation.y = p.arah + r;
      grup.add(q);
    }
  }

  // ---- Gapura, spanduk, penutup jalan, pagar
  for (const g of isi.gapura) {
    b.bingkai(g.x, g.z, g.arah);
    const w = g.lebar / 2;
    for (const u of [-w, w]) {
      b.balok('cat', u, 0, 0, 0.55, 4.1, 0.55, 0x2d7d63);
      b.balok('cat', u, 4.1, 0, 0.75, 0.2, 0.75, 0xf0d27a);
      b.balok('cat', u, 4.3, 0, 0.4, 0.45, 0.4, 0xb93a26);
    }
    b.balok('cat', 0, 3.75, 0, g.lebar, 0.85, 0.3, 0x1b6b52);
    b.balok('cat', 0, 4.6, 0, g.lebar + 0.3, 0.12, 0.42, 0xf0d27a);
    const bh = new THREE.MeshStandardMaterial({ map: buatNamaGapura(g.nama), roughness: 0.6 });
    for (const r of [0, Math.PI]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 0.7), bh);
      m.position.set(g.x + Math.sin(g.arah + r) * 0.17, 4.17, g.z + Math.cos(g.arah + r) * 0.17);
      m.rotation.y = g.arah + r;
      grup.add(m);
    }
    // Lampu hias di gapura
    for (let u = -w + 0.5; u < w; u += 0.55) b.balok('lampu', u, 4.76, 0.1, 0.09, 0.09, 0.09, pilih([0xff5a3c, 0xffd34d, 0x5fe08a, 0x6fb8ff]), 3);
  }
  isi.spanduk.forEach((s, i) => {
    b.bingkai(s.x, s.z, s.arah);
    const w = s.lebar / 2, y = s.tinggi;
    const v0 = 1 - (i % 4 + 1) / 4;
    for (const [q, r] of [[0, 1], [0, -1]]) {
      const P = (u, yy) => b.t(u * r, yy, 0.02 * r + q);
      b.sisi('kainTulis', P(-3.4, y - 0.42), P(3.4, y - 0.42), P(3.4, y + 0.42), P(-3.4, y + 0.42), [0.002, v0 + 0.004, 0.998, v0 + 0.246], 0xffffff);
    }
    for (const r of [1, -1]) {
      const a = b.t(3.4 * r, y + 0.38, 0), c = b.t((w + 1.2) * r, y + 1, 0), d = b.t(3.4 * r, y - 0.38, 0);
      lengkung(a, c, 0.05);
      lengkung(d, c, 0.05);
    }
  });
  for (const p of blok.penutup) {
    const [kx, kz] = blok.kedalam(p);
    b.bingkai(p.x, p.z, Math.atan2(kx, kz));
    const w = p.lebar;
    b.balok('seng', 0, 0, 0, w, 2.7, 0.1, 0xb9d0d8);
    for (let i = 0; i < 8; i++) b.balok('polos', -w / 2 + (i + 0.5) * (w / 8), 1, 0.09, w / 16, 0.4, 0.05, i % 2 ? 0xd9331f : 0xf2efe8);
    for (const u of [-w * 0.32, w * 0.32]) {
      b.balok('besi', u, 2.7, 0, 0.06, 0.4, 0.06, 0x333333);
      b.silinder('lampu', u, 3.1, 0, 0.1, 0.1, 0.16, 0xff7a1c, 3.5, 7);
      nyala(u, 3.2, 0.1, 0xff7a1c, 1, 0.9);
    }
  }
  blok.pagar.forEach(([x0, z0, x1, z1], i) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    b.bingkai((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, -(x1 - x0)));
    b.balok('semen', 0, 0, 0, L + 0.02, 0.55, 0.18, 0xa7a196);
    for (const y of [0.85, 1.75]) b.balok('besi', 0, y, 0, L, 0.05, 0.05, 0x486a66);
    for (let u = -L / 2; u < L / 2; u += 0.3) b.balok('besi', u, 0.55, 0, 0.03, 1.35, 0.03, 0x486a66);
    if (i % 3 === 0) b.balok('semen', -L / 2, 0, 0, 0.24, 2, 0.24, 0xb4aea2);
  });

  // Tembok kampung yang menutup sela di belakang bangunan. Di dekat rel dan taman cukup pagar rendah.
  const diTaman = (x, z) => blok.data.terbuka.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 11);
  // Potongan panjang yang rendah dibagi lagi, satu patok tiap sekitar 1,2 m
  const ruasTembok = [...blok.tembok, ...blok.sayap, ...blok.pagarLintas].flatMap(([x0, z0, x1, z1, rendah]) => {
    const n = rendah || diTaman((x0 + x1) / 2, (z0 + z1) / 2) ? Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2)) : 1;
    return Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n, z0 + ((z1 - z0) * (i + 1)) / n, rendah]);
  });
  for (const [x0, z0, x1, z1, rendah] of ruasTembok) {
    const L = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    b.bingkai(mx, mz, Math.atan2(z1 - z0, -(x1 - x0)));
    if (rendah || diTaman(mx, mz)) {
      if (blok.jarakRel(mx, mz) < 1.5) continue; // kereta lewat sini
      b.balok('semen', 0, 0, 0, 0.16, 0.75, 0.16, rendah ? 0xe9b92a : 0xb9b2a4);
      b.balok('besi', 0, 0.55, 0, L + 0.05, 0.06, 0.05, rendah ? 0x2b2b2b : 0x4c6f58);
      continue;
    }
    b.balok('batako', 0, 0, 0, L + 0.12, 2.3, 0.2, 0xc4b6a4);
    b.balok('semen', 0, 2.3, 0, L + 0.14, 0.1, 0.3, 0x9d968a);
  }

  // ---- Taman, kolam, plaza, dan pom bensin
  for (const t of blok.data.terbuka) {
    b.bingkai(t.x, t.z, 0);
    const n = 22, P = (i, r) => b.t(Math.cos((i / n) * 6.2832) * r, 0.02, -Math.sin((i / n) * 6.2832) * r * 0.85);
    if (t.nama === 'kolam') {
      for (let i = 0; i < n; i++) b.sisi('air', b.t(0, 0.02, 0), P(i, t.r * 0.72), P(i + 1, t.r * 0.72), P(i + 1, t.r * 0.72), [0, 0, 1, 1]);
      const tepi = Array.from({ length: n + 1 }, (_, i) => P(i, t.r * 0.74));
      for (let i = 0; i < n; i++) {
        const [x0, , z0] = tepi[i], [x1, , z1] = tepi[i + 1];
        b.bingkai((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, -(x1 - x0)));
        b.balok('semen', 0, 0, 0, Math.hypot(x1 - x0, z1 - z0) + 0.15, 0.28, 0.6, 0xa29a8c);
      }
      // Pondok pemancing
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5 + 0.5;
        b.bingkai(t.x + Math.cos(a) * t.r * 0.95, t.z + Math.sin(a) * t.r * 0.85, Math.atan2(-Math.cos(a), -Math.sin(a)));
        for (const u of [-1.2, 1.2]) for (const v of [-0.8, 0.8]) b.balok('polos', u, 0, v, 0.1, 2.2, 0.1, 0x7a5a3a);
        b.sisi('seng', b.t(-1.6, 2.1, 1.3), b.t(1.6, 2.1, 1.3), b.t(1.6, 2.6, 0), b.t(-1.6, 2.6, 0), [0, 0, 2, 1], 0xffffff);
        b.sisi('seng', b.t(1.6, 2.1, -1.3), b.t(-1.6, 2.1, -1.3), b.t(-1.6, 2.6, 0), b.t(1.6, 2.6, 0), [0, 0, 2, 1], 0xffffff);
        b.balok('polos', 0, 0.35, 0, 2.6, 0.08, 1.4, 0x8d6a42);
        nyala(0, 2, 0, 0xffd08a, 1, 0.8);
      }
    } else if (t.nama === 'taman') {
      // Jalur setapak, tugu, bangku, dan lampu taman
      for (let i = 0; i < n; i++) b.sisi('marka', P(i, 9), P(i + 1, 9), P(i + 1, 7.4), P(i, 7.4), [0, 0, 1, 1], 0xcfc3a6);
      b.silinder('semen', 0, 0, 0, 2.6, 2.4, 0.5, 0xbdb5a6, 1, 14);
      b.silinder('semen', 0, 0.5, 0, 0.75, 0.35, 5.6, 0xd6cfc0, 1, 8);
      b.silinder('mobil', 0, 6.1, 0, 0.5, 0.12, 0.9, 0xd9a326, 1, 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832;
        b.bingkai(t.x + Math.cos(a) * 10.4, t.z + Math.sin(a) * 9, Math.atan2(-Math.cos(a), -Math.sin(a)));
        if (i % 2) { b.balok('polos', 0, 0.42, 0, 1.7, 0.09, 0.5, 0x9a5f34); b.balok('polos', 0, 0.6, -0.24, 1.7, 0.5, 0.07, 0x9a5f34); b.balok('besi', 0, 0, 0, 1.5, 0.42, 0.1, 0x3b4348); } else {
          b.balok('besi', 0, 0, 0, 0.1, 3.2, 0.1, 0x32413a);
          b.balok('lampu', 0, 3.2, 0, 0.3, 0.32, 0.3, 0xffd9a0, 3);
          nyala(0, 3.35, 0, KUNING, 1.4, 1.2);
          kolam(0, 0, 3.6, 0xffb35e, 0.24);
        }
      }
    }
  }
  const tempat = (nama) => isi.papanTempat.find((p) => p.nama === nama);
  const pom = blok.data.terbuka.find((t) => t.nama === 'pom');
  if (pom) {
    b.bingkai(pom.x, pom.z, pom.arah);
    b.sisi('semen', b.t(-9, 0.03, 8.4), b.t(9, 0.03, 8.4), b.t(9, 0.03, -5), b.t(-9, 0.03, -5), [0, 0, 6, 4.5], 0xb7b1a5);
    b.balok('mobil', 0, 4.6, 0.6, 12.5, 0.6, 8.4, 0xf2f2ee, 1, 2, false);
    b.balok('mobil', 0, 4.75, 0.6, 12.6, 0.26, 8.5, 0x1f8f5a);
    for (const u of [-5.2, 5.2]) b.balok('mobil', u, 0, 0, 0.4, 4.6, 0.4, 0xe6e6e0);
    b.balok('semen', 0, 0, 0, 6, 0.18, 0.9, 0xe9b92a);
    for (const u of [-2, 0, 2]) {
      b.balok('mobil', u, 0.18, 0, 0.8, 1.65, 0.55, 0x1f8f5a);
      for (const r of [1, -1]) b.balok('lampu', u, 1.25, r * 0.28, 0.5, 0.32, 0.02, 0xdff5ff, 1.3);
      b.balok('besi', u + 0.46, 0.7, 0, 0.08, 0.7, 0.12, 0x202326);
    }
    for (const u of [-3.4, 3.4]) for (const v of [-1.6, 2.6]) {
      b.balok('lampu', u, 4.56, v, 2.2, 0.05, 0.35, PUTIH, 2.8, 2, false);
      nyala(u, 4.35, v, PUTIH, 1.8, 1.5);
      kolam(u, v, 4.6, 0xcfe6ff, 0.32);
    }
    // Kantor kecil di belakang
    b.balok('cat', 5.4, 0, -3.9, 4.4, 2.9, 2, 0xe9e6da);
    b.balok('lampu', 5.4, 0.9, -2.88, 3.2, 1.3, 0.04, 0xffe2b0, 1.1);
  }
  const plaza = tempat('Plaza');
  if (plaza) {
    // Papan plaza besar di atas deret toko
    const j = blok.jalanTerdekat(plaza.x, plaza.z), ke = Math.atan2(j.x - plaza.x, j.z - plaza.z);
    b.bingkai(plaza.x - Math.sin(ke) * 5, plaza.z - Math.cos(ke) * 5, ke);
    for (const u of [-6, 6]) b.balok('besi', u, 0, 0, 0.4, 13, 0.4, 0x5b666c);
    b.balok('mobil', 0, 9.4, 0, 14, 3.4, 0.5, 0x24304a);
    const m = new THREE.MeshBasicMaterial({ map: buatPapanPlaza(), color: 0xffffff });
    for (const r of [0, Math.PI]) {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 3), m);
      q.position.set(plaza.x - Math.sin(ke) * 5 + Math.sin(ke + r) * 0.27, 11.1, plaza.z - Math.cos(ke) * 5 + Math.cos(ke + r) * 0.27);
      q.rotation.y = ke + r;
      grup.add(q);
    }
    for (const u of [-4, 0, 4]) nyala(u, 11, 0.6, 0xff7fb0, 1.4, 2.4, false);
  }

  // ---- Rel dan peron
  const [relA, relB] = blok.data.rel;
  for (const r of [relA, relB]) {
    for (let i = 0; i < r.length - 1; i++) {
      const [x0, z0] = r[i], [x1, z1] = r[i + 1];
      const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
      b.bingkai((x0 + x1) / 2, (z0 + z1) / 2, a);
      // Di perlintasan rel tertanam rata dengan jalan
      const lintas = blok.diLintas((x0 + x1) / 2, (z0 + z1) / 2, 1.5);
      for (const u of [-0.53, 0.53]) b.balok('besi', u, lintas ? -0.1 : 0.12, 0, 0.07, 0.13, L + 0.05, 0x8b8682);
      if (!lintas) for (let v = -L / 2; v < L / 2; v += 0.65) b.balok('semen', 0, 0.02, v, 2.1, 0.1, 0.24, 0x7a736a);
    }
  }
  const G = { titik: relA };
  const PR = blok.panjangJalan(G);
  // Sisi barat rel = sisi jalan
  const tepiRel = blok.jalan.find((j) => j.nama === 'Jl. Tepi Rel');
  const keTepi = (d) => { const p = blok.diJalan(G, PR / 2, d); return jarakGaris(p.x, p.z, tepiRel.titik).jarak; };
  const barat = keTepi(4) < keTepi(-4) ? 1 : -1;
  for (let s = 0; s < PR; s += 6) {
    const c = blok.diJalan(G, s, barat * 4.6);
    if (c.z > -58 && c.z < 78) {
      b.bingkai(c.x, c.z, c.arah);
      b.balok('semen', 0, 0, 0, 5.2, 1, 6.1, 0xaaa59a);
      b.balok('polos', barat * (c.arah === c.arah ? 1 : 1) * -2.3, 1.0, 0, 0.3, 0.02, 6.1, 0xe8c12c);
      if (Math.abs(c.z - 10) < 48) {
        for (const u of [-1.9, 1.9]) b.balok('besi', u, 1, 0, 0.16, 3.5, 0.16, 0x2f6d72);
        b.sisi('seng', b.t(-3.2, 4.4, 3.05), b.t(0, 5, 3.05), b.t(0, 5, -3.05), b.t(-3.2, 4.4, -3.05), [0, 0, 1.6, 3], 0xcfd8d8);
        b.sisi('seng', b.t(0, 5, 3.05), b.t(3.2, 4.4, 3.05), b.t(3.2, 4.4, -3.05), b.t(0, 5, -3.05), [0, 0, 1.6, 3], 0xcfd8d8);
        b.balok('lampu', 0, 4.25, 0, 0.16, 0.07, 2.4, PUTIH, 3.2, 2, false);
        nyala(0, 4.1, 0, PUTIH, 1.3, 1.4, false);
        b.balok('polos', 0, 1, 2, 1.8, 0.45, 0.45, 0xb8652e);
      }
    }
    if (Math.round(s / 6) % 5 === 0 && !blok.diLintas(c.x, c.z, 6)) {
      const t = blok.diJalan(G, s, -barat * 2.4 - barat * 4.6);
      b.bingkai(t.x, t.z, t.arah);
      b.balok('besi', 0, 0, 0, 0.22, 7.2, 0.22, 0x7b8480);
      b.balok('besi', barat * -2.6, 6.6, 0, 5.4, 0.1, 0.1, 0x7b8480);
      const a = blok.diJalan(G, s, 0), c = blok.diJalan(G, Math.min(PR, s + 30), 0);
      lengkung([a.x, 6.4, a.z], [c.x, 6.4, c.z], 0.25);
      lengkung([a.x, 5.5, a.z], [c.x, 5.5, c.z], 0.02);
    }
  }

  const petak = b.jadi(bahan, grup, PUNYA_BAYANGAN, HALUS);

  const gk = new THREE.BufferGeometry();
  gk.setAttribute('position', new THREE.Float32BufferAttribute(kabel, 3));
  grup.add(new THREE.LineSegments(gk, new THREE.LineBasicMaterial({ color: 0x131416 })));
  grup.children.at(-1).layers.set(1);

  // Lingkar cahaya di udara basah
  const gh = new THREE.BufferGeometry();
  const c = new THREE.Color();
  gh.setAttribute('position', new THREE.Float32BufferAttribute(lampu.flatMap((l) => [l.x, l.y, l.z]), 3));
  gh.setAttribute('color', new THREE.Float32BufferAttribute(lampu.flatMap((l) => c.set(l.warna).multiplyScalar(0.5 * Math.min(1.4, l.kuat)).toArray()), 3));
  gh.setAttribute('besar', new THREE.Float32BufferAttribute(lampu.map((l) => l.besar), 1));
  const uHalo = { uSkala: { value: 1 }, uKuat: { value: 1 }, uPeta: { value: bahan.sorot.map } };
  const halo = new THREE.Points(gh, new THREE.ShaderMaterial({
    uniforms: uHalo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: `attribute float besar; uniform float uSkala; varying vec3 vW; varying float vJ;
      void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vJ = -p.z; vW = color; p.z += .35;
        gl_Position = projectionMatrix * p; gl_PointSize = min(700., uSkala * besar * 1.9 / max(.3, -p.z)); }`,
    fragmentShader: 'uniform sampler2D uPeta; uniform float uKuat; varying vec3 vW; varying float vJ; void main(){ gl_FragColor = vec4(vW * texture2D(uPeta, gl_PointCoord).a * uKuat * exp(-vJ * .009), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  grup.add(halo);

  const papan = grup.children.filter((m) => m.geometry?.type === 'PlaneGeometry' && m.geometry.parameters.width < 5);
  return { grup, petak, papan, lampu, uHalo, lampuTitik: lampu.filter((l) => l.titik) };
}
