import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buatTrayek, buatStiker } from './tekstur.js';


// Bus tua: +z depan, +x kiri. Supir di kanan (-x). Lantai 0,72 m.
export const CAT_PEMAIN = { bawah: 0x4fb3a5, atas: 0xf6ecd0, garis: 0xd2452d };
export const CAT_SAINGAN = { bawah: 0xc4281c, atas: 0xd9463a, garis: 0xffd23b };

// `saingan`: tanpa lampu sorot dan lampu ruang, karena tiap lampu membebani seluruh adegan
export function buatModelBus(k, tek, { warna = CAT_PEMAIN, trayek: isiTrayek = [], saingan = false } = {}) {
  const { panjang: P, lebar: L, tinggi: T } = k.bus;
  const bus = new THREE.Group(), bodi = new THREE.Group(), luar = new THREE.Group(), dalam = new THREE.Group();
  bus.add(bodi);
  bodi.add(luar, dalam);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });
  const karat = tek.karat.clone();
  karat.repeat.set(0.5, 0.5);
  // Peta karat dipakai sebagai kekasaran dan noda halus, bukan motif penuh
  const uKarat = { value: 1 };
  const cat = (w) => {
    const b = std({ color: w, roughness: 0.38, metalness: 0.15, envMapIntensity: 1.5 });
    b.onBeforeCompile = (s) => {
      s.uniforms.tKarat = { value: karat };
      s.uniforms.uKarat = uKarat;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform sampler2D tKarat; uniform float uKarat;')
        .replace('#include <map_fragment>', `
          vec2 q = vec2(vL.z + vL.x, vL.y) * .42;
          vec3 kr = texture2D(tKarat, q).rgb;
          float noda = (1. - smoothstep(.1, .34, dot(kr, vec3(.4))));
          float bawah = (1. - smoothstep(.45, 1., vL.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, kr * vec3(.62, .45, .36), clamp(noda * .62 * uKarat + bawah * .3 * uKarat, 0., .9));
          diffuseColor.rgb *= .86 + .2 * texture2D(tKarat, q * .31).g;`);
    };
    return b;
  };
  const M = {
    toska: cat(warna.bawah), krem: cat(warna.atas), merah: cat(warna.garis),
    hitam: std({ color: 0x1c1d1f, roughness: 0.7 }), karet: std({ color: 0x141414, roughness: 0.9 }),
    krom: std({ color: 0xb9bdbe, roughness: 0.25, metalness: 0.85 }),
    interior: std({ color: 0xc9c1a8, roughness: 0.8 }), lantai: std({ color: 0x55534d, roughness: 0.75 }),
    kursi: std({ color: 0x7a2f28, roughness: 0.55 }), dasbor: std({ color: 0x2c2a28, roughness: 0.65 }),
    kaca: std({ color: 0x9fc0c4, roughness: 0.06, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 2 }),
    lampuKiri: new THREE.MeshBasicMaterial(), lampuKanan: new THREE.MeshBasicMaterial(),
    lampuRem: new THREE.MeshBasicMaterial({ color: 0x7a140c }), sein: new THREE.MeshBasicMaterial({ color: 0x8a4a10 }),
    neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff1d6).multiplyScalar(1.5) }),
  };
  function kotak(induk, m, x, y, z, sx, sy, sz, r = 0) {
    const g = r ? new RoundedBoxGeometry(sx, sy, sz, 3, r) : new THREE.BoxGeometry(sx, sy, sz);
    const o = new THREE.Mesh(g, m);
    // Panel bercat: titik sudutnya dalam ruang bodi, supaya karat menyambung antar panel
    if (m === M.toska || m === M.krem || m === M.merah) g.translate(x, y, z);
    else o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    induk.add(o);
    return o;
  }
  const H = P / 2, W = L / 2;
  const LIS = 1.42, JD = 2.32; // batas bawah dan atas jendela

  // Dinding samping: bawah toska, tengah krem, garis merah
  for (const s of [1, -1]) {
    const x = s * (W - 0.03);
    if (s === 1) { // kiri: pintu depan z 2,35..3,2 dan pintu belakang z -2,6..-1,8
      for (const [a, c] of [[-H + 0.1, -2.6], [-1.8, 2.35], [3.2, H - 0.1]]) {
        kotak(luar, M.toska, x, 0.78, (a + c) / 2, 0.06, 0.66, c - a);
        kotak(luar, M.krem, x, 1.265, (a + c) / 2, 0.06, 0.31, c - a);
        kotak(luar, M.merah, x + 0.012, 1.12, (a + c) / 2, 0.06, 0.07, c - a);
      }
      for (const z of [2.35, 3.2, -2.6, -1.8]) kotak(luar, M.krem, x, 1.4, z, 0.07, 1.9, 0.06);
    } else {
      kotak(luar, M.toska, x, 0.78, 0, 0.06, 0.66, P - 0.2);
      kotak(luar, M.krem, x, 1.265, 0, 0.06, 0.31, P - 0.2);
      kotak(luar, M.merah, x - 0.012, 1.12, 0, 0.06, 0.07, P - 0.2);
    }
    kotak(luar, M.krem, x, JD + 0.17, 0, 0.06, 0.34, P - 0.2);
    const tiang = s === 1 ? [-3.55, -2.6, -1.8, -0.75, 0.3, 1.35, 2.35, 3.2, 3.6] : [-3.55, -2.5, -1.45, -0.4, 0.65, 1.7, 2.45, 3.6];
    for (const z of tiang) kotak(luar, M.krem, x, (LIS + JD) / 2, z, 0.06, JD - LIS, 0.09);
    const g = kotak(luar, M.kaca, x, (LIS + JD) / 2, 0, 0.015, JD - LIS, P - 0.3);
    g.castShadow = false;
    // Lapisan dalam
    kotak(dalam, M.interior, s * (W - 0.075), 1.07, s === 1 ? 0.27 : -0.1, 0.02, 0.68, s === 1 ? 4.1 : P - 0.5);
  }
  // Muka
  kotak(luar, M.toska, 0, 0.8, H - 0.05, L, 0.7, 0.16, 0.06);
  kotak(luar, M.krem, 0, 1.24, H - 0.06, L, 0.24, 0.14, 0.05);
  kotak(luar, M.krem, 0, JD + 0.24, H - 0.12, L, 0.42, 0.2, 0.07);
  for (const x of [-W + 0.05, W - 0.05]) kotak(luar, M.krem, x, 1.85, H - 0.08, 0.1, 1.05, 0.1);
  kotak(luar, M.hitam, 0, 0.8, H + 0.035, 1.05, 0.3, 0.03, 0.012);
  for (let i = 0; i < 4; i++) kotak(luar, M.krom, 0, 0.7 + i * 0.065, H + 0.055, 1, 0.018, 0.02);
  kotak(luar, M.krom, 0, 0.42, H + 0.04, L + 0.04, 0.17, 0.18, 0.05);
  const trayek = buatTrayek(...isiTrayek);
  const papan = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.31), new THREE.MeshBasicMaterial({ map: trayek }));
  papan.position.set(0, JD + 0.26, H - 0.015);
  luar.add(papan);
  // Belakang
  kotak(luar, M.toska, 0, 0.78, -H + 0.05, L, 0.66, 0.12, 0.05);
  kotak(luar, M.krem, 0, 1.265, -H + 0.05, L, 0.31, 0.11, 0.04);
  kotak(luar, M.merah, 0, 1.12, -H - 0.005, L - 0.06, 0.07, 0.03);
  kotak(luar, M.krem, 0, JD + 0.19, -H + 0.06, L, 0.38, 0.12, 0.05);
  for (const x of [-W + 0.05, 0, W - 0.05]) kotak(luar, M.krem, x, 1.85, -H + 0.06, 0.1, 1, 0.09);
  kotak(luar, M.kaca, 0, (LIS + JD) / 2, -H + 0.05, L - 0.2, JD - LIS, 0.015).castShadow = false;
  kotak(luar, M.krom, 0, 0.42, -H - 0.02, L, 0.15, 0.14, 0.04);
  const papan2 = papan.clone();
  papan2.scale.setScalar(0.72);
  papan2.position.set(0.55, JD + 0.19, -H - 0.005);
  papan2.rotation.y = Math.PI;
  luar.add(papan2);
  // Atap dan rak
  kotak(luar, M.krem, 0, T - 0.17, 0, L, 0.2, P - 0.08, 0.09);
  kotak(luar, M.krem, 0.1, T - 0.02, -1.2, 0.8, 0.14, 0.9, 0.05);
  for (const x of [-0.8, 0.8]) kotak(luar, M.krom, x, T + 0.06, 0.6, 0.035, 0.035, 2.4);
  for (const z of [-0.5, 0.3, 1.1, 1.75]) kotak(luar, M.krom, 0, T + 0.05, z, 1.6, 0.03, 0.03);
  // Kolong
  kotak(luar, M.hitam, 0, 0.5, 0, L - 0.3, 0.26, P - 0.5);

  // Lampu
  for (const x of [-0.82, 0.82]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 18).rotateX(Math.PI / 2), x > 0 ? M.lampuKiri : M.lampuKanan);
    d.position.set(x, 0.84, H + 0.045);
    luar.add(d);
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 20), M.krom);
    c.position.set(x, 0.84, H + 0.06);
    luar.add(c);
    kotak(luar, M.sein, x * 1.14, 1.08, H + 0.02, 0.13, 0.09, 0.05);
    kotak(luar, M.lampuRem, x * 1.08, 0.86, -H - 0.02, 0.2, 0.15, 0.05);
    kotak(luar, M.sein, x * 1.08, 0.7, -H - 0.02, 0.2, 0.09, 0.05);
  }
  // Spion luar
  for (const s of [1, -1]) {
    kotak(luar, M.hitam, s * (W + 0.12), 2.1, H - 0.02, 0.26, 0.03, 0.03);
    kotak(luar, M.hitam, s * (W + 0.23), 1.88, H - 0.02, 0.2, 0.4, 0.06, 0.02);
    if (s === 1) kotak(luar, M.krom, s * (W + 0.23), 1.88, H - 0.056, 0.17, 0.36, 0.01);
  }

  // Spion kanan diisi gambar oleh adegan, dan sedikit diarahkan ke supir
  const kacaKanan = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.36), new THREE.MeshBasicMaterial());
  kacaKanan.position.set(-W - 0.23, 1.88, H - 0.06);
  kacaKanan.rotation.y = Math.PI;

  // ---- Dalam
  kotak(dalam, M.lantai, 0, 0.7, 0, L - 0.12, 0.06, P - 0.2);
  kotak(dalam, M.interior, 0, T - 0.29, 0, L - 0.14, 0.02, P - 0.3);
  for (const z of [-2.3, 0, 1.9]) kotak(dalam, M.neon, 0, T - 0.31, z, 0.12, 0.03, 0.7).castShadow = false;
  for (const x of [-0.42, 0.42]) {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 5.4, 8).rotateX(Math.PI / 2), M.krom);
    g.position.set(x, 2.35, -0.5);
    dalam.add(g);
  }
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) {
    const z = 1.45 - i * 0.82;
    if (s === 1 && (z < -1.7 && z > -2.7)) continue;
    kotak(dalam, M.kursi, s * 0.68, 1.12, z, 0.72, 0.1, 0.42, 0.04);
    kotak(dalam, M.kursi, s * 0.68, 1.42, z - 0.2, 0.72, 0.56, 0.08, 0.035);
    kotak(dalam, M.krom, s * 0.68, 1.72, z - 0.2, 0.7, 0.035, 0.035);
    kotak(dalam, M.hitam, s * 0.68, 0.92, z, 0.5, 0.36, 0.05);
  }
  for (const z of [2.2, -1.7]) {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.75, 8), M.krom);
    g.position.set(0.5, 1.6, z);
    dalam.add(g);
  }

  // Tempat supir
  const SX = -0.56, SZ = 2.42;
  kotak(dalam, M.kursi, SX, 1.12, SZ, 0.52, 0.13, 0.48, 0.05);
  const sandaran = kotak(dalam, M.kursi, SX, 1.5, SZ - 0.27, 0.5, 0.72, 0.1, 0.045);
  kotak(dalam, M.hitam, SX, 0.9, SZ, 0.4, 0.34, 0.38);
  const dasbor = kotak(dalam, M.dasbor, 0, 1.15, H - 0.38, L - 0.16, 0.34, 0.42, 0.07);
  dasbor.rotation.x = 0.12;
  kotak(dalam, M.dasbor, SX, 1.36, H - 0.44, 0.66, 0.14, 0.24, 0.05);
  kotak(dalam, M.dasbor, 0.1, 0.98, H - 0.95, 0.5, 0.5, 0.8, 0.08); // tutup mesin
  kotak(dalam, M.hitam, SX, 0.95, H - 0.25, 0.6, 0.5, 0.2);

  // Jarum penunjuk
  const muka = (x, r) => {
    const g = new THREE.Group();
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const q = c.getContext('2d');
    q.fillStyle = '#11130f';
    q.fillRect(0, 0, 128, 128);
    q.strokeStyle = '#f7d9a0';
    q.lineWidth = 3;
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.75 + 1.5 * (i / 10));
      q.beginPath();
      q.moveTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56);
      q.lineTo(64 + Math.cos(a) * (i % 2 ? 49 : 43), 64 + Math.sin(a) * (i % 2 ? 49 : 43));
      q.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    g.add(new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ map: t })));
    const j = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.07, r * 0.78).translate(0, r * 0.32, 0), new THREE.MeshBasicMaterial({ color: 0xff5a2a }));
    j.position.z = 0.003;
    g.add(j);
    g.position.set(x, 1.385, H - 0.567);
    g.rotation.set(-0.28, Math.PI, 0, 'YXZ');
    dalam.add(g);
    return j;
  };
  const jarumLaju = muka(SX + 0.13, 0.082), jarumPutaran = muka(SX - 0.13, 0.082);

  const setir = new THREE.Group();
  const lingkar = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.016, 10, 36), M.hitam);
  setir.add(lingkar);
  for (let i = 0; i < 3; i++) {
    const j = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.245, 0.018).translate(0, 0.122, 0), M.krom);
    j.rotation.z = (i / 3) * Math.PI * 2 + Math.PI;
    setir.add(j);
  }
  setir.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16).rotateX(Math.PI / 2), M.merah));
  const poros = new THREE.Group();
  poros.position.set(SX, 1.42, SZ + 0.49);
  poros.rotation.x = 1.02 - Math.PI / 2 + 0.6;
  poros.rotation.order = 'YXZ';
  poros.rotation.set(-0.95, Math.PI, 0);
  poros.add(setir);
  dalam.add(poros);
  const tuas = new THREE.Group();
  const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.42, 8).translate(0, 0.21, 0), M.krom);
  const kenop = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 10).translate(0, 0.43, 0), M.merah);
  tuas.add(batang, kenop);
  tuas.position.set(SX + 0.36, 0.98, SZ + 0.25);
  dalam.add(tuas);

  // Rumbai di atas kaca depan dan gantungan yang berayun
  const rumbai = [];
  for (let i = 0; i < 26; i++) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.13 + (i % 2) * 0.035).translate(0, -0.07, 0), std({ color: [0xc9302c, 0xf0c33c][i % 2], roughness: 0.8, side: THREE.DoubleSide }));
    g.position.set(-1 + i * 0.08, JD + 0.03, H - 0.2);
    dalam.add(g);
    rumbai.push(g);
  }
  const gantungan = new THREE.Group();
  gantungan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.2, 5).translate(0, -0.1, 0), M.hitam));
  const bandul = new THREE.Mesh(new THREE.IcosahedronGeometry(0.042, 1).translate(0, -0.23, 0), std({ color: 0xffc23a, roughness: 0.3 }));
  const ekor = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 8).translate(0, -0.32, 0), std({ color: 0xc9302c }));
  gantungan.add(bandul, ekor);
  gantungan.position.set(0.02, 2.33, H - 0.38);
  dalam.add(gantungan);

  // Spion dalam: gambarnya diisi oleh adegan
  const spion = new THREE.Group();
  kotak(spion, M.hitam, 0, 0, 0.012, 0.6, 0.18, 0.02, 0.008);
  const kacaSpion = new THREE.Mesh(new THREE.PlaneGeometry(0.565, 0.15), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  kacaSpion.rotation.y = Math.PI;
  kacaSpion.position.z = -0.001;
  spion.add(kacaSpion);
  spion.position.set(-0.2, 2.2, H - 0.34);
  spion.rotation.set(0.12, -0.16, 0);
  dalam.add(spion);

  // ---- Kaca depan: tetes hujan yang disapu wiper
  const uKaca = { uWaktu: { value: 0 }, uSapu: { value: 0 }, uWarna: { value: new THREE.Color() }, uTerang: { value: new THREE.Color() }, uFase: { value: 0 }, uHujan: { value: 1 } };
  const KW = L - 0.2, KH = JD - 1.34;
  const kacaDepan = new THREE.Mesh(new THREE.PlaneGeometry(KW, KH), new THREE.ShaderMaterial({
    uniforms: uKaca, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      varying vec2 vP; uniform float uWaktu, uSapu, uFase, uHujan; uniform vec3 uWarna, uTerang;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      // Umur sapuan: 0 baru disapu, 1 sudah lama
      float umur(vec2 pusat){
        vec2 d = vP - pusat; float r = length(d);
        if (r < .12 || r > .86) return 1.;
        float a = atan(d.y, d.x);
        if (a < .1 || a > 2.75) return 1.;
        float x = clamp((a - .12) / 2.55, 0., 1.);
        float naik = x * .5, turun = 1. - x * .5;
        return min(fract(uFase - naik), fract(uFase - turun)) * 2.;
      }
      void main(){
        float u = min(umur(vec2(-.62, -${(KH / 2).toFixed(3)})), umur(vec2(.38, -${(KH / 2).toFixed(3)})));
        float isi = smoothstep(.06, 1., u);
        float t = 0., g = 0.;
        for (int k = 0; k < 3; k++) {
          float s = k == 0 ? 17. : k == 1 ? 31. : 58.;
          vec2 q = vP * s; q.y += k == 0 ? uWaktu * .35 * h(vec2(floor(q.x), 3.)) : 0.;
          vec2 i = floor(q), f = fract(q) - .5;
          float a = h(i + float(k) * 9.), lahir = h(i + 5.1);
          if (a > (k == 0 ? .3 : .5)) continue;
          vec2 c = (vec2(h(i + 1.7), h(i + 2.9)) - .5) * .5;
          float r = (.1 + .2 * h(i + 7.) * h(i + 4.)) * step(lahir * .9 + .06, isi);
          float d = length((f - c) * vec2(1., .82)) / max(r, .001);
          if (r > 0. && d < 1.) { t = max(t, (1. - smoothstep(.7, 1., d))); g = max(g, (1. - smoothstep(.1, .55, length((f - c) / r - vec2(-.25, .35))))) ; }
        }
        t *= smoothstep(0., .25, uHujan);
        float lapis = .03 + (.02 + .07 * isi) * uHujan;
        vec3 w = mix(uWarna * .55, uTerang, g);
        gl_FragColor = vec4(w, clamp(lapis + t * (.2 + g * .42), 0., .8));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  kacaDepan.position.set(0, (1.34 + JD) / 2, H - 0.1);
  kacaDepan.rotation.y = Math.PI;
  bodi.add(kacaDepan);
  const wiper = [-0.62, 0.38].map((x) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.84, 0.012).translate(0, 0.42, 0), M.hitam);
    g.add(m);
    // Kaca dilihat dari depan (x lokal terbalik)
    g.position.set(-x, 1.34, H - 0.075);
    bodi.add(g);
    return g;
  });

  // Supir, hanya terlihat dari luar
  const supir = new THREE.Group();
  const kulit = std({ color: 0x8a5a3c }), baju = std({ color: 0x3b5d8a });
  const badan = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.34, 4, 12), baju);
  badan.position.set(SX, 1.5, SZ - 0.02);
  const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), kulit);
  kepala.position.set(SX, 1.92, SZ + 0.02);
  const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.13, 0.08, 16), M.hitam);
  topi.position.set(SX, 2.0, SZ + 0.02);
  supir.add(badan, kepala, topi);
  bodi.add(supir);

  // Roda
  const roda = [];
  const ban = new THREE.CylinderGeometry(0.44, 0.44, 0.26, 26).rotateZ(Math.PI / 2);
  const velg = new THREE.CylinderGeometry(0.25, 0.25, 0.27, 16).rotateZ(Math.PI / 2);
  for (const [x, z] of [[1, k.bus.sumbuDepan], [-1, k.bus.sumbuDepan], [1, -k.bus.sumbuBelakang], [-1, -k.bus.sumbuBelakang]]) {
    const g = new THREE.Group(), p = new THREE.Group();
    const a = new THREE.Mesh(ban, M.karet);
    a.castShadow = true;
    p.add(a, new THREE.Mesh(velg, M.krem));
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.05, 0.05), M.krom);
      m.position.set(0, Math.sin(i * 1.2566) * 0.14, Math.cos(i * 1.2566) * 0.14);
      p.add(m);
    }
    g.add(p);
    g.position.set(x * (W - 0.15), 0.44, z);
    bus.add(g);
    roda.push({ g, p, depan: z > 0 });
    const sayap = kotak(luar, M.hitam, x * (W - 0.13), 0.72, z, 0.27, 0.4, 1.05, 0.08);
    sayap.position.y = 0.76;
  }

  // Lampu sorot
  const sorot = [];
  for (const x of [-0.75, 0.75]) {
    const l = new THREE.SpotLight(0xffe8bd, 0, 48, 0.52, 0.75, 1.25);
    l.position.set(x, 0.86, H + 0.1);
    l.target.position.set(x * 1.6, -0.55, H + 13);
    if (!saingan) bodi.add(l, l.target);
    sorot.push(l);
  }
  const lampuDalam = new THREE.PointLight(0xffdfae, 1.6, 5, 1.6);
  lampuDalam.position.set(0, 2.2, -0.4);
  if (!saingan) bodi.add(lampuDalam);

  // Dari luar rincian ini tidak terlihat; membuangnya menghemat puluhan perintah gambar
  if (saingan) {
    for (const m of [...rumbai, gantungan, spion, poros, tuas, jarumLaju.parent, jarumPutaran.parent]) m.removeFromParent();
    rumbai.length = 0;
    kacaKanan.material = M.krom;
  }

  // Bagian diam digabung per bahan: dari ratusan perintah gambar menjadi belasan
  for (const g of [luar, dalam]) {
    const per = new Map();
    for (const m of [...g.children]) {
      if (!m.isMesh || m === sandaran || rumbai.includes(m) || m.material.isShaderMaterial) continue;
      m.updateMatrix();
      let q = m.geometry.clone().applyMatrix4(m.matrix);
      if (q.index) q = q.toNonIndexed();
      if (!per.has(m.material)) per.set(m.material, []);
      per.get(m.material).push(q);
      g.remove(m);
    }
    for (const [bahan, isi] of per) {
      const m = new THREE.Mesh(mergeGeometries(isi), bahan);
      m.castShadow = !bahan.transparent;
      m.receiveShadow = true;
      g.add(m);
    }
  }
  luar.add(kacaKanan);

  // Stiker di kaca belakang
  const stiker = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.27), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }));
  stiker.position.set(0, LIS + 0.17, -H - 0.012);
  stiker.rotation.y = Math.PI;
  stiker.visible = false;
  luar.add(stiker);

  // Cat, stiker, lampu kabin, dan karat menurut keadaan usaha
  let teksLama = '';
  function aturGaya(g, kondisi) {
    M.toska.color.set(g.cat.bawah);
    M.krem.color.set(g.cat.atas);
    M.merah.color.set(g.cat.garis);
    uKarat.value = Math.max(0, 1.42 * (1 - kondisi.bodi) - 0.06);
    M.neon.color.set(g.kabin.warna).multiplyScalar(1.5);
    lampuDalam.color.set(g.kabin.warna);
    if (g.stiker.teks === teksLama) return;
    teksLama = g.stiker.teks;
    stiker.visible = !!teksLama;
    if (!teksLama) return;
    stiker.material.map?.dispose();
    stiker.material.map = buatStiker(teksLama);
    stiker.material.needsUpdate = true;
  }
  if (saingan) for (const m of [M.lampuKiri, M.lampuKanan]) m.color.set(0xfff0cc).multiplyScalar(3);

  const ayun = { depan: 0, lDepan: 0, sisi: 0, lSisi: 0 };
  let fase = 0;
  return {
    grup: bus, bodi, dalam, kacaKanan, kacaDepan, spion, kacaSpion, supir, uKaca, sorot, lampuDalam, lampuDepan: [M.lampuKanan, M.lampuKiri], sandaran, aturGaya,
    mata: new THREE.Vector3(SX, 1.98, SZ - 0.02),
    perbarui(b, w, dt, hujan = 1) {
      bus.position.set(b.x, 0, b.z);
      bus.rotation.y = b.arah;
      bodi.position.y = b.naik;
      bodi.rotation.set(b.anguk, 0, b.miring);
      // Getaran mesin
      bodi.position.y += Math.sin(w * 61) * 0.0011 * (1 + b.gas);
      for (const r of roda) {
        r.p.rotation.x += (b.u * dt) / 0.44;
        if (r.depan) r.g.rotation.y = b.setir;
      }
      setir.rotation.z = b.setir * 6.2;
      jarumLaju.rotation.z = Math.PI * 0.75 - Math.min(1, Math.abs(b.u) * 3.6 / 100) * Math.PI * 1.5;
      jarumPutaran.rotation.z = Math.PI * 0.75 - b.putaran * Math.PI * 1.5;
      const gigi = b.mundur ? [0.16, -0.2] : [[0, 0], [0.12, 0.14], [0.12, -0.14], [0, 0.14], [0, -0.14]][b.gigi];
      tuas.rotation.z += (gigi[0] - tuas.rotation.z) * Math.min(1, dt * 12);
      tuas.rotation.x += (gigi[1] + Math.sin(w * 47) * 0.008 - tuas.rotation.x) * Math.min(1, dt * 12);
      // Bandul: condong berlawanan dengan percepatan
      ayun.lDepan += (-55 * ayun.depan - 1.6 * ayun.lDepan - b.aMaju * 5.2) * dt;
      ayun.lSisi += (-55 * ayun.sisi - 1.6 * ayun.lSisi + b.aSamping * 5.2) * dt;
      ayun.depan = Math.max(-1, Math.min(1, ayun.depan + ayun.lDepan * dt));
      ayun.sisi = Math.max(-1, Math.min(1, ayun.sisi + ayun.lSisi * dt));
      gantungan.rotation.set(-ayun.depan, 0, ayun.sisi);
      rumbai.forEach((r, i) => { r.rotation.x = -ayun.depan * 0.7 + Math.sin(w * 9 + i) * 0.03; });
      M.lampuRem.color.set(b.rem > 0.05 || b.remTangan ? 0xff2a14 : 0x8a160c).multiplyScalar(b.rem > 0.05 || b.remTangan ? 3.2 : 1);
      // Wiper lebih cepat saat deras, dan berhenti di bawah saat reda
      if (hujan > 0.06 || fase > 0.02) fase = (fase + dt / (2.4 - 0.95 * hujan)) % 1;
      if (hujan <= 0.06 && (fase < 0.02 || fase > 0.98)) fase = 0;
      uKaca.uHujan.value = hujan;
      uKaca.uFase.value = fase;
      uKaca.uWaktu.value = w;
      const x = fase < 0.5 ? fase * 2 : 2 - fase * 2;
      // Di shader sudut dihitung dari +x bidang; bidang diputar 180 derajat
      for (const g of wiper) g.rotation.z = Math.PI / 2 - (0.12 + x * 2.55);
    },
  };
}
