import * as THREE from 'three';
import { buatAcak } from '../logic/acak.js';

// Suasana pada jam-jam tertentu; di antaranya dicampur
const WAKTU = {
  pagi: {
    atas: 0x7f9ab8, tengah: 0xc3c6cc, bawah: 0xffd9b0, kabut: 0xc2c0bf, rapat: 0.0062,
    langit: 0xc4d4e8, tanah: 0x75685a, hemi: 2.5, surya: 0xffd9a8, kuatSurya: 3, paparan: 1.04, lampu: 0.35, menara: 0.25, papan: 1, ruang: 0.8,
  },
  siang: {
    atas: 0x7196bd, tengah: 0xc6d0d8, bawah: 0xdfe3e4, kabut: 0xc3cacd, rapat: 0.0052,
    langit: 0xd2e0f0, tanah: 0x857a6b, hemi: 3, surya: 0xfff1da, kuatSurya: 3.8, paparan: 1.0, lampu: 0.22, menara: 0.12, papan: 1.05, ruang: 0.6,
  },
  sore: {
    atas: 0x6b7f96, tengah: 0xb3b0b2, bawah: 0xffc88e, kabut: 0xb5aaa6, rapat: 0.0064,
    langit: 0xaebfd6, tanah: 0x6e5a48, hemi: 2.3, surya: 0xffb878, kuatSurya: 3.6, paparan: 1.08, lampu: 0.5, menara: 0.4, papan: 0.85, ruang: 1.5,
  },
  magrib: {
    atas: 0x1f2a4a, tengah: 0x56507a, bawah: 0xd9744e, kabut: 0x5b5470, rapat: 0.0085,
    langit: 0x7f8cc0, tanah: 0x4a3a44, hemi: 1.5, surya: 0xff8a5c, kuatSurya: 1.3, paparan: 1.12, lampu: 0.85, menara: 0.8, papan: 0.8, ruang: 3.4,
  },
  malam: {
    atas: 0x070b18, tengah: 0x151b30, bawah: 0x4a3440, kabut: 0x1b2032, rapat: 0.0105,
    langit: 0x47588a, tanah: 0x2a2228, hemi: 1.75, surya: 0x9fb4ea, kuatSurya: 0.9, paparan: 1.32, lampu: 1.15, menara: 0.9, papan: 0.5, ruang: 4.2,
  },
};
const JAM = [[4.9, 'malam'], [6.6, 'pagi'], [9, 'siang'], [14.5, 'siang'], [16.6, 'sore'], [17.2, 'sore'], [18.1, 'magrib'], [19.5, 'malam']];
const w1 = new THREE.Color(), w2 = new THREE.Color();

// Suasana pada jam tertentu. Saat reda, kabut menipis dan matahari lebih tembus.
export function suasanaPada(jam, hujan) {
  let i = JAM.findLastIndex(([j]) => j <= jam);
  const a = i < 0 ? JAM.at(-1) : JAM[i], b = JAM[(i + 1) % JAM.length];
  const panjang = (b[0] - a[0] + 24) % 24, t = Math.min(1, ((jam - a[0] + 24) % 24) / panjang);
  const p = WAKTU[a[1]], q = WAKTU[b[1]], w = {};
  for (const n in p) {
    w[n] = ['atas', 'tengah', 'bawah', 'kabut', 'langit', 'tanah', 'surya'].includes(n) ? w1.set(p[n]).lerp(w2.set(q[n]), t).getHex() : p[n] + (q[n] - p[n]) * t;
  }
  w.rapat *= 0.55 + 0.45 * hujan;
  w.kuatSurya *= 1.35 - 0.35 * hujan;
  w.awan = 0.3 + 0.7 * hujan;
  return w;
}

export const ARAH_SURYA = new THREE.Vector3(-0.82, 0.42, 0.35).normalize(); // matahari rendah di barat

export function buatSuasana(renderer, adegan, tekMenara) {
  const uLangit = { atas: { value: new THREE.Color() }, tengah: { value: new THREE.Color() }, bawah: { value: new THREE.Color() }, surya: { value: ARAH_SURYA }, waktu: { value: 0 }, awan: { value: 1 } };
  const kubah = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uLangit,
    vertexShader: 'varying vec3 vA; void main(){ vA = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      varying vec3 vA; uniform vec3 atas, tengah, bawah, surya; uniform float waktu, awan;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 a = normalize(vA); float y = max(a.y, 0.);
        vec3 s = normalize(surya);
        float barat = pow(max(dot(normalize(a.xz), normalize(s.xz)) * .5 + .5, 0.), 2.2);
        vec3 w = mix(mix(tengah, bawah, barat), tengah, smoothstep(0., .22, y));
        w = mix(w, atas, smoothstep(.1, .65, y));
        vec2 q = a.xz / (y + .16) * 1.3 + waktu * .008;
        float aw = n(q) * .5 + n(q * 2.1) * .3 + n(q * 4.7) * .2;
        w = mix(w, w * .62, awan * smoothstep(.42, .75, aw) * smoothstep(.02, .3, y));
        w += bawah * (1. - smoothstep(.1, .4, aw)) * barat * .35 * smoothstep(.02, .2, y);
        gl_FragColor = vec4(w, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  kubah.renderOrder = -10;
  kubah.frustumCulled = false;

  // Siluet gedung tinggi di kejauhan
  const menara = new THREE.Group();
  const acak = buatAcak(21);
  const bMenara = [];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + acak() * 0.15, r = 420 + acak() * 260;
    const w = 26 + acak() * 34, t = 60 + acak() ** 2 * 210;
    const b = new THREE.MeshBasicMaterial({ fog: false });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, w), b);
    m.position.set(Math.sin(a) * r, t / 2 - 4, Math.cos(a) * r);
    m.rotation.y = acak() * 3;
    const l = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ map: tekMenara, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    l.scale.setScalar(1.002);
    m.add(l);
    menara.add(m);
    bMenara.push({ b, l: l.material, jauh: (r - 420) / 260 });
  }

  const hemi = new THREE.HemisphereLight();
  const surya = new THREE.DirectionalLight();
  surya.castShadow = true;
  Object.assign(surya.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 190 });
  surya.shadow.normalBias = 0.06;
  surya.shadow.bias = -0.0004;
  surya.shadow.radius = 5;
  adegan.add(kubah, menara, hemi, surya, surya.target);
  adegan.fog = new THREE.FogExp2(0xffffff, 0.01);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let env = null;
  const kini = {};
  let redup = 1; // tanpa HDR, cahaya tambahan menumpuk terlalu terang
  function atur(w, segarkan = true) {
    Object.assign(kini, w);
    uLangit.awan.value = w.awan;
    uLangit.atas.value.set(w.atas);
    uLangit.tengah.value.set(w.tengah);
    uLangit.bawah.value.set(w.bawah);
    adegan.fog.color.set(w.kabut);
    // Mutu rendah menggambar lebih dekat; kabutnya ikut rapat supaya petak tidak muncul mendadak
    w.rapat = Math.max(w.rapat, adegan.userData.rapatMin ?? 0);
    adegan.fog.density = w.rapat;
    hemi.color.set(w.langit);
    hemi.groundColor.set(w.tanah);
    hemi.intensity = w.hemi;
    surya.color.set(w.surya);
    surya.intensity = w.kuatSurya;
    renderer.toneMappingExposure = w.paparan;
    for (const m of bMenara) {
      m.b.color.set(w.kabut).multiplyScalar(0.72 + m.jauh * 0.22);
      m.l.color.set(0xffffff).multiplyScalar(w.menara * redup * (0.5 - m.jauh * 0.3));
    }
    if (!segarkan) return;
    // Lingkungan pantul diambil dari kubah langit; agak mahal, jadi tidak tiap kali
    const s = new THREE.Scene();
    const k = kubah.clone();
    k.position.set(0, 0, 0);
    s.add(k);
    env?.dispose();
    env = pmrem.fromScene(s, 0.02, 1, 1500);
    adegan.environment = env.texture;
    adegan.environmentIntensity = 0.55;
  }

  const samping = new THREE.Vector3(0, 1, 0).cross(ARAH_SURYA).normalize();
  const tegak = ARAH_SURYA.clone().cross(samping);
  return {
    // Cahaya dalam ruang, menimpa suasana luar untuk sementara
    pakai(w) {
      hemi.intensity = w.hemi;
      hemi.color.set(w.langit);
      hemi.groundColor.set(w.tanah);
      renderer.toneMappingExposure = w.paparan;
    },
    atur, redupkan: (n) => { redup = n; }, kini, kubah, menara, surya,
    ikuti(kamera, x, z, detik) {
      kubah.position.copy(kamera.position);
      menara.position.set(kamera.position.x * 0.85, 0, kamera.position.z * 0.85);
      uLangit.waktu.value = detik;
      // Digeser per texel supaya tepi bayangan tidak bergetar
      const texel = 92 / surya.shadow.mapSize.x;
      const t = surya.target.position.set(x, 0, z);
      const a = t.dot(samping), b = t.dot(tegak);
      t.addScaledVector(samping, Math.round(a / texel) * texel - a).addScaledVector(tegak, Math.round(b / texel) * texel - b);
      surya.position.copy(t).addScaledVector(ARAH_SURYA, 95);
    },
  };
}

// Hujan: garis jatuh dan percikan, dihitung seluruhnya di GPU dan selalu mengelilingi kamera
export function buatHujan() {
  const acak = buatAcak(99);
  const N = 5200, M = 1500;
  const pos = new Float32Array(N * 6), ujung = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const p = [acak(), acak(), acak()];
    pos.set([...p, ...p], i * 6);
    ujung[i * 2 + 1] = 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('ujung', new THREE.BufferAttribute(ujung, 1));
  const u = { uHujan: { value: 1 }, uKamera: { value: new THREE.Vector3() }, uWaktu: { value: 0 }, uBus: { value: new THREE.Matrix4() }, uWarna: { value: new THREE.Color() }, uGerak: { value: new THREE.Vector3() }, uSkala: { value: 1 } };
  const DALAM = 'vec3 b = (uBus * vec4(p, 1.)).xyz; bool diBus = abs(b.x) < 1.12 && abs(b.z) < 3.75 && b.y < 2.95 && b.y > -.1;';
  const garis = new THREE.LineSegments(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      attribute float ujung; uniform vec3 uKamera, uGerak; uniform float uWaktu; uniform mat4 uBus; varying float vA;
      const vec3 K = vec3(30., 17., 30.);
      void main(){
        vec3 jatuh = vec3(1.6, -15. - fract(position.x * 37.) * 4., .7);
        vec3 p = mod(position * K + jatuh * uWaktu - uKamera, K) + uKamera - K * vec3(.5, .4, .5);
        p -= (jatuh - uGerak * .6) * ujung * .032;
        ${DALAM}
        float d = distance(p, uKamera);
        vA = (1. - ujung * .75) * (1. - smoothstep(5., 17., d)) * smoothstep(.5, 1.6, d) * step(0., p.y);
        gl_Position = diBus ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: 'uniform vec3 uWarna; varying float vA; void main(){ gl_FragColor = vec4(uWarna, vA * .42);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  const pp = new Float32Array(M * 3);
  for (let i = 0; i < pp.length; i++) pp[i] = acak();
  const gp = new THREE.BufferGeometry();
  gp.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const percik = new THREE.Points(gp, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      uniform vec3 uKamera; uniform float uWaktu, uSkala; uniform mat4 uBus; varying float vA;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        float t = uWaktu * 2.6 + position.y * 40., i = floor(t), f = fract(t);
        vec2 q = vec2(h(vec2(position.x, i)), h(vec2(i, position.z))) * 26.;
        vec3 p = vec3(mod(q - uKamera.xz, 26.) + uKamera.xz - 13., .02 + f * (1. - f) * .3).xzy;
        ${DALAM}
        if (diBus) p.y = 2.93 + f * (1. - f) * .25;
        float d = distance(p, uKamera);
        vA = (1. - f) * (1. - smoothstep(4., 14., d));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        gl_PointSize = uSkala * (.6 + f) * 34. / gl_Position.w;
      }`,
    fragmentShader: 'uniform vec3 uWarna; varying float vA; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(uWarna, vA * .5 * (1. - smoothstep(.1, .5, r)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  garis.frustumCulled = percik.frustumCulled = false;
  const grup = new THREE.Group();
  grup.add(garis, percik);
  return {
    grup, u,
    atur(hujan) {
      u.uHujan.value = hujan;
      grup.visible = hujan > 0.02;
      g.setDrawRange(0, Math.round(N * Math.min(1, hujan * 1.05)) * 2);
      gp.setDrawRange(0, Math.round(M * hujan));
    },
  };
}
