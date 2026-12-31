import { buatAcak, jepit } from './acak.js';

// Jam dan cuaca. jam 0..24; hujan dan basah 0..1.
export const WAKTU_PENTING = [['Pagi', 6.6], ['Siang', 11.5], ['Sore', 16.6], ['Magrib', 18.1], ['Malam', 19.6]];

export function buatAlam(k, benih = 5) {
  return { acak: buatAcak(benih), jam: k.alam.mulaiJam, hujan: 1, hujanMau: 1, basah: 1, sisa: k.alam.hujanAwal, hari: 1 };
}

export function langkahAlam(alam, k, dt) {
  const g = k.alam;
  const malam = alam.jam > 20 || alam.jam < 5;
  alam.jam += dt / (malam ? g.detikPerJamMalam : g.detikPerJam);
  if (alam.jam >= 24) { alam.jam -= 24; alam.hari++; }

  if ((alam.sisa -= dt) <= 0) gantiCuaca(alam, k);
  alam.hujan += jepit(alam.hujanMau - alam.hujan, -g.lajuCuaca * dt, g.lajuCuaca * dt);
  // Jalan cepat basah, lama kering
  const mau = alam.hujan > 0.05 ? Math.min(1, 0.45 + alam.hujan) : 0;
  alam.basah += jepit(mau - alam.basah, -g.lajuKering * dt, g.lajuCuaca * dt);
}

export function gantiCuaca(alam, k) {
  // Selalu berubah nyata: dari hujan ke reda, dari reda ke hujan
  const pilih = alam.hujanMau > 0.4 ? [0, 0, 0.25] : [0.5, 1, 1];
  alam.hujanMau = pilih[Math.floor(alam.acak() * pilih.length)];
  alam.sisa = k.alam.lamaCuaca[0] + alam.acak() * (k.alam.lamaCuaca[1] - k.alam.lamaCuaca[0]);
}

export const namaCuaca = (h) => (h < 0.08 ? 'reda' : h < 0.4 ? 'gerimis' : h < 0.75 ? 'hujan' : 'hujan deras');
export function namaWaktu(jam) {
  let n = 'Malam';
  for (const [nama, j] of WAKTU_PENTING) if (jam >= j - 1.1) n = nama;
  return jam < 5.4 ? 'Malam' : n;
}
// Mengembalikan false bila lompatannya melewati tutup buku padahal `boleh` tidak mengizinkan
export function lompatWaktu(alam, boleh = () => true) {
  const b = WAKTU_PENTING.find(([, j]) => j > alam.jam + 0.05) ?? WAKTU_PENTING[0];
  const besok = b[1] < alam.jam;
  if ((besok || alam.jam < 4) && !boleh()) return false;
  if (besok) alam.hari++;
  alam.jam = b[1];
  return true;
}
