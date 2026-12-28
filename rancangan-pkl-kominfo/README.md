# Konteks dan rancangan sistem pemantauan PKL

Dokumen ini menjadi sumber konteks untuk perancangan antarmuka dan pengembangan backend pada tahap berikutnya. Isinya merangkum kebutuhan yang disampaikan pemilik produk, usulan fitur, alur kerja, batasan, serta keputusan yang belum ditetapkan. Rancangan skema basis data awal tersedia di [DATABASE.md](DATABASE.md); rancangan itu belum memilih mesin basis data atau menjadi implementasi backend.

## 1. Ringkasan produk

Sistem yang direncanakan adalah aplikasi web semi-ERP untuk membantu instansi Kominfo Kabupaten Bojonegoro mengelola kegiatan siswa PKL atau magang. Sistem menyatukan informasi peserta, absensi, aktivitas harian, proyek, milestone, dan laporan dalam satu tempat.

Pengelola dan pembimbing dapat memantau perkembangan peserta serta meninjau catatan dan laporan. Peserta dapat mencatat kehadiran dan mengisi progres kegiatannya. AI membantu merangkum bukti dan menyusun draf analisis, sedangkan penilaian, persetujuan, koreksi, dan keputusan akhir tetap dilakukan manusia.

**Tujuan utama:** membuat perkembangan dan aktivitas setiap peserta mudah ditinjau berdasarkan catatan yang terkumpul, tanpa menjadikan keluaran AI sebagai penentu keputusan.

## 2. Konteks percakapan dan kebutuhan pemilik produk

Pemilik produk meminta rancangan sebuah situs web, bukan desain visual final dan bukan pengerjaan backend. Hasil rancangan perlu disimpan dalam folder agar dapat menjadi konteks bagi agen atau tim lain yang kelak mengerjakan desain antarmuka maupun backend.

Kebutuhan yang disebutkan:

- Memantau progres dan aktivitas siswa PKL atau magang di instansi Kominfo Kabupaten Bojonegoro.
- Melihat progres harian setiap peserta.
- Melihat proyek yang sedang dibuat dan milestone proyek.
- Mencatat absensi masuk dan pulang serta status kehadiran.
- Melihat informasi tiap peserta, termasuk lama magang, hari yang telah berlalu, dan proyek yang telah dibuat.
- Menyusun laporan untuk setiap peserta dengan bantuan AI untuk menganalisis catatan dan menyusun kesimpulan atau hasil.
- Memastikan keputusan akhir tetap berada pada manusia.
- Mengusulkan fitur tambahan yang mendukung kebutuhan tersebut.
- Menyimpan seluruh konteks dan ide dalam berkas Markdown agar dapat dipakai untuk pekerjaan berikutnya.

Nama sistem, kebijakan operasional, struktur unit kerja, jadwal, jumlah peserta, aturan penilaian, dan teknologi yang akan digunakan belum ditetapkan.

## 3. Pengguna dan hak akses awal

Peran berikut adalah usulan awal. Pengelola sistem perlu mengonfirmasi nama jabatan dan batas aksesnya sebelum implementasi.

| Peran | Tanggung jawab dan akses yang diusulkan |
|---|---|
| Pengelola program | Mengelola periode PKL, peserta, penempatan, pembimbing, jadwal, dan konfigurasi program. Dapat melihat ringkasan seluruh peserta sesuai kewenangannya. |
| Pembimbing | Memantau peserta yang dibimbing, meninjau progres, memberi umpan balik, memvalidasi catatan, serta menyusun atau menyetujui laporan. |
| Peserta PKL/magang | Melihat profil dan jadwal sendiri, mencatat kehadiran, mengisi progres, memperbarui proyek, dan membaca umpan balik yang ditujukan kepadanya. |
| Pimpinan atau peninjau | Melihat ringkasan dan laporan yang telah disetujui. Hak untuk mengubah data tidak diberikan secara bawaan. |
| Administrator teknis | Mengelola akun dan akses teknis. Akses ke isi laporan pribadi sebaiknya dibatasi dan dicatat. |

Prinsip akses: setiap orang hanya melihat data yang diperlukan untuk tugasnya. Pembimbing sebaiknya hanya mengakses peserta yang berada dalam tanggung jawabnya, kecuali ada kewenangan tambahan yang ditetapkan pengelola.

## 4. Modul dan fitur

### 4.1 Ringkasan program

Halaman ringkasan menampilkan kondisi program pada periode yang dipilih, misalnya jumlah peserta aktif, kehadiran hari ini, catatan progres yang menunggu tinjauan, proyek berjalan, dan milestone yang mendekati tenggat. Angka harus dapat ditelusuri ke daftar atau catatan sumbernya.

Filter yang disarankan: periode PKL, unit atau bidang, pembimbing, status peserta, dan rentang tanggal. Jangan menampilkan peringkat peserta secara bawaan.

### 4.2 Data peserta dan masa PKL

Profil peserta memuat informasi seperlunya untuk administrasi dan pembimbingan:

- Identitas dan kontak yang memang dibutuhkan.
- Asal sekolah atau perguruan tinggi, program keahlian, periode, unit penempatan, dan pembimbing.
- Tanggal mulai dan selesai yang direncanakan.
- Status program, misalnya akan dimulai, aktif, selesai, atau dibatalkan.
- Ringkasan kehadiran, progres yang tercatat, dan proyek yang terkait.

Lama PKL dihitung dari tanggal mulai dan tanggal acuan. Antarmuka perlu membedakan hari kalender yang berlalu dari hari kerja atau hari kehadiran. Rumus resmi belum ditentukan; jangan menyamakan keduanya tanpa aturan yang disepakati.

### 4.3 Kehadiran dan absensi

Peserta mencatat waktu masuk dan pulang. Pembimbing atau pengelola dapat meninjau catatan, memberi koreksi dengan alasan, serta memeriksa perubahan. Status seperti hadir, izin, sakit, terlambat, pulang lebih awal, atau belum tercatat harus mengikuti kebijakan instansi.

Usulan alur:

1. Peserta membuka halaman absensi dan mencatat masuk.
2. Sistem menyimpan waktu beserta sumber pencatatan dan status verifikasinya.
3. Peserta mencatat pulang pada akhir kegiatan.
4. Peserta mengajukan koreksi jika lupa atau salah mencatat; pembimbing atau pengelola meninjau pengajuan itu.
5. Pengelola melihat rekap berdasarkan peserta, tanggal, periode, dan status.

Jangan menetapkan pemindaian wajah, pelacakan lokasi, atau pengumpulan lokasi terus-menerus sebagai cara bawaan. Jika verifikasi lokasi memang diperlukan, instansi harus menyetujui tujuan, cakupan, masa simpan, dan mekanisme alternatifnya terlebih dahulu.

### 4.4 Catatan progres harian

Setiap entri harian dapat memuat tanggal, kegiatan, hasil atau bukti kerja, kendala, rencana berikutnya, dan proyek terkait. Peserta dapat menyimpan draf lalu mengirimnya untuk ditinjau. Pembimbing memberi komentar dan menandai apakah catatan sudah ditinjau atau perlu diperbaiki.

Sistem sebaiknya membedakan status draf, dikirim, perlu revisi, dan disetujui. Riwayat perubahan penting dipertahankan agar koreksi tidak menghapus catatan sebelumnya.

### 4.5 Proyek dan milestone

Proyek memuat judul, tujuan, ringkasan, peserta yang terlibat, pembimbing, tanggal, status, dan hasil atau tautan bukti. Milestone memuat nama tahap, kriteria selesai, tenggat, penanggung jawab, status, catatan kemajuan, dan bukti penyelesaian.

Status yang dapat dipertimbangkan: direncanakan, berjalan, menunggu tinjauan, selesai, tertunda, atau dibatalkan. Status dan definisinya perlu diseragamkan. Perubahan tenggat atau ruang lingkup sebaiknya menyimpan alasan dan pihak yang mengubahnya.

### 4.6 Laporan peserta

Laporan individu merangkum periode, data kehadiran, progres harian, proyek dan milestone, umpan balik pembimbing, kendala, serta hasil yang didukung bukti. Pembimbing dapat menyunting draf, memberi catatan, dan menyetujui laporan akhir.

Sediakan tampilan laporan yang dapat dibaca di web. Ekspor PDF atau format lain merupakan usulan yang perlu dikonfirmasi. Laporan harus menunjukkan rentang data yang digunakan dan waktu terakhir diperbarui.

### 4.7 Bantuan AI

AI dapat membantu pembimbing dengan:

- Merangkum catatan harian dan umpan balik untuk rentang tanggal tertentu.
- Mengelompokkan tema pekerjaan, kendala berulang, dan milestone yang belum memiliki bukti penyelesaian.
- Menyusun draf narasi laporan berdasarkan data yang dapat diakses.
- Menandai informasi yang kosong, tidak konsisten, atau perlu diperiksa manusia.
- Menyusun pertanyaan tindak lanjut untuk pembimbing, bukan memberi keputusan otomatis.

Setiap keluaran AI harus:

- Ditandai jelas sebagai draf atau saran AI.
- Menyertakan rentang waktu dan tautan ke catatan sumber yang mendasari ringkasan.
- Memisahkan fakta tercatat dari interpretasi atau saran.
- Dapat disunting, ditolak, atau dikoreksi oleh pembimbing.
- Menyimpan siapa yang meninjau dan menyetujui versi akhir.
- Tidak menetapkan kelulusan, nilai akhir, disiplin, atau keputusan kepegawaian secara otomatis.
- Tidak mengisi data yang tidak tersedia dengan tebakan. Jika bukti tidak cukup, AI harus menyatakan keterbatasan.

Penerapan AI bergantung pada persetujuan instansi mengenai penyedia, lokasi pemrosesan, data yang boleh dikirim, masa simpan, dan akses. Data pribadi tidak boleh dikirim ke layanan AI eksternal sebelum dasar penggunaan dan perlindungannya disetujui.

## 5. Alur kerja utama

### Pengelola menyiapkan periode

Pengelola membuat periode PKL, memasukkan peserta, menentukan pembimbing dan unit penempatan, lalu menetapkan tanggal serta aturan jadwal yang berlaku. Data dapat dimasukkan secara manual; impor berkas merupakan usulan untuk dikonfirmasi.

### Peserta menjalani kegiatan

Peserta mencatat kehadiran, mengisi progres harian, memperbarui proyek atau milestone, dan menanggapi umpan balik. Sistem menunjukkan catatan yang belum dikirim atau perlu diperbaiki.

### Pembimbing memantau

Pembimbing melihat aktivitas peserta yang ditugaskan kepadanya, meninjau kehadiran dan progres, memberi umpan balik, serta menindaklanjuti kendala. Ringkasan AI dapat membantu peninjauan, tetapi pembimbing tetap memeriksa bukti sumber.

### Laporan disusun dan disetujui

Pembimbing memilih periode dan peserta, membuat draf laporan dari catatan yang tersedia, memeriksa ringkasan AI dan sumbernya, memperbaiki isi, lalu menyetujui laporan. Sistem mempertahankan status draf dan versi yang telah disetujui.

## 6. Peta halaman untuk tim desain

Daftar ini menjelaskan kebutuhan fungsi, bukan tata letak visual.

1. Masuk dan pemulihan akses.
2. Ringkasan program.
3. Daftar peserta dengan pencarian dan filter.
4. Profil peserta dengan tab ringkasan, kehadiran, progres, proyek, dan laporan.
5. Formulir catatan progres harian.
6. Daftar dan detail proyek beserta milestone.
7. Absensi hari ini dan riwayat kehadiran.
8. Kotak tinjauan pembimbing untuk catatan, koreksi absensi, dan laporan.
9. Penyusunan laporan individu dengan sumber data dan draf AI.
10. Pengaturan periode, jadwal, unit, pembimbing, akun, dan hak akses.

Tampilan perlu berfungsi pada komputer dan ponsel. Peserta mungkin mengisi absensi atau progres dari ponsel, sedangkan pembimbing memeriksa rekap dan laporan dari layar yang lebih lebar. Detail visual, identitas merek, warna, tipografi, serta komponen desain belum ditetapkan.

## 7. Usulan fitur tambahan

Fitur berikut belum diminta secara eksplisit, tetapi dapat mengurangi pekerjaan tindak lanjut:

- Pengingat yang dapat diatur untuk peserta yang belum mengisi catatan harian atau absensi, serta pembimbing yang memiliki tinjauan tertunda.
- Pusat tindak lanjut yang menampilkan kendala, milestone terlambat, koreksi absensi, dan laporan yang menunggu persetujuan.
- Riwayat aktivitas yang mencatat perubahan penting pada absensi, proyek, laporan, dan hak akses.
- Bukti kerja melalui lampiran atau tautan, dengan batas jenis dan ukuran berkas serta pemindaian keamanan yang sesuai.
- Umpan balik berkala dari pembimbing yang dapat ditinjau peserta dan dimasukkan ke laporan.
- Ekspor dan arsip rekap sesuai format administrasi instansi setelah format dan izin akses disepakati.
- Impor data peserta dengan pemeriksaan duplikasi dan pratinjau sebelum data disimpan.
- Pencarian dan filter untuk menemukan peserta, proyek, serta laporan tanpa membuka data di luar kewenangan pengguna.

Prioritas awal yang disarankan: data periode dan peserta, hak akses, absensi, progres harian, proyek dan milestone, tinjauan pembimbing, serta laporan dasar. Pengingat dan ekspor dapat menyusul setelah alur inti disepakati. Fitur AI sebaiknya dimulai sebagai pembuat ringkasan yang merujuk catatan, bukan penilai otomatis.

## 8. Rancangan skema basis data

Rancangan entitas, atribut, kunci, hubungan, dan aturan integritas awal ada di [DATABASE.md](DATABASE.md). Skema tersebut memakai model relasional agar hubungan peserta, periode, kehadiran, progres, proyek, dan laporan dapat ditelusuri. Rancangan ini belum memilih produk basis data dan perlu disesuaikan setelah aturan operasional pada bagian 11 dikonfirmasi.

## 9. Privasi, keamanan, dan tata kelola

Sistem akan menyimpan data peserta dan catatan aktivitas. Sebelum peluncuran, instansi perlu menetapkan dasar dan tujuan pengumpulan data, pihak yang boleh mengaksesnya, masa simpan, tata cara koreksi, serta prosedur penghapusan atau pengarsipan.

Persyaratan yang disarankan:

- Terapkan hak akses berdasarkan peran dan penugasan.
- Lindungi data saat dikirim dan disimpan; terapkan pengelolaan rahasia akun dan pemulihan akses.
- Catat perubahan penting dan tinjauan laporan.
- Batasi lampiran pada kebutuhan program; tentukan batas ukuran dan masa simpannya.
- Sediakan cara koreksi data yang dapat dilacak.
- Hindari menampilkan data pribadi yang tidak diperlukan pada ringkasan atau ekspor.
- Tentukan prosedur penanganan insiden dan pencadangan.
- Jangan menganggap catatan AI sebagai bukti primer. Tautkan kesimpulan ke data yang dibuat atau diverifikasi pengguna.

Ketentuan hukum dan kebijakan internal yang berlaku harus ditinjau oleh pihak berwenang di instansi sebelum data nyata dimasukkan ke sistem.

## 10. Prinsip rancangan dan ukuran keberhasilan

Antarmuka sebaiknya mengutamakan kejelasan status dan tindakan berikutnya. Gunakan istilah yang konsisten: **peserta**, **pembimbing**, **periode PKL**, **kehadiran**, **progres harian**, **proyek**, **milestone**, **laporan**, dan **draf AI**. Label aksi menggunakan kata kerja, seperti “Simpan progres”, “Kirim untuk ditinjau”, dan “Setujui laporan”.

Ukuran keberhasilan yang dapat dievaluasi setelah aturan operasional disepakati:

- Pembimbing dapat menemukan status peserta dan catatan yang perlu ditinjau.
- Peserta dapat mengisi absensi dan progres tanpa bantuan berulang.
- Laporan dapat ditelusuri ke catatan sumber dan riwayat persetujuannya.
- Koreksi absensi dan perubahan proyek memiliki alasan serta jejak perubahan.
- Pengguna memahami bahwa keluaran AI adalah draf yang perlu ditinjau.

Target angka belum ditetapkan. Jangan mengarang sasaran persentase atau waktu respons sebagai komitmen produk.

## 11. Keputusan yang perlu dikonfirmasi

Sebelum desain dan implementasi, pemilik produk atau instansi perlu menetapkan:

1. Siapa pengguna resmi dan bagaimana nama perannya?
2. Apakah sistem mengelola satu periode aktif atau beberapa periode sekaligus?
3. Bagaimana jadwal, hari kerja, toleransi keterlambatan, izin, sakit, dan koreksi absensi dihitung?
4. Apakah absensi cukup dicatat melalui akun, atau perlu metode verifikasi tambahan?
5. Informasi identitas peserta apa yang benar-benar harus disimpan?
6. Apakah peserta bekerja sendiri atau dalam kelompok proyek?
7. Kriteria apa yang dipakai untuk menilai laporan atau hasil PKL, dan siapa yang menyetujuinya?
8. Format laporan, rekap, atau dokumen administrasi apa yang harus didukung?
9. Apakah perlu notifikasi, dan melalui kanal apa?
10. Apakah AI boleh menggunakan layanan eksternal? Data apa yang boleh diproses?
11. Berapa lama data kehadiran, progres, lampiran, dan laporan harus disimpan?
12. Apakah sistem perlu terhubung dengan akun, sistem, atau sumber data instansi lain?
13. Siapa yang mengelola akun dan menangani permintaan koreksi atau insiden?
14. Apakah diperlukan akses sekolah atau wali peserta? Jika ya, data dan kewenangannya apa?

Sampai jawaban tersedia, fitur yang bergantung pada kebijakan tersebut harus dianggap usulan, bukan ketentuan tetap.

## 12. Panduan serah terima

**Untuk agen desain antarmuka:** gunakan bagian 1 sampai 7 sebagai konteks produk dan daftar alur. Buat rancangan visual serta prototipe tanpa mengubah batas bahwa manusia menyetujui laporan dan keputusan akhir. Tandai keputusan yang belum dikonfirmasi, khususnya aturan absensi, data identitas, dan cara verifikasi.

**Untuk agen backend:** gunakan [DATABASE.md](DATABASE.md) sebagai rancangan skema awal dan bagian 9 sebagai konteks perlindungan data. Tetapkan mesin basis data dan migrasi setelah aturan di bagian 11 dikonfirmasi. Terapkan otorisasi di sisi server, jejak perubahan, serta persetujuan manusia untuk laporan.

**Batas lingkup dokumen ini:** belum mencakup kode, desain visual final, migrasi basis data siap pakai, kontrak API, pilihan teknologi, estimasi biaya, atau kebijakan resmi instansi.
