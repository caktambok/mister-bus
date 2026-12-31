import * as THREE from 'three';
import { Pembangun } from './pembangun.js';
import { buatAcak } from '../logic/acak.js';

export const TITIK_GARASI = { x: 2000, z: 0, arah: 0.5 };

// Bengkel pangkalan: ruang tertutup, jauh dari kota, tempat bus dipajang
export function buatGarasi(bahan) {
  const b = new Pembangun(), acak = buatAcak(61), grup = new THREE.Group();
  const antara = (p, q) => p + (q - p) * acak();
  const { x: X, z: Z } = TITIK_GARASI, W = 9.5, T = 5.6;
  b.bingkai(X, Z, 0);
  b.sisi('semen', b.t(-W, 0, W), b.t(W, 0, W), b.t(W, 0, -W), b.t(-W, 0, -W), [0, 0, 7, 7], 0x9a948a);
  // Noda oli
  for (let i = 0; i < 9; i++) {
    const u = antara(-6, 6), v = antara(-6, 6), r = antara(0.3, 0.9);
    for (let n = 0; n < 9; n++) {
      const p = (k) => b.t(u + Math.cos((k / 9) * 6.2832) * r * (0.8 + 0.3 * Math.sin(k * 4.1 + i)), 0.012, v - Math.sin((k / 9) * 6.2832) * r);
      b.sisi('air', b.t(u, 0.012, v), p(n), p(n + 1), p(n + 1), [0, 0, 1, 1]);
    }
  }
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2; // dinding menghadap ke dalam
    b.bingkai(X - Math.sin(a) * W, Z - Math.cos(a) * W, a);
    b.tegak('batako', -W, 0, 0, 2 * W, 1.5, [0, 0, 8, 0.7], 0xcdbda8);
    b.tegak('seng', -W, 1.5, 0, 2 * W, T - 1.5, [0, 0, 8, 1.8], s % 2 ? 0xb9cdd2 : 0xd4d9d6);
    // Dinding bertulisan dan berpintu tidak diberi tiang di tengah
    for (let u = -W + 0.2; u <= W; u += 3.1) if (s % 2 || Math.abs(u) > 3.4) b.balok('besi', u, 0, 0.12, 0.16, T, 0.16, 0x4d6a72);
    if (s === 1 || s === 3) {
      // Rak suku cadang
      for (let r = 0; r < 3; r++) {
        b.balok('besi', -4, 0.5 + r * 0.75, 0.5, 4.4, 0.06, 0.6, 0x55606a);
        for (let u = -6; u < -2; u += antara(0.35, 0.6)) b.balok('polos', u, 0.56 + r * 0.75, 0.5, antara(0.2, 0.4), antara(0.2, 0.5), 0.4, [0xb58a56, 0x2f6f9f, 0xb63226, 0x3a4148, 0xd1a62e][Math.floor(acak() * 5)]);
      }
      // Papan perkakas
      b.balok('polos', 2.6, 1.5, 0.1, 3.4, 1.7, 0.06, 0x7d5a36);
      for (let i = 0; i < 16; i++) b.balok('besi', 1.2 + (i % 8) * 0.4, 1.7 + Math.floor(i / 8) * 0.75, 0.16, 0.06, antara(0.25, 0.5), 0.03, i % 3 ? 0xb9bec2 : 0xb63226);
      // Tumpukan ban
      for (const [u, n] of [[6.2, 4], [7.3, 3], [6.8, 2]]) for (let i = 0; i < n; i++) b.silinder('polos', u, i * 0.27, n === 2 ? 1.7 : 0.75, 0.47, 0.47, 0.25, 0x17181a, 1, 14);
    } else if (s === 0) {
      b.balok('polos', 0, 3.3, 0.1, 6.4, 1.1, 0.12, 0x1b6b52);
      for (let i = 0; i < 3; i++) b.silinder('mobil', 5 + i * 0.85, 0, 0.8 + (i % 2) * 0.5, 0.33, 0.33, 0.95, [0xb63226, 0x2f6f9f, 0xd1a62e][i], 1, 14);
    } else b.tegak('rolling', -3.2, 0, 0.1, 6.4, 4.2, [0, 0, 3, 1.9], 0x7f98a3);
  }
  // Atap dan lampu neon gantung
  b.bingkai(X, Z, 0);
  b.sisi('seng', b.t(-W, T, -W), b.t(W, T, -W), b.t(W, T, W), b.t(-W, T, W), [0, 0, 9, 9], 0x8b9698);
  const lampu = [];
  for (const [u, v] of [[-3.6, 3.2], [3.6, 3.2], [-3.6, -3.2], [3.6, -3.2]]) {
    b.balok('polos', u, 4.75, v, 2.3, 0.1, 0.3, 0xdfe4e4);
    b.balok('lampu', u, 4.68, v, 2.1, 0.07, 0.14, 0xfff0d2, 3.6, 2, false);
    for (const q of [-0.9, 0.9]) b.balok('besi', u + q, 4.85, v, 0.02, 0.8, 0.02, 0x333333);
    lampu.push([X + u, 4.4, Z + v]);
  }
  b.jadi(bahan, grup, new Set(['batako', 'besi']), new Set());

  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 128;
  const q = c.getContext('2d');
  q.fillStyle = '#1b6b52';
  q.fillRect(0, 0, 768, 128);
  q.strokeStyle = '#ffd766';
  q.lineWidth = 6;
  q.strokeRect(9, 9, 750, 110);
  q.fillStyle = '#fff3cf';
  q.font = '900 74px "Arial Narrow", Impact, sans-serif';
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.fillText('PANGKALAN TRAYEK 17', 384, 68, 700);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const papan = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.03), new THREE.MeshBasicMaterial({ map: t, color: 0xd0d0d0 }));
  papan.position.set(X, 3.85, Z - W + 0.18);
  grup.add(papan);
  grup.visible = false;
  return { grup, lampu };
}
