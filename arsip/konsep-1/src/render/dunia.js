import * as THREE from 'three';
import { PALET } from './palet.js';
import { buatAcak } from '../logic/acak.js';

// Jalan dan kota. Benda berulang dikumpulkan per bentuk supaya jumlah perintah gambar tetap kecil.

class Pita {
  constructor() {
    this.pos = [];
    this.warna = [];
    this.c = new THREE.Color();
  }

  // Sudut berurutan (a, b, c, d) berlawanan jarum jam dilihat dari sisi yang tampak
  segiempat(a, b, c, d, warna) {
    this.c.set(warna);
    for (const p of [a, b, c, a, c, d]) {
      this.pos.push(p[0], p[1], p[2]);
      this.warna.push(this.c.r, this.c.g, this.c.b);
    }
  }

  // Bidang datar di antara dua geseran, mengikuti jalan
  datar(rute, s0, s1, dKiri, dKanan, y, warna, langkah = 3) {
    const n = Math.max(1, Math.ceil((s1 - s0) / langkah));
    for (let i = 0; i < n; i++) {
      const a = s0 + ((s1 - s0) * i) / n;
      const b = s0 + ((s1 - s0) * (i + 1)) / n;
      this.segiempat(
        titik(rute, a, dKiri, y), titik(rute, a, dKanan, y),
        titik(rute, b, dKanan, y), titik(rute, b, dKiri, y), warna,
      );
    }
  }

  jadi() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.warna, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    return m;
  }
}

function titik(rute, s, d, y) {
  const p = rute.posisi(s, d);
  return [p.x, y, p.z];
}

function prisma() {
  // Atap pelana satuan: alas 1x1, tinggi 1, bubungan sejajar sumbu x
  const g = new THREE.BufferGeometry();
  const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 0, -0.5], d = [-0.5, 0, -0.5];
  const e = [-0.5, 1, 0], f = [0.5, 1, 0];
  const segi = [a, b, f, a, f, e, c, d, e, c, e, f, d, a, e, b, c, f];
  g.setAttribute('position', new THREE.Float32BufferAttribute(segi.flat(), 3));
  g.computeVertexNormals();
  return g;
}

const UKURAN_PETAK = 150;

class Kumpulan {
  constructor() {
    this.bentuk = {
      kotak: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      prisma: prisma(),
      silinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0),
      kerucut: new THREE.ConeGeometry(0.5, 1, 7).translate(0, 0.5, 0),
      bola: new THREE.IcosahedronGeometry(0.5, 1),
    };
    this.petak = new Map(); // potongan kota per petak, supaya yang jauh dari kamera tidak ikut digambar
    this.induk = new THREE.Matrix4();
    this.o = new THREE.Object3D();
  }

  // Semua `taruh` berikutnya relatif terhadap titik ini. +z lokal = arah hadap.
  di(x, z, arah, y = 0) {
    this.induk.makeRotationY(arah).setPosition(x, y, z);
    const kunci = `${Math.floor(x / UKURAN_PETAK)},${Math.floor(z / UKURAN_PETAK)}`;
    if (!this.petak.has(kunci)) this.petak.set(kunci, {});
    this.isi = this.petak.get(kunci);
  }

  taruh(bentuk, warna, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    this.o.position.set(x, y, z);
    this.o.rotation.set(rx, ry, rz);
    this.o.scale.set(sx, sy, sz);
    this.o.updateMatrix();
    (this.isi[bentuk] ??= []).push([this.induk.clone().multiply(this.o.matrix), warna]);
  }

  jadi(adegan) {
    const warna = new THREE.Color();
    const material = new THREE.MeshLambertMaterial({ flatShading: true });
    for (const [nama, isi] of [...this.petak.values()].flatMap(Object.entries)) {
      const m = new THREE.InstancedMesh(this.bentuk[nama], material, isi.length);
      isi.forEach(([matriks, w], i) => {
        m.setMatrixAt(i, matriks);
        m.setColorAt(i, warna.set(w));
      });
      m.castShadow = true;
      m.receiveShadow = true;
      m.computeBoundingSphere();
      adegan.add(m);
    }
  }
}

function papanNama(nama, terminal) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = terminal ? '#d64933' : '#2a7f7a';
  x.fillRect(0, 0, 512, 112);
  x.fillStyle = '#fff8e7';
  x.font = '700 60px ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(nama, 256, 60, 480);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function gambarJalan(adegan, rute, k) {
  const { setengahLebar: W } = k.jalan;
  const T = 2.8;
  const awal = -70;
  const akhir = rute.panjang + 70;
  const pita = new Pita();

  pita.datar(rute, awal, akhir, W, -W, 0, PALET.aspal);
  for (const sisi of [1, -1]) {
    const dalam = sisi * W;
    const luar = sisi * (W + T);
    pita.datar(rute, awal, akhir, Math.max(dalam, luar), Math.min(dalam, luar), 0.18, PALET.trotoar);
    // Kerb hitam-putih
    const n = Math.round((akhir - awal) / 1.5);
    for (let i = 0; i < n; i++) {
      const a = awal + ((akhir - awal) * i) / n;
      const b = awal + ((akhir - awal) * (i + 1)) / n;
      const w = i % 2 ? PALET.kerbGelap : PALET.kerbTerang;
      const tepi = dalam + sisi * 0.22;
      pita.segiempat(titik(rute, a, dalam, 0), titik(rute, b, dalam, 0), titik(rute, b, dalam, 0.19), titik(rute, a, dalam, 0.19), w);
      const [ki, ka] = sisi > 0 ? [tepi, dalam] : [dalam, tepi];
      pita.segiempat(titik(rute, a, ki, 0.195), titik(rute, a, ka, 0.195), titik(rute, b, ka, 0.195), titik(rute, b, ki, 0.195), w);
    }
  }
  for (let s = awal; s < akhir; s += 8) pita.datar(rute, s, s + 3.6, 0.08, -0.08, 0.015, PALET.marka);

  // Kotak kuning di tiap halte
  const z = k.halte.toleransi;
  for (const h of rute.halte) {
    const a = h.s - z;
    const b = h.s + z;
    const luar = W - 0.12;
    const dalam = W - k.bus.lebar - 0.5;
    pita.datar(rute, a, b, dalam + 0.14, dalam, 0.02, PALET.zonaHalte);
    pita.datar(rute, a, a + 0.25, luar, dalam, 0.02, PALET.zonaHalte);
    pita.datar(rute, b - 0.25, b, luar, dalam, 0.02, PALET.zonaHalte);
    for (let s = a + 0.8; s < b - 1; s += 1.75) {
      pita.segiempat(
        titik(rute, s, dalam + 0.14, 0.018), titik(rute, s + 0.3, dalam + 0.14, 0.018),
        titik(rute, s + 1.3, luar, 0.018), titik(rute, s + 1, luar, 0.018), PALET.zonaHalte,
      );
    }
  }
  adegan.add(pita.jadi());
}

const pilih = (acak, daftar) => daftar[Math.floor(acak() * daftar.length)];

function ruko(k, acak, lebar, dalam) {
  const lantai = 1 + Math.floor(acak() * 3);
  const tinggi = 3.1 * lantai + 0.4;
  const dinding = pilih(acak, PALET.dinding);
  const depan = dalam / 2;
  k.taruh('kotak', dinding, 0, 0, 0, lebar, tinggi, dalam);
  if (acak() < 0.6) {
    k.taruh('prisma', pilih(acak, PALET.genting), 0, tinggi, 0, lebar + 0.8, 2, dalam + 0.9);
  } else {
    k.taruh('kotak', PALET.kerbTerang, 0, tinggi, 0, lebar + 0.3, 0.45, dalam + 0.3);
    k.taruh('silinder', PALET.tenda[1], lebar * 0.25, tinggi + 0.45, -dalam * 0.2, 1.3, 1.5, 1.3);
  }
  k.taruh('kotak', pilih(acak, PALET.tenda), 0, 2.55, depan + 0.6, lebar * 0.94, 0.16, 1.4, 0.22);
  k.taruh('kotak', PALET.kaca, -lebar * 0.16, 0.5, depan, lebar * 0.5, 1.8, 0.12);
  k.taruh('kotak', PALET.pintu, lebar * 0.29, 0, depan, 1.1, 2.2, 0.14);
  const jendela = Math.max(2, Math.floor(lebar / 2.4));
  for (let l = 1; l < lantai; l++) {
    for (let j = 0; j < jendela; j++) {
      k.taruh('kotak', PALET.kaca, ((j + 0.5) / jendela - 0.5) * lebar * 0.92, l * 3.1 + 0.9, depan, 1.15, 1.35, 0.12);
    }
  }
}

function rumah(k, acak, lebar, dalam) {
  k.taruh('kotak', pilih(acak, PALET.dinding), 0, 0, 0, lebar, 3, dalam);
  k.taruh('prisma', pilih(acak, PALET.genting), 0, 3, 0, lebar + 1.2, 2.5, dalam + 1.4);
  k.taruh('kotak', PALET.pintu, 0, 0, dalam / 2, 1.1, 2.1, 0.14);
  for (const x of [-0.3, 0.3]) k.taruh('kotak', PALET.kaca, x * lebar, 1, dalam / 2, 1.3, 1.2, 0.12);
}

function pohon(k, acak) {
  const t = 1.6 + acak() * 1.2;
  const b = 2.4 + acak() * 1.4;
  const daun = pilih(acak, PALET.daun);
  k.taruh('silinder', PALET.batang, 0, 0, 0, 0.4, t + 0.6, 0.4);
  k.taruh('bola', daun, 0, t + b * 0.42, 0, b, b, b);
  k.taruh('bola', daun, b * 0.28, t + b * 0.25, b * 0.18, b * 0.65, b * 0.6, b * 0.65);
}

function kelapa(k, acak) {
  const t = 5 + acak() * 2.5;
  const miring = (acak() - 0.5) * 0.24;
  const x = -Math.sin(miring) * t;
  k.taruh('silinder', PALET.batang, 0, 0, 0, 0.36, t, 0.36, 0, 0, miring);
  const daun = pilih(acak, PALET.daun);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    k.taruh('kerucut', daun, x, t - 0.05, 0, 0.75, 2.9, 0.2, 0, a, -1.95);
  }
}

function halteBangunan(k, terminal) {
  const p = terminal ? 13 : 6;
  const warna = terminal ? PALET.terminal : PALET.halte;
  for (const x of [-p / 2 + 0.3, p / 2 - 0.3]) k.taruh('kotak', PALET.besi, x, 0, -0.7, 0.14, 2.9, 0.14);
  k.taruh('kotak', warna, 0, 2.9, -0.2, p + 0.5, 0.2, 2.2, 0.07);
  k.taruh('kotak', PALET.kerbTerang, 0, 0.5, -0.65, p * 0.7, 0.12, 0.5);
  k.taruh('kotak', 0xbcd9dc, 0, 1, -0.95, p - 0.5, 1.5, 0.06);
}

export function buatDunia(adegan, rute, k) {
  const acak = buatAcak(77);
  const { setengahLebar: W } = k.jalan;
  const tepi = W + 2.8;

  const tengah = rute.titik(rute.panjang / 2);
  const tanah = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: PALET.rumput }),
  );
  tanah.position.set(tengah.x, -0.06, tengah.z);
  tanah.receiveShadow = true;
  adegan.add(tanah);

  gambarJalan(adegan, rute, k);

  // Contoh titik jalan untuk memastikan tidak ada bangunan di atas jalan
  const jalan = [];
  for (let s = -70; s <= rute.panjang + 70; s += 4) jalan.push(rute.titik(s));
  const terisi = [];
  function kosong(x, z, r) {
    const batas = (tepi + r) ** 2;
    if (jalan.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < batas)) return false;
    return !terisi.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2);
  }

  const kump = new Kumpulan();
  for (const sisi of [1, -1]) {
    // Deret bangunan menghadap jalan
    for (let s = -45; s < rute.panjang + 60; ) {
      const lebar = 6 + acak() * 3.5;
      const dalam = 6 + acak() * 2;
      const mundur = 1 + acak() * 2.5;
      const p = rute.posisi(s + lebar / 2, sisi * (tepi + mundur + dalam / 2));
      const r = Math.max(lebar, dalam) / 2;
      if (acak() < 0.7 && kosong(p.x, p.z, r)) {
        terisi.push({ x: p.x, z: p.z, r });
        // Sisi kiri menghadap ke kanan jalan dan sebaliknya
        kump.di(p.x, p.z, p.arah - (sisi * Math.PI) / 2);
        if (acak() < 0.65) ruko(kump, acak, lebar, dalam);
        else rumah(kump, acak, lebar, dalam);
      }
      s += lebar + 0.8 + acak() * 3;
    }
    // Tiang lampu di trotoar
    for (let s = -20; s < rute.panjang + 40; s += 34) {
      if (rute.halte.some((h) => Math.abs(h.s - s) < 12)) continue;
      const p = rute.posisi(s + (sisi > 0 ? 0 : 17), sisi * (tepi - 0.4));
      kump.di(p.x, p.z, p.arah - (sisi * Math.PI) / 2, 0.18);
      kump.taruh('silinder', PALET.besi, 0, 0, 0, 0.16, 5.2, 0.16);
      kump.taruh('kotak', PALET.besi, 0, 5.1, 0.7, 0.12, 0.12, 1.6);
      kump.taruh('kotak', PALET.zonaHalte, 0, 4.95, 1.4, 0.35, 0.15, 0.6);
    }
  }
  // Pohon mengisi sela dan latar
  for (let i = 0; i < 620; i++) {
    const s = -60 + acak() * (rute.panjang + 120);
    const jauh = tepi + 1.4 + acak() ** 1.6 * 55;
    const p = rute.posisi(s, acak() < 0.5 ? jauh : -jauh);
    if (!kosong(p.x, p.z, 1.3)) continue;
    terisi.push({ x: p.x, z: p.z, r: 1.3 });
    kump.di(p.x, p.z, acak() * 6.28);
    if (acak() < 0.3) kelapa(kump, acak);
    else pohon(kump, acak);
  }

  for (const h of rute.halte) {
    const p = rute.posisi(h.s, tepi - 0.6);
    kump.di(p.x, p.z, p.arah - Math.PI / 2, 0.18);
    halteBangunan(kump, h.terminal);

    // Papan nama menghadap bus yang datang
    const q = rute.posisi(h.s + (h.terminal ? 8 : 4.6), W + 1.6);
    kump.di(q.x, q.z, q.arah, 0.18);
    kump.taruh('silinder', PALET.besi, 0, 0, 0, 0.14, 3.6, 0.14);
    const papan = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.7),
      new THREE.MeshBasicMaterial({ map: papanNama(h.nama, h.terminal) }),
    );
    papan.position.set(q.x - Math.sin(q.arah) * 0.12, 3.6, q.z - Math.cos(q.arah) * 0.12);
    papan.rotation.y = q.arah + Math.PI;
    adegan.add(papan);
  }
  kump.jadi(adegan);
  return { langit: buatLangit(adegan) };
}

function buatLangit(adegan) {
  const langit = new THREE.Group();
  const g = new THREE.SphereGeometry(900, 24, 12);
  const atas = new THREE.Color(PALET.langitAtas);
  const bawah = new THREE.Color(PALET.langitBawah);
  const pos = g.attributes.position;
  const warna = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.lerpColors(bawah, atas, Math.min(1, Math.max(0, pos.getY(i) / 420)));
    c.toArray(warna, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(warna, 3));
  langit.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));

  const acak = buatAcak(5);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + acak() * 0.2;
    const t = 60 + acak() * 90;
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(110 + acak() * 70, t, 6),
      new THREE.MeshBasicMaterial({ color: PALET.gunung[i % 3], fog: false }),
    );
    m.position.set(Math.sin(a) * 760, t / 2 - 12, Math.cos(a) * 760);
    langit.add(m);
  }
  adegan.add(langit);
  return langit;
}
