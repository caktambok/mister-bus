// Kemajuan pemain di browser ini. Kalau penyimpanan diblokir, game tetap jalan tanpa menyimpan.
const KUNCI = 'mister-bus/simpanan-1';
const AWAL = { hari: 1, tabungan: 0 };

export function muatSimpanan() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI));
    if (Number.isInteger(d?.hari) && d.hari >= 1 && Number.isFinite(d.tabungan) && d.tabungan >= 0) {
      return { hari: d.hari, tabungan: d.tabungan };
    }
  } catch { /* simpanan rusak atau diblokir */ }
  return { ...AWAL };
}

export function tulisSimpanan(data) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(data));
  } catch { /* diblokir */ }
}

// Menang: sisa uang ditabung dan lanjut ke hari berikutnya. Kalah: hari diulang.
export function terapkanHasil(data, hasil) {
  return hasil.menang ? { hari: data.hari + 1, tabungan: data.tabungan + hasil.sisa } : { ...data };
}
