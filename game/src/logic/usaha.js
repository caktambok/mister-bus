import { jepit } from './acak.js';

// Uang, setoran, utang, bensin, kondisi bus, dan modifikasi. Semua uang dalam rupiah bulat.
export const BAGIAN = ['ban', 'rem', 'mesin', 'bodi', 'lampuKiri', 'lampuKanan'];
const JENIS_BUKU = ['ongkos', 'bensin', 'servis', 'modif', 'derek', 'setoran', 'bayarUtang', 'talangan'];

const bukuBaru = (saldoAwal, utangAwal) => ({ saldoAwal, utangAwal, ...Object.fromEntries(JENIS_BUKU.map((n) => [n, 0])) });

export function buatUsaha(k) {
  const g = k.usaha;
  return {
    uang: 0, utang: 0, hari: 1, setoranHari: g.setoranPertama, terbayar: 0,
    bensin: g.bensinAwal, kondisi: { ...g.kondisiAwal },
    modif: Object.fromEntries(Object.keys(g.modif).map((n) => [n, 0])),
    gaya: { ...g.gayaAwal }, punya: Object.fromEntries(Object.entries(g.gayaAwal).map(([n, id]) => [n, [id]])),
    buku: bukuBaru(0, 0), kemarin: null,
  };
}

// Uang yang seharusnya ada menurut buku hari ini. Talangan = biaya yang dibayarkan juragan dan menjadi utang.
export const saldoBuku = (b) => b.saldoAwal + b.ongkos + b.talangan - b.bensin - b.servis - b.modif - b.derek - b.setoran - b.bayarUtang;
export const utangBuku = (b) => b.utangAwal + b.talangan - b.bayarUtang;
export const sisaSetoran = (u) => u.setoranHari - u.terbayar;

function keluar(u, jenis, jumlah) {
  u.uang -= jumlah;
  u.buku[jenis] += jumlah;
}
// Bayar walau uang kurang: kekurangannya ditalangi juragan
function keluarAtauUtang(u, jenis, jumlah) {
  const kurang = Math.max(0, jumlah - u.uang);
  u.uang += kurang;
  u.buku.talangan += kurang;
  u.utang += kurang;
  keluar(u, jenis, jumlah);
  return kurang;
}

export function terimaOngkos(u, jumlah) {
  u.uang += jumlah;
  u.buku.ongkos += jumlah;
}

// ---- Setoran dan utang
export function bayarSetoran(u, jumlah = Infinity) {
  const n = Math.min(jumlah, sisaSetoran(u), u.uang);
  if (n <= 0) return 0;
  keluar(u, 'setoran', n);
  u.terbayar += n;
  return n;
}
export function bayarUtang(u, jumlah = Infinity) {
  const n = Math.min(jumlah, u.utang, u.uang);
  if (n <= 0) return 0;
  keluar(u, 'bayarUtang', n);
  u.utang -= n;
  return n;
}

export function tutupBuku(u, k) {
  const kurang = sisaSetoran(u);
  u.utang += kurang;
  u.kemarin = { ...u.buku, hari: u.hari, setoranHari: u.setoranHari, jadiUtang: kurang, saldoAkhir: u.uang, utangAkhir: u.utang };
  u.hari++;
  u.setoranHari = k.usaha.setoran;
  u.terbayar = 0;
  u.buku = bukuBaru(u.uang, u.utang);
  return kurang;
}

// ---- Bensin dan servis
const bulatNaik = (n) => Math.ceil(n / 500) * 500;
export const hargaBensin = (u, k) => bulatNaik((1 - u.bensin) * k.usaha.hargaBensin);
// Yang akan terjadi bila `isiBensin` dipanggil sekarang: jumlah rupiah, dan apakah dibonkan
export function tawaranBensin(u, k) {
  const penuh = hargaBensin(u, k), bayar = Math.min(penuh, Math.floor(u.uang / 500) * 500);
  if (penuh < 500) return { jumlah: 0, bon: false };
  if (bayar >= 500) return { jumlah: bayar, bon: false };
  return u.bensin < 0.1 ? { jumlah: bulatNaik(k.usaha.bonBensin * k.usaha.hargaBensin), bon: true } : { jumlah: 0, bon: false };
}
export function isiBensin(u, k) {
  const penuh = hargaBensin(u, k);
  if (penuh < 500) return 0;
  const bayar = Math.min(penuh, Math.floor(u.uang / 500) * 500);
  if (bayar >= 500) {
    keluar(u, 'bensin', bayar);
    u.bensin = bayar === penuh ? 1 : Math.min(1, u.bensin + bayar / k.usaha.hargaBensin);
    return bayar;
  }
  // Tidak punya uang dan tangki hampir kering: dibonkan sedikit supaya bisa narik lagi
  if (u.bensin < 0.1) {
    const bon = bulatNaik(k.usaha.bonBensin * k.usaha.hargaBensin);
    keluarAtauUtang(u, 'bensin', bon);
    u.bensin += k.usaha.bonBensin;
    return bon;
  }
  return 0;
}

export const hargaServis = (u, k, bagian) => bulatNaik((1 - u.kondisi[bagian]) * k.usaha.servis[bagian]);
export function servis(u, k, bagian) {
  const h = hargaServis(u, k, bagian);
  if (h <= 0 || u.uang < h) return false;
  keluar(u, 'servis', h);
  u.kondisi[bagian] = 1;
  return true;
}

// ---- Modifikasi
export const terkunci = (u, k) => u.utang > k.usaha.batasUtang;
export const hargaModif = (u, k, jenis) => k.usaha.modif[jenis][u.modif[jenis]] ?? null;
export function pasangModif(u, k, jenis) {
  const h = hargaModif(u, k, jenis);
  if (h === null || terkunci(u, k) || u.uang < h) return false;
  keluar(u, 'modif', h);
  u.modif[jenis]++;
  return true;
}
// Gaya yang sudah dibeli bisa dipakai lagi tanpa membayar
export function pakaiGaya(u, k, jenis, id) {
  const g = k.usaha.gaya[jenis].find((q) => q.id === id);
  if (!g) return false;
  if (!u.punya[jenis].includes(id)) {
    if (terkunci(u, k) || u.uang < g.harga) return false;
    keluar(u, 'modif', g.harga);
    u.punya[jenis].push(id);
  }
  u.gaya[jenis] = id;
  return true;
}

export const bayarDerek = (u, k) => keluarAtauUtang(u, 'derek', k.usaha.derek);

// ---- Pengaruh kondisi dan modifikasi pada bus
export function sifatBus(u) {
  const c = u.kondisi, m = u.modif;
  const tarikan = (0.72 + 0.28 * c.mesin) * (1 + 0.13 * m.mesin), rem = (0.66 + 0.34 * c.rem) * (1 + 0.09 * m.rem);
  // Mesin dan rem yang lebih bagus juga lebih halus: tenaganya bertambah tanpa menambah guncangan
  const halus = Math.max(1, tarikan / 0.874, rem / 0.864);
  return {
    tarikan, rem,
    daya: (0.72 + 0.28 * c.mesin) * (1 + 0.17 * m.mesin),
    cengkeram: 0.82 + 0.18 * c.ban,
    miring: 1 - 0.2 * m.suspensi,
    tahanOleng: halus * (1 + 0.13 * m.suspensi + 0.04 * m.rem),
    sabar: 1 + 0.18 * m.kursi,
    habis: u.bensin <= 0,
  };
}

// Tiap langkah: bensin terpakai, bagian menjadi aus
export function langkahUsaha(dunia, dt) {
  const { usaha: u, bus, k } = dunia;
  const a = k.usaha.aus;
  const jarak = Math.abs(bus.u) * dt;
  if (u.bensin > 0) {
    u.bensin = Math.max(0, u.bensin - jarak * k.usaha.bensinPerMeter * (0.7 + 0.6 * bus.gas) - dt * k.usaha.bensinPerDetik);
    if (u.bensin === 0) dunia.kejadian.push({ jenis: 'bensinHabis' });
  }
  const c = u.kondisi;
  const kurangi = (n, d) => { c[n] = jepit(c[n] - d, 0, 1); };
  kurangi('ban', jarak * a.ban + Math.min(1, bus.selip) * Math.min(1, Math.abs(bus.u) / 3) * dt * a.selip);
  kurangi('rem', jarak * bus.rem * a.rem);
  kurangi('mesin', jarak * a.mesin);
  bus.sifat = sifatBus(u);
}

export function catatKejadian(dunia, e) {
  const { usaha: u, bus, k } = dunia;
  if (e.jenis === 'turun') terimaOngkos(u, e.bayar);
  else if (e.jenis === 'tabrak' || e.jenis === 'serempet') {
    u.kondisi.bodi = jepit(u.kondisi.bodi - e.keras * k.usaha.aus.bodi, 0, 1);
    // Benturan keras di moncong memecahkan lampu di sisi itu
    const dx = e.x - bus.x, dz = e.z - bus.z;
    const maju = dx * Math.sin(bus.arah) + dz * Math.cos(bus.arah), kiri = dx * Math.cos(bus.arah) - dz * Math.sin(bus.arah);
    if (maju > k.bus.panjang / 2 - 0.6 && e.keras > k.usaha.aus.lampuPecah) {
      const n = kiri > 0 ? 'lampuKiri' : 'lampuKanan';
      if (u.kondisi[n] > 0) {
        u.kondisi[n] = 0;
        dunia.kejadian.push({ jenis: 'lampuPecah', sisi: n });
      }
    }
  }
}

// Tutup buku begitu jam melewati batasnya, sekali per hari
export function periksaHari(dunia) {
  const { usaha: u, alam, k } = dunia;
  if (alam.hari <= u.hari || alam.jam < k.usaha.tutupJam) return;
  const kurang = tutupBuku(u, k);
  dunia.kejadian.push({ jenis: 'hariBaru', kurang });
}

// ---- Simpanan: hanya menerima isi yang masuk akal
export function dariSimpanan(k, d) {
  const u = buatUsaha(k);
  if (!d || typeof d !== 'object') return u;
  const bulat = (n, bawaan) => (Number.isSafeInteger(n) && n >= 0 ? n : bawaan);
  const pecahan = (n, bawaan) => (Number.isFinite(n) ? jepit(n, 0, 1) : bawaan);
  u.uang = bulat(d.uang, 0);
  u.utang = bulat(d.utang, 0);
  u.hari = Math.max(1, bulat(d.hari, 1));
  u.setoranHari = bulat(d.setoranHari, k.usaha.setoran);
  u.terbayar = Math.min(u.setoranHari, bulat(d.terbayar, 0));
  u.bensin = pecahan(d.bensin, u.bensin);
  for (const n of BAGIAN) u.kondisi[n] = pecahan(d.kondisi?.[n], u.kondisi[n]);
  for (const n in u.modif) u.modif[n] = Math.min(k.usaha.modif[n].length, bulat(d.modif?.[n], 0));
  for (const n in u.gaya) {
    const ada = k.usaha.gaya[n].map((q) => q.id);
    const punya = Array.isArray(d.punya?.[n]) ? d.punya[n].filter((id) => ada.includes(id)) : [];
    u.punya[n] = [...new Set([u.gaya[n], ...punya])];
    if (u.punya[n].includes(d.gaya?.[n])) u.gaya[n] = d.gaya[n];
  }
  for (const n of ['saldoAwal', 'utangAwal', ...JENIS_BUKU]) u.buku[n] = bulat(d.buku?.[n], 0);
  // Buku yang tidak cocok dengan saldo dimulai lagi dari saldo sekarang
  if (saldoBuku(u.buku) !== u.uang || utangBuku(u.buku) !== u.utang) u.buku = bukuBaru(u.uang, u.utang);
  if (d.kemarin && typeof d.kemarin === 'object') u.kemarin = Object.fromEntries(Object.entries(d.kemarin).filter(([, v]) => Number.isFinite(v)));
  return u;
}
