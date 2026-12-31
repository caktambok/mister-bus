import * as THREE from 'three';
import { buatAcak } from '../logic/acak.js';

const BERKAS = {
  aspal: 'asphalt_02_diffuse', aspalN: 'asphalt_02_nor_gl', aspalArm: 'asphalt_02_arm',
  beton: 'concrete_floor_worn_001_diffuse', betonN: 'concrete_floor_worn_001_nor_gl', betonR: 'concrete_floor_worn_001_rough',
  trotoar: 'brick_pavement_02_diffuse', tanah: 'brown_mud_02_diffuse',
  cat: 'painted_plaster_wall_diffuse', semen: 'plastered_wall_04_diffuse', semenN: 'plastered_wall_04_nor_gl',
  batako: 'concrete_brick_wall_001_diffuse', batakoN: 'concrete_brick_wall_001_nor_gl',
  rolling: 'painted_metal_shutter_diffuse', rollingN: 'painted_metal_shutter_nor_gl',
  seng: 'rusty_corrugated_iron_diffuse', sengN: 'rusty_corrugated_iron_nor_gl',
  genting: 'clay_roof_tiles_02_diffuse', karat: 'rusty_painted_metal_diffuse',
};

export async function muatTekstur(anisotropi, kemajuan) {
  const muat = new THREE.TextureLoader();
  const nama = Object.keys(BERKAS);
  let selesai = 0;
  const hasil = {};
  await Promise.all(nama.map(async (n) => {
    const t = await muat.loadAsync(`${import.meta.env.BASE_URL}tekstur/${BERKAS[n]}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropi;
    if (!/N$|R$|Arm$/.test(n)) t.colorSpace = THREE.SRGBColorSpace;
    hasil[n] = t;
    kemajuan(++selesai / nama.length);
  }));
  return hasil;
}

function kanvas(w, h, gambar) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  gambar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Nama toko karangan. Atlas 4 kolom x 8 baris.
const TOKO = [
  ['WARUNG BU TINI', '#f4e9cf', '#a3231c'], ['TOKO SUMBER REJEKI', '#c62b1f', '#ffe45c'], ['PULSA & TOKEN', '#1864a8', '#ffffff'], ['BENGKEL MAJU LAGI', '#20242c', '#ffb627'],
  ['PANGKAS RAMBUT', '#0d5c4d', '#fff3d1'], ['FOTOKOPI ANUGRAH', '#ffd23b', '#1d2c66'], ['BAKSO PAK KUMIS', '#b51f28', '#fff6df'], ['MIE AYAM BERKAH', '#e7762a', '#fffdf0'],
  ['APOTEK SEHAT', '#cfd8cf', '#138a4c'], ['TOKO BESI JAYA', '#37506b', '#ffe9b0'], ['LAUNDRY WANGI', '#c4d4e2', '#d0327a'], ['SEMBAKO MURAH', '#1f7a3d', '#fff27a'],
  ['SERVIS KIPAS', '#efe7d6', '#24303c'], ['PENJAHIT RAPI', '#5b2a66', '#ffe6f2'], ['WARTEG LARIS', '#1279b0', '#fff04f'], ['KOPI TUBRUK', '#3a2318', '#f3cf96'],
  ['TOKO PLASTIK', '#dcd8cc', '#c9281c'], ['ES CAMPUR SEGAR', '#ffb8cf', '#7c1238'], ['ELEKTRONIK ABADI', '#101c3d', '#6fe0ff'], ['BUAH SEGAR', '#ffd75e', '#2b6d1e'],
  ['OPTIK TERANG', '#0e2a47', '#ffffff'], ['SOTO BETAWI', '#f5c93a', '#7d1712'], ['TAMBAL BAN', '#c22', '#fff'], ['KONVEKSI SAUDARA', '#dce6e3', '#174b52'],
  ['GADO-GADO', '#2d7f3a', '#fff5b8'], ['AYAM GEPREK', '#111', '#ff5a2a'], ['ISI ULANG GALON', '#b3d2ea', '#0b4f94'], ['KIOS KORAN', '#ece2c6', '#333'],
  ['PECEL LELE', '#d8261c', '#fff36b'], ['SATE MADURA', '#a51d16', '#ffffff'], ['NASI GORENG', '#14693f', '#ffe95a'], ['MARTABAK MANIS', '#f0b51d', '#6b1a10'],
];
const HURUF = '"Arial Narrow", "Helvetica Neue", Impact, sans-serif';

export const buatPapan = () => kanvas(2048, 1024, (x, w, h) => {
  const acak = buatAcak(3);
  TOKO.forEach(([teks, latar, huruf], i) => {
    const X = (i % 4) * 512, Y = Math.floor(i / 4) * 128;
    x.save();
    x.beginPath();
    x.rect(X, Y, 512, 128);
    x.clip();
    x.fillStyle = latar;
    x.fillRect(X, Y, 512, 128);
    x.strokeStyle = huruf;
    x.lineWidth = 5;
    if (acak() < 0.5) x.strokeRect(X + 10, Y + 10, 492, 108);
    x.fillStyle = huruf;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `900 66px ${HURUF}`;
    x.fillText(teks, X + 256, Y + (acak() < 0.5 ? 66 : 54), 470);
    if (acak() < 0.5) {
      x.font = `600 24px ${HURUF}`;
      x.fillText(['melayani dengan sepenuh hati', 'buka pagi sampai malam', 'terima pesanan'][Math.floor(acak() * 3)], X + 256, Y + 104, 440);
    }
    // Debu dan luntur
    for (let n = 0; n < 26; n++) {
      x.fillStyle = `rgba(60,45,30,${acak() * 0.1})`;
      x.fillRect(X + acak() * 512, Y, 2 + acak() * 10, 40 + acak() * 90);
    }
    x.restore();
  });
});

// Isi toko yang menyala: atlas 4 x 2
export const buatIsiToko = () => kanvas(2048, 1024, (x) => {
  const acak = buatAcak(12);
  for (let i = 0; i < 8; i++) {
    const X = (i % 4) * 512, Y = Math.floor(i / 4) * 512;
    const hangat = i % 3 !== 1;
    const g = x.createLinearGradient(0, Y, 0, Y + 512);
    g.addColorStop(0, hangat ? '#ffd890' : '#d3e6e0');
    g.addColorStop(0.55, hangat ? '#a86a34' : '#6f8a88');
    g.addColorStop(1, hangat ? '#43260f' : '#2d393b');
    x.save();
    x.beginPath();
    x.rect(X, Y, 512, 512);
    x.clip();
    x.fillStyle = g;
    x.fillRect(X, Y, 512, 512);
    // Lampu neon
    x.fillStyle = '#fffbe8';
    x.fillRect(X + 130 + acak() * 60, Y + 26, 190, 11);
    // Rak barang
    for (let r = 0; r < 4; r++) {
      const y = Y + 150 + r * 74;
      x.fillStyle = 'rgba(50,28,16,.75)';
      x.fillRect(X + 14, y, 484, 7);
      for (let px = X + 20; px < X + 486;) {
        const w = 10 + acak() * 24, h = 18 + acak() * 40;
        x.fillStyle = `hsl(${acak() < 0.6 ? acak() * 55 : acak() * 360} ${25 + acak() * 45}% ${16 + acak() * 32}%)`;
        x.fillRect(px, y - h, w, h);
        px += w + 1 + (acak() < 0.12 ? 26 : 0);
      }
    }
    // Barang gantung
    for (let n = 0; n < 11; n++) {
      x.fillStyle = `hsl(${acak() * 360} 60% 50% / .9)`;
      x.fillRect(X + 20 + n * 44, Y + 52, 20, 26 + acak() * 38);
    }
    // Etalase dan penjual
    x.fillStyle = 'rgba(38,26,20,.95)';
    x.fillRect(X, Y + 418, 512, 94);
    x.fillStyle = 'rgba(210,240,240,.25)';
    x.fillRect(X + 20, Y + 428, 300, 50);
    const ox = X + 330 + acak() * 110;
    x.fillStyle = `hsl(${acak() * 360} 40% 26%)`;
    x.beginPath();
    x.ellipse(ox, Y + 400, 46, 84, 0, 0, 7);
    x.fill();
    x.fillStyle = '#5b3a28';
    x.beginPath();
    x.arc(ox, Y + 292, 27, 0, 7);
    x.fill();
    x.restore();
  }
});

const KAIN = [['HATI-HATI JALAN LICIN', '#f2f2ee', '#c4231b'], ['KERJA BAKTI HARI MINGGU', '#ffd93b', '#1c3f8f'], ['DIRGAHAYU KAMPUNG KITA', '#d3221c', '#fff'], ['PASAR MURAH AKHIR PEKAN', '#19734a', '#fff4a8']];
export const buatKain = () => kanvas(1024, 512, (x) => KAIN.forEach(([t, latar, huruf], i) => {
  x.fillStyle = latar;
  x.fillRect(0, i * 128, 1024, 128);
  x.fillStyle = huruf;
  x.font = `900 78px ${HURUF}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(t, 512, i * 128 + 68, 950);
}));

export const buatNamaGapura = (nama) => kanvas(512, 96, (x) => {
  x.fillStyle = '#1b6b52';
  x.fillRect(0, 0, 512, 96);
  x.strokeStyle = '#ffd766';
  x.lineWidth = 5;
  x.strokeRect(7, 7, 498, 82);
  x.fillStyle = '#fff3cf';
  x.font = `800 54px ${HURUF}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(nama.toUpperCase(), 256, 51, 460);
});

export const buatPapanPlaza = () => kanvas(1024, 230, (x) => {
  const g = x.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#2b1650');
  g.addColorStop(1, '#a11d5e');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 230);
  x.fillStyle = '#ffe9f4';
  x.font = `900 150px ${HURUF}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('PLAZA SEBERANG', 512, 100, 960);
  x.font = `600 40px ${HURUF}`;
  x.fillStyle = '#ffd257';
  x.fillText('belanja, makan, berteduh', 512, 194, 900);
});

export const buatPapanTempat = (nama, ngetem) => kanvas(384, 112, (x) => {
  x.fillStyle = '#1d4f91';
  x.fillRect(0, 0, 384, 112);
  x.strokeStyle = '#fff';
  x.lineWidth = 5;
  x.strokeRect(7, 7, 370, 98);
  x.fillStyle = '#fff';
  x.font = `800 58px ${HURUF}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(nama.toUpperCase(), 192, ngetem ? 46 : 60, 346);
  if (ngetem) {
    x.fillStyle = '#ffd257';
    x.font = `700 26px ${HURUF}`;
    x.fillText('tempat ngetem', 192, 88, 340);
  }
});

export const buatTrayek = (nomor = '17', atas = 'PASAR LAMA', bawah = 'STASIUN') => kanvas(512, 128, (x) => {
  x.fillStyle = '#15130f';
  x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#ffd257';
  x.font = `900 82px ${HURUF}`;
  x.textBaseline = 'middle';
  x.fillText(nomor, 22, 68, 104);
  x.font = `800 44px ${HURUF}`;
  x.fillText(atas, 138, 40, 350);
  x.fillText(bawah, 138, 92, 350);
});

export const buatStiker = (teks) => kanvas(1024, 146, (x) => {
  x.font = `italic 900 112px ${HURUF}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.lineWidth = 20;
  x.strokeStyle = '#7a140e';
  x.strokeText(teks, 512, 78, 980);
  x.fillStyle = '#ffe14d';
  x.fillText(teks, 512, 78, 980);
});

export const buatSorot = () => kanvas(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,.5)');
  g.addColorStop(0.5, 'rgba(255,255,255,.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
});

export const buatMenara = () => kanvas(256, 512, (x) => {
  const acak = buatAcak(8);
  x.fillStyle = '#000';
  x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 24; i++) for (let j = 0; j < 60; j++) {
    if (acak() < 0.42) continue;
    x.fillStyle = `rgba(255,${200 + acak() * 50},${130 + acak() * 110},${0.15 + acak() * 0.75})`;
    x.fillRect(6 + i * 10.3, 6 + j * 8.4, 6, 4);
  }
});
