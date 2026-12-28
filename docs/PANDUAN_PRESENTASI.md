# 🎤 PANDUAN & STRATEGI PRESENTASI RANCANGAN PROYEK
## Topik: TrustAudit — Sistem IT Audit Trail Berbasis Smart Contract Blockchain
**Mata Kuliah:** Pemrograman Blockchain  
**Target Audiens:** Dosen Pengampu & Rekan Mahasiswa Jurusan Tata Kelola TI

---

## 🎯 TUJUAN UTAMA PRESENTASI
Menjawab kebingungan umum dosen:  
> *"Apa hubungan antara jurusan Tata Kelola TI (IT Governance) dengan Pemrograman Blockchain?"*

**Kunci Jawaban:**  
Blockchain **bukan hanya uang kripto**. Dalam Tata Kelola TI (COBIT & ISO 27001), masalah terbesar audit log adalah **kepercayaan dan risiko manipulasi oleh orang dalam (*insider tampering*)**. Blockchain adalah teknologi buku besar kekal (*immutable ledger*) terbaik di dunia untuk membuktikan keaslian dan integritas audit trail secara independen tanpa bergantung pada pihak ketiga.

---

## 📑 STRUKTUR SLIDE PRESENTASI (10 - 15 MENIT)

### Slide 1: Judul Proyek & Identitas
- **Judul:** TrustAudit: Rancang Bangun Sistem Pencatatan IT Audit Trail Berbasis Smart Contract Blockchain
- **Sub-judul:** Mengintegrasikan Prinsip Tata Kelola TI (IT Governance) dengan Integritas Data Terdesentralisasi
- **Nama & NIM Anda**

> **Script Presentasi (Apa yang diucapkan):**  
> *"Selamat pagi/siang Bapak Dosen dan rekan-rekan. Hari ini saya akan mempresentasikan rancangan proyek akhir Pemrograman Blockchain saya berjudul **TrustAudit**. Proyek ini secara khusus dirancang untuk menjembatani disiplin ilmu kita di Tata Kelola TI dengan keunggulan teknologi Blockchain."*

---

### Slide 2: Latar Belakang & Masalah di Lapangan (The Problem)
- **Fakta:** Di dunia enterprise, setiap aktivitas sistem (ganti password, ubah firewall, akses database) dicatat dalam *Audit Trail*.
- **Masalah Utama:** Log audit konvensional disimpan di database terpusat (MySQL/Oracle/MongoDB).
- **Titik Lemah Kritis:** Siapapun yang memiliki akses *Super Admin / Root* dapat mengubah atau menghapus log tersebut via perintah SQL (`UPDATE audit_log SET status='normal' WHERE id=123`).
- **Akibat:** Catatan audit tidak lagi objektif dan kehilangan integritas di hadapan auditor eksternal.

> **Script Presentasi:**  
> *"Dalam standar IT Governance seperti COBIT 2019 maupun ISO 27001, audit trail adalah instrumen utama untuk akuntabilitas. Namun, di lapangan ada celah besar: administrator database memiliki kuasa penuh untuk memodifikasi log jika terjadi insiden atau kecurangan. Akibatnya, bukti audit menjadi rentan disangkal (repudiation)."*

---

### Slide 3: Solusi yang Diajukan (The Solution)
- **Pendekatan Hybrid (Off-Chain + On-Chain):**
  - Data operasional lengkap disimpan di Database (cepat & gratis).
  - Sidik jari digital (*Cryptographic Hash* SHA-256) disimpan di **Smart Contract Blockchain** (kekal & tidak bisa diedit).
- **Mengapa tidak semua disimpan di blockchain?**
  - Menghindari pemborosan *gas fee* dan melindungi privasi data perusahaan dari publik.

> **Script Presentasi:**  
> *"Solusi yang saya tawarkan adalah arsitektur Hybrid. Data detail tetap berada di server lokal untuk kecepatan query, namun setiap kali log dibuat, sistem menghitung sidik jari digitalnya (hash SHA-256) dan menguncinya secara permanen ke dalam Smart Contract Ethereum. Sekali tercatat di blockchain, data tersebut tidak akan pernah bisa dihapus atau diubah oleh siapapun, bahkan oleh pemilik sistem sekalipun."*

---

### Slide 4: Arsitektur Sistem & Alur Kerja
- Tampilkan diagram arsitektur:
  1. Staf IT melakukan aksi -> Form diisi di web (React.js).
  2. Data tersimpan di server lokal, hash SHA-256 di-generate.
  3. Konfirmasi tanda tangan kriptografis melalui MetaMask.
  4. Hash terkunci di Smart Contract Ethereum (Sepolia Testnet).
  5. Auditor dapat memverifikasi kesesuaian data kapan saja hanya dengan 1 klik.

---

### Slide 5: Fitur Utama Aplikasi
1. **Pencatatan Log Terstruktur:** Kategori risiko (Rendah, Sedang, Tinggi, Kritis), aset terdampak, dan deskripsi.
2. **Mesin Verifikasi Integritas:** Membandingkan hash saat ini vs hash di blockchain.
3. **Detektor Manipulasi Otomatis:** Memberi sinyal bahaya (Merah) jika ada rekaman database yang diedit manual.
4. **Laporan Audit Resmi (PDF):** Disertai *Transaction Hash* untuk pembuktian pihak ketiga.

---

### Slide 6: Skenario Demo Praktis (Killer Feature saat Sidang/Penilaian)
- **Demo 1 (Normal Flow):** Input log aktivitas -> Dicatat ke blockchain -> Status: VALID (Hijau).
- **Demo 2 (Serangan Manipulasi):** Kita sengaja membuka database MongoDB dan mengedit teks deskripsi secara diam-diam -> Klik verifikasi di web -> Sistem langsung mendeteksi: **TAMPERED / TIDAK VALID (Merah)** karena hash-nya tidak lagi cocok dengan blockchain!

> **Script Presentasi:**  
> *"Kelebihan utama aplikasi ini saat diuji coba nanti adalah kita bisa mendemonstrasikan secara nyata apa jadinya jika ada admin yang nakal mencoba mengubah database. Sistem akan langsung membunyikan alarm karena blockchain memegang bukti hash asli yang tidak bisa dibantah."*

---

### Slide 7: Tech Stack & Roadmap 7 Minggu
- **Frontend:** React.js, Tailwind CSS, Ethers.js
- **Backend:** Node.js, Express.js, MongoDB
- **Smart Contract:** Solidity, Hardhat, Sepolia Testnet
- **Dompet:** MetaMask
- **Roadmap:** Diselesaikan terstruktur dalam 7 minggu hingga siap dipublikasikan di GitHub.

---

### Slide 8: Penutup & Kesimpulan
- **Kesimpulan:** TrustAudit membuktikan bahwa Blockchain adalah solusi nyata bagi pilar *Internal Control & Assurance* dalam Tata Kelola TI.
- Membuka sesi tanya jawab (Q&A).

---

## ❓ ANTISIPASI PERTANYAAN DOSEN & CARA MENJAWABNYA

### Q1: *"Kenapa harus pakai Blockchain? Bukankah bisa pakai hash di database saja?"*
> **Jawaban Anda:**  
> *"Jika hash disimpan di database biasa, admin yang mengubah data juga bisa sekaligus mengubah hash-nya di tabel database tersebut, sehingga manipulasi tetap tidak terdeteksi.  
> Sedangkan di blockchain, sekali hash tercatat melalui transaksi yang telah dikonfirmasi oleh konsensus jaringan terdesentralisasi, tidak ada hak akses atau query apapun yang bisa mengedit blok tersebut. Itulah mengapa blockchain memberikan jaminan keaslian sejati."*

### Q2: *"Biaya gas di blockchain mahal, apakah ini efisien untuk perusahaan?"*
> **Jawaban Anda:**  
> *"Sangat efisien, Pak/Bu, karena sistem ini menerapkan arsitektur hybrid. Kita tidak menyimpan teks panjang di blockchain yang memakan banyak gas. Yang dikirimkan ke smart contract hanyalah satu pasang data kecil: ID unik (`uint256`) dan Hash 32-byte (`bytes32`). Biaya gasnya konstan dan sangat kecil (~50.000 gas), dan untuk tahap ini berjalan di Sepolia Testnet yang gratis."*

### Q3: *"Bagaimana menjaga kerahasiaan data jika blockchain bersifat publik?"*
> **Jawaban Anda:**  
> *"Itu keunggulan dari pendekatan hashing SHA-256 satu arah. Data sensitif perusahaan seperti alamat IP server, username, atau detail konfigurasi hanya tersimpan di database lokal yang privat. Publik di blockchain hanya melihat deretan karakter acak (hash). Dari hash tersebut, tidak ada yang bisa mendekripsi kembali isi data aslinya, namun hash itu menjadi bukti otentik saat dicocokkan."*	
