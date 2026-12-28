# 🛡️ TrustAudit — IT Audit Trail Berbasis Smart Contract Blockchain

> Proyek Akhir Mata Kuliah **Pemrograman Blockchain**  
> Program Studi / Peminatan: **Tata Kelola Teknologi Informasi (IT Governance)**  
> Arsitektur: **Hybrid On-Chain & Off-Chain (Ethereum EVM + Express/MongoDB)**

---

## 📌 Sekilas Proyek

Dalam tata kelola teknologi informasi (**COBIT 2019 & ISO/IEC 27001**), catatan audit (*audit trail*) adalah komponen paling penting untuk akuntabilitas dan pengendalian internal. Masalah fundamental pada sistem audit konvensional adalah kerentanan terhadap manipulasi oleh administrator basis data (*insider threat*).

**TrustAudit** memecahkan masalah ini dengan memanfaatkan sifat kekal (*immutability*) dari blockchain:
- **Penyimpanan Operasional (Off-Chain):** Data detail aktivitas TI disimpan di database lokal (MongoDB dengan *auto-fallback* ke penyimpanan JSON lokal).
- **Jaminan Integritas (On-Chain):** Sidik jari digital (*Cryptographic Hash* SHA-256) dikunci secara permanen di **Smart Contract Ethereum (`ITAuditTrail.sol`)**.
- **Deteksi Manipulasi:** Perubahan sekecil apapun pada database akan langsung terdeteksi saat verifikasi karena hash data terkini tidak lagi cocok dengan hash yang terkunci.

---

## 📂 Struktur Repositori

```text
Pemrograman Blockchain/
├── blockchain/
│   ├── contracts/ITAuditTrail.sol             # Smart Contract Solidity (^0.8.20)
│   ├── scripts/deploy.js                      # Skrip Deployment & Otorisasi Lokal
│   ├── test/ITAuditTrail.test.js              # Unit Test Hardhat (16 Skenario)
│   ├── hardhat.config.js
│   └── .env.example
├── backend/
│   ├── src/                                   # Express REST API, RBAC, & SHA-256 Hashing Engine
│   └── .env.example
├── frontend/
│   ├── public/logo-trustaudit.jpg
│   └── src/                                   # React.js (Vite), Tailwind CSS, Ethers.js v6, EIP-712
├── docs/
│   ├── PRD_IT_Audit_Trail_Blockchain.md       # Dokumen Kebutuhan Produk (PRD)
│   ├── PANDUAN_PRESENTASI.md                  # Panduan Slide, Script & Q&A Dosen
│   ├── DESIGN.md                              # Spesifikasi Sistem Desain UI
│   ├── implementation_plan.md                 # Rancangan Teknis & Audit Sistem
│   └── diagrams/
│       └── PDM_ArsitekturSistemTrustAudit.drawio
├── bukti/                                     # Log Pengujian Otomatis & 12 Screenshot (S-01..S-12)
├── output/                                    # Laporan Akhir Proyek (.docx)
├── package.json                               # Skrip Orkestrasi Monorepo
├── start_app.bat                              # Peluncur Cepat Windows (Backend + Frontend)
└── README.md
```

---

## 🚀 Fitur Utama & Pemisahan Peran (*Segregation of Duties*)

| Fitur | 👤 Admin IT | 🔍 Auditor TI | 💻 Staf IT |
| :--- | :---: | :---: | :---: |
| **Dasbor & Statistik Risiko** | Semua Data | Semua Data | Data Pribadi |
| **Daftar Log Audit Trail** | Semua Log | Semua Log | Hanya Milik Sendiri |
| **Catat Audit Baru (+ MetaMask)** | ✅ | ❌ | ✅ |
| **Verifikasi Integritas (On-Chain & Fallback)** | ✅ | ✅ | ❌ |
| **Simulasi Manipulasi Database (*Tamper Demo*)** | ✅ | ✅ | ❌ |
| **Laporan Resmi Kepatuhan (Print / Ekspor PDF)** | ✅ | ✅ | ❌ |
| **Konfigurasi Alamat Smart Contract** | ✅ | ❌ | ❌ |

---

## 🛠️ Tech Stack

- **Smart Contract:** Solidity `^0.8.20`, Hardhat, `@nomicfoundation/hardhat-toolbox`
- **Backend:** Node.js (v18.18+ / v20+), Express.js, Mongoose (MongoDB + Local JSON Fallback), JWT (`jsonwebtoken`), `bcryptjs`, Node `crypto` (SHA-256)
- **Frontend:** React.js 18, Vite 5, React Router v6, Tailwind CSS, Lucide Icons, Ethers.js v6
- **Web3 Wallet:** MetaMask
- **Jaringan:** Hardhat Local Node (`Chain ID: 1337`) / Ethereum Sepolia Testnet

---

## ⚙️ Panduan Instalasi & Menjalankan Proyek

### 1. Prasyarat
- **Node.js** versi `18.18+` (disarankan v20 atau v22)
- **MetaMask** *(opsional untuk mode demo simulasi, wajib untuk transaksi on-chain nyata)*
- **MongoDB** *(opsional — jika offline, backend otomatis beralih ke `backend/data/local_audit_db.json`)*

### 2. Instalasi Dependensi & Konfigurasi Environment
```bash
# Instal seluruh dependensi (blockchain, backend, frontend)
npm run install:all

# Salin template environment backend (sesuaikan jika diperlukan)
copy backend\.env.example backend\.env
```

### 3. Pengujian Smart Contract
```bash
npm run test:contract
```

### 4. Menjalankan Aplikasi — Mode Cepat (Windows)
Klik ganda **`start_app.bat`** atau jalankan secara terpisah:
```bash
# Terminal 1 (Backend API di http://localhost:5000)
npm run backend

# Terminal 2 (Frontend Web di http://localhost:3000)
npm run frontend
```
Buka browser di **`http://localhost:3000`**.

### 5. Menjalankan Mode Blockchain Lokal Penuh (On-Chain MetaMask)
```bash
# Terminal 1: Jalankan node Ethereum lokal (port 8545, Chain ID 1337)
npm run node:blockchain

# Terminal 2: Deploy Smart Contract ITAuditTrail & otorisasi akun Staf IT
npm run deploy:local
```
Tambahkan jaringan lokal di MetaMask (`RPC: http://127.0.0.1:8545`, `Chain ID: 1337`), impor Private Key Hardhat Account #0 (Admin) atau Account #2 (Staf IT), lalu jalankan aplikasi web.

---

## 🔐 Akun Demo Bawaan (*Seed*)

| Peran | Email | Kata Sandi |
| :--- | :--- | :--- |
| **Admin IT (Manager)** | `admin@trustaudit.id` | `admin123` |
| **Auditor TI (Compliance)** | `auditor@trustaudit.id` | `auditor123` |
| **Staf IT (SysAdmin)** | `staf@trustaudit.id` | `staf123` |
