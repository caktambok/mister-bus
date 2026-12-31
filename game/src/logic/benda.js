import { lajuTitik, titikDiBus } from './tabrakan.js';

// Benda ringan yang terpental saat tersenggol: kursi plastik, kerucut, ember, motor parkir.
// berat: bagian laju bus yang hilang saat menabraknya.
export const JENIS_BENDA = {
  kursi: { r: 0.28, tinggi: 0.45, berat: 0.004, lambung: 0.45 },
  kerucut: { r: 0.22, tinggi: 0.7, berat: 0.004, lambung: 0.4 },
  ember: { r: 0.22, tinggi: 0.35, berat: 0.003, lambung: 0.5 },
  kardus: { r: 0.32, tinggi: 0.45, berat: 0.006, lambung: 0.35 },
  galon: { r: 0.2, tinggi: 0.5, berat: 0.02, lambung: 0.25 },
  motor: { r: 0.45, tinggi: 0.6, berat: 0.09, lambung: 0.06 },
};

export function buatBenda(jenis, x, z, arah, y = 0) {
  return { jenis, x, y, z, arah, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, px: 0, pz: 0, tidur: true, tersenggol: 0 };
}

export function majukanBenda(daftar, bus, blok, k, dt, kejadian) {
  const jangkau = k.bus.panjang / 2 + 1;
  for (const b of daftar) {
    const j = JENIS_BENDA[b.jenis];
    const dekat = Math.abs(b.x - bus.x) < jangkau && Math.abs(b.z - bus.z) < jangkau;
    if (b.tidur && !dekat) continue;
    b.tersenggol = Math.max(0, b.tersenggol - dt);

    if (dekat && b.y < 1.2 && titikDiBus(b.x, b.z, bus, k, j.r)) {
      const [vx, vz] = lajuTitik(bus, b.x, b.z);
      const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
      const dx = b.x - bus.x, dz = b.z - bus.z;
      const maju = dx * s + dz * c, kanan = -dx * c + dz * s;
      const P = k.bus.panjang / 2 + j.r, L = k.bus.lebar / 2 + j.r;
      // Dorong keluar lewat sisi terdekat
      const lewatSamping = L - Math.abs(kanan) < P - Math.abs(maju);
      const nx = lewatSamping ? -c * Math.sign(kanan || 1) : s * Math.sign(maju || 1);
      const nz = lewatSamping ? s * Math.sign(kanan || 1) : c * Math.sign(maju || 1);
      const dalam = lewatSamping ? L - Math.abs(kanan) : P - Math.abs(maju);
      b.x += nx * (dalam + 0.01);
      b.z += nz * (dalam + 0.01);
      const vn = (vx - b.vx) * nx + (vz - b.vz) * nz;
      if (vn > 0.05) {
        b.vx += nx * vn * 1.15;
        b.vz += nz * vn * 1.15;
        b.vy = Math.max(b.vy, vn * j.lambung);
        b.px = b.vz * 1.4;
        b.pz = -b.vx * 1.4;
        b.tidur = false;
        if (!b.tersenggol) {
          bus.u *= 1 - j.berat;
          kejadian.push({ jenis: 'senggol', benda: b.jenis, keras: vn, x: b.x, z: b.z });
        }
        b.tersenggol = 0.4;
      }
    }
    if (b.tidur) continue;

    b.vy -= k.benda.gravitasi * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.rx += b.px * dt;
    b.rz += b.pz * dt;
    if (b.y <= 0) {
      b.y = 0;
      b.vy = b.vy < -1 ? -b.vy * k.benda.pantul : 0;
      const v = Math.hypot(b.vx, b.vz);
      const sisa = Math.max(0, v - k.benda.gesek * dt) / (v || 1);
      b.vx *= sisa;
      b.vz *= sisa;
      // Rebah ke posisi seperempat putaran terdekat
      const redam = Math.exp(-9 * dt);
      b.px *= redam;
      b.pz *= redam;
      const q = Math.PI / 2;
      b.rx += (Math.round(b.rx / q) * q - b.rx) * (1 - redam);
      b.rz += (Math.round(b.rz / q) * q - b.rz) * (1 - redam);
    }
    for (const p of blok.sekitar(b.x, b.z, 0.5)) pantulkan(b, p);
    if (b.y === 0 && Math.hypot(b.vx, b.vz) < k.benda.tidurDi && Math.hypot(b.px, b.pz) < 0.05) b.tidur = true;
  }
}

// Benda kecil dan orang dianggap titik: keluarkan lewat sisi terdekat. Mengembalikan normal, atau null.
export function keluarkan(b, p) {
  let nx, nz, dalam;
  if (p.poli) {
    dalam = Infinity;
    const putar = Math.sign(p.poli.reduce((a, q, i) => {
      const s = p.poli[(i + 1) % p.poli.length];
      return a + q[0] * s[1] - s[0] * q[1];
    }, 0));
    for (let i = 0; i < p.poli.length; i++) {
      const a = p.poli[i], c = p.poli[(i + 1) % p.poli.length];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const ux = ((c[1] - a[1]) / L) * putar, uz = (-(c[0] - a[0]) / L) * putar;
      const d = -((b.x - a[0]) * ux + (b.z - a[1]) * uz);
      if (d < 0) return null;
      if (d < dalam) [dalam, nx, nz] = [d, ux, uz];
    }
  } else {
    const J = Math.hypot(b.x - p.x, b.z - p.z);
    if (J >= p.r || J === 0) return null;
    [dalam, nx, nz] = [p.r - J, (b.x - p.x) / J, (b.z - p.z) / J];
  }
  b.x += nx * dalam;
  b.z += nz * dalam;
  return [nx, nz];
}

function pantulkan(b, p) {
  const n = keluarkan(b, p);
  if (!n) return;
  const vn = b.vx * n[0] + b.vz * n[1];
  if (vn < 0) {
    b.vx -= 1.4 * vn * n[0];
    b.vz -= 1.4 * vn * n[1];
  }
}
