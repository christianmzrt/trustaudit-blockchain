const mongoose = require("mongoose");

const AuditEntrySchema = new mongoose.Schema(
  {
    auditId: {
      type: Number,
      required: true,
      unique: true,
    },
    kategori: {
      type: String,
      required: true,
      enum: [
        "Perubahan Sistem",
        "Akses Data",
        "Insiden Keamanan",
        "Konfigurasi",
        "Manajemen Pengguna",
        "Pemeliharaan",
        "Lainnya",
      ],
    },
    namaAktivitas: {
      type: String,
      required: true,
      trim: true,
    },
    sistemAset: {
      type: String,
      required: true,
      trim: true,
    },
    tingkatRisiko: {
      type: String,
      required: true,
      enum: ["rendah", "sedang", "tinggi", "kritis"],
      default: "rendah",
    },
    deskripsi: {
      type: String,
      required: true,
    },
    tanggalAktivitas: {
      type: Date,
      default: Date.now,
    },
    catatanTambahan: {
      type: String,
      default: "",
    },
    pencatat: {
      userId: { type: String },
      nama: { type: String, required: true },
      email: { type: String, required: true },
      role: { type: String, default: "staf_it" },
    },
    dataHash: {
      type: String,
      required: true, // 0x... SHA-256
    },
    blockchain: {
      tercatat: { type: Boolean, default: false },
      txHash: { type: String, default: "" },
      blockNumber: { type: Number, default: null },
      recordedAt: { type: Date, default: null },
      recorderWallet: { type: String, default: "" },
    },
    signatureProof: {
      signed: { type: Boolean, default: false },
      scheme: { type: String, default: "EIP-712" },
      signature: { type: String, default: "" },
      signerAddress: { type: String, default: "" },
      chainId: { type: Number, default: null },
      signedAt: { type: Date, default: null },
    },
    originalSnapshot: {
      kategori: { type: String, default: "" },
      namaAktivitas: { type: String, default: "" },
      sistemAset: { type: String, default: "" },
      tingkatRisiko: { type: String, default: "" },
      deskripsi: { type: String, default: "" },
      catatanTambahan: { type: String, default: "" },
      pencatatEmail: { type: String, default: "" },
      capturedAt: { type: Date, default: null },
    },
    forensicMeta: {
      lastTamperedAt: { type: Date, default: null },
      tamperMode: { type: String, default: "" },
      tamperCount: { type: Number, default: 0 },
      restoredAt: { type: Date, default: null },
      lastTamperedBy: {
        nama: { type: String, default: "" },
        email: { type: String, default: "" },
        role: { type: String, default: "" },
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AuditEntry", AuditEntrySchema);
