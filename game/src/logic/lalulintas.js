import { buatAcak, jepit } from './acak.js';
import { buatGraf, Jalur } from './graf.js';
import { kontakBus, sudutBus, lajuTitik, titikDiBus } from './tabrakan.js';
import { ongkos, titikBus } from './angkutan.js';
import { diAntaraPalang } from './perlintasan.js';

// massa dibanding bus pemain; geser = jarak dari tengah jalan ke lajur
export const JENIS_KENDARAAN = {
  motor: { panjang: 1.9, lebar: 0.7, massa: 0.06, laju: 8.5, jumlah: 15, bulat: 1, geserLebih: 0.5 },
  mobil: { panjang: 4.1, lebar: 1.65, massa: 0.32, laju: 7.6, jumlah: 5, bulat: 3, geserLebih: 0 },
  angkot: { panjang: 3.8, lebar: 1.6, massa: 0.3, laju: 7, jumlah: 3, bulat: 3, geserLebih: 0 },
  bajaj: { panjang: 2.7, lebar: 1.3, massa: 0.15, laju: 6, jumlah: 4, bulat: 2, geserLebih: 0.2 },
  bus: { panjang: 7.4, lebar: 2.2, massa: 1, laju: 9, jumlah: 0, bulat: 4, geserLebih: 0 },
};
const PIKIR = 0.1; // detik antar keputusan tiap kendaraan
const TINGGAL_DI_JALAN = 0.35; // sela ke tepi jalan saat menghindar

const geserLajur = (j, tambah) => (j.jenis === 'aspal' ? j.lebar / 4 - 0.55 : j.lebar / 4 - 0.1) + tambah;

export function buatLaluLintas(blok, k, benih = 91) {
  const acak = buatAcak(benih);
  const graf = buatGraf(blok);
  const semua = [];
  let id = 0;
  for (const [jenis, sifat] of Object.entries(JENIS_KENDARAAN)) {
    for (let n = 0; n < sifat.jumlah * k.lalulintas.kepadatan; n++) {
      for (let coba = 0; coba < 40; coba++) {
        const boleh = bolehLewat(jenis);
        const pilihan = graf.ruas.filter(boleh);
        const d = { ruas: pilihan[Math.floor(acak() * pilihan.length)], arah: acak() < 0.5 ? 1 : -1 };
        const v = buatKendaraan(id, jenis, blok, d, acak, graf);
        if (d.ruas.panjang < 16) continue;
        v.s = 4 + acak() * (d.ruas.panjang - 12);
        tempatkan(v);
        if (Math.hypot(v.x - blok.mulaiX, v.z - blok.mulaiZ) < 30 || semua.some((q) => Math.hypot(q.x - v.x, q.z - v.z) < 9)) continue;
        semua.push(v);
        id++;
        break;
      }
    }
  }
  // Saingan mulai jauh dari pemain
  const awal = graf.ruas.filter((r) => r.jalan.nama === 'Jl. Tepi Rel').sort((a, b) => b.panjang - a.panjang)[0];
  const saingan = buatKendaraan(id++, 'bus', blok, { ruas: awal, arah: -1 }, acak, graf);
  Object.assign(saingan, { s: awal.panjang / 2, isi: [], uang: 0, direbut: 0, berhenti: null, jedaPintu: 0, tunggu: 0, bosan: 0 });
  tempatkan(saingan);
  semua.push(saingan);
  return { graf, acak, semua, saingan, hitung: 0 };
}

const bolehLewat = (jenis) => (r) => jenis === 'motor' || (r.jalan.nama !== 'Gg. Tikus' && (jenis !== 'bus' || !['Jl. Gudang', 'Jl. Kebon'].includes(r.jalan.nama)));

function buatKendaraan(id, jenis, blok, d, acak, graf) {
  const sifat = JENIS_KENDARAAN[jenis];
  const jalur = new Jalur(blok, (j) => geserLajur(j, jenis === 'bus' ? 0.1 : sifat.geserLebih * (acak() * 0.6 + 0.4)), jenis === 'bus' ? 8.5 : jenis === 'motor' ? 4 : 5.5);
  jalur.sambung(d);
  const v = {
    id, jenis, sifat, jalur, s: 3, v: 0, x: 0, z: 0, arah: 0, warna: Math.floor(acak() * 1000), lajuMaks: sifat.laju * (0.85 + acak() * 0.3),
    geser: 0, geserMau: 0, // menghindar ke kanan (+) atau ke kiri (-) dari lajurnya
    kx: 0, kz: 0, kvx: 0, kvz: 0, kr: 0, kvr: 0, // tergeser karena ditabrak
    macet: 0, tembus: 0, kesal: 0, jedaKlakson: 0, target: 0, pikir: acak() * PIKIR, terhalang: null, rem: false, belok: 0,
  };
  while (jalur.ujung < 60) lanjutkan(v, graf, acak, null);
  return v;
}

function lanjutkan(v, graf, acak, pilih) {
  const pilihan = graf.lanjutan(v.jalur.akhir, bolehLewat(v.jenis));
  const d = (pilih && pilih(pilihan)) || pilihan[Math.floor(acak() * pilihan.length)];
  v.jalur.sambung(d);
}

const p1 = {}, p2 = {};
// As depan dan belakang sama-sama di jalur, jadi badan panjang berbelok dengan wajar
function tempatkan(v) {
  const L = v.sifat.panjang * 0.3;
  const a = v.jalur.di(v.s + L, p1), b = v.jalur.di(Math.max(v.jalur.titik[0].s, v.s - L), p2);
  const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
  let dx = a.x - b.x, dz = a.z - b.z;
  const D = Math.hypot(dx, dz) || 1;
  dx /= D;
  dz /= D;
  // kanan = (-uz, ux)
  v.x = x - dz * v.geser + v.kx;
  v.z = z + dx * v.geser + v.kz;
  v.arahJalur = Math.atan2(dx, dz);
  v.arah = v.arahJalur + v.kr - (v.condongGeser ?? 0);
}

// Badan panjang diwakili beberapa lingkaran
function lingkaran(daftar, x, z, arah, panjang, lebar, bulat, vx, vz, ref) {
  const r = lebar / 2 + 0.08, s = Math.sin(arah), c = Math.cos(arah);
  const m = Math.max(0, panjang / 2 - r * 0.85);
  for (let i = 0; i < bulat; i++) {
    const u = bulat === 1 ? 0 : -m + (2 * m * i) / (bulat - 1);
    daftar.push({ x: x + s * u, z: z + c * u, r, vx, vz, ref });
  }
}

const c1 = {};
// Jarak bebas di depan bila bergeser `g` dari lajur; penghalangnya disimpan di hasil.oleh
function bebas(v, rintangan, g, maks, hasil) {
  const setengah = v.sifat.panjang / 2, w = v.sifat.lebar / 2 + 0.22;
  hasil.oleh = null;
  for (let u = 0.3; u < maks; u += 1) {
    if (v.s + setengah + u > v.jalur.ujung - 0.5) break;
    const p = v.jalur.di(v.s + setengah + u, c1);
    // Geseran berubah perlahan dari yang sekarang ke yang dituju
    const t = Math.min(1, u / Math.max(1.5, Math.abs(g - v.geser) * 1.7)), gg = v.geser + (g - v.geser) * t;
    const x = p.x - p.uz * gg, z = p.z + p.ux * gg;
    for (const r of rintangan) {
      if (r.ref === v) continue;
      const dx = r.x - x, dz = r.z - z;
      if (dx * dx + dz * dz < (r.r + w) ** 2) {
        // Yang sudah di samping atau belakang moncong tidak menghalangi
        const ox = r.x - v.x, oz = r.z - v.z;
        if (ox * Math.sin(v.arah) + oz * Math.cos(v.arah) < setengah * 0.4) continue;
        hasil.oleh = r;
        return u;
      }
    }
  }
  return maks;
}

// Aman bergeser ke samping sejauh `beda`? Memeriksa yang ada tepat di sebelah badan.
function sampingAman(v, rintangan, beda) {
  const s = Math.sin(v.arahJalur), c = Math.cos(v.arahJalur), P = v.sifat.panjang / 2, w = v.sifat.lebar / 2 + 0.12;
  for (const r of rintangan) {
    if (r.ref === v) continue;
    const dx = r.x - v.x, dz = r.z - v.z;
    const maju = dx * s + dz * c, kanan = -dx * c + dz * s;
    if (Math.abs(maju) > P + r.r + 0.7) continue;
    if (beda > 0 ? kanan > 0 && kanan - r.r < w + beda : kanan < 0 && -kanan - r.r < w - beda) return false;
  }
  return true;
}

function belakangAman(v, rintangan) {
  const s = Math.sin(v.arah), c = Math.cos(v.arah), P = v.sifat.panjang / 2, w = v.sifat.lebar / 2 + 0.15;
  return !rintangan.some((r) => {
    if (r.ref === v) return false;
    const maju = (r.x - v.x) * s + (r.z - v.z) * c, kanan = -(r.x - v.x) * c + (r.z - v.z) * s;
    return maju < 0 && maju > -P - r.r - 1.3 && Math.abs(kanan) < w + r.r;
  });
}

// Jangan masuk ke rel bila di seberangnya tidak ada tempat untuk seluruh badan kendaraan.
// Mengembalikan jarak dari moncong ke palang pertama, atau null bila boleh terus.
function relPenuh(v, dunia, rintangan) {
  const setengah = v.sifat.panjang / 2, w = v.sifat.lebar / 2 + 0.22;
  for (const l of dunia.perlintasan) {
    if (Math.hypot(l.x - v.x, l.z - v.z) > l.jarak + 22 || diAntaraPalang(l, v.x, v.z, setengah)) continue;
    let masuk = null, keluar = null;
    for (let u = setengah; u < 46 && v.s + u < v.jalur.ujung; u += 1) {
      const p = v.jalur.di(v.s + u, c1);
      if (diAntaraPalang(l, p.x, p.z)) { masuk ??= u; keluar = null; } else if (masuk !== null) keluar ??= u;
      if (masuk === null) continue;
      if (keluar !== null && u > keluar + v.sifat.panjang + 1.5) break;
      for (const r of rintangan) {
        if (r.ref === v || r.palang || r.orang || Math.hypot(r.vx, r.vz) > 1.5) continue;
        if ((r.x - p.x) ** 2 + (r.z - p.z) ** 2 < (r.r + w) ** 2) return { gap: Math.max(0, masuk - setengah), l };
      }
    }
  }
  return null;
}

const h1 = {}, h2 = {};
function putuskan(v, dunia, rintangan, dt) {
  const { k, kejadian } = dunia;
  const dekat = rintangan.filter((r) => !(r.palang && diAntaraPalang(r.palang, v.x, v.z, v.sifat.panjang / 2)) && Math.abs(r.x - v.x) < 30 && Math.abs(r.z - v.z) < 30 && !(v.tembus > 0 && r.ref !== dunia.bus && !r.orang));
  const jauh = 5 + v.v * 1.9;
  let gap = bebas(v, dekat, v.geserMau, jauh, h1);
  let oleh = h1.oleh;

  const pelan = oleh && Math.hypot(oleh.vx, oleh.vz) < 1.6;
  const ruas = v.jalur.di(v.s, c1).d.ruas.jalan;
  const lajur = geserLajur(ruas, 0);
  if (v.kesal <= 0 && (pelan || v.geserMau !== 0) && (v.pikirGeser = (v.pikirGeser ?? 0) - dt) <= 0) {
    v.pikirGeser = 0.4;
    const lurus = bebas(v, dekat, 0, 13, h2);
    if (v.geserMau !== 0 && lurus >= 12.5 && sampingAman(v, dekat, -v.geser)) v.geserMau = 0;
    else if (pelan && gap < 9) {
      // Cari geseran terkecil yang bebas, tetap di badan jalan
      const maksKanan = lajur + ruas.lebar / 2 - v.sifat.lebar / 2 - TINGGAL_DI_JALAN;
      const maksKiri = ruas.lebar / 2 - lajur - v.sifat.lebar / 2 - TINGGAL_DI_JALAN;
      let baik = null;
      for (const g of [0.7, -0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 5]) {
        if (g > maksKanan || -g > maksKiri) continue;
        if (bebas(v, dekat, g, 21, h2) >= 20) { baik = g; break; }
      }
      if (baik !== null) {
        v.geserMau = baik;
        gap = bebas(v, dekat, baik, jauh, h1);
        oleh = h1.oleh;
      }
    }
  }
  const penuh = relPenuh(v, dunia, rintangan);
  if (penuh && penuh.gap < gap) {
    gap = penuh.gap;
    oleh = { vx: 0, vz: 0, ref: null, palang: penuh.l };
  }
  v.terhalang = oleh?.ref ?? null;
  // Geser hanya selangkah demi selangkah, selama sebelahnya kosong
  const beda = v.geserMau - v.geser;
  v.tahanGeser = Math.abs(beda) > 0.05 && !sampingAman(v, dekat, Math.sign(beda) * Math.min(0.45, Math.abs(beda)));

  // Laju: batas jenis, tikungan di depan, lalu jarak ke penghalang
  let mau = v.lajuMaks * (ruas.jenis === 'beton' ? 0.72 : 1);
  const a = v.jalur.di(v.s + 2 + v.v * 0.4, p1), ax = a.ux, az = a.uz;
  const b = v.jalur.di(Math.min(v.jalur.ujung, v.s + 8 + v.v * 0.6), p2);
  const belok = Math.atan2(ax * b.uz - az * b.ux, ax * b.ux + az * b.uz);
  v.belok = belok;
  mau = Math.min(mau, Math.max(2.4, 9 - Math.abs(belok) * 5.4));
  if (oleh) {
    const searah = Math.max(0, oleh.vx * Math.sin(v.arah) + oleh.vz * Math.cos(v.arah));
    // Di belakang yang diam, sisakan ruang untuk ancang-ancang menyalip
    const sela = pelan && !oleh.orang && v.geserMau === 0 ? 3.6 : 1.1;
    mau = Math.min(mau, Math.sqrt(Math.max(0, gap - sela) * 5) + searah * 0.9);
    if (gap < sela + 0.1) mau = 0;
  }
  if (Math.abs(beda) > 0.35) mau = Math.min(mau, 2.7);
  // Melewati sesuatu dengan sela tipis: pelan-pelan
  if (v.geserMau !== 0) mau = Math.min(mau, 4.2);
  if (v.kesal > 0) mau = 0;
  v.target = mau;

  // Buntu di depan bus pemain, atau di belakang kendaraan yang butuh mundur: beri jalan
  v.buntu = v.v < 0.3 && oleh && !oleh.orang ? (v.buntu ?? 0) + dt : 0;
  v.perluMundur = (v.terhalang === dunia.bus && v.buntu > 5) || (v.buntu > 1 && !!v.terhalang?.perluMundur);
  if (v.perluMundur && !v.antrePalang && !(v.mundur > 0)) v.mundur = 3.2;
  if (v.mundur > 0) {
    v.mundur -= dt;
    v.belakangBebas = v.s - v.jalur.titik[0].s > v.sifat.panjang + 1 && belakangAman(v, dekat);
  }

  // Antre di palang bukan kemacetan: jangan menyerobot atau mundur
  v.antrePalang = !!oleh && (!!oleh.palang || !!oleh.ref?.antrePalang || (oleh.ref === dunia.bus && dunia.perlintasan.some((p) => p.menutup && Math.hypot(p.x - v.x, p.z - v.z) < 34)));
  if (v.antrePalang) v.macet = v.buntu = 0;

  // Terjebak
  if (v.v < 0.3 && oleh && v.kesal <= 0) {
    v.macet += dt;
    if (v.terhalang === dunia.bus && v.macet > 2.2 && v.jedaKlakson <= 0) {
      v.jedaKlakson = 2.5 + dunia.lalulintas.acak() * 5;
      kejadian.push({ jenis: 'klaksonLain', x: v.x, z: v.z, motor: v.jenis === 'motor', bus: v.jenis === 'bus', keBus: true });
    }
    // Saling mengunci dengan kendaraan lain: salah satu boleh merayap lewat
    if (v.terhalang !== dunia.bus && !oleh.orang && v.macet > 5 + (v.id % 5)) { v.tembus = 3; v.macet = 0; }
  } else v.macet = Math.max(0, v.macet - dt * 2);
}

// Sudut-sudut badan kendaraan
function sudutKendaraan(v, lebih = 0) {
  const s = Math.sin(v.arah), c = Math.cos(v.arah), P = v.sifat.panjang / 2 + lebih, L = v.sifat.lebar / 2 + lebih;
  return [[P, -L], [P, L], [-P, L], [-P, -L]].map(([m, n]) => [v.x + s * m - c * n, v.z + c * m + s * n]);
}
export const kendaraanMenimpa = (dunia, bus, sela) => dunia.lalulintas.semua.filter((v) => Math.hypot(v.x - bus.x, v.z - bus.z) < 10 && kontakBus(sudutBus(bus, dunia.k), { poli: sudutKendaraan(v, sela) }));

// Pindahkan kendaraan ke ruas lain yang jauh dari pemain
export function pindahkan(dunia, v) {
  const { lalulintas: l, bus, blok } = dunia;
  const ruas = l.graf.ruas.filter((r) => bolehLewat(v.jenis)(r) && r.panjang > 40);
  for (let n = 0; n < 60; n++) {
    const d = { ruas: ruas[Math.floor(l.acak() * ruas.length)], arah: l.acak() < 0.5 ? 1 : -1 };
    const lama = v.jalur;
    v.jalur = new Jalur(blok, lama.geserDi, lama.potong);
    v.jalur.sambung(d);
    v.s = 10 + l.acak() * (d.ruas.panjang - 26);
    Object.assign(v, { v: 0, geser: 0, geserMau: 0, kx: 0, kz: 0, kvx: 0, kvz: 0, kr: 0, kvr: 0, kesal: 0, macet: 0, mundur: 0, buntu: 0, henti: null, abaikanSampai: -1 });
    while (v.jalur.ujung < 60) lanjutkan(v, l.graf, l.acak, null);
    tempatkan(v);
    if (Math.hypot(v.x - bus.x, v.z - bus.z) > 60 && !l.semua.some((q) => q !== v && Math.hypot(q.x - v.x, q.z - v.z) < 10)) return;
  }
}

// ---- Tabrakan dengan bus pemain: keduanya terdorong sesuai massanya
const sudut = [[0, 0], [0, 0], [0, 0], [0, 0]];
function tabrak(dunia, v) {
  const { bus, k } = dunia;
  const s = Math.sin(v.arah), c = Math.cos(v.arah), P = v.sifat.panjang / 2, L = v.sifat.lebar / 2;
  [[P, -L], [P, L], [-P, L], [-P, -L]].forEach(([m, n], i) => {
    sudut[i][0] = v.x + s * m - c * n;
    sudut[i][1] = v.z + c * m + s * n;
  });
  const h = kontakBus(sudutBus(bus, k), { poli: sudut });
  if (!h) return;
  const m = v.sifat.massa;
  const habis = Math.hypot(v.kx, v.kz) > 2.6; // sudah terdorong sejauh mungkin
  const bagian = habis ? 0 : 1 / (1 + m);
  bus.x += h.nx * h.dalam * (1 - bagian);
  bus.z += h.nz * h.dalam * (1 - bagian);
  v.kx -= h.nx * h.dalam * bagian;
  v.kz -= h.nz * h.dalam * bagian;
  const [bx, bz] = lajuTitik(bus, h.x, h.z);
  const vx = s * v.v + v.kvx, vz = c * v.v + v.kvz;
  const vn = (bx - vx) * h.nx + (bz - vz) * h.nz;
  if (vn < 0) {
    const rx = h.x - bus.x, rz = h.z - bus.z, putar = rz * h.nx - rx * h.nz;
    const j = (-1.15 * vn) / (1 + (putar * putar) / k.bus.inersia + (habis ? 0 : 1 / m));
    const bs = Math.sin(bus.arah), bc = Math.cos(bus.arah);
    bus.u += j * (h.nx * bs + h.nz * bc);
    bus.w += j * (-h.nx * bc + h.nz * bs);
    bus.r += (putar * j) / k.bus.inersia;
    if (!habis) {
      v.kvx -= (j / m) * h.nx;
      v.kvz -= (j / m) * h.nz;
      const M = Math.hypot(v.kvx, v.kvz);
      if (M > 7) { v.kvx *= 7 / M; v.kvz *= 7 / M; }
      v.kvr = jepit(v.kvr + ((h.z - v.z) * h.nx - (h.x - v.x) * h.nz) * -vn * 0.25, -1.6, 1.6);
    }
    v.v *= 0.3;
    if (-vn > 0.8) {
      if (v.kesal <= 0) dunia.kejadian.push({ jenis: 'serempet', keras: -vn, kendaraan: v.jenis, x: h.x, z: h.z });
      v.kesal = Math.max(v.kesal, 1.6 + Math.min(2.5, -vn * 0.4));
    }
  }
}

export function langkahLaluLintas(dunia, dt) {
  const { lalulintas: l, bus, angkutan: a, blok } = dunia;
  l.hitung++;
  // Rintangan disusun 20 kali per detik
  if (l.hitung % 6 === 1 || !l.rintangan) {
    const R = (l.rintangan = []);
    const vx = Math.sin(bus.arah) * bus.u - Math.cos(bus.arah) * bus.w, vz = Math.cos(bus.arah) * bus.u + Math.sin(bus.arah) * bus.w;
    lingkaran(R, bus.x, bus.z, bus.arah, dunia.k.bus.panjang, dunia.k.bus.lebar, 5, vx, vz, bus);
    for (const v of l.semua) lingkaran(R, v.x, v.z, v.arah, v.sifat.panjang, v.sifat.lebar, v.sifat.bulat, Math.sin(v.arah) * v.v, Math.cos(v.arah) * v.v, v);
    // Orang yang sedang di badan jalan
    for (const p of [...a.tunggu, ...a.pergi]) if ((p.laju > 0 || p.keadaan === 'nyeberang') && blok.jarakJalan(p.x, p.z) < -0.3) R.push({ x: p.x, z: p.z, r: 0.4, vx: 0, vz: 0, ref: p, orang: true });
    for (const q of blok.parkirBulat) R.push(q);
    // Palang yang turun menahan semua kendaraan yang belum berada di atas rel
    for (const p of dunia.perlintasan) if (p.menutup) for (const g of p.palang) for (let u = -1; u <= 1; u += 0.5) {
      R.push({ x: g.x + Math.cos(g.arah) * u * g.lebar * 0.45, z: g.z - Math.sin(g.arah) * u * g.lebar * 0.45, r: 0.45, vx: 0, vz: 0, ref: p, orang: true, palang: p });
    }
  }
  for (const v of l.semua) {
    v.kesal = Math.max(0, v.kesal - dt);
    v.tembus = Math.max(0, v.tembus - dt);
    v.jedaKlakson -= dt;
    if ((v.pikir -= dt) <= 0) {
      putuskan(v, dunia, l.rintangan, (v.selang ?? PIKIR) - v.pikir);
      // Yang jauh dari pemain cukup berpikir lebih jarang
      v.pikir = Math.abs(v.x - bus.x) > 170 || Math.abs(v.z - bus.z) > 170 ? PIKIR * 2.5 : PIKIR;
      v.selang = v.pikir;
      while (v.jalur.ujung - v.s < 60) lanjutkan(v, l.graf, l.acak, v === l.saingan ? (o) => pilihJalanSaingan(dunia, o) : null);
      if (v.s - v.jalur.titik[0].s > 40) v.jalur.pangkas(v.s - 15);
    }
    if (v === l.saingan) aturSaingan(dunia, dt);
    v.rem = v.target < v.v - 0.3 || v.v < 0.2;
    const mundur = v.mundur > 0 && v.kesal <= 0;
    if (mundur) v.v = v.belakangBebas ? Math.max(-1.8, v.v - 2.5 * dt) : 0;
    else v.v = v.target > v.v ? Math.min(v.target, v.v + 2.6 * dt) : Math.max(v.target, v.v - 7 * dt);
    v.s += v.v * dt;

    const lama = v.geser;
    if (!v.tahanGeser) v.geser += jepit(v.geserMau - v.geser, -1.7 * dt, 1.7 * dt) * Math.max(Math.min(1, Math.abs(v.v) / 2), v.macet > 1.5 ? 0.35 : 0);
    v.condongGeser = (v.condongGeser ?? 0) + ((v.v > 0.5 ? jepit((v.geser - lama) / dt / v.v, -0.35, 0.35) : 0) - (v.condongGeser ?? 0)) * Math.min(1, dt * 6);

    // Sisa dorongan tabrakan mereda; sambil jalan ia kembali ke jalurnya
    v.kx += v.kvx * dt;
    v.kz += v.kvz * dt;
    const jauh = Math.hypot(v.kx, v.kz);
    if (jauh > 3) { v.kx *= 3 / jauh; v.kz *= 3 / jauh; v.kvx = v.kvz = 0; }
    v.kr = jepit(v.kr + v.kvr * dt, -0.7, 0.7);
    const redam = Math.exp(-3.5 * dt), pulang = Math.exp(-(Math.abs(v.v) * 0.22 + (v.kesal > 0 ? 0 : 0.12)) * dt);
    v.kvx *= redam; v.kvz *= redam; v.kvr *= redam;
    v.kx *= pulang; v.kz *= pulang; v.kr *= pulang;
    tempatkan(v);
    if (Math.abs(v.x - bus.x) < 9 && Math.abs(v.z - bus.z) < 9) tabrak(dunia, v);
  }
}

// ---- Bus saingan
const PINTU_SAINGAN = [1.35, 2.78];

// Orang yang bisa dijemput dari sebuah ruas dengan arah tertentu
function layak(blok, p, d) {
  if (p.keadaan !== 'tunggu') return false;
  const j = blok.jalanTerdekat(p.x, p.z, blok.jalanDalam);
  if (j.jalan.nama !== d.ruas.jalan.nama) return false;
  const kananGambar = -Math.cos(j.arah) * (p.x - j.x) + Math.sin(j.arah) * (p.z - j.z) > 0;
  if (d.ruas.jalan.jenis === 'aspal' && kananGambar === d.arah > 0) return false; // sisi yang salah
  const s = blok.panjangJalan({ titik: j.jalan.titik.slice(0, j.i + 1) }) + j.t * Math.hypot(j.jalan.titik[j.i + 1][0] - j.jalan.titik[j.i][0], j.jalan.titik[j.i + 1][1] - j.jalan.titik[j.i][1]);
  return s > d.ruas.a + 6 && s < d.ruas.b - 6;
}

// Ia tidak lewat semua jalan, jadi tidak mengambil orang yang tujuannya tidak bisa ia capai
const bisaDiantar = (a, p) => bolehLewat('bus')({ jalan: a.tempat[p.ke].jalan });

function pilihJalanSaingan(dunia, pilihan) {
  const { lalulintas: l, angkutan: a, blok } = dunia;
  const g = l.graf, boleh = bolehLewat('bus');
  // Banyaknya orang per ruas berarah, dihitung sekali
  const nilai = new Map();
  const harga = (d) => {
    const q = `${d.ruas.no}${d.arah}`;
    if (!nilai.has(q)) nilai.set(q, a.tunggu.filter((p) => bisaDiantar(a, p) && layak(blok, p, d)).length + l.saingan.isi.filter((p) => { const t = a.tempat[p.ke]; return t.jalan.nama === d.ruas.jalan.nama; }).length * 0.9);
    return nilai.get(q);
  };
  // Lihat empat ruas ke depan; orang yang lebih dekat lebih berharga
  const cari = (d, sisa, jarak) => {
    const diri = harga(d) / (1 + (jarak + d.ruas.panjang / 2) / 70);
    if (!sisa) return diri;
    return diri + Math.max(0, ...g.lanjutan(d, boleh).map((e) => cari(e, sisa - 1, jarak + d.ruas.panjang)));
  };
  let baik = null, m = -1;
  for (const d of pilihan) {
    // Tetap bersaing di wilayah pemain: makin jauh, makin kuat dorongan untuk mendekat
    const s = g.simpul[g.ujung(d)], jauh = Math.hypot(l.saingan.x - dunia.bus.x, l.saingan.z - dunia.bus.z);
    const mendekat = (jauh - Math.hypot(s.x - dunia.bus.x, s.z - dunia.bus.z)) / 100;
    const n = cari(d, 3, 0) + l.acak() * 0.08 + mendekat * Math.max(0, Math.min(2.5, (jauh - 130) / 80));
    if (n > m) { m = n; baik = d; }
  }
  return baik;
}

function aturSaingan(dunia, dt) {
  const { lalulintas: l, angkutan: a, blok, k, kejadian } = dunia;
  const v = l.saingan;
  const g = k.angkutan;
  v.jedaPintu -= dt;
  v.tunggu = Math.max(0, v.tunggu - dt);
  const pintu = titikBus(v, ...PINTU_SAINGAN);

  // Cari alasan berhenti di depan, beberapa kali per detik
  if ((v.lihat = (v.lihat ?? 0) - dt) <= 0) {
    v.lihat = 0.15;
    v.henti = null;
    const s = Math.sin(v.arah), c = Math.cos(v.arah);
    const calon = (x, z) => {
      const dx = x - v.x, dz = z - v.z;
      return { maju: dx * s + dz * c - PINTU_SAINGAN[1], kiri: dx * c - dz * s };
    };
    const di = v.jalur.di(v.s, c1).d;
    const aspal = di.ruas.jalan.jenis === 'aspal';
    let dekat = 1e9;
    if (v.isi.length < k.lalulintas.muatSaingan) for (const p of a.tunggu) {
      if (p.keadaan !== 'direbut' && (p.keadaan !== 'tunggu' || p.panggil || p.kaget > 0 || !bisaDiantar(a, p))) continue;
      const q = calon(p.x, p.z);
      if (q.maju < -2.5 || q.maju > 24 || q.kiri > 7 || q.kiri < (aspal ? 0.6 : -5.5)) continue;
      if (blok.jalanTerdekat(p.x, p.z).jalan.nama !== di.ruas.jalan.nama) continue;
      dekat = Math.min(dekat, Math.max(0, q.maju));
    }
    for (const p of v.isi) {
      const t = a.tempat[p.ke];
      if (t.jalan.nama !== di.ruas.jalan.nama) continue;
      const q = calon(t.x, t.z);
      if (q.maju > -3 && q.maju < 24) dekat = Math.min(dekat, Math.max(0, q.maju));
    }
    if (dekat < 1e9 && v.s > (v.abaikanSampai ?? -1)) v.henti = dekat;
  }
  if (v.henti !== null && v.henti !== undefined) {
    v.henti -= v.v * dt;
    v.target = Math.min(v.target, v.henti < 0.5 ? 0 : Math.sqrt(2 * 2.6 * v.henti));
  }
  if (v.tunggu > 0) v.target = 0;
  if (v.v > 0.3) {
    for (const p of a.tunggu) if (p.keadaan === 'direbut' && Math.hypot(p.x - pintu[0], p.z - pintu[1]) > 9) p.keadaan = 'tunggu';
    return;
  }

  // Berhenti: turunkan yang sampai, lalu ambil yang menunggu
  const ramai = v.isi.length + v.direbut + v.uang;
  v.sepi = v.henti === null || ramai !== v.ramai || a.tunggu.some((p) => p.keadaan === 'direbut') ? 0 : (v.sepi ?? 0) + dt;
  v.ramai = ramai;
  if (v.sepi > 4) { v.abaikanSampai = v.s + 22; v.sepi = 0; } // tidak ada yang bisa naik: jalan terus
  for (let i = v.isi.length - 1; i >= 0 && v.jedaPintu <= 0; i--) {
    const t = a.tempat[v.isi[i].ke];
    if (Math.hypot(t.x - v.x, t.z - v.z) > 13) continue;
    const [p] = v.isi.splice(i, 1);
    v.uang += p.bayar;
    v.jedaPintu = g.jedaTurun;
    v.tunggu = 0.9;
    a.turunDari(dunia, p, pintu);
  }
  if (v.isi.length >= k.lalulintas.muatSaingan) return;
  for (let i = a.tunggu.length - 1; i >= 0; i--) {
    const p = a.tunggu[i];
    const dx = pintu[0] - p.x, dz = pintu[1] - p.z, J = Math.hypot(dx, dz);
    if (p.keadaan === 'tunggu' && J < 8 && p.kaget <= 0 && !p.panggil && bisaDiantar(a, p)) {
      const kiri = (p.x - v.x) * Math.cos(v.arah) - (p.z - v.z) * Math.sin(v.arah);
      if (kiri < 0.6 && blok.jalanTerdekat(v.x, v.z).jalan.jenis === 'aspal') continue;
      p.keadaan = 'direbut';
    }
    if (p.keadaan !== 'direbut') continue;
    v.tunggu = Math.max(v.tunggu, 0.6);
    if (J > 0.5) {
      const L = Math.min(J, g.lajuJalan * dt);
      // Bus pemain memotong di depannya: ia berhenti, atau batal naik kalau bus itu melaju
      if (titikDiBus(p.x + (dx / J) * 0.4, p.z + (dz / J) * 0.4, dunia.bus, k, 0.4)) {
        p.laju = 0;
        if (Math.abs(dunia.bus.u) > 1) p.keadaan = 'tunggu';
        continue;
      }
      p.x += (dx / J) * L;
      p.z += (dz / J) * L;
      p.laju = g.lajuJalan;
      p.arah = Math.atan2(dx, dz);
    } else if (v.jedaPintu <= 0) {
      a.tunggu.splice(i, 1);
      v.jedaPintu = g.jedaNaik;
      v.direbut++;
      v.isi.push({ ...p, payung: false, melambai: false, bayar: ongkos(p, a, k), tempatDuduk: bangkuKosong(v.isi, k), umurNaik: 0 });
      kejadian.push({ jenis: 'direbut', x: v.x, z: v.z });
    }
  }
}

function bangkuKosong(isi, k) {
  const ada = new Set(isi.map((p) => p.tempatDuduk));
  for (let i = 0; i < k.lalulintas.muatSaingan; i++) if (!ada.has(i)) return i;
  return 0;
}
