# Robofun Class Management System: Analisis dan Desain Sistem

![Status](https://img.shields.io/badge/Status-In_Active_Development-yellow?style=for-the-badge)

## 1. Deskripsi Sistem

### 1.1 Latar belakang

Robofun adalah lembaga pelatihan robotika anak yang mengajarkan perancangan bodi robot dengan Lego dan pemrograman gerakan robot. Kelas dibagi menjadi dua level, yaitu Pra Robotic dan Beginner/Advance. Saat ini penjadwalan dan booking dilakukan semi-manual lewat WhatsApp dan papan tulis. Akibatnya jadwal sulit disinkronkan, kapasitas kelas harus dicek ulang oleh Admin, bukti pembayaran tidak tersimpan rapi, dan kehadiran siswa dicatat terpisah. Robofun membutuhkan sistem berbasis web yang menyatukan seluruh proses tersebut.

### 1.2 Gambaran sistem yang diusulkan

Robofun Class Management System adalah sistem informasi berbasis web untuk mengelola penjadwalan, pendaftaran, booking, pembayaran, reschedule, dan kehadiran kelas robotika secara terintegrasi. Orang tua dapat melihat jadwal dan sisa kuota, melakukan booking, mengunggah bukti transfer, dan mengajukan reschedule. Admin memverifikasi pembayaran, menyetujui booking dan reschedule, serta mengelola data master. Teacher melihat jadwal mengajar dan mencatat kehadiran, lalu sistem otomatis memperbarui sisa pertemuan siswa.

Fungsi utama sistem:

1. Mengelola akun dan data master (siswa, orang tua, teacher, jadwal, sesi, level).
2. Menampilkan jadwal berdasarkan hari, sesi, dan level beserta sisa kuota.
3. Pendaftaran kelas trial (gratis, satu kali) dan kelas reguler.
4. Booking dengan validasi kapasitas maksimal 3 anak per kelompok teacher per sesi.
5. Pembayaran: unggah bukti transfer dan verifikasi oleh Admin.
6. Konfirmasi booking kepada orang tua.
7. Pengajuan dan persetujuan reschedule.
8. Pencatatan kehadiran oleh teacher.
9. Informasi sisa pertemuan dan masa berlaku paket.
10. Rekap jadwal, kuota, pembayaran, dan kehadiran untuk Admin.

### 1.3 Aturan bisnis

| No | Aturan | Keterangan |
| --- | --- | --- |
| 1 | Hari operasional | Senin sampai Sabtu |
| 2 | Sesi kelas | 10.30-11.30, 12.30-13.30, 14.00-15.00, 15.30-16.30, 17.00-18.00 WIB |
| 3 | Level | Pra Robotic dan Beginner/Advance |
| 4 | Jumlah teacher | 4 teacher, 2 teacher pada setiap level |
| 5 | Kapasitas kelas | Maksimal 3 anak per kelompok teacher per sesi |
| 6 | Paket reguler | 4 pertemuan dalam satu bulan |
| 7 | Pembayaran | Transfer bank sebelum tanggal 10 |
| 8 | Masa berlaku paket | 2 bulan |
| 9 | Bonus pertemuan | Pertemuan pada minggu ke-5 dapat menjadi bonus |
| 10 | Trial | Satu kali kesempatan trial gratis |
| 11 | Keterlambatan | Siswa terlambat tidak mendapat tambahan waktu |
| 12 | Reschedule | Dikonfirmasi sebelum sesi berlangsung dan jumlah pertemuan siswa tetap terjaga |

### 1.4 Pengguna sistem

| No | Pengguna | Peran dalam sistem |
| --- | --- | --- |
| 1 | Orang Tua atau Calon Siswa | Mendaftar, melihat jadwal, booking kelas, mengirim bukti pembayaran, mengajukan reschedule, melihat sisa pertemuan |
| 2 | Admin Robofun | Mengelola jadwal, data siswa, teacher, booking, dan pembayaran; memverifikasi dan mengonfirmasi |
| 3 | Teacher | Melihat jadwal mengajar dan daftar siswa, mencatat kehadiran |

## 2. Flowchart Dokumen

Flowchart dokumen menunjukkan perpindahan dokumen antara orang tua, Admin, dan Teacher pada sistem yang diusulkan.

| Kode | Dokumen | Pembuat | Penerima |
| --- | --- | --- | --- |
| DK-01 | Formulir Pendaftaran dan Booking | Orang Tua | Admin |
| DK-02 | Bukti Transfer | Orang Tua | Admin |
| DK-03 | Konfirmasi Booking | Admin | Orang Tua dan Teacher |
| DK-04 | Formulir Reschedule | Orang Tua | Admin |
| DK-05 | Daftar Hadir | Teacher | Admin |
| DK-06 | Laporan Rekap | Sistem | Admin |

```mermaid
flowchart TB
  subgraph OT[Orang Tua atau Calon Siswa]
    O1([Mulai]) --> O2[/DK-01 Formulir Pendaftaran dan Booking/]
    O3[/DK-02 Bukti Transfer/]
    O4[/DK-04 Formulir Reschedule/]
    O5[/Pemberitahuan dari Admin/]
  end
  subgraph AD[Admin Robofun]
    A1[Periksa pendaftaran dan kuota] --> A2{Kuota tersedia?}
    A2 -->|Tidak| A3[/Pemberitahuan sesi penuh/]
    A2 -->|Ya| A4[/Instruksi pembayaran/]
    A5[Verifikasi bukti transfer] --> A6{Valid?}
    A6 -->|Tidak| A7[/Permintaan kirim ulang bukti/]
    A6 -->|Ya| A8[/DK-03 Konfirmasi Booking/]
    A9[Periksa pengajuan reschedule] --> A10{Disetujui?}
    A10 -->|Ya| A11[/Jadwal pengganti/]
    A10 -->|Tidak| A12[/Penolakan reschedule/]
    A13[/DK-06 Laporan Rekap/] --> A14([Selesai])
  end
  subgraph TC[Teacher]
    T1[/Jadwal mengajar dan daftar siswa/] --> T2[Siswa mengikuti sesi] --> T3[/DK-05 Daftar Hadir/]
  end
  O2 --> A1
  A4 --> O3
  A7 --> O3
  O3 --> A5
  O4 --> A9
  A3 --> O5
  A8 --> O5
  A11 --> O5
  A12 --> O5
  A8 --> T1
  A11 --> T1
  T3 --> A13
```

## 3. Flowchart Sistem

Flowchart sistem menggambarkan alur proses di dalam aplikasi, termasuk validasi dan penyimpanan data. Setiap langkah penyimpanan menulis ke satu database Robofun, sedangkan langkah menampilkan data membaca dari database yang sama.

```mermaid
flowchart TB
  S([Mulai]) --> L[/Input email dan password/]
  L --> V{Akun valid?}
  V -->|Tidak| L
  V -->|Ya| R{Peran pengguna}
  R -->|Orang Tua| O1
  R -->|Admin| A1
  R -->|Teacher| T1
  subgraph OT[Alur Orang Tua]
    O1[Lihat jadwal dan sisa kuota] --> O2[/Input booking trial atau reguler/]
    O2 --> O3{Kuota tersedia dan aturan trial terpenuhi?}
    O3 -->|Tidak| O4[/Tampil pesan penolakan/]
    O3 -->|Ya| O5[Simpan booking dan kurangi kuota]
    O5 --> O6[/Unggah bukti transfer/]
    O6 --> O7[Simpan bukti dengan status menunggu verifikasi]
    O7 --> O8[/Ajukan reschedule jika berhalangan/]
  end
  subgraph AD[Alur Admin]
    A1[Lihat pembayaran dan pengajuan masuk] --> A2{Bukti transfer valid?}
    A2 -->|Ya| A3[Konfirmasi booking dan aktifkan paket]
    A2 -->|Tidak| A4[/Tolak dan minta kirim ulang/]
    A1 --> A5{Reschedule disetujui?}
    A5 -->|Ya| A6[Pindahkan slot dan perbarui kuota]
    A5 -->|Tidak| A7[/Tolak reschedule/]
  end
  subgraph TC[Alur Teacher]
    T1[Lihat jadwal mengajar dan daftar siswa] --> T2[/Input kehadiran siswa/]
    T2 --> T3[Simpan kehadiran dan kurangi sisa pertemuan]
  end
  DB[(Database Robofun)]
  O5 --> DB
  O7 --> DB
  O8 --> A1
  A3 --> DB
  A6 --> DB
  T3 --> DB
```

## 4. Diagram Konteks

Diagram konteks menggambarkan sistem sebagai satu proses dan hubungannya dengan tiga entitas eksternal. Data login dan registrasi akun ditambahkan agar sesuai dengan KF-01, KF-10, dan KF-19.

```mermaid
flowchart LR
  OT[Orang Tua atau Calon Siswa]
  AD[Admin Robofun]
  TC[Teacher]
  S((0 Robofun Class Management System))
  OT -->|1 Input Orang Tua| S
  S -->|2 Output Orang Tua| OT
  AD -->|3 Input Admin| S
  S -->|4 Output Admin| AD
  S -->|5 Output Teacher| TC
  TC -->|6 Input Teacher| S
```

| No | Arah aliran | Nama aliran data |
| --- | --- | --- |
| 1 | Orang Tua ke Sistem | Data registrasi akun dan login, data pendaftaran kelas trial, jadwal tetap reguler, bukti pembayaran, pengajuan reschedule |
| 2 | Sistem ke Orang Tua | Info jadwal dan sisa kuota sesi, konfirmasi status booking, info saldo pertemuan dan masa berlaku, status persetujuan reschedule |
| 3 | Admin ke Sistem | Data login, data master jadwal, pengaturan level dan teacher, validasi pembayaran, persetujuan booking dan reschedule |
| 4 | Sistem ke Admin | Data pendaftaran dan bukti transfer masuk, data pengajuan reschedule, laporan rekap jadwal, kuota, dan kehadiran |
| 5 | Sistem ke Teacher | Jadwal mengajar dan daftar murid per sesi |
| 6 | Teacher ke Sistem | Data login, data kehadiran siswa |

## 5. HIPO

### 5.1 Bagan hierarki (Hierarchy Chart)

```mermaid
flowchart LR
  H0[0 Robofun Class Management System]
  H0 --> H1[1.0 Kelola Akun dan Data Master]
  H0 --> H2[2.0 Pendaftaran dan Booking]
  H0 --> H3[3.0 Pembayaran]
  H0 --> H4[4.0 Reschedule]
  H0 --> H5[5.0 Kehadiran]
  H0 --> H6[6.0 Informasi dan Laporan]
  H1 --> H11[1.1 Registrasi akun]
  H1 --> H12[1.2 Login dan validasi akses]
  H1 --> H13[1.3 Kelola data pengguna]
  H1 --> H14[1.4 Kelola jadwal dan sesi]
  H1 --> H15[1.5 Atur kuota]
  H2 --> H21[2.1 Tampilkan jadwal dan sisa kuota]
  H2 --> H22[2.2 Validasi booking]
  H2 --> H23[2.3 Simpan booking dan perbarui kuota]
  H3 --> H31[3.1 Terima bukti transfer]
  H3 --> H32[3.2 Verifikasi pembayaran]
  H3 --> H33[3.3 Aktifkan paket dan konfirmasi]
  H4 --> H41[4.1 Terima pengajuan reschedule]
  H4 --> H42[4.2 Proses persetujuan]
  H4 --> H43[4.3 Perbarui slot dan status]
  H5 --> H51[5.1 Tampilkan jadwal mengajar]
  H5 --> H52[5.2 Catat kehadiran]
  H5 --> H53[5.3 Perbarui sisa pertemuan]
  H6 --> H61[6.1 Hitung saldo dan masa berlaku]
  H6 --> H62[6.2 Susun rekap]
```

### 5.2 Tabel IPO (Input - Proses - Output)

| Modul | Input | Proses | Output | Kebutuhan |
| --- | --- | --- | --- | --- |
| 1.0 Kelola Akun dan Data Master | Data registrasi, data login, data siswa dan teacher, jadwal, sesi, batas kuota | Validasi akun, simpan, ubah, hapus data master | Akun aktif, hak akses, data master tersimpan | KF-01, 02, 03, 08, 10, 19 |
| 2.0 Pendaftaran dan Booking | Pilihan siswa, jenis kelas (trial atau reguler), pilihan jadwal | Cek kuota maksimal 3 anak, cek trial satu kali, simpan booking, kurangi kuota | Info jadwal dan sisa kuota, booking berstatus menunggu pembayaran, pesan penolakan bila penuh | KF-04, 11-14, 24, 27, 28 |
| 3.0 Pembayaran | Bukti transfer, hasil validasi Admin | Simpan bukti, verifikasi, aktifkan paket, hitung masa berlaku | Status pembayaran, konfirmasi booking | KF-05, 06, 09, 15, 16 |
| 4.0 Reschedule | Pengajuan reschedule, keputusan Admin | Cek slot baru, pindahkan slot, perbarui kuota | Status reschedule, jadwal baru | KF-07, 17, 25 |
| 5.0 Kehadiran | Login teacher, data kehadiran | Tampilkan jadwal dan daftar siswa, simpan kehadiran, kurangi sisa pertemuan | Jadwal mengajar, daftar murid, sisa pertemuan terbarui | KF-20 sampai 23 |
| 6.0 Informasi dan Laporan | Data booking, paket, pembayaran, kehadiran | Hitung saldo dan masa berlaku, susun rekap | Info saldo pertemuan, laporan rekap | KF-18, 26 |

## 6. Diagram Arus Data (DAD)

### 6.1 Notasi dan data store

Lingkaran adalah proses, persegi adalah entitas eksternal, dan silinder adalah data store. Mermaid tidak punya notasi Yourdon atau Gane-Sarson baku, jadi bentuk ini dipakai sebagai pengganti. Jika dosen mewajibkan notasi tertentu, gambar ulang di draw.io dengan struktur yang sama.

| Kode | Data store | Tabel |
| --- | --- | --- |
| D1 | Pengguna | users, siswa, teacher, level |
| D2 | Jadwal | sesi, jadwal |
| D3 | Booking | paket, booking, booking\_detail |
| D4 | Pembayaran | pembayaran |
| D5 | Reschedule | reschedule |
| D6 | Kehadiran | kehadiran |

### 6.2 DAD Level 0

DAD Level 0 identik dengan diagram konteks pada bagian 4.

### 6.3 DAD Level 1

```mermaid
flowchart LR
  OT[Orang Tua atau Calon Siswa]
  AD[Admin Robofun]
  TC[Teacher]
  P1((1.0 Kelola Akun dan Data Master))
  P2((2.0 Pendaftaran dan Booking))
  P3((3.0 Pembayaran))
  P4((4.0 Reschedule))
  P5((5.0 Kehadiran))
  P6((6.0 Informasi dan Laporan))
  D1[(D1 Pengguna)]
  D2[(D2 Jadwal)]
  D3[(D3 Booking)]
  D4[(D4 Pembayaran)]
  D5[(D5 Reschedule)]
  D6[(D6 Kehadiran)]
  OT -->|data registrasi dan login| P1
  AD -->|data login dan data master| P1
  TC -->|data login| P1
  P1 <--> D1
  P1 <--> D2
  OT -->|data pendaftaran dan pilihan jadwal| P2
  P2 -->|info jadwal dan sisa kuota| OT
  D1 --> P2
  P2 <--> D2
  P2 --> D3
  OT -->|bukti pembayaran| P3
  AD -->|validasi pembayaran| P3
  P3 -->|bukti transfer masuk| AD
  P3 -->|konfirmasi status booking| OT
  P3 --> D4
  P3 <--> D3
  OT -->|pengajuan reschedule| P4
  AD -->|persetujuan reschedule| P4
  P4 -->|data pengajuan| AD
  P4 -->|status reschedule| OT
  P4 <--> D5
  P4 <--> D2
  P4 <--> D3
  TC -->|data kehadiran| P5
  P5 -->|jadwal dan daftar murid| TC
  D2 --> P5
  P5 <--> D3
  P5 --> D6
  P6 -->|info saldo dan masa berlaku| OT
  P6 -->|laporan rekap| AD
  D2 --> P6
  D3 --> P6
  D4 --> P6
  D6 --> P6
```

## 7. DAD Level 2 per Proses

### 7.1 Proses 1.0 Kelola Akun dan Data Master

```mermaid
flowchart LR
  OT[Orang Tua atau Calon Siswa]
  AD[Admin Robofun]
  TC[Teacher]
  P11((1.1 Registrasi Akun))
  P12((1.2 Login dan Validasi Akses))
  P13((1.3 Kelola Data Pengguna))
  P14((1.4 Kelola Jadwal dan Sesi))
  P15((1.5 Atur Kuota))
  D1[(D1 Pengguna)]
  D2[(D2 Jadwal)]
  OT -->|data registrasi akun dan siswa| P11
  P11 --> D1
  OT -->|data login| P12
  AD -->|data login| P12
  TC -->|data login| P12
  D1 -->|data akun| P12
  AD -->|data siswa dan teacher| P13
  P13 <--> D1
  AD -->|data jadwal dan sesi| P14
  P14 <--> D2
  AD -->|batas kuota| P15
  P15 --> D2
```

### 7.2 Proses 2.0 Pendaftaran dan Booking

```mermaid
flowchart LR
  OT[Orang Tua atau Calon Siswa]
  P21((2.1 Tampilkan Jadwal dan Sisa Kuota))
  P22((2.2 Validasi Booking))
  P23((2.3 Simpan Booking dan Perbarui Kuota))
  D1[(D1 Pengguna)]
  D2[(D2 Jadwal)]
  D3[(D3 Booking)]
  OT -->|permintaan lihat jadwal| P21
  D2 -->|jadwal dan kuota| P21
  P21 -->|info jadwal dan sisa kuota| OT
  OT -->|data booking| P22
  D1 -->|data siswa dan status trial| P22
  D2 -->|kuota sesi| P22
  P22 -->|pesan penolakan| OT
  P22 -->|booking valid| P23
  P23 --> D3
  P23 -->|kuota terbaru| D2
  P23 -->|status booking| OT
```

### 7.3 Proses 3.0 Pembayaran

```mermaid
flowchart LR
  OT[Orang Tua atau Calon Siswa]
  AD[Admin Robofun]
  P31((3.1 Terima Bukti Transfer))
  P32((3.2 Verifikasi Pembayaran))
  P33((3.3 Aktifkan Paket dan Konfirmasi))
  D3[(D3 Booking)]
  D4[(D4 Pembayaran)]
  OT -->|bukti transfer| P31
  P31 --> D4
  P31 -->|bukti transfer masuk| AD
  AD -->|hasil validasi| P32
  D4 -->|data pembayaran| P32
  P32 -->|status pembayaran| D4
  P32 -->|permintaan kirim ulang| OT
  P32 -->|pembayaran valid| P33
  P33 <--> D3
  P33 -->|konfirmasi status booking| OT
```

### 7.4 Proses 4.0 Reschedule

```mermaid
flowchart LR
  OT[Orang Tua atau Calon Siswa]
  AD[Admin Robofun]
  P41((4.1 Terima Pengajuan Reschedule))
  P42((4.2 Proses Persetujuan))
  P43((4.3 Perbarui Slot dan Status))
  D2[(D2 Jadwal)]
  D3[(D3 Booking)]
  D5[(D5 Reschedule)]
  OT -->|pengajuan reschedule| P41
  D3 -->|data booking dan jadwal lama| P41
  P41 --> D5
  P41 -->|data pengajuan| AD
  AD -->|keputusan reschedule| P42
  D2 -->|kuota slot baru| P42
  P42 -->|hasil keputusan| P43
  P43 --> D5
  P43 <--> D2
  P43 --> D3
  P43 -->|status reschedule| OT
```

### 7.5 Proses 5.0 Kehadiran

```mermaid
flowchart LR
  TC[Teacher]
  P51((5.1 Tampilkan Jadwal Mengajar))
  P52((5.2 Catat Kehadiran))
  P53((5.3 Perbarui Sisa Pertemuan))
  D2[(D2 Jadwal)]
  D3[(D3 Booking)]
  D6[(D6 Kehadiran)]
  D2 -->|jadwal sesi| P51
  D3 -->|daftar siswa| P51
  P51 -->|jadwal dan daftar murid| TC
  TC -->|data kehadiran| P52
  P52 --> D6
  P52 -->|kehadiran tercatat| P53
  P53 <--> D3
```

### 7.6 Proses 6.0 Informasi dan Laporan

```mermaid
flowchart LR
  OT[Orang Tua atau Calon Siswa]
  AD[Admin Robofun]
  P61((6.1 Hitung Saldo dan Masa Berlaku))
  P62((6.2 Susun Rekap))
  D2[(D2 Jadwal)]
  D3[(D3 Booking)]
  D4[(D4 Pembayaran)]
  D6[(D6 Kehadiran)]
  D3 -->|sisa pertemuan dan masa berlaku| P61
  P61 -->|info saldo pertemuan| OT
  D2 --> P62
  D3 --> P62
  D4 --> P62
  D6 --> P62
  P62 -->|laporan rekap| AD
```

## 8. Desain Database

### 8.1 Relasi antar tabel (ERD)

```mermaid
erDiagram
  USERS ||--o{ SISWA : orangtua
  USERS ||--o| TEACHER : akun
  LEVEL ||--o{ SISWA : level
  LEVEL ||--o{ TEACHER : mengampu
  TEACHER ||--o{ JADWAL : mengajar
  SESI ||--o{ JADWAL : waktu
  SISWA ||--o{ BOOKING : melakukan
  PAKET |o--o{ BOOKING : jenis
  BOOKING ||--o{ BOOKING_DETAIL : pertemuan
  JADWAL ||--o{ BOOKING_DETAIL : slot
  BOOKING ||--o{ PEMBAYARAN : dibayar
  BOOKING_DETAIL ||--o{ RESCHEDULE : diubah
  BOOKING_DETAIL ||--o| KEHADIRAN : dicatat
```

### 8.2 Kamus data

**Tabel users** (akun semua pengguna)

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_user | INT | PK, auto increment |
| nama | VARCHAR(100) | Nama pengguna |
| email | VARCHAR(100) | Unik, dipakai untuk login |
| no\_hp | VARCHAR(20) | Nomor HP atau WhatsApp |
| password | VARCHAR(255) | Disimpan dalam bentuk hash |
| role | ENUM | admin, orang\_tua, teacher |
| created\_at | DATETIME | Waktu akun dibuat |

**Tabel level**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_level | INT | PK |
| nama\_level | VARCHAR(30) | Pra Robotic atau Beginner/Advance |

**Tabel siswa**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_siswa | INT | PK |
| id\_user | INT | FK ke users (akun orang tua) |
| id\_level | INT | FK ke level |
| nama\_siswa | VARCHAR(100) | Nama siswa |
| tanggal\_lahir | DATE | Tanggal lahir siswa |
| trial\_terpakai | BOOLEAN | Default 0, menjadi 1 setelah trial dipakai |

**Tabel teacher**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_teacher | INT | PK |
| id\_user | INT | FK ke users (akun teacher) |
| id\_level | INT | FK ke level yang diampu |
| nama\_teacher | VARCHAR(100) | Nama teacher |

**Tabel sesi**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_sesi | INT | PK |
| nama\_sesi | VARCHAR(20) | Sesi 1 sampai Sesi 5 |
| jam\_mulai | TIME | Contoh 10:30 |
| jam\_selesai | TIME | Contoh 11:30 |

**Tabel jadwal** (satu baris = satu kelompok teacher pada satu sesi di satu tanggal)

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_jadwal | INT | PK |
| id\_teacher | INT | FK ke teacher |
| id\_sesi | INT | FK ke sesi |
| tanggal | DATE | Hari dapat diturunkan dari tanggal |
| kuota\_maks | TINYINT | Default 3 |
| kuota\_terisi | TINYINT | Diperbarui otomatis saat booking atau reschedule |
| status | ENUM | buka, penuh, tutup |

Kombinasi id\_teacher, id\_sesi, dan tanggal bersifat unik.

**Tabel paket**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_paket | INT | PK |
| nama\_paket | VARCHAR(50) | Contoh Paket Reguler |
| jumlah\_pertemuan | INT | 4 pertemuan per bulan |
| masa\_berlaku\_bulan | INT | 2 bulan |
| harga | DECIMAL(12,2) | Harga paket |

**Tabel booking**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_booking | INT | PK |
| id\_siswa | INT | FK ke siswa |
| id\_paket | INT | FK ke paket, kosong untuk trial |
| jenis | ENUM | trial, reguler |
| tanggal\_booking | DATETIME | Waktu booking dibuat |
| status | ENUM | menunggu\_pembayaran, menunggu\_verifikasi, terkonfirmasi, ditolak, selesai, kedaluwarsa |
| sisa\_pertemuan | INT | Berkurang saat kehadiran dicatat |
| bonus\_pertemuan | INT | Default 0, untuk pertemuan minggu ke-5 |
| berlaku\_hingga | DATE | Tanggal aktivasi ditambah 2 bulan |
| id\_admin | INT | FK ke users, Admin yang mengonfirmasi |

**Tabel booking\_detail** (satu baris = satu pertemuan siswa)

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_detail | INT | PK |
| id\_booking | INT | FK ke booking |
| id\_jadwal | INT | FK ke jadwal |
| is\_bonus | BOOLEAN | 1 jika pertemuan bonus |
| status | ENUM | terjadwal, hadir, izin, alpa, dijadwal\_ulang |

**Tabel pembayaran**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_pembayaran | INT | PK |
| id\_booking | INT | FK ke booking |
| jumlah | DECIMAL(12,2) | Nominal transfer |
| tanggal\_bayar | DATE | Tanggal transfer |
| bukti\_transfer | VARCHAR(255) | Lokasi file bukti |
| status\_verifikasi | ENUM | menunggu, valid, tidak\_valid |
| id\_admin | INT | FK ke users, Admin yang memverifikasi |
| tanggal\_verifikasi | DATETIME | Waktu verifikasi |
| catatan | VARCHAR(255) | Alasan bila tidak valid |

**Tabel reschedule**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_reschedule | INT | PK |
| id\_detail | INT | FK ke booking\_detail (pertemuan lama) |
| id\_jadwal\_baru | INT | FK ke jadwal (slot pengganti) |
| alasan | TEXT | Alasan berhalangan hadir |
| tanggal\_pengajuan | DATETIME | Waktu pengajuan |
| status | ENUM | diajukan, disetujui, ditolak |
| id\_admin | INT | FK ke users, Admin yang memproses |
| tanggal\_proses | DATETIME | Waktu keputusan |

**Tabel kehadiran**

| Field | Tipe | Keterangan |
| --- | --- | --- |
| id\_kehadiran | INT | PK |
| id\_detail | INT | FK ke booking\_detail, unik |
| id\_teacher | INT | FK ke teacher yang mencatat |
| status\_hadir | ENUM | hadir, izin, alpa |
| terlambat | BOOLEAN | Tanpa tambahan waktu kelas |
| catatan | VARCHAR(255) | Catatan teacher |
| waktu\_catat | DATETIME | Waktu pencatatan |

### 8.3 Aturan integritas

- Kuota: booking atau reschedule ditolak jika kuota\_terisi sudah sama dengan kuota\_maks. Pengecekan dan pembaruan kuota dilakukan dalam satu transaksi dengan penguncian baris agar dua pendaftaran bersamaan tidak membuat sesi melebihi 3 anak (KNF-08).
- Trial: booking jenis trial hanya boleh dibuat jika siswa.trial\_terpakai bernilai 0.
- Level: level siswa harus sama dengan level teacher pada jadwal yang dipilih.
- Masa berlaku: berlaku\_hingga dihitung 2 bulan sejak paket diaktifkan setelah pembayaran valid.
- Sisa pertemuan: dikurangi saat teacher mencatat hadir. Aturan bahwa izin atau alpa ikut memotong jatah tidak disebut pada aturan bisnis, jadi asumsi di sini hanya status hadir yang memotong. Mohon dikonfirmasi ke pihak Robofun.
- Riwayat: seluruh foreign key memakai ON DELETE RESTRICT agar riwayat booking, pembayaran, dan kehadiran tidak hilang.

## 9. Desain Input

### 9.1 Daftar form input

| Kode | Form | Pengguna | Field input | Validasi |
| --- | --- | --- | --- | --- |
| IN-01 | Login | Semua pengguna | Email, password | Wajib diisi, kredensial cocok, menu sesuai peran |
| IN-02 | Registrasi akun | Orang Tua | Nama orang tua, email, no HP, password, nama siswa, tanggal lahir, level | Email unik, password minimal 8 karakter, no HP berupa angka, level wajib dipilih |
| IN-03 | Booking kelas | Orang Tua | Siswa, jenis kelas, hari, sesi, teacher | Kuota belum penuh, trial hanya sekali, hari Senin sampai Sabtu |
| IN-04 | Unggah bukti transfer | Orang Tua | Kode booking, jumlah transfer, tanggal transfer, file bukti | File JPG, PNG, atau PDF dengan batas ukuran, jumlah sesuai paket, peringatan jika lewat tanggal 10 |
| IN-05 | Pengajuan reschedule | Orang Tua | Pertemuan yang diubah, tanggal dan sesi baru, alasan | Diajukan sebelum sesi berlangsung, slot baru masih tersedia, level sama |
| IN-06 | Data jadwal | Admin | Teacher, tanggal, sesi, kuota maksimal | Tidak boleh ganda untuk teacher, sesi, dan tanggal yang sama, kuota default 3 |
| IN-07 | Data siswa dan teacher | Admin | Nama, level, kontak, akun terkait | Wajib diisi, level hanya dua pilihan |
| IN-08 | Verifikasi pembayaran | Admin | Pembayaran yang dipilih, status valid atau tidak valid, catatan | Catatan wajib jika tidak valid |
| IN-09 | Input kehadiran | Teacher | Sesi, status tiap siswa, terlambat, catatan | Hanya siswa pada sesi milik teacher tersebut |

### 9.2 Rancangan tampilan form

**IN-01 Login**

```
=== ROBOFUN CLASS MANAGEMENT SYSTEM ===
Email     : [______________________]
Password  : [______________________]

          [ MASUK ]   [ DAFTAR AKUN ]
```

**IN-02 Registrasi akun orang tua**

```
=== DAFTAR AKUN ===
Nama orang tua : [______________________]
Email          : [______________________]
No HP / WA     : [______________________]
Password       : [______________________]
Konfirmasi     : [______________________]
--- Data siswa ---
Nama siswa     : [______________________]
Tanggal lahir  : [ dd / mm / yyyy ]
Level          : ( ) Pra Robotic  ( ) Beginner/Advance

          [ DAFTAR ]   [ BATAL ]
```

**IN-03 Booking kelas**

```
=== BOOKING KELAS ===
Siswa        : [ Pilih siswa        v ]
Jenis kelas  : (o) Trial   ( ) Reguler
Level        : Pra Robotic (otomatis)
Hari         : [ Senin              v ]
Sesi         : [ 10.30 - 11.30      v ]
Teacher      : [ Pilih teacher      v ]
Sisa kuota   : 2 dari 3 kursi

          [ BOOKING ]   [ BATAL ]
```

**IN-04 Unggah bukti transfer**

```
=== BUKTI PEMBAYARAN ===
Kode booking     : BK-0001
Jumlah transfer  : Rp [____________]
Tanggal transfer : [ dd / mm / yyyy ]
File bukti       : [ Pilih file ]  (JPG, PNG, PDF)

          [ KIRIM ]   [ BATAL ]
```

**IN-05 Pengajuan reschedule**

```
=== AJUKAN RESCHEDULE ===
Pertemuan lama : [ Senin, 10.30 - 11.30 v ]
Tanggal baru   : [ dd / mm / yyyy ]
Sesi baru      : [ Pilih sesi         v ]
Alasan         : [______________________]

          [ AJUKAN ]   [ BATAL ]
```

**IN-06 Data jadwal (Admin)**

```
=== TAMBAH JADWAL ===
Teacher      : [ Pilih teacher      v ]
Tanggal      : [ dd / mm / yyyy ]
Sesi         : [ Pilih sesi         v ]
Kuota maks   : [ 3 ]

          [ SIMPAN ]   [ BATAL ]
```
**IN-07 Data siswa dan teacher (Admin)**

```
=== TAMBAH DATA SISWA ===
Nama siswa     : [_______________________]
Level          : [ Pilih level         v ]   (Pra Robotic / Beginner-Advance)
Kontak         : [_______________________]
Akun orang tua : [ Pilih akun          v ]

          [ SIMPAN ]   [ BATAL ]

=== TAMBAH DATA TEACHER ===
Nama teacher   : [_______________________]
Level diajar   : [ Pilih level         v ]   (Pra Robotic / Beginner-Advance)
Kontak         : [_______________________]
Akun teacher   : [ Pilih akun          v ]

          [ SIMPAN ]   [ BATAL ]
```

**IN-08 Verifikasi pembayaran (Admin)**

```
=== VERIFIKASI PEMBAYARAN ===
Pembayaran     : [ Pilih pembayaran    v ]
Siswa          : Siswa 1
Jenis kelas    : Reguler
Jumlah         : Rp ________
Bukti transfer : [ LIHAT BUKTI ]
Status         : ( ) Valid    ( ) Tidak valid
Catatan        : [_______________________]
                 * wajib diisi jika tidak valid

          [ SIMPAN ]   [ BATAL ]
```

**IN-09 Input kehadiran (Teacher)**

```
=== KEHADIRAN - Senin, Sesi 1 ===
Siswa      Hadir   Izin   Alpa   Terlambat
Siswa 1    (o)     ( )    ( )    [ ]
Siswa 2    ( )     (o)    ( )    [ ]
Siswa 3    (o)     ( )    ( )    [x]
Catatan    : [______________________]

          [ SIMPAN KEHADIRAN ]
```

## 10. Desain Output

### 10.1 Daftar output

| Kode | Output | Penerima | Isi utama | Sumber data |
| --- | --- | --- | --- | --- |
| OUT-01 | Jadwal dan sisa kuota sesi | Orang Tua | Hari, sesi, teacher, level, sisa kursi | jadwal, booking\_detail |
| OUT-02 | Konfirmasi status booking | Orang Tua | Kode booking, siswa, jadwal, status pembayaran, status booking | booking, pembayaran |
| OUT-03 | Info saldo pertemuan | Orang Tua | Sisa pertemuan, bonus, masa berlaku, riwayat kehadiran | booking, kehadiran |
| OUT-04 | Status reschedule | Orang Tua | Jadwal lama, jadwal baru, keputusan, catatan | reschedule |
| OUT-05 | Daftar pendaftaran dan bukti transfer masuk | Admin | Siswa, jenis kelas, jumlah, bukti, status verifikasi | booking, pembayaran |
| OUT-06 | Jadwal mengajar dan daftar murid | Teacher | Hari, sesi, level, nama murid per sesi | jadwal, booking\_detail, siswa |
| OUT-07 | Laporan rekap jadwal, kuota, dan kehadiran | Admin | Periode, sesi, teacher, kuota terisi, jumlah hadir, izin, alpa | jadwal, kehadiran, pembayaran |

### 10.2 Rancangan tampilan output (contoh data)

**OUT-01 Jadwal dan sisa kuota**

```
=== JADWAL KELAS - Senin, 4 Januari 2027 ===
Level: Pra Robotic

Sesi           Teacher     Kuota   Aksi
10.30-11.30    Teacher A   2/3     [ Booking ]
12.30-13.30    Teacher B   3/3     Penuh
14.00-15.00    Teacher A   1/3     [ Booking ]
15.30-16.30    Teacher B   0/3     [ Booking ]
```

**OUT-02 Konfirmasi booking**

```
=== KONFIRMASI BOOKING ===
Kode booking  : BK-0001
Siswa         : Nama Siswa
Jenis kelas   : Reguler (4 pertemuan)
Jadwal tetap  : Senin, 10.30 - 11.30 WIB
Teacher       : Teacher A
Pembayaran    : Valid
Status        : TERKONFIRMASI
```

**OUT-03 Info saldo pertemuan**

```
=== SALDO PERTEMUAN ===
Siswa             : Nama Siswa
Paket             : Reguler
Sisa pertemuan    : 3 dari 4
Bonus minggu ke-5 : 1
Berlaku hingga    : dd / mm / yyyy

Riwayat kehadiran
Pertemuan 1  : Hadir
Pertemuan 2  : Izin (reschedule disetujui)
```

**OUT-04 Status reschedule**

```
=== STATUS RESCHEDULE ===
Siswa        : Nama Siswa
Jadwal lama  : Senin, 4 Januari 2027, 10.30-11.30
Jadwal baru  : Rabu, 6 Januari 2027, 14.00-15.00
Keputusan    : Disetujui
Catatan      : -
```

**OUT-05 Daftar pendaftaran dan bukti transfer masuk (Admin)**

```
=== PENDAFTARAN & BUKTI TRANSFER MASUK ===
Siswa     Jenis Kelas  Jumlah   Bukti      Status
Siswa 1   Reguler      Rp xxx   [ LIHAT ]  Menunggu
Siswa 2   Reguler      Rp xxx   [ LIHAT ]  Valid
Siswa 3   Reguler      Rp xxx   [ LIHAT ]  Tidak valid
...

          [ VERIFIKASI PEMBAYARAN ]
```

**OUT-06 Jadwal mengajar dan daftar murid**

```
=== JADWAL MENGAJAR - Teacher A (Pra Robotic) ===
Senin, 4 Januari 2027

10.30-11.30  : Siswa 1, Siswa 2
14.00-15.00  : Siswa 3

          [ ISI KEHADIRAN ]
```

**OUT-07 Laporan rekap (Admin)**

```
=== LAPORAN REKAP - Januari 2027 ===
Tanggal  Sesi   Teacher    Terisi  Hadir  Izin  Alpa
04 Jan   1      Teacher A  2/3     2      0     0
04 Jan   2      Teacher B  3/3     2      1     0
...
Total pembayaran valid : x   Menunggu verifikasi : y

          [ CETAK ]   [ UNDUH ]
```
