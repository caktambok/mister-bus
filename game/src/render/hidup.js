import * as THREE from 'three';
import { JENIS_BENDA } from '../logic/benda.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BAJU = [0x2f6b8f, 0xc9502f, 0xe3b23c, 0x4b7a4f, 0xd9d4c7, 0x7b4a78, 0x33404d, 0xa83b4a];
const CELANA = [0x23303f, 0x3c3a36, 0x5a4a38, 0x1f2326, 0x4a5a6a];
const KULIT = [0x8a5a3c, 0x9c6b47, 0x75492f, 0xa97a55];
const PAYUNG = [0xc3352b, 0x1f4e8c, 0x23262b, 0xe0b02e, 0x3d8a62, 0x8d3f7a];

export function warnai(g, hex) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g.index ? g.toNonIndexed() : g;
}
export const kotak = (x, y, z, sx, sy, sz, w) => warnai(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), w);
export const tabung = (x, y, z, r0, r1, h, w, n = 10) => warnai(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y, z), w);

export const BENTUK = {
  kursi: () => [kotak(0, 0.43, 0, 0.4, 0.04, 0.4, 0xffffff), kotak(0, 0.68, -0.18, 0.38, 0.4, 0.035, 0xffffff),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => kotak(a * 0.17, 0.21, b * 0.17, 0.04, 0.42, 0.04, 0xe0e0e0))],
  kerucut: () => [tabung(0, 0.37, 0, 0.17, 0.03, 0.66, 0xf0561d), tabung(0, 0.36, 0, 0.132, 0.1, 0.14, 0xf5f2ea), kotak(0, 0.02, 0, 0.42, 0.04, 0.42, 0x2a2a2a)],
  ember: () => [tabung(0, 0.17, 0, 0.14, 0.19, 0.34, 0xffffff, 12), tabung(0, 0.335, 0, 0.17, 0.17, 0.01, 0x20262b, 12)],
  kardus: () => [kotak(0, 0.21, 0, 0.55, 0.42, 0.42, 0xb58a56), kotak(0, 0.425, 0, 0.55, 0.01, 0.07, 0xd9c08c)],
  galon: () => [tabung(0, 0.2, 0, 0.14, 0.14, 0.4, 0x5fa8d8, 12), tabung(0, 0.45, 0, 0.13, 0.04, 0.1, 0x5fa8d8, 12), tabung(0, 0.51, 0, 0.04, 0.04, 0.04, 0x1d5fa0, 8)],
  motor: () => [
    ...[-0.62, 0.62].flatMap((z) => [warnai(new THREE.TorusGeometry(0.25, 0.055, 4, 11).rotateY(Math.PI / 2).translate(0, 0.3, z), 0x181818), warnai(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10).rotateZ(Math.PI / 2).translate(0, 0.3, z), 0x9a9a9a)]),
    kotak(0, 0.5, 0.02, 0.2, 0.26, 0.62, 0x44474a), kotak(0, 0.76, -0.28, 0.27, 0.1, 0.78, 0x1c1c1e),
    kotak(0, 0.66, -0.36, 0.23, 0.15, 0.62, 0xffffff), kotak(0, 0.76, 0.47, 0.34, 0.5, 0.09, 0xffffff), kotak(0, 0.56, 0.62, 0.13, 0.08, 0.4, 0xffffff),
    kotak(0, 1.03, 0.43, 0.62, 0.04, 0.04, 0x222222), kotak(0, 0.93, 0.53, 0.16, 0.13, 0.05, 0xfff1c9), kotak(0, 0.7, -0.69, 0.17, 0.07, 0.03, 0xc0211a),
    ...[-1, 1].map((s) => kotak(s * 0.26, 1.13, 0.42, 0.1, 0.07, 0.02, 0x222222))],
};
const WARNA_BENDA = { kursi: [0xc0322a, 0x2a66a8, 0x2f8a5a, 0xe8e4da], ember: [0x2a66a8, 0xc0322a, 0x3e9a5a, 0x22252a], motor: [0xb3261e, 0x1f3f78, 0x1d1f22, 0xe5e2da, 0x2d6e54] };

const JANGKAU = 80;

const KERNET = { id: 4242, payung: false, baju: 0xe07a1f, celana: 0x23303f, topi: 0x8c1d18 };

// Letak tempat duduk dan berdiri di ruang bus (x kiri, z depan); mengikuti bangku di modelBus.js
const BANGKU = [...Array(6)].flatMap((_, i) => [1, -1].filter((s) => s < 0 || i < 4).map((s) => [s, 1.45 - i * 0.82]));
function letak(n, k) {
  if (n < k.kursi) {
    const [s, z] = BANGKU[n >> 1];
    return [s * (n % 2 ? 0.42 : 0.77), z];
  }
  return [0.02 * (n % 2 ? 1 : -1), 1.9 - (n - k.kursi) * 0.72];
}

export function buatHidup(dunia, bus, busSaingan) {
  let jam = 0, keluar = 0;
  const susun = { x: 1e9, z: 1e9 };
  const grup = new THREE.Group();
  const o = new THREE.Object3D(), c = new THREE.Color();
  o.rotation.order = 'YXZ';

  // ---- Benda ringan, satu mesh per jenis
  const perJenis = {};
  for (const b of dunia.benda) (perJenis[b.jenis] ??= []).push(b);
  const meshBenda = Object.entries(perJenis).map(([jenis, isi]) => {
    const g = mergeGeometries(BENTUK[jenis]());
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: jenis === 'motor' ? 0.25 : 0, envMapIntensity: 1.3 }), isi.length);
    const w = WARNA_BENDA[jenis] ?? [0xffffff];
    isi.forEach((b, i) => m.setColorAt(i, c.set(w[i % w.length])));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    grup.add(m);
    return { m, isi, jenis };
  });
  const poros = new THREE.Matrix4(), balik = new THREE.Matrix4(), putar = new THREE.Matrix4(), e = new THREE.Euler();
  function matriksBenda(b, tengah) {
    // Berputar di titik tengah benda, lalu diturunkan sampai menyentuh tanah
    const angkat = tengah * Math.max(0.55, Math.abs(Math.cos(b.rx) * Math.cos(b.rz)));
    o.position.set(b.x, b.y + angkat, b.z);
    o.rotation.set(0, b.arah, 0);
    o.scale.setScalar(1);
    o.updateMatrix();
    putar.makeRotationFromEuler(e.set(b.rx, 0, b.rz));
    poros.makeTranslation(b.x, b.y + angkat, b.z).multiply(putar).multiply(balik.makeRotationY(b.arah)).multiply(balik.clone().makeTranslation(0, -tengah, 0));
    return poros;
  }

  // ---- Orang: badan, kepala, dua kaki, payung
  const N = dunia.orang.length + 125; // ditambah penumpang dan kernet
  const bahan = () => new THREE.MeshStandardMaterial({ roughness: 0.72 });
  const bagian = {
    badan: new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.34, 3, 8).scale(1.12, 1, 0.78).translate(0, 1.12, 0), bahan(), N),
    kepala: new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 9, 7).scale(0.95, 1.15, 1).translate(0, 1.6, 0.01), bahan(), N),
    rambut: new THREE.InstancedMesh(new THREE.SphereGeometry(0.128, 9, 5, 0, 6.3, 0, 1.75).translate(0, 1.625, -0.015), bahan(), N),
    kiri: new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.068, 0.7, 3, 8).translate(0, -0.42, 0), bahan(), N),
    kanan: new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.068, 0.7, 3, 8).translate(0, -0.42, 0), bahan(), N),
    lengan: new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.05, 0.42, 3, 8).translate(0, -0.24, 0), bahan(), N * 2),
    payung: new THREE.InstancedMesh(mergeGeometries([warnai(new THREE.ConeGeometry(0.62, 0.27, 10, 1, true).translate(0, 2.13, 0), 0xffffff), tabung(0, 1.65, 0, 0.012, 0.012, 0.95, 0x888888, 5)]),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 1.4 }), N),
  };
  const warnaiOrang = (p, i) => {
    const a = (d, x) => d[(p.id * x + (p.id >> 2)) % d.length];
    bagian.badan.setColorAt(i, c.set(p.baju ?? a(BAJU, 5)));
    bagian.kepala.setColorAt(i, c.set(a(KULIT, 3)));
    bagian.rambut.setColorAt(i, c.set(p.topi ?? (p.id % 5 === 0 ? a(BAJU, 7) : 0x17120f)));
    bagian.kiri.setColorAt(i, c.set(p.celana ?? a(CELANA, 3)));
    bagian.kanan.setColorAt(i, c.set(p.celana ?? a(CELANA, 3)));
    bagian.lengan.setColorAt(i * 2, c.set(a(KULIT, 3)));
    bagian.lengan.setColorAt(i * 2 + 1, c.set(a(KULIT, 3)));
    bagian.payung.setColorAt(i, c.set(a(PAYUNG, 5)));
  };
  dunia.orang.forEach(warnaiOrang);
  for (const m of Object.values(bagian)) {
    m.castShadow = true;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    grup.add(m);
  }
  const dasar = new THREE.Matrix4(), M = new THREE.Matrix4(), R = new THREE.Matrix4(), nol = new THREE.Matrix4().makeScale(0, 0, 0);
  const langkah = new WeakMap(), T3 = new THREE.Vector3(), bodi = new THREE.Matrix4(), lokal = new THREE.Matrix4();

  // ---- Kereta
  const kereta = new THREE.Group();
  const bS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.4, envMapIntensity: 1.4 });
  const bL = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffdca6).multiplyScalar(0.85) });
  const K = dunia.k.kereta;
  for (let i = 0; i < K.gerbong; i++) {
    const g = new THREE.Group();
    const p = K.panjangGerbong - 0.7;
    g.add(new THREE.Mesh(mergeGeometries([
      kotak(0, 1.35, 0, 2.7, 0.95, p, 0xc9cfd2), kotak(0, 1.05, 0, 2.73, 0.2, p, 0xd9661f), kotak(0, 3.2, 0, 2.7, 0.75, p, 0xc9cfd2), kotak(0, 2.86, 0, 2.73, 0.1, p, 0x28527a),
      kotak(0, 3.68, 0, 2.3, 0.25, p - 0.6, 0x8a9296), kotak(0, 0.6, 0, 2.2, 0.55, p - 1.6, 0x25282b), kotak(0, 4, 0, 1.3, 0.3, 3.4, 0x70787c),
      ...Array.from({ length: 8 }, (_, n) => kotak(0, 2.32, -p / 2 + 0.35 + n * ((p - 0.7) / 7), 2.7, 1.05, n % 7 ? 0.42 : 0.7, 0xc9cfd2)),
    ]), bS));
    const l = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, p - 0.4), bL);
    l.position.y = 2.32;
    g.add(l);
    if (i === 0 || i === K.gerbong - 1) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(5) }));
      s.position.set(0, 1.5, (i === 0 ? 1 : -1) * (p / 2 + 0.03));
      g.add(s);
    }
    kereta.add(g);
  }
  kereta.traverse((m) => { m.castShadow = false; });
  grup.add(kereta);

  function perbarui(dt, pusat) {
    // Hanya yang dekat dikirim ke GPU; daftarnya disusun ulang setiap bus bergeser beberapa meter
    const pindah = Math.hypot(pusat.x - susun.x, pusat.z - susun.z) > 6;
    if (pindah) Object.assign(susun, { x: pusat.x, z: pusat.z });
    for (const j of meshBenda) {
      if (!pindah && !j.isi.some((b) => !b.tidur || !b.digambar)) continue;
      const w = WARNA_BENDA[j.jenis] ?? [0xffffff];
      let n = 0;
      j.isi.forEach((b, i) => {
        b.digambar = b.tidur;
        if (Math.abs(b.x - pusat.x) > JANGKAU || Math.abs(b.z - pusat.z) > JANGKAU) return;
        j.m.setMatrixAt(n, matriksBenda(b, JENIS_BENDA[j.jenis].tinggi / 2));
        j.m.setColorAt(n++, c.set(w[i % w.length]));
      });
      j.m.count = n;
      j.m.instanceMatrix.needsUpdate = j.m.instanceColor.needsUpdate = true;
    }

    let i = 0;
    const anggota = (mesh, n, x, y, z, rx, rz = 0, sy = 1) => {
      R.makeRotationFromEuler(e.set(rx, 0, rz)).setPosition(x, y, z);
      if (sy !== 1) R.scale(T3.set(1, sy, 1));
      mesh.setMatrixAt(n, M.multiplyMatrices(dasar, R));
    };
    // `dasar` sudah berisi letak kaki. gaya: ay = ayunan langkah, duduk, tangan kiri/kanan
    const badan = (p, { ay = 0, duduk = false, kiri = -ay * 0.8, kanan = ay * 0.8, buka = 0.1, bahu = 0.225 }) => {
      if (i >= N) return;
      for (const n of ['badan', 'kepala', 'rambut']) bagian[n].setMatrixAt(i, dasar);
      anggota(bagian.kiri, i, 0.085, 0.88, duduk ? 0.04 : 0, duduk ? -1.42 : ay, 0, duduk ? 0.6 : 1);
      anggota(bagian.kanan, i, -0.085, 0.88, duduk ? 0.04 : 0, duduk ? -1.42 : -ay, 0, duduk ? 0.6 : 1);
      anggota(bagian.lengan, i * 2, bahu, 1.36, 0, kiri, buka);
      anggota(bagian.lengan, i * 2 + 1, -bahu, 1.36, 0, kanan, -Math.min(0.1, buka));
      if (p.payung && pakaiPayung) {
        R.makeRotationFromEuler(e.set(0.08, 0, 0)).setPosition(-0.1, 0, 0.1);
        bagian.payung.setMatrixAt(i, M.multiplyMatrices(dasar, R));
      } else bagian.payung.setMatrixAt(i, nol);
      warnaiOrang(p, i++);
    };
    const tinggi = (p) => 0.92 + ((p.id * 37) % 16) / 100;
    const diTanah = (p) => {
      if (Math.abs(p.x - pusat.x) > JANGKAU || Math.abs(p.z - pusat.z) > JANGKAU) return;
      const l = (langkah.get(p) ?? p.id) + p.laju * dt * 3.1;
      langkah.set(p, l);
      const ay = p.laju ? Math.sin(l) * Math.min(0.75, 0.3 + p.laju * 0.14) : 0;
      // Yang baru muncul membesar sebentar supaya tidak tiba-tiba ada
      p.muncul = Math.min(1, (p.muncul ?? (p.keadaan === 'tunggu' ? 0 : 1)) + dt * 2.5);
      const t = tinggi(p) * p.muncul;
      dasar.makeRotationY(p.arah).scale(T3.set(t, t, t)).setPosition(p.x, 0.02 + Math.abs(ay) * 0.03, p.z);
      const kaget = p.kaget > 0;
      const g = { ay };
      if (kaget) g.kiri = g.kanan = -2.6;
      else if (p.melambai) { g.kiri = -2.75; g.buka = 0.25 + Math.sin(jam * 7 + p.id) * 0.4; }
      if (p.payung && pakaiPayung && !kaget) g.kanan = -1.15;
      badan(p, g);
    };
    jam += dt;
    const pakaiPayung = dunia.alam.hujan > 0.12;
    const a = dunia.angkutan;
    dunia.orang.forEach(diTanah);
    a.tunggu.forEach(diTanah);
    a.pergi.forEach(diTanah);

    // Penumpang di dalam: duduk berdua per bangku, sisanya berdiri di lorong dan bergoyang
    const K2 = dunia.k.angkutan;
    const diDalam = (daftar) => { for (const p of daftar) {
      const t = tinggi(p);
      const duduk = p.tempatDuduk < K2.kursi;
      const [sx, sz] = letak(p.tempatDuduk, K2);
      p.umurNaik = Math.min(1, (p.umurNaik ?? 1) + dt * 1.6);
      // Dari pintu menyusuri lorong ke tempatnya
      const u = p.umurNaik, x = u < 0.5 ? 0.95 * (1 - u * 2) : sx * (u * 2 - 1), z = u < 0.5 ? 2.75 : 2.75 + (sz - 2.75) * (u * 2 - 1);
      const jadi = u >= 1;
      lokal.makeRotationFromEuler(e.set((p.condongDepan || 0) * (duduk ? 0.025 : 0.075), jadi ? 0 : Math.PI, (p.condongSisi || 0) * (duduk ? 0.025 : 0.075)))
        .scale(T3.set(t, t, t)).setPosition(x, jadi && duduk ? 1.17 - 0.8 * t : 0.73, z);
      dasar.multiplyMatrices(bodi, lokal);
      badan(p, jadi && duduk ? { duduk: true, kiri: -0.5, kanan: -0.5, bahu: 0.18, buka: 0 } : { ay: jadi ? 0 : Math.sin(jam * 9) * 0.4, kanan: jadi ? -2.8 : 0 });
    } };
    const sg = dunia.lalulintas.saingan;
    if (Math.abs(sg.x - pusat.x) < 110 && Math.abs(sg.z - pusat.z) < 110) {
      bodi.copy(busSaingan.bodi.matrixWorld);
      diDalam(sg.isi);
    }
    bodi.copy(bus.bodi.matrixWorld);
    diDalam(a.naik);

    // Kernet bergelantungan di pintu depan; masuk sedikit saat berhenti
    const laju = Math.min(1, Math.abs(dunia.bus.u) / 4);
    keluar += (laju - keluar) * (1 - Math.exp(-3 * dt));
    const tunjuk = a.ngetem || a.tunggu.some((p) => p.keadaan === 'menuju' || p.keadaan === 'nyeberang');
    lokal.makeRotationFromEuler(e.set(-0.05 + keluar * 0.2 + Math.sin(jam * 2.1) * 0.02, Math.PI / 2 - 0.35, 0, 'YXZ')).setPosition(0.6 + keluar * 0.42, 0.73, 3.2 - keluar * 0.48); // saat berhenti menyingkir dari pintu
    e.order = 'XYZ';
    dasar.multiplyMatrices(bodi, lokal);
    badan(KERNET, { kanan: -2.3, kiri: tunjuk ? -1.6 + Math.sin(jam * 6) * 0.35 : keluar > 0.5 ? -0.5 : 0, buka: 0.15 });

    for (const m of Object.values(bagian)) {
      m.count = m === bagian.lengan ? i * 2 : i;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }

    const r = dunia.kereta;
    kereta.visible = r.tunggu <= 0;
    if (kereta.visible) {
      const rel = { titik: dunia.blok.data.rel[r.arah > 0 ? 0 : 1] };
      const L = dunia.panjangRel;
      kereta.children.forEach((g, i) => {
        const di = r.s - i * K.panjangGerbong - K.panjangGerbong / 2;
        g.visible = di > 3 && di < L - 3;
        if (!g.visible) return;
        const s = r.arah > 0 ? di : L - di;
        const a = dunia.blok.diJalan(rel, s + 6), b = dunia.blok.diJalan(rel, Math.max(0, s - 6));
        g.position.set((a.x + b.x) / 2, 0.25, (a.z + b.z) / 2);
        g.rotation.y = Math.atan2(a.x - b.x, a.z - b.z) + (r.arah > 0 ? 0 : Math.PI);
      });
    }
  }
  return { grup, perbarui, kereta };
}
