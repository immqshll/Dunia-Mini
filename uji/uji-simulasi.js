// Uji simulasi Dunia Mini tanpa peramban. Jalankan: node uji/uji-simulasi.js
// Kode simulasi diambil langsung dari index.html, jadi yang diuji sama dengan yang dimainkan.
const fs = require('fs'), path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

function muat() {
  const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const ambil = id => h.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'))[1];
  return new Function(ambil('konfigurasi') + ambil('simulasi') + ';return { Sim, CONFIG };')();
}
const { Sim, CONFIG } = muat();

function duniaBaru(benih, iklim) {
  const w = Sim.buatDunia(benih); Sim.buatAlamAcak(w);
  if (iklim) { Sim.aturIklim(w, iklim[0], iklim[1]); for (let i = 0; i < 400; i++) Sim.langkahAlam(w); }
  let b = null;
  for (let y = 4; y < 124; y += 3) for (let x = 4; x < 124; x += 3) { const n = Sim.nilaiTempat(w, x, y); if (n.boleh && (!b || n.skor > b.skor)) b = { x, y, skor: n.skor }; }
  Sim.lepaskanManusia(w, b.x, b.y); return w;
}
const maju = (w, tahun) => { for (let i = 0; i < tahun * 4 && w.fase === 'hidup'; i++) Sim.langkah(w); return w; };

const TUGAS = {
  // Dunia layak huni bertahan 1.000 tahun, dan semua kejadiannya punya sebab yang bisa ditelusuri sampai awal.
  tahan({ benih, iklim }) {
    const w = maju(duniaBaru(benih, iklim), 1000); let putus = 0, maksOrang = 0;
    for (const e of w.kejadian) {
      if (e.j === 'dunia') continue; if (!e.s.length || !e.karena) { putus++; continue; }
      let i = e, n = 0; const pernah = new Set(); while (i && i.j !== 'dunia' && n++ < 5000) { if (pernah.has(i.id)) { i = null; break; } pernah.add(i.id); i = Sim.kejadian(w, i.s[0]); } if (!i || i.j !== 'dunia') putus++;
      for (const s of e.s) if (!Sim.kejadian(w, s) || Sim.kejadian(w, s).t > e.t) putus++;
    }
    // Pasangan harus dewasa dan bukan kerabat dekat. Logam hanya ditemukan di dekat gunung.
    let salah = 0; for (const p of w.orang.values()) if (p.pasangan) { const q = w.orang.get(p.pasangan); if (!q || q.pasangan !== p.id || Sim.umur(w, p) < 18 || Sim.kerabatDekat(w, p.id, q.id)) salah++; }
    for (const e of w.kejadian) if (e.j === 'penemuan' && /perunggu|besi/.test(e.teks) && w.turunan.jGunung[Sim.idx(e.x, e.y)] > CONFIG.penemuan.jarakGunungLogam) salah++;
    maksOrang = w.orang.size; if (w.orang.size > w.batas + 1) salah += 100; return { salah, benih, iklim, hidup: w.fase === 'hidup', orang: maksOrang, kejadian: w.kejadian.length, putus, tanpaSebab: w.tanpaSebab };
  },
  // Hasil sama walau langkahnya dikelompokkan seperti kecepatan berbeda, dan walau disimpan lalu dimuat.
  sama({ benih }) {
    const total = 1200, pilih = w => { if (w.langkah === 200) { const p = [...w.orang.values()].find(p => Sim.umur(w, p) > 18); Sim.beriAnugerah(w, p.id, 'ilham'); } };
    const jalan = (perBingkai, simpan) => { let w = duniaBaru(benih), n = 0; while (n < total) { for (let i = 0; i < perBingkai && n < total; i++, n++) { pilih(w); Sim.langkah(w); } if (simpan && n % simpan < perBingkai) w = Sim.bongkar(structuredClone(Sim.kemas(w))); } return Sim.sidik(w); };
    return { benih, lambat: jalan(1), sedang: jalan(3), cepat: jalan(16), disimpan: jalan(7, 100) };
  },
  // Fase 2: sifat menurun dari orang tua, pekerjaan beragam, musim adil, dan favorit tidak mengubah nasib siapa pun.
  manusia({ benih }) {
    const w = maju(duniaBaru(benih), 900), a = w.arsip; let n = 0, sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0, rata = 0, m = 0;
    for (let i = 1; i < a.n; i++) for (let k = 0; k < 5; k++) { const y = a.sifat[i * 5 + k]; rata += y; m++; if (!a.ayah[i]) continue; const x = (a.sifat[a.ayah[i] * 5 + k] + a.sifat[a.ibu[i] * 5 + k]) / 2; n++; sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y; }
    const kerja = {}; let dewasa = 0, menganggur = 0; for (const p of w.orang.values()) { const u = Sim.umur(w, p); if (u < 18 || u > 60) continue; dewasa++; if (p.kerja) kerja[p.kerja] = (kerja[p.kerja] || 0) + 1; else menganggur++; }
    // Peluang anak memilih pekerjaan orang tuanya, dibanding peluang memilih pekerjaan itu secara umum.
    let ikut = 0, semua = 0, dasar = 0; const jumlah = {}; let tot = 0; for (let i = 1; i < a.n; i++) if (a.kerja[i]) { jumlah[a.kerja[i]] = (jumlah[a.kerja[i]] || 0) + 1; tot++; }
    for (let i = 1; i < a.n; i++) { const j = a.kerja[i], o = a.ayah[i] && a.kerja[a.ayah[i]]; if (!j || !o) continue; semua++; if (j === o) ikut++; dasar += (jumlah[o] || 0) / tot; }
    const sebelum = Sim.kemas(w), A = Sim.bongkar(structuredClone(sebelum)), B = Sim.bongkar(structuredClone(sebelum)); for (const id of [...B.orang.keys()].slice(0, 10)) B.favorit.push({ id, sejak: B.langkah, kabar: [], potret: null }); maju(A, 60); maju(B, 60);
    return { korelasi: (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy)), rata: rata / m, ragam: Object.keys(kerja).length, terbanyak: Math.max(...Object.values(kerja)) / dewasa, menganggur: menganggur / dewasa, ikut: ikut / semua, dasar: dasar / semua, favoritNetral: Sim.sidik(A) === Sim.sidik(B) };
  },
  // Fase 3: aturan satu orang pilihan tetap berlaku, dan ajaran hidup dengan sendirinya.
  percaya({ benih }) {
    const w = duniaBaru(benih), J = Object.keys(Sim.ANUGERAH), T = Object.keys(Sim.MIMPI), n = { terima: 0, tolak: 0, warisan: 0, cabut: 0 }; let b = benih * 7919 + 11, g = 0, langgar = 0; const r = () => ((b = Math.imul(b, 48271) % 2147483647) & 2147483647) / 2147483647;
    for (let i = 0; i < 1100 * 4 && w.fase === 'hidup'; i++) {
      Sim.langkah(w); if ([...w.orang.values()].filter(p => p.anugerah).length > (w.pilihan ? 1 : 0)) langgar++; if (w.pilihan && w.bekasPilihan) langgar++; if (i % 4 || i < 300) continue;
      const kandidat = [...w.orang.values()].filter(p => p.desa && !p.menolak && Sim.umur(w, p) > 17 && Sim.umur(w, p) < 27), c = kandidat[Math.floor(r() * kandidat.length)];
      if (!Sim.bolehMemilih(w)) { if (c && (Sim.tawarkanAnugerah(w, c.id, 'ilham') || Sim.beriAnugerah(w, c.id, 'ilham') || Sim.terimaWarisan(w))) langgar++; }
      else if (w.warisanGaib && r() < 0.7) { const h = Sim.terimaWarisan(w); if (h === 'terima') { n.warisan++; if (w.daftarPilihan[w.daftarPilihan.length - 1].kuat >= 1) langgar++; } else if (h) n.tolak++; }
      else if (c && r() < 0.5) { const h = Sim.tawarkanAnugerah(w, c.id, J[g++ % J.length]); if (h) n[h]++; if (h === 'tolak' && Sim.tawarkanAnugerah(w, c.id, 'ilham')) langgar++; }
      if (Sim.bolehBermimpi(w)) Sim.kirimMimpi(w, T[Math.floor(r() * T.length)]); if (w.pilihan && r() < 0.004) { Sim.cabutAnugerah(w); n.cabut++; }
    }
    const h = {}; for (const e of w.kejadian) h[e.j] = (h[e.j] || 0) + 1; return { ...n, langgar, hidup: w.fase === 'hidup', tanpaSebab: w.tanpaSebab, sama: Sim.sidik(Sim.bongkar(structuredClone(Sim.kemas(w)))) === Sim.sidik(w), ajaran: h.ajaran || 0, melenceng: h.melenceng || 0, aliran: h.aliran || 0, altar: h.altar || 0, keraguan: h.keraguan || 0, kehilangan: h.kehilangan || 0, pertanda: h.pertanda || 0, tafsir: h.tafsir || 0, terkabul: w.doaTerkabul, sepi: w.doaSepi };
  },
  // Fase 4: peradaban berjalan sendiri sampai jauh setelah zaman besi.
  peradaban({ benih }) {
    const w = maju(duniaBaru(benih), 5000), h = {}; let salah = 0; for (const e of w.kejadian) { h[e.j] = (h[e.j] || 0) + 1; if (e.j === 'tambang' && w.dasar[Sim.idx(e.x, e.y)] !== 2) salah++; if (e.j !== 'dunia' && !e.s.length) salah++; }
    for (const p of w.persekutuan) if (!w.desa.has(p.a) || !w.desa.has(p.b)) salah++; for (const j of w.jalur.values()) if (!w.desa.has(j.a) && !w.desa.has(j.b)) salah++; for (const d of w.desa.values()) if (![d.lumbung, d.bijih, d.harta, d.rusak, d.perkakas].every(v => Number.isFinite(v) && v >= 0)) salah++;
    return { h, salah, hidup: w.fase === 'hidup', orang: w.orang.size, besi: w.temuPertama[6] ? Math.round(Sim.kejadian(w, w.temuPertama[6]).t / 4) : 0, temu: w.temuPertama.filter(Boolean).length, tanpaSebab: w.tanpaSebab };
  },
  // Ilmu yang tinggal di satu kepala hilang bersamanya, lalu bisa hidup lagi kalau sempat ditulis.
  ilmu({ benih }) {
    const w = maju(duniaBaru(benih), 260), bit = 32, d = [...w.desa.values()].sort((a, b) => Sim.kelDesa(b.id).warga.length - Sim.kelDesa(a.id).warga.length)[0], warga = Sim.kelDesa(d.id).warga.filter(p => !p.wafat && Sim.umur(w, p) > 18), p = warga[0];
    for (const q of w.orang.values()) q.tahu &= ~bit; p.tahu |= bit; w.temuPertama[5] = w.evManusia; d.pustaka |= bit; for (const q of warga.slice(1)) { q.tahu |= 1 | 2 | 4 | 16 | 256; q.sifat[3] = 95; } p.sehat = -99; Sim.langkah(w);
    const hilang = w.kejadian.some(e => e.j === 'ilmuHilang') && !!(w.hilang & bit); maju(w, 30); return { hilang, kembali: w.kejadian.some(e => e.j === 'ilmuKembali') && !(w.hilang & bit) && Sim.orangTahu(w, 5) };
  },
  // Dua pulau terpisah laut: hanya perahu layar yang bisa menyeberangkan orang.
  pulau({ benih }) {
    const w = Sim.buatDunia(benih); Sim.kosongkan(w); Sim.lukis(w, 'daratan', 40, 34, 40, 94, 22); Sim.lukis(w, 'daratan', 100, 40, 100, 88, 13); Sim.lukis(w, 'gunung', 34, 40, 34, 56, 3); Sim.lukis(w, 'sungai', 40, 60, 62, 60, 0); Sim.hitungTurunan(w); for (let i = 0; i < 160; i++) Sim.langkahAlam(w);
    Sim.lepaskanManusia(w, 46, 64); maju(w, 420); const asal = w.turunan.benua[Sim.idx(46, 64)], diSeberang = () => [...w.desa.values()].filter(d => d.benua !== asal).length, sebelum = diSeberang();
    for (let i = 0; i < 500 * 4; i++) { if (i % 80 === 0) for (const p of w.orang.values()) if (Sim.umur(w, p) > 15) p.tahu |= 1 | 2 | 4 | 16 | 32 | 64 | 512; Sim.langkah(w); } return { sebelum, sesudah: diSeberang(), jelajah: w.kejadian.filter(e => e.j === 'jelajah').length, karam: w.kejadian.filter(e => e.j === 'kapalKaram').length };
  },
  // Fase 5: legenda, tempat istimewa, rekaman, dan penelusuran akibat. Pemain memilih penerus secepatnya.
  kisah({ benih }) {
    const w = duniaBaru(benih), J = Sim.JENIS_ANUGERAH.slice(1); let n = 0, salah = [], cek = (ok, t) => { if (!ok) salah.push(t); };
    for (let i = 0; i < 1500 * 4; i++) { Sim.langkah(w); if (i > 400 && i % 40 === 0 && Sim.bolehMemilih(w)) { const c = [...w.orang.values()].filter(p => Sim.umur(w, p) > 16 && Sim.umur(w, p) < 30 && !p.menolak); if (c.length) Sim.tawarkanAnugerah(w, c[0].id, J[n++ % J.length]); } }
    const sebelum = Sim.sidik(w); let tahapMaks = 0, punah = 0, akibat = 0, terjauh = 0;
    for (const l of w.legenda.values()) { const e = Sim.kejadian(w, l.asal); cek(l.lahir - e.t >= CONFIG.legenda.umur * 4, 'legenda terlalu muda'); cek(l.sejarah.length === l.tahap + 1, 'sejarah legenda tidak lengkap'); tahapMaks = Math.max(tahapMaks, l.tahap); const ada = [...w.desa.values()].some(d => d.legenda.includes(l.id)); if (l.punah) { punah++; cek(!ada, 'legenda punah masih diceritakan'); } }
    for (const t of w.tempat.values()) { cek(w.dasar[Sim.idx(t.x, t.y)] > 0, 'tempat di laut'); cek(!t.ditemukan || (t.ev && Sim.kejadian(w, t.ev)), 'tempat tanpa asal'); }
    for (const r of w.daftarPilihan) { const { hasil, dari } = Sim.telusuriAkibat(w, r.evA); akibat += hasil.length; for (const x of hasil) { cek(x.bobot > 0 && x.bobot <= 1, 'bobot akibat di luar batas'); let i = x.id, k = 0; while (i !== r.evA && k++ < 9000) { const e = Sim.kejadian(w, i); if (!e || !e.s.includes(dari[i])) { salah.push('jalur akibat putus'); break; } i = dari[i]; } terjauh = Math.max(terjauh, (Sim.kejadian(w, x.id).t - Sim.kejadian(w, r.evA).t) / 4); } }
    w.rekaman.forEach((f, i) => cek(f[0] === i * CONFIG.rekam.jarak && (f.length - 2) % 6 === 0, 'rekaman bolong')); cek(w.rekaman.length === Math.ceil(w.langkah / 4 / CONFIG.rekam.jarak), 'jumlah rekaman'); cek(Sim.sidik(w) === sebelum, 'penelusuran mengubah dunia');
    const s = maju(Sim.bongkar(structuredClone(Sim.kemas(w))), 40); maju(w, 40); cek(Sim.sidik(s) === Sim.sidik(w), 'simpanan berbeda'); return { salah: [...new Set(salah)], legenda: w.legenda.size, tahapMaks, punah, tempat: w.kejadian.filter(e => e.j === 'tempat').length, ziarah: [...w.tempat.values()].reduce((a, t) => a + t.ziarah, 0), akibat, terjauh, tanpaSebab: w.tanpaSebab };
  },
  // Ilmu yang sudah hilang bisa ditemukan lagi di reruntuhan desa yang dulu mengenalnya.
  reruntuhan({ benih }) {
    const w = maju(duniaBaru(benih), 260), bit = 32, d = [...w.desa.values()].sort((a, b) => Sim.kelDesa(b.id).warga.length - Sim.kelDesa(a.id).warga.length)[0], id = ++w.idTempat; for (const q of w.orang.values()) { q.tahu &= ~bit; if (q.desa === d.id) { q.tahu |= 1 | 2 | 4 | 16; q.sifat[3] = 95; } } for (const e of w.desa.values()) e.pustaka = 0;
    w.temuPertama[5] = w.evManusia; w.hilang |= bit; w.evHilang[5] = w.evManusia; w.tempat.set(id, { id, j: 'reruntuhan', nama: 'Reruntuhan Uji', x: d.x + 2, y: d.y, ditemukan: 1, oleh: 0, ev: d.ev, orang: 0, ilmu: bit, ziarah: 0 }); maju(w, 60);
    return w.kejadian.some(e => e.j === 'ilmuKembali' && e.teks.includes('{t:' + id + '}')) && Sim.orangTahu(w, 5) && !(w.hilang & bit);
  },
  // Watak manusia pertama menurun terus dan mengubah arah sejarah.
  watak({ benih, watak }) {
    const w = Sim.buatDunia(benih); Sim.buatAlamAcak(w); watak.forEach((n, i) => Sim.aturWatak(w, i, n)); let b = null; for (let y = 4; y < 124; y += 3) for (let x = 4; x < 124; x += 3) { const n = Sim.nilaiTempat(w, x, y); if (n.boleh && (!b || n.skor > b.skor)) b = { x, y, skor: n.skor }; }
    Sim.lepaskanManusia(w, b.x, b.y); const terkunci = Sim.aturWatak(w, 0, 2) === false; maju(w, 900); const r = [0, 0, 0, 0, 0]; for (const p of w.orang.values()) p.sifat.forEach((v, i) => { r[i] += v / w.orang.size; }); const h = j => w.kejadian.filter(e => e.j === j).length; return { terkunci, hidup: w.fase === 'hidup', sifat: r, perang: h('perang'), bunuh: h('pembunuhan') };
  },
  // Simpanan Fase 1 (versi 1) harus tetap bisa dimuat dan dilanjutkan.
  versiLama({ benih }) {
    const s = structuredClone(Sim.kemas(maju(duniaBaru(benih), 300))); s.versi = 1; for (const k of ['favorit', 'aliran', 'idAliran', 'bekasPilihan', 'langitDiam', 'warisanGaib', 'pertanda', 'kometBerikut', 'kemarauDepan', 'banjirDepan', 'rusak', 'digali', 'jalur', 'persekutuan', 'wabah', 'hilang', 'evHilang', 'watak', 'tempat', 'idTempat', 'legenda', 'idLegenda', 'calonLegenda', 'rekaman', 'tingkat', 'batas', 'sisaLama', 'bangunan', 'idBangunan', 'perjanjian', 'utang', 'jejak', 'sentuh', 'urung']) delete s[k]; for (const k of s.kerajaan.values()) { delete k.wangsa; delete k.raja; } for (const g of s.perang) { delete g.bentuk; delete g.ikut; } s.arsip.tahu = Uint8Array.from(s.arsip.tahu); s.temuPertama.length = 7; for (const t of s.titipan.values()) { t.evTahu.length = 7; t.tradisi.length = 7; delete t.kebiasaan; delete t.hukum; delete t.legenda; } for (const k of ['kerja', 'mahir', 'warisan', 'iman', 'aliran']) delete s.arsip[k];
    for (const p of s.orang.values()) for (const k of ['kerja', 'mahir', 'alasanKerja', 'iman', 'aliran', 'doa', 'gKuat', 'mimpi', 'wabah', 'kebal']) delete p[k]; for (const d of s.desa.values()) for (const k of ['perkakas', 'obat', 'jaga', 'rata', 'sumber', 'gantung', 'altar', 'siaga', 'senjata', 'bijih', 'harta', 'tambang', 'hukum', 'kasus', 'kebiasaan', 'pustaka', 'jLaut', 'pernahHukum', 'legenda', 'dorong', 'istimewa', 'mataAir', 'gua', 'sebut', 'tarik', 'evKota', 'puncakSebut', 'pasok', 'pemasok', 'evPutus', 'tPutus', 'tembok', 'kepung', 'wil', 'luka', 'klaim', 'restu', 'caraNaik']) delete d[k]; for (const d of s.desa.values()) for (const k of ['evTahu', 'tradisi', 'siap', 'matang']) d[k].length = 7;
    const w = Sim.bongkar(s); if (!w) return { ok: false }; const n = w.orang.size; maju(w, 100); let rusak = 0; for (const p of w.orang.values()) if (!Number.isFinite(p.sehat + p.lapar + p.mahir + p.bekal + p.iman)) rusak++; for (const d of w.desa.values()) if (!Number.isFinite(d.lumbung + d.perkakas + d.obat + d.jaga + d.rata + d.gantung + d.senjata)) rusak++;
    return { ok: w.versi === CONFIG.versi && n > 20 && w.orang.size > 20 && !rusak && [...w.orang.values()].some(p => p.kerja) };
  },
  // Fase 6: dari zaman batu sampai modern. Batas penduduk mengikuti ilmu, dan kota tumbuh sendiri.
  tumbuh({ benih, tahun }) {
    const w = duniaBaru(benih), NAMA = ['batu', 'bertani', 'perunggu', 'besi', 'layar', 'mesin', 'modern'], orang = {}, kota = {}, bentuk = {}; let salah = 0, batasLalu = w.batas, orangLalu = w.orang.size, ambles = 0;
    for (let i = 0; i < tahun * 4 && w.fase === 'hidup'; i++) {
      Sim.langkah(w); for (const g of w.perang) if (g.mulai === w.langkah - 1 && !g.berontak && w.desa.has(g.a)) { const z = w.desa.get(g.a).zaman; (bentuk[z] = bentuk[z] || {})[g.bentuk] = (bentuk[z][g.bentuk] || 0) + 1; } if (i % 4) continue;
      const geser = w.batas - batasLalu; if (geser > 1.001 || geser < -0.501) salah++; batasLalu = w.batas; ambles = Math.max(ambles, orangLalu > 60 ? 1 - w.orang.size / orangLalu : 0); orangLalu = w.orang.size;
      const z = NAMA[Math.round(w.tingkat)]; let b = 0; for (const d of w.desa.values()) { const k = Sim.kelDesa(d.id); if (k) b = Math.max(b, k.warga.length); } (orang[z] = orang[z] || []).push(w.orang.size); (kota[z] = kota[z] || []).push(b);
    }
    const rata = a => a.reduce((x, y) => x + y, 0) / a.length, nama = [...w.kerajaan.values()].flatMap(k => k.wangsa.map(x => x[1])), sebab = {}; for (const e of w.kejadian) if (e.j === 'perang') sebab[e.sb] = (sebab[e.sb] || 0) + 1; const M = kota.modern || [];
    return { benih, salah, hidup: w.fase === 'hidup', ambles, orang: Object.fromEntries(Object.entries(orang).map(([k, v]) => [k, rata(v)])), kota: Object.fromEntries(Object.entries(kota).map(([k, v]) => [k, Math.max(...v)])), kota120: M.length ? M.filter(n => n >= 120).length / M.length : 0, besi: w.temuPertama[6] ? Math.round(Sim.kejadian(w, w.temuPertama[6]).t / 4) : 0, modern: w.temuPertama[14] ? Math.round(Sim.kejadian(w, w.temuPertama[14]).t / 4) : 0, perang: w.kejadian.filter(e => e.j === 'perang').length, sebab, bentuk, nama: nama.length, unik: new Set(nama).size, tanpaSebab: w.tanpaSebab };
  },
  // Pemain yang selalu memilih pembawa damai atau tiran, dibanding dunia tanpa orang pilihan.
  gaya({ benih, gaya, tahun }) {
    const w = duniaBaru(benih), nilai = gaya === 'damai' ? p => p.sifat[4] * 1.2 - p.sifat[1] + p.sifat[0] * 0.3 + p.sifat[2] * 0.2 : p => p.sifat[1] + p.sifat[0] * 0.9 - p.sifat[4] * 1.2, jenis = gaya === 'damai' ? ['welas', 'wibawa'] : ['wibawa', 'keberanian']; let n = 0;
    for (let i = 0; i < tahun * 4 && w.fase === 'hidup'; i++) { Sim.langkah(w); if (gaya === 'tanpa' || i % 4 || i < 240 || !Sim.bolehMemilih(w)) continue; const c = [...w.orang.values()].filter(p => p.desa && !p.menolak && Sim.umur(w, p) > 17 && Sim.umur(w, p) < 32 && Sim.peluangTolak(w, p) < 0.35).sort((a, b) => nilai(b) - nilai(a) || a.id - b.id); if (c.length && Sim.tawarkanAnugerah(w, c[0].id, jenis[n % 2]) === 'terima') n++; }
    const sebab = {}, damai = {}, naik = {}; for (const e of w.kejadian) { if (e.j === 'perang') sebab[e.sb] = (sebab[e.sb] || 0) + 1; if (e.j === 'damai') damai[e.sb] = (damai[e.sb] || 0) + 1; if (e.j === 'pemimpin') naik[e.sb] = (naik[e.sb] || 0) + 1; } const ubah = {}; for (const r of w.daftarPilihan) for (const k in r.jejak) if (k !== 'desa') ubah[k] = (ubah[k] || 0) + r.jejak[k];
    return { gaya, hidup: w.fase === 'hidup', sebab, damai, naik, ubah, terjangkau: w.daftarPilihan.length ? w.daftarPilihan.reduce((t, r) => t + r.jejak.desa.length, 0) / w.daftarPilihan.length : 0, tanpaSebab: w.tanpaSebab };
  },
  // Simpanan versi 5 sungguhan: isinya tetap utuh, dan penduduknya menyusut pelan tanpa kematian massal.
  versi5() {
    const s = Sim.dariTeks(require('zlib').gunzipSync(fs.readFileSync(path.join(__dirname, 'simpanan-v5.json.gz'))).toString()), asli = structuredClone(s), w = Sim.bongkar(s), sama = (a, b) => JSON.stringify(a) === JSON.stringify(b), hilang = []; const cek = (ok, t) => { if (!ok) hilang.push(t); };
    cek(asli.versi === 5 && w.versi === CONFIG.versi, 'versi'); cek(sama(w.kejadian, asli.kejadian), 'riwayat'); cek(sama([...w.orang.keys()], [...asli.orang.keys()]) && [...w.orang.values()].every(p => { const q = asli.orang.get(p.id); return p.nama === q.nama && sama(p.sifat, q.sifat) && p.ingatan.length === q.ingatan.length && p.tahu === q.tahu && p.desa === q.desa; }), 'orang'); cek(w.arsip.n === asli.arsip.n && sama([...w.arsip.nama], [...asli.arsip.nama]), 'arsip');
    cek([...w.desa.values()].every(d => { const e = asli.desa.get(d.id); return e && e.nama === d.nama && e.lumbung === d.lumbung && sama(e.tradisi, d.tradisi) && sama(e.hukum, d.hukum); }) && w.desaMati.size === asli.desaMati.size, 'desa'); cek(w.kerajaan.size === asli.kerajaan.size && w.legenda.size === asli.legenda.size && w.tempat.size === asli.tempat.size && w.aliran.size === asli.aliran.size && w.rekaman.length === asli.rekaman.length && w.daftarPilihan.length === asli.daftarPilihan.length, 'kisah'); cek(['dasar', 'sungai', 'hutan', 'semak', 'rusak'].every(k => sama([...w[k]], [...asli[k]])), 'peta');
    const awal = w.orang.size, n0 = w.arsip.n; let terburuk = 0, lalu = awal; for (let t = 0; t < 200; t++) { maju(w, 1); terburuk = Math.max(terburuk, 1 - w.orang.size / lalu); lalu = w.orang.size; } let lapar = 0, mati = 0; for (let i = 1; i < w.arsip.n; i++) if (w.arsip.mati[i] >= asli.langkah) { mati++; if (w.arsip.sebab[i] === 2) lapar++; }
    return { hilang, awal, akhir: w.orang.size, terburuk, lapar: lapar / mati, tanpaSebab: w.tanpaSebab - asli.tanpaSebab };
  },
  // Berkas ekspor memulihkan dunia yang persis sama, dan dunia itu berjalan sama setelahnya.
  berkas({ benih }) { const w = maju(duniaBaru(benih), 400), p = [...w.orang.values()].find(p => Sim.umur(w, p) > 18 && p.desa); Sim.beriAnugerah(w, p.id, 'pencerita'); maju(w, 20); const s = Sim.bongkar(Sim.dariTeks(Sim.keTeks(Sim.kemas(w)))), awal = Sim.sidik(s) === Sim.sidik(w); maju(s, 80); Sim.susunKelompok(w); maju(w, 80); return { awal, lanjut: Sim.sidik(s) === Sim.sidik(w) }; },
  // Kota yang pasokannya terputus oleh kepungan kelaparan lebih dulu daripada desa di sekitarnya.
  kota({ benih }) {
    const w = maju(duniaBaru(benih), 60); w.tingkat = 6; for (const p of w.orang.values()) p.tahu = 32767; for (const d of w.desa.values()) { d.kenal = 32767; d.zaman = 5; } w.batas = 600; for (let i = 0; i < 700 * 4; i++) { if (i % 40 === 0) for (const p of w.orang.values()) p.tahu = 32767; Sim.langkah(w); }
    const n = d => Sim.kelDesa(d.id).warga.length, kota = new Set([...w.desa.values()].filter(d => n(d) >= 80).map(d => d.id)), pasok = [...kota].map(id => w.desa.get(id).pasok), h = { kota: 0, desa: 0, nk: 0, nd: 0 }; for (let i = 0; i < 20; i++) { for (const id of kota) if (w.desa.has(id)) w.desa.get(id).kepung = w.langkah + 1; Sim.langkah(w); for (const d of w.desa.values()) { const k = kota.has(d.id); h[k ? 'nk' : 'nd']++; if (d.lapar) h[k ? 'kota' : 'desa']++; } }
    return { banyak: kota.size, pasok: Math.max(0, ...pasok), kota: h.kota / Math.max(1, h.nk), desa: h.desa / Math.max(1, h.nd) };
  },
  // Anugerah yang sama pada dua sifat yang berlawanan, dimulai dari dunia yang persis sama.
  anugerah({ benih, varian }) {
    const dasar = Sim.kemas(maju(duniaBaru(benih), 900 + benih % 3 * 60));
    return varian.map(({ jenis, sifat }) => {
      const w = Sim.bongkar(structuredClone(dasar)), calon = [...w.orang.values()].filter(p => p.desa && Sim.umur(w, p) >= 19 && Sim.umur(w, p) <= 29).sort((a, b) => a.id - b.id), p = calon[benih % calon.length];
      for (const [i, v] of sifat) { p.sifat[i] = v; w.arsip.sifat[p.id * 5 + i] = v; }
      if (jenis === 'pencerita') { const q = [...w.orang.values()].find(q => q !== p && q.desa === p.desa && !p.anak.includes(q.id)); p.ingatan.push({ j: 'dendam', ke: q.id, desa: 0, kuat: 70, t: w.langkah, waris: 0, per: { ev: w.evManusia } }); }
      Sim.beriAnugerah(w, p.id, jenis); const tema = Object.keys(Sim.MIMPI); let i = 0; while (w.pilihan && i++ < 500) { if (jenis === 'mimpi' && Sim.bolehBermimpi(w)) Sim.kirimMimpi(w, tema[i % tema.length]); Sim.langkah(w); }
      const c = w.daftarPilihan[0].catatan, o = Sim.dataOrang(w, p.id);
      return { umur: (w.langkah - o.lahir) / 4, temu: c.menemukan.length, penerusIlmu: c.menemukan.reduce((n, i) => n + [...w.orang.values()].filter(q => q.tahu & (1 << i)).length, 0), ajar: c.mengajar, tolong: o.hitung[0], curi: o.hitung[1], kelahi: o.hitung[2], damaikan: o.hitung[5], bunuh: o.hitung[6], pimpin: c.memimpin / 4, satukan: c.menyatukan, dorongPerang: c.perang, cegahPerang: c.cegah, akhiriPerang: c.damai, berontak: c.berontak, dimanfaatkan: c.dimanfaatkan, bantuan: c.bantuan, kerajaan: c.kerajaan, mimpiKeliru: c.mimpi ? c.keliru / c.mimpi : 0, murid: c.murid, jual: c.jual, ceritaDamai: c.cerita.damai, ceritaBara: c.cerita.bara, didengar: c.terbukti, timbun: c.timbun };
    });
  },
};

if (!isMainThread) { parentPort.on('message', t => parentPort.postMessage(TUGAS[t.jenisTugas](t))); }
else (async () => {
  const antre = (daftar) => new Promise((selesai, gagal) => {
    const hasil = new Array(daftar.length); let n = 0, k = 0; const jumlah = Math.min(Math.max(2, require('os').cpus().length), daftar.length);
    for (let i = 0; i < jumlah; i++) { const p = new Worker(__filename); const beri = () => { if (n < daftar.length) { p.kini = n; p.postMessage(daftar[n++]); } else p.terminate(); }; p.on('message', h => { hasil[p.kini] = h; if (++k === daftar.length) { p.terminate(); selesai(hasil); } else beri(); }); p.on('error', gagal); beri(); }
  });
  let gagal = 0; const cek = (ok, teks) => { console.log((ok ? 'LULUS  ' : 'GAGAL  ') + teks); if (!ok) gagal++; };
  const pilih = (process.argv[2] || 'tahan,sama,manusia,percaya,peradaban,kisah,anugerah,tumbuh,gaya').split(',');

  if (pilih.includes('tahan')) {
    const d = []; for (let i = 1; i <= 16; i++) d.push({ jenisTugas: 'tahan', benih: 100 + i }); for (const iklim of [[40, 45], [75, 50], [55, 80], [35, 60]]) for (let i = 1; i <= 2; i++) d.push({ jenisTugas: 'tahan', benih: 200 + i, iklim });
    const h = await antre(d), biasa = h.slice(0, 16), lain = h.slice(16);
    cek(biasa.filter(x => x.hidup).length >= 14, 'Iklim bawaan bertahan 1.000 tahun: ' + biasa.filter(x => x.hidup).length + ' dari 16 dunia');
    cek(lain.filter(x => x.hidup).length >= 6, 'Iklim lain yang layak huni bertahan 1.000 tahun: ' + lain.filter(x => x.hidup).length + ' dari 8 dunia');
    cek(h.every(x => !x.putus && !x.tanpaSebab), 'Semua kejadian punya sebab sampai ke penciptaan: ' + h.reduce((a, x) => a + x.kejadian, 0) + ' kejadian, ' + h.reduce((a, x) => a + x.putus + x.tanpaSebab, 0) + ' tanpa sebab');
    cek(h.every(x => !x.salah), 'Semua pasangan dewasa, setia pada catatan, dan bukan kerabat dekat');
    cek(h.every(x => x.salah < 100), 'Penduduk tidak pernah melebihi batas dunianya');
  }
  if (pilih.includes('sama')) {
    const h = await antre([1, 2, 3, 4].map(benih => ({ jenisTugas: 'sama', benih })));
    cek(h.every(x => x.lambat === x.sedang && x.sedang === x.cepat), 'Hasil sama di semua kecepatan (' + h.map(x => x.lambat).join(', ') + ')'); cek(h.every(x => x.lambat === x.disimpan), 'Hasil sama setelah disimpan dan dimuat berkali-kali');
  }
  if (pilih.includes('manusia')) {
    const h = await antre([1, 2, 3, 4].map(benih => ({ jenisTugas: 'manusia', benih }))), v = await antre([5, 6].map(benih => ({ jenisTugas: 'versiLama', benih }))), kata = f => h.map(f).join(', ');
    cek(h.every(x => x.korelasi > 0.35 && x.korelasi < 0.65), 'Sifat menurun dari orang tua, tetapi tidak menyalin (korelasi ' + kata(x => x.korelasi.toFixed(2)) + ')'); cek(h.every(x => Math.abs(x.rata - 50) < 4), 'Rata-rata sifat tidak melenceng selama 900 tahun (' + kata(x => x.rata.toFixed(1)) + ')');
    cek(h.every(x => x.ragam >= 6 && x.terbanyak < 0.75), 'Pekerjaan beragam (' + kata(x => x.ragam) + ' jenis, yang terbanyak ' + kata(x => Math.round(x.terbanyak * 100) + '%') + ')'); cek(h.every(x => x.menganggur < 0.08), 'Hampir semua orang dewasa punya pekerjaan'); cek(h.every(x => x.ikut > x.dasar * 1.2), 'Anak lebih sering mengikuti pekerjaan ayahnya (' + kata(x => Math.round(x.ikut * 100) + '% lawan ' + Math.round(x.dasar * 100) + '%') + ')');
    const M = CONFIG.musim, rata = o => Object.values(o).every(a => Math.abs(a.reduce((x, y) => x + y) / 4 - 1) < 0.02); cek(rata(M.empat) && rata(M.tropis), 'Rata-rata pengaruh musim dalam setahun tetap 1'); cek(h.every(x => x.favoritNetral), 'Menandai favorit tidak mengubah jalannya dunia'); cek(v.every(x => x.ok), 'Dunia yang disimpan di Fase 1 tetap bisa dilanjutkan');
  }
  if (pilih.includes('percaya')) {
    const h = await antre([11, 12, 13, 14, 15, 16].map(benih => ({ jenisTugas: 'percaya', benih }))), J = k => h.reduce((a, x) => a + x[k], 0), semua = k => h.map(x => x[k]).join(', ');
    cek(h.every(x => !x.langgar), 'Tidak pernah ada dua orang pilihan, juga setelah ditolak, dicabut, atau diturunkan'); cek(J('tolak') > 0 && J('cabut') > 0 && J('warisan') > 0, 'Anugerah pernah diterima ' + J('terima') + ', ditolak ' + J('tolak') + ', dicabut ' + J('cabut') + ', dan turun ke anak ' + J('warisan') + ' kali');
    cek(h.every(x => x.hidup && !x.tanpaSebab && x.sama), 'Dunia bertahan, semua kejadian kepercayaan punya sebab, dan simpanannya utuh'); cek(h.every(x => x.ajaran > 0 && x.melenceng > 0) && J('aliran') > 0, 'Ajaran lahir (' + semua('ajaran') + '), melenceng (' + semua('melenceng') + '), dan pecah menjadi aliran (' + semua('aliran') + ')');
    cek(J('altar') > 0 && J('keraguan') > 0 && J('kehilangan') > 0, 'Pemujaan ' + J('altar') + ', keraguan ' + J('keraguan') + ', dan desa yang terlalu bergantung ' + J('kehilangan') + ' kejadian'); cek(h.every(x => x.terkabul > 100 && x.sepi > 100), 'Sebagian doa terjawab dan sebagian tidak (' + J('terkabul') + ' lawan ' + J('sepi') + ')'); cek(h.every(x => x.pertanda > 10 && x.tafsir > 10), 'Pertanda langit muncul sendiri dan ditafsirkan berbeda-beda (' + J('pertanda') + ' pertanda, ' + J('tafsir') + ' tafsir)');
  }
  if (pilih.includes('peradaban')) {
    const [a, b, c, d, i1, i2, p1, p2] = await antre([...[21, 22, 23, 24].map(benih => ({ jenisTugas: 'peradaban', benih })), ...[31, 32].map(benih => ({ jenisTugas: 'ilmu', benih })), ...[41, 42].map(benih => ({ jenisTugas: 'pulau', benih }))]), h = [a, b, c, d], n = k => h.reduce((t, x) => t + (x.h[k] || 0), 0), tiap = k => h.every(x => x.h[k] > 0);
    cek(h.every(x => x.hidup && !x.salah && !x.tanpaSebab), 'Empat dunia bertahan 5.000 tahun tanpa keadaan yang rusak'); const besi = h.map(x => x.besi).filter(Boolean); cek(besi.length > 1 && besi.every(x => x > 2600), 'Zaman besi tercapai di tahun ' + h.map(x => x.besi || 'belum').join(', ') + ', dan penemuannya ' + h.map(x => x.temu).join(', ') + ' dari ' + Sim.PENEMUAN.length);
    cek(['tambang', 'wabah', 'alamRusak', 'dagang', 'sekutu', 'hukum', 'budaya'].every(tiap), 'Tambang ' + n('tambang') + ', wabah ' + n('wabah') + ', tanah rusak ' + n('alamRusak') + ', jalur dagang ' + n('dagang') + ', persekutuan ' + n('sekutu') + ', hukum ' + n('hukum') + ', kebiasaan ' + n('budaya') + ' kejadian'); cek(n('wabahUsai') > 0 && n('wabah') - n('wabahUsai') < 5, 'Setiap wabah akhirnya berakhir');
    cek(i1.hilang && i2.hilang, 'Ilmu hilang saat orang terakhir yang tahu meninggal'); cek(i1.kembali && i2.kembali, 'Ilmu yang sempat ditulis bisa dihidupkan kembali'); cek(!p1.sebelum && !p2.sebelum && p1.sesudah + p2.sesudah > 0, 'Pulau seberang baru dihuni setelah ada perahu layar (' + p1.jelajah + ' dan ' + p2.jelajah + ' pelayaran, ' + (p1.karam + p2.karam) + ' kapal karam)');
  }
  if (pilih.includes('tumbuh')) {
    const [v5, k1, k2, b1, b2, ...d] = await antre([{ jenisTugas: 'versi5' }, ...[81, 82].map(benih => ({ jenisTugas: 'kota', benih })), ...[83, 84].map(benih => ({ jenisTugas: 'berkas', benih })), ...[1, 2, 3, 4, 5, 6].map(benih => ({ jenisTugas: 'tumbuh', benih, tahun: +process.env.TAHUN || 8000 }))]), Z = ['batu', 'bertani', 'perunggu', 'besi', 'layar', 'mesin', 'modern'], rata = f => d.reduce((t, x) => t + f(x), 0) / d.length, z = k => { const a = d.map(x => x.orang[k]).filter(Boolean); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; };
    cek(!v5.hilang.length && !v5.tanpaSebab, 'Simpanan versi 5 naik ke versi 6 tanpa kehilangan data' + (v5.hilang.length ? ': ' + v5.hilang.join(', ') : '')); cek(v5.terburuk < 0.07 && v5.lapar < 0.08 && v5.akhir < v5.awal, 'Dunia lama menyusut pelan: ' + v5.awal + ' menjadi ' + v5.akhir + ' orang dalam 200 tahun, penurunan terbesar ' + (v5.terburuk * 100).toFixed(1) + '% setahun'); cek([b1, b2].every(x => x.awal && x.lanjut), 'Berkas ekspor memulihkan dunia yang persis sama');
    cek([k1, k2].every(x => x.banyak > 0 && x.pasok > 0.1 && x.kota > x.desa + 0.05), 'Kota hidup dari kiriman, dan saat terkepung ia lebih dulu kelaparan (' + [k1, k2].map(x => Math.round(x.kota * 100) + '% lawan ' + Math.round(x.desa * 100) + '%').join(', ') + ')');
    console.log('\n  dunia  ' + Z.map(k => k.padStart(9)).join('') + '   kota terbesar  >=120  besi  listrik  perang'); for (const x of d) console.log('  ' + String(x.benih).padEnd(7) + Z.map(k => (x.orang[k] ? Math.round(x.orang[k]) : '-').toString().padStart(9)).join('') + String(x.kota.modern || '-').padStart(12) + (Math.round(x.kota120 * 100) + '%').padStart(10) + String(x.besi || '-').padStart(7) + String(x.modern || '-').padStart(8) + String(x.perang).padStart(8)); console.log('  rata   ' + Z.map(k => Math.round(z(k)).toString().padStart(9)).join('') + '\n');
    cek(d.every(x => x.hidup && !x.salah && !x.tanpaSebab), 'Enam dunia bertahan 8.000 tahun, dan batas penduduknya bergeser pelan'); cek(z('batu') > 72 && z('batu') < 95 && z('modern') >= 550, 'Penduduk: ' + Math.round(z('batu')) + ' orang di zaman batu, ' + Math.round(z('modern')) + ' di zaman modern'); cek(d.every(x => x.besi >= 2700 && x.besi <= 5300), 'Zaman besi tercapai di tahun ' + d.map(x => x.besi || 'belum').join(', ')); cek(d.every(x => x.kota.modern >= 120 && x.kota120 > 0.6), 'Di zaman modern ada kota berisi 120 orang lebih selama ' + Math.round(Math.min(...d.map(x => x.kota120)) * 100) + ' sampai ' + Math.round(Math.max(...d.map(x => x.kota120)) * 100) + '% waktu'); cek(d.every(x => x.nama === x.unik && x.nama > 5), 'Tidak ada nama kerajaan yang berulang (' + d.map(x => x.nama).join(', ') + ' nama)');
    const B = {}; for (const x of d) for (const z in x.bentuk) for (const k in x.bentuk[z]) (B[z] = B[z] || {})[k] = (B[z][k] || 0) + x.bentuk[z][k]; const bagian = (z, k) => { const t = Object.values(B[z] || {}).reduce((x, y) => x + y, 0); return t ? (B[z][k] || 0) / t : 0; }; cek(bagian(0, 'serbuan') > 0.9 && bagian(2, 'kepungan') > 0.5 && bagian(4, 'besar') > 0.5 && bagian(5, 'besar') > 0.5, 'Bentuk perang mengikuti zaman: penyerbuan ' + Math.round(bagian(0, 'serbuan') * 100) + '% di zaman batu, pengepungan ' + Math.round(bagian(2, 'kepungan') * 100) + '% di zaman besi, antarpersekutuan ' + Math.round(bagian(4, 'besar') * 100) + '% di zaman mesin dan ' + Math.round(bagian(5, 'besar') * 100) + '% di zaman modern');
  }
  if (pilih.includes('gaya')) {
    // Enam dunia terlalu berisik (selisihnya bisa bergeser belasan persen), jadi dipakai dua belas.
    const h = await antre(['tanpa', 'damai', 'tiran'].flatMap(gaya => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(benih => ({ jenisTugas: 'gaya', gaya, benih, tahun: 3000 })))), G = {}; for (const g of ['tanpa', 'damai', 'tiran']) { const a = h.filter(x => x.gaya === g), s = {}; let t = 0; for (const x of a) for (const k in x.sebab) { s[k] = (s[k] || 0) + x.sebab[k]; t += x.sebab[k]; } const jml = (f) => a.reduce((o, x) => { for (const k in f(x)) o[k] = (o[k] || 0) + f(x)[k] / a.length; return o; }, {}); G[g] = { n: t / a.length, s, t, damai: jml(x => x.damai), naik: jml(x => x.naik), ubah: jml(x => x.ubah), jauh: a.reduce((o, x) => o + x.terjangkau, 0) / a.length }; }
    const J = [...new Set(Object.values(G).flatMap(g => Object.keys(g.s)))], ps = g => k => ((g.s[k] || 0) / g.t * 100), beda = g => Math.round((G[g].n / G.tanpa.n - 1) * 100); console.log('\n  sebab       ' + Object.keys(G).map(g => g.padStart(9)).join('')); for (const k of J.sort((a, b) => ps(G.tanpa)(b) - ps(G.tanpa)(a))) console.log('  ' + k.padEnd(12) + Object.values(G).map(g => (ps(g)(k).toFixed(1) + '%').padStart(9)).join('')); console.log('  perang      ' + Object.values(G).map(g => g.n.toFixed(0).padStart(9)).join('') + '\n');
    cek(h.every(x => x.hidup && !x.tanpaSebab), 'Tiga puluh enam dunia bertahan 3.000 tahun, semua kejadiannya punya sebab'); cek(beda('damai') <= -12 && beda('damai') >= -45, 'Selalu memilih pembawa damai: perang ' + beda('damai') + '%'); cek(beda('tiran') >= 40, 'Selalu memilih tiran: perang +' + beda('tiran') + '%'); cek(Object.values(G).every(g => J.every(k => ps(g)(k) <= 40)), 'Tidak ada sebab perang yang melebihi 40%'); cek(Object.values(G).every(g => ps(g)('dendam') >= 10), 'Dendam menjadi sebab ' + Object.values(G).map(g => ps(g)('dendam').toFixed(0) + '%').join(', ') + ' perang');
    cek(['gantirugi', 'wilayah', 'pernikahan', 'perjanjian'].every(k => G.tanpa.damai[k] > 0 || G.damai.damai[k] > 0) && ['keturunan', 'warga', 'rebut'].every(k => G.tanpa.naik[k] > 0), 'Damai punya empat bentuk, dan takhta berpindah lewat tiga jalan'); cek(G.damai.jauh > 1.5 && G.damai.ubah.urung > 0 && G.damai.ubah.redam > 0 && G.tiran.ubah.sulut > 0 && G.tiran.ubah.kobar > 0, 'Pengaruh orang pilihan menjangkau rata-rata ' + G.damai.jauh.toFixed(1) + ' desa, dan yang berubah karenanya tercatat');
  }
  if (pilih.includes('kisah')) {
    const K = [2, 2, -2, 0, -2], B = [-1, -2, 2, 0, 2], h = await antre([...[51, 52, 53, 54].map(benih => ({ jenisTugas: 'kisah', benih })), ...[1, 2, 3].flatMap(benih => [K, B].map(watak => ({ jenisTugas: 'watak', benih, watak }))), ...[71, 72].map(benih => ({ jenisTugas: 'reruntuhan', benih }))]), d = h.slice(0, 4), k = [h[4], h[6], h[8]], b = [h[5], h[7], h[9]], jml = (a, f) => a.reduce((t, x) => t + f(x), 0);
    cek(d.every(x => !x.salah.length && !x.tanpaSebab), 'Legenda, tempat, rekaman, dan jalur akibat utuh' + (d.some(x => x.salah.length) ? ': ' + d.flatMap(x => x.salah).join(', ') : '')); cek(d.every(x => x.legenda > 5 && x.tahapMaks === 3 && x.punah > 0), 'Legenda lahir (' + d.map(x => x.legenda).join(', ') + '), berubah sampai menjadi mitos, dan sebagian dilupakan (' + d.map(x => x.punah).join(', ') + ')');
    cek(d.every(x => x.tempat > 2 && x.ziarah > 100), 'Tempat istimewa ditemukan (' + d.map(x => x.tempat).join(', ') + ') dan diziarahi'); cek(d.every(x => x.akibat > 100 && x.terjauh > 200), 'Akibat anugerah bisa ditelusuri sampai ' + d.map(x => Math.round(x.terjauh)).join(', ') + ' tahun kemudian');
    cek(h[10] && h[11], 'Ilmu yang hilang bisa ditemukan lagi di reruntuhan'); cek([...k, ...b].every(x => x.terkunci && x.hidup) && k.every((x, i) => x.sifat[4] < 44 && b[i].sifat[4] > 56), 'Watak manusia pertama terkunci dan menurun selama 900 tahun (welas asih ' + k.map(x => Math.round(x.sifat[4])).join(', ') + ' lawan ' + b.map(x => Math.round(x.sifat[4])).join(', ') + ')'); cek(jml(k, x => x.perang) > jml(b, x => x.perang) * 1.3 && jml(k, x => x.bunuh) > jml(b, x => x.bunuh) * 3, 'Watak mengubah sejarah: perang ' + jml(k, x => x.perang) + ' lawan ' + jml(b, x => x.perang) + ', pembunuhan ' + jml(k, x => x.bunuh) + ' lawan ' + jml(b, x => x.bunuh));
  }
  if (pilih.includes('anugerah')) {
    const [BERANI, SERAKAH, TAAT, CERDAS, WELAS] = [0, 1, 2, 3, 4], N = 16;
    const pasangan = [
      ['ilham', 'welas asih', [[WELAS, 90], [SERAKAH, 10]], 'serakah', [[WELAS, 10], [SERAKAH, 90]], 'penerusIlmu'],
      ['wibawa', 'welas asih', [[WELAS, 90], [SERAKAH, 10]], 'serakah', [[WELAS, 10], [SERAKAH, 90]], 'satukan'],
      ['keberanian', 'welas asih', [[WELAS, 90], [SERAKAH, 20]], 'kejam', [[WELAS, 10], [SERAKAH, 80]], 'tolong'],
      ['welas', 'berani', [[BERANI, 85]], 'penakut', [[BERANI, 10]], 'dimanfaatkan'],
      ['umur', 'welas asih', [[WELAS, 90], [SERAKAH, 10]], 'pemarah', [[WELAS, 10], [BERANI, 90], [TAAT, 10]], 'kelahi'],
      ['mimpi', 'cerdas', [[CERDAS, 95], [WELAS, 80], [BERANI, 45], [TAAT, 80]], 'kurang cerdas', [[CERDAS, 5], [WELAS, 15], [BERANI, 85], [TAAT, 15]], 'mimpiKeliru'],
      ['terampil', 'welas asih', [[WELAS, 85], [SERAKAH, 20]], 'serakah', [[WELAS, 15], [SERAKAH, 90], [BERANI, 40]], 'jual'],
      ['pencerita', 'welas asih', [[WELAS, 90]], 'pendendam', [[WELAS, 10], [CERDAS, 40]], 'ceritaBara'],
      ['firasat', 'welas asih', [[WELAS, 85], [SERAKAH, 20], [BERANI, 60]], 'serakah', [[WELAS, 15], [SERAKAH, 90], [BERANI, 60]], 'timbun'],
    ];
    const varian = pasangan.flatMap(([jenis, , a, , b]) => [{ jenis, sifat: a }, { jenis, sifat: b }]), h = await antre(Array.from({ length: N }, (_, i) => ({ jenisTugas: 'anugerah', benih: 300 + i, varian })));
    pasangan.forEach(([jenis, na, , nb, , kunci], i) => {
      const rata = k => { const o = {}; for (const v of h) for (const q in v[i * 2 + k]) o[q] = (o[q] || 0) + v[i * 2 + k][q] / N; return o; }, A = rata(0), B = rata(1), beda = Object.keys(A).filter(q => Math.abs(A[q] - B[q]) > 0.12 && Math.max(A[q], B[q]) > 1.35 * Math.min(A[q], B[q]));
      cek(beda.includes(kunci), 'Anugerah ' + jenis + ' berbeda akibatnya: ' + na + ' lawan ' + nb); console.log('         ' + Object.keys(A).filter(q => Math.max(A[q], B[q]) > 0.04).map(q => q + ' ' + A[q].toFixed(1) + '/' + B[q].toFixed(1) + (beda.includes(q) ? '*' : '')).join(', '));
    });
  }
  console.log(gagal ? gagal + ' uji gagal.' : 'Semua uji lulus.'); process.exit(gagal ? 1 : 0);
})();
