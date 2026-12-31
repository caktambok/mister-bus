// Supir otomatis untuk kota bebas: mengikuti daftar titik memakai tombol yang sama dengan pemain.
export function buatSupir(titik, laju = 8) {
  let i = 0;
  let mundurSampai = 0;
  let macet = 0;
  let beruntun = 0; // makin sering tersangkut di tempat sama, makin jauh mundurnya
  return function supir(d) {
    const { bus } = d;
    while (i < titik.length - 1 && Math.hypot(titik[i][0] - bus.x, titik[i][1] - bus.z) < 5 + Math.abs(bus.u) * 0.35) i++;
    const beda = Math.atan2(titik[i][0] - bus.x, titik[i][1] - bus.z) - bus.arah;
    const e = Math.atan2(Math.sin(beda), Math.cos(beda));
    // Mundur sambil membalik setir, seperti memutar di tempat sempit
    if (d.waktu < mundurSampai) return { gas: false, rem: true, kiri: e < 0, kanan: e >= 0 };
    macet = Math.abs(bus.u) < 0.3 ? macet + 1 : 0;
    if (macet > 240) { macet = 0; beruntun = d.waktu - mundurSampai < 6 ? beruntun + 1 : 0; mundurSampai = d.waktu + 1.6 + beruntun * 0.9; supir.mundur++; }
    const mau = laju * Math.max(0.35, 1 - Math.abs(e) * 1.1);
    const setir = e * 1.3;
    return {
      gas: bus.u < mau, rem: bus.u > mau + 1.5,
      kiri: setir - bus.setir > 0.03, kanan: setir - bus.setir < -0.03,
    };
  };
}

// Rangkaian jalan. Tulis [nama, dari, sampai] (0..1) bila ujungnya perlu ditentukan sendiri.
// Tiap jalan dimasuki dan ditinggalkan di titik yang paling dekat dengan jalan tetangganya.
export function putaran(blok, daftar) {
  const nama = daftar.map((n) => (Array.isArray(n) ? n[0] : n));
  const J = nama.map((n) => blok.jalan.find((q) => q.nama === n));
  const temu = (a, b) => {
    let baik = { d: 1e9 };
    for (let s = 0; s <= blok.panjangJalan(a); s += 2) {
      const p = blok.diJalan(a, s);
      const d = blok.jarakJalan(p.x, p.z);
      const g = Math.min(...b.titik.map((q) => Math.hypot(q[0] - p.x, q[1] - p.z)));
      if (g < baik.d) baik = { d: g, s, dalam: d };
    }
    return baik.s;
  };
  const t = [];
  J.forEach((j, i) => {
    const L = blok.panjangJalan(j);
    const pasti = Array.isArray(daftar[i]) ? daftar[i] : null;
    const masuk = pasti ? pasti[1] * L : i ? temu(j, J[i - 1]) : null;
    const keluar = pasti ? pasti[2] * L : i < J.length - 1 ? temu(j, J[i + 1]) : null;
    const a = masuk ?? Math.max(20, Math.min(L - 20, keluar > L / 2 ? keluar - 60 : keluar + 60));
    const b = keluar ?? Math.max(20, Math.min(L - 20, masuk > L / 2 ? masuk - 60 : masuk + 60));
    const n = Math.max(1, Math.round(Math.abs(b - a) / 4));
    for (let q = i ? 1 : 0; q <= n; q++) {
      const p = blok.diJalan(j, a + ((b - a) * q) / n);
      t.push([p.x, p.z]); // di tengah jalan, menjauhi mobil parkir
    }
  });
  return t;
}
