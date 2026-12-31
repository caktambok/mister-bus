// Dari halaman pengembangan: const u = await import('/test/peramban.js')
import { buatSupir, putaran } from './supir.js';
import { buatBus } from '../src/logic/bus.js';
import { langkahDunia } from '../src/logic/dunia.js';

const U = () => window.__uji;
const lanjut = () => { if (U().ambilLayar() !== 'main') document.getElementById('tombol').click(); };

// Taruh bus di awal rangkaian jalan lalu jalankan sekian detik tanpa menunggu waktu nyata
export function taruh(jalan) {
  const d = U().dunia;
  const t = putaran(d.blok, jalan);
  Object.assign(d.bus, buatBus(t[0][0], t[0][1], Math.atan2(t[2][0] - t[0][0], t[2][1] - t[0][1])));
  U().supir = buatSupir(t, 8);
  U().salin();
  U().adegan.kini.arah = d.bus.arah;
}
export function jalan(detik) {
  lanjut();
  const n = Math.round(detik * 60);
  for (let i = 0; i < n; i++) {
    lanjut();
    Object.assign(U().input, { gas: false, rem: false, kiri: false, kanan: false, remTangan: false }, U().supir?.(U().dunia));
    U().majuBingkai(1 / 60);
  }
  const b = U().dunia.bus;
  return { x: +b.x.toFixed(1), z: +b.z.toFixed(1), laju: +b.u.toFixed(1), waktu: +U().dunia.waktu.toFixed(1) };
}
// Rata-rata ms per bingkai. Menunggu GPU hanya sekali di akhir tiap rombongan, karena readPixels
// sendiri memakan belasan ms di pane ini dan akan mengaburkan hasil kalau dipanggil tiap bingkai.
export function ukurGambar(n = 60, rombongan = 3) {
  const gl = document.getElementById('kanvas').getContext('webgl2'), px = new Uint8Array(4), lama = [];
  const tunggu = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (let r = 0; r < rombongan; r++) {
    tunggu();
    const t = performance.now();
    for (let i = 0; i < n; i++) {
      lanjut();
      if (U().supir) Object.assign(U().input, U().supir(U().dunia));
      U().majuBingkai(1 / 60);
    }
    tunggu();
    lama.push((performance.now() - t) / n);
  }
  lama.sort((a, b) => a - b);
  return { ms: +lama[rombongan >> 1].toFixed(1), perintah: U().adegan.info.render.calls, segitiga: U().adegan.info.render.triangles, kanvas: `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`, mutu: U().adegan.ambilMutu() };
}

// Hentikan bus rapat di tepi kiri jalan dekat suatu tempat, `mundur` meter sebelumnya
export function keTempat(nama, mundur = 0) {
  const d = U().dunia, t = d.angkutan.tempat.find((q) => q.nama === nama);
  const g = t.jalan.jenis === 'aspal' ? t.jalan.lebar / 2 - 1.5 : 0.6;
  Object.assign(d.bus, buatBus(t.x + Math.cos(t.arah) * g - Math.sin(t.arah) * mundur, t.z - Math.sin(t.arah) * g - Math.cos(t.arah) * mundur, t.arah));
  U().supir = null;
  U().salin();
  U().adegan.kini.arah = d.bus.arah;
}

// Majukan dunia tanpa menggambar, untuk melompat ke keadaan tertentu
export function maju(detik, sampai = () => false) {
  const d = U().dunia, dt = d.k.langkah;
  let i = 0;
  for (; i < detik / dt && !sampai(d); i++) {
    langkahDunia(d, U().supir?.(d) ?? {}, dt);
    if (i % 60 === 0) d.kejadian.length = 0;
  }
  U().salin();
  return +(i * dt).toFixed(1);
}
// Taruh bus pemain di belakang (+) atau depan (-) sebuah kendaraan, bergeser ke kanan
export function dekati(v, belakang, kanan = 0) {
  const s = Math.sin(v.arah), c = Math.cos(v.arah);
  Object.assign(U().dunia.bus, buatBus(v.x - s * belakang - c * kanan, v.z - c * belakang + s * kanan, v.arah), { u: v.v });
  U().supir = null;
  U().salin();
  U().adegan.kini.arah = v.arah;
}

// Arahkan kamera luar ke sebuah titik dunia
export function lihat(x, z) {
  const b = U().dunia.bus, k = U().adegan.kini;
  k.arah = b.arah;
  k.toleh = k.tolehMau = Math.atan2(x - b.x, z - b.z) - b.arah;
  for (let i = 0; i < 6; i++) { lanjut(); U().majuBingkai(1 / 60); }
}
