// Badan penumpang mengayun seperti pegas: gas, rem, dan belokan melemparnya ke arah berlawanan.
export function buatPenumpang(id, asal, tujuan, acak, k) {
  const p = k.penumpang;
  return {
    id, asal, tujuan,
    nyaman: 1,
    ambang: p.ambangOleng * (1 + (acak() * 2 - 1) * p.variasiAmbang),
    frekuensi: p.frekuensi * (1 + (acak() * 2 - 1) * p.variasiFrekuensi),
    condongDepan: 0, lajuDepan: 0,
    condongKiri: 0, lajuKiri: 0,
    oleng: false,
    tempat: -1, // nomor tempat berdiri di dalam bus
  };
}

// `kasarTrotoar`: laju menggesek trotoar di atas batas aman (0 bila tidak menggesek)
export function ayunkan(p, aMaju, aSamping, kasarTrotoar, k, dt) {
  const w = p.frekuensi;
  const redam = 2 * k.penumpang.redaman * w;
  p.lajuDepan += (w * w * (-aMaju - p.condongDepan) - redam * p.lajuDepan) * dt;
  p.lajuKiri += (w * w * (-aSamping - p.condongKiri) - redam * p.lajuKiri) * dt;
  p.condongDepan += p.lajuDepan * dt;
  p.condongKiri += p.lajuKiri * dt;

  const lebih = Math.hypot(p.condongDepan, p.condongKiri) - p.ambang;
  const turun = k.penumpang.lajuTurun * Math.max(0, lebih) + k.penumpang.gesekTurun * kasarTrotoar;
  p.oleng = turun > 0;
  p.nyaman = Math.max(0, p.nyaman - turun * dt);
}

export function ongkos(jarak, nyaman, k) {
  return Math.round((jarak * k.hari.tarifPerMeter * nyaman) / 100) * 100;
}
