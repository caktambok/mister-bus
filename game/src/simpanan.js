import { isiSimpanan } from './logic/dunia.js';

// Kemajuan pemain di browser ini. Kalau penyimpanan diblokir, game tetap jalan tanpa menyimpan.
const KUNCI = 'mister-bus/usaha-1';

export function muatSimpanan() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI));
    return d && d.versi === 1 ? d : null;
  } catch {
    return null;
  }
}
let basi = false; // tab lain sudah menulis simpanan yang lebih baru
export function tulisSimpanan(dunia) {
  if (basi) return false;
  try {
    localStorage.setItem(KUNCI, JSON.stringify({ versi: 1, ...isiSimpanan(dunia) }));
    return true;
  } catch {
    return false;
  }
}
// Peristiwa 'storage' hanya datang dari tab lain
export function awasiTabLain(terjadi) {
  addEventListener('storage', (e) => {
    if (e.key !== KUNCI || basi) return;
    basi = true;
    terjadi();
  });
}
export function hapusSimpanan() {
  try { localStorage.removeItem(KUNCI); } catch { /* diblokir */ }
}
