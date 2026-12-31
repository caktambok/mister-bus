// Ringkasan hasil tiap gaya menyetir, untuk menyetel angka di src/config.js.
import { SEMUA, mainkan } from './supir.js';

const HARI = 20;
for (const gaya of Object.keys(SEMUA)) {
  let menang = 0, uang = 0, waktu = 0, nyaman = 0, diantar = 0, sisa = 0, orang = 0;
  for (let n = 1; n <= HARI; n++) {
    const { hari } = mainkan(n, SEMUA[gaya]());
    menang += hari.hasil.menang;
    uang += hari.uang / hari.setoran;
    waktu += hari.waktu;
    nyaman += hari.hasil.nyaman;
    diantar += hari.hasil.diantar;
    orang += hari.jumlahPenumpang;
    sisa += hari.hasil.sisa;
  }
  console.log(
    gaya.padEnd(19),
    `menang ${menang}/${HARI}`,
    `| uang/setoran ${(uang / HARI).toFixed(2)}`,
    `| lama ${(waktu / HARI).toFixed(0)} dtk`,
    `| nyaman ${((nyaman / HARI) * 100).toFixed(0)}%`,
    `| diantar ${((diantar / orang) * 100).toFixed(0)}%`,
    `| sisa rata-rata Rp ${Math.round(sisa / HARI)}`,
  );
}
