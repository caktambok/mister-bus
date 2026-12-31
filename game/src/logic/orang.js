import { titikDiBus } from './tabrakan.js';
import { keluarkan } from './benda.js';

const kena = new Set();

// Orang di pinggir jalan: diam atau berjalan bolak-balik, dan selalu menghindari bus.
export function buatOrang(id, jejak, sifat) {
  const [x, z] = jejak[0];
  return { id, jejak, tujuan: 1 % jejak.length, x, z, arah: sifat.arah ?? 0, laju: 0, kaget: 0, dx: 0, dz: 0, ...sifat };
}

export function majukanOrang(daftar, bus, blok, k, dt, kejadian) {
  const o = k.orang;
  const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
  const vx = s * bus.u - c * bus.w, vz = c * bus.u + s * bus.w;
  const lajuBus = Math.hypot(vx, vz);
  for (const p of daftar) {
    const rx = p.x - bus.x, rz = p.z - bus.z;
    if (Math.abs(rx) > 90 || Math.abs(rz) > 90) continue;
    let mx = 0, mz = 0, laju = 0;

    // Titik terdekat bus dalam 1 detik ke depan
    const t = lajuBus > 0.4 ? Math.max(0, Math.min(1, (rx * vx + rz * vz) / (lajuBus * lajuBus))) : 0;
    const dalamBus = titikDiBus(p.x - vx * t, p.z - vz * t, bus, k, 0.75);
    if (dalamBus && lajuBus > 0.4) {
      // Lari menyamping dari jalur bus, ke sisi tempat ia sudah berada
      const kanan = -rx * c + rz * s;
      const sisi = kanan >= 0 ? 1 : -1;
      p.dx = -c * sisi;
      p.dz = s * sisi;
      if (p.kaget <= 0) kejadian.push({ jenis: 'kaget', x: p.x, z: p.z });
      p.kaget = 0.7;
    }
    if (p.kaget > 0) {
      p.kaget -= dt;
      [mx, mz, laju] = [p.dx, p.dz, o.lari];
    } else if (p.jejak.length > 1) {
      const q = p.jejak[p.tujuan];
      const jx = q[0] - p.x, jz = q[1] - p.z, J = Math.hypot(jx, jz);
      const lompat = (n) => { p.tujuan = (p.tujuan + n * (p.putar ?? 1) + p.jejak.length) % p.jejak.length; };
      if (J < 0.4) lompat(1);
      else if (titikDiBus(p.x + (jx / J) * 0.5, p.z + (jz / J) * 0.5, bus, k, 0.4)) {
        // Bus berhenti menghalangi: balik arah
        p.putar = -(p.putar ?? 1);
        lompat(1);
      }
      else [mx, mz, laju] = [jx / J, jz / J, o.jalan];
    } else {
      const jx = p.jejak[0][0] - p.x, jz = p.jejak[0][1] - p.z, J = Math.hypot(jx, jz);
      if (J > 0.3 && !titikDiBus(p.jejak[0][0], p.jejak[0][1], bus, k, p.lajuJalan ? 0.5 : 1.5)) [mx, mz, laju] = [jx / J, jz / J, p.lajuJalan ?? o.jalan];
    }
    p.laju = laju;
    if (laju) {
      p.x += mx * laju * dt;
      p.z += mz * laju * dt;
      const beda = Math.atan2(Math.sin(Math.atan2(mx, mz) - p.arah), Math.cos(Math.atan2(mx, mz) - p.arah));
      p.arah += beda * (1 - Math.exp(-9 * dt));
    }
    const didorong = titikDiBus(p.x, p.z, bus, k, 0.3);
    if (p.kaget > 0 || didorong) for (const b of blok.sekitar(p.x, p.z, 0.3, kena)) keluarkan(p, b);
    // Jaring pengaman: bus tidak pernah menembus orang
    if (titikDiBus(p.x, p.z, bus, k, 0.25)) {
      const maju = rx * s + rz * c, kanan = -rx * c + rz * s;
      const P = k.bus.panjang / 2 + 0.25, L = k.bus.lebar / 2 + 0.25;
      const sisi = kanan >= 0 ? 1 : -1;
      const geser = L - Math.abs(kanan);
      if (geser < P - Math.abs(maju) || Math.abs(maju) < P - 0.6) {
        p.x += -c * sisi * geser;
        p.z += s * sisi * geser;
      } else {
        const g = (P - Math.abs(maju)) * Math.sign(maju || 1);
        p.x += s * g;
        p.z += c * g;
      }
    }
  }
}
