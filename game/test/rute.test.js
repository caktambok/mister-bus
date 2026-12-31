import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia } from '../src/logic/dunia.js';
import { buatBus } from '../src/logic/bus.js';
import { titikDiBus } from '../src/logic/tabrakan.js';
import { diDalam } from '../src/logic/bidang.js';
import { buatSupir, putaran } from './supir.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;

const RUTE = {
  'putaran utara': ['Jl. Pasar Lama', 'Jl. Pangkalan', 'Jl. Tepi Rel', 'Jl. Sawo', 'Jl. Pasar Lama'],
  'putaran selatan': ['Jl. Pasar Lama', 'Jl. Kenari', 'Jl. Tepi Rel', 'Jl. Jati', 'Jl. Kenari'],
  'gang sempit': ['Jl. Pasar Lama', 'Gg. Tikus', 'Jl. Tepi Rel', 'Jl. Kenari', 'Jl. Pasar Lama'],
  'barat': ['Jl. Pasar Lama', 'Jl. Melati', 'Jl. Dahlia', 'Jl. Anggrek', 'Jl. Cempaka', 'Jl. Pasar Lama'],
  'selatan': ['Jl. Cempaka', 'Jl. Kali', 'Jl. Pabrik', 'Jl. Tepi Rel'],
  'kebon': ['Jl. Gudang', 'Jl. Kebon', 'Jl. Kali'],
  'seberang rel': ['Jl. Sawo', ['Jl. Sawo Timur', 0, 1], ['Jl. Plaza', 0, 0.345], ['Jl. Taman', 1, 0], ['Jl. Plaza', 0.95, 1], ['Jl. Timur Rel', 0.72, 1], ['Jl. Perlintasan', 1, 0], 'Jl. Tepi Rel'],
  'keliling plaza': [['Jl. Timur Rel', 0.3, 0], ['Jl. Plaza', 0, 1], ['Jl. Timur Rel', 0.72, 0.4]],
  'parkiran': ['Jl. Timur Rel', 'Jl. Parkiran', 'Jl. Plaza'],
  'jalan gudang': ['Jl. Pasar Lama', 'Jl. Gudang', 'Jl. Jati', 'Jl. Tepi Rel'],
};
for (const [nama, r] of Object.entries(RUTE)) {
  test(`${nama}: bisa dilalui, tanpa menembus bangunan atau orang`, () => {
    const d = buatDunia(DATA, K);
    d.lalulintas.semua = []; // yang diuji jalannya, bukan lalu lintasnya
    const t = putaran(d.blok, r);
    Object.assign(d.bus, buatBus(t[0][0], t[0][1], Math.atan2(t[2][0] - t[0][0], t[2][1] - t[0][1])));
    const supir = buatSupir(t, 7);
    supir.mundur = 0;
    const akhir = t.at(-1);
    let sampai = false;
    for (let i = 0; i < 260 / DT && !sampai; i++) {
      langkahDunia(d, supir(d), DT);
      sampai = Math.hypot(d.bus.x - akhir[0], d.bus.z - akhir[1]) < 7;
      if (i % 12) continue;
      assert.ok(Number.isFinite(d.bus.x + d.bus.arah + d.bus.naik + d.bus.anguk));
      for (const o of d.orang) assert.equal(titikDiBus(o.x, o.z, d.bus, K, 0.05), false, 'menembus orang');
      for (const b of d.blok.bangunan) {
        if (Math.abs(b.titik[0][0] - d.bus.x) > 60 || Math.abs(b.titik[0][1] - d.bus.z) > 60) continue;
        assert.equal(diDalam(d.bus.x, d.bus.z, b.titik), false, 'pusat bus di dalam bangunan');
      }
    }
    assert.ok(sampai, `berhenti di ${d.bus.x.toFixed(0)}, ${d.bus.z.toFixed(0)} setelah ${d.waktu.toFixed(0)} dtk, mundur ${supir.mundur}x`);
    assert.ok(supir.mundur <= 3, `terlalu sering tersangkut: ${supir.mundur}x`);
  });
}
