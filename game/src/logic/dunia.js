import { buatBlok } from './blok.js';
import { buatBus, majukanBus, ayunkanBodi } from './bus.js';
import { selesaikanTabrakan } from './tabrakan.js';
import { majukanBenda } from './benda.js';
import { majukanOrang } from './orang.js';
import { isiBlok } from './isi.js';
import { buatAngkutan, langkahAngkutan, titikBus } from './angkutan.js';
import { buatLaluLintas, langkahLaluLintas, kendaraanMenimpa, pindahkan } from './lalulintas.js';
import { buatAlam, langkahAlam } from './alam.js';
import { campur } from './acak.js';
import { buatUsaha, dariSimpanan, langkahUsaha, catatKejadian, periksaHari, bayarDerek, sifatBus } from './usaha.js';
import { buatPerlintasan, langkahPerlintasan, palangPadat } from './perlintasan.js';
import { bilang, tanggapiKernet } from './kernet.js';

// Seluruh keadaan permainan. Kejadian untuk gambar dan suara ditumpuk di `kejadian`.
// `simpanan`: { usaha, alam } dari permainan sebelumnya, atau kosong
export function buatDunia(data, k, benih, simpanan) {
  const blok = buatBlok(data, k);
  const isi = isiBlok(blok);
  const m = k.mulai;
  const dunia = { k, blok, ...isi, bus: buatBus(m.x, m.z, m.arah), waktu: 0, kereta: { s: -1e3, tunggu: 9, arah: 1 }, kejadian: [], tabrakTerakhir: -1 };
  // Taruh tepat di lajur kiri, searah jalan
  const j = blok.jalanTerdekat(m.x, m.z);
  taruhDiJalan(dunia, j);
  dunia.angkutan = buatAngkutan(blok, k, benih);
  dunia.alam = buatAlam(k, benih);
  dunia.usaha = simpanan ? dariSimpanan(k, simpanan.usaha) : buatUsaha(k);
  if (simpanan?.alam) {
    for (const n of ['jam', 'hujan', 'hujanMau', 'basah']) if (Number.isFinite(simpanan.alam[n])) dunia.alam[n] = Math.max(0, Math.min(n === 'jam' ? 23.99 : 1, simpanan.alam[n]));
    // Hari kalender hanya boleh sama dengan hari buku, atau satu di depannya selama lewat tengah malam
    dunia.alam.hari = dunia.usaha.hari + (dunia.alam.jam < k.usaha.tutupJam && dunia.usaha.hari < simpanan.alam.hari ? 1 : 0);
  }
  dunia.bus.sifat = sifatBus(dunia.usaha);
  dunia.pangkalan = dunia.angkutan.tempat.find((t) => t.nama === 'Pangkalan');
  // Mobil parkir sebagai rintangan bagi lalu lintas
  blok.parkirBulat = isi.parkir.flatMap((p) => [-1.2, 0, 1.2].map((u) => ({ x: p.x + Math.sin(p.arah) * u, z: p.z + Math.cos(p.arah) * u, r: 0.9, vx: 0, vz: 0, ref: p })));
  dunia.perlintasan = buatPerlintasan(blok);
  dunia.lalulintas = buatLaluLintas(blok, k, benih && benih + 90);
  if (simpanan) pulihkanPerjalanan(dunia, simpanan);
  return dunia;
}

// Letak bus dan penumpangnya dari simpanan. Isi yang tidak masuk akal diabaikan.
function pulihkanPerjalanan(dunia, { bus: b, penumpang }) {
  const { bus, angkutan: a, k } = dunia;
  if (b && [b.x, b.z, b.arah].every(Number.isFinite)) {
    Object.assign(bus, { x: b.x, z: b.z, arah: b.arah });
    kembaliKeJalan(dunia);
  }
  if (!Array.isArray(penumpang)) return;
  const pecahan = (n) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1);
  for (const p of penumpang.slice(0, k.angkutan.kursi + k.angkutan.berdiri)) {
    if (!a.tempat[p?.ke] || !Array.isArray(p.asal) || p.asal.length !== 2 || !p.asal.every((n) => Number.isFinite(n) && Math.abs(n) < 400)) continue;
    a.tambahPenumpang({ ke: p.ke, asal: p.asal, sabar: pecahan(p.sabar), nyaman: pecahan(p.nyaman), jarakNaik: Number.isFinite(p.terbawa) ? bus.jarak - Math.max(0, p.terbawa) : bus.jarak, tempatDuduk: a.naik.length });
  }
}
export const isiSimpanan = ({ usaha, alam, bus, angkutan: a }) => ({
  usaha,
  alam: { jam: alam.jam, hari: alam.hari, hujan: alam.hujan, hujanMau: alam.hujanMau, basah: alam.basah },
  bus: { x: bus.x, z: bus.z, arah: bus.arah },
  penumpang: a.naik.map((p) => ({ ke: p.ke, asal: p.asal, sabar: p.sabar, nyaman: p.nyaman, terbawa: bus.jarak - p.jarakNaik })),
});

// Lalu lintas Indonesia: di kiri. Kiri arah gerak = (cos arah, -sin arah)
function taruhDiJalan(dunia, j, geser) {
  const g = geser ?? (j.jalan.jenis === 'aspal' ? j.jalan.lebar / 4 : 0);
  Object.assign(dunia.bus, buatBus(j.x + Math.cos(j.arah) * g, j.z - Math.sin(j.arah) * g, j.arah));
}

// Ke titik jalan terdekat yang bebas, selalu di dalam blok
export function kembaliKeJalan(dunia) {
  const { bus, blok, k } = dunia;
  const { jarak, arah } = bus;
  const j = blok.jalanTerdekat(bus.x, bus.z, blok.jalanDalam);
  const garis = { titik: j.jalan.titik };
  const L = blok.panjangJalan(garis);
  const s0 = blok.panjangJalan({ titik: j.jalan.titik.slice(0, j.i + 1) }) + Math.hypot(j.x - j.jalan.titik[j.i][0], j.z - j.jalan.titik[j.i][1]);
  const lajur = j.jalan.jenis === 'aspal' ? j.jalan.lebar / 4 : 0;
  // Putaran pertama: titik yang juga bebas kendaraan. Kalau tidak ada yang dekat, kendaraannya yang disingkirkan.
  for (const bersihkan of dunia.lalulintas ? [false, true] : [true])
  for (let n = 0; n < (bersihkan ? 60 : 14); n++) {
    const s = Math.max(6, Math.min(L - 6, s0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 2));
    const p = { ...blok.diJalan(garis, s), jalan: j.jalan };
    if (Math.cos(p.arah - arah) < 0) p.arah += Math.PI;
    for (const g of [lajur, lajur / 2, 0]) {
      taruhDiJalan(dunia, p, g);
      const uji = { ...bus };
      if (!selesaikanTabrakan(uji, blok, k) && uji.x === bus.x && uji.z === bus.z) {
        const timpa = dunia.lalulintas ? kendaraanMenimpa(dunia, bus, 0.8) : [];
        if (timpa.length && !bersihkan) continue;
        for (const v of timpa) pindahkan(dunia, v);
        bus.jarak = jarak;
        return;
      }
    }
  }
}

// Tombol R: hanya saat bus pelan, supaya bukan pengganti rem. Naik-turun penumpang ditahan sebentar.
export function mintaKembali(dunia) {
  if (Math.hypot(dunia.bus.u, dunia.bus.w) > 1.5) {
    bilang(dunia, 'tahan', 3, 2);
    return false;
  }
  kembaliKeJalan(dunia);
  dunia.angkutan.tahanSampai = dunia.waktu + 2.5;
  return true;
}

// Boleh masuk pangkalan bila bus berhenti di depannya
export function bisaMasukPangkalan(dunia) {
  const { bus, pangkalan: p, k } = dunia;
  return Math.hypot(bus.x - p.x, bus.z - p.z) < k.usaha.radiusPangkalan && Math.hypot(bus.u, bus.w) < 0.6;
}

export function bisaIsiPom(dunia) {
  const { bus, k } = dunia;
  return dunia.usaha.bensin < 0.97 && Math.hypot(bus.u, bus.w) < 0.6 && dunia.angkutan.tempat.some((t) => t.pom && Math.hypot(bus.x - t.x, bus.z - t.z) < k.usaha.radiusPom);
}

// Diderek ke pangkalan: penumpang turun di tempat tanpa membayar
export function derek(dunia) {
  const { angkutan: a, bus, pangkalan: p } = dunia;
  bayarDerek(dunia.usaha, dunia.k);
  for (const q of a.naik.splice(0)) {
    a.kecewa++;
    a.turunDari(dunia, q, titikBus(bus, 1.6, 2.78));
  }
  // Yang tadi menghampiri tidak mengejar sampai ke pangkalan
  for (const q of a.tunggu) {
    if (q.keadaan === 'menuju') q.keadaan = 'tunggu';
    q.panggil = false;
  }
  a.ngetem = null;
  a.diam = 0;
  Object.assign(bus, { x: p.x, z: p.z, arah: p.arah });
  kembaliKeJalan(dunia);
}

export function langkahDunia(dunia, input, dt) {
  const { k, blok, bus, kejadian } = dunia;
  const lama = kejadian.length;
  dunia.waktu += dt;
  langkahAlam(dunia.alam, k, dt);
  bus.cengkeram = campur(k.alam.cengkeramKering, k.bus.cengkeram, dunia.alam.basah);
  majukanBus(bus, input, k, dt);
  langkahLaluLintas(dunia, dt);
  langkahPerlintasan(dunia, dt);
  const t = selesaikanTabrakan(bus, blok, k, palangPadat(dunia));
  if (t && t.keras > k.tabrakan.minimalSuara && dunia.waktu - dunia.tabrakTerakhir > 0.25) {
    dunia.tabrakTerakhir = dunia.waktu;
    kejadian.push({ jenis: 'tabrak', ...t });
  }
  // Jaring pengaman kalau bus entah bagaimana lolos dari blok atau naik ke rel
  if ((dunia.cekLuar = (dunia.cekLuar ?? 0) + dt) > 1) {
    dunia.cekLuar = 0;
    if (blok.ruang(bus.x, bus.z) > 14) {
      kembaliKeJalan(dunia);
      kejadian.push({ jenis: 'pindah' });
    }
  }
  ayunkanBodi(bus, blok.tinggi, k, dt);
  majukanBenda(dunia.benda, bus, blok, k, dt, kejadian);
  majukanOrang(dunia.orang, bus, blok, k, dt, kejadian);
  langkahAngkutan(dunia, dt);
  langkahUsaha(dunia, dt);
  periksaHari(dunia);
  // Panjangnya dibaca ulang: mencatat satu kejadian bisa menambah kejadian lain, misalnya lampu pecah
  for (let i = lama; i < kejadian.length; i++) {
    catatKejadian(dunia, kejadian[i]);
    tanggapiKernet(dunia, kejadian[i]);
  }

  const r = dunia.kereta;
  if (r.tunggu > 0) {
    r.tunggu -= dt;
    if (r.tunggu <= 0) {
      r.arah *= -1;
      r.s = 0;
      r.v = k.kereta.laju;
      kejadian.push({ jenis: 'kereta' });
    }
  } else {
    r.v = r.bahaya ? Math.max(0, (r.v ?? k.kereta.laju) - k.kereta.rem * dt) : Math.min(k.kereta.laju, (r.v ?? k.kereta.laju) + 1.5 * dt);
    r.s += r.v * dt;
    if (r.s > dunia.panjangRel + k.kereta.gerbong * k.kereta.panjangGerbong) r.tunggu = k.kereta.jeda;
  }
}
