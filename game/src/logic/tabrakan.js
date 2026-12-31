// Bus (kotak miring) melawan bentuk cembung dan bundar.

export function sudutBus(bus, k, hasil = [[0, 0], [0, 0], [0, 0], [0, 0]]) {
  const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
  const P = k.bus.panjang / 2, L = k.bus.lebar / 2;
  [[P, -L], [P, L], [-P, L], [-P, -L]].forEach(([m, n], i) => {
    hasil[i][0] = bus.x + s * m - c * n;
    hasil[i][1] = bus.z + c * m + s * n;
  });
  return hasil;
}

const rentang = (p, nx, nz) => {
  let a = Infinity, b = -Infinity;
  for (const q of p) {
    const v = q[0] * nx + q[1] * nz;
    if (v < a) a = v;
    if (v > b) b = v;
  }
  return [a, b];
};

// Sumbu dengan tembusan terkecil. Normal menunjuk dari `q` ke `p`.
function sat(p, q) {
  let baik = null;
  for (const poli of [p, q]) {
    for (let i = 0; i < poli.length; i++) {
      const a = poli[i], b = poli[(i + 1) % poli.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-6) continue;
      const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
      const [p0, p1] = rentang(p, nx, nz), [q0, q1] = rentang(q, nx, nz);
      const maju = q1 - p0, balik = p1 - q0;
      if (maju <= 0 || balik <= 0) return null;
      const dalam = Math.min(maju, balik);
      if (!baik || dalam < baik.dalam - 1e-9) {
        const t = maju < balik ? 1 : -1;
        baik = { dalam, nx: nx * t, nz: nz * t };
      }
    }
  }
  return baik;
}

function dalamCembung(x, z, p) {
  let tanda = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const v = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (Math.abs(v) < 1e-9) continue;
    if (tanda && Math.sign(v) !== tanda) return false;
    tanda = Math.sign(v);
  }
  return true;
}

export function kontakBus(sudut, benda) {
  if (benda.poli) {
    const h = sat(sudut, benda.poli);
    if (!h) return null;
    let x = 0, z = 0, n = 0;
    for (const s of sudut) if (dalamCembung(s[0], s[1], benda.poli)) { x += s[0]; z += s[1]; n++; }
    for (const s of benda.poli) if (dalamCembung(s[0], s[1], sudut)) { x += s[0]; z += s[1]; n++; }
    if (n) return { ...h, x: x / n, z: z / n };
    // Tidak ada sudut di dalam: pakai titik bus yang paling dalam
    let baik = sudut[0], m = Infinity;
    for (const s of sudut) {
      const v = s[0] * h.nx + s[1] * h.nz;
      if (v < m) { m = v; baik = s; }
    }
    return { ...h, x: baik[0], z: baik[1] };
  }
  // Bundar: titik terdekat di kotak bus
  const [a, b, , d] = sudut;
  const ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - a[0], vz = d[1] - a[1];
  const U = ux * ux + uz * uz, V = vx * vx + vz * vz;
  const px = benda.x - a[0], pz = benda.z - a[1];
  const s = (px * ux + pz * uz) / U, t = (px * vx + pz * vz) / V;
  const sc = Math.max(0, Math.min(1, s)), tc = Math.max(0, Math.min(1, t));
  const x = a[0] + ux * sc + vx * tc, z = a[1] + uz * sc + vz * tc;
  if (s === sc && t === tc) {
    // Pusatnya di dalam bus: dorong lewat sisi terdekat
    const lU = Math.sqrt(U), lV = Math.sqrt(V);
    const j = [[s * lU, ux / lU, uz / lU], [(1 - s) * lU, -ux / lU, -uz / lU], [t * lV, vx / lV, vz / lV], [(1 - t) * lV, -vx / lV, -vz / lV]].sort((p, q) => p[0] - q[0])[0];
    return { dalam: j[0] + benda.r, nx: j[1], nz: j[2], x: benda.x, z: benda.z };
  }
  const J = Math.hypot(x - benda.x, z - benda.z);
  if (J >= benda.r) return null;
  return { dalam: benda.r - J, nx: (x - benda.x) / J, nz: (z - benda.z) / J, x, z };
}

export function lajuTitik(bus, x, z) {
  const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
  const rx = x - bus.x, rz = z - bus.z;
  // Putaran positif membawa +z ke +x
  return [s * bus.u - c * bus.w + bus.r * rz, c * bus.u + s * bus.w - bus.r * rx];
}

const kena = new Set();
// Mengembalikan benturan terkeras langkah ini: { keras, x, z } atau null
export function selesaikanTabrakan(bus, blok, k, tambahan = []) {
  let terkeras = null;
  const jangkau = k.bus.panjang / 2 + 1;
  blok.sekitar(bus.x, bus.z, jangkau, kena);
  for (const b of tambahan) if (Math.hypot(b.x - bus.x, b.z - bus.z) < jangkau + b.lebar) kena.add(b);
  for (let ulang = 0; ulang < 3; ulang++) {
    let ada = false;
    for (const benda of kena) {
      const h = kontakBus(sudutBus(bus, k), benda);
      if (!h) continue;
      ada = true;
      bus.x += h.nx * h.dalam;
      bus.z += h.nz * h.dalam;
      const rx = h.x - bus.x, rz = h.z - bus.z;
      const [vx, vz] = lajuTitik(bus, h.x, h.z);
      const vn = vx * h.nx + vz * h.nz;
      if (vn >= 0) continue;
      // Lengan putar: torsi (sumbu y) = rz * nx - rx * nz
      const putar = rz * h.nx - rx * h.nz;
      const j = (-(1 + k.tabrakan.pantul) * vn) / (1 + (putar * putar) / k.bus.inersia);
      const tx = -h.nz, tz = h.nx;
      const vt = vx * tx + vz * tz;
      const putarT = rz * tx - rx * tz;
      const jt = Math.max(-k.tabrakan.gesek * j, Math.min(k.tabrakan.gesek * j, -vt / (1 + (putarT * putarT) / k.bus.inersia)));
      const ix = j * h.nx + jt * tx, iz = j * h.nz + jt * tz;
      const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
      bus.u += ix * s + iz * c;
      bus.w += -ix * c + iz * s;
      bus.r += (putar * j + putarT * jt) / k.bus.inersia;
      if (!terkeras || -vn > terkeras.keras) terkeras = { keras: -vn, x: h.x, z: h.z };
    }
    if (!ada) break;
  }
  return terkeras;
}

export function titikDiBus(x, z, bus, k, lebih = 0) {
  const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
  const dx = x - bus.x, dz = z - bus.z;
  return Math.abs(dx * s + dz * c) < k.bus.panjang / 2 + lebih && Math.abs(-dx * c + dz * s) < k.bus.lebar / 2 + lebih;
}
