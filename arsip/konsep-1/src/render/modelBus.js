import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALET } from './palet.js';

const LANTAI = 0.8;
const LIS = 1.6;
const ATAP = 2.95;

// Bus menghadap +z; pintu di sisi kiri (+x). `bodi` ikut miring, roda tidak.
export function buatModelBus(k) {
  const P = k.bus.panjang;
  const L = k.bus.lebar;
  const bus = new THREE.Group();
  const bodi = new THREE.Group();
  bus.add(bodi);

  const cat = new THREE.MeshLambertMaterial({ color: PALET.busBodi });
  const krem = new THREE.MeshLambertMaterial({ color: PALET.busGaris });
  const gelap = new THREE.MeshLambertMaterial({ color: 0x2b3036 });
  const lantai = new THREE.MeshLambertMaterial({ color: PALET.busLantai });
  const kuning = new THREE.MeshLambertMaterial({ color: PALET.zonaHalte });
  const kaca = new THREE.MeshLambertMaterial({ color: 0xcdeef5, transparent: true, opacity: 0.22, depthWrite: false });
  const atapBening = new THREE.MeshLambertMaterial({ color: PALET.busGaris, transparent: true, opacity: 0.2, depthWrite: false });

  function balok(material, x, y, z, sx, sy, sz, bayangan = true, sudut = 0) {
    const g = sudut ? new RoundedBoxGeometry(sx, sy, sz, 2, sudut) : new THREE.BoxGeometry(sx, sy, sz);
    const m = new THREE.Mesh(g, material);
    m.position.set(x, y, z);
    m.castShadow = bayangan;
    m.receiveShadow = bayangan;
    bodi.add(m);
    return m;
  }

  const tinggiDinding = LIS - 0.45;
  const yDinding = 0.45 + tinggiDinding / 2;
  balok(lantai, 0, LANTAI - 0.06, 0, L - 0.1, 0.12, P - 0.2);
  balok(gelap, 0, 0.5, 0, L - 0.25, 0.4, P - 0.5);
  balok(cat, -L / 2 + 0.06, yDinding, 0, 0.12, tinggiDinding, P - 0.2);
  // Sisi kiri terpotong pintu di z 2.55..3.75
  balok(cat, L / 2 - 0.06, yDinding, (2.55 - P / 2) / 2 + 0.05, 0.12, tinggiDinding, 2.55 + P / 2 - 0.1);
  balok(cat, L / 2 - 0.06, yDinding, (3.75 + P / 2) / 2 - 0.05, 0.12, tinggiDinding, P / 2 - 3.75 - 0.1);
  balok(cat, 0, yDinding, P / 2 - 0.12, L, tinggiDinding, 0.26, true, 0.1);
  balok(cat, 0, yDinding, -P / 2 + 0.12, L, tinggiDinding, 0.26, true, 0.1);
  // Garis krem
  balok(krem, -L / 2 - 0.005, 1.2, 0, 0.03, 0.22, P - 0.3, false);
  balok(krem, L / 2 + 0.005, 1.2, -1, 0.03, 0.22, 6.9, false);
  balok(krem, 0, 1.2, -P / 2 - 0.02, L - 0.2, 0.22, 0.04, false);

  // Tiang jendela dan rangka atap
  for (const x of [-L / 2 + 0.06, L / 2 - 0.06]) {
    for (const z of [-P / 2 + 0.12, -2.2, 0.2, 2.5, P / 2 - 0.12]) balok(cat, x, (LIS + ATAP) / 2, z, 0.12, ATAP - LIS, 0.14);
    balok(cat, x, ATAP, 0, 0.16, 0.14, P - 0.1);
  }
  for (const z of [-P / 2 + 0.1, P / 2 - 0.1]) balok(cat, 0, ATAP, z, L, 0.14, 0.18);
  balok(kaca, -L / 2 + 0.06, (LIS + ATAP) / 2, 0, 0.03, ATAP - LIS, P - 0.3, false);
  balok(kaca, L / 2 - 0.06, (LIS + ATAP) / 2, -1, 0.03, ATAP - LIS, 6.9, false);
  balok(kaca, 0, (LIS + ATAP) / 2, P / 2 - 0.1, L - 0.2, ATAP - LIS, 0.03, false);
  balok(kaca, 0, (LIS + ATAP) / 2, -P / 2 + 0.1, L - 0.2, ATAP - LIS, 0.03, false);
  const atap = balok(atapBening, 0, ATAP + 0.05, 0, L - 0.05, 0.06, P - 0.15, false);
  atap.castShadow = true;

  // Pegangan tangan
  for (const x of [-0.42, 0.42]) balok(kuning, x, 2.75, -0.4, 0.05, 0.05, P - 2, false);
  for (const z of [-3.4, -1, 1.6]) balok(kuning, 0, (LANTAI + 2.75) / 2, z, 0.05, 2.75 - LANTAI, 0.05, false);
  // Kursi dan setir supir di kanan depan
  balok(gelap, -0.6, 1.1, 3.35, 0.6, 0.6, 0.6);
  balok(gelap, -0.6, 1.55, 3.05, 0.6, 0.7, 0.12);

  // Pintu geser
  const pintu = new THREE.Group();
  const daun = new THREE.Mesh(new THREE.BoxGeometry(0.08, tinggiDinding, 1.18), krem);
  daun.position.y = yDinding;
  const kacaPintu = new THREE.Mesh(new THREE.BoxGeometry(0.04, ATAP - LIS - 0.1, 1.18), kaca);
  kacaPintu.position.y = (LIS + ATAP) / 2;
  pintu.add(daun, kacaPintu);
  pintu.position.set(L / 2 - 0.02, 0, 3.15);
  bodi.add(pintu);

  // Lampu
  const lampuDepan = new THREE.MeshBasicMaterial({ color: 0xfff6cf });
  const lampuRem = new THREE.MeshBasicMaterial({ color: 0x8e1f16 });
  for (const x of [-0.85, 0.85]) {
    balok(lampuDepan, x, 0.85, P / 2 + 0.02, 0.36, 0.24, 0.06, false);
    balok(lampuRem, x, 0.88, -P / 2 - 0.02, 0.42, 0.24, 0.06, false);
  }

  // Roda
  const roda = [];
  const ban = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 14).rotateZ(Math.PI / 2);
  const velg = new THREE.CylinderGeometry(0.26, 0.26, 0.36, 6).rotateZ(Math.PI / 2);
  for (const [x, z] of [[-1, 2.05], [1, 2.05], [-1, -2.6], [1, -2.6]]) {
    const poros = new THREE.Group();
    const putar = new THREE.Group();
    const b = new THREE.Mesh(ban, gelap);
    b.castShadow = true;
    putar.add(b, new THREE.Mesh(velg, krem));
    poros.add(putar);
    poros.position.set(x * (L / 2 - 0.12), 0.48, z);
    bus.add(poros);
    roda.push({ poros, putar, depan: z > 0 });
  }

  let anguk = 0;
  let miring = 0;
  let buka = 0;
  return {
    grup: bus,
    bodi,
    lantai: LANTAI,
    perbarui(b, pintuBuka, dt) {
      const halus = 1 - Math.exp(-7 * dt);
      anguk += (b.aMaju * -0.0075 - anguk) * halus;
      miring += (b.aSamping * 0.011 - miring) * halus;
      const getar = b.gesek ? Math.min(1, b.v / 10) * 0.02 : 0;
      bodi.rotation.set(anguk, 0, miring + (Math.random() - 0.5) * getar);
      buka += ((pintuBuka ? 1 : 0) - buka) * (1 - Math.exp(-12 * dt));
      pintu.position.set(L / 2 - 0.02 + buka * 0.12, 0, 3.15 - buka * 1.15);
      const sudutSetir = Math.max(-0.55, Math.min(0.55, Math.atan(b.setir * 5.5)));
      for (const r of roda) {
        r.putar.rotation.x += (b.v * dt) / 0.48;
        if (r.depan) r.poros.rotation.y = sudutSetir;
      }
      lampuRem.color.setHex(b.rem > 0.05 || pintuBuka ? 0xff4b36 : 0x8e1f16);
    },
  };
}
