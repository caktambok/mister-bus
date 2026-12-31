// Dimuat dari halaman pengembangan: memainkan game asli tanpa menunggu waktu nyata.
//   const u = await import('/test/peramban.js'); u.main('halus', (h) => h.berikut === 2)
import { buatSupir } from './supir.js';

const u = () => window.__uji;

export function main(gaya, sampai = () => false, maksDetik = 260) {
  if (u().ambilLayar() === 'siap') document.getElementById('kartuTombol').click();
  const supir = buatSupir(gaya);
  let bingkai = 0;
  const lanjut = () => { if (u().ambilLayar() === 'jeda') document.getElementById('kartuTombol').click(); };
  while (bingkai < maksDetik * 60 && u().ambilLayar() !== 'hasil' && !sampai(u().ambilHari())) {
    lanjut(); // pane yang tersembunyi memicu jeda otomatis
    Object.assign(u().input, supir(u().ambilHari()));
    u().majuBingkai(1 / 60);
    bingkai++;
  }
  const h = u().ambilHari();
  return { detik: bingkai / 60, layar: u().ambilLayar(), s: Math.round(h.bus.s), uang: h.uang, hasil: h.hasil };
}

// Waktu gambar sesungguhnya: readPixels memaksa GPU menyelesaikan tiap bingkai.
export function ukurGambar(gaya, bingkai = 300) {
  const gl = document.getElementById('kanvas').getContext('webgl2');
  const px = new Uint8Array(4);
  const supir = buatSupir(gaya);
  const lama = [];
  for (let i = 0; i < bingkai; i++) {
    Object.assign(u().input, supir(u().ambilHari()));
    const t = performance.now();
    u().majuBingkai(1 / 60);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    lama.push(performance.now() - t);
  }
  lama.sort((a, b) => a - b);
  const di = (q) => +lama[Math.floor(q * (bingkai - 1))].toFixed(2);
  return {
    tengah: di(0.5), p95: di(0.95), terlama: di(1),
    perintahGambar: u().info.render.calls, segitiga: u().info.render.triangles,
    kanvas: `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`,
  };
}
