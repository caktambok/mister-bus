import { jarakGaris, kotakTerkecil, diDalam } from './bidang.js';
import { buatAcak } from './acak.js';

// Dunia statis: jarak ke jalan, tinggi permukaan, dan benda padat dalam petak pencarian.
const PETAK = 12;

// Menyatukan potongan pendek yang bersambung dan segaris (selisih paling jauh 5 cm)
function gabungSegaris(potongan, PANJANG = 8) {
  const kunci = (x, z) => `${x},${z}`, ujung = new Map(), pakai = new Set(), hasil = [];
  potongan.forEach((p, i) => { for (const q of [kunci(p[0], p[1]), kunci(p[2], p[3])]) ujung.set(q, [...(ujung.get(q) ?? []), i]); });
  const lanjut = (x, z, rendah) => {
    const i = (ujung.get(kunci(x, z)) ?? []).find((n) => !pakai.has(n) && potongan[n][4] === rendah);
    if (i === undefined) return null;
    pakai.add(i);
    const p = potongan[i];
    return p[0] === x && p[1] === z ? [p[2], p[3]] : [p[0], p[1]];
  };
  potongan.forEach((p, i) => {
    if (pakai.has(i)) return;
    pakai.add(i);
    const titik = [[p[0], p[1]], [p[2], p[3]]];
    for (let q; (q = lanjut(...titik.at(-1), p[4]));) titik.push(q);
    for (let q; (q = lanjut(...titik[0], p[4]));) titik.unshift(q);
    for (let a = 0; a < titik.length - 1;) {
      let b = a + 1;
      for (let c = a + 2; c < titik.length; c++) {
        const [x0, z0] = titik[a], [x1, z1] = titik[c], L = Math.hypot(x1 - x0, z1 - z0);
        if (L > PANJANG || L < 0.01 || titik.slice(a + 1, c).some(([x, z]) => Math.abs((x - x0) * (z1 - z0) - (z - z0) * (x1 - x0)) / L > 0.05)) break;
        b = c;
      }
      hasil.push([...titik[a], ...titik[b], p[4]]);
      a = b;
    }
  });
  return hasil;
}

export function buatBlok(data, k) {
  const { jalan, bangunan, kosong } = data;

  // Batas bawah jarak ke sebuah jalan lewat kotak pembungkusnya: jalan yang jauh tidak perlu dihitung
  const kotakJalan = new WeakMap();
  function jarakKotak(j, x, z) {
    let q = kotakJalan.get(j.titik);
    if (!q) {
      const xs = j.titik.map((p) => p[0]), zs = j.titik.map((p) => p[1]);
      kotakJalan.set(j.titik, (q = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]));
    }
    return Math.hypot(Math.max(q[0] - x, 0, x - q[1]), Math.max(q[2] - z, 0, z - q[3]));
  }

  // ---- Jarak ke tepi jalan. Negatif = di atas jalan.
  function jarakJalan(x, z, jenis) {
    let m = 1e9;
    for (const j of jalan) {
      if (jenis && j.jenis !== jenis) continue;
      if (jarakKotak(j, x, z) - j.lebar / 2 < m) m = Math.min(m, jarakGaris(x, z, j.titik).jarak - j.lebar / 2);
    }
    return m;
  }
  // `daftar` bisa dibatasi ke bagian jalan yang boleh dilewati
  function jalanTerdekat(x, z, daftar = jalan) {
    let baik = null;
    for (const j of daftar) {
      if (baik && jarakKotak(j, x, z) - j.lebar / 2 > baik.d) continue;
      const g = jarakGaris(x, z, j.titik);
      const d = g.jarak - j.lebar / 2;
      if (!baik || d < baik.d) baik = { d, jalan: j, ...g };
    }
    const [a, b] = [baik.jalan.titik[baik.i], baik.jalan.titik[baik.i + 1]];
    baik.x = a[0] + (b[0] - a[0]) * baik.t;
    baik.z = a[1] + (b[1] - a[1]) * baik.t;
    baik.arah = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return baik;
  }

  // Titik pada jarak s sepanjang jalan, digeser d ke kanan arah gambar
  function diJalan(j, s, d = 0) {
    let i = 0;
    while (i < j.titik.length - 2) {
      const L = Math.hypot(j.titik[i + 1][0] - j.titik[i][0], j.titik[i + 1][1] - j.titik[i][1]);
      if (s <= L) break;
      s -= L;
      i++;
    }
    const [a, b] = [j.titik[i], j.titik[i + 1]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    return { x: a[0] + ux * s - uz * d, z: a[1] + uz * s + ux * d, arah: Math.atan2(ux, uz) };
  }
  const panjangJalan = (j) => j.titik.reduce((n, p, i, t) => (i ? n + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0), 0);

  // Apakah titik ini di dalam benda padat? `tebal` memperbesar bendanya.
  function padatDi(x, z, tebal = 0, tanpaBundar = false) {
    for (const b of sekitar(x, z, tebal + 0.05)) {
      if (!b.poli) {
        if (!tanpaBundar && Math.hypot(b.x - x, b.z - z) < b.r + tebal) return true;
        continue;
      }
      if (diDalam(x, z, b.poli) || (tebal && jarakGaris(x, z, [...b.poli, b.poli[0]]).jarak < tebal)) return true;
    }
    return false;
  }
  // Apakah garis pandang di antara dua titik tertutup bangunan?
  function terhalang(xa, za, xb, zb) {
    const n = Math.ceil(Math.hypot(xb - xa, zb - za) / 1.2);
    for (let i = 1; i < n; i++) if (padatDi(xa + ((xb - xa) * i) / n, za + ((zb - za) * i) / n, 0, true)) return true;
    return false;
  }

  // ---- Polisi tidur di jalan kampung, lubang di jalan besar
  const acak = buatAcak(31);
  const polisiTidur = [];
  const lubang = [];
  for (const j of jalan) {
    const L = panjangJalan(j);
    if (j.lintas) continue;
    if (j.jenis === 'beton') {
      for (let s = 32; s < L - 25; s += 44 + acak() * 18) polisiTidur.push({ ...diJalan(j, s), lebar: j.lebar - 0.3 });
    } else {
      for (let s = 30; s < L - 20; s += 22 + acak() * 26) lubang.push({ ...diJalan(j, s, (acak() - 0.5) * (j.lebar - 2.6)), r: 0.45 + acak() * 0.5 });
    }
  }

  function tinggi(x, z) {
    let h = 0;
    for (const p of polisiTidur) {
      const dx = x - p.x, dz = z - p.z;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
      const maju = Math.abs(dx * Math.sin(p.arah) + dz * Math.cos(p.arah)) / (k.jalan.lebarPolisiTidur / 2);
      if (maju < 1) h = Math.max(h, k.jalan.polisiTidur * (0.5 + 0.5 * Math.cos(maju * Math.PI)));
    }
    for (const l of lubang) {
      const r = Math.hypot(x - l.x, z - l.z) / l.r;
      if (r < 1) h -= k.jalan.lubang * (1 - r * r);
    }
    if (jarakJalan(x, z) > 0) h += k.jalan.kerb;
    return h;
  }

  // ---- Benda padat: { poli } cembung atau { x, z, r } bundar
  const petak = new Map();
  const kunci = (i, j) => i * 4096 + j;
  function daftarkan(b, x0, z0, x1, z1) {
    for (let i = Math.floor(x0 / PETAK); i <= Math.floor(x1 / PETAK); i++) {
      for (let j = Math.floor(z0 / PETAK); j <= Math.floor(z1 / PETAK); j++) {
        const q = kunci(i, j);
        if (!petak.has(q)) petak.set(q, []);
        petak.get(q).push(b);
      }
    }
  }
  function padatPoli(poli) {
    const xs = poli.map((p) => p[0]), zs = poli.map((p) => p[1]);
    daftarkan({ poli }, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
  }
  const padatBundar = (x, z, r) => daftarkan({ x, z, r }, x - r, z - r, x + r, z + r);
  function padatKotak(x, z, arah, lebar, panjang) {
    const s = Math.sin(arah), c = Math.cos(arah);
    padatPoli([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (u * lebar * c) / 2 + (v * panjang * s) / 2, z - (u * lebar * s) / 2 + (v * panjang * c) / 2]));
  }

  for (const b of bangunan) {
    if (b.kotak) {
      const q = kotakTerkecil(b.titik);
      padatPoli([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [q.x + q.ux * q.pa * u - q.uz * q.pb * v, q.z + q.uz * q.pa * u + q.ux * q.pb * v]));
    } else if (b.segitiga) for (const t of b.segitiga) padatPoli(t.map((i) => b.titik[i]));
    else padatPoli(b.titik);
  }

  function sekitar(x, z, r, hasil = new Set()) {
    hasil.clear();
    for (let i = Math.floor((x - r) / PETAK); i <= Math.floor((x + r) / PETAK); i++) {
      for (let j = Math.floor((z - r) / PETAK); j <= Math.floor((z + r) / PETAK); j++) {
        for (const b of petak.get(kunci(i, j)) ?? []) hasil.add(b);
      }
    }
    return hasil;
  }

  // ---- Batas blok
  const diBangunan = (x, z) => bangunan.some((b) => Math.abs(b.titik[0][0] - x) < 90 && Math.abs(b.titik[0][1] - z) < 90 && diDalam(x, z, b.titik));
  const simpang = (j) => jalan.filter((q) => q !== j).flatMap((q) => [q.titik[0], q.titik.at(-1)])
    .map((p) => jarakGaris(p[0], p[1], j.titik)).filter((g) => g.jarak < 3)
    .map((g) => panjangJalan({ titik: j.titik.slice(0, g.i + 1) }) + g.t * Math.hypot(j.titik[g.i + 1][0] - j.titik[g.i][0], j.titik[g.i + 1][1] - j.titik[g.i][1]));

  // Jalan besar ditutup 14 m setelah persimpangan terakhir. `batas` = bagian yang boleh dilewati.
  const penutup = [];
  for (const j of jalan) {
    const L = panjangJalan(j);
    j.batas = [0, L];
    if (j.jenis !== 'aspal') continue;
    const s = simpang(j);
    // Ujung jalan ini sendiri juga persimpangan bila menempel ke jalan lain
    for (const [p, u] of [[j.titik[0], 0], [j.titik.at(-1), L]]) if (jalan.some((q) => q !== j && jarakGaris(p[0], p[1], q.titik).jarak < 3)) s.push(u);
    // Ujung yang bertemu jalan lain tidak ditutup
    const [a, b] = [Math.min(...s) - 14, Math.max(...s) + 14];
    j.batas = [a > 1 ? a : 0, b < L - 1 ? b : L];
    for (const u of j.batas) if (u > 0 && u < L) penutup.push({ ...diJalan(j, u), lebar: j.lebar + 2 * j.trotoar + 0.6 });
  }
  for (const p of penutup) padatKotak(p.x, p.z, p.arah, p.lebar, 0.5);
  const dalam = jalan.map((j) => {
    const t = [];
    for (let s = j.batas[0]; s < j.batas[1]; s += 3) t.push(diJalan(j, s));
    t.push(diJalan(j, j.batas[1]));
    return { j, titik: t.map((p) => [p.x, p.z]) };
  });
  // Jarak dari tepi luar trotoar ke bagian jalan yang boleh dilewati
  function ruang(x, z, tanpaLintas = false) {
    let m = 1e9;
    for (const { j, titik } of dalam) if (!(tanpaLintas && j.lintas) && jarakKotak({ titik }, x, z) - j.lebar / 2 - j.trotoar < m) m = Math.min(m, jarakGaris(x, z, titik).jarak - j.lebar / 2 - j.trotoar);
    return m;
  }

  const jarakRel = (x, z) => Math.min(jarakGaris(x, z, data.rel[0]).jarak, jarakGaris(x, z, data.rel[1]).jarak);
  // Sayap penutup: menyambung sampai ke tembok kampung, supaya tidak bisa diputari lewat halaman
  const sayap = [];
  for (const p of penutup) for (const sisi of [1, -1]) for (let u = p.lebar / 2; u < p.lebar / 2 + 9; u += 1.5) {
    const [a, b] = [u, u + 1.5].map((n) => [p.x + Math.cos(p.arah) * n * sisi, p.z - Math.sin(p.arah) * n * sisi]);
    if (jarakJalan(...b) < 0.6) break; // jangan melintangi jalan lain
    if (diBangunan(...a) && diBangunan(...b)) continue;
    // Dekat rel cukup patok rendah, supaya kereta tidak menembus tembok
    sayap.push([...a, ...b, jarakRel((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 7 ? 1 : 0]);
    padatKotak((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), 0.3, 1.6);
  }
  // Jalan yang menyeberangi rel punya pagarnya sendiri di kedua sisi
  const lintas = jalan.filter((j) => j.lintas);
  const diLintas = (x, z, lebih) => lintas.some((j) => jarakGaris(x, z, j.titik).jarak < j.lebar / 2 + lebih);

  // Pagar rel di sisi jalan, hanya terputus di dalam bangunan dan di perlintasan
  const pagar = [];
  const rel = data.rel[0];
  const tepiRel = jalan.find((j) => j.nama === 'Jl. Tepi Rel');
  let lama = null;
  // Bila jalan berujung di persimpangan, pagarnya diteruskan lurus sampai bertemu tembok kampung
  const akhirPagar = tepiRel.batas[1] + (tepiRel.batas[1] === panjangJalan(tepiRel) ? 17 : 0);
  for (let s = tepiRel.batas[0]; s <= akhirPagar + 1.9; s += 2) {
    const u = Math.min(s, akhirPagar);
    const d = tepiRel.lebar / 2 + tepiRel.trotoar + 0.4;
    const [a, b] = [diJalan(tepiRel, u, d), diJalan(tepiRel, u, -d)];
    const p = jarakRel(a.x, a.z) < jarakRel(b.x, b.z) ? a : b;
    p.di = diBangunan(p.x, p.z) || diLintas(p.x, p.z, 0.4);
    if (lama && !(lama.di && p.di)) {
      // Ujung yang masuk ke jalan perlintasan dipotong tepat di tepinya
      const potong = (m, n) => {
        if (!diLintas(m.x, m.z, 0.2)) return [m.x, m.z];
        let a = 0, b = 1;
        for (let i = 0; i < 9; i++) { const t = (a + b) / 2; if (diLintas(m.x + (n.x - m.x) * t, m.z + (n.z - m.z) * t, 0.2)) a = t; else b = t; }
        return [m.x + (n.x - m.x) * b, m.z + (n.z - m.z) * b];
      };
      const [x0, z0] = potong(lama, p), [x1, z1] = potong(p, lama), L = Math.hypot(x1 - x0, z1 - z0);
      if (L > 0.15) {
        pagar.push([x0, z0, x1, z1]);
        padatKotak((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), 0.2, L);
      }
    }
    lama = p;
  }

  // Pagar perlintasan: menutup jalan masuk ke rel dari samping. `rendah` = dekat rel, cukup patok.
  const pagarLintas = [];
  for (const j of lintas) for (const sisi of [1, -1]) {
    const L = panjangJalan(j), d = sisi * (j.lebar / 2 + 0.7);
    let a = null;
    for (let s = 0; s <= L; s += 1.5) {
      const p = diJalan(j, s, d);
      const bebas = jalan.every((q) => q === j || jarakGaris(p.x, p.z, q.titik).jarak > q.lebar / 2 + q.trotoar + 0.1);
      if (a && (bebas || a.bebas)) {
        pagarLintas.push([a.x, a.z, p.x, p.z, jarakRel((a.x + p.x) / 2, (a.z + p.z) / 2) < 6 ? 1 : 0]);
        padatKotak((a.x + p.x) / 2, (a.z + p.z) / 2, Math.atan2(p.x - a.x, p.z - a.z), 0.2, Math.hypot(p.x - a.x, p.z - a.z) + 0.1);
      }
      a = { ...p, bebas };
    }
  }

  // Tembok kampung di belakang deret bangunan pertama: garis yang berjarak TEPI dari trotoar.
  // Ditelusuri per petak 1 m, jadi menyambung juga di tikungan dan persimpangan.
  const TEPI = 8.5;
  // Penelusurannya butuh belasan detik, jadi hasilnya disimpan di blok.json oleh alat/olah-peta.mjs.
  const tembok = data.tembok ?? telusuriTembok();
  for (const [x0, z0, x1, z1] of tembok) padatKotak((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), 0.3, Math.hypot(x1 - x0, z1 - z0) + 0.25);
  function telusuriTembok() {
    const hasil = [];
    const nilai = new Map();
    const kotak = [Infinity, -Infinity, Infinity, -Infinity];
    for (const { titik } of dalam) for (const [x, z] of titik) { kotak[0] = Math.min(kotak[0], x); kotak[1] = Math.max(kotak[1], x); kotak[2] = Math.min(kotak[2], z); kotak[3] = Math.max(kotak[3], z); }
    // Jalan perlintasan tidak ikut: sisinya sudah berpagar
    // Garisnya memutari lahan pom (bus boleh masuk) dan sisi kolam yang menghadap jalan (tidak boleh)
    const ruangTembok = (x, z) => {
      let m = ruang(x, z, true);
      for (const t of data.terbuka ?? []) {
        const q = Math.hypot(x - t.x, z - t.z);
        if (t.nama === 'pom') m = Math.min(m, q - 10.5 + TEPI);
        if (t.nama === 'kolam') m = Math.max(m, t.r * 0.8 + 0.8 - q + TEPI);
      }
      return m;
    };
    const r = (i, k2) => {
      const q = i * 4096 + k2;
      if (!nilai.has(q)) nilai.set(q, ruangTembok(i, k2) - TEPI);
      return nilai.get(q);
    };
    for (let i = Math.floor(kotak[0]) - 24; i < kotak[1] + 24; i++) for (let k2 = Math.floor(kotak[2]) - 24; k2 < kotak[3] + 24; k2++) {
      // Titik potong garis batas dengan empat sisi petak
      const v = [r(i, k2), r(i + 1, k2), r(i + 1, k2 + 1), r(i, k2 + 1)];
      if (v.every((n) => n > 0) || v.every((n) => n <= 0)) continue;
      const S = [[i, k2], [i + 1, k2], [i + 1, k2 + 1], [i, k2 + 1]];
      const potong = [];
      for (let n = 0; n < 4; n++) {
        const m = (n + 1) % 4;
        if (v[n] > 0 === v[m] > 0) continue;
        const t = v[n] / (v[n] - v[m]);
        potong.push([S[n][0] + (S[m][0] - S[n][0]) * t, S[n][1] + (S[m][1] - S[n][1]) * t]);
      }
      for (let n = 0; n + 1 < potong.length; n += 2) {
        const [a, b] = [potong[n], potong[n + 1]];
        if (diBangunan(...a) && diBangunan(...b)) continue;
        const dekatRel = Math.min(jarakRel(...a), jarakRel(...b));
        if (dekatRel < 1.7) continue; // badan kereta
        if (diLintas((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.6)) continue;
        // Dekat rel cukup patok rendah, supaya kereta dan peron tetap terlihat
        hasil.push([...[...a, ...b].map((n) => Math.round(n * 100) / 100), dekatRel < 7 ? 1 : 0]);
      }
    }
    return gabungSegaris(hasil);
  }

  // Arah dari penutup jalan ke bagian blok yang bisa dilewati
  function kedalam(p) {
    const u = [Math.sin(p.arah), Math.cos(p.arah)];
    const ke = u[0] * (-60 - p.x) + u[1] * (0 - p.z) > 0 ? 1 : -1;
    return [u[0] * ke, u[1] * ke];
  }

  return {
    data, mulaiX: k.mulai.x, mulaiZ: k.mulai.z, kedalam, jalan, bangunan, kosong, polisiTidur, lubang, penutup, pagar, pagarLintas, tembok, sayap, ruang, jarakRel, diLintas,
    jalanDalam: dalam.map(({ j, titik }) => ({ ...j, titik })),
    jarakJalan, padatDi, terhalang, jalanTerdekat, diJalan, panjangJalan, tinggi, sekitar, padatBundar, padatKotak,
  };
}
