import { jepit, campur } from './acak.js';

// Bus bergerak bebas di bidang datar. maju = (sin arah, cos arah), kanan = (-cos arah, sin arah).
// u = laju maju, w = laju ke kanan, r = laju putar (positif ke kiri).
export function buatBus(x, z, arah) {
  return {
    x, z, arah, u: 0, w: 0, r: 0,
    setir: 0, gas: 0, rem: 0, mundur: false, remTangan: false,
    aMaju: 0, aSamping: 0, selip: 0, gigi: 1, putaran: 0.2, jarak: 0,
    // Ayunan bodi: naik (m), anguk dan miring (rad)
    naik: 0, lajuNaik: 0, anguk: 0, lajuAnguk: 0, miring: 0, lajuMiring: 0,
    dasar: 0, dasarAnguk: 0, dasarMiring: 0,
  };
}

const geser = (n, tujuan, d) => (n < tujuan ? Math.min(tujuan, n + d) : Math.max(tujuan, n - d));
const BATAS_GIGI = [0, 3.4, 6.8, 11, 60]; // m/s, hanya untuk suara dan jarum putaran

export function majukanBus(bus, input, k, dt) {
  const b = k.bus;
  const f = bus.sifat ?? {}; // pengaruh kondisi dan modifikasi, lihat usaha.js
  const laju = Math.abs(bus.u);

  // Tombol rem berubah jadi mundur setelah bus berhenti, dan sebaliknya
  if (input.rem && !input.gas && bus.u < 0.15 && bus.u > -0.3 && bus.rem < 0.3) bus.mundur = true;
  if (input.gas && bus.u > -0.3) bus.mundur = false;
  const gasMau = bus.mundur ? input.rem : input.gas;
  const remMau = bus.mundur ? input.gas : input.rem;
  bus.remTangan = !!input.remTangan;
  bus.gas = geser(bus.gas, gasMau && !remMau ? 1 : 0, dt / (gasMau ? b.pedalNaik : b.pedalTurun));
  bus.rem = geser(bus.rem, remMau ? 1 : 0, dt / (remMau ? b.pedalNaik : b.pedalTurun));

  // Setir: makin cepat makin kecil sudutnya
  const maks = campur(b.setirMaks, b.setirCepat, jepit(laju / 15, 0, 1) ** 0.6) + (input.remTangan ? b.setirRemTangan : 0);
  const mau = ((input.kiri ? 1 : 0) - (input.kanan ? 1 : 0)) * maks;
  const pulang = mau === 0 || mau * bus.setir < 0;
  bus.setir = geser(bus.setir, mau, (pulang ? b.setirPulang : b.setirNaik) * dt * Math.max(0.25, maks / b.setirMaks));

  // Gaya maju
  let dorong = 0;
  if (bus.mundur) dorong = bus.u > -b.lajuMundurMaks ? -bus.gas * b.tarikanMundur : 0;
  else dorong = bus.gas * Math.min(b.tarikan * (f.tarikan ?? 1), (b.daya * (f.daya ?? 1)) / Math.max(laju, 1));
  // Bensin habis: didorong kernet
  if (f.habis) dorong = laju < 1.5 ? Math.sign(dorong) * bus.gas * 0.9 : 0;
  const lambat = b.hambatanTetap + b.hambatanAngin * bus.u * bus.u + bus.rem * b.rem * (f.rem ?? 1) + (bus.remTangan ? b.remTangan : 0);

  // Ban: gaya samping dari sudut selip, dibatasi cengkeram
  const a = b.sumbuDepan, c = b.sumbuBelakang;
  const pembagi = Math.max(laju, 2.5);
  const arahGerak = bus.u >= 0 ? 1 : -1;
  // r positif ke kiri, w positif ke kanan: di as depan laju ke kanan = w - a r
  const selipDepan = Math.atan2(bus.w - a * bus.r, pembagi) + bus.setir * arahGerak * jepit(laju / 1.5, 0, 1);
  const selipBelakang = Math.atan2(bus.w + c * bus.r, pembagi);
  const cengkeram = (bus.cengkeram ?? b.cengkeram) * (f.cengkeram ?? 1);
  const cengkeramBelakang = bus.remTangan ? b.cengkeramRemTangan : cengkeram;
  const Fd = jepit(-b.kakuBan * selipDepan, -cengkeram, cengkeram) * (c / (a + c));
  const Fb = jepit(-b.kakuBan * selipBelakang, -cengkeramBelakang, cengkeramBelakang) * (a / (a + c));
  bus.selip = Math.max(Math.abs(selipDepan) * b.kakuBan - cengkeram, Math.abs(selipBelakang) * b.kakuBan - cengkeramBelakang, 0) / cengkeram;

  const uLama = bus.u, wLama = bus.w;
  let u = bus.u + (dorong - bus.w * bus.r) * dt;
  u = u > 0 ? Math.max(0, u - lambat * dt) : Math.min(0, u + lambat * dt);
  let w = bus.w + (Fd * Math.cos(bus.setir) + Fb + bus.u * bus.r) * dt;
  let r = bus.r + ((-a * Fd * Math.cos(bus.setir) + c * Fb) / b.inersia) * dt;

  // Pelan: ban menggelinding tanpa selip
  const pelan = 1 - jepit((laju - 1.2) / 2.5, 0, 1);
  const rGelinding = (u * Math.tan(bus.setir)) / (a + c);
  const ikut = pelan * (1 - Math.exp(-14 * dt));
  r += (rGelinding - r) * ikut;
  w += (-c * rGelinding - w) * ikut;

  // Benar-benar diam: tidak ada sisa geseran
  if (Math.abs(u) < 0.03 && dorong === 0) {
    const diam = Math.exp(-20 * dt);
    w *= diam;
    r *= diam;
  }
  bus.u = u;
  bus.w = w;
  bus.r = r;
  bus.arah += r * dt;
  const s = Math.sin(bus.arah), co = Math.cos(bus.arah);
  bus.x += (s * u - co * w) * dt;
  bus.z += (co * u + s * w) * dt;
  bus.jarak += Math.abs(u) * dt;
  bus.aMaju = (u - uLama) / dt + w * r;
  bus.aSamping = (w - wLama) / dt - u * r;

  // Gigi dan putaran mesin
  let g = 1;
  while (g < 4 && laju > BATAS_GIGI[g] + (bus.gigi > g ? -0.7 : 0)) g++;
  bus.gigi = g;
  const kira = 0.22 + 0.72 * jepit((laju - BATAS_GIGI[g - 1] * 0.45) / ((g === 4 ? 17 : BATAS_GIGI[g]) - BATAS_GIGI[g - 1] * 0.45), 0, 1);
  bus.putaran += (Math.max(kira, 0.2 + bus.gas * 0.22) - bus.putaran) * (1 - Math.exp(-6 * dt));
}

// Bodi di atas pegas: mengikuti permukaan di empat roda dan condong karena percepatan
export function ayunkanBodi(bus, tinggi, k, dt) {
  const b = k.bus;
  const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
  const roda = (maju, kanan) => tinggi(bus.x + s * maju - c * kanan, bus.z + c * maju + s * kanan);
  const L = b.lebar / 2 - 0.15;
  const dKi = roda(b.sumbuDepan, -L), dKa = roda(b.sumbuDepan, L), bKi = roda(-b.sumbuBelakang, -L), bKa = roda(-b.sumbuBelakang, L);
  const naik = (dKi + dKa + bKi + bKa) / 4;
  // anguk positif = moncong turun; miring positif = rebah ke kanan
  const anguk = (bKi + bKa - dKi - dKa) / 2 / (b.sumbuDepan + b.sumbuBelakang) - bus.aMaju * b.angukPerG * (bus.sifat?.miring ?? 1);
  const miring = (dKi + bKi - dKa - bKa) / 2 / (2 * L) - bus.aSamping * b.miringPerG * (bus.sifat?.miring ?? 1);
  const W = b.pegas, R = 2 * b.redamPegas * W;
  bus.lajuNaik += (W * W * (naik - bus.naik) - R * bus.lajuNaik) * dt;
  bus.lajuAnguk += (W * W * (anguk - bus.anguk) - R * bus.lajuAnguk) * dt;
  bus.lajuMiring += (W * W * (miring - bus.miring) - R * bus.lajuMiring) * dt;
  bus.naik += bus.lajuNaik * dt;
  bus.anguk += bus.lajuAnguk * dt;
  bus.miring += bus.lajuMiring * dt;
}
