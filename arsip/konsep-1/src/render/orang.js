import * as THREE from 'three';
import { PALET } from './palet.js';

const MAKS = 96;
const SUDUT_PER_CONDONG = 0.09; // radian per m/s2 ayunan
const LAMA_LOMPAT = 0.42;
const LAMA_PERGI = 2.2;

// Semua orang (di halte, di bus, dan yang baru turun) digambar dari tiga mesh bersama.
export function buatOrang(adegan, bus, rute, k) {
  const material = () => new THREE.MeshLambertMaterial();
  const badan = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.25, 0.62, 3, 8).translate(0, 0.56, 0), material(), MAKS);
  const kepala = new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 10, 8).translate(0, 1.32, 0), material(), MAKS);
  const rambut = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.235, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5).translate(0, 1.35, -0.02), material(), MAKS,
  );
  const semua = [badan, kepala, rambut];
  for (const m of semua) {
    m.frustumCulled = false;
    m.castShadow = true;
    for (let i = 0; i < MAKS; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    adegan.add(m);
  }

  const rupa = new Map(); // id penumpang -> keadaan gambar
  const pergi = []; // yang baru turun
  const o = new THREE.Object3D();
  const mat = new THREE.Matrix4();
  const warna = new THREE.Color();
  const merah = new THREE.Color(PALET.oleng);
  const v = new THREE.Vector3();
  const sela = {};
  let n = 0;

  function rupaDari(p) {
    let r = rupa.get(p.id);
    if (!r) {
      const pilih = (d, x) => new THREE.Color(d[(p.id * x + (p.id >> 2)) % d.length]);
      r = {
        baju: pilih(PALET.baju, 5), kulit: pilih(PALET.kulit, 3), rambut: pilih(PALET.rambut, 7),
        tinggi: 0.92 + ((p.id * 37) % 17) / 100,
        antre: null, lompat: null, merah: 0,
      };
      rupa.set(p.id, r);
    }
    return r;
  }

  function gambar(r, matriks) {
    if (n >= MAKS) return;
    for (const m of semua) m.setMatrixAt(n, matriks);
    badan.setColorAt(n, r.baju);
    kepala.setColorAt(n, warna.copy(r.kulit).lerp(merah, r.merah));
    rambut.setColorAt(n, r.rambut);
    n++;
  }

  // Titik berdiri di dalam bus (ruang bodi)
  function tempatBus(t, hasil) {
    const baris = Math.floor(t / 3);
    return hasil.set((t % 3 - 1) * 0.68, bus.lantai, 1.9 - baris * 1.5 + (t % 3 === 1 ? -0.45 : 0));
  }

  function tempatAntre(halte, i, hasil) {
    const p = rute.posisi(halte.s + 3.1 - i * 0.85, k.jalan.setengahLebar + 0.75 + (i % 2) * 0.55, sela);
    return hasil.set(p.x, 0.18, p.z);
  }

  function kejadian(e, hari) {
    if (e.jenis === 'naik') {
      const r = rupaDari(e.penumpang);
      r.lompat = { t: 0, dari: r.antre?.clone() ?? tempatAntre(hari.halte[e.halte], 0, new THREE.Vector3()) };
    } else if (e.jenis === 'turun') {
      const r = rupaDari(e.penumpang);
      const h = hari.halte[e.halte];
      const arah = e.penumpang.id % 2 ? 1 : -1;
      const p = rute.posisi(h.s + 3.1, k.jalan.setengahLebar + 1.7);
      const dari = bus.bodi.localToWorld(tempatBus(e.penumpang.tempat, new THREE.Vector3()));
      r.merah = 0;
      pergi.push({ r, t: 0, dari, ke: new THREE.Vector3(p.x, 0.18, p.z), arah: p.arah + (arah > 0 ? 0 : Math.PI) });
    }
  }

  function perbarui(hari, dt) {
    n = 0;
    const waktu = performance.now() / 1000;
    const ikut = 1 - Math.exp(-6 * dt);

    for (const h of hari.halte) {
      if (Math.abs(h.s - hari.bus.s) > 190) continue;
      h.menunggu.forEach((p, i) => {
        const r = rupaDari(p);
        tempatAntre(h, i, v);
        if (r.antre) r.antre.lerp(v, ikut);
        else r.antre = v.clone();
        o.position.copy(r.antre);
        o.position.y += h.status === 'terlewat' ? 0 : Math.max(0, Math.sin(waktu * 3 + p.id)) * 0.05;
        o.rotation.set(0, rute.titik(h.s, sela).arah - Math.PI / 2 - 0.5, 0);
        o.scale.setScalar(r.tinggi);
        o.updateMatrix();
        gambar(r, o.matrix);
      });
    }

    bus.grup.updateMatrixWorld();
    for (const p of hari.naik) {
      const r = rupaDari(p);
      r.merah += ((p.oleng ? 0.85 : 0) - r.merah) * (1 - Math.exp(-(p.oleng ? 20 : 3) * dt));
      const jepit = (x) => Math.max(-0.8, Math.min(0.8, x * SUDUT_PER_CONDONG));
      o.position.copy(tempatBus(p.tempat, v));
      o.rotation.set(jepit(p.condongDepan), 0, -jepit(p.condongKiri));
      o.scale.setScalar(r.tinggi);
      o.updateMatrix();
      mat.multiplyMatrices(bus.bodi.matrixWorld, o.matrix);
      if (r.lompat) {
        r.lompat.t += dt / LAMA_LOMPAT;
        const t = Math.min(1, r.lompat.t);
        v.setFromMatrixPosition(mat);
        v.lerpVectors(r.lompat.dari, v, t);
        v.y += Math.sin(t * Math.PI) * 0.7;
        mat.setPosition(v);
        if (t >= 1) r.lompat = null;
      }
      gambar(r, mat);
    }

    for (let i = pergi.length - 1; i >= 0; i--) {
      const g = pergi[i];
      g.t += dt;
      if (g.t > LAMA_LOMPAT + LAMA_PERGI) {
        pergi.splice(i, 1);
        continue;
      }
      const t = Math.min(1, g.t / LAMA_LOMPAT);
      const jalan = Math.max(0, g.t - LAMA_LOMPAT);
      o.position.lerpVectors(g.dari, g.ke, t);
      o.position.x += Math.sin(g.arah) * jalan * 1.7;
      o.position.z += Math.cos(g.arah) * jalan * 1.7;
      o.position.y += Math.sin(t * Math.PI) * 0.7 + Math.abs(Math.sin(jalan * 9)) * 0.06;
      o.rotation.set(0, g.arah, 0);
      o.scale.setScalar(g.r.tinggi * Math.min(1, (LAMA_LOMPAT + LAMA_PERGI - g.t) * 3));
      o.updateMatrix();
      gambar(g.r, o.matrix);
    }

    for (const m of semua) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
  }

  function bersihkan() {
    rupa.clear();
    pergi.length = 0;
  }

  return { perbarui, kejadian, bersihkan };
}
