import * as THREE from 'three';

const PETAK = 95;

// Mengumpulkan ribuan sisi menjadi sedikit mesh: satu per bahan per petak kota.
export class Pembangun {
  constructor() {
    this.ember = new Map();
    this.warna = new THREE.Color();
    this.F = { ox: 0, oy: 0, oz: 0, ux: 1, uz: 0, nx: 0, nz: 1 };
  }

  // Bingkai lokal: u ke kanan dilihat dari depan, v ke arah pengamat
  bingkai(ox, oz, arah, oy = 0) {
    // arah = arah hadap (sin, cos); kanan pengamat yang melihat ke bingkai = (cos, -sin)
    this.F = { ox, oy, oz, ux: Math.cos(arah), uz: -Math.sin(arah), nx: Math.sin(arah), nz: Math.cos(arah) };
    this.kunci = `${Math.floor(ox / PETAK)},${Math.floor(oz / PETAK)}`;
    return this;
  }

  // Titik lokal -> dunia
  t(u, y, v) {
    const f = this.F;
    return [f.ox + f.ux * u + f.nx * v, f.oy + y, f.oz + f.uz * u + f.nz * v];
  }

  // a, b, c, d berlawanan jarum jam dari sisi yang terlihat; uv = [u0, v0, u1, v1]
  sisi(bahan, a, b, c, d, uv, warna = 0xffffff, terang = 1) {
    const k = `${bahan}|${this.kunci}`;
    let e = this.ember.get(k);
    if (!e) this.ember.set(k, (e = { bahan, pos: [], nor: [], uv: [], war: [] }));
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2];
    let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx /= L; ny /= L; nz /= L;
    this.warna.set(warna).multiplyScalar(terang);
    const [u0, v0, u1, v1] = uv;
    const U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const P = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      e.pos.push(...P[i]);
      e.nor.push(nx, ny, nz);
      e.uv.push(...U[i]);
      e.war.push(this.warna.r, this.warna.g, this.warna.b);
    }
  }

  // Bidang tegak menghadap depan, dari (u, y) selebar w setinggi h, pada kedalaman v
  tegak(bahan, u, y, v, w, h, uv, warna, terang) {
    this.sisi(bahan, this.t(u, y, v), this.t(u + w, y, v), this.t(u + w, y + h, v), this.t(u, y + h, v), uv ?? [u / 3, y / 3, (u + w) / 3, (y + h) / 3], warna, terang);
  }

  // Balok: tengah u, dasar y, tengah v. skala = meter per ulangan tekstur
  balok(bahan, u, y, v, w, h, d, warna, terang = 1, skala = 2, tanpaBawah = true) {
    const a = u - w / 2, b = u + w / 2, f = v + d / 2, g = v - d / 2, T = y + h;
    const s = 1 / skala;
    const t = (p, q, r) => this.t(p, q, r);
    this.sisi(bahan, t(a, y, f), t(b, y, f), t(b, T, f), t(a, T, f), [0, 0, w * s, h * s], warna, terang);
    this.sisi(bahan, t(b, y, g), t(a, y, g), t(a, T, g), t(b, T, g), [0, 0, w * s, h * s], warna, terang);
    this.sisi(bahan, t(b, y, f), t(b, y, g), t(b, T, g), t(b, T, f), [0, 0, d * s, h * s], warna, terang);
    this.sisi(bahan, t(a, y, g), t(a, y, f), t(a, T, f), t(a, T, g), [0, 0, d * s, h * s], warna, terang);
    this.sisi(bahan, t(a, T, f), t(b, T, f), t(b, T, g), t(a, T, g), [0, 0, w * s, d * s], warna, terang);
    if (!tanpaBawah) this.sisi(bahan, t(a, y, g), t(b, y, g), t(b, y, f), t(a, y, f), [0, 0, w * s, d * s], warna, terang);
  }

  silinder(bahan, u, y, v, r0, r1, h, warna, terang = 1, n = 8, tutup = true) {
    const p = (i, r, q) => this.t(u + Math.cos((i / n) * 2 * Math.PI) * r, q, v - Math.sin((i / n) * 2 * Math.PI) * r);
    for (let i = 0; i < n; i++) {
      this.sisi(bahan, p(i, r0, y), p(i + 1, r0, y), p(i + 1, r1, y + h), p(i, r1, y + h), [i / n, 0, (i + 1) / n, h / 2], warna, terang);
      if (tutup) this.sisi(bahan, p(i, r1, y + h), p(i + 1, r1, y + h), this.t(u, y + h, v), this.t(u, y + h, v), [0, 0, 0.1, 0.1], warna, terang);
    }
  }

  // `halus`: bahan benda kecil yang tidak perlu muncul di pantulan
  jadi(bahan, induk, bayangan, halus) {
    const petak = [];
    for (const e of this.ember.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(e.pos, 3));
      // Arah muka cukup 8 bit: seperempat memori
      g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(e.nor, (n) => Math.round(n * 127)), 3, true));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(e.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(e.war, 3));
      const m = new THREE.Mesh(g, bahan[e.bahan]);
      if (!bahan[e.bahan]) throw new Error(`Bahan ${e.bahan} tidak ada`);
      m.castShadow = bayangan.has(e.bahan);
      m.receiveShadow = !bahan[e.bahan].isMeshBasicMaterial;
      m.matrixAutoUpdate = false;
      m.layers.set(halus.has(e.bahan) ? 1 : 0);
      g.computeBoundingSphere();
      petak.push(m);
      induk.add(m);
    }
    this.ember.clear();
    return petak;
  }
}
