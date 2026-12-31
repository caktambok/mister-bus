// Hitungan bidang datar. Titik ditulis [x, z].

export function jarakGaris(x, z, garis) {
  let d2 = Infinity, baikI = 0, baikT = 0;
  for (let i = 0; i < garis.length - 1; i++) {
    const a = garis[i], b = garis[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], px = x - a[0], pz = z - a[1];
    let t = (px * dx + pz * dz) / (dx * dx + dz * dz || 1);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - dx * t, ez = pz - dz * t, e = ex * ex + ez * ez;
    if (e < d2) { d2 = e; baikI = i; baikT = t; }
  }
  return { jarak: Math.sqrt(d2), i: baikI, t: baikT };
}

// Catmull-Rom, satu titik tiap ~`langkah` meter
export function haluskan(titik, langkah) {
  const hasil = [titik[0]];
  for (let i = 0; i < titik.length - 1; i++) {
    const b = titik[i], c = titik[i + 1];
    const L = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const a = titik[i - 1] ?? [2 * b[0] - c[0], 2 * b[1] - c[1]];
    const d = titik[i + 2] ?? [2 * c[0] - b[0], 2 * c[1] - b[1]];
    // Garis singgung dibatasi panjang ruas supaya ruas pendek tidak melintir
    const arah = (p, q) => {
      const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [((q[0] - p[0]) / m) * L, ((q[1] - p[1]) / m) * L];
    };
    const m0 = arah(a, c), m1 = arah(b, d);
    const n = Math.max(1, Math.round(L / langkah));
    for (let k = 1; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      hasil.push([0, 1].map((s) => (2 * t3 - 3 * t2 + 1) * b[s] + (t3 - 2 * t2 + t) * m0[s] + (3 * t2 - 2 * t3) * c[s] + (t3 - t2) * m1[s]));
    }
  }
  return hasil;
}

export function luas(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    a += p[i][0] * q[1] - q[0] * p[i][1];
  }
  return a / 2;
}

export function diDalam(x, z, p) {
  let dalam = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) dalam = !dalam;
  }
  return dalam;
}

const sisi = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

export function poligonBerpotongan(p, q) {
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    for (let j = 0; j < q.length; j++) {
      const c = q[j], d = q[(j + 1) % q.length];
      if (sisi(a, b, c) * sisi(a, b, d) < 0 && sisi(c, d, a) * sisi(c, d, b) < 0) return true;
    }
  }
  return p.some((v) => diDalam(v[0], v[1], q)) || q.some((v) => diDalam(v[0], v[1], p));
}

// Pemotongan telinga untuk poligon berlawanan jarum jam (luas positif)
export function segitigakan(p) {
  const sisa = p.map((_, i) => i);
  const hasil = [];
  let jaga = p.length * p.length;
  while (sisa.length > 3 && jaga-- > 0) {
    for (let i = 0; i < sisa.length; i++) {
      const [a, b, c] = [sisa.at(i - 1), sisa[i], sisa[(i + 1) % sisa.length]];
      if (sisi(p[a], p[b], p[c]) <= 1e-6) continue;
      if (sisa.some((k) => k !== a && k !== b && k !== c && diDalam(p[k][0], p[k][1], [p[a], p[b], p[c]]))) continue;
      hasil.push([a, b, c]);
      sisa.splice(i, 1);
      break;
    }
  }
  if (sisa.length === 3) hasil.push([...sisa]);
  return hasil;
}

// Kotak miring terkecil yang memuat poligon: pusat, arah sisi, setengah ukuran
export function kotakTerkecil(p) {
  let baik = null;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    const L = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]);
    if (L < 0.5) continue;
    const ux = (q[0] - p[i][0]) / L, uz = (q[1] - p[i][1]) / L;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of p) {
      const a = x * ux + z * uz, b = -x * uz + z * ux;
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
    }
    const l = (a1 - a0) * (b1 - b0);
    if (!baik || l < baik.luas) {
      const a = (a0 + a1) / 2, b = (b0 + b1) / 2;
      baik = { luas: l, x: a * ux - b * uz, z: a * uz + b * ux, ux, uz, pa: (a1 - a0) / 2, pb: (b1 - b0) / 2 };
    }
  }
  return baik;
}
