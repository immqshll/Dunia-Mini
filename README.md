# Dunia Mini

Game simulasi dewa 2D bergaya piksel dalam satu berkas `index.html`, tanpa pustaka atau gambar dari luar. Buka berkasnya di peramban HP atau komputer.

Kamu membentuk alam, melepas 20 manusia, lalu hanya bisa memengaruhi dunia lewat satu orang pilihan yang diberi satu anugerah.

## Kepercayaan

Perbuatan orang pilihan bisa menjadi ajaran. Tiap desa menafsirkannya sendiri, dan tafsirnya bergeser menurut watak pemimpin serta nasib desanya. Kalau dua tafsir terlalu jauh berbeda, ajarannya pecah menjadi aliran. Doa tidak pernah dijawab langsung: orang menilai sendiri dari keadaan setahun kemudian. Pertanda langit terjadi sendiri, dan maknanya dibuat oleh yang melihat.

## Peradaban

Setelah besi masih ada delapan penemuan: roda, tulisan, perahu layar, mesin cetak, mesiu, ilmu kedokteran, mesin uap, dan listrik. Satu orang hanya sanggup mengingat sebagian ilmu, jadi ilmu yang jarang dipakai bisa mati bersama pemiliknya, kecuali sempat ditulis. Desa berdagang, bersekutu, membuka tambang, merusak tanahnya, menulis hukum, dan membentuk kebiasaan menurut pengalamannya sendiri.

## Waktu

Satu langkah simulasi adalah satu musim. Pada kecepatan Lambat, satu musim diwakili satu hari penuh: pagi, siang, sore, lalu malam. Siang, malam, dan kegiatan sehari-hari hanya tampilan, sedangkan musim memengaruhi hasil kerja, kelahiran, dan kesehatan.

## Susunan kode

`index.html` punya tiga bagian `<script>`:

1. `konfigurasi`: objek `CONFIG` berisi semua angka penyeimbang.
2. `simulasi`: objek `Sim`, tidak menyentuh layar. Satu panggilan `Sim.langkah(dunia)` = 3 bulan.
3. `tampilan`: `Gambar`, `Peta`, `Kegiatan`, `Hidup`, dan `UI`.

Tempat menambah isi:

| Yang ditambah | Tempatnya |
| --- | --- |
| Tindakan manusia | `AKSI` |
| Anugerah | `ANUGERAH` dan `JENIS_ANUGERAH` |
| Gambar mimpi, isi doa, pertanda langit | `MIMPI`, `DOA`, dan `PERTANDA` |
| Ajaran dan aliran | `TEMA_AJARAN`, `KATA_AJARAN`, dan `CONFIG.percaya` |
| Penemuan | `PENEMUAN` dan `CONFIG.penemuan` |
| Sistem yang berjalan tiap langkah | `SISTEM` |
| Pekerjaan | `PEKERJAAN` dan `CONFIG.kerja` |
| Hukum, kebiasaan, barang dagang, jenis tambang | `HUKUM`, `BUDAYA`, `BARANG`, dan `JENIS_TAMBANG` |
| Zaman | `NAMA_ZAMAN`, `zamanDari`, dan `RUMAH` untuk gambarnya |
| Pengaruh musim | `CONFIG.musim` |
| Kegiatan kecil sehari-hari (hanya tampilan) | `Kegiatan.DAFTAR` |
| Perubahan bentuk simpanan | naikkan `CONFIG.versi`, lalu tambah satu entri di `NAIK_VERSI` |
| Lembar informasi | `LEMBAR` |

## Uji

```
node uji/uji-simulasi.js            # semua, sekitar 4 menit
node uji/uji-simulasi.js tahan      # bertahan 1.000 tahun, sebab kejadian, aturan pernikahan
node uji/uji-simulasi.js sama       # hasil sama di semua kecepatan dan setelah disimpan
node uji/uji-simulasi.js manusia    # sifat turunan, pekerjaan, musim, favorit, dan simpanan lama
node uji/uji-simulasi.js percaya    # aturan satu orang pilihan, doa, ajaran, aliran, dan pertanda
node uji/uji-simulasi.js peradaban  # 5.000 tahun: zaman, dagang, wabah, hukum, ilmu yang hilang, dan pulau seberang
node uji/uji-simulasi.js anugerah   # anugerah sama, sifat berbeda, akibat berbeda
```
