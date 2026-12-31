import * as THREE from 'three';
import { jarakGaris } from '../logic/bidang.js';

const ASAL = [-400, -315], UKURAN = [670, 640], SEL = 0.5;

// Peta jarak ke tepi jalan: r aspal, g beton, b tepi luar trotoar, a rel. Tepi jalan tetap tajam walau petanya kasar.
function petaJarak(blok) {
  const W = Math.round(UKURAN[0] / SEL), H = Math.round(UKURAN[1] / SEL);
  const d = new Float32Array(W * H * 4).fill(30);
  const R = 14;
  function cap(garis, tulis) {
    for (let i = 0; i < garis.length - 1; i++) {
      const ruas = [garis[i], garis[i + 1]];
      const x0 = Math.max(0, Math.floor((Math.min(ruas[0][0], ruas[1][0]) - R - ASAL[0]) / SEL));
      const x1 = Math.min(W - 1, Math.ceil((Math.max(ruas[0][0], ruas[1][0]) + R - ASAL[0]) / SEL));
      const z0 = Math.max(0, Math.floor((Math.min(ruas[0][1], ruas[1][1]) - R - ASAL[1]) / SEL));
      const z1 = Math.min(H - 1, Math.ceil((Math.max(ruas[0][1], ruas[1][1]) + R - ASAL[1]) / SEL));
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        tulis((z * W + x) * 4, jarakGaris(ASAL[0] + (x + 0.5) * SEL, ASAL[1] + (z + 0.5) * SEL, ruas).jarak);
      }
    }
  }
  for (const j of blok.jalan) cap(j.titik, (i, q) => {
    const n = i + (j.jenis === 'aspal' ? 0 : 1);
    d[n] = Math.min(d[n], q - j.lebar / 2);
    if (j.jenis === 'aspal') d[i + 2] = Math.min(d[i + 2], q - j.lebar / 2 - j.trotoar);
  });
  for (const r of blok.data.rel) cap(r, (i, q) => { d[i + 3] = Math.min(d[i + 3], q); });
  const h = new Uint16Array(d.length);
  for (let i = 0; i < d.length; i++) h[i] = THREE.DataUtils.toHalfFloat(d[i]);
  const t = new THREE.DataTexture(h, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const FUNGSI = /* glsl */`
  varying vec3 vDunia;
  uniform sampler2D tJarak, tAspal, tAspalN, tAspalA, tBeton, tBetonN, tBetonR, tTrotoar, tTanah, tPantul;
  uniform vec2 uAsal, uUkuran;
  uniform mat4 uPantul;
  uniform float uWaktu, uAda, uBasah, uHujan;
  float acak1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float desau(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(acak1(i), acak1(i + vec2(1, 0)), f.x), mix(acak1(i + vec2(0, 1)), acak1(i + vec2(1, 1)), f.x), f.y);
  }
  float kabut3(vec2 p) { return desau(p) * .55 + desau(p * 2.3 + 7.) * .3 + desau(p * 5.1 + 3.) * .15; }
  // Riak tetes hujan: cincin melebar di sel acak
  vec2 riak(vec2 p) {
    vec2 n = vec2(0.);
    for (int k = 0; k < 2; k++) {
      vec2 q = p * (k == 0 ? 2.1 : 3.3) + float(k) * 17.3;
      vec2 i = floor(q), f = fract(q) - .5;
      float a = acak1(i), t = fract(uWaktu * (1.1 + a * .6) + a * 9.);
      vec2 c = (vec2(acak1(i + 3.1), acak1(i + 8.7)) - .5) * .5;
      float r = length(f - c), g = r - t * .42;
      n += (f - c) / max(r, .02) * sin(g * 55.) * (1. - smoothstep(0., .07, abs(g))) * (1. - t);
    }
    return n;
  }
  float gGenang, gBasah, gKasar; vec3 gNormal;
`;

export function buatTanah(blok, tek) {
  const uniform = {
    tJarak: { value: petaJarak(blok) }, tAspal: { value: tek.aspal }, tAspalN: { value: tek.aspalN }, tAspalA: { value: tek.aspalArm },
    tBeton: { value: tek.beton }, tBetonN: { value: tek.betonN }, tBetonR: { value: tek.betonR },
    tTrotoar: { value: tek.trotoar }, tTanah: { value: tek.tanah }, tPantul: { value: null },
    uAsal: { value: new THREE.Vector2(...ASAL) }, uUkuran: { value: new THREE.Vector2(...UKURAN) },
    uPantul: { value: new THREE.Matrix4() }, uWaktu: { value: 0 }, uAda: { value: 0 }, uBasah: { value: 1 }, uHujan: { value: 1 },
  };
  const bahan = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.35 });
  bahan.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniform);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDunia;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunia = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FUNGSI}`)
      .replace('#include <map_fragment>', /* glsl */`
        vec2 p = vDunia.xz;
        vec4 J = texture2D(tJarak, (p - uAsal) / uUkuran);
        float aspal = (1. - smoothstep(-.04, .04, J.r)), beton = (1. - smoothstep(-.04, .04, J.g)) * (1. - aspal);
        float trot = (1. - smoothstep(-.05, .05, J.b)) * (1. - aspal) * (1. - beton);
        float rel = (1. - smoothstep(1.8, 2.4, J.a)) * (1. - aspal);
        float besar = kabut3(p * .13), kecil = kabut3(p * .7 + 4.);
        vec3 cA = texture2D(tAspal, p * .27).rgb * mix(.55, .95, besar);
        // Tambalan aspal yang lebih gelap
        float tambal = smoothstep(.62, .64, desau(floor(p * vec2(.21, .17)) * 3.7)) * step(.12, fract(p.x * .21)) * step(.1, fract(p.y * .17));
        cA *= 1. - tambal * .3;
        vec3 cB = texture2D(tBeton, p * .22).rgb * mix(.5, .85, besar) * vec3(1., .97, .92);
        cB *= 1. - .35 * (1. - smoothstep(0., .03, min(abs(fract(p.x * .25) - .5), abs(fract(p.y * .25) - .5)) - .003));
        vec3 cT = texture2D(tTrotoar, p * .5).rgb * vec3(1.25, 1.17, 1.08) * mix(.8, 1.1, kecil);
        vec3 cS = texture2D(tTanah, p * .3).rgb * 1.1 * mix(vec3(1.15, 1.08, .98), vec3(.72, .85, .5), smoothstep(.4, .7, besar));
        vec3 cR = texture2D(tTanah, p * .9).rgb * vec3(.95, .9, .86) * (.6 + .8 * acak1(floor(p * 9.)));
        vec3 w = mix(cS, cR, rel);
        w = mix(w, cT, trot); w = mix(w, cB, beton); w = mix(w, cA, aspal);
        float jalan = aspal + beton;
        // Air berkumpul di cekungan dan di sepanjang kerb
        float tepi = smoothstep(-1.1, -.1, J.r) * aspal * .3 + smoothstep(-.9, -.1, J.g) * beton * .22;
        gGenang = smoothstep(.56, .68, besar * .62 + kecil * .3 + tepi - (1. - uBasah) * .16) * (jalan + trot * .5 + (1. - jalan - trot) * .55) * uBasah;
        gBasah = uBasah * mix(.7, 1., gGenang);
        w *= mix(1., .52, gBasah * .85);
        diffuseColor.rgb *= w;
        float kA = texture2D(tAspalA, p * .27).g, kB = texture2D(tBetonR, p * .22).r;
        gKasar = mix(.95, mix(kB, kA, aspal), jalan);
        gKasar = mix(gKasar, gKasar * .5, gBasah * jalan);
        gKasar = mix(gKasar, .06, gGenang);
        vec2 nA = texture2D(tAspalN, p * .27).xy * 2. - 1., nB = texture2D(tBetonN, p * .22).xy * 2. - 1.;
        vec2 nn = (nA * aspal * .8 + nB * beton * .7) * (1. - gGenang);
        float dekat = (1. - smoothstep(6., 26., distance(cameraPosition, vDunia)));
        if (dekat > 0. && uHujan > .03) nn += riak(p) * dekat * uHujan * mix(.1, .34, gGenang);
        gNormal = normalize(vec3(nn.x, 1.6, nn.y));
      `)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gKasar;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gNormal, 0.)).xyz);')
      .replace('#include <opaque_fragment>', /* glsl */`
        if (uAda > .5) {
          vec4 q = uPantul * vec4(vDunia, 1.);
          vec2 uv = q.xy / q.w + gNormal.xz * mix(.07, .035, gGenang);
          float kabur = mix(.022, .0015, gGenang);
          vec3 r = vec3(0.);
          for (int i = 0; i < 5; i++) r += texture2D(tPantul, uv + vec2(0., (float(i) - 1.) * kabur)).rgb;
          float hadap = max(0., dot(normalize(cameraPosition - vDunia), vec3(0., 1., 0.)));
          float F = .03 + .97 * pow(1. - hadap, 4.);
          float k = clamp(F * mix(.55 * jalan + .16, 1.25, gGenang), 0., .92) * uBasah;
          outgoingLight = mix(outgoingLight, min(r * .2, vec3(6.)), k);
        }
        #include <opaque_fragment>`);
  };
  const tanah = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), bahan);
  tanah.receiveShadow = true;
  tanah.position.set(-30, 0, 0);
  return { tanah, uniform };
}

// Pantulan bidang datar: dunia digambar sekali lagi dari kamera cermin di bawah tanah
export function buatPantulan(uniform) {
  const sasaran = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType });
  const kamera = new THREE.PerspectiveCamera();
  const arah = new THREE.Vector3(), atas = new THREE.Vector3(), titik = new THREE.Vector3();
  uniform.tPantul.value = sasaran.texture;
  return {
    ukur: (w, h) => sasaran.setSize(Math.max(8, Math.round(w)), Math.max(8, Math.round(h))),
    gambar(renderer, adegan, utama, sembunyi) {
      utama.updateMatrixWorld();
      kamera.position.setFromMatrixPosition(utama.matrixWorld);
      kamera.position.y *= -1;
      arah.set(0, 0, -1).transformDirection(utama.matrixWorld);
      arah.y *= -1;
      atas.set(0, 1, 0).transformDirection(utama.matrixWorld);
      atas.y *= -1;
      // Sumbu atas dibalik supaya gambarnya tidak tercermin dua kali
      kamera.up.copy(atas);
      kamera.lookAt(titik.copy(kamera.position).add(arah));
      kamera.projectionMatrix.copy(utama.projectionMatrix);
      kamera.projectionMatrixInverse.copy(utama.projectionMatrixInverse);
      kamera.layers.set(0);
      kamera.updateMatrixWorld();
      uniform.uPantul.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(kamera.projectionMatrix).multiply(kamera.matrixWorldInverse);
      const dulu = sembunyi.map((o) => o.visible);
      sembunyi.forEach((o) => { o.visible = false; });
      renderer.setRenderTarget(sasaran);
      renderer.clear();
      renderer.render(adegan, kamera);
      renderer.setRenderTarget(null);
      sembunyi.forEach((o, i) => { o.visible = dulu[i]; });
    },
  };
}
