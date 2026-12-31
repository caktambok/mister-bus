import { buatAcak } from './acak.js';
import { buatBenda } from './benda.js';
import { buatOrang } from './orang.js';
import { jarakGaris } from './bidang.js';
import { buatTempat } from './tempat.js';

const GAPURA = new Set(['Jl. Sawo', 'Jl. Jati', 'Jl. Pangkalan', 'Jl. Gudang', 'Gg. Tikus', 'Jl. Melati', 'Jl. Anggrek', 'Jl. Kebon', 'Jl. Taman']);

// Mengisi blok: tiang, pohon, warung tenda, kendaraan parkir, benda ringan, dan orang.
export function isiBlok(blok) {
  const acak = buatAcak(404);
  const antara = (a, b) => a + (b - a) * acak();
  const { jalan, diJalan, panjangJalan, jarakJalan, kosong, bangunan, padatBundar, padatKotak } = blok;
  const tiang = [], pohon = [], warung = [], parkir = [], benda = [], orang = [], gapura = [], spanduk = [];
  let id = 0;
  const tempat = buatTempat(blok);
  // Titik di luar semua jalan, dengan sedikit kelonggaran
  const diPinggir = (p, r = 0.2) => jarakJalan(p.x, p.z) > r;

  for (const j of jalan) {
    const L = panjangJalan(j);
    const besar = j.jenis === 'aspal';
    if (j.lintas) continue;
    // Tiang listrik berseling-seling di satu sisi; sisi lain tiang lampu
    let sebelum = null;
    const sisi = j.nama === 'Jl. Tepi Rel' ? 1 : -1;
    for (let s = 8; s < L - 6; s += besar ? 26 : 23) {
      const p = diJalan(j, s, sisi * (j.lebar / 2 + (besar ? 0.55 : 0.32)));
      if (!diPinggir(p, 0.1)) { sebelum = null; continue; }
      const t = { x: p.x, z: p.z, arah: p.arah + (sisi > 0 ? 0 : Math.PI), tinggi: besar ? 8.2 : 6.8, sambung: sebelum, besar };
      tiang.push(t);
      padatBundar(p.x, p.z, 0.14);
      sebelum = tiang.length - 1;
    }
    // Pejalan kaki di trotoar
    if (besar) {
      for (const q of [1, -1]) {
        for (let s = 25; s < L - 45; s += antara(26, 48)) {
          const d = q * (j.lebar / 2 + j.trotoar * antara(0.35, 0.8));
          const jejak = [0, 9, 18, 27, 18, 9].map((u) => diJalan(j, s + u, d)).filter((p) => diPinggir(p, 0.25)).map((p) => [p.x, p.z]);
          if (jejak.length < 4) continue;
          orang.push(buatOrang(id++, jejak, { payung: acak() < 0.65 }));
        }
      }
    }
    if (besar && L > 60) for (const f of [0.38, 0.72]) spanduk.push({ ...diJalan(j, L * f), lebar: j.lebar + j.trotoar * 1.4, tinggi: 5.6 });
    // Gapura di mulut jalan kampung
    if (GAPURA.has(j.nama)) for (const s of [9]) {
      const p = diJalan(j, s);
      const lebar = j.lebar + 0.9;
      gapura.push({ ...p, lebar, nama: j.nama });
      for (const q of [1, -1]) {
        const t = diJalan(j, s, (q * lebar) / 2);
        padatKotak(t.x, t.z, p.arah, 0.55, 0.55);
      }
    }
  }

  // Petak kosong: warung tenda di jalan besar, pohon di tempat lain
  kosong.forEach((q, i) => {
    // Sudut persimpangan dibiarkan lapang untuk bus yang berbelok
    if (jalan.filter((j) => jarakGaris(q.x, q.z, j.titik).jarak < j.lebar / 2 + 7.5).length > 1) return;
    const kananX = Math.cos(q.arah), kananZ = -Math.sin(q.arah);
    const majuX = Math.sin(q.arah), majuZ = Math.cos(q.arah);
    const di = (a, b) => ({ x: q.x + kananX * a + majuX * b, z: q.z + kananZ * a + majuZ * b });
    if (i % 3 !== 2) {
      warung.push({ x: q.x, z: q.z, arah: q.arah, nama: i });
      padatKotak(q.x, q.z, q.arah, 3.2, 1.6);
      for (let n = 0; n < 4; n++) {
        const p = di(-1.2 + n * 0.8, 1.5 + (n % 2) * 0.35);
        if (diPinggir(p, 0.3)) benda.push(buatBenda('kursi', p.x, p.z, acak() * 6));
      }
      for (let n = 0; n < 2; n++) {
        const p = di(antara(-1.3, 1.3), 1.25);
        if (diPinggir(p, 0.3)) orang.push(buatOrang(id++, [[p.x, p.z]], { arah: q.arah + Math.PI + antara(-0.4, 0.4), payung: false }));
      }
    } else {
      pohon.push({ x: q.x, z: q.z, tinggi: antara(5, 8.5) });
      padatBundar(q.x, q.z, 0.28);
    }
  });

  // Taman dan kolam: pohon berkeliling
  for (const t of blok.data.terbuka) if (t.nama !== 'pom') for (let i = 0; i < 17; i++) {
    const a = (i / 17) * 6.2832 + acak() * 0.3, r = t.r * (t.nama === 'kolam' ? 1 : antara(0.55, 1.05));
    const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
    if (jarakJalan(x, z) > 4) { pohon.push({ x, z, tinggi: antara(5, 9) }); padatBundar(x, z, 0.28); }
  }

  // Di depan bangunan: motor, barang dagangan, orang berteduh
  for (const b of bangunan) {
    if (b.asal === 'belakang') continue;
    for (let i = 0; i < b.titik.length; i++) {
      const a = b.titik[i], c = b.titik[(i + 1) % b.titik.length];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L < 3) continue;
      const nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L;
      const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
      const d = jarakJalan(mx + nx * 0.5, mz + nz * 0.5);
      if (d < 0.2 || d > 3) continue;
      const di = (u, v) => ({ x: a[0] + ((c[0] - a[0]) * u) / L + nx * v, z: a[1] + ((c[1] - a[1]) * u) / L + nz * v });
      const arah = Math.atan2(nx, nz);
      const r = acak();
      if (r < 0.3) {
        for (let u = 0.8, n = 0; u < L - 0.6 && n < 3; u += 0.95, n++) {
          const p = di(u, 1.0);
          if (diPinggir(p, 0.55)) benda.push(buatBenda('motor', p.x, p.z, arah + antara(-0.15, 0.15) + 0.35));
        }
      } else if (r < 0.62) {
        const n = 1 + Math.floor(acak() * 3);
        for (let q = 0; q < n; q++) {
          const p = di(antara(0.5, L - 0.5), antara(0.4, 0.75));
          if (diPinggir(p, 0.3)) benda.push(buatBenda(pilih(acak, ['kardus', 'ember', 'galon', 'kursi', 'kerucut']), p.x, p.z, acak() * 6));
        }
      }
      if (acak() < 0.13) {
        const p = di(antara(0.6, L - 0.6), 0.55);
        if (diPinggir(p, 0.35)) orang.push(buatOrang(id++, [[p.x, p.z]], { arah: arah + antara(-0.5, 0.5), payung: false }));
      }
    }
  }

  // Mobil bak dan angkot parkir di pinggir jalan besar
  for (const j of jalan.filter((q) => q.jenis === 'aspal')) {
    for (let s = 40; s < panjangJalan(j) - 40; s += antara(48, 80)) {
      const q = acak() < 0.5 ? 1 : -1;
      const p = diJalan(j, s, q * (j.lebar / 2 - 0.85));
      // Jangan di mulut jalan lain atau di titik mulai
      if (jalan.some((l) => l !== j && jarakGaris(p.x, p.z, l.titik).jarak < l.lebar / 2 + 6)) continue;
      if (Math.hypot(p.x - blok.mulaiX, p.z - blok.mulaiZ) < 26) continue;
      if (tempat.some((t) => Math.hypot(p.x - t.x, p.z - t.z) < (t.ngetem ? 30 : 18))) continue; // tempat bus berhenti
      const jenis = acak() < 0.6 ? 'angkot' : 'bak';
      parkir.push({ ...p, arah: p.arah + (q > 0 ? Math.PI : 0) + antara(-0.04, 0.04), jenis, warna: Math.floor(acak() * 5) });
      padatKotak(p.x, p.z, p.arah, 1.65, 4.1);
    }
  }
  for (const p of blok.penutup) for (let u = -2; u <= 2; u++) {
    const x = p.x + Math.cos(p.arah) * u * 1.6, z = p.z - Math.sin(p.arah) * u * 1.6;
    const kedalam = blok.kedalam(p);
    benda.push(buatBenda('kerucut', x + kedalam[0] * 2.4, z + kedalam[1] * 2.4, 0));
  }

  // Papan nama di tiap tempat tujuan, di sisi kiri dan kanan jalan
  const papanTempat = [];
  for (const t of tempat) {
    for (const sisi of [1, -1]) {
      const d = sisi * (t.jalan.lebar / 2 + (t.jalan.jenis === 'aspal' ? 0.7 : 0.35));
      const x = t.x - Math.cos(t.arah) * d, z = t.z + Math.sin(t.arah) * d;
      if (jarakJalan(x, z) < 0.15) continue;
      papanTempat.push({ x, z, arah: t.arah, nama: t.nama, ngetem: t.ngetem, pom: t.pom });
      padatBundar(x, z, 0.08);
    }
  }

  // Pompa di lahan pom bensin
  const pom = blok.data.terbuka.find((t) => t.nama === 'pom');
  if (pom) {
    const j = blok.jalanTerdekat(pom.x, pom.z);
    pom.arah = Math.atan2(j.x - pom.x, j.z - pom.z);
    const di = (u, v) => [pom.x + Math.cos(pom.arah) * u + Math.sin(pom.arah) * v, pom.z - Math.sin(pom.arah) * u + Math.cos(pom.arah) * v];
    padatKotak(pom.x, pom.z, pom.arah, 6, 0.9);
    padatKotak(...di(5.4, -3.9), pom.arah, 4.4, 2);
    for (const u of [-5.2, 5.2]) padatKotak(...di(u, 0), pom.arah, 0.4, 0.4);
  }

  const rel = blok.data.rel;
  return { papanTempat, tiang, pohon, warung, parkir, benda, orang, gapura, spanduk, panjangRel: panjangJalan({ titik: rel[0] }) };
}

const pilih = (acak, d) => d[Math.floor(acak() * d.length)];
