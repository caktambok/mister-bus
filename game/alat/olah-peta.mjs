// data/palmerah-osm.json (OpenStreetMap, ODbL) -> src/data/blok.json
// Kerangka jalan diambil dari OSM lalu dirapikan; celah di pinggir jalan diisi bangunan karangan.
// Sumbu: x ke timur, z ke selatan, satuan meter. Jalankan: node alat/olah-peta.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { KONFIG } from '../src/config.js';
import { buatBlok } from '../src/logic/blok.js';
import { buatAcak } from '../src/logic/acak.js';
import { jarakGaris, haluskan, poligonBerpotongan, luas, segitigakan, kotakTerkecil } from '../src/logic/bidang.js';

const LAT = -6.20725, LON = 106.79725;
const osm = JSON.parse(readFileSync(new URL('../data/palmerah-osm.json', import.meta.url))).elements;
const xz = (p) => [(p.lon - LON) * 111320 * Math.cos((LAT * Math.PI) / 180), -(p.lat - LAT) * 110574];

// jenis: 'aspal' (jalan besar, ada trotoar) atau 'beton' (jalan kampung)
const jalan = [
  { nama: 'Jl. Pasar Lama', jenis: 'aspal', lebar: 10, trotoar: 2.4, titik: [[-41, -285], [-55, -236], [-70, -187], [-93, -117], [-103, -78], [-110, -37], [-114, -8], [-119, 18], [-124, 29], [-136, 36], [-160, 39], [-186, 41], [-250, 45], [-322, 49], [-380, 53]] },
  { nama: 'Jl. Tepi Rel', jenis: 'aspal', lebar: 8.4, trotoar: 1.8, titik: [[184, -262], [146, -231], [107, -180], [75, -121], [42, -61], [13, -20], [-4, 11], [-17, 40], [-28, 70], [-62, 162], [-77, 197], [-94, 232], [-98, 241]] }, // berujung di Jl. Pabrik
  { nama: 'Jl. Sawo', jenis: 'beton', lebar: 6.4, trotoar: 0.7, titik: [[-93, -117], [-61, -113], [-45, -113], [75, -121]] },
  { nama: 'Jl. Kenari', jenis: 'beton', lebar: 6.4, trotoar: 0.7, titik: [[-124, 32], [-116, 41], [-63, 41], [-17, 40]] },
  { nama: 'Jl. Jati', jenis: 'beton', lebar: 6.4, trotoar: 0.7, titik: [[-116, 41], [-110, 100], [-103, 159], [-97, 205], [-94, 232]] },
  { nama: 'Jl. Pangkalan', jenis: 'beton', lebar: 7, trotoar: 0.7, titik: [[-70, -187], [-54, -181], [-38, -181], [13, -182], [60, -181], [107, -180]] },
  { nama: 'Jl. Gudang', jenis: 'beton', lebar: 6.4, trotoar: 0.7, titik: [[-178, 41], [-177, 83], [-181, 104], [-181, 116], [-177, 146], [-172, 158], [-158, 161], [-143, 159], [-103, 159]] },
  { nama: 'Gg. Tikus', jenis: 'beton', lebar: 5.2, trotoar: 0.4, titik: [[-110, -38], [-60, -36], [-21, -35], [6, -31], [22, -33]] },
  // Barat
  { nama: 'Jl. Melati', jenis: 'beton', lebar: 6.8, trotoar: 0.7, titik: [[-70, -187], [-95, -191], [-127, -195], [-149, -191], [-188, -182], [-264, -178], [-308, -174]] },
  { nama: 'Jl. Cempaka', jenis: 'beton', lebar: 7.4, trotoar: 0.8, titik: [[-308, -174], [-311, -130], [-313, -88], [-318, -20], [-322, 49]] },
  { nama: 'Jl. Anggrek', jenis: 'beton', lebar: 6.4, trotoar: 0.7, titik: [[-98, -96], [-160, -97], [-211, -94], [-262, -90], [-313, -88]] },
  { nama: 'Jl. Dahlia', jenis: 'beton', lebar: 6.4, trotoar: 0.7, titik: [[-213, -180], [-211, -94], [-216, -22], [-213, 42]] },
  // Selatan
  { nama: 'Jl. Kebon', jenis: 'beton', lebar: 6.6, trotoar: 0.7, titik: [[-172, 158], [-184, 164], [-198, 174], [-220, 208], [-238, 236]] },
  { nama: 'Jl. Pabrik', jenis: 'beton', lebar: 7.4, trotoar: 0.8, titik: [[-238, 236], [-177, 243], [-122, 246], [-98, 241]] },
  { nama: 'Jl. Kali', jenis: 'beton', lebar: 6.8, trotoar: 0.7, titik: [[-238, 236], [-272, 214], [-300, 170], [-316, 112], [-322, 49]] },
  // Seberang rel
  { nama: 'Jl. Timur Rel', jenis: 'beton', lebar: 7.6, trotoar: 1, titik: [[120, -121], [111, -98], [82, -32], [50, 42], [22, 103], [-10, 176]] },
  { nama: 'Jl. Plaza', jenis: 'aspal', lebar: 9.2, trotoar: 2, titik: [[120, -121], [148, -120], [160, -108], [170, -76], [188, -30], [197, 20], [207, 60], [234, 104], [240, 128], [205, 160], [152, 192], [124, 200], [104, 184], [62, 134], [44, 118], [22, 103]] },
  { nama: 'Jl. Taman', jenis: 'beton', lebar: 6.8, trotoar: 1, titik: [[44, 118], [61, 91], [98, 71], [150, 47], [203, 46]] },
  { nama: 'Jl. Parkiran', jenis: 'beton', lebar: 6.6, trotoar: 0.8, titik: [[90, -50], [112, -60], [138, -68], [171, -74]] },
  // Menyeberangi rel
  { nama: 'Jl. Sawo Timur', jenis: 'beton', lebar: 7, trotoar: 0.6, lintas: true, titik: [[75, -121], [98, -122], [120, -121]] },
  { nama: 'Jl. Perlintasan', jenis: 'beton', lebar: 7, trotoar: 0.6, lintas: true, titik: [[-63, 164], [-38, 169], [-10, 176]] },
].map((j) => ({ ...j, titik: haluskan(j.titik, j.jenis === 'aspal' ? 4 : 3) }));

const rel = [
  haluskan([[238, -278], [195, -253], [152, -215], [119, -170], [88, -113], [52, -35], [-7, 90], [-50, 183], [-83, 245], [-113, 323]], 4),
  haluskan([[237, -274], [200, -252], [157, -216], [124, -171], [93, -113], [57, -35], [-2, 91], [-45, 184], [-78, 246], [-108, 324]], 4),
];

const acak = buatAcak(1717);
const antara = (a, b) => a + (b - a) * acak();
const jarakRel = (x, z) => Math.min(...rel.map((r) => jarakGaris(x, z, r).jarak));

// Jarak dari tepi luar trotoar; negatif berarti di atas jalan atau trotoar
function ruangJalan(x, z) {
  let m = 1e9;
  for (const j of jalan) m = Math.min(m, jarakGaris(x, z, j.titik).jarak - j.lebar / 2 - j.trotoar);
  return m;
}
function tepiAman(poli, sela, selaRel = 9) {
  for (let i = 0; i < poli.length; i++) {
    const a = poli[i], b = poli[(i + 1) % poli.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
    for (let k = 0; k < n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n;
      if (ruangJalan(x, z) < sela || jarakRel(x, z) < selaRel) return false;
    }
  }
  return true;
}

const bangunan = [];
function tambah(poli, sifat) {
  const c = poli.reduce((s, p) => [s[0] + p[0] / poli.length, s[1] + p[1] / poli.length], [0, 0]);
  const r = Math.max(...poli.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
  for (const b of bangunan) {
    if (Math.hypot(b.c[0] - c[0], b.c[1] - c[1]) < r + b.r && poligonBerpotongan(poli, b.titik)) return false;
  }
  bangunan.push({ titik: poli, c, r, ...sifat });
  return true;
}
const dalamDaerah = ([x, z]) => x > -400 && x < 300 && z > -270 && z < 300;
// Dibiarkan terbuka: taman kota, kolam pancing, dan lahan pom bensin
export const TERBUKA = [{ nama: 'taman', x: 112, z: 96, r: 21 }, { nama: 'kolam', x: -288, z: 128, r: 19 }, { nama: 'pom', x: 146, z: 179, r: 5 }];
const diTerbuka = (x, z, r = 0) => TERBUKA.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + r);

// 1. Bangunan asli yang tidak mengenai jalan yang dirapikan
for (const e of osm) {
  if (!e.tags.building) continue;
  let p = e.geometry.map(xz).slice(0, -1);
  if (!p.every(dalamDaerah)) continue;
  p = p.filter((q, i) => Math.hypot(q[0] - p[(i + 1) % p.length][0], q[1] - p[(i + 1) % p.length][1]) > 0.6);
  if (p.length < 3) continue;
  if (luas(p) < 0) p.reverse();
  if (!tepiAman(p, 0.15) || p.some(([x, z]) => diTerbuka(x, z))) continue;
  const L = luas(p);
  tambah(p, { asal: 'osm', lantai: L > 900 ? 5 : L > 350 ? 3 : 1 + Math.floor(acak() * 2.4) });
}
const asli = bangunan.length;

// 2. Deret ruko dan rumah yang mengisi pinggir jalan
const kosong = []; // petak kosong di pinggir jalan: tempat warung tenda dan pohon
for (const j of jalan) {
  const pasar = j.nama === 'Jl. Pasar Lama';
  for (const sisi of [1, -1]) {
    let i = 0, s = 3;
    const t = j.titik;
    const pj = t.map((_, k) => (k ? Math.hypot(t[k][0] - t[k - 1][0], t[k][1] - t[k - 1][1]) : 0));
    const kum = pj.reduce((a, d) => [...a, (a.at(-1) ?? 0) + d], []);
    while (s < kum.at(-1) - 3) {
      const lebar = j.jenis === 'aspal' ? antara(4.2, 7.5) : antara(4, 7);
      const dalam = antara(6, 10);
      while (i < t.length - 2 && kum[i + 1] < s + lebar / 2) i++;
      const u = (s + lebar / 2 - kum[i]) / (kum[i + 1] - kum[i]);
      const ax = (t[i + 1][0] - t[i][0]) / pj[i + 1], az = (t[i + 1][1] - t[i][1]) / pj[i + 1];
      const nx = -az * sisi, nz = ax * sisi;
      const jarak = j.lebar / 2 + j.trotoar + antara(0.25, j.jenis === 'aspal' ? 0.5 : 0.9);
      const x = t[i][0] + (t[i + 1][0] - t[i][0]) * u + nx * jarak;
      const z = t[i][1] + (t[i + 1][1] - t[i][1]) * u + nz * jarak;
      const w = lebar / 2;
      const p = [[x - ax * w, z - az * w], [x + ax * w, z + az * w], [x + ax * w + nx * dalam, z + az * w + nz * dalam], [x - ax * w + nx * dalam, z - az * w + nz * dalam]];
      if (luas(p) < 0) p.reverse();
      // Di depan stasiun sisi rel dibiarkan terbuka, supaya peron dan kereta terlihat
      const stasiun = j.nama === 'Jl. Tepi Rel' && nx > 0 && z > -75 && z < 100;
      const sela = stasiun || acak() < 0.1;
      if (!sela && !diTerbuka(x + nx * dalam * 0.5, z + nz * dalam * 0.5, 11) && tepiAman(p, 0.12) && tambah(p, { asal: 'isi', lantai: pasar ? 2 + Math.floor(acak() * 2) : 1 + Math.floor(acak() * 1.9) })) {
        s += lebar + (acak() < 0.75 ? 0.05 : antara(0.8, 2));
      } else {
        const m = [x + nx * 1.6, z + nz * 1.6];
        if (!stasiun && ruangJalan(...m) > 1 && jarakRel(...m) > 7 && dalamDaerah(m) && !diTerbuka(...m, 9)) kosong.push({ x: m[0], z: m[1], arah: Math.atan2(-nx, -nz), jenis: j.jenis });
        s += sela ? 4 : 1.5;
      }
    }
  }
}

// 3. Rumah di belakang, supaya sela di antara deretan tidak kosong
for (let n = 0; n < 5200; n++) {
  const x = antara(-370, 275), z = antara(-245, 285);
  if (diTerbuka(x, z, 5)) continue;
  const r = ruangJalan(x, z);
  if (r < 5 || r > 34 || jarakRel(x, z) < 12) continue;
  const a = Math.round(acak() * 3) * 0.12 - 0.2, w = antara(2.6, 4.5), d = antara(3, 5);
  const p = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]);
  // Di antara Jl. Timur Rel dan rel hanya ada sedikit ruang: biarkan kosong
  if (tepiAman(p, 0.5)) tambah(p, { asal: 'belakang', lantai: 1 + Math.floor(acak() * 2) });
}

const bersih = kosong.filter((k) => !bangunan.some((b) => Math.hypot(b.c[0] - k.x, b.c[1] - k.z) < b.r + 1.4))
  .filter((k, i, a) => !a.slice(0, i).some((q) => Math.hypot(q.x - k.x, q.z - k.z) < 5));
const b2 = (v) => Math.round(v * 100) / 100;
const hasil = {
  sumber: 'Kerangka jalan dan sebagian bangunan: © kontributor OpenStreetMap, ODbL. Nama dan isinya karangan.',
  jalan: jalan.map((j) => ({ ...j, titik: j.titik.map((p) => p.map(b2)) })),
  terbuka: TERBUKA,
  rel: rel.map((r) => r.map((p) => p.map(b2))),
  bangunan: bangunan.map((b) => ({
    titik: b.titik.map((p) => p.map(b2)), lantai: b.lantai, asal: b.asal,
    segitiga: b.titik.length > 4 ? segitigakan(b.titik) : undefined,
    kotak: b.titik.length >= 4 && luas(b.titik) / kotakTerkecil(b.titik).luas > 0.86 || undefined,
  })),
  kosong: bersih.map((k) => ({ ...k, x: b2(k.x), z: b2(k.z), arah: b2(k.arah) })),
};
hasil.tembok = buatBlok(hasil, KONFIG).tembok;
for (const j of hasil.jalan) delete j.batas;
writeFileSync(new URL('../src/data/blok.json', import.meta.url), JSON.stringify(hasil));
console.log(`asli ${asli}, total ${bangunan.length} bangunan, ${bersih.length} petak kosong, ${Math.round(JSON.stringify(hasil).length / 1024)} KB`);
