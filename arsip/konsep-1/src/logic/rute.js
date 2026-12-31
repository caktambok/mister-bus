// Garis tengah jalan sebagai kurva, disampel tiap ~1 meter.
// Sumbu: maju = (sin arah, cos arah) di bidang (x, z); arah bertambah = belok kiri.
// Posisi di jalan ditulis (s, d): s = jarak sepanjang rute, d = geser ke kiri dari garis tengah.

export function buatRute(bagian, transisi) {
  const potongan = [];
  const halte = [];
  let panjang = 0;

  for (const b of bagian) {
    if (b.lurus) {
      if (b.halte) halte.push({ nama: b.halte, s: panjang + b.di, terminal: !!b.terminal });
      potongan.push({ mulai: panjang, panjang: b.lurus, kappa: 0 });
      panjang += b.lurus;
    } else {
      const sudut = (Math.abs(b.belok) * Math.PI) / 180;
      const busur = sudut * b.radius;
      if (busur < transisi) throw new Error(`Tikungan ${b.belok} derajat terlalu pendek`);
      const p = busur + transisi;
      potongan.push({ mulai: panjang, panjang: p, kappa: Math.sign(b.belok) / b.radius });
      panjang += p;
    }
  }

  let kursor = 0;
  function kappaMentah(s) {
    while (kursor < potongan.length - 1 && s >= potongan[kursor].mulai + potongan[kursor].panjang) kursor++;
    const p = potongan[kursor];
    const u = s - p.mulai;
    return p.kappa * Math.max(0, Math.min(1, u / transisi, (p.panjang - u) / transisi));
  }

  const n = Math.ceil(panjang);
  const ds = panjang / n;
  const X = new Float64Array(n + 1);
  const Z = new Float64Array(n + 1);
  const A = new Float64Array(n + 1);
  const K = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const k = kappaMentah((i + 0.5) * ds);
    const tengah = A[i] + (k * ds) / 2;
    X[i + 1] = X[i] + Math.sin(tengah) * ds;
    Z[i + 1] = Z[i] + Math.cos(tengah) * ds;
    A[i + 1] = A[i] + k * ds;
    K[i] = i === 0 ? k : (K[i] + k) / 2;
    K[i + 1] = k;
  }

  // Di luar ujung rute, jalan diteruskan lurus.
  function titik(s, hasil = {}) {
    const di = Math.max(0, Math.min(panjang, s));
    const i = Math.min(n - 1, Math.floor(di / ds));
    const t = di / ds - i;
    const arah = A[i] + (A[i + 1] - A[i]) * t;
    const lebih = s - di;
    hasil.x = X[i] + (X[i + 1] - X[i]) * t + Math.sin(arah) * lebih;
    hasil.z = Z[i] + (Z[i + 1] - Z[i]) * t + Math.cos(arah) * lebih;
    hasil.arah = arah;
    hasil.kappa = lebih === 0 ? K[i] + (K[i + 1] - K[i]) * t : 0;
    return hasil;
  }

  function posisi(s, d, hasil = {}) {
    titik(s, hasil);
    hasil.x += Math.cos(hasil.arah) * d;
    hasil.z -= Math.sin(hasil.arah) * d;
    return hasil;
  }

  return { panjang, halte, titik, posisi };
}
