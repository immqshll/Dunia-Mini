# Dunia Mini

Game simulasi dewa 2D bergaya piksel dalam satu berkas `index.html`, tanpa pustaka atau gambar dari luar. Buka berkasnya di peramban HP atau komputer.

Kamu membentuk alam, melepas 20 manusia, lalu hanya bisa memengaruhi dunia lewat satu orang pilihan yang diberi satu anugerah.

## Kepercayaan

Perbuatan orang pilihan bisa menjadi ajaran. Tiap desa menafsirkannya sendiri, dan tafsirnya bergeser menurut watak pemimpin serta nasib desanya. Kalau dua tafsir terlalu jauh berbeda, ajarannya pecah menjadi aliran. Doa tidak pernah dijawab langsung: orang menilai sendiri dari keadaan setahun kemudian. Pertanda langit terjadi sendiri, dan maknanya dibuat oleh yang melihat.

## Peradaban

Setelah besi masih ada delapan penemuan: roda, tulisan, perahu layar, mesin cetak, mesiu, ilmu kedokteran, mesin uap, dan listrik. Satu orang hanya sanggup mengingat sebagian ilmu, jadi ilmu yang jarang dipakai bisa mati bersama pemiliknya, kecuali sempat ditulis. Desa berdagang, bersekutu, membuka tambang, merusak tanahnya, menulis hukum, dan membentuk kebiasaan menurut pengalamannya sendiri.

## Rak dunia

Sampai enam dunia tersimpan di perangkat (IndexedDB, basis data `dunia-mini`): kunci `rak` berisi daftarnya, dan `dunia:<nomor>` berisi dunianya. Simpanan lama di kunci `utama` dipindahkan ke rak dalam satu transaksi. Satu dunia bisa diekspor menjadi berkas `.json` dan diimpor lagi. Di halaman Claude, ekspor memakai izin `downloads`; di tempat lain memakai unduhan biasa.

## Dunia yang tumbuh

Batas penduduk, jumlah desa, dan daya tampung mengikuti tingkat ilmu rata-rata semua desa: sekitar 85 orang di zaman batu sampai 600 di zaman modern. Batasnya bergeser paling cepat 1 orang per tahun saat naik dan 1 orang per 2 tahun saat turun, jadi dunia lama pun menyesuaikan diri tanpa kematian mendadak.

Desa disebut dusun, desa, kota kecil, atau kota menurut jumlah warganya. Tanah di sekitarnya hanya sanggup memberi makan sejumlah orang, jadi kota hidup dari kiriman desa lain, dan ia yang lebih dulu kelaparan kalau jalannya terputus. Riwayat memakai sebutan yang berlaku saat kejadiannya.

## Pengaruh, perang, dan takhta

Pengaruh orang pilihan sampai ke desa sekerajaan, sekutu, mitra dagang, lalu desa yang dekat, dan jejaknya bertahan sekitar 40 tahun setelah ia wafat. Tiap keputusan perang dan pemberontakan dihitung dua kali dengan angka acak yang sama, dengan dan tanpa dia. Kalau hasilnya berbeda, itulah yang dicatat sebagai perubahan karena dia.

Perang punya sembilan sebab dan empat bentuk: penyerbuan, perang terbuka, pengepungan, dan perang antarpersekutuan. Damai punya syarat: ganti rugi, pembagian wilayah, pernikahan, atau perjanjian yang bisa dilanggar. Takhta berpindah lewat keturunan, pilihan warga, atau perebutan, dan kerajaan memakai nama wangsa yang tidak pernah berulang.

## Kisah dan suasana

Sebelum melepas manusia, kamu bisa mengatur watak mereka, dan watak itu menurun ke semua keturunannya. Kejadian besar bisa menjadi legenda setelah saksinya meninggal, lalu berubah sedikit demi sedikit setiap diceritakan ulang. Tempat istimewa ditemukan oleh orang yang berkelana, atau lahir dari sejarah: makam, reruntuhan, dan bekas medan perang.

Lembar **Akibat** menyusuri semua kejadian yang berakar pada satu anugerah. Kalau sebuah kejadian punya beberapa sebab, pengaruhnya dibagi rata, dan melemah di setiap langkah. **Putar ulang** memutar rekaman desa tiap 10 tahun di atas peta. Rekaman menyimpan desa, penduduk, zaman, dan kerajaan, sedangkan hutannya digambar seperti sekarang.

Musiknya dihitung langsung oleh peramban tanpa berkas suara, dan angka acaknya terpisah dari benih dunia.

## Waktu

Satu langkah simulasi adalah satu musim. Pada kecepatan Lambat, satu musim diwakili satu hari penuh: pagi, siang, sore, lalu malam. Siang, malam, dan kegiatan sehari-hari hanya tampilan, sedangkan musim memengaruhi hasil kerja, kelahiran, dan kesehatan.

## Susunan kode

`index.html` punya tiga bagian `<script>`:

1. `konfigurasi`: objek `CONFIG` berisi semua angka penyeimbang.
2. `simulasi`: objek `Sim`, tidak menyentuh layar. Satu panggilan `Sim.langkah(dunia)` = 3 bulan.
3. `tampilan`: `Gambar`, `Peta`, `Kegiatan`, `Hidup`, dan `UI` (termasuk `Putar`, `Musik`, `Lapis`, dan `Simpan`).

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
| Batas penduduk dan kota | `CONFIG.manusia.maks`, `CONFIG.desa`, `CONFIG.kota`, dan `BANGUNAN` |
| Sebab dan bentuk perang, syarat damai | `alasanPerang`, `BENTUK_PERANG`, `syaratDamai`, dan `CONFIG.perang.alasan` |
| Jangkauan orang pilihan | `CONFIG.jangkauan` dan `sistemPengaruh` |
| Lapisan peta | `JENIS` di dalam `Lapis` |
| Legenda dan tempat istimewa | `JENIS_LEGENDA`, `TEMPAT`, `CONFIG.legenda`, dan `CONFIG.tempat` |
| Alat musik dan bunyi tanda | `ALAT` dan `TANDA` di dalam `Musik` |
| Pengaruh musim | `CONFIG.musim` |
| Kegiatan kecil sehari-hari (hanya tampilan) | `Kegiatan.DAFTAR` |
| Perubahan bentuk simpanan | naikkan `CONFIG.versi`, lalu tambah satu entri di `NAIK_VERSI` |
| Lembar informasi | `LEMBAR` |

## Uji

```
node uji/uji-simulasi.js            # semua, sekitar 11 menit
node uji/uji-simulasi.js tahan      # bertahan 1.000 tahun, sebab kejadian, aturan pernikahan
node uji/uji-simulasi.js sama       # hasil sama di semua kecepatan dan setelah disimpan
node uji/uji-simulasi.js manusia    # sifat turunan, pekerjaan, musim, favorit, dan simpanan lama
node uji/uji-simulasi.js percaya    # aturan satu orang pilihan, doa, ajaran, aliran, dan pertanda
node uji/uji-simulasi.js peradaban  # 5.000 tahun: zaman, dagang, wabah, hukum, ilmu yang hilang, dan pulau seberang
node uji/uji-simulasi.js kisah      # legenda, tempat, rekaman, jalur akibat, dan watak manusia pertama
node uji/uji-simulasi.js tumbuh     # 6 dunia x 8.000 tahun, kota, berkas ekspor, dan simpanan versi 5
node uji/uji-simulasi.js gaya       # 12 dunia x 3.000 tahun: tanpa orang pilihan, pembawa damai, dan tiran
node uji/uji-simulasi.js anugerah   # anugerah sama, sifat berbeda, akibat berbeda
```
