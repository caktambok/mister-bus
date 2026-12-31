// Supir otomatis yang hanya memakai empat tombol yang juga dimiliki pemain.
import { KONFIG } from '../src/config.js';
import { buatHari, langkahHari } from '../src/logic/hari.js';

export const GAYA = {
  halus: { laju: 13, remNyaman: 1.7, samping: 1.9, gasMaks: 0.65 },
  biasa: { laju: 14, remNyaman: 2.6, samping: 2.8, gasMaks: 0.85 },
  kasar: { laju: 17, remNyaman: 5.5, samping: 5.5, gasMaks: 1 },
  lambat: { laju: 6, remNyaman: 1.5, samping: 1.8, gasMaks: 0.6 },
};

export function buatSupir(gaya) {
  const g = GAYA[gaya];
  return function supir(h) {
    const { bus, rute, k } = h;
    const halte = h.halte[h.berikut];
    const jarakHalte = halte.s - bus.s;

    // Kecepatan aman: tikungan di depan dan titik berhenti
    let aman = g.laju;
    for (let u = 0; u <= 60; u += 3) {
      const lengkung = Math.abs(rute.titik(bus.s + u).kappa);
      if (lengkung > 1e-4) aman = Math.min(aman, Math.sqrt(g.samping / lengkung + 2 * g.remNyaman * 0.8 * u));
    }
    const berhenti = Math.sqrt(2 * g.remNyaman * Math.max(0, jarakHalte - 0.4));
    aman = Math.min(aman, Math.max(berhenti, jarakHalte > 0.5 ? 0.7 : 0));

    const galat = aman - bus.v;
    const pedalRem = galat < 0 ? Math.min(1, (g.remNyaman + -galat * 2.5 - 1) / k.bus.remMaks) : 0;
    const rem = pedalRem > 0.02 && bus.rem < pedalRem;
    const gas = !rem && galat > 0.3 && (g.gasMaks === 1 || bus.gas < g.gasMaks);

    const tujuanD = jarakHalte < 45 ? 2.45 : k.jalan.tengahLajur;
    const kappa = rute.titik(bus.s + bus.v * 0.3).kappa;
    const v = Math.max(3, bus.v);
    const mau = kappa + (0.9 * (tujuanD - bus.d)) / (v * v) - (1.7 * bus.psi) / v;
    const beda = mau - bus.setir;
    const pita = 0.0015;
    return { gas, rem, kiri: beda > pita, kanan: beda < -pita };
  };
}

// Reaksi manusia: keputusan baru sampai ke tombol setelah sekian detik
export function denganJeda(supir, detik, k = KONFIG) {
  const antre = Array(Math.round(detik / k.langkah)).fill({ gas: false, rem: false, kiri: false, kanan: false });
  return (h) => {
    antre.push(supir(h));
    return antre.shift();
  };
}

// Curang: kiri dan gas ditahan terus, trotoar yang mengemudikan bus
export function supirRel(h) {
  const jarak = h.halte[h.berikut].s - h.bus.s;
  const rem = h.bus.v > Math.max(jarak > 0.5 ? 0.7 : 0, Math.sqrt(3 * Math.max(0, jarak)));
  return { gas: !rem, rem: rem && h.bus.rem < 0.35, kiri: true, kanan: false };
}

export const SEMUA = {
  ...Object.fromEntries(Object.keys(GAYA).map((g) => [g, () => buatSupir(g)])),
  'halus, reaksi 0,25': () => denganJeda(buatSupir('halus'), 0.25),
  'halus, reaksi 0,30': () => denganJeda(buatSupir('halus'), 0.3),
  'nempel trotoar': () => supirRel,
  'lewat 1 halte': () => {
    const s = buatSupir('halus');
    return (h) => (h.berikut === 1 + (h.nomor % 5) ? { ...s(h), gas: h.bus.v < 11, rem: false } : s(h));
  },
};

export function mainkan(nomor, supir, k = KONFIG) {
  const h = buatHari(nomor, k);
  const batas = (k.hari.waktu + 5) / k.langkah;
  const semua = [];
  for (let i = 0; i < batas && h.fase !== 'selesai'; i++) {
    langkahHari(h, supir(h), k.langkah);
    semua.push(...h.kejadian.splice(0));
  }
  return { hari: h, kejadian: semua };
}
