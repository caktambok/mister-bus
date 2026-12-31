// Keyboard dan tombol sentuh menghasilkan keadaan yang sama.
const TAHAN = {
  ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'rem', KeyS: 'rem',
  ArrowLeft: 'kiri', KeyA: 'kiri', ArrowRight: 'kanan', KeyD: 'kanan',
  Space: 'remTangan', KeyH: 'klakson',
};
const TEKAN = { KeyC: 'kamera', KeyT: 'waktu', KeyN: 'cuaca', KeyE: 'ajakan', KeyQ: 'peta', KeyL: 'lampu', KeyR: 'kembali', KeyM: 'bisu', KeyG: 'mutu', Escape: 'jeda', KeyP: 'jeda' };

export function buatKontrol(wadah, kanvas, { tekan, toleh }) {
  const ditekan = new Set();
  const jari = new Map();
  const tombol = [...wadah.querySelectorAll('[data-aksi]')];
  const input = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false, klakson: false };
  let aktif = false;

  function hitung() {
    for (const a in input) input[a] = false;
    for (const kode of ditekan) input[TAHAN[kode]] = true;
    for (const a of jari.values()) if (a) input[a] = true;
    for (const el of tombol) el.classList.toggle('ditekan', !!input[el.dataset.aksi]);
  }
  let seret = null; // geser di layar untuk menoleh
  function lepasSemua() {
    ditekan.clear();
    jari.clear();
    if (seret) toleh(null);
    seret = null;
    hitung();
  }

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (TEKAN[e.code] && !e.repeat) return tekan(TEKAN[e.code]);
    if (!aktif || !TAHAN[e.code]) return;
    e.preventDefault();
    ditekan.add(e.code);
    hitung();
  });
  addEventListener('keyup', (e) => {
    // macOS tidak mengirim keyup tombol lain selama Cmd ditahan
    if (e.key === 'Meta') ditekan.clear();
    else if (!ditekan.delete(e.code)) return;
    hitung();
  });
  addEventListener('blur', lepasSemua);

  // Jari boleh bergeser dari satu tombol ke tombol lain, juga lewat celahnya
  wadah.addEventListener('pointerdown', (e) => {
    if (!aktif || !e.target.closest('.kelompok')) return;
    e.preventDefault();
    wadah.setPointerCapture(e.pointerId);
    jari.set(e.pointerId, e.target.closest('[data-aksi]')?.dataset.aksi ?? null);
    hitung();
  });
  wadah.addEventListener('pointermove', (e) => {
    if (!jari.has(e.pointerId)) return;
    const a = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-aksi]')?.dataset.aksi ?? null;
    if (a === jari.get(e.pointerId)) return;
    jari.set(e.pointerId, a);
    hitung();
  });
  for (const j of ['pointerup', 'pointercancel', 'lostpointercapture']) wadah.addEventListener(j, (e) => { if (jari.delete(e.pointerId)) hitung(); });
  wadah.addEventListener('contextmenu', (e) => e.preventDefault());

  kanvas.addEventListener('contextmenu', (e) => e.preventDefault());
  kanvas.addEventListener('pointerdown', (e) => {
    if ((!aktif && !kontrol.lihat) || seret || e.button !== 0) return;
    seret = { id: e.pointerId, x: e.clientX, y: e.clientY };
    kanvas.setPointerCapture(e.pointerId);
  });
  kanvas.addEventListener('pointermove', (e) => {
    if (seret?.id !== e.pointerId) return;
    if (e.buttons === 0) { seret = null; return toleh(null); }
    toleh(e.clientX - seret.x, e.clientY - seret.y);
    seret.x = e.clientX;
    seret.y = e.clientY;
  });
  for (const j of ['pointerup', 'pointercancel', 'lostpointercapture']) kanvas.addEventListener(j, (e) => {
    if (seret?.id !== e.pointerId) return;
    seret = null;
    toleh(null);
  });

  // `lihat`: menggeser pandangan tetap boleh walau setir tidak aktif (di pangkalan)
  const kontrol = { input, lihat: false, aktifkan(ya) { aktif = ya; lepasSemua(); } };
  return kontrol;
}
