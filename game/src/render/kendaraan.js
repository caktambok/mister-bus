import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { warnai, kotak, tabung, BENTUK } from './hidup.js';

const CAT = {
  motor: [0xb3261e, 0x1f3f78, 0x25282c, 0xe5e2da, 0x2d6e54, 0x7a1f4a],
  mobil: [0xe8e6df, 0x9aa0a4, 0x2a2d31, 0x7c1d1d, 0x27466b, 0xb9a77f],
  angkot: [0x2d6cb0, 0xb63226, 0x2f8a55],
  bajaj: [0x2f6fc4, 0xd9661f],
};
const JAKET = [0x2f8f4e, 0x24303c, 0x8a2f2f, 0xc9a13b, 0x3b5d8a, 0x565b60];
const KACA = 0x1c252a, BAN = 0x151515;
const roda = (x, z, r, l) => warnai(new THREE.CylinderGeometry(r, r, l, 12).rotateZ(Math.PI / 2).translate(x, r, z), BAN);
const lampu = (z, x, y, w, h, c, k) => {
  const g = warnai(new THREE.BoxGeometry(w, h, 0.05).translate(x, y, z), c);
  const a = g.attributes.color;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k);
  return g;
};
const pasangan = (f) => [f(1), f(-1)];
const DEPAN = 0xfff0cc, BELAKANG = 0xff2a16;

// cat: diwarnai per kendaraan; lain: warna tetap; jaket: diwarnai per pengendara; lampu: menyala
const RUPA = {
  motor: {
    cat: () => [kotak(0, 0.66, -0.36, 0.23, 0.15, 0.62, 0xffffff), kotak(0, 0.76, 0.47, 0.34, 0.5, 0.09, 0xffffff), kotak(0, 0.56, 0.62, 0.13, 0.08, 0.4, 0xffffff)],
    lain: () => [
      ...BENTUK.motor().slice(0, 6), kotak(0, 1.03, 0.43, 0.62, 0.04, 0.04, 0x222222),
      warnai(new THREE.SphereGeometry(0.155, 10, 8).translate(0, 1.62, -0.06), 0x1b1d20), kotak(0, 1.6, 0.075, 0.2, 0.1, 0.03, 0x7fa3b0),
      ...pasangan((s) => kotak(s * 0.15, 0.68, 0.06, 0.13, 0.13, 0.5, 0x2a3442)), ...pasangan((s) => kotak(s * 0.16, 0.44, 0.3, 0.11, 0.44, 0.13, 0x2a3442)),
    ],
    jaket: () => [warnai(new THREE.CapsuleGeometry(0.19, 0.38, 3, 8).rotateX(0.16).translate(0, 1.14, -0.13), 0xffffff),
      ...pasangan((s) => warnai(new THREE.CapsuleGeometry(0.06, 0.42, 2, 6).rotateX(-1.12).translate(s * 0.25, 1.17, 0.14), 0xffffff))],
    lampu: () => [lampu(0.56, 0, 0.93, 0.16, 0.12, DEPAN, 3), lampu(-0.7, 0, 0.7, 0.17, 0.07, BELAKANG, 1.6)],
    sorot: [0.95, 3.2],
  },
  mobil: {
    cat: () => [kotak(0, 0.62, 0, 1.62, 0.56, 4.0, 0xffffff), kotak(0, 1.42, -0.35, 1.36, 0.08, 1.9, 0xffffff),
      ...[[0.55], [-0.35], [-1.3]].flatMap(([z]) => pasangan((s) => kotak(s * 0.69, 1.15, z, 0.07, 0.52, 0.09, 0xffffff)))],
    lain: () => [kotak(0, 1.15, -0.35, 1.38, 0.5, 2.0, KACA), kotak(0, 1.02, 0.78, 1.36, 0.24, 0.5, KACA), kotak(0, 0.36, 0, 1.66, 0.14, 4.06, 0x26292c),
      kotak(0, 0.52, 2.02, 0.5, 0.12, 0.03, 0xe9e9e4), kotak(0, 0.6, -2.02, 0.5, 0.12, 0.03, 0x1a1a1a), ...pasangan((s) => roda(s * 0.72, 1.28, 0.31, 0.2)), ...pasangan((s) => roda(s * 0.72, -1.25, 0.31, 0.2))],
    lampu: () => [...pasangan((s) => lampu(2.01, s * 0.6, 0.72, 0.3, 0.14, DEPAN, 3)), ...pasangan((s) => lampu(-2.01, s * 0.62, 0.78, 0.26, 0.14, BELAKANG, 1.5))],
    sorot: [1.8, 5.2],
  },
  angkot: {
    cat: () => [kotak(0, 0.75, -0.05, 1.58, 0.72, 3.7, 0xffffff), kotak(0, 1.88, -0.3, 1.5, 0.1, 3.0, 0xffffff),
      ...[1.15, 0.35, -0.7, -1.78].flatMap((z) => pasangan((s) => kotak(s * 0.74, 1.46, z, 0.07, 0.76, 0.1, 0xffffff)))],
    lain: () => [kotak(0, 1.46, -0.3, 1.44, 0.7, 2.85, KACA), kotak(0, 0.4, 0, 1.56, 0.12, 3.66, 0x202224), kotak(0, 0.98, -0.05, 1.61, 0.1, 3.66, 0xf0e8d2),
      kotak(0, 2.02, 0.7, 0.8, 0.18, 0.3, 0xf4d13a), ...pasangan((s) => roda(s * 0.7, 1.15, 0.3, 0.2)), ...pasangan((s) => roda(s * 0.7, -1.2, 0.3, 0.2))],
    lampu: () => [...pasangan((s) => lampu(1.82, s * 0.58, 0.78, 0.24, 0.2, DEPAN, 3)), ...pasangan((s) => lampu(-1.92, s * 0.64, 0.8, 0.16, 0.26, BELAKANG, 1.5))],
    sorot: [1.7, 5],
  },
  bajaj: {
    cat: () => [kotak(0, 0.62, -0.45, 1.26, 0.6, 1.5, 0xffffff), kotak(0, 0.7, 0.72, 0.7, 0.7, 0.7, 0xffffff), kotak(0, 0.98, 1.0, 0.62, 0.5, 0.08, 0xffffff)],
    lain: () => [warnai(new THREE.CylinderGeometry(0.68, 0.68, 1.95, 12, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 0.62, 1).translate(0, 1.55, -0.2), 0x1d2a35),
      kotak(0, 1.35, 0.93, 0.95, 0.5, 0.04, 0x9fc0c4), ...pasangan((s) => kotak(s * 0.6, 1.22, 0.7, 0.05, 0.75, 0.05, 0x1d2a35)), ...pasangan((s) => kotak(s * 0.6, 1.22, -1.1, 0.05, 0.75, 0.05, 0x1d2a35)),
      kotak(0, 1.05, -0.75, 1.05, 0.42, 0.14, 0x5a2620), roda(0, 1.05, 0.24, 0.14), ...pasangan((s) => roda(s * 0.55, -0.85, 0.24, 0.15)),
      warnai(new THREE.SphereGeometry(0.115, 9, 7).translate(0, 1.48, 0.28), 0x8a5a3c)],
    jaket: () => [warnai(new THREE.CapsuleGeometry(0.18, 0.3, 3, 8).translate(0, 1.12, 0.25), 0xffffff)],
    lampu: () => [lampu(1.09, 0, 0.82, 0.2, 0.18, DEPAN, 3), ...pasangan((s) => lampu(-1.22, s * 0.5, 0.72, 0.14, 0.14, BELAKANG, 1.5))],
    sorot: [1.2, 3.6],
  },
};
const JANGKAU = 130;

export function buatKendaraanGambar(dunia, petaSorot) {
  const grup = new THREE.Group();
  const c = new THREE.Color(), o = new THREE.Object3D();
  const semua = dunia.lalulintas.semua.filter((v) => v.jenis !== 'bus');
  const jenis = Object.entries(RUPA).map(([nama, r]) => {
    const isi = semua.filter((v) => v.jenis === nama);
    const mesh = {};
    for (const bagian of ['cat', 'lain', 'jaket', 'lampu']) {
      if (!r[bagian]) continue;
      const bahan = bagian === 'lampu' ? new THREE.MeshBasicMaterial({ vertexColors: true })
        : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: bagian === 'jaket' ? 0.55 : bagian === 'cat' ? 0.22 : 0.35, metalness: bagian === 'cat' ? 0.15 : 0.05, envMapIntensity: 1.5 });
      const m = new THREE.InstancedMesh(mergeGeometries(r[bagian]()), bahan, Math.max(1, isi.length));
      m.castShadow = bagian === 'cat' || bagian === 'jaket';
      m.receiveShadow = bagian !== 'lampu';
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      grup.add(m);
      mesh[bagian] = m;
    }
    return { nama, isi, mesh, sorot: r.sorot };
  });
  // Cahaya lampu depan yang jatuh di jalan
  const bSorot = new THREE.MeshBasicMaterial({ map: petaSorot, color: 0xffe0a8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const sorot = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), bSorot, semua.length + 1);
  sorot.frustumCulled = false;
  sorot.layers.set(1);
  grup.add(sorot);

  // `mundur`: detik di belakang langkah logika terakhir, supaya gerak sehalus bus pemain
  function perbarui(pusat, terang, mundur) {
    bSorot.color.set(0xffe0a8).multiplyScalar(0.42 * Math.max(0, terang - 0.25));
    let k = 0;
    const cahaya = (v, w, p) => {
      const s = Math.sin(v.arah), co = Math.cos(v.arah), d = v.sifat.panjang / 2 + p * 0.5;
      o.position.set(v.x + s * d, 0.045, v.z + co * d);
      o.rotation.set(0, v.arah, 0);
      o.scale.set(w * 1.6, 1, p * 1.5);
      o.updateMatrix();
      sorot.setMatrixAt(k++, o.matrix);
    };
    for (const j of jenis) {
      let n = 0;
      for (const v of j.isi) {
        if (Math.abs(v.x - pusat.x) > JANGKAU || Math.abs(v.z - pusat.z) > JANGKAU) continue;
        const goyang = v.kesal > 0 ? Math.sin(v.kesal * 22) * 0.012 : 0;
        const j0 = v.v * mundur;
        o.position.set(v.x - Math.sin(v.arah) * j0, 0, v.z - Math.cos(v.arah) * j0);
        // Motor merebah saat menikung
        o.rotation.set(0, v.arah, j.nama === 'motor' ? Math.max(-0.3, Math.min(0.3, v.belok * v.v * 0.05)) + goyang : goyang);
        o.scale.setScalar(1);
        o.updateMatrix();
        for (const m of Object.values(j.mesh)) m.setMatrixAt(n, o.matrix);
        j.mesh.cat.setColorAt(n, c.set(CAT[j.nama][v.warna % CAT[j.nama].length]));
        j.mesh.jaket?.setColorAt(n, c.set(JAKET[v.warna % JAKET.length]));
        cahaya(v, ...j.sorot);
        n++;
      }
      for (const m of Object.values(j.mesh)) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
    cahaya(dunia.lalulintas.saingan, 2.2, 6);
    sorot.count = k;
    sorot.instanceMatrix.needsUpdate = true;
    sorot.visible = terang > 0.3;
  }
  return { grup, perbarui };
}
