import * as THREE from 'three';
import { PALET } from './palet.js';
import { buatDunia } from './dunia.js';
import { buatModelBus } from './modelBus.js';
import { buatOrang } from './orang.js';

const JANGKAUAN_BAYANGAN = 42;
const UKURAN_BAYANGAN = 2048;
const ARAH_MATAHARI = new THREE.Vector3(-0.55, 1, -0.4).normalize();

export function buatAdegan(kanvas, rute, k) {
  const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sentuh = matchMedia('(pointer: coarse)').matches;

  const adegan = new THREE.Scene();
  adegan.fog = new THREE.Fog(PALET.langitBawah, 110, 330);
  const kamera = new THREE.PerspectiveCamera(52, 1, 0.5, 1200);

  adegan.add(new THREE.HemisphereLight(0xe6f4ff, 0xa9b581, 2.1));
  const matahari = new THREE.DirectionalLight(0xfff0d2, 2.5);
  matahari.castShadow = true;
  matahari.shadow.mapSize.setScalar(sentuh ? UKURAN_BAYANGAN / 2 : UKURAN_BAYANGAN);
  Object.assign(matahari.shadow.camera, {
    left: -JANGKAUAN_BAYANGAN, right: JANGKAUAN_BAYANGAN,
    top: JANGKAUAN_BAYANGAN, bottom: -JANGKAUAN_BAYANGAN, near: 1, far: 160,
  });
  matahari.shadow.normalBias = 0.05;
  adegan.add(matahari, matahari.target);

  const { langit } = buatDunia(adegan, rute, k);
  const bus = buatModelBus(k);
  adegan.add(bus.grup);
  const orang = buatOrang(adegan, bus, rute, k);

  // Penanda melayang di atas halte berikutnya
  const penanda = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, 1.3, 4).rotateX(Math.PI),
    new THREE.MeshLambertMaterial({ color: PALET.zonaHalte, emissive: 0x8a5a00, flatShading: true }),
  );
  adegan.add(penanda);

  const pose = {};
  const sela = {};
  const pandang = new THREE.Vector3();
  let arahKamera = null;
  let tegak = false;

  function ukur() {
    const w = innerWidth;
    const h = innerHeight;
    tegak = w < h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, sentuh ? 1.5 : 2));
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.fov = tegak ? 68 : 52;
    kamera.updateProjectionMatrix();
  }
  addEventListener('resize', ukur);
  ukur();

  // Bayangan digeser per texel supaya tepinya tidak bergetar saat bus bergerak
  const kananCahaya = new THREE.Vector3(0, 1, 0).cross(ARAH_MATAHARI).normalize();
  const atasCahaya = ARAH_MATAHARI.clone().cross(kananCahaya);
  function arahkanMatahari(x, z) {
    const texel = (2 * JANGKAUAN_BAYANGAN) / matahari.shadow.mapSize.x;
    const t = matahari.target.position.set(x, 0, z);
    const a = t.dot(kananCahaya);
    const b = t.dot(atasCahaya);
    t.addScaledVector(kananCahaya, Math.round(a / texel) * texel - a);
    t.addScaledVector(atasCahaya, Math.round(b / texel) * texel - b);
    matahari.position.copy(t).addScaledVector(ARAH_MATAHARI, 80);
  }

  // `gerak` = { s, d, psi } yang sudah dihaluskan di antara dua langkah logika
  function gambar(hari, gerak, dt) {
    const b = hari.bus;
    rute.posisi(gerak.s, gerak.d, pose);
    const arah = pose.arah + gerak.psi;
    bus.grup.position.set(pose.x, 0, pose.z);
    bus.grup.rotation.y = arah;
    bus.perbarui(b, hari.fase === 'layan' && !hari.layanan.menutup, dt);
    orang.perbarui(hari, dt);

    const h = hari.halte[hari.berikut];
    penanda.visible = hari.fase === 'jalan';
    if (penanda.visible) {
      rute.posisi(h.s, k.jalan.setengahLebar - 1.3, sela);
      const t = performance.now() / 1000;
      penanda.position.set(sela.x, 5.2 + Math.sin(t * 3) * 0.25, sela.z);
      penanda.rotation.y = t * 1.5;
    }

    // Kamera mengikuti arah jalan di depan, bukan setiap goyangan setir
    const tujuan = rute.titik(gerak.s + 5, sela).arah + gerak.psi * 0.35;
    arahKamera = arahKamera === null ? tujuan : arahKamera + (tujuan - arahKamera) * (1 - Math.exp(-4.5 * dt));
    const jauh = tegak ? 15 : 12.5;
    const tinggi = tegak ? 9.6 : 7.6;
    const depan = tegak ? 2 : innerHeight < 480 ? 2.5 : 4; // layar pendek: bus dinaikkan dari balik dasbor
    kamera.position.set(pose.x - Math.sin(arahKamera) * jauh, tinggi, pose.z - Math.cos(arahKamera) * jauh);
    pandang.set(pose.x + Math.sin(arahKamera) * depan, 1, pose.z + Math.cos(arahKamera) * depan);
    kamera.lookAt(pandang);
    langit.position.set(kamera.position.x, 0, kamera.position.z);
    arahkanMatahari(pose.x + Math.sin(arahKamera) * 14, pose.z + Math.cos(arahKamera) * 14);
    renderer.render(adegan, kamera);
  }

  return {
    gambar,
    kejadian: orang.kejadian,
    mulaiUlang() {
      arahKamera = null;
      orang.bersihkan();
    },
    info: renderer.info,
  };
}
