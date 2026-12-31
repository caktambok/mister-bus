import { titikDiBus } from './tabrakan.js';

// Bus berjalan di kiri dan pintunya di kiri. Calon penumpang di sisi kanan menyeberang dulu
// ke trotoar kiri begitu melihat bus datang, asal masih sempat dan jalannya aman.

// Letak seseorang terhadap jalan: jarak sepanjang jalan dan sisinya (1 = kanan arah gambar)
function letak(blok, p) {
  const j = blok.jalanTerdekat(p.x, p.z, blok.jalanDalam), t = j.jalan.titik;
  const s = blok.panjangJalan({ titik: t.slice(0, j.i + 1) }) + j.t * Math.hypot(t[j.i + 1][0] - t[j.i][0], t[j.i + 1][1] - t[j.i][1]);
  return { j: j.jalan, arah: j.arah, s, sisi: -Math.cos(j.arah) * (p.x - j.x) + Math.sin(j.arah) * (p.z - j.z) > 0 ? 1 : -1 };
}

const terhadapBus = (bus, p) => {
  const s = Math.sin(bus.arah), c = Math.cos(bus.arah), dx = p.x - bus.x, dz = p.z - bus.z;
  return { maju: dx * s + dz * c, kiri: dx * c - dz * s, jauh: Math.hypot(dx, dz) };
};

// Tempat menyeberang terdekat yang garisnya bebas dari bus, tiang, dan mobil parkir
function cariGaris(dunia, l, pinggir) {
  const { blok, bus, k } = dunia, L = blok.panjangJalan(l.j);
  const searah = Math.cos(l.arah - bus.arah) > 0 ? 1 : -1;
  for (let n = 0; n <= 12; n += 1.5) for (const du of n ? [n * searah, -n * searah] : [0]) {
    const s = l.s + du;
    if (s < 3 || s > L - 3) continue;
    const a = pinggir(blok, l.j, s, l.sisi), b = pinggir(blok, l.j, s, -l.sisi);
    if (!a || !b) continue;
    const M = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5);
    let bebas = true;
    for (let i = 0; i <= M && bebas; i++) {
      const x = a.x + ((b.x - a.x) * i) / M, z = a.z + ((b.z - a.z) * i) / M;
      bebas = !titikDiBus(x, z, bus, k, 0.7) && !blok.padatDi(x, z, 0.25);
    }
    if (bebas) return { dari: a, ke: b };
  }
  return null;
}

// Sempat sampai di seberang sebelum bus pemain tiba?
function sempat(dunia, maju, lebar) {
  const { bus, k } = dunia;
  if (bus.u < k.angkutan.lajuBerhenti) return true;
  return (maju - k.bus.panjang / 2 - 1.5) / bus.u > lebar / k.angkutan.lajuJalan + 1.2;
}

// Tidak ada kendaraan yang akan memotong garis selama ia menyeberang
function aman(dunia, a, b, nekat) {
  const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, L = Math.hypot(b.x - a.x, b.z - a.z);
  const lama = L / dunia.k.angkutan.lajuJalan + 0.8;
  for (const v of dunia.lalulintas.semua) {
    const dx = mx - v.x, dz = mz - v.z;
    if (Math.abs(dx) > 60 || Math.abs(dz) > 60) continue;
    const s = Math.sin(v.arah), c = Math.cos(v.arah), P = v.sifat.panjang / 2;
    if (Math.abs(dx * c - dz * s) > L / 2 + 1.5) continue;
    const maju = dx * s + dz * c;
    if (maju < -P - 0.7) continue; // sudah lewat
    if (maju < P + 0.7) return false; // tepat di garisnya
    if (v.v < 0.4) continue;
    // Setelah lama menunggu ia mengangkat tangan dan melangkah, asal mobilnya masih bisa berhenti
    if (nekat ? maju - P < 3 + (v.v * v.v) / 8 : (maju - P - 1) / v.v < lama) return false;
  }
  return true;
}

export function mulaiMenyeberang(dunia, p, { diam, tepi, muat, pinggir, pintu }) {
  const { blok, bus, k } = dunia, g = k.angkutan;
  if (!muat || p.panggil || p.kaget > 0) return;
  const b = terhadapBus(bus, p);
  if (b.jauh > g.lihatBus) return;
  if (diam > 0.35) {
    if (!tepi || Math.hypot(p.x - pintu[0], p.z - pintu[1]) > g.jangkauKanan) return;
  } else if (bus.u < g.lajuBerhenti || b.maju < 8) return;
  const l = letak(blok, p), kini = blok.jalanTerdekat(bus.x, bus.z, blok.jalanDalam);
  const sudut = Math.cos(l.arah - bus.arah);
  if (l.j.lintas || kini.jalan.nama !== l.j.nama || Math.abs(sudut) < 0.6) return;
  if (l.sisi === (sudut > 0 ? -1 : 1)) return; // sudah di sisi kiri
  if (!sempat(dunia, b.maju, l.j.lebar + 1.2)) return;
  const garis = cariGaris(dunia, l, pinggir);
  if (!garis) return;
  Object.assign(p, { keadaan: 'nyeberang', tahap: 'tepi', garis, jejak: [[garis.dari.x, garis.dari.z]], tujuan: 0, lamaTepi: 0, lajuJalan: g.lajuJalan });
}

const selesai = (p, x, z, lain) => Object.assign(p, { keadaan: 'tunggu', jejak: [[x, z]], tujuan: 0, garis: null, tahap: null, lajuJalan: undefined, laju: 0, ...lain });

export function langkahMenyeberang(dunia, p, dt, { diam, muat, pinggir, pintu }) {
  const { bus, blok } = dunia, g = dunia.k.angkutan, { dari, ke } = p.garis;
  const b = terhadapBus(bus, p);
  // Terlalu jauh untuk digerakkan: selesaikan saja
  if (b.jauh > 80) {
    const q = p.tahap === 'jalan' ? ke : dari;
    [p.x, p.z] = [q.x, q.z];
    return selesai(p, q.x, q.z, { arah: q.arah });
  }
  if (p.kaget > 0) return;
  const sampai = Math.hypot(p.jejak[0][0] - p.x, p.jejak[0][1] - p.z) < 0.4;
  if (p.tahap === 'tepi') {
    p.lamaTepi += dt;
    // Busnya sudah lewat, penuh, atau garisnya kini terhalang bus
    if (!muat || (diam <= 0.35 && b.maju < 4) || p.lamaTepi > 25) return selesai(p, dari.x, dari.z);
    if (!sampai || !sempat(dunia, b.maju, Math.hypot(ke.x - dari.x, ke.z - dari.z)) || !aman(dunia, dari, ke, p.lamaTepi > 5)) return;
    if (diam > 0.35 && !(p.garis = cariGaris(dunia, letak(blok, p), pinggir))) return selesai(p, p.x, p.z);
    if (Math.hypot(p.garis.dari.x - p.x, p.garis.dari.z - p.z) > 0.6) { p.jejak = [[p.garis.dari.x, p.garis.dari.z]]; return; }
    p.tahap = 'jalan';
    p.jejak = [[p.garis.ke.x, p.garis.ke.z]];
    dunia.kejadian.push({ jenis: 'nyeberang', jalan: bus.u > 1 });
    return;
  }
  if (sampai) return selesai(p, ke.x, ke.z, { arah: ke.arah, susul: true });
  // Bus sudah berhenti di dekatnya: langsung ke pintu lewat depan moncong
  if (diam > 0.35 && muat && Math.hypot(p.x - pintu[0], p.z - pintu[1]) < g.jangkauSusul) {
    p.keadaan = 'menuju';
    p.lamaMenuju = p.selip = 0;
    p.posLama = null;
    return;
  }
  // Bus berhenti tepat di tempat tujuannya: cari trotoar kiri yang lain
  if (!p.laju && diam > 1) {
    const l = letak(blok, p), kiriGambar = letak(blok, ke).sisi;
    const garis = cariGaris(dunia, { ...l, sisi: -kiriGambar }, pinggir);
    if (garis) { p.garis = garis; p.jejak = [[garis.ke.x, garis.ke.z]]; }
  }
}

// Bus pergi saat ia masih di badan jalan: teruskan menyeberang, jangan berdiri di tengah
export function lanjutMenyeberang(p) {
  Object.assign(p, { keadaan: 'nyeberang', tahap: 'jalan', jejak: [[p.garis.ke.x, p.garis.ke.z]], tujuan: 0 });
}
