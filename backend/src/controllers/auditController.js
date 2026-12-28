const AuditEntry = require("../models/AuditEntry");
const { calculateAuditHash } = require("../utils/hashing");
const { isUsingMongo, getLocalData, saveLocalData } = require("../config/db");

const ALLOWED_KATEGORI = [
  "Perubahan Sistem",
  "Akses Data",
  "Insiden Keamanan",
  "Konfigurasi",
  "Manajemen Pengguna",
  "Pemeliharaan",
  "Lainnya",
];

const ALLOWED_RISIKO = ["rendah", "sedang", "tinggi", "kritis"];

const FIELD_LABELS = {
  kategori: "Kategori Aktivitas",
  namaAktivitas: "Nama Aktivitas",
  sistemAset: "Sistem atau Aset Target",
  tingkatRisiko: "Tingkat Risiko",
  deskripsi: "Deskripsi Teknis",
  catatanTambahan: "Referensi SOP / Tiket",
  pencatatEmail: "Email Pencatat",
};

const HEX_SIGNATURE_REGEX = /^0x[0-9a-fA-F]{130}$/;
const ETH_ADDRESS_REGEX = /^0x[0-9a-fA-F]{40}$/;

function buildOriginalSnapshot(plain) {
  return {
    kategori: (plain.kategori || "").trim(),
    namaAktivitas: (plain.namaAktivitas || "").trim(),
    sistemAset: (plain.sistemAset || "").trim(),
    tingkatRisiko: (plain.tingkatRisiko || "").trim().toLowerCase(),
    deskripsi: (plain.deskripsi || "").trim(),
    catatanTambahan: (plain.catatanTambahan || "").trim(),
    pencatatEmail: (plain.pencatat?.email || plain.pencatatEmail || "").trim(),
    capturedAt: plain.createdAt || plain.tanggalAktivitas || new Date().toISOString(),
  };
}

function computeFieldDiffs(plain) {
  const baseline = plain.originalSnapshot;
  if (!baseline || !baseline.capturedAt) {
    return [];
  }

  const currentValues = {
    kategori: (plain.kategori || "").trim(),
    namaAktivitas: (plain.namaAktivitas || "").trim(),
    sistemAset: (plain.sistemAset || "").trim(),
    tingkatRisiko: (plain.tingkatRisiko || "").trim().toLowerCase(),
    deskripsi: (plain.deskripsi || "").trim(),
    catatanTambahan: (plain.catatanTambahan || "").trim(),
    pencatatEmail: (plain.pencatat?.email || "").trim(),
  };

  const diffs = [];
  Object.keys(FIELD_LABELS).forEach((key) => {
    const beforeVal = String(baseline[key] ?? "").trim();
    const afterVal = String(currentValues[key] ?? "").trim();
    if (beforeVal !== afterVal) {
      diffs.push({
        field: key,
        label: FIELD_LABELS[key],
        before: beforeVal || "-",
        after: afterVal || "-",
      });
    }
  });

  return diffs;
}

function computeHashDiffStats(hashA, hashB) {
  const cleanA = String(hashA || "").replace(/^0x/i, "").toLowerCase();
  const cleanB = String(hashB || "").replace(/^0x/i, "").toLowerCase();
  const totalChars = Math.max(cleanA.length, cleanB.length, 64);

  if (!cleanA || !cleanB) {
    return { changedChars: 0, totalChars, changedPercent: 0 };
  }

  let changedChars = 0;
  for (let i = 0; i < totalChars; i++) {
    if ((cleanA[i] || "") !== (cleanB[i] || "")) {
      changedChars++;
    }
  }

  return {
    changedChars,
    totalChars,
    changedPercent: Math.round((changedChars / totalChars) * 100),
  };
}

function buildForensicReport(plain, integrity) {
  const hasBaseline = Boolean(plain.originalSnapshot && plain.originalSnapshot.capturedAt);
  const changedFields = computeFieldDiffs(plain);
  const hashDiff = computeHashDiffStats(integrity.originalHash, integrity.recomputedHash);

  const timeline = [];
  if (plain.tanggalAktivitas || plain.createdAt) {
    timeline.push({
      key: "created",
      label: "Catatan Dibuat di Basis Data",
      timestamp: plain.createdAt || plain.tanggalAktivitas,
      status: "info",
      detail: `Dicatat oleh ${plain.pencatat?.nama || "Staf TI"} (${plain.pencatat?.email || "-"})`,
    });
  }

  if (plain.signatureProof?.signed && plain.signatureProof?.signedAt) {
    timeline.push({
      key: "signed",
      label: "Ditandatangani Kriptografis (EIP-712)",
      timestamp: plain.signatureProof.signedAt,
      status: "ok",
      detail: `Wallet penanda tangan: ${plain.signatureProof.signerAddress}`,
    });
  }

  if (plain.blockchain?.tercatat) {
    timeline.push({
      key: "onchain",
      label: "Hash Dikunci di Smart Contract",
      timestamp: plain.blockchain.recordedAt || plain.tanggalAktivitas,
      status: "ok",
      detail: plain.blockchain.blockNumber
        ? `Blok #${plain.blockchain.blockNumber} (${plain.blockchain.recorderWallet || "-"})`
        : `Wallet pencatat: ${plain.blockchain.recorderWallet || "-"}`,
    });
  }

  if (!integrity.isInternallyConsistent) {
    const anomalyTime = plain.forensicMeta?.lastTamperedAt || plain.updatedAt || null;
    const modeLabelMap = {
      single_char: "Simulasi Efek Avalanche (ubah 1 karakter)",
      downgrade_risk: "Simulasi penyamaran tingkat risiko",
      custom: "Simulasi perubahan deskripsi atau aset bebas",
    };
    const modeDetail = plain.forensicMeta?.tamperMode
      ? modeLabelMap[plain.forensicMeta.tamperMode] || "Modifikasi langsung pada basis data"
      : "Modifikasi langsung pada basis data di luar jalur resmi";

    const actorInfo = plain.forensicMeta?.lastTamperedBy?.email
      ? ` Pelaku simulasi (akun login): ${plain.forensicMeta.lastTamperedBy.nama || "Pengguna"} (${plain.forensicMeta.lastTamperedBy.email}).`
      : " Pelaku tidak tercatat di aplikasi (kemungkinan modifikasi langsung pada file atau basis data server).";

    timeline.push({
      key: "tampered",
      label: "Anomali: Modifikasi Basis Data Terdeteksi",
      timestamp: anomalyTime,
      status: "danger",
      detail:
        changedFields.length > 0
          ? `${modeDetail}.${actorInfo} ${changedFields.length} kolom berubah (${changedFields.map((d) => d.label).join(", ")}).`
          : `${modeDetail}.${actorInfo} Hash SHA-256 berubah ${hashDiff.changedChars}/${hashDiff.totalChars} karakter (${hashDiff.changedPercent}%).`,
    });
  } else if (plain.forensicMeta?.restoredAt) {
    timeline.push({
      key: "restored",
      label: "Data Dipulihkan ke Baseline Valid",
      timestamp: plain.forensicMeta.restoredAt,
      status: "ok",
      detail: "Data simulasi pengujian dikembalikan ke kondisi asli sesuai hash referensi.",
    });
  }

  return {
    hasBaseline,
    canRestore: hasBaseline && !integrity.isInternallyConsistent,
    changedFields,
    hashDiff,
    forensicMeta: plain.forensicMeta || {
      lastTamperedAt: null,
      tamperMode: "",
      tamperCount: 0,
      restoredAt: null,
    },
    timeline,
  };
}

function mutateSingleCharacter(text) {
  const base = String(text || "").trim();
  if (!base) return "X";
  const lastChar = base[base.length - 1];
  if (lastChar === ".") {
    return base.slice(0, -1) + "!";
  }
  if (lastChar === "!") {
    return base.slice(0, -1) + "?";
  }
  return base + ".";
}

// Helper: Validasi parameter auditId agar selalu berupa bilangan bulat positif
function parseAuditId(rawId) {
  const parsed = Number.parseInt(rawId, 10);
  if (!Number.isInteger(parsed) || parsed <= 0 || String(parsed) !== String(rawId).trim()) {
    return null;
  }
  return parsed;
}

// Helper: Konversi dokumen Mongoose maupun objek JSON biasa menjadi plain object
function toPlainEntry(entry) {
  return entry && typeof entry.toObject === "function" ? entry.toObject() : entry;
}

// Helper: Hitung ulang hash SHA-256 dari atribut entri saat ini dan bandingkan dengan dataHash tersimpan
function computeEntryIntegrity(entry) {
  const plain = toPlainEntry(entry);
  const { canonicalString, hash: recomputedHash } = calculateAuditHash({
    auditId: plain.auditId,
    kategori: plain.kategori,
    namaAktivitas: plain.namaAktivitas,
    sistemAset: plain.sistemAset,
    tingkatRisiko: plain.tingkatRisiko,
    deskripsi: plain.deskripsi,
    catatanTambahan: plain.catatanTambahan || "",
    tanggalAktivitas: plain.tanggalAktivitas,
    pencatatEmail: plain.pencatat?.email,
  });

  return {
    canonicalString,
    recomputedHash,
    originalHash: plain.dataHash,
    isInternallyConsistent: recomputedHash === plain.dataHash,
  };
}

// Helper: Ambil auditId berikutnya
async function getNextAuditId() {
  if (isUsingMongo()) {
    const last = await AuditEntry.findOne().sort({ auditId: -1 });
    return last ? last.auditId + 1 : 1;
  } else {
    const local = getLocalData();
    if (!local.audit_entries || local.audit_entries.length === 0) return 1;
    const max = Math.max(...local.audit_entries.map((e) => e.auditId || 0));
    return max + 1;
  }
}

// 1. Ambil Semua Audit Log dengan Filter, Pencarian, & Pembatasan Peran (RBAC)
exports.getAllAudits = async (req, res) => {
  try {
    const { search, kategori, risiko, statusBlockchain, page = 1, limit = 10 } = req.query;
    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedLimit = Math.min(200, Math.max(1, Number.parseInt(limit, 10) || 10));
    const isStaffOnly = req.user?.role === "staf_it";

    if (isUsingMongo()) {
      const query = {};

      // Least Privilege: Staf IT hanya dapat melihat catatan miliknya sendiri
      if (isStaffOnly) {
        query["pencatat.email"] = req.user.email;
      }

      if (search) {
        query.$or = [
          { namaAktivitas: { $regex: search, $options: "i" } },
          { sistemAset: { $regex: search, $options: "i" } },
          { deskripsi: { $regex: search, $options: "i" } },
        ];
      }
      if (kategori && kategori !== "Semua") query.kategori = kategori;
      if (risiko && risiko !== "Semua") query.tingkatRisiko = risiko.toLowerCase();
      if (statusBlockchain === "tercatat") query["blockchain.tercatat"] = true;
      if (statusBlockchain === "tertunda") query["blockchain.tercatat"] = false;

      const skip = (parsedPage - 1) * parsedLimit;
      const total = await AuditEntry.countDocuments(query);
      const items = await AuditEntry.find(query)
        .sort({ auditId: -1 })
        .skip(skip)
        .limit(parsedLimit);

      const enriched = items.map((entry) => {
        const plain = toPlainEntry(entry);
        const { isInternallyConsistent } = computeEntryIntegrity(plain);
        return { ...plain, integrityValid: isInternallyConsistent };
      });

      return res.json({
        success: true,
        total,
        page: parsedPage,
        totalPages: Math.ceil(total / parsedLimit),
        data: enriched,
      });
    } else {
      // Local fallback
      const local = getLocalData();
      let items = [...(local.audit_entries || [])];

      // Least Privilege: Staf IT hanya dapat melihat catatan miliknya sendiri
      if (isStaffOnly) {
        items = items.filter((e) => e.pencatat?.email === req.user.email);
      }

      if (search) {
        const s = search.toLowerCase();
        items = items.filter(
          (e) =>
            e.namaAktivitas?.toLowerCase().includes(s) ||
            e.sistemAset?.toLowerCase().includes(s) ||
            e.deskripsi?.toLowerCase().includes(s)
        );
      }
      if (kategori && kategori !== "Semua") items = items.filter((e) => e.kategori === kategori);
      if (risiko && risiko !== "Semua") items = items.filter((e) => e.tingkatRisiko === risiko.toLowerCase());
      if (statusBlockchain === "tercatat") items = items.filter((e) => e.blockchain?.tercatat);
      if (statusBlockchain === "tertunda") items = items.filter((e) => !e.blockchain?.tercatat);

      items.sort((a, b) => (b.auditId || 0) - (a.auditId || 0));

      const total = items.length;
      const skip = (parsedPage - 1) * parsedLimit;
      const paginated = items.slice(skip, skip + parsedLimit).map((entry) => {
        const { isInternallyConsistent } = computeEntryIntegrity(entry);
        return { ...entry, integrityValid: isInternallyConsistent };
      });

      return res.json({
        success: true,
        total,
        page: parsedPage,
        totalPages: Math.ceil(total / parsedLimit),
        data: paginated,
      });
    }
  } catch (error) {
    console.error("Error getAllAudits:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil data audit" });
  }
};

// 2. Ambil Detail Entri Audit Berdasarkan ID
exports.getAuditById = async (req, res) => {
  try {
    const auditId = parseAuditId(req.params.id);
    if (!auditId) {
      return res.status(400).json({ success: false, message: "ID audit tidak valid" });
    }

    let entry;
    if (isUsingMongo()) {
      entry = await AuditEntry.findOne({ auditId });
    } else {
      const local = getLocalData();
      entry = local.audit_entries?.find((e) => e.auditId === auditId);
    }

    if (!entry) {
      return res.status(404).json({ success: false, message: "Entri audit tidak ditemukan" });
    }

    // Least Privilege: Staf IT hanya boleh membuka detail entri miliknya sendiri
    if (req.user?.role === "staf_it" && entry.pencatat?.email !== req.user.email) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak: Anda hanya berhak melihat rekaman audit milik Anda sendiri",
      });
    }

    const plain = toPlainEntry(entry);
    const integrity = computeEntryIntegrity(plain);
    const forensic = buildForensicReport(plain, integrity);

    res.json({
      success: true,
      data: {
        ...plain,
        integrityValid: integrity.isInternallyConsistent,
        forensic,
      },
    });
  } catch (error) {
    console.error("Error getAuditById:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil detail audit" });
  }
};

// 3. Catat Entri Audit Baru & Generate Hash Kriptografis
exports.createAudit = async (req, res) => {
  try {
    const {
      kategori,
      namaAktivitas,
      sistemAset,
      tingkatRisiko,
      deskripsi,
      tanggalAktivitas,
      catatanTambahan,
    } = req.body;

    if (!kategori || !namaAktivitas || !sistemAset || !deskripsi) {
      return res.status(400).json({
        success: false,
        message: "Kategori, nama aktivitas, aset sistem, dan deskripsi wajib diisi",
      });
    }

    if (!ALLOWED_KATEGORI.includes(kategori.trim())) {
      return res.status(400).json({
        success: false,
        message: `Kategori tidak valid. Pilihan: ${ALLOWED_KATEGORI.join(", ")}`,
      });
    }

    const normalizedRisk = (tingkatRisiko || "rendah").trim().toLowerCase();
    if (!ALLOWED_RISIKO.includes(normalizedRisk)) {
      return res.status(400).json({
        success: false,
        message: `Tingkat risiko tidak valid. Pilihan: ${ALLOWED_RISIKO.join(", ")}`,
      });
    }

    const nextId = await getNextAuditId();
    const dateToUse = tanggalAktivitas ? new Date(tanggalAktivitas) : new Date();
    if (Number.isNaN(dateToUse.getTime())) {
      return res.status(400).json({ success: false, message: "Format tanggalAktivitas tidak valid" });
    }

    const trimmedCatatan = (catatanTambahan || "").trim();

    const auditDataForHash = {
      auditId: nextId,
      kategori: kategori.trim(),
      namaAktivitas: namaAktivitas.trim(),
      sistemAset: sistemAset.trim(),
      tingkatRisiko: normalizedRisk,
      deskripsi: deskripsi.trim(),
      catatanTambahan: trimmedCatatan,
      tanggalAktivitas: dateToUse.toISOString(),
      pencatatEmail: req.user?.email || "staf@trustaudit.id",
    };

    // Kalkulasi Hash SHA-256
    const { canonicalString, hash } = calculateAuditHash(auditDataForHash);

    const newEntry = {
      auditId: nextId,
      kategori: kategori.trim(),
      namaAktivitas: namaAktivitas.trim(),
      sistemAset: sistemAset.trim(),
      tingkatRisiko: normalizedRisk,
      deskripsi: deskripsi.trim(),
      tanggalAktivitas: dateToUse,
      catatanTambahan: trimmedCatatan,
      pencatat: {
        userId: req.user?.id || "unknown",
        nama: req.user?.nama || "Staf IT",
        email: req.user?.email || "staf@trustaudit.id",
        role: req.user?.role || "staf_it",
      },
      dataHash: hash,
      blockchain: {
        tercatat: false,
        txHash: "",
        blockNumber: null,
        recordedAt: null,
        recorderWallet: "",
      },
      signatureProof: {
        signed: false,
        scheme: "EIP-712",
        signature: "",
        signerAddress: "",
        chainId: null,
        signedAt: null,
      },
      originalSnapshot: {
        kategori: kategori.trim(),
        namaAktivitas: namaAktivitas.trim(),
        sistemAset: sistemAset.trim(),
        tingkatRisiko: normalizedRisk,
        deskripsi: deskripsi.trim(),
        catatanTambahan: trimmedCatatan,
        pencatatEmail: req.user?.email || "staf@trustaudit.id",
        capturedAt: new Date().toISOString(),
      },
      forensicMeta: {
        lastTamperedAt: null,
        tamperMode: "",
        tamperCount: 0,
        restoredAt: null,
      },
    };

    if (isUsingMongo()) {
      const created = new AuditEntry(newEntry);
      await created.save();
    } else {
      const local = getLocalData();
      if (!local.audit_entries) local.audit_entries = [];
      local.audit_entries.push({
        ...newEntry,
        _id: "entry_" + Date.now(),
        createdAt: new Date().toISOString(),
      });
      saveLocalData(local);
    }

    res.status(201).json({
      success: true,
      message: "Log audit berhasil disimpan! Siap dicatatkan ke Blockchain.",
      data: { ...newEntry, integrityValid: true },
      canonicalString,
      hashForBlockchain: hash,
    });
  } catch (error) {
    console.error("Error createAudit:", error);
    res.status(500).json({ success: false, message: "Gagal membuat entri audit" });
  }
};

// 4. Perbarui Status Transaksi Setelah Ditandatangani di Blockchain (via MetaMask)
exports.updateBlockchainStatus = async (req, res) => {
  try {
    const auditId = parseAuditId(req.params.id);
    if (!auditId) {
      return res.status(400).json({ success: false, message: "ID audit tidak valid" });
    }

    const { txHash, blockNumber, recorderWallet } = req.body;
    if (!txHash) {
      return res.status(400).json({ success: false, message: "txHash diperlukan" });
    }

    if (isUsingMongo()) {
      const existing = await AuditEntry.findOne({ auditId });
      if (!existing) {
        return res.status(404).json({ success: false, message: "Entri tidak ditemukan" });
      }
      if (req.user?.role === "staf_it" && existing.pencatat?.email !== req.user.email) {
        return res.status(403).json({
          success: false,
          message: "Akses ditolak: Anda hanya dapat memperbarui entri milik Anda sendiri",
        });
      }

      const updated = await AuditEntry.findOneAndUpdate(
        { auditId },
        {
          $set: {
            "blockchain.tercatat": true,
            "blockchain.txHash": txHash,
            "blockchain.blockNumber": blockNumber || null,
            "blockchain.recordedAt": new Date(),
            "blockchain.recorderWallet": recorderWallet || "",
          },
        },
        { new: true }
      );
      return res.json({ success: true, message: "Status blockchain diperbarui", data: updated });
    } else {
      const local = getLocalData();
      const item = local.audit_entries?.find((e) => e.auditId === auditId);
      if (!item) {
        return res.status(404).json({ success: false, message: "Entri tidak ditemukan" });
      }
      if (req.user?.role === "staf_it" && item.pencatat?.email !== req.user.email) {
        return res.status(403).json({
          success: false,
          message: "Akses ditolak: Anda hanya dapat memperbarui entri milik Anda sendiri",
        });
      }

      item.blockchain = {
        tercatat: true,
        txHash: txHash,
        blockNumber: blockNumber || null,
        recordedAt: new Date().toISOString(),
        recorderWallet: recorderWallet || "",
      };
      saveLocalData(local);
      return res.json({ success: true, message: "Status blockchain diperbarui", data: item });
    }
  } catch (error) {
    console.error("Error updateBlockchainStatus:", error);
    res.status(500).json({ success: false, message: "Gagal memperbarui status blockchain" });
  }
};

// 4b. Simpan Bukti Tanda Tangan Kriptografis Pelapor (EIP-712 Non-Repudiation)
exports.saveSignatureProof = async (req, res) => {
  try {
    const auditId = parseAuditId(req.params.id);
    if (!auditId) {
      return res.status(400).json({ success: false, message: "ID audit tidak valid" });
    }

    const { signature, signerAddress, chainId } = req.body || {};
    if (!signature || !HEX_SIGNATURE_REGEX.test(String(signature).trim())) {
      return res.status(400).json({
        success: false,
        message: "Format signature EIP-712 tidak valid (harus 65-byte hex 0x...)",
      });
    }
    if (!signerAddress || !ETH_ADDRESS_REGEX.test(String(signerAddress).trim())) {
      return res.status(400).json({
        success: false,
        message: "Alamat wallet penanda tangan tidak valid",
      });
    }

    const parsedChainId = Number.parseInt(chainId, 10);
    if (!Number.isInteger(parsedChainId) || parsedChainId <= 0) {
      return res.status(400).json({
        success: false,
        message: "chainId jaringan untuk domain EIP-712 tidak valid",
      });
    }

    const proofPayload = {
      signed: true,
      scheme: "EIP-712",
      signature: String(signature).trim(),
      signerAddress: String(signerAddress).trim(),
      chainId: parsedChainId,
      signedAt: new Date().toISOString(),
    };

    if (isUsingMongo()) {
      const existing = await AuditEntry.findOne({ auditId });
      if (!existing) {
        return res.status(404).json({ success: false, message: "Entri tidak ditemukan" });
      }
      if (req.user?.role === "staf_it" && existing.pencatat?.email !== req.user.email) {
        return res.status(403).json({
          success: false,
          message: "Akses ditolak: Anda hanya dapat menandatangani entri milik Anda sendiri",
        });
      }
      const { isInternallyConsistent } = computeEntryIntegrity(existing);
      if (!isInternallyConsistent) {
        return res.status(409).json({
          success: false,
          message: "Tidak dapat menandatangani entri yang sedang mengalami anomali integritas",
        });
      }

      const updated = await AuditEntry.findOneAndUpdate(
        { auditId },
        { $set: { signatureProof: proofPayload } },
        { new: true }
      );
      return res.json({
        success: true,
        message: "Bukti tanda tangan EIP-712 berhasil disimpan",
        data: updated,
      });
    } else {
      const local = getLocalData();
      const item = local.audit_entries?.find((e) => e.auditId === auditId);
      if (!item) {
        return res.status(404).json({ success: false, message: "Entri tidak ditemukan" });
      }
      if (req.user?.role === "staf_it" && item.pencatat?.email !== req.user.email) {
        return res.status(403).json({
          success: false,
          message: "Akses ditolak: Anda hanya dapat menandatangani entri milik Anda sendiri",
        });
      }
      const { isInternallyConsistent } = computeEntryIntegrity(item);
      if (!isInternallyConsistent) {
        return res.status(409).json({
          success: false,
          message: "Tidak dapat menandatangani entri yang sedang mengalami anomali integritas",
        });
      }

      item.signatureProof = proofPayload;
      saveLocalData(local);
      return res.json({
        success: true,
        message: "Bukti tanda tangan EIP-712 berhasil disimpan",
        data: item,
      });
    }
  } catch (error) {
    console.error("Error saveSignatureProof:", error);
    res.status(500).json({ success: false, message: "Gagal menyimpan tanda tangan EIP-712" });
  }
};

// 5. Verifikasi Integritas Data (Hitung ulang hash dari database + analisis forensik)
exports.verifyIntegrity = async (req, res) => {
  try {
    const auditId = parseAuditId(req.params.id);
    if (!auditId) {
      return res.status(400).json({ success: false, message: "ID audit tidak valid" });
    }

    let entry;
    if (isUsingMongo()) {
      entry = await AuditEntry.findOne({ auditId });
    } else {
      const local = getLocalData();
      entry = local.audit_entries?.find((e) => e.auditId === auditId);
    }

    if (!entry) {
      return res.status(404).json({ success: false, message: "Entri audit tidak ditemukan" });
    }

    const plain = toPlainEntry(entry);
    const integrity = computeEntryIntegrity(plain);
    const forensic = buildForensicReport(plain, integrity);

    res.json({
      success: true,
      auditId: plain.auditId,
      originalHash: integrity.originalHash,
      currentCalculatedHash: integrity.recomputedHash,
      isInternallyConsistent: integrity.isInternallyConsistent,
      canonicalString: integrity.canonicalString,
      blockchainStatus: plain.blockchain,
      signatureProof: plain.signatureProof || null,
      entrySnapshot: {
        auditId: plain.auditId,
        kategori: plain.kategori,
        namaAktivitas: plain.namaAktivitas,
        sistemAset: plain.sistemAset,
        tingkatRisiko: plain.tingkatRisiko,
        deskripsi: plain.deskripsi,
        catatanTambahan: plain.catatanTambahan || "",
        tanggalAktivitas: plain.tanggalAktivitas,
        pencatat: plain.pencatat,
        dataHash: plain.dataHash,
      },
      forensic,
    });
  } catch (error) {
    console.error("Error verifyIntegrity:", error);
    res.status(500).json({ success: false, message: "Gagal memverifikasi integritas" });
  }
};

// 6. FITUR TAMPER LAB: Simulasi Manipulasi Data Interaktif dengan Baseline Forensik
exports.simulateTamper = async (req, res) => {
  try {
    const auditId = parseAuditId(req.params.id);
    if (!auditId) {
      return res.status(400).json({ success: false, message: "ID audit tidak valid" });
    }

    const { mode = "custom", fakeDeskripsi, fakeTingkatRisiko, fakeSistemAset } = req.body || {};
    const validModes = ["single_char", "downgrade_risk", "custom"];
    const selectedMode = validModes.includes(mode) ? mode : "custom";

    const applyTamperMutation = (target) => {
      const plain = toPlainEntry(target);
      const { isInternallyConsistent } = computeEntryIntegrity(plain);

      // Simpan snapshot asli sebelum manipulasi pertama agar diff forensik & pemulihan bekerja akurat
      if ((!target.originalSnapshot || !target.originalSnapshot.capturedAt) && isInternallyConsistent) {
        target.originalSnapshot = buildOriginalSnapshot(plain);
      }

      if (selectedMode === "single_char") {
        target.deskripsi = mutateSingleCharacter(target.deskripsi);
      } else if (selectedMode === "downgrade_risk") {
        const currentRisk = String(target.tingkatRisiko || "rendah").toLowerCase();
        if (fakeTingkatRisiko && ALLOWED_RISIKO.includes(fakeTingkatRisiko.toLowerCase())) {
          target.tingkatRisiko = fakeTingkatRisiko.toLowerCase();
        } else {
          target.tingkatRisiko = currentRisk === "rendah" ? "sedang" : "rendah";
        }
      } else {
        const nextDeskripsi =
          typeof fakeDeskripsi === "string" && fakeDeskripsi.trim()
            ? fakeDeskripsi.trim()
            : target.deskripsi + " [DISUNTING ILLEGAL OLEH ADMIN DB]";
        target.deskripsi = nextDeskripsi;

        if (typeof fakeSistemAset === "string" && fakeSistemAset.trim()) {
          target.sistemAset = fakeSistemAset.trim();
        }
        if (fakeTingkatRisiko && ALLOWED_RISIKO.includes(fakeTingkatRisiko.toLowerCase())) {
          target.tingkatRisiko = fakeTingkatRisiko.toLowerCase();
        }
      }

      const prevCount = Number(target.forensicMeta?.tamperCount || 0);
      target.forensicMeta = {
        lastTamperedAt: new Date().toISOString(),
        tamperMode: selectedMode,
        tamperCount: prevCount + 1,
        restoredAt: target.forensicMeta?.restoredAt || null,
        lastTamperedBy: {
          nama: req.user?.nama || "",
          email: req.user?.email || "",
          role: req.user?.role || "",
        },
      };
    };

    if (isUsingMongo()) {
      const entry = await AuditEntry.findOne({ auditId });
      if (!entry) return res.status(404).json({ success: false, message: "Entri tidak ditemukan" });

      applyTamperMutation(entry);
      // Perhatikan: dataHash asli TIDAK diubah, sehingga manipulasi akan terdeteksi!
      await entry.save();

      return res.json({
        success: true,
        message: "SIMULASI: Data basis data berhasil diubah tanpa memperbarui blockchain.",
        mode: selectedMode,
        data: entry,
      });
    } else {
      const local = getLocalData();
      const item = local.audit_entries?.find((e) => e.auditId === auditId);
      if (!item) return res.status(404).json({ success: false, message: "Entri tidak ditemukan" });

      applyTamperMutation(item);
      item.updatedAt = new Date().toISOString();
      saveLocalData(local);

      return res.json({
        success: true,
        message: "SIMULASI: Data basis data berhasil diubah tanpa memperbarui blockchain.",
        mode: selectedMode,
        data: item,
      });
    }
  } catch (error) {
    console.error("Error simulateTamper:", error);
    res.status(500).json({ success: false, message: "Gagal melakukan simulasi tamper" });
  }
};

// 6b. Pemulihan Data Asli Setelah Simulasi Tamper Lab (Khusus Demo Berulang)
exports.restoreOriginalData = async (req, res) => {
  try {
    const auditId = parseAuditId(req.params.id);
    if (!auditId) {
      return res.status(400).json({ success: false, message: "ID audit tidak valid" });
    }

    const restoreFromBaseline = (target) => {
      const baseline = target.originalSnapshot;
      if (!baseline || !baseline.capturedAt) {
        return {
          ok: false,
          message:
            "Snapshot baseline asli tidak tersedia untuk entri ini. Pemulihan otomatis hanya berlaku untuk entri yang memiliki snapshot sebelum dimanipulasi.",
        };
      }

      target.kategori = baseline.kategori;
      target.namaAktivitas = baseline.namaAktivitas;
      target.sistemAset = baseline.sistemAset;
      target.tingkatRisiko = baseline.tingkatRisiko;
      target.deskripsi = baseline.deskripsi;
      target.catatanTambahan = baseline.catatanTambahan || "";
      if (baseline.pencatatEmail && target.pencatat) {
        target.pencatat.email = baseline.pencatatEmail;
      }

      target.forensicMeta = {
        ...(target.forensicMeta || {}),
        lastTamperedAt: null,
        tamperMode: "",
        lastTamperedBy: { nama: "", email: "", role: "" },
        restoredAt: new Date().toISOString(),
      };

      const { isInternallyConsistent } = computeEntryIntegrity(target);
      return { ok: true, isInternallyConsistent };
    };

    if (isUsingMongo()) {
      const entry = await AuditEntry.findOne({ auditId });
      if (!entry) return res.status(404).json({ success: false, message: "Entri tidak ditemukan" });

      const result = restoreFromBaseline(entry);
      if (!result.ok) {
        return res.status(400).json({ success: false, message: result.message });
      }
      await entry.save();

      return res.json({
        success: true,
        message: "Data berhasil dipulihkan ke baseline asli sebelum simulasi.",
        isInternallyConsistent: result.isInternallyConsistent,
        data: entry,
      });
    } else {
      const local = getLocalData();
      const item = local.audit_entries?.find((e) => e.auditId === auditId);
      if (!item) return res.status(404).json({ success: false, message: "Entri tidak ditemukan" });

      const result = restoreFromBaseline(item);
      if (!result.ok) {
        return res.status(400).json({ success: false, message: result.message });
      }
      item.updatedAt = new Date().toISOString();
      saveLocalData(local);

      return res.json({
        success: true,
        message: "Data berhasil dipulihkan ke baseline asli sebelum simulasi.",
        isInternallyConsistent: result.isInternallyConsistent,
        data: item,
      });
    }
  } catch (error) {
    console.error("Error restoreOriginalData:", error);
    res.status(500).json({ success: false, message: "Gagal memulihkan data asli" });
  }
};

// 7. Statistik untuk Dashboard Eksekutif (mengikuti batasan scope RBAC)
exports.getStats = async (req, res) => {
  try {
    let allEntries = [];
    const isStaffOnly = req.user?.role === "staf_it";

    if (isUsingMongo()) {
      const filter = isStaffOnly ? { "pencatat.email": req.user.email } : {};
      allEntries = await AuditEntry.find(filter);
    } else {
      const local = getLocalData();
      allEntries = local.audit_entries || [];
      if (isStaffOnly) {
        allEntries = allEntries.filter((e) => e.pencatat?.email === req.user.email);
      }
    }

    const total = allEntries.length;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const entriesToday = allEntries.filter((e) => new Date(e.tanggalAktivitas) >= today).length;
    const onChainCount = allEntries.filter((e) => e.blockchain?.tercatat).length;
    const pendingCount = total - onChainCount;
    const tamperedCount = allEntries.filter(
      (e) => !computeEntryIntegrity(e).isInternallyConsistent
    ).length;

    // Sebaran Risiko
    const riskCounts = {
      rendah: allEntries.filter((e) => e.tingkatRisiko === "rendah").length,
      sedang: allEntries.filter((e) => e.tingkatRisiko === "sedang").length,
      tinggi: allEntries.filter((e) => e.tingkatRisiko === "tinggi").length,
      kritis: allEntries.filter((e) => e.tingkatRisiko === "kritis").length,
    };

    // Sebaran Kategori
    const categoryCounts = {};
    allEntries.forEach((e) => {
      categoryCounts[e.kategori] = (categoryCounts[e.kategori] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        total,
        entriesToday,
        onChainCount,
        pendingCount,
        tamperedCount,
        onChainPercentage: total > 0 ? Math.round((onChainCount / total) * 100) : 0,
        riskCounts,
        categoryCounts,
      },
    });
  } catch (error) {
    console.error("Error getStats:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil statistik" });
  }
};
