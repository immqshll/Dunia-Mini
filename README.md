# Dunia Mini

Game simulasi dewa 2D bergaya piksel dalam satu berkas `index.html`, tanpa pustaka atau gambar dari luar. Buka berkasnya di peramban HP atau komputer.

Kamu membentuk alam, melepas 20 manusia, lalu hanya bisa memengaruhi dunia lewat satu orang pilihan yang diberi satu anugerah.

## Susunan kode

`index.html` punya tiga bagian `<script>`:

1. `konfigurasi`: objek `CONFIG` berisi semua angka penyeimbang.
2. `simulasi`: objek `Sim`, tidak menyentuh layar. Satu panggilan `Sim.langkah(dunia)` = 3 bulan.
3. `tampilan`: `Gambar`, `Peta`, `Hidup`, dan `UI`.

Tempat menambah isi:

| Yang ditambah | Tempatnya |
| --- | --- |
| Tindakan manusia | `AKSI` |
| Anugerah | `ANUGERAH` dan `JENIS_ANUGERAH` |
| Penemuan | `PENEMUAN` dan `CONFIG.penemuan` |
| Sistem yang berjalan tiap langkah | `SISTEM` |
| Sifat turunan (Fase 2) | `sifatLahir` |
| Lembar informasi | `LEMBAR` |

## Uji

```
node uji/uji-simulasi.js            # semua, sekitar 2 menit
node uji/uji-simulasi.js tahan      # bertahan 1.000 tahun, sebab kejadian, aturan pernikahan
node uji/uji-simulasi.js sama       # hasil sama di semua kecepatan dan setelah disimpan
node uji/uji-simulasi.js anugerah   # anugerah sama, sifat berbeda, akibat berbeda
```
