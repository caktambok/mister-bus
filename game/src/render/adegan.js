import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { muatTekstur, buatMenara } from './tekstur.js';
import { buatTanah, buatPantulan } from './tanah.js';
import { buatSuasana, buatHujan, suasanaPada } from './suasana.js';
import { buatKendaraanGambar } from './kendaraan.js';
import { buatBahan, buatKota } from './kota.js';
import { buatModelBus, CAT_SAINGAN } from './modelBus.js';
import { buatHidup } from './hidup.js';
import { buatGarasi, TITIK_GARASI } from './garasi.js';
import { buatPalang } from './palang.js';

// Mutu gambar dari yang terberat. Diturunkan otomatis kalau bingkai terlalu lama.
export const MUTU = {
  tinggi: { piksel: 1.25, pantul: 0.4, bayangan: 2048, bloom: true, lampu: 5, contoh: 4, jarak: 480 },
  sedang: { piksel: 1, pantul: 0.33, bayangan: 1024, bloom: true, lampu: 4, contoh: 2, jarak: 270 },
  rendah: { piksel: 1, pantul: 0, bayangan: 0, bloom: false, lampu: 2, contoh: 0, jarak: 170 },
};
const LAMPU_TITIK = 6;

export async function buatAdegan(kanvas, dunia, mutuAwal, kemajuan) {
  const { k, blok } = dunia;
  const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.autoUpdate = false;
  const tek = await muatTekstur(Math.min(8, renderer.capabilities.getMaxAnisotropy()), kemajuan);

  const adegan = new THREE.Scene();
  const suasana = buatSuasana(renderer, adegan, buatMenara());
  const { tanah, uniform: uTanah } = buatTanah(blok, tek);
  const pantulan = buatPantulan(uTanah);
  const bahan = buatBahan(tek);
  const kota = buatKota(blok, dunia, bahan);
  const bus = buatModelBus(k, tek);
  const saingan = buatModelBus(k, tek, { warna: CAT_SAINGAN, trayek: ['09', 'SI MERAH', 'CEPAT - TEPAT'], saingan: true });
  const hidup = buatHidup(dunia, bus, saingan);
  const kendaraan = buatKendaraanGambar(dunia, bahan.sorot.map);
  const hujan = buatHujan();
  const garasi = buatGarasi(bahan);
  const palang = buatPalang(dunia);
  adegan.add(garasi.grup, palang.grup, tanah, kota.grup, bus.grup, saingan.grup, kendaraan.grup, hidup.grup, hujan.grup);

  // Sedikit lampu titik yang dipindah ke lampu kota terdekat
  const titik = Array.from({ length: LAMPU_TITIK }, () => {
    const l = new THREE.PointLight(0xffffff, 0, 17, 1.7);
    adegan.add(l);
    return { l, milik: null };
  });

  const kamera = new THREE.PerspectiveCamera(55, 1, 0.1, 1600);
  adegan.add(kamera);
  kamera.layers.enable(1);
  suasana.surya.shadow.camera.layers.set(0);
  const kameraSpion = new THREE.PerspectiveCamera(30, 0.565 / 0.15, 0.3, 180);
  const kameraKanan = new THREE.PerspectiveCamera(34, 0.17 / 0.36, 0.2, 180);
  const sasaranKanan = new THREE.WebGLRenderTarget(132, 280, { type: THREE.HalfFloatType, samples: 2 });
  sasaranKanan.texture.wrapS = THREE.RepeatWrapping;
  sasaranKanan.texture.repeat.x = -1;
  bus.kacaKanan.material.map = sasaranKanan.texture;
  const sasaranSpion = new THREE.WebGLRenderTarget(384, 102, { type: THREE.HalfFloatType, samples: 2 });
  sasaranSpion.texture.wrapS = THREE.RepeatWrapping;
  sasaranSpion.texture.repeat.x = -1;
  bus.kacaSpion.material.map = sasaranSpion.texture;

  let nomor = 0, siap = false, mutu = null, namaMutu = '', komposer = null, skalaHalo = 1, jamGambar = 0;
  function ukur() {
    const w = innerWidth, h = innerHeight;
    const p = Math.min(devicePixelRatio, mutu.piksel);
    renderer.setPixelRatio(p);
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
    pantulan.ukur(w * p * mutu.pantul, h * p * mutu.pantul);
    komposer?.setPixelRatio(p);
    komposer?.setSize(w, h);
    skalaHalo = (h * p) / 2 / Math.tan((kamera.fov * Math.PI) / 360);
    kota.uHalo.uSkala.value = skalaHalo;
    hujan.u.uSkala.value = p;
  }
  function aturMutu(nama) {
    namaMutu = nama;
    mutu = MUTU[nama];
    adegan.userData.rapatMin = 1.75 / mutu.jarak;
    const adaBayangan = mutu.bayangan > 0;
    if (renderer.shadowMap.enabled !== adaBayangan) {
      renderer.shadowMap.enabled = adaBayangan;
      adegan.traverse((o) => { if (o.material) [o.material].flat().forEach((m) => { m.needsUpdate = true; }); });
    }
    if (adaBayangan) {
      suasana.surya.shadow.mapSize.setScalar(mutu.bayangan);
      suasana.surya.shadow.map?.dispose();
      suasana.surya.shadow.map = null;
    }
    uTanah.uAda.value = mutu.pantul ? 1 : 0;
    titik.forEach((t, i) => {
      t.l.visible = i < mutu.lampu;
      if (i >= mutu.lampu) { t.milik = null; t.lepas = false; t.l.intensity = 0; }
    });
    komposer?.passes.forEach((p) => p.dispose?.());
    komposer?.dispose();
    komposer = null;
    if (mutu.bloom) {
      komposer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: mutu.contoh }));
      komposer.addPass(new RenderPass(adegan, kamera));
      komposer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 0.95));
      komposer.addPass(new OutputPass());
    }
    suasana.redupkan(mutu.bloom ? 1 : 0.22);
    if (siap) aturAlam(true);
    siap = true;
    ukur();
  }

  // ---- Kamera
  let ayunSaingan = 0, lajuSaingan = 0;
  const kini = { jenis: 'luar', arah: dunia.bus.arah, jarak: 9, toleh: 0, dongak: 0, tolehMau: 0, dongakMau: 0, tinggi: 13 };
  const v = new THREE.Vector3(), q = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  function aturKamera(b, dt) {
    kini.toleh += (kini.tolehMau - kini.toleh) * (1 - Math.exp(-12 * dt));
    kini.dongak += (kini.dongakMau - kini.dongak) * (1 - Math.exp(-12 * dt));
    const kabin = kini.jenis === 'kabin';
    bus.supir.visible = !kabin;
    bus.sandaran.visible = !kabin;
    const fov = kabin ? (kamera.aspect < 1 ? 82 : 64) : (kamera.aspect < 1 ? 72 : 55);
    if (kamera.fov !== fov) { kamera.fov = fov; ukur(); }
    if (kabin) {
      bus.bodi.updateWorldMatrix(true, false);
      v.copy(bus.mata);
      // Kepala sedikit tertinggal saat bus mempercepat, mengerem, dan menikung
      v.z -= Math.max(-0.07, Math.min(0.07, b.aMaju * 0.011));
      v.x += Math.max(-0.06, Math.min(0.06, b.aSamping * 0.009));
      kamera.position.copy(v).applyMatrix4(bus.bodi.matrixWorld);
      // Kepala menahan sebagian goyangan bodi
      eul.set(-(b.anguk * 0.55) - 0.045 + kini.dongak, b.arah + Math.PI + kini.toleh + b.setir * 0.16, -b.miring * 0.6);
      kamera.quaternion.setFromEuler(eul);
      return;
    }
    const mau = b.arah + (b.mundur && b.u < -0.5 ? 0 : 0);
    let beda = mau - kini.arah;
    beda = Math.atan2(Math.sin(beda), Math.cos(beda));
    kini.arah += beda * (1 - Math.exp(-3.4 * dt));
    const a = kini.arah + kini.toleh;
    const s = Math.sin(a), c = Math.cos(a);
    if (kini.jenis === 'atas') {
      // Dari atas, sedikit di belakang bus. Makin kencang makin tinggi, supaya jalan di depan terlihat.
      const tinggi = Math.max(10, Math.min(19, (kamera.aspect < 1 ? 15 : 13) + Math.min(2.5, Math.abs(b.u) * 0.18) - kini.dongak * 12));
      kini.tinggi += (tinggi - kini.tinggi) * (1 - Math.exp(-3 * dt));
      kamera.position.set(b.x - s * 4.5, kini.tinggi, b.z - c * 4.5);
      kamera.lookAt(q.set(b.x + s * 2.6, 0.8, b.z + c * 2.6));
      return;
    }
    const jauh = (kamera.aspect < 1 ? 10.5 : 8.6) + Math.min(2, Math.abs(b.u) * 0.12);
    // Kamera maju kalau terhalang bangunan
    let j = jauh;
    for (let d = 3.5; d <= jauh; d += 0.4) if (blok.padatDi(b.x - s * d, b.z - c * d, 0.2, true)) { j = Math.max(3.4, d - 0.7); break; }
    kini.jarak += (j - kini.jarak) * (1 - Math.exp(-(j < kini.jarak ? 14 : 2.5) * dt));
    const dekat = 1 - Math.min(1, kini.jarak / 8.6);
    kamera.position.set(b.x - s * kini.jarak, Math.max(0.6, 3.55 + dekat * 2 + kini.dongak * -7), b.z - c * kini.jarak);
    kamera.lookAt(q.set(b.x + s * 3.2, 1.75, b.z + c * 3.2));
  }

  const terdekat = [];
  function aturLampu(b, dt) {
    const fx = b.x + Math.sin(b.arah) * 5, fz = b.z + Math.cos(b.arah) * 5;
    terdekat.length = 0;
    for (const l of kota.lampuTitik) {
      const d = (l.x - fx) ** 2 + (l.z - fz) ** 2;
      if (d < 900) terdekat.push([d, l]);
    }
    terdekat.sort((x, y) => x[0] - y[0]);
    const mau = terdekat.slice(0, mutu.lampu).map((x) => x[1]);
    for (const t of titik) if (t.milik && !mau.includes(t.milik)) t.lepas = true;
    for (const l of mau) {
      if (titik.some((t) => t.milik === l && !t.lepas)) continue;
      const kosong = titik.find((t, i) => i < mutu.lampu && !t.milik);
      if (kosong) {
        kosong.milik = l;
        kosong.l.position.set(l.x, l.y, l.z);
        kosong.l.color.set(l.warna);
        kosong.l.intensity = 0;
      }
    }
    for (const t of titik) {
      const target = t.milik && !t.lepas ? t.milik.kuat * 11 * suasana.kini.lampu : 0;
      t.l.intensity += (target - t.l.intensity) * (1 - Math.exp(-7 * dt));
      if (t.lepas && t.l.intensity < 0.3) { t.milik = null; t.lepas = false; t.l.intensity = 0; }
    }
  }

  let lampuNyala = true, jedaAlam = 0, jedaEnv = 0, jamEnv = null;
  const putih = new THREE.Color(0xffffff);
  function aturAlam(segarkan) {
    const { jam, hujan: h, basah } = dunia.alam;
    const w = suasanaPada(jam, h);
    suasana.atur(w, segarkan);
    kota.uHalo.uKuat.value = (0.25 + w.lampu * 0.65) * (0.45 + 0.55 * h);
    bahan.sorot.color.setScalar(w.lampu);
    bahan.papan.color.setScalar(w.papan);
    bahan.toko.color.setScalar(0.55 + w.papan * 0.4);
    hujan.u.uWarna.value.set(w.kabut).lerp(putih, 0.45);
    hujan.atur(h);
    for (const u of [bus.uKaca, saingan.uKaca]) {
      u.uWarna.value.set(w.kabut);
      u.uTerang.value.set(w.tengah).lerp(putih, 0.5);
    }
    bus.lampuDalam.intensity = w.ruang;
    uTanah.uBasah.value = basah;
    uTanah.uHujan.value = h;
  }
  aturMutu(mutuAwal);
  aturAlam(true);
  addEventListener('resize', ukur);

  // ---- Pangkalan: bus dipajang di garasi, kamera berputar mengelilinginya
  let diGarasi = false, digeser = false, tinggiGarasi = 2.3, sudutGarasi = 0, lebarPanel = 0, tinggiPanel = 0;
  const luarRuang = [tanah, kota.grup, saingan.grup, kendaraan.grup, hidup.grup, palang.grup, suasana.menara];
  function masukGarasi(ya) {
    diGarasi = ya;
    garasi.grup.visible = ya;
    for (const o of luarRuang) o.visible = !ya;
    for (const t of titik) { t.milik = null; t.lepas = false; t.l.intensity = 0; }
    suasana.surya.visible = !ya;
    kini.toleh = kini.tolehMau = kini.dongak = kini.dongakMau = 0;
    digeser = false;
    tinggiGarasi = 2.3;
    if (ya) sudutGarasi = TITIK_GARASI.arah + 0.75;
    else {
      kamera.clearViewOffset();
      kini.arah = dunia.bus.arah;
      aturAlam(true);
    }
    ukur();
  }
  function gambarGarasi(dt) {
    const { x, z, arah } = TITIK_GARASI;
    const b = { ...dunia.bus, x, z, arah, u: 0, w: 0, r: 0, setir: 0.35, naik: 0, anguk: 0, miring: 0, aMaju: 0, aSamping: 0, gas: 0, rem: 0, remTangan: false };
    bus.perbarui(b, jamGambar, dt, 0);
    aturLampuBus();
    bus.kacaDepan.visible = false;
    bus.supir.visible = false;
    bus.sandaran.visible = true;
    hujan.grup.visible = false;
    suasana.pakai({ hemi: 1.5, paparan: 1.05, langit: 0xcfd6de, tanah: 0x7a6a58 });
    garasi.lampu.forEach((p, i) => {
      const t = titik[i];
      if (!t.l.visible) return;
      t.l.position.set(...p);
      t.l.color.set(0xffe2b8);
      t.l.intensity = 19 * (4 / Math.min(4, mutu.lampu));
    });
    if (!digeser) sudutGarasi += dt * 0.13;
    // Bidang pandang dihitung dari ruang yang tidak tertutup panel, supaya bus selalu muat
    const jauh = 8.6, tinggi = tinggiGarasi;
    const fokus = Math.min((innerWidth - lebarPanel) / 2 / Math.tan(0.56), (innerHeight - tinggiPanel) / 2 / Math.tan(0.31));
    kamera.fov = Math.min(105, (Math.atan(innerHeight / 2 / fokus) * 360) / Math.PI);
    kamera.position.set(x + Math.sin(sudutGarasi) * jauh, tinggi, z + Math.cos(sudutGarasi) * jauh);
    kamera.lookAt(q.set(x, 1.35, z));
    // Geser gambar supaya bus tidak tertutup panel
    kamera.setViewOffset(innerWidth, innerHeight, -lebarPanel / 2, tinggiPanel / 2, innerWidth, innerHeight);
    suasana.kubah.position.copy(kamera.position);
    uTanah.uAda.value = 0;
    renderer.info.autoReset = false;
    renderer.info.reset();
    if (komposer) komposer.render(dt);
    else renderer.render(adegan, kamera);
    bus.kacaDepan.visible = true;
  }
  function aturLampuBus() {
    // sorot[0] di kanan, sorot[1] di kiri; lampu yang pecah tetap gelap
    [dunia.usaha.kondisi.lampuKanan, dunia.usaha.kondisi.lampuKiri].forEach((c, i) => {
      const nyala = lampuNyala && c > 0.5;
      bus.sorot[i].intensity = nyala ? 36 * (0.45 + suasana.kini.lampu) : 0;
      bus.lampuDepan[i].color.set(nyala ? 0xfff0cc : 0x3a3d3f).multiplyScalar(nyala ? 3 : 1);
    });
  }
  function aturBus() {
    const { usaha: u } = dunia, g = {};
    for (const n in u.gaya) g[n] = k.usaha.gaya[n].find((o) => o.id === u.gaya[n]);
    bus.aturGaya(g, u.kondisi);
  }
  aturBus();

  function gambar(gerak, dt, mundur = 0) {
    if (diGarasi) {
      jamGambar += dt;
      return gambarGarasi(dt);
    }
    const b = { ...dunia.bus, ...gerak };
    jamGambar += dt;
    const w = jamGambar;
    nomor++;
    bus.perbarui(b, w, dt, dunia.alam.hujan);
    // Alam berubah pelan: warna beberapa kali per detik, pantulan langit tiap beberapa detik
    const lompat = jamEnv !== null && Math.abs(dunia.alam.jam - jamEnv) > 0.6;
    if ((jedaAlam -= dt) <= 0 || lompat) {
      jedaAlam = 0.2;
      const segar = (jedaEnv -= 0.2) <= 0 || lompat;
      if (segar) { jedaEnv = 7; jamEnv = dunia.alam.jam; }
      aturAlam(segar);
    }
    const r = dunia.lalulintas.saingan;
    saingan.grup.visible = Math.hypot(r.x - b.x, r.z - b.z) < 170;
    // Mengangguk menurut percepatan sebenarnya
    if (dt > 0) ayunSaingan += (Math.max(-0.05, Math.min(0.03, ((r.v - lajuSaingan) / dt) * 0.006)) - ayunSaingan) * Math.min(1, dt * 5);
    lajuSaingan = r.v;
    saingan.dalam.visible = Math.hypot(r.x - b.x, r.z - b.z) < 45;
    if (saingan.grup.visible) {
      saingan.perbarui({ x: r.x - Math.sin(r.arah) * r.v * mundur, z: r.z - Math.cos(r.arah) * r.v * mundur, arah: r.arah, u: r.v, setir: Math.max(-0.7, Math.min(0.7, -r.belok * 0.8)), naik: 0, anguk: -ayunSaingan, miring: -r.belok * r.v * 0.012, aMaju: 0, aSamping: 0, gas: 0.3, rem: r.rem ? 1 : 0, remTangan: false, putaran: 0.4, gigi: 2, mundur: false }, w, dt, dunia.alam.hujan);
      saingan.bodi.updateWorldMatrix(true, false);
    }
    kendaraan.perbarui(b, suasana.kini.lampu, mundur);
    palang.perbarui(dt, b);
    aturLampuBus();
    aturKamera(b, dt);
    bus.bodi.updateWorldMatrix(true, false);
    hidup.perbarui(dt, b);
    aturLampu(b, dt);
    suasana.ikuti(kamera, b.x + Math.sin(b.arah) * 14, b.z + Math.cos(b.arah) * 14, w);
    uTanah.uWaktu.value = w;
    hujan.u.uWaktu.value = w;
    hujan.u.uKamera.value.copy(kamera.position);
    hujan.u.uGerak.value.set(Math.sin(b.arah) * b.u, 0, Math.cos(b.arah) * b.u);
    bus.grup.updateMatrixWorld();
    hujan.u.uBus.value.copy(bus.grup.matrixWorld).invert();

    renderer.info.autoReset = false;
    renderer.info.reset();
    // Petak kota yang jauh tertutup kabut; di pantulan cukup yang dekat
    const jauh = 1.75 / suasana.kini.rapat;
    const pilihPetak = (batas) => {
      for (const m of kota.petak) {
        const s = m.geometry.boundingSphere;
        m.visible = Math.hypot(s.center.x - b.x, s.center.z - b.z) - s.radius < batas;
      }
      // Papan nama dan gapura kecil: tidak terbaca dari jauh
      const papan = Math.min(batas, 150);
      for (const m of kota.papan) m.visible = Math.hypot(m.position.x - b.x, m.position.z - b.z) < papan;
    };
    renderer.shadowMap.needsUpdate = nomor % 2 === 0 || dt === 0;
    // Jalan kering tidak memantul, jadi tidak perlu menggambar dunia dua kali
    const pantul = mutu.pantul && dunia.alam.basah > 0.02;
    uTanah.uAda.value = pantul ? 1 : 0;
    if (pantul) {
      pilihPetak(95);
      kota.uHalo.uSkala.value = skalaHalo * mutu.pantul;
      pantulan.gambar(renderer, adegan, kamera, [tanah, hujan.grup, bus.dalam, bus.kacaDepan, saingan.dalam, saingan.kacaDepan]);
    }
    kota.uHalo.uSkala.value = skalaHalo;
    pilihPetak(jauh);
    if (kini.jenis === 'kabin') {
      const kanan = nomor % 2;
      kameraKanan.position.set(-1.36, 1.88, 3.6).applyMatrix4(bus.bodi.matrixWorld);
      kameraKanan.rotation.set(-0.09, b.arah + 0.09, 0, 'YXZ');
      kameraSpion.position.set(bus.spion.position.x, bus.spion.position.y, bus.spion.position.z - 0.05).applyMatrix4(bus.bodi.matrixWorld);
      kameraSpion.rotation.set(-0.1, b.arah - 0.06, 0, 'YXZ');
      const kam = kanan ? kameraKanan : kameraSpion;
      kota.uHalo.uSkala.value = (kanan ? 280 : 102) / 2 / Math.tan((kam.fov * Math.PI) / 360);
      uTanah.uAda.value = 0; // pantulan milik kamera utama tidak berlaku di spion
      const tampak = [hujan.grup.visible, bus.kacaDepan.visible];
      hujan.grup.visible = bus.kacaDepan.visible = false;
      renderer.setRenderTarget(kanan ? sasaranKanan : sasaranSpion);
      renderer.clear();
      renderer.render(adegan, kam);
      kota.uHalo.uSkala.value = skalaHalo;
      uTanah.uAda.value = pantul ? 1 : 0;
      renderer.setRenderTarget(null);
      [hujan.grup.visible, bus.kacaDepan.visible] = tampak;
    }
    if (komposer) komposer.render(dt);
    else renderer.render(adegan, kamera);
  }

  return {
    gambar, kini, info: renderer.info, kamera, kota,
    // Titik dunia -> piksel layar, atau null bila di belakang kamera
    keLayar(x, y, z) {
      v.set(x, y, z).applyMatrix4(kamera.matrixWorldInverse);
      if (v.z > -1) return null;
      v.applyMatrix4(kamera.projectionMatrix);
      return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight];
    },
    masukGarasi, aturBus,
    aturPanel(w, h) { lebarPanel = w; tinggiPanel = h; },
    ambilMutu: () => namaMutu, aturMutu,
    gantiKamera() { kini.jenis = { luar: 'atas', atas: 'kabin', kabin: 'luar' }[kini.jenis]; kini.tolehMau = kini.dongakMau = 0; return kini.jenis; },
    gantiLampu() { lampuNyala = !lampuNyala; return lampuNyala; },
    tolehkan(dx, dy) {
      if (diGarasi) {
        digeser = true;
        sudutGarasi -= dx * 0.007;
        tinggiGarasi = Math.max(0.7, Math.min(4.3, tinggiGarasi + dy * 0.012));
        return;
      }
      kini.tolehMau -= dx * 0.005;
      const m = kini.jenis === 'kabin';
      kini.tolehMau = m ? Math.max(-2.6, Math.min(2.6, kini.tolehMau)) : kini.tolehMau;
      kini.dongakMau = Math.max(-0.45, Math.min(m ? 0.5 : 0.35, kini.dongakMau - dy * 0.003));
    },
    luruskan() {
      if (diGarasi) { digeser = false; return; }
      kini.tolehMau = Math.atan2(Math.sin(kini.tolehMau), Math.cos(kini.tolehMau)); kini.toleh = Math.atan2(Math.sin(kini.toleh), Math.cos(kini.toleh)); kini.tolehMau = kini.dongakMau = 0; },
  };
}
