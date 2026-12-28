# DOKUMEN KEBUTUHAN PRODUK (PRODUCT REQUIREMENTS DOCUMENT / PRD)
## SISTEM PENCATATAN IT AUDIT TRAIL BERBASIS SMART CONTRACT BLOCKCHAIN

---

**Informasi Dokumen:**
- **Nama Proyek:** TrustAudit — Sistem IT Audit Trail Terdesentralisasi
- **Mata Kuliah:** Pemrograman Blockchain
- **Jurusan / Program Studi:** Tata Kelola Teknologi Informasi (IT Governance)
- **Status Dokumen:** Versi 1.0 (Draft Disetujui)
- **Target Penyelesaian:** 7 Minggu

---

## 1. RINGKASAN EKSEKUTIF (EXECUTIVE SUMMARY)

Dalam tata kelola teknologi informasi modern (IT Governance), integritas catatan audit (*audit trail*) adalah pondasi dari akuntabilitas, transparansi, dan kepatuhan (*compliance*). Standar industri seperti **COBIT 2019 (EDM03 - Ensured Risk Optimization, MEA01 - Monitor, Evaluate, and Assess Performance and Conformance)** dan **ISO/IEC 27001 (Klausul A.12.4 - Logging and Monitoring)** secara tegas mewajibkan perlindungan fasilitas pencatatan log dari modifikasi dan akses yang tidak sah.

Namun pada sistem konvensional, log audit disimpan dalam basis data terpusat (RDBMS/NoSQL) atau berkas log server. Kelemahan fatal dari arsitektur ini adalah kerentanan terhadap **insider threat** (ancaman dari dalam): seorang *Super Administrator* atau peretas yang berhasil mendapatkan kredensial basis data dapat mengubah, memalsukan, atau menghapus riwayat log untuk menyembunyikan jejak insiden atau kecurangan (*fraud*).

**TrustAudit** hadir sebagai solusi terobosan yang menjembatani keilmuan **Tata Kelola TI** dengan **Teknologi Blockchain**. Dengan mengadopsi arsitektur **Hybrid On-Chain/Off-Chain**, sistem menyimpan data operasional lengkap di database lokal demi efisiensi, sementara "sidik jari digital" (*cryptographic hash* SHA-256) dari setiap rekaman audit disimpan secara permanen di dalam *Smart Contract* blockchain publik/testnet Ethereum. Dengan karakteristik *immutability* (kekal/tidak dapat diubah) dari blockchain, sistem menjamin bahwa manipulasi data sekecil apapun di basis data akan langsung terdeteksi saat proses verifikasi.

---

## 2. LATAR BELAKANG & JUSTIFIKASI AKADEMIS

### 2.1 Mengapa Dosen/Jurusan Tata Kelola TI Membutuhkan Proyek Ini?
Sering kali terdapat kesalahpahaman bahwa blockchain hanyalah mata uang kripto (*cryptocurrency*) atau transaksi finansial murni. Bagi jurusan **Tata Kelola TI**, relevansi blockchain terletak pada prinsip dasarnya:
1. **Pencegahan Fraud & Repudiasi (Non-repudiation):** Pelaku perubahan sistem tidak dapat menyangkal tindakannya karena transaksi blockchain ditandatangani oleh *private key* kriptografis unik.
2. **Kemandirian Audit (Independent Verifiability):** Auditor eksternal maupun internal dapat memverifikasi integritas log tanpa harus bergantung pada kepercayaan terhadap administrator sistem.
3. **Penyelarasan Tata Kelola (Governance Alignment):** Mengotomatiskan kontrol kepatuhan (*automated compliance control*) melalui *smart contract* yang berjalan deterministik tanpa campur tangan manusia.

### 2.2 Perbandingan Solusi: Konvensional vs Blockchain-Backed

| Indikator | Audit Log Konvensional | TrustAudit (Blockchain Hybrid) |
| :--- | :--- | :--- |
| **Lokasi Penyimpanan Bukti** | Server Terpusat (MySQL/Mongo/File Log) | Buku Besar Terdistribusi (*Distributed Ledger*) |
| **Ketahanan Manipulasi** | Rendah (bisa di-edit via SQL query oleh Admin) | **Mutlak (Immutable)** — Smart contract menolak pengeditan |
| **Titik Kegagalan Tunggal** | Ya (*Single Point of Failure*) | Tidak (Didukung oleh konsensus multi-node jaringan) |
| **Metode Verifikasi** | Bergantung pada kejujuran admin sistem | Verifikasi matematis kriptografis (*Hash Matching*) |
| **Audit Independen** | Memerlukan izin akses penuh ke database | Verifikasi publik langsung ke smart contract |

---

## 3. TARGET PENGGUNA & PERAN (USER PERSONAS)

Sistem membagi akses ke dalam 3 persona spesifik sesuai struktur divisi TI:

### 3.1 Persona 1: Staf Operasional TI (System Admin / DevOps / Database Admin)
- **Tugas:** Melakukan pemeliharaan server, pembaruan konfigurasi, *patching*, pencadangan data, dan pembaharuan hak akses.
- **Kebutuhan Sistem:**
  - Form pencatatan aktivitas yang cepat dan terstruktur.
  - Integrasi dompet web (*MetaMask*) untuk menandatangani pencatatan ke blockchain.
  - Rekam jejak transparan yang melindungi mereka dari tuduhan keliru saat terjadi insiden.

### 3.2 Persona 2: IT Auditor / Compliance Officer
- **Tugas:** Menilai kepatuhan operasional terhadap SOP dan standar keamanan informasi.
- **Kebutuhan Sistem:**
  - Fitur **Pemeriksaan Integritas Sekali Klik (1-Click Integrity Verification)**.
  - Detektor anomali jika data di database berbeda dari hash blockchain.
  - Ekspor laporan audit resmi (format PDF) yang memuat *Transaction Hash* sebagai bukti valid.

### 3.3 Persona 3: IT Governance Manager / CIO / Admin Sistem
- **Tugas:** Memantau tren risiko TI, frekuensi perubahan, dan mengelola hak akses staf.
- **Kebutuhan Sistem:**
  - *Executive Dashboard* dengan grafik analitik risiko (Rendah, Sedang, Tinggi, Kritis).
  - Manajemen otorisasi alamat dompet (*wallet whitelist*) yang berhak mencatat ke smart contract.

---

## 4. RUANG LINGKUP & KEBUTUHAN FUNGSIONAL (FUNCTIONAL REQUIREMENTS)

### FR-01: Autentikasi & Otorisasi Berbasis Peran (RBAC)
- Pengguna dapat masuk menggunakan email dan kata sandi yang dienkripsi menggunakan algoritma `bcrypt`.
- Sistem menerbitkan *JSON Web Token* (JWT) yang membawa identitas dan peran pengguna (*Admin*, *Auditor*, *Staf IT*).
- Setiap *endpoint* API dan halaman web terlindungi sesuai matriks hak akses.

### FR-02: Pencatatan Log Aktivitas TI (Create Audit Entry)
- Staf TI dapat mengisi data audit:
  - Kategori: *Perubahan Sistem*, *Akses Data Sensitif*, *Insiden Keamanan*, *Konfigurasi Jaringan*, *Manajemen Akun*, *Pemeliharaan Rutin*.
  - Nama Aktivitas, Deskripsi, Aset Target (cth: `Server DB-Prod-01`), Tingkat Risiko (*Rendah*, *Sedang*, *Tinggi*, *Kritis*).
- Sistem secara otomatis menghitung *hash* kriptografis SHA-256 dari seluruh data gabungan.
- Sistem meminta otorisasi tanda tangan transaksi ke *MetaMask* pengguna untuk mencatatkan `(auditId, dataHash)` ke *smart contract*.

### FR-03: Penelusuran & Penyaringan Log Audit (Audit Trail Explorer)
- Menampilkan daftar tabel catatan audit dengan paginasi.
- Fitur pencarian teks penuh (*full-text search*) berdasarkan nama aktivitas, aktor, atau sistem target.
- Filter multibaris: berdasarkan rentang tanggal, kategori, tingkat risiko, dan status pencatatan blockchain (*Tercatat* / *Tertunda*).

### FR-04: Verifikasi Integritas Data Kriptografis (Integrity Verification Engine)
- Fitur pembanding otomatis:
  1. Backend membaca rekaman data dari database MongoDB saat ini.
  2. Backend menghitung ulang nilai hash SHA-256 data terkini (`currentHash`).
  3. Frontend memanggil fungsi `verifyAudit(auditId, currentHash)` pada Smart Contract secara *read-only* (tanpa biaya gas).
  4. Smart contract mengembalikan status `true` jika cocok, atau `false` jika tidak cocok.
- Jika tidak cocok, antarmuka menandai entri dengan label merah **"TAMPERED / TERDETEKSI MANIPULASI"** dan menampilkan selisih hash.

### FR-05: Dasbor Analitik & Tata Kelola (Executive Dashboard)
- Kartu metrik: Total Entri, Aktivitas Hari Ini, Persentase Terlindungi Blockchain, Peringatan Pelanggaran Integritas.
- Visualisasi grafik: Tren log 7 hari terakhir dan diagram sebaran kategori aktivitas TI.

### FR-06: Pembuatan Laporan Resmi (Audit Report Generator)
- Pengguna dengan peran Auditor/Admin dapat mengunduh berkas laporan dalam format PDF.
- Laporan mencakup metadata lengkap aktivitas, tanda tangan digital, tautan *blockchain explorer* (Sepolia Etherscan), dan kesimpulan status integritas data.

### FR-07: Tata Kelola Smart Contract (Contract Governance)
- Pemilik kontrak (*Owner*) dapat mendaftarkan (*whitelist*) atau mencabut (*revoke*) izin alamat *wallet* staf operasional yang diperbolehkan merekam audit.

---

## 5. KEBUTUHAN NON-FUNGSIONAL (NON-FUNCTIONAL REQUIREMENTS)

1. **Integritas & Immutabilitas (Security & Integrity):** 
   Hash yang telah masuk ke dalam Smart Contract tidak dapat ditimpa atau dihapus oleh siapapun, termasuk pemilik kontrak.
2. **Efisiensi Biaya Komputasi (Gas Cost Efficiency):** 
   Sistem mengusung konsep *Minimalist On-Chain Data*. Yang dikirim ke blockchain hanyalah `uint256` (ID) dan `bytes32` (Hash), sehingga biaya gas tetap konstan (~50.000 gas) berapapun panjangnya deskripsi log.
3. **Privasi Data (Data Privacy):** 
   Data sensitif perusahaan (seperti detail IP, nama pegawai, rincian konfigurasi) tidak diunggah ke blockchain publik, melainkan tetap di database lokal. Hanya sidik jari (*hash*) satu arah yang berada di jaringan publik.
4. **Responsivitas Antarmuka:** 
   Antarmuka web harus beradaptasi dengan mulus pada perangkat desktop dan laptop dengan waktu muat halaman < 2 detik.
5. **Kemudahan Penggunaan (Usability):** 
   Pesan kesalahan dan petunjuk transaksi MetaMask disajikan dalam Bahasa Indonesia yang komunikatif bagi pemula.

---

## 6. ARSITEKTUR TEKNIS SISTEM

```
+-------------------------------------------------------------------+
|                        PENGGUNA (BROWSER)                         |
|  React.js (Vite) + Tailwind CSS + Ethers.js + MetaMask Extension  |
+------------------+------------------------------+-----------------+
                   |                              |
      HTTP / REST API Requests       Web3 RPC (eth_sendTransaction)
                   |                              |
                   v                              v
+------------------+--------------+  +------------+-----------------+
|         BACKEND APPLICATION     |  |     ETHEREUM BLOCKCHAIN      |
|    Node.js + Express.js API     |  |       (Sepolia Testnet)      |
|   - Autentikasi JWT             |  |                              |
|   - Hashing Engine (SHA-256)    |  |  Smart Contract:             |
|   - Controller & Validasi       |  |  ITAuditTrail.sol            |
+------------------+--------------+  |  - recordAudit(id, hash)     |
                   |                 |  - verifyAudit(id, hash)     |
              Mongoose ORM           |  - getAuditRecord(id)        |
                   |                 +------------------------------+
                   v
+------------------+--------------+
|            DATABASE             |
|      MongoDB Database           |
|  - Koleksi: users               |
|  - Koleksi: audit_entries       |
+---------------------------------+
```

---

## 7. STRATEGI PENGUJIAN & DEMO AKADEMIS (DEMO SCENARIOS)

Untuk meyakinkan dosen penilai dan audiens, sistem dirancang untuk dapat mendemonstrasikan 2 skenario pengujian utama:

### Skenario A: Siklus Normal (Golden Flow)
1. Staf IT mengisi form aktivitas perbaikan firewall server.
2. Sistem mencatat di database, mengonfirmasi transaksi melalui MetaMask, dan mencatatkan hash ke smart contract.
3. Auditor membuka menu verifikasi. Sistem membandingkan data database dengan blockchain -> **Status: VALID (Hijau)**.

### Skenario B: Simulasi Serangan / Manipulasi Admin (Tamper Attack Simulation)
1. Untuk membuktikan keunggulan blockchain, dilakukan simulasi di mana seorang "Admin Jahat" mengubah data log langsung melalui database MongoDB (misal: mengubah status insiden kritis menjadi pemeliharaan biasa).
2. Auditor menekan tombol "Verifikasi Integritas".
3. Sistem menghitung ulang hash data yang telah diedit tersebut.
4. Sistem membandingkan hash baru dengan hash asli yang terkunci di blockchain.
5. Hasil: **TERDETEKSI MODIFIKASI / TIDAK VALID (Merah)** beserta indikasi bahwa integritas rekaman telah dirusak!

---

## 8. GLOSARIUM UNTUK TATA KELOLA TI

- **Audit Trail:** Jejak kronologis rekaman komputer yang memungkinkan rekonstruksi peristiwa operasional sistem.
- **Immutability:** Sifat data pada blockchain yang tidak dapat diedit atau dihapus setelah divalidasi oleh konsensus.
- **Smart Contract:** Program logika yang disimpan di blockchain dan berjalan secara otomatis saat syarat terpenuhi.
- **Cryptographic Hash (SHA-256):** Algoritma satu arah yang mengubah masukan data apapun menjadi deretan 64 karakter heksadesimal unik.
- **MetaMask:** Antarmuka dompet digital dan penyedia *Web3 Provider* yang memungkinkan aplikasi web berkomunikasi dengan blockchain Ethereum.
- **Gas Fee:** Kompensasi komputasi yang dibayarkan ke jaringan untuk mengeksekusi operasi penulisan (*write operation*) pada blockchain.
