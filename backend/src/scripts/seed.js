const bcrypt = require("bcryptjs");
const { connectDB, isUsingMongo, getLocalData, saveLocalData } = require("../config/db");
const User = require("../models/User");
const AuditEntry = require("../models/AuditEntry");
const { calculateAuditHash } = require("../utils/hashing");

const LEGACY_NAME_UPDATES = [
  { email: "admin@trustaudit.id", nama: "Christian Mozart" },
  { email: "auditor@trustaudit.id", nama: "Cahya Kertha" },
  { email: "staf@trustaudit.id", nama: "Bintang Adi" },
];

async function syncDefaultUserNames(usingMongo) {
  if (usingMongo) {
    for (const item of LEGACY_NAME_UPDATES) {
      await User.updateOne(
        { email: item.email, nama: { $ne: item.nama } },
        { $set: { nama: item.nama } }
      );
      await AuditEntry.updateMany(
        { "pencatat.email": item.email, "pencatat.nama": { $ne: item.nama } },
        { $set: { "pencatat.nama": item.nama } }
      );
      await AuditEntry.updateMany(
        {
          "forensicMeta.lastTamperedBy.email": item.email,
          "forensicMeta.lastTamperedBy.nama": { $ne: item.nama },
        },
        { $set: { "forensicMeta.lastTamperedBy.nama": item.nama } }
      );
    }
  } else {
    const local = getLocalData();
    let changed = false;
    for (const item of LEGACY_NAME_UPDATES) {
      for (const u of local.users || []) {
        if (u.email === item.email && u.nama !== item.nama) {
          u.nama = item.nama;
          changed = true;
        }
      }
      for (const e of local.audit_entries || []) {
        if (e.pencatat?.email === item.email && e.pencatat?.nama !== item.nama) {
          e.pencatat.nama = item.nama;
          changed = true;
        }
        if (
          e.forensicMeta?.lastTamperedBy?.email === item.email &&
          e.forensicMeta?.lastTamperedBy?.nama !== item.nama
        ) {
          e.forensicMeta.lastTamperedBy.nama = item.nama;
          changed = true;
        }
      }
    }
    if (changed) saveLocalData(local);
  }
}

async function seedDatabase(force = false) {
  try {
    const usingMongo = isUsingMongo();

    // Cek apakah database sudah memiliki data (jika bukan force)
    if (!force) {
      if (usingMongo) {
        const userCount = await User.countDocuments();
        if (userCount > 0) {
          await syncDefaultUserNames(true);
          console.log("ℹ️ Database MongoDB sudah memiliki data (nama akun default disinkronkan).");
          return;
        }
      } else {
        const local = getLocalData();
        if (local.users && local.users.length > 0) {
          await syncDefaultUserNames(false);
          console.log("ℹ️ Local store sudah memiliki data (nama akun default disinkronkan).");
          return;
        }
      }
    }

    console.log("🌱 Menanamkan akun dan data awal TrustAudit...");

    const salt = await bcrypt.genSalt(10);
    const adminPass = await bcrypt.hash("admin123", salt);
    const auditorPass = await bcrypt.hash("auditor123", salt);
    const stafPass = await bcrypt.hash("staf123", salt);

    const defaultUsers = [
      {
        nama: "Christian Mozart",
        email: "admin@trustaudit.id",
        password: adminPass,
        role: "admin",
        walletAddress: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        aktif: true,
      },
      {
        nama: "Cahya Kertha",
        email: "auditor@trustaudit.id",
        password: auditorPass,
        role: "auditor",
        walletAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        aktif: true,
      },
      {
        nama: "Bintang Adi",
        email: "staf@trustaudit.id",
        password: stafPass,
        role: "staf_it",
        walletAddress: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
        aktif: true,
      },
    ];

    const rawAuditEntries = [
      {
        auditId: 1,
        kategori: "Konfigurasi",
        namaAktivitas: "Pembaruan Aturan Firewall Port 443 & 80",
        sistemAset: "Edge-Router-Jakarta-01",
        tingkatRisiko: "sedang",
        deskripsi: "Menutup akses SSH eksternal port 22 dan membuka proteksi Cloudflare WAF pada port 443.",
        catatanTambahan: "CR-2026-041",
        tanggalAktivitas: new Date(Date.now() - 86400000 * 2).toISOString(),
        pencatat: {
          nama: "Bintang Adi",
          email: "staf@trustaudit.id",
          role: "staf_it",
        },
      },
      {
        auditId: 2,
        kategori: "Akses Data",
        namaAktivitas: "Pencadangan Penuh Basis Data Keuangan (Backup DB)",
        sistemAset: "DB-Cluster-Postgres-Prod",
        tingkatRisiko: "rendah",
        deskripsi: "Pencadangan rutin mingguan terenkripsi AES-256 dan replikasi ke cold storage AWS S3.",
        catatanTambahan: "SOP-BACKUP-W12",
        tanggalAktivitas: new Date(Date.now() - 86400000 * 1).toISOString(),
        pencatat: {
          nama: "Bintang Adi",
          email: "staf@trustaudit.id",
          role: "staf_it",
        },
      },
      {
        auditId: 3,
        kategori: "Insiden Keamanan",
        namaAktivitas: "Deteksi Percobaan Brute Force Login SSH",
        sistemAset: "Auth-Server-Auth01",
        tingkatRisiko: "kritis",
        deskripsi: "Terdeteksi 450 percobaan login gagal dari IP asing 194.26.29.112. Sistem Fail2ban otomatis memblokir IP selama 72 jam.",
        catatanTambahan: "INC-SEC-099",
        tanggalAktivitas: new Date(Date.now() - 3600000 * 5).toISOString(),
        pencatat: {
          nama: "Christian Mozart",
          email: "admin@trustaudit.id",
          role: "admin",
        },
      },
      {
        auditId: 4,
        kategori: "Perubahan Sistem",
        namaAktivitas: "Deployment Patch Keamanan Kernel Linux v6.8.4",
        sistemAset: "Cluster-Kubernetes-Worker-03",
        tingkatRisiko: "tinggi",
        deskripsi: "Pembaruan kernel untuk menambal kerentanan CVE-2024-1086 (Use-after-free netfilter). Re-boot rolling node berhasil tanpa downtime.",
        catatanTambahan: "RFC-K8S-204",
        tanggalAktivitas: new Date(Date.now() - 3600000 * 1).toISOString(),
        pencatat: {
          nama: "Bintang Adi",
          email: "staf@trustaudit.id",
          role: "staf_it",
        },
      },
    ];

    const processedEntries = rawAuditEntries.map((item, idx) => {
      const { hash } = calculateAuditHash({
        auditId: item.auditId,
        kategori: item.kategori,
        namaAktivitas: item.namaAktivitas,
        sistemAset: item.sistemAset,
        tingkatRisiko: item.tingkatRisiko,
        deskripsi: item.deskripsi,
        catatanTambahan: item.catatanTambahan,
        tanggalAktivitas: item.tanggalAktivitas,
        pencatatEmail: item.pencatat.email,
      });

      return {
        ...item,
        dataHash: hash,
        blockchain: {
          tercatat: idx < 3,
          txHash: idx < 3 ? `0x9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f${idx}abc` : "",
          blockNumber: idx < 3 ? 18920150 + idx : null,
          recordedAt: idx < 3 ? item.tanggalAktivitas : null,
          recorderWallet: item.pencatat.email === "admin@trustaudit.id" 
            ? "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" 
            : "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
        },
        tanggalAktivitas: new Date(item.tanggalAktivitas),
      };
    });

    // Selalu simpan ke local_audit_db.json agar fallback selalu siap
    saveLocalData({
      users: defaultUsers,
      audit_entries: processedEntries,
    });

    if (usingMongo) {
      if (force) {
        await User.deleteMany({});
        await AuditEntry.deleteMany({});
      }
      await User.insertMany(defaultUsers);
      await AuditEntry.insertMany(processedEntries);
      console.log("✅ Berhasil menanamkan data ke MongoDB!");
    } else {
      console.log("✅ Berhasil menanamkan data ke Local File Store!");
    }

    console.log("Akun Bawaan: admin@trustaudit.id / admin123");
  } catch (err) {
    console.error("Gagal seeding data:", err);
  }
}

if (require.main === module) {
  connectDB().then(() => seedDatabase(true)).then(() => process.exit(0));
}

module.exports = { seedDatabase };
