import { jarakGaris } from './bidang.js';

// Jaringan jalan: tiap ruas menghubungkan dua simpang. Arah 1 = searah gambar jalan, -1 = sebaliknya.
export function buatGraf(blok) {
  const simpul = [];
  function simpulDi(x, z) {
    let i = simpul.findIndex((s) => Math.hypot(s.x - x, s.z - z) < 6.5);
    if (i < 0) i = simpul.push({ x, z, keluar: [] }) - 1;
    return i;
  }
  const J = blok.jalanDalam;
  const sepanjang = (j, g) => blok.panjangJalan({ titik: j.titik.slice(0, g.i + 1) }) + g.t * Math.hypot(j.titik[g.i + 1][0] - j.titik[g.i][0], j.titik[g.i + 1][1] - j.titik[g.i][1]);
  const ruas = [];
  for (const j of J) {
    const L = blok.panjangJalan(j);
    const titik = [];
    for (const l of J) {
      if (l === j) continue;
      for (const p of [l.titik[0], l.titik.at(-1)]) {
        const g = jarakGaris(p[0], p[1], j.titik);
        if (g.jarak < 4) titik.push(sepanjang(j, g));
      }
      for (const [p, s] of [[j.titik[0], 0], [j.titik.at(-1), L]]) if (jarakGaris(p[0], p[1], l.titik).jarak < 4) titik.push(s);
    }
    titik.sort((a, b) => a - b);
    const bersih = titik.filter((s, i) => i === 0 || s - titik[i - 1] > 6.5);
    for (let i = 0; i + 1 < bersih.length; i++) {
      const [a, b] = [bersih[i], bersih[i + 1]];
      const [p, q] = [blok.diJalan(j, a), blok.diJalan(j, b)];
      ruas.push({ no: ruas.length, jalan: j, a, b, panjang: b - a, A: simpulDi(p.x, p.z), B: simpulDi(q.x, q.z) });
    }
  }
  for (const r of ruas) {
    simpul[r.A].keluar.push({ ruas: r, arah: 1 });
    simpul[r.B].keluar.push({ ruas: r, arah: -1 });
  }
  const ujung = (d) => (d.arah > 0 ? d.ruas.B : d.ruas.A);
  // Pilihan di ujung ruas: tidak putar balik kecuali terpaksa
  function lanjutan(d, boleh = () => true) {
    const semua = simpul[ujung(d)].keluar.filter((e) => boleh(e.ruas));
    const maju = semua.filter((e) => e.ruas !== d.ruas);
    return maju.length ? maju : semua;
  }
  return { simpul, ruas, ujung, lanjutan };
}

// Titik lajur kiri pada jarak u dari pangkal ruas menurut arah jalan kendaraan
export function titikLajur(blok, d, u, geser) {
  const { ruas: r, arah } = d;
  const p = blok.diJalan(r.jalan, arah > 0 ? r.a + u : r.b - u, arah > 0 ? -geser : geser);
  if (arah < 0) p.arah += Math.PI;
  return p;
}

// Jalur = deretan titik dengan panjang kumulatif, disambung terus di depan dan dipangkas di belakang
export class Jalur {
  constructor(blok, geserDi, potong) {
    Object.assign(this, { blok, geserDi, potong, titik: [], akhir: null });
  }

  tambahTitik(x, z, d) {
    const l = this.titik.at(-1);
    const s = l ? l.s + Math.hypot(x - l.x, z - l.z) : 0;
    if (l && s - l.s < 0.05) return;
    this.titik.push({ x, z, s, d });
  }

  sambung(d) {
    const L = d.ruas.panjang, g = this.geserDi(d.ruas.jalan);
    const p = Math.min(this.potong, L / 2 - 0.4);
    const awal = titikLajur(this.blok, d, p, g);
    const l = this.titik.at(-1);
    if (l && this.arahAkhir !== undefined) {
      // Belokan: kurva dari ujung lajur lama ke pangkal lajur baru
      const J = Math.hypot(awal.x - l.x, awal.z - l.z) * 0.5;
      const c1 = [l.x + Math.sin(this.arahAkhir) * J, l.z + Math.cos(this.arahAkhir) * J];
      const c2 = [awal.x - Math.sin(awal.arah) * J, awal.z - Math.cos(awal.arah) * J];
      const n = Math.max(4, Math.ceil(J * 1.6));
      for (let i = 1; i < n; i++) {
        const t = i / n, m = 1 - t;
        const w = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
        this.tambahTitik(w[0] * l.x + w[1] * c1[0] + w[2] * c2[0] + w[3] * awal.x, w[0] * l.z + w[1] * c1[1] + w[2] * c2[1] + w[3] * awal.z, d);
      }
    }
    for (let u = p; u < L - p; u += 2) {
      const q = titikLajur(this.blok, d, u, g);
      this.tambahTitik(q.x, q.z, d);
    }
    const q = titikLajur(this.blok, d, L - p, g);
    this.tambahTitik(q.x, q.z, d);
    this.arahAkhir = q.arah;
    this.akhir = d;
  }

  get ujung() { return this.titik.at(-1).s; }

  pangkas(s) {
    let n = 0;
    while (n < this.titik.length - 2 && this.titik[n + 1].s < s) n++;
    if (n > 8) this.titik.splice(0, n);
  }

  // Letak, arah, dan ruas pada jarak s
  di(s, hasil = {}) {
    const t = this.titik;
    let a = 0, b = t.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (t[m].s <= s) a = m; else b = m;
    }
    const p = t[a], q = t[b], L = q.s - p.s || 1, u = (s - p.s) / L;
    const ux = (q.x - p.x) / L, uz = (q.z - p.z) / L;
    hasil.x = p.x + ux * u * L;
    hasil.z = p.z + uz * u * L;
    hasil.ux = ux;
    hasil.uz = uz;
    hasil.d = q.d;
    return hasil;
  }
}
