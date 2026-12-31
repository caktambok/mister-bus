import { jarakGaris } from './bidang.js';
import { sudutBus } from './tabrakan.js';

const SETENGAH_KERETA = 1.35;

// Dua perlintasan kereta. Palang turun sebelum kereta datang dan naik setelah ekornya lewat.
export function buatPerlintasan(blok) {
  const [relA, relB] = blok.data.rel.map((t) => ({ titik: t }));
  const sepanjang = (g, q) => blok.panjangJalan({ titik: g.titik.slice(0, q.i + 1) }) + q.t * Math.hypot(g.titik[q.i + 1][0] - g.titik[q.i][0], g.titik[q.i + 1][1] - g.titik[q.i][1]);
  return blok.jalan.filter((j) => j.lintas).map((j) => {
    const L = blok.panjangJalan(j);
    // Titik jalan yang memotong rel, lalu palang di kedua sisinya
    let sA = 0, sB = 0, dA = 1e9, dB = 1e9;
    for (let s = 0; s <= L; s += 0.25) {
      const p = blok.diJalan(j, s);
      const a = jarakGaris(p.x, p.z, relA.titik).jarak, b = jarakGaris(p.x, p.z, relB.titik).jarak;
      if (a < dA) [dA, sA] = [a, s];
      if (b < dB) [dB, sB] = [b, s];
    }
    const tengah = blok.diJalan(j, (sA + sB) / 2);
    const jarak = Math.abs(sA - sB) / 2 + 5.2;
    const palang = [-1, 1].map((n) => ({ ...blok.diJalan(j, (sA + sB) / 2 + n * jarak), sisi: n, lebar: j.lebar + 0.6 }));
    for (const p of palang) {
      const s = Math.sin(p.arah), c = Math.cos(p.arah), W = p.lebar / 2;
      p.poli = [[-W, -0.12], [W, -0.12], [W, 0.12], [-W, 0.12]].map(([u, v]) => [p.x + c * u + s * v, p.z - s * u + c * v]);
    }
    const qA = jarakGaris(tengah.x, tengah.z, relA.titik), qB = jarakGaris(tengah.x, tengah.z, relB.titik);
    return {
      nama: j.nama, x: tengah.x, z: tengah.z, arah: tengah.arah, jarak, palang, tutup: 0, menutup: false,
      sRel: [sepanjang(relA, qA), sepanjang(relB, qB)],
      badan: [[relA, qA], [relB, qB]].map(([g, q]) => badanKereta(g.titik, q)),
    };
  });
}

// Kotak setebal gerbong di titik potong rel: padat selama rangkaian sedang lewat
function badanKereta(titik, q) {
  const [a, b] = [titik[q.i], titik[q.i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, x = a[0] + ux * L * q.t, z = a[1] + uz * L * q.t;
  return { poli: [[-9, -1], [9, -1], [9, 1], [-9, 1]].map(([m, n]) => [x + ux * m - uz * n * SETENGAH_KERETA, z + uz * m + ux * n * SETENGAH_KERETA]) };
}

// Titik-titik di badan kendaraan, dari hidung sampai ekor
const titikBadan = (v, panjang) => [-0.5, -0.25, 0, 0.25, 0.5].map((n) => [v.x + Math.sin(v.arah) * panjang * n, v.z + Math.cos(v.arah) * panjang * n]);
const diRel = (blok, n, titik, l, lebih) => titik.some(([x, z]) => Math.hypot(x - l.x, z - l.z) < l.jarak + 9 && jarakGaris(x, z, blok.data.rel[n]).jarak < SETENGAH_KERETA + lebih);

// Sedang berada di antara kedua palang?
export const diAntaraPalang = (p, x, z, lebih = 0) => Math.abs((x - p.x) * Math.sin(p.arah) + (z - p.z) * Math.cos(p.arah)) < p.jarak + lebih && Math.hypot(x - p.x, z - p.z) < p.jarak + 9;

// Letak kepala dan ekor kereta di sepanjang rel, menurut arah jalannya
export function letakKereta(dunia, l) {
  const r = dunia.kereta, n = r.arah > 0 ? 0 : 1;
  const s = r.arah > 0 ? l.sRel[0] : dunia.panjangRel - l.sRel[n];
  return { keSini: s - r.s, ekor: r.s - s - dunia.k.kereta.gerbong * dunia.k.kereta.panjangGerbong };
}

export function langkahPerlintasan(dunia, dt) {
  const { kereta: r, bus, k } = dunia;
  let bahaya = false, busDiRel = false;
  const badan = [...titikBadan(bus, k.bus.panjang), ...sudutBus(bus, k)];
  for (const l of dunia.perlintasan) {
    let mau = false;
    l.kereta = null;
    if (r.tunggu <= 0) {
      const { keSini, ekor } = letakKereta(dunia, l);
      mau = keSini < k.kereta.laju * k.kereta.palangTurun && ekor < 4;
      const n = r.arah > 0 ? 0 : 1;
      // Kereta mengerem kalau masih ada badan bus, atau kendaraan yang diam, di atas relnya
      if (keSini > -2 && keSini < k.kereta.jarakRem) {
        if (diRel(dunia.blok, n, badan, l, 0.4)) bahaya = busDiRel = true;
        else if (dunia.lalulintas.semua.some((v) => v.v < 1 && Math.hypot(v.x - l.x, v.z - l.z) < l.jarak + 4 && diRel(dunia.blok, n, titikBadan(v, v.sifat.panjang), l, 0.9))) bahaya = true;
      }
      if (keSini < 3 && ekor < 2) l.kereta = l.badan[n];
    } else if (r.tunggu < k.kereta.palangTurun) {
      // Kereta belum muncul, tetapi sebentar lagi. Arah berikutnya kebalikan yang terakhir.
      const n = r.arah > 0 ? 1 : 0, s = r.arah > 0 ? dunia.panjangRel - l.sRel[n] : l.sRel[n];
      mau = r.tunggu + s / k.kereta.laju < k.kereta.palangTurun;
    }
    if (mau && !l.menutup) dunia.kejadian.push({ jenis: 'palang', x: l.x, z: l.z });
    l.menutup = mau;
    l.tutup = Math.max(0, Math.min(1, l.tutup + (mau ? dt / 2.2 : -dt / 1.8)));
    // Palang hanya menahan dari luar, supaya yang telanjur di rel bisa keluar
    const dalam = badan.some(([x, z]) => diAntaraPalang(l, x, z, -0.1));
    if (l.tutup > 0.75 && !dalam) l.menahan = true;
    else if (l.tutup < 0.5 || diAntaraPalang(l, bus.x, bus.z, 0)) l.menahan = false;
  }
  if (busDiRel && !r.busDiRel) dunia.kejadian.push({ jenis: 'bahayaKereta' });
  r.bahaya = bahaya;
  r.busDiRel = busDiRel;
}
export const palangPadat = (dunia) => dunia.perlintasan.flatMap((l) => [...(l.menahan ? l.palang : []), ...(l.kereta ? [l.kereta] : [])]);
