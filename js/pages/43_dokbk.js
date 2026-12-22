/* SIKOLAB BK v1.22 — js/pages/43_dokbk.js: dokumen BK (jurnal layanan, buku catatan murid, rekap kasus & rujukan, berita acara) */
'use strict';
// Format umum (belum mengikuti format dinas tertentu). Isi konseling hanya tampil bagi Guru BK yang menangani; tiap cetak tercatat di server.
const DOK_BERITA = { 'Konferensi Kasus': 'KONFERENSI KASUS', 'Kunjungan Rumah': 'KUNJUNGAN RUMAH', 'Alih Tangan Kasus': 'ALIH TANGAN KASUS', 'Mediasi': 'MEDIASI', 'Kolaborasi dengan Orang Tua': 'PERTEMUAN DENGAN ORANG TUA/WALI' };
function tutupModalAktif() { closeTop(); }
function dokAwalBulan() { const t = ymd(new Date()); return t.substr(0, 8) + '01'; }
function dokTabel(kepala, baris, lebar) {
  return '<table class="pr-tbl"><thead><tr>' + kepala.map(function (k, i) { return '<th' + (lebar && lebar[i] ? ' style="width:' + lebar[i] + '"' : '') + '>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    (baris.length ? baris.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c === null || c === undefined || c === '' ? '' : c) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + kepala.length + '" style="text-align:center">Tidak ada data pada periode ini.</td></tr>') + '</tbody></table>';
}
function dokPenanda(teks) { return '<div style="text-align:right;font:700 9pt Arial,sans-serif;letter-spacing:.08em;margin-bottom:4px">' + esc(teks) + '</div>'; }
function dokCsv(rows, nama) {
  downloadBlob(new Blob(['﻿' + rows.map(function (x) { return x.map(csvCell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }), nama);
  toast('CSV diunduh.');
}
function dokKaki(kop) { return '<div class="pr-foot">Dicetak dari SIKOLAB BK oleh ' + esc(kop.pencetak) + ' · ' + esc(fTgl(ymd(new Date())) + ' ' + hhmm(Date.now())) + '</div>'; }

// ── Menu dokumen (halaman Layanan BK) ──
ACT['dok-menu'] = function () {
  const item = function (act, ic, jd, ket) { return '<button class="ly-row" data-act="' + act + '" style="width:100%;text-align:left"><div class="ly-date"><i class="bi ' + ic + '" style="font-size:20px"></i></div><div class="grow"><div class="fw7">' + jd + '</div><div class="xs muted-2">' + ket + '</div></div></button>'; };
  openModal({
    title: 'Dokumen BK', sub: 'Format umum. Cetak langsung atau simpan sebagai PDF dari dialog cetak.',
    body: '<div class="ly-list">' +
      item('dok-jurnal', 'bi-journal-text', 'Jurnal layanan BK', 'Daftar layanan per periode: tanggal, jenis, peserta, topik, hasil. Tanpa isi konseling.') +
      item('dok-buku', 'bi-journal-bookmark', 'Buku catatan layanan murid', 'Riwayat layanan satu murid beserta isi konseling. RAHASIA, hanya untuk Guru BK yang menangani.') +
      item('dok-kasus', 'bi-clipboard-data', 'Rekap kasus dan rujukan', 'Daftar kasus dan status rujukan per periode, tanpa kronologi.') + '</div>' +
      '<div class="note info mt-12"><i class="bi bi-info-circle"></i><div class="xs"><b>Berita acara</b> (konferensi kasus, kunjungan rumah, alih tangan kasus, mediasi, pertemuan orang tua): buka catatan layanan yang bersangkutan, lalu tekan <b>Cetak berita acara</b>.</div></div>',
    foot: '<button class="btn" data-close>Tutup</button>'
  });
};
function dokForm(judul, isi, aksi) {
  const m = openModal({ title: judul, body: isi, foot: '<button class="btn" data-close>Batal</button><button class="btn" id="dk-csv"><i class="bi bi-filetype-csv"></i> Unduh CSV</button><button class="btn primary" id="dk-cetak"><i class="bi bi-printer"></i> Pratinjau &amp; cetak</button>' });
  $('#dk-csv', m.el).addEventListener('click', function () { aksi(m, 'csv'); });
  $('#dk-cetak', m.el).addEventListener('click', function () { aksi(m, 'cetak'); });
  return m;
}
function dokPer(m) {
  const d = $('#dk-dari', m.el).value, s = $('#dk-sampai', m.el).value;
  if (!d || !s) { toast('Isi tanggal awal dan akhir.', 'err'); return null; }
  if (d > s) { toast('Tanggal awal harus sebelum tanggal akhir.', 'err'); return null; }
  return { dari: d, sampai: s };
}
const DOK_PER = function () { return '<div class="form-grid c2"><div class="field"><label for="dk-dari">Dari tanggal</label><input class="input" type="date" id="dk-dari" value="' + dokAwalBulan() + '"></div><div class="field"><label for="dk-sampai">Sampai tanggal</label><input class="input" type="date" id="dk-sampai" value="' + ymd(new Date()) + '"></div></div>'; };

// ── 1) Jurnal layanan ──
ACT['dok-jurnal'] = function () {
  tutupModalAktif();
  dokForm('Jurnal layanan BK', DOK_PER() + '<div class="field"><label for="dk-komp">Komponen</label><select class="select" id="dk-komp"><option value="">Semua komponen</option><option>Layanan Dasar</option><option>Peminatan &amp; Perencanaan Individual</option><option>Responsif</option><option>Dukungan Sistem</option></select></div>', function (m, mode) {
    const per = dokPer(m); if (!per) return;
    const btn = $(mode === 'csv' ? '#dk-csv' : '#dk-cetak', m.el);
    run(btn, api('bkdok.jurnal', { dari: per.dari, sampai: per.sampai, komponen: $('#dk-komp', m.el).value })).then(function (d) {
      if (mode === 'csv') {
        dokCsv([['Jurnal layanan BK', d.kop.sekolah, d.periode.dari + ' s.d. ' + d.periode.sampai], [], ['No', 'Tanggal', 'Komponen', 'Jenis layanan', 'Sasaran', 'Peserta', 'Kelas', 'Bidang', 'Topik', 'Hasil', 'Tindak lanjut', 'Kode kasus', 'Guru BK']]
          .concat(d.rows.map(function (r, i) { return [i + 1, r.tanggal, r.komponen, r.jenis, r.sasaran, r.peserta, r.kelas, r.bidang, r.topik, r.hasil, r.tindak, r.kode, r.oleh]; })), 'jurnal_layanan_bk_' + d.periode.dari + '_' + d.periode.sampai + '.csv');
        return;
      }
      m.close();
      siapKop().then(function () { cetakJurnal(d); });
    }).catch(fail);
  });
};
function cetakJurnal(d) {
  const k = d.ringkas, perK = Object.keys(k.perKomponen).map(function (x) { return x + ': ' + k.perKomponen[x]; }).join(' · ');
  const h = '<div class="pr-doc">' + dokPenanda('RAHASIA') + kopCetak(d.kop) + '<h2 class="pr-title">JURNAL LAYANAN BIMBINGAN DAN KONSELING</h2><div class="pr-sub">Periode ' + esc(fTgl(d.periode.dari)) + ' s.d. ' + esc(fTgl(d.periode.sampai)) + (d.kop.tahun ? ' · Tahun ajaran ' + esc(d.kop.tahun) + (d.kop.semester ? ' ' + esc(d.kop.semester) : '') : '') + '</div>' +
    '<p style="font-size:10pt;margin:0 0 6px">Jumlah layanan: <b>' + k.total + '</b>' + (perK ? ' (' + esc(perK) + ')' : '') + (d.terpotong ? ' · <i>daftar dipotong pada ' + d.rows.length + ' baris, persempit periodenya</i>' : '') + '</p>' +
    dokTabel(['No', 'Tanggal', 'Jenis layanan', 'Sasaran / peserta', 'Topik', 'Hasil / tindak lanjut'], d.rows.map(function (r, i) { return [i + 1, fTgl(r.tanggal), r.jenis, r.sasaran + ' · ' + r.peserta, r.topik, [r.hasil, r.tindak ? 'Tindak lanjut: ' + r.tindak : ''].filter(Boolean).join('. ')]; }), ['8mm', '22mm', '30mm', '48mm', '', '']) +
    ttdCetak(ttdKepsek(), ttdOrang('Guru BK,', d.kop.pencetak), KOP && KOP.kota) + dokKaki(d.kop) + '</div>';
  cetakHtml(h, { judul: 'Jurnal layanan BK', ket: 'A4 mendatar', landscape: true });
}

// ── 2) Buku catatan layanan murid ──
ACT['dok-buku'] = function () {
  tutupModalAktif();
  P.dkM = null;
  dokForm('Buku catatan layanan murid', '<div class="note"><i class="bi bi-shield-lock"></i><div class="xs"><b>RAHASIA.</b> Dokumen ini memuat isi konseling. Hanya catatan yang menjadi kewenangan Anda yang ikut dicetak, dan pencetakan dicatat.</div></div>' +
    '<div class="field mt-12"><label for="dk-mq">Cari murid (nama atau NIS)</label><input class="input" id="dk-mq" type="search" autocomplete="off" placeholder="Ketik minimal 2 huruf"><div id="dk-mres" class="mt-8"></div><div id="dk-mpil" class="mt-8"></div></div>' + DOK_PER().replace(dokAwalBulan(), addDaysStr(-365)), function (m, mode) {
    if (!P.dkM) { toast('Pilih murid dulu.', 'err'); return; }
    const per = dokPer(m); if (!per) return;
    const btn = $(mode === 'csv' ? '#dk-csv' : '#dk-cetak', m.el);
    run(btn, api('bkdok.buku', { id_murid: P.dkM.id, dari: per.dari, sampai: per.sampai })).then(function (d) {
      if (mode === 'csv') {
        dokCsv([['Buku catatan layanan BK (RAHASIA)', d.murid.nama, 'NIS ' + d.murid.nis, d.murid.kelas, d.periode.dari + ' s.d. ' + d.periode.sampai], [], ['No', 'Tanggal', 'Jenis layanan', 'Topik', 'Asesmen', 'Catatan', 'Hasil', 'Rencana tindak lanjut', 'Guru BK']]
          .concat(d.rows.map(function (r, i) { return [i + 1, r.tanggal, r.jenis, r.topik, r.asesmen, r.catatan, r.hasil, r.tindak, r.oleh]; })), 'buku_catatan_' + d.murid.nis + '.csv');
        return;
      }
      m.close();
      siapKop().then(function () { cetakBuku(d); });
    }).catch(fail);
  });
  const q = $('#dk-mq');
  q.addEventListener('input', debounce(function () {
    const v = q.value.trim(), res = $('#dk-mres');
    if (v.length < 2) { res.innerHTML = ''; return; }
    apiC('murid.cari', { q: v }).then(function (rows) {
      P.dkHits = rows;
      res.innerHTML = rows.length ? rows.slice(0, 8).map(function (x, i) { return '<button type="button" class="btn sm block" style="justify-content:flex-start;margin-bottom:4px" data-act="dok-pilih" data-i="' + i + '">' + esc(x.nama) + ' · ' + esc(x.kelas || '') + ' · NIS ' + esc(x.nis || '') + '</button>'; }).join('') : '<div class="xs muted">Tidak ditemukan.</div>';
    }).catch(fail);
  }, 250));
};
function addDaysStr(n) { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); }
ACT['dok-pilih'] = function (el) {
  const x = (P.dkHits || [])[+el.dataset.i]; if (!x) return;
  P.dkM = x; $('#dk-mres').innerHTML = ''; $('#dk-mpil').innerHTML = '<span class="chip st-Dipantau"><i class="bi bi-person-check"></i> ' + esc(x.nama) + ' · ' + esc(x.kelas || '') + '</span>';
};
function cetakBuku(d) {
  const m = d.murid;
  const h = '<div class="pr-doc">' + dokPenanda('RAHASIA — HANYA UNTUK GURU BK') + kopCetak(d.kop) + '<h2 class="pr-title">BUKU CATATAN LAYANAN BIMBINGAN DAN KONSELING</h2><div class="pr-sub">Periode ' + esc(fTgl(d.periode.dari)) + ' s.d. ' + esc(fTgl(d.periode.sampai)) + '</div>' +
    '<table class="pr-tbl" style="width:auto"><tbody><tr><td>Nama murid</td><td>: <b>' + esc(m.nama) + '</b></td></tr><tr><td>NIS</td><td>: ' + esc(m.nis) + '</td></tr><tr><td>Kelas</td><td>: ' + esc(m.kelas) + '</td></tr></tbody></table>' +
    (d.disembunyikan ? '<p style="font-size:9pt"><i>' + d.disembunyikan + ' catatan tidak dicetak karena ditangani Guru BK lain.</i></p>' : '') +
    (d.rows.length ? d.rows.map(function (r, i) {
      const baris = function (a, b) { return b ? '<tr><td style="width:34mm;vertical-align:top">' + a + '</td><td style="white-space:pre-wrap">' + esc(b) + '</td></tr>' : ''; };
      return '<table class="pr-tbl" style="page-break-inside:avoid"><thead><tr><th colspan="2" style="text-align:left">' + (i + 1) + '. ' + esc(fTgl(r.tanggal)) + ' · ' + esc(r.jenis) + (r.kode ? ' · Kasus ' + esc(r.kode) : '') + '</th></tr></thead><tbody>' +
        baris('Topik', r.topik) + baris('Asesmen', r.asesmen) + baris('Catatan', r.catatan) + baris('Hasil / evaluasi', r.hasil) + baris('Rencana tindak lanjut', r.tindak) + baris('Guru BK', r.oleh) + '</tbody></table>';
    }).join('') : '<p style="text-align:center">Tidak ada catatan layanan pada periode ini.</p>') +
    ttdCetak('', ttdOrang('Guru BK,', d.kop.pencetak), KOP && KOP.kota) + dokKaki(d.kop) + '</div>';
  cetakHtml(h, { judul: 'Buku catatan layanan murid', ket: 'RAHASIA · A4 tegak' });
}

// ── 3) Rekap kasus dan rujukan (juga dari halaman Kasus) ──
ACT['dok-kasus'] = function () {
  tutupModalAktif();
  dokForm('Rekap kasus dan rujukan', DOK_PER().replace(dokAwalBulan(), addDaysStr(-90)) + '<div class="field"><label for="dk-st">Status kasus</label><select class="select" id="dk-st"><option value="">Semua status</option><option>Baru</option><option>Pembinaan Guru</option><option>Diproses</option><option>Dipantau</option><option>Selesai</option></select></div>', function (m, mode) {
    const per = dokPer(m); if (!per) return;
    const btn = $(mode === 'csv' ? '#dk-csv' : '#dk-cetak', m.el);
    run(btn, api('bkdok.rekapKasus', { dari: per.dari, sampai: per.sampai, status: $('#dk-st', m.el).value })).then(function (d) {
      if (mode === 'csv') {
        dokCsv([['Rekap kasus dan rujukan', d.kop.sekolah, d.periode.dari + ' s.d. ' + d.periode.sampai], [], ['No', 'Kode', 'Tanggal', 'NIS', 'Murid', 'Kelas', 'Kategori', 'Urgensi', 'Status', 'Pelapor', 'Penangani', 'Rujukan']]
          .concat(d.rows.map(function (r, i) { return [i + 1, r.kode, r.tanggal, r.nis, r.murid, r.kelas, r.kategori, r.urgensi, r.status, r.pelapor, r.penangani, r.rujukan]; })), 'rekap_kasus_' + d.periode.dari + '_' + d.periode.sampai + '.csv');
        return;
      }
      m.close();
      siapKop().then(function () { cetakRekapKasus(d); });
    }).catch(fail);
  });
};
function cetakRekapKasus(d) {
  const perS = Object.keys(d.ringkas.perStatus).map(function (x) { return x + ': ' + d.ringkas.perStatus[x]; }).join(' · ');
  const h = '<div class="pr-doc">' + dokPenanda('RAHASIA') + kopCetak(d.kop) + '<h2 class="pr-title">REKAP KASUS DAN RUJUKAN</h2><div class="pr-sub">Periode ' + esc(fTgl(d.periode.dari)) + ' s.d. ' + esc(fTgl(d.periode.sampai)) + '</div>' +
    '<p style="font-size:10pt;margin:0 0 6px">Jumlah kasus: <b>' + d.ringkas.total + '</b>' + (perS ? ' (' + esc(perS) + ')' : '') + (d.terpotong ? ' · <i>daftar dipotong, persempit periodenya</i>' : '') + '</p>' +
    dokTabel(['No', 'Kode', 'Tanggal', 'Murid', 'Kelas', 'Kategori', 'Urgensi', 'Status', 'Penangani', 'Rujukan'], d.rows.map(function (r, i) { return [i + 1, r.kode, fTgl(r.tanggal), r.murid, r.kelas, r.kategori, r.urgensi, r.status, r.penangani, r.rujukan]; }), ['8mm', '22mm', '22mm', '', '16mm', '', '16mm', '18mm', '', '']) +
    ttdCetak(ttdKepsek(), ttdOrang('Guru BK,', d.kop.pencetak), KOP && KOP.kota) + dokKaki(d.kop) + '</div>';
  cetakHtml(h, { judul: 'Rekap kasus dan rujukan', ket: 'A4 mendatar', landscape: true });
}

// ── 4) Berita acara dari satu catatan layanan (format umum, isian dikosongkan bila belum ada) ──
ACT['dok-berita'] = function () {
  const x = P.lyf && P.lyf.x; if (!x) return;
  api('bkdok.catat', { id: x.id }).then(function () { return siapKop(); }).then(function () { cetakBerita(x); }).catch(fail);
};
function cetakBerita(x) {
  const judul = 'BERITA ACARA ' + (DOK_BERITA[x.jenis_layanan] || String(x.jenis_layanan).toUpperCase());
  const titik = function (n) { return '<span style="display:inline-block;min-width:' + (n || 40) + 'mm;border-bottom:1px dotted #000">&nbsp;</span>'; };
  const hari = x.tanggal ? tglPanjang(x.tanggal) : '';
  const murid = (x.pesertaList || []).map(function (p) { return esc(p.nama) + ' (' + esc(p.kelas || '-') + (p.nis ? ', NIS ' + esc(p.nis) : '') + ')'; }).join('; ') || '…………………………';
  const kosong = Array.from({ length: 6 }).map(function (_, i) { return ['<br>' + (i + 1), '', '', '']; });
  const kotak = function (jd, isi, n) { return '<p style="margin:10px 0 2px"><b>' + jd + '</b></p>' + (isi ? '<div style="white-space:pre-wrap;font-size:10.5pt">' + esc(isi) + '</div>' : Array.from({ length: n || 3 }).map(function () { return '<div style="border-bottom:1px dotted #000;height:7mm"></div>'; }).join('')); };
  const h = '<div class="pr-doc">' + dokPenanda('RAHASIA') + kopCetak() + '<h2 class="pr-title">' + esc(judul) + '</h2><div class="pr-sub">Nomor: ' + titik(50) + '</div>' +
    '<p style="font-size:10.5pt;line-height:1.5;text-align:justify">Pada hari ini ' + (hari ? '<b>' + esc(hari) + '</b>' : titik(35)) + ', bertempat di ' + titik(55) + ', telah dilaksanakan <b>' + esc(String(x.jenis_layanan).toLowerCase()) + '</b> mengenai murid: ' + murid + '.</p>' +
    '<p style="margin:10px 0 4px"><b>Pihak yang hadir</b></p>' +
    dokTabel(['No', 'Nama', 'Jabatan / hubungan', 'Tanda tangan'], kosong.map(function (r, i) { return [(i + 1), '', '', '']; }), ['10mm', '', '55mm', '40mm']).replace(/<td>/g, '<td style="height:9mm">') +
    kotak('Pokok pembahasan', x.topik, 3) + kotak('Hasil / kesepakatan', x.hasil, 4) + kotak('Tindak lanjut', x.rencana_tindak, 3) +
    '<p style="font-size:10.5pt;margin-top:10px">Demikian berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>' +
    ttdCetak(ttdOrang('Orang tua / wali / pihak terkait,', ''), ttdOrang('Guru BK,', S.user && S.user.nama || ''), KOP && KOP.kota) + dokKaki({ pencetak: S.user && S.user.nama || '' }) + '</div>';
  cetakHtml(h, { judul: judul.charAt(0) + judul.substr(1).toLowerCase(), ket: 'RAHASIA · A4 tegak' });
}
