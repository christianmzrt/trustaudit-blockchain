# 📋 Rancangan Detail Sistem IT Audit Trail Berbasis Smart Contract Blockchain

## Daftar Isi

1. [Latar Belakang & Rumusan Masalah](#1-latar-belakang--rumusan-masalah)
2. [Tujuan Proyek](#2-tujuan-proyek)
3. [Konsep Solusi](#3-konsep-solusi)
4. [Arsitektur Sistem](#4-arsitektur-sistem)
5. [Peran Pengguna (User Roles)](#5-peran-pengguna-user-roles)
6. [Deskripsi Fitur Lengkap](#6-deskripsi-fitur-lengkap)
7. [Desain Smart Contract](#7-desain-smart-contract)
8. [Model Data](#8-model-data)
9. [Alur Pengguna (User Flow)](#9-alur-pengguna-user-flow)
10. [Deskripsi Halaman / Wireframe](#10-deskripsi-halaman--wireframe)
11. [Tech Stack & Justifikasi](#11-tech-stack--justifikasi)
12. [Mekanisme Kerja Sistem](#12-mekanisme-kerja-sistem)
13. [Timeline Implementasi (7 Minggu)](#13-timeline-implementasi-7-minggu)
14. [Batasan & Asumsi](#14-batasan--asumsi)
15. [Glossary](#15-glossary)

---

## 1. Latar Belakang & Rumusan Masalah

### 1.1 Latar Belakang

Dalam konteks **Tata Kelola Teknologi Informasi** (IT Governance), **audit trail** merupakan salah satu komponen paling krusial. Audit trail adalah catatan kronologis yang mendokumentasikan seluruh aktivitas yang terjadi dalam sebuah sistem informasi — siapa yang melakukan apa, kapan, dan terhadap sistem apa.

Frameworks IT Governance terkemuka seperti **COBIT** (Control Objectives for Information and Related Technologies) dan **ISO 27001** (Information Security Management) mensyaratkan organisasi untuk memelihara audit trail yang **lengkap, akurat, dan tidak dapat dimanipulasi** sebagai bagian dari pengendalian internal.

### 1.2 Permasalahan dengan Sistem Audit Trail Konvensional

Sistem audit trail konvensional umumnya menyimpan log dalam database atau file log biasa. Pendekatan ini memiliki beberapa kelemahan mendasar:

| No | Permasalahan | Dampak |
|----|-------------|--------|
| 1 | **Log dapat dimodifikasi** oleh administrator database | Catatan audit menjadi tidak dapat dipercaya |
| 2 | **Log dapat dihapus** secara sengaja maupun tidak sengaja | Hilangnya bukti aktivitas penting |
| 3 | **Tidak ada mekanisme verifikasi** apakah log masih asli | Sulit membuktikan integritas data saat audit |
| 4 | **Centralized single point of failure** | Jika server rusak, seluruh audit trail hilang |
| 5 | **Tidak transparan** | Tidak ada cara bagi pihak ketiga untuk memverifikasi secara independen |

### 1.3 Rumusan Masalah

> Bagaimana merancang dan membangun sistem pencatatan audit trail aktivitas TI yang **tidak dapat dimanipulasi (immutable)**, **transparan**, dan **dapat diverifikasi secara independen** dengan memanfaatkan teknologi Smart Contract pada Blockchain?

---

## 2. Tujuan Proyek

### 2.1 Tujuan Umum
Merancang dan membangun aplikasi web **Sistem IT Audit Trail** yang memanfaatkan teknologi Smart Contract Blockchain untuk menjamin integritas dan keabsahan catatan audit.

### 2.2 Tujuan Khusus
1. Membangun smart contract yang mampu menyimpan hash dari setiap entri audit secara permanen di blockchain
2. Membangun antarmuka web yang memudahkan pencatatan dan penelusuran audit trail
3. Mengimplementasikan mekanisme verifikasi integritas data audit terhadap catatan di blockchain
4. Menghasilkan laporan audit yang dapat diekspor untuk keperluan compliance
5. Mendemonstrasikan relevansi teknologi blockchain dalam konteks Tata Kelola TI

---

## 3. Konsep Solusi

### 3.1 Pendekatan Hybrid: Off-Chain + On-Chain

Sistem ini menggunakan **pendekatan hybrid**, yaitu kombinasi penyimpanan tradisional (off-chain) dan blockchain (on-chain):

```mermaid
flowchart LR
    subgraph "Off-Chain (Database)"
        A["Data Lengkap Audit\n(detail, lampiran, metadata)"]
    end
    subgraph "On-Chain (Blockchain)"
        B["Hash Data Audit\n(bukti integritas)"]
    end
    A -->|"Hash SHA-256"| B
    B -->|"Verifikasi"| A
```

**Mengapa hybrid?**
- Menyimpan seluruh data di blockchain itu **mahal** (biaya gas per transaksi) dan **lambat**
- Data lengkap disimpan di **database biasa** untuk efisiensi query dan pencarian
- **Hash (sidik jari digital)** dari data disimpan di blockchain sebagai bukti
- Jika ada yang mengubah data di database, hash-nya akan **berbeda** dengan yang di blockchain → terdeteksi sebagai **manipulasi**

### 3.2 Analogi Sederhana

Bayangkan Anda menulis catatan di buku (database), lalu memfoto setiap halaman dan menyimpan fotonya di brankas yang tidak bisa dibuka oleh siapapun (blockchain). Jika ada yang mengubah tulisan di buku, Anda tinggal bandingkan dengan foto di brankas — langsung ketahuan bahwa ada perubahan.

---

## 4. Arsitektur Sistem

### 4.1 Diagram Arsitektur Keseluruhan

```mermaid
flowchart TB
    subgraph "Frontend - Browser Pengguna"
        UI["Aplikasi Web\n(React.js)"]
        MM["MetaMask Wallet\n(Ekstensi Browser)"]
    end

    subgraph "Backend - Server"
        API["REST API\n(Node.js + Express)"]
        DB["Database\n(MongoDB)"]
    end

    subgraph "Blockchain - Ethereum Testnet"
        SC["Smart Contract\nITAuditTrail.sol"]
    end

    UI -->|"HTTP Request\n(CRUD Data)"| API
    API -->|"Simpan/Query\nData Audit"| DB
    UI -->|"Tanda Tangan\nTransaksi"| MM
    MM -->|"Kirim Transaksi\n(Record Hash)"| SC
    UI -->|"Baca Data\nBlockchain"| SC
    API -->|"Generate Hash\nSHA-256"| API
```

### 4.2 Penjelasan Komponen

| Komponen | Teknologi | Fungsi |
|----------|-----------|--------|
| **Frontend** | React.js + Vite | Antarmuka pengguna (tampilan web) |
| **Backend API** | Node.js + Express.js | Server yang memproses data, menyimpan ke database |
| **Database** | MongoDB | Menyimpan data lengkap audit trail |
| **Smart Contract** | Solidity (di Ethereum) | Menyimpan hash audit di blockchain |
| **Wallet** | MetaMask | Tanda tangan digital untuk transaksi blockchain |
| **Blockchain Library** | Ethers.js | Penghubung antara aplikasi web dengan blockchain |
| **Dev Environment** | Hardhat | Alat untuk mengembangkan dan menguji smart contract |

### 4.3 Alur Data Pencatatan Audit

```mermaid
sequenceDiagram
    actor User as Staf IT
    participant FE as Frontend (Web)
    participant BE as Backend (API)
    participant DB as Database
    participant MM as MetaMask
    participant BC as Blockchain

    User->>FE: 1. Isi form audit
    FE->>BE: 2. Kirim data audit
    BE->>BE: 3. Generate hash SHA-256 dari data
    BE->>DB: 4. Simpan data + hash ke database
    DB-->>BE: 5. Konfirmasi tersimpan (dapat ID)
    BE-->>FE: 6. Kirim ID + hash ke frontend
    FE->>MM: 7. Minta tanda tangan untuk transaksi
    MM-->>User: 8. Popup konfirmasi di MetaMask
    User->>MM: 9. Approve transaksi
    MM->>BC: 10. Kirim hash ke smart contract
    BC-->>FE: 11. Konfirmasi + TX hash
    FE->>BE: 12. Update record dengan TX hash
    BE->>DB: 13. Simpan TX hash
    FE-->>User: 14. Notifikasi: "Audit tercatat di blockchain ✅"
```

### 4.4 Alur Data Verifikasi Audit

```mermaid
sequenceDiagram
    actor Auditor as Auditor
    participant FE as Frontend (Web)
    participant BE as Backend (API)
    participant DB as Database
    participant BC as Blockchain

    Auditor->>FE: 1. Klik "Verifikasi" pada entri audit
    FE->>BE: 2. Request data audit dari database
    BE->>DB: 3. Query data audit
    DB-->>BE: 4. Return data audit
    BE->>BE: 5. Re-generate hash dari data saat ini
    BE-->>FE: 6. Kirim data + hash baru
    FE->>BC: 7. Baca hash asli dari blockchain
    BC-->>FE: 8. Return hash yang tersimpan
    FE->>FE: 9. Bandingkan hash DB vs hash Blockchain
    
    alt Hash Sama
        FE-->>Auditor: ✅ "Data VALID - tidak ada perubahan"
    else Hash Berbeda
        FE-->>Auditor: ❌ "Data TIDAK VALID - terdeteksi modifikasi!"
    end
```

---

## 5. Peran Pengguna (User Roles)

Sistem memiliki **3 peran pengguna** dengan hak akses yang berbeda:

### 5.1 Tabel Hak Akses

| Fitur | Admin | Auditor | Staf IT |
|-------|:-----:|:-------:|:-------:|
| Login / Logout | ✅ | ✅ | ✅ |
| Lihat Dashboard | ✅ | ✅ | ✅ |
| Catat Entri Audit Baru | ✅ | ❌ | ✅ |
| Lihat Semua Log Audit | ✅ | ✅ | ❌ (hanya milik sendiri) |
| Verifikasi Integritas Data | ✅ | ✅ | ✅ (hanya milik sendiri) |
| Generate Laporan | ✅ | ✅ | ❌ |
| Kelola Pengguna | ✅ | ❌ | ❌ |
| Lihat Statistik Lengkap | ✅ | ✅ | ❌ |

### 5.2 Deskripsi Peran

**👤 Admin**
- Memiliki akses penuh ke seluruh fitur sistem
- Mengelola akun pengguna (tambah, edit, nonaktifkan)
- Mengkonfigurasi kategori dan tingkat risiko
- Contoh: Kepala Divisi IT, IT Manager

**🔍 Auditor**
- Fokus pada pemeriksaan dan verifikasi audit trail
- Dapat melihat seluruh log tanpa bisa menambah/mengubah
- Dapat membuat laporan audit
- Contoh: Internal Auditor, Compliance Officer

**💻 Staf IT**
- Mencatat aktivitas IT yang mereka lakukan
- Hanya bisa melihat dan memverifikasi entri milik sendiri
- Contoh: System Administrator, Database Administrator, Network Engineer

---

## 6. Deskripsi Fitur Lengkap

### 6.1 Autentikasi & Otorisasi

**Deskripsi**: Sistem login/register dengan role-based access control.

| Item | Detail |
|------|--------|
| Login | Username/email + password |
| Register | Hanya bisa dilakukan oleh Admin |
| Session | JSON Web Token (JWT) |
| Proteksi | Setiap halaman dicek sesuai role pengguna |

---

### 6.2 Dashboard

**Deskripsi**: Halaman utama setelah login yang menampilkan ringkasan kondisi sistem audit.

**Komponen Dashboard:**

| Widget | Deskripsi | Visual |
|--------|-----------|--------|
| **Total Entri Audit** | Jumlah total entri yang tercatat | Angka besar dengan ikon |
| **Entri Hari Ini** | Jumlah entri yang dibuat hari ini | Angka besar dengan ikon |
| **Terverifikasi Blockchain** | Jumlah entri yang sudah tercatat di blockchain | Angka besar + persentase |
| **Peringatan Integritas** | Jumlah entri yang terdeteksi tidak valid (jika ada) | Angka merah jika > 0 |
| **Grafik Aktivitas** | Grafik batang: jumlah audit per hari (7 hari terakhir) | Bar chart |
| **Distribusi Kategori** | Grafik lingkaran: proporsi per kategori audit | Pie/Donut chart |
| **Distribusi Tingkat Risiko** | Grafik: proporsi per tingkat risiko | Bar chart berwarna |
| **Aktivitas Terbaru** | Tabel 5 entri audit terbaru | Tabel ringkas |

---

### 6.3 Pencatatan Audit Baru (Create Audit Entry)

**Deskripsi**: Form untuk mencatat aktivitas IT baru ke dalam sistem.

**Field Form:**

| Field | Tipe Input | Wajib? | Keterangan |
|-------|-----------|--------|------------|
| **Kategori Aktivitas** | Dropdown | Ya | Pilihan: Perubahan Sistem, Akses Data, Insiden Keamanan, Konfigurasi, Manajemen Pengguna, Pemeliharaan, Lainnya |
| **Nama Aktivitas** | Text input | Ya | Contoh: "Update firewall rules", "Backup database" |
| **Sistem/Aset Terkait** | Text input | Ya | Contoh: "Server Produksi A", "Database HR" |
| **Tingkat Risiko** | Dropdown | Ya | Rendah, Sedang, Tinggi, Kritis |
| **Deskripsi Detail** | Text area | Ya | Penjelasan lengkap aktivitas yang dilakukan |
| **Tanggal & Waktu** | Date-time picker | Ya | Kapan aktivitas dilakukan (default: sekarang) |
| **Catatan Tambahan** | Text area | Tidak | Informasi tambahan jika diperlukan |

**Proses setelah submit:**
1. Data disimpan ke database → mendapat ID unik
2. Hash SHA-256 dibuat dari gabungan seluruh field data
3. Pengguna diminta konfirmasi MetaMask untuk merekam hash ke blockchain
4. Setelah transaksi blockchain berhasil, transaction hash disimpan ke database
5. Status entri berubah menjadi "Tercatat di Blockchain ✅"

---

### 6.4 Daftar Audit Trail (Audit Log Viewer)

**Deskripsi**: Halaman utama untuk menelusuri seluruh catatan audit dengan fitur pencarian dan filter.

**Fitur Tabel:**
- **Pencarian** (search bar): Cari berdasarkan nama aktivitas, sistem, atau deskripsi
- **Filter Kategori**: Filter berdasarkan kategori aktivitas
- **Filter Tingkat Risiko**: Filter berdasarkan level risiko
- **Filter Tanggal**: Rentang tanggal (dari - sampai)
- **Filter Status Blockchain**: Semua / Tercatat / Belum Tercatat
- **Sortir**: Berdasarkan tanggal (terbaru/terlama), risiko, kategori
- **Pagination**: 10/25/50 entri per halaman

**Kolom Tabel:**

| Kolom | Keterangan |
|-------|------------|
| ID | Nomor unik entri |
| Tanggal/Waktu | Kapan aktivitas dilakukan |
| Pencatat | Siapa yang mencatat |
| Kategori | Kategori aktivitas |
| Nama Aktivitas | Judul singkat aktivitas |
| Sistem/Aset | Target sistem |
| Risiko | Badge berwarna (Hijau/Kuning/Oranye/Merah) |
| Status Blockchain | ✅ Tercatat / ⏳ Pending / ❌ Belum |
| Aksi | Tombol: Detail, Verifikasi |

---

### 6.5 Detail Entri Audit

**Deskripsi**: Halaman detail yang menampilkan seluruh informasi dari satu entri audit.

**Informasi yang ditampilkan:**
- Seluruh field data audit (lihat 6.3)
- Informasi pencatat (nama, role, timestamp pencatatan)
- **Informasi Blockchain:**
  - Status: Tercatat / Belum Tercatat
  - Transaction Hash (link ke block explorer)
  - Block Number
  - Data Hash yang tersimpan di blockchain
- **Tombol Aksi:**
  - "Verifikasi Integritas" → jalankan proses verifikasi
  - "Catat ke Blockchain" → jika belum tercatat, bisa direkam
  - "Cetak" → cetak detail entri

---

### 6.6 Verifikasi Integritas

**Deskripsi**: Fitur inti sistem — memverifikasi apakah data audit di database masih identik dengan yang tercatat di blockchain.

**Cara Kerja:**
1. Sistem mengambil data audit dari database
2. Sistem menghitung ulang hash dari data tersebut
3. Sistem membaca hash yang tersimpan di blockchain (melalui smart contract)
4. Kedua hash dibandingkan

**Hasil Verifikasi:**

| Hasil | Tampilan | Arti |
|-------|----------|------|
| ✅ **VALID** | Badge hijau + detail hash | Data tidak berubah sejak dicatat di blockchain |
| ❌ **TIDAK VALID** | Badge merah + peringatan | Data telah dimodifikasi setelah dicatat di blockchain! |
| ⏳ **BELUM TERCATAT** | Badge abu-abu | Data belum direkam ke blockchain |

**Verifikasi Batch**: Auditor juga bisa menjalankan verifikasi massal untuk seluruh entri sekaligus, menghasilkan laporan integritas keseluruhan.

---

### 6.7 Laporan Audit

**Deskripsi**: Fitur untuk menghasilkan laporan audit dalam format yang siap cetak/export.

**Jenis Laporan:**
1. **Laporan Aktivitas Periodik** — Rekap semua aktivitas dalam rentang waktu tertentu
2. **Laporan Verifikasi Integritas** — Hasil verifikasi seluruh data terhadap blockchain
3. **Laporan Berdasarkan Risiko** — Ringkasan aktivitas dikelompokkan per tingkat risiko
4. **Laporan Per Kategori** — Ringkasan aktivitas dikelompokkan per kategori

**Format Export:** PDF (menggunakan library jsPDF atau html2canvas)

**Isi Laporan:**
- Header: Nama organisasi, periode, tanggal cetak
- Ringkasan statistik
- Tabel detail entri
- Status verifikasi blockchain
- Footer: Dibuat oleh sistem, tanda tangan digital

---

### 6.8 Manajemen Pengguna (Admin Only)

**Deskripsi**: Halaman untuk mengelola akun pengguna sistem.

**Fitur:**
- Tambah pengguna baru (nama, email, password awal, role)
- Edit data pengguna
- Nonaktifkan / Aktifkan akun
- Reset password
- Lihat daftar semua pengguna dengan status aktif/nonaktif

---

## 7. Desain Smart Contract

### 7.1 Struktur Smart Contract

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ITAuditTrail
 * @dev Smart contract untuk menyimpan hash audit trail secara immutable
 * @notice Contract ini menyimpan bukti integritas (hash) dari setiap entri audit
 */
contract ITAuditTrail {
    
    // ===================== STRUKTUR DATA =====================
    
    /// @dev Struktur untuk menyimpan satu catatan audit di blockchain
    struct AuditRecord {
        bytes32 dataHash;       // Hash SHA-256 dari data audit
        uint256 timestamp;      // Waktu pencatatan di blockchain
        address recorder;       // Alamat wallet pencatat
        bool exists;            // Flag apakah record ada
    }
    
    // ===================== STATE VARIABLES =====================
    
    address public owner;                              // Pemilik contract
    uint256 public totalRecords;                       // Total catatan
    mapping(uint256 => AuditRecord) public records;    // Mapping ID → Record
    mapping(address => bool) public authorizedUsers;   // Daftar pengguna terotorisasi
    
    // ===================== EVENTS =====================
    
    /// @dev Event yang dipancarkan saat audit baru dicatat
    event AuditRecorded(
        uint256 indexed auditId,
        bytes32 dataHash,
        address indexed recorder,
        uint256 timestamp
    );
    
    /// @dev Event saat pengguna ditambahkan/dihapus
    event UserAuthorizationChanged(
        address indexed user, 
        bool authorized
    );
    
    // ===================== MODIFIERS =====================
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Hanya owner yang bisa melakukan ini");
        _;
    }
    
    modifier onlyAuthorized() {
        require(
            authorizedUsers[msg.sender] || msg.sender == owner,
            "Anda tidak memiliki izin"
        );
        _;
    }
    
    // ===================== CONSTRUCTOR =====================
    
    constructor() {
        owner = msg.sender;
        authorizedUsers[msg.sender] = true;
    }
    
    // ===================== FUNGSI UTAMA =====================
    
    /**
     * @dev Mencatat hash audit baru ke blockchain
     * @param _auditId ID unik dari entri audit (dari database)
     * @param _dataHash Hash SHA-256 dari data audit
     */
    function recordAudit(uint256 _auditId, bytes32 _dataHash) 
        external 
        onlyAuthorized 
    {
        require(!records[_auditId].exists, "Audit ID sudah tercatat");
        require(_dataHash != bytes32(0), "Hash tidak boleh kosong");
        
        records[_auditId] = AuditRecord({
            dataHash: _dataHash,
            timestamp: block.timestamp,
            recorder: msg.sender,
            exists: true
        });
        
        totalRecords++;
        
        emit AuditRecorded(_auditId, _dataHash, msg.sender, block.timestamp);
    }
    
    /**
     * @dev Memverifikasi apakah hash data cocok dengan yang tercatat
     * @param _auditId ID entri audit
     * @param _dataHash Hash yang ingin diverifikasi
     * @return valid True jika hash cocok
     * @return onChainHash Hash yang tersimpan di blockchain
     * @return recordTimestamp Waktu pencatatan
     */
    function verifyAudit(uint256 _auditId, bytes32 _dataHash) 
        external 
        view 
        returns (bool valid, bytes32 onChainHash, uint256 recordTimestamp) 
    {
        require(records[_auditId].exists, "Audit ID tidak ditemukan");
        
        AuditRecord memory record = records[_auditId];
        return (
            record.dataHash == _dataHash,
            record.dataHash,
            record.timestamp
        );
    }
    
    /**
     * @dev Mengambil detail catatan audit
     * @param _auditId ID entri audit
     */
    function getAuditRecord(uint256 _auditId) 
        external 
        view 
        returns (bytes32 dataHash, uint256 timestamp, address recorder) 
    {
        require(records[_auditId].exists, "Audit ID tidak ditemukan");
        AuditRecord memory record = records[_auditId];
        return (record.dataHash, record.timestamp, record.recorder);
    }
    
    // ===================== ADMIN FUNCTIONS =====================
    
    function authorizeUser(address _user) external onlyOwner {
        authorizedUsers[_user] = true;
        emit UserAuthorizationChanged(_user, true);
    }
    
    function revokeUser(address _user) external onlyOwner {
        authorizedUsers[_user] = false;
        emit UserAuthorizationChanged(_user, false);
    }
}
```

### 7.2 Penjelasan Fungsi Smart Contract

| Fungsi | Tipe | Deskripsi | Gas Cost |
|--------|------|-----------|----------|
| `recordAudit()` | Write (Transaksi) | Menyimpan hash audit baru ke blockchain. Memerlukan tanda tangan MetaMask dan biaya gas. | ~50,000 gas |
| `verifyAudit()` | Read (Gratis) | Membandingkan hash yang diberikan dengan hash di blockchain. Tidak butuh gas. | 0 (view) |
| `getAuditRecord()` | Read (Gratis) | Mengambil detail record yang tersimpan. | 0 (view) |
| `authorizeUser()` | Write (Transaksi) | Owner menambahkan pengguna yang bisa mencatat audit. | ~30,000 gas |
| `revokeUser()` | Write (Transaksi) | Owner mencabut izin pengguna. | ~15,000 gas |

> [!NOTE]
> **Gas** adalah satuan biaya komputasi di Ethereum. Di **testnet** (jaringan uji coba), gas bisa didapat gratis melalui faucet, jadi tidak ada biaya nyata selama pengembangan dan demo.

---

## 8. Model Data

### 8.1 Skema Database (MongoDB)

#### Collection: `users`
```json
{
  "_id": "ObjectId",
  "nama": "string",
  "email": "string (unique)",
  "password": "string (hashed bcrypt)",
  "role": "string (admin | auditor | staf_it)",
  "walletAddress": "string (alamat MetaMask, opsional)",
  "aktif": "boolean",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

#### Collection: `audit_entries`
```json
{
  "_id": "ObjectId",
  "auditId": "number (auto-increment, digunakan sebagai ID di blockchain)",
  "kategori": "string (enum: perubahan_sistem | akses_data | insiden_keamanan | konfigurasi | manajemen_pengguna | pemeliharaan | lainnya)",
  "namaAktivitas": "string",
  "sistemAset": "string",
  "tingkatRisiko": "string (enum: rendah | sedang | tinggi | kritis)",
  "deskripsi": "string",
  "tanggalAktivitas": "datetime",
  "catatanTambahan": "string (opsional)",
  
  "pencatat": {
    "userId": "ObjectId (ref: users)",
    "nama": "string",
    "role": "string"
  },
  
  "blockchain": {
    "dataHash": "string (SHA-256 hash)",
    "txHash": "string (transaction hash, null jika belum)",
    "blockNumber": "number (null jika belum)",
    "tercatat": "boolean",
    "tanggalTercatat": "datetime (null jika belum)"
  },
  
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### 8.2 Diagram Relasi

```mermaid
erDiagram
    USERS ||--o{ AUDIT_ENTRIES : "mencatat"
    
    USERS {
        ObjectId _id PK
        string nama
        string email UK
        string password
        string role
        string walletAddress
        boolean aktif
    }
    
    AUDIT_ENTRIES {
        ObjectId _id PK
        number auditId UK
        string kategori
        string namaAktivitas
        string sistemAset
        string tingkatRisiko
        string deskripsi
        datetime tanggalAktivitas
        string catatanTambahan
        ObjectId pencatatId FK
        string dataHash
        string txHash
        boolean blockchainTercatat
    }
```

---

## 9. Alur Pengguna (User Flow)

### 9.1 Alur Utama - Mencatat Audit Baru

```mermaid
flowchart TD
    A["🔐 Login"] --> B["📊 Dashboard"]
    B --> C["📝 Klik 'Catat Audit Baru'"]
    C --> D["📋 Isi Form Audit"]
    D --> E{"Form Valid?"}
    E -->|Tidak| D
    E -->|Ya| F["💾 Simpan ke Database"]
    F --> G["🔗 Popup MetaMask muncul"]
    G --> H{"Approve Transaksi?"}
    H -->|Tidak| I["⚠️ Data tersimpan tapi\nbelum tercatat di blockchain"]
    H -->|Ya| J["⛓️ Hash tercatat\ndi Blockchain"]
    J --> K["✅ Notifikasi Sukses"]
    I --> L["📋 Bisa dicatat nanti\ndari halaman detail"]
    K --> B
    L --> B
```

### 9.2 Alur Utama - Verifikasi Integritas

```mermaid
flowchart TD
    A["📋 Halaman Daftar Audit"] --> B["🔍 Klik 'Verifikasi'\npada entri"]
    B --> C["⏳ Sistem mengambil\ndata dari Database"]
    C --> D["⏳ Sistem menghitung ulang\nhash dari data"]
    D --> E["⏳ Sistem membaca hash\ndari Blockchain"]
    E --> F{"Hash Database\n==\nHash Blockchain?"}
    F -->|Ya| G["✅ VALID\nData tidak berubah"]
    F -->|Tidak| H["❌ TIDAK VALID\nData telah dimodifikasi!"]
    G --> I["Tampilkan detail:\n- Hash DB\n- Hash Blockchain\n- Waktu pencatatan"]
    H --> J["Tampilkan peringatan:\n- Hash DB (baru)\n- Hash Blockchain (asli)\n- Kemungkinan manipulasi"]
```

---

## 10. Deskripsi Halaman / Wireframe

### 10.1 Halaman Login

```
┌─────────────────────────────────────────┐
│                                         │
│         🔗 IT Audit Trail               │
│         Sistem Audit Berbasis           │
│              Blockchain                 │
│                                         │
│    ┌─────────────────────────────┐      │
│    │ 📧 Email                    │      │
│    └─────────────────────────────┘      │
│    ┌─────────────────────────────┐      │
│    │ 🔒 Password                 │      │
│    └─────────────────────────────┘      │
│                                         │
│    ┌─────────────────────────────┐      │
│    │          MASUK              │      │
│    └─────────────────────────────┘      │
│                                         │
└─────────────────────────────────────────┘
```

---

### 10.2 Dashboard

```
┌──────────────────────────────────────────────────────────────────┐
│ 🔗 IT Audit Trail    [Dashboard] [Audit] [Laporan] [👤 Admin ▼] │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐           │
│  │   247    │ │    12    │ │   235    │ │    0     │           │
│  │Total     │ │Hari Ini  │ │Terverif. │ │Peringatan│           │
│  │Entri     │ │          │ │Blockchain│ │Integritas│           │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘           │
│                                                                  │
│  ┌─────────────────────────┐ ┌────────────────────────┐         │
│  │ 📊 Aktivitas 7 Hari    │ │ 🥧 Distribusi Kategori │         │
│  │                         │ │                        │         │
│  │  ▓▓                     │ │    ████ Perubahan 35%  │         │
│  │  ▓▓ ▓▓                  │ │    ████ Akses     25%  │         │
│  │  ▓▓ ▓▓    ▓▓            │ │    ████ Insiden   15%  │         │
│  │  ▓▓ ▓▓ ▓▓ ▓▓ ▓▓        │ │    ████ Config    25%  │         │
│  │  Sn Sl Rb Km Jm Sb Mg  │ │                        │         │
│  └─────────────────────────┘ └────────────────────────┘         │
│                                                                  │
│  📋 Aktivitas Terbaru                    [Lihat Semua →]        │
│  ┌──────────────────────────────────────────────────────┐       │
│  │ Waktu      │ Pencatat │ Aktivitas        │ Risiko   │       │
│  │ 15/09 19:00│ Budi     │ Update firewall  │ 🟡Sedang │       │
│  │ 15/09 18:30│ Andi     │ Backup database  │ 🟢Rendah │       │
│  │ 15/09 17:15│ Sari     │ Reset password   │ 🟢Rendah │       │
│  └──────────────────────────────────────────────────────┘       │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

### 10.3 Halaman Daftar Audit Trail

```
┌──────────────────────────────────────────────────────────────────┐
│ 🔗 IT Audit Trail    [Dashboard] [Audit] [Laporan] [👤 Admin ▼] │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  📋 Daftar Audit Trail                    [+ Catat Audit Baru]  │
│                                                                  │
│  🔍 [Cari aktivitas...              ]                           │
│                                                                  │
│  Filter: [Semua Kategori ▼] [Semua Risiko ▼] [Tanggal ▼]       │
│          [Status Blockchain ▼]                                   │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ ID │ Tanggal    │Pencatat│ Aktivitas       │Risiko│Status │  │
│  │────│────────────│────────│─────────────────│──────│───────│  │
│  │ 47 │ 15/09/2026 │ Budi   │ Update firewall │🟡Sdg │ ✅    │  │
│  │ 46 │ 15/09/2026 │ Andi   │ Backup database │🟢Rdh │ ✅    │  │
│  │ 45 │ 14/09/2026 │ Sari   │ Insiden malware │🔴Krt │ ✅    │  │
│  │ 44 │ 14/09/2026 │ Budi   │ Patch server    │🟡Sdg │ ⏳    │  │
│  │ 43 │ 13/09/2026 │ Andi   │ Buat user baru  │🟢Rdh │ ✅    │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  Menampilkan 1-10 dari 247 entri    [< 1 2 3 ... 25 >]         │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

### 10.4 Form Catat Audit Baru

```
┌──────────────────────────────────────────────────────────────────┐
│ 🔗 IT Audit Trail    [Dashboard] [Audit] [Laporan] [👤 Admin ▼] │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  📝 Catat Audit Baru                                            │
│                                                                  │
│  Kategori Aktivitas *                                            │
│  ┌─────────────────────────────────────────┐                    │
│  │ Pilih kategori...                    ▼  │                    │
│  └─────────────────────────────────────────┘                    │
│                                                                  │
│  Nama Aktivitas *                                                │
│  ┌─────────────────────────────────────────┐                    │
│  │ Contoh: Update firewall rules           │                    │
│  └─────────────────────────────────────────┘                    │
│                                                                  │
│  Sistem/Aset Terkait *                                           │
│  ┌─────────────────────────────────────────┐                    │
│  │ Contoh: Server Produksi A               │                    │
│  └─────────────────────────────────────────┘                    │
│                                                                  │
│  Tingkat Risiko *                                                │
│  ┌─────────────────────────────────────────┐                    │
│  │ Pilih tingkat risiko...              ▼  │                    │
│  └─────────────────────────────────────────┘                    │
│                                                                  │
│  Deskripsi Detail *                                              │
│  ┌─────────────────────────────────────────┐                    │
│  │                                         │                    │
│  │                                         │                    │
│  │                                         │                    │
│  └─────────────────────────────────────────┘                    │
│                                                                  │
│  Tanggal & Waktu Aktivitas *                                     │
│  ┌─────────────────────────────────────────┐                    │
│  │ 15/09/2026  19:00                       │                    │
│  └─────────────────────────────────────────┘                    │
│                                                                  │
│  Catatan Tambahan                                                │
│  ┌─────────────────────────────────────────┐                    │
│  │                                         │                    │
│  └─────────────────────────────────────────┘                    │
│                                                                  │
│  ┌──────────┐  ┌──────────────────────────┐                    │
│  │  Batal   │  │  💾 Simpan & Catat ke    │                    │
│  │          │  │     Blockchain            │                    │
│  └──────────┘  └──────────────────────────┘                    │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

### 10.5 Halaman Verifikasi

```
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│  🔍 Verifikasi Integritas - Audit #47                           │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                    ✅ DATA VALID                           │  │
│  │         Data tidak mengalami perubahan                     │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  Detail Verifikasi:                                              │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ Hash dari Database:                                        │  │
│  │ 0x3a7b2c...f9e1d4 (SHA-256)                               │  │
│  │                                                            │  │
│  │ Hash dari Blockchain:                                      │  │
│  │ 0x3a7b2c...f9e1d4 (SHA-256)                               │  │
│  │                                                            │  │
│  │ Status: ✅ COCOK                                           │  │
│  │                                                            │  │
│  │ Tercatat di Blockchain: 15/09/2026 19:05:32               │  │
│  │ Transaction Hash: 0xabc123...                              │  │
│  │ Block Number: 18,234,567                                   │  │
│  │ Dicatat oleh: 0x742d35Cc6634C0532925a3b844Bc9e7595f...    │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  [← Kembali ke Detail]                                          │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 11. Tech Stack & Justifikasi

### 11.1 Tabel Tech Stack

| Layer | Teknologi | Versi | Justifikasi |
|-------|-----------|-------|-------------|
| **Frontend** | React.js + Vite | React 18, Vite 5 | Library UI paling populer, banyak resource belajar, performa tinggi |
| **UI Component** | Tailwind CSS | 3.x | Mempercepat styling tanpa perlu menulis CSS custom |
| **Routing** | React Router | 6.x | Standard routing untuk React SPA |
| **Charts** | Recharts | 2.x | Library grafik yang mudah digunakan dengan React |
| **Backend** | Node.js + Express.js | Node 20, Express 4 | Runtime JavaScript di server, ringan dan mudah dipelajari |
| **Database** | MongoDB + Mongoose | 7.x | Database NoSQL yang fleksibel, tidak perlu setup schema ketat |
| **Authentication** | JWT (jsonwebtoken) | 9.x | Standar industri untuk autentikasi API |
| **Password Hashing** | bcryptjs | 2.x | Enkripsi password yang aman |
| **Smart Contract** | Solidity | 0.8.19+ | Bahasa standar untuk smart contract Ethereum |
| **Blockchain Dev** | Hardhat | 2.x | Framework pengembangan smart contract paling populer |
| **Blockchain Lib** | Ethers.js | 6.x | Library untuk berinteraksi dengan Ethereum dari JavaScript |
| **Wallet** | MetaMask | Extension | Wallet Ethereum paling banyak digunakan |
| **Testnet** | Sepolia / Hardhat Local | - | Jaringan uji coba gratis |
| **PDF Export** | jsPDF | 2.x | Generate PDF di browser |

### 11.2 Mengapa Pilihan Ini?

> [!TIP]
> **Seluruh stack menggunakan JavaScript/TypeScript.** Ini berarti Anda hanya perlu belajar satu bahasa pemrograman untuk frontend, backend, DAN interaksi blockchain. Satu-satunya pengecualian adalah **Solidity** untuk smart contract, yang syntaxnya mirip JavaScript.

---

## 12. Mekanisme Kerja Sistem

### 12.1 Proses Hashing

Ketika data audit disimpan, sistem membuat hash menggunakan SHA-256:

```
Input (gabungan semua field):
"47|perubahan_sistem|Update firewall rules|Server Produksi A|sedang|
 Menambahkan rule baru untuk blokir IP mencurigakan|2026-09-15T19:00:00|
 user123"

         ↓ SHA-256 ↓

Output (hash 32 bytes):
0x3a7b2c4d8e9f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b
```

**Karakteristik hash:**
- Selalu menghasilkan output dengan panjang yang sama (32 bytes)
- Perubahan sekecil apapun pada input menghasilkan hash yang **sama sekali berbeda**
- Tidak mungkin (secara komputasi) merekonstruksi data asli dari hash
- Dua input berbeda hampir mustahil menghasilkan hash yang sama

### 12.2 Mengapa Data Tidak Disimpan Langsung di Blockchain?

| Aspek | Simpan Langsung | Simpan Hash Saja |
|-------|----------------|------------------|
| Biaya Gas | Sangat mahal (teks panjang = gas banyak) | Murah (selalu 32 bytes) |
| Privasi | Data bisa dibaca siapapun | Hanya hash yang publik, data tetap private |
| Kecepatan | Lambat | Cepat |
| Keamanan | Data sensitif terekspos | Data sensitif aman di database |
| Integritas | Terjamin | Terjamin (melalui verifikasi hash) |

---

## 13. Timeline Implementasi (7 Minggu)

### Minggu 1: Persiapan & Presentasi Rancangan
- ✅ Rancangan detail (dokumen ini)
- Buat PRD
- Presentasi rancangan
- Setup development environment (install Node.js, VS Code, MetaMask, MongoDB)

### Minggu 2: Smart Contract & Backend Foundation
- Tulis smart contract `ITAuditTrail.sol`
- Unit testing smart contract
- Setup project backend (Express.js + MongoDB)
- Buat API endpoints dasar

### Minggu 3: Backend API Lengkap
- API autentikasi (login, register)
- API CRUD audit entries
- API hashing & verifikasi
- API laporan

### Minggu 4: Frontend Foundation
- Setup React project
- Implementasi halaman Login
- Implementasi Dashboard
- Implementasi navigasi & layout

### Minggu 5: Frontend Fitur Utama
- Halaman daftar audit trail (dengan filter & search)
- Form pencatatan audit baru
- Halaman detail entri audit
- Integrasi MetaMask & blockchain

### Minggu 6: Frontend Fitur Lanjutan & Integrasi
- Halaman verifikasi integritas
- Halaman laporan & export PDF
- Halaman manajemen pengguna
- Deploy smart contract ke testnet Sepolia
- End-to-end testing

### Minggu 7: Finalisasi & Dokumentasi
- Bug fixing & polish UI
- Tulis README.md untuk GitHub
- Tulis laporan tugas akhir
- Buat dokumentasi teknis
- Persiapan demo / presentasi akhir

---

## 14. Batasan & Asumsi

### 14.1 Batasan Sistem
1. Sistem berjalan di **testnet** (jaringan uji coba), bukan mainnet Ethereum
2. Data audit hanya berupa teks, tidak mendukung upload file/lampiran (untuk menjaga scope)
3. Tidak ada integrasi real-time dengan sistem IT lain (input manual oleh staf IT)
4. Tidak ada notifikasi email/push notification

### 14.2 Asumsi
1. Pengguna memiliki browser modern (Chrome/Firefox/Edge)
2. Pengguna menginstall ekstensi MetaMask di browser
3. Koneksi internet tersedia untuk akses blockchain testnet
4. Sistem dijalankan di environment development (localhost)

---

## 15. Glossary

| Istilah | Definisi |
|---------|----------|
| **Blockchain** | Database terdistribusi yang menyimpan data dalam blok-blok yang saling terhubung, bersifat transparan dan tidak dapat diubah |
| **Smart Contract** | Program yang berjalan di atas blockchain, otomatis mengeksekusi aturan yang telah ditentukan tanpa perantara |
| **Ethereum** | Platform blockchain publik yang mendukung smart contract |
| **Solidity** | Bahasa pemrograman untuk menulis smart contract di Ethereum |
| **Hash / Hashing** | Proses mengubah data menjadi "sidik jari digital" dengan panjang tetap menggunakan algoritma kriptografi |
| **SHA-256** | Algoritma hashing yang menghasilkan output 256-bit (32 bytes) |
| **MetaMask** | Ekstensi browser yang berfungsi sebagai dompet digital untuk berinteraksi dengan blockchain Ethereum |
| **Gas** | Satuan biaya komputasi di Ethereum; setiap transaksi membutuhkan gas |
| **Testnet** | Jaringan blockchain uji coba yang menggunakan token tanpa nilai nyata |
| **Sepolia** | Salah satu testnet Ethereum yang aktif digunakan untuk pengembangan |
| **Transaction Hash (TX Hash)** | Identitas unik dari sebuah transaksi di blockchain |
| **Wallet Address** | Alamat unik yang merepresentasikan akun di blockchain |
| **Immutable** | Tidak dapat diubah; data yang sudah ditulis di blockchain bersifat permanen |
| **JWT (JSON Web Token)** | Standar untuk autentikasi API menggunakan token terenkripsi |
| **REST API** | Arsitektur komunikasi antara frontend dan backend menggunakan HTTP |
| **MongoDB** | Database NoSQL yang menyimpan data dalam format dokumen JSON |
| **React.js** | Library JavaScript untuk membangun antarmuka pengguna |
| **Node.js** | Runtime JavaScript yang berjalan di server |
| **Ethers.js** | Library JavaScript untuk berinteraksi dengan blockchain Ethereum |
| **Hardhat** | Framework untuk pengembangan smart contract (compile, test, deploy) |
| **Audit Trail** | Catatan kronologis yang mendokumentasikan seluruh aktivitas dalam sebuah sistem |
| **IT Governance** | Framework tata kelola yang memastikan TI mendukung tujuan organisasi |
| **Off-Chain** | Data atau proses yang terjadi di luar blockchain |
| **On-Chain** | Data atau proses yang terjadi di dalam blockchain |
| **COBIT** | Framework tata kelola TI oleh ISACA |
| **ISO 27001** | Standar internasional untuk sistem manajemen keamanan informasi |

---

> [!IMPORTANT]
> Dokumen ini siap dijadikan dasar **PRD (Product Requirements Document)** untuk presentasi minggu depan. Silakan review dan sampaikan jika ada bagian yang perlu ditambah, dikurangi, atau diubah!
