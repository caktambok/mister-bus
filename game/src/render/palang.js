import * as THREE from 'three';

// Palang kereta: dua lengan yang turun dari kedua sisi jalan, dengan lampu merah berkedip
export function buatPalang(dunia) {
  const grup = new THREE.Group();
  const besi = new THREE.MeshStandardMaterial({ color: 0xd8d6cf, roughness: 0.5, metalness: 0.3 });
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 16;
  const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    x.fillStyle = i % 2 ? '#d8261c' : '#f6f3ea';
    x.fillRect(i * 32, 0, 32, 16);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const belang = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12 });
  const semua = [];
  for (const l of dunia.perlintasan) for (const p of l.palang) {
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = p.arah;
    const W = p.lebar / 2 + 0.15, lengan = [], lampu = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    for (const s of [1, -1]) {
      const tiang = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.25, 0.3).translate(0, 0.62, 0), besi);
      tiang.position.x = s * W;
      const papan = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.1, 0.1).translate(0, 1.55, 0), besi);
      papan.position.set(s * (W + 0.3), 0, 0);
      g.add(tiang, papan);
      lampu.forEach((m, i) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), m);
        b.position.set(s * (W + 0.3) + (i ? 0.2 : -0.2), 2.75, 0);
        g.add(b);
      });
      const poros = new THREE.Group();
      poros.position.set(s * W, 1.1, 0);
      const batang = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.13, 0.07).translate((-s * (W - 0.08)) / 2, 0, 0), belang);
      batang.castShadow = true;
      poros.add(batang);
      g.add(poros);
      lengan.push([poros, s]);
    }
    grup.add(g);
    semua.push({ l, lengan, lampu, g });
  }
  let jam = 0;
  return {
    grup,
    perbarui(dt, pusat) {
      jam += dt;
      for (const { l, lengan, lampu, g } of semua) {
        g.visible = Math.hypot(g.position.x - pusat.x, g.position.z - pusat.z) < 200;
        const naik = (1 - l.tutup) * 1.38;
        for (const [poros, s] of lengan) poros.rotation.z = -s * naik;
        lampu.forEach((m, i) => m.color.set(l.menutup && (Math.floor(jam * 2.6) + i) % 2 ? 0xff2412 : 0x3a0d0a).multiplyScalar(l.menutup ? 3 : 1));
      }
    },
  };
}
