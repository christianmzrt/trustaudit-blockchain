const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("🛡️ ITAuditTrail Smart Contract Tests", function () {
  let ITAuditTrail;
  let auditTrail;
  let owner;
  let itStaff;
  let unauthorizedUser;

  // Data tiruan untuk pengujian
  const auditId = 1;
  // Contoh hash SHA-256 (32 bytes) dari log: "Update firewall port 443"
  const sampleDataHash = ethers.keccak256(ethers.toUtf8Bytes("Update firewall port 443"));
  // Contoh hash yang berbeda (simulasi data yang telah dimanipulasi oleh admin)
  const tamperedDataHash = ethers.keccak256(ethers.toUtf8Bytes("Manipulasi: Matikan log server"));

  beforeEach(async function () {
    // Ambil akun-akun dummy dari node pengujian lokal
    [owner, itStaff, unauthorizedUser] = await ethers.getSigners();

    // Deploy contract baru sebelum setiap pengujian
    ITAuditTrail = await ethers.getContractFactory("ITAuditTrail");
    auditTrail = await ITAuditTrail.deploy();
    await auditTrail.waitForDeployment();
  });

  describe("1. Inisialisasi & Kepemilikan (Ownership)", function () {
    it("Harus menetapkan deployer sebagai owner", async function () {
      expect(await auditTrail.owner()).to.equal(owner.address);
    });

    it("Owner otomatis terdaftar sebagai authorized recorder", async function () {
      expect(await auditTrail.authorizedRecorders(owner.address)).to.be.true;
    });

    it("Total records awal harus 0", async function () {
      expect(await auditTrail.totalRecords()).to.equal(0);
    });
  });

  describe("2. Pencatatan Audit Log (recordAudit)", function () {
    it("Owner dapat mencatat hash audit baru dan memancarkan event AuditRecorded", async function () {
      await expect(auditTrail.connect(owner).recordAudit(auditId, sampleDataHash))
        .to.emit(auditTrail, "AuditRecorded")
        .withArgs(auditId, sampleDataHash, owner.address, (val) => val > 0);

      expect(await auditTrail.totalRecords()).to.equal(1);
    });

    it("Gagal jika wallet yang tidak terdaftar mencoba mencatat audit", async function () {
      await expect(
        auditTrail.connect(unauthorizedUser).recordAudit(auditId, sampleDataHash)
      ).to.be.revertedWith("ITAuditTrail: Wallet Anda tidak memiliki izin mencatat audit");
    });

    it("Gagal jika auditId bernilai 0", async function () {
      await expect(
        auditTrail.connect(owner).recordAudit(0, sampleDataHash)
      ).to.be.revertedWith("ITAuditTrail: auditId harus lebih besar dari 0");
    });

    it("Gagal jika auditId yang sama dicatatkan untuk kedua kalinya (Immutability)", async function () {
      // Catatan pertama
      await auditTrail.connect(owner).recordAudit(auditId, sampleDataHash);

      // Catatan kedua dengan ID yang sama harus ditolak
      await expect(
        auditTrail.connect(owner).recordAudit(auditId, sampleDataHash)
      ).to.be.revertedWith("ITAuditTrail: Rekaman dengan auditId ini sudah pernah dicatat");
    });
  });

  describe("3. Verifikasi Integritas Data (verifyAudit)", function () {
    beforeEach(async function () {
      // Catatkan audit log asli ke blockchain
      await auditTrail.connect(owner).recordAudit(auditId, sampleDataHash);
    });

    it("✅ Harus mengembalikan isValid = TRUE jika data cocok dengan hash asli", async function () {
      const [isValid, onChainHash, recordTimestamp, recorder] = await auditTrail.verifyAudit(
        auditId,
        sampleDataHash
      );

      expect(isValid).to.be.true;
      expect(onChainHash).to.equal(sampleDataHash);
      expect(recorder).to.equal(owner.address);
      expect(recordTimestamp).to.be.greaterThan(0);
    });

    it("❌ Harus mengembalikan isValid = FALSE jika data telah dimanipulasi (Tamper Detection)", async function () {
      const [isValid, onChainHash] = await auditTrail.verifyAudit(
        auditId,
        tamperedDataHash
      );

      // Bukti bahwa manipulasi terdeteksi!
      expect(isValid).to.be.false;
      expect(onChainHash).to.equal(sampleDataHash);
    });

    it("Gagal jika memverifikasi ID yang belum pernah dicatatkan", async function () {
      const nonExistentId = 999;
      await expect(
        auditTrail.verifyAudit(nonExistentId, sampleDataHash)
      ).to.be.revertedWith("ITAuditTrail: Rekaman audit tidak ditemukan di blockchain");
    });
  });

  describe("4. Tata Kelola Hak Akses (Access Control)", function () {
    it("Owner dapat memberikan otorisasi kepada staf TI", async function () {
      await auditTrail.connect(owner).authorizeRecorder(itStaff.address);
      expect(await auditTrail.authorizedRecorders(itStaff.address)).to.be.true;

      // Staf TI sekarang bisa mencatat audit
      await expect(auditTrail.connect(itStaff).recordAudit(2, sampleDataHash)).to.not.be.reverted;
    });

    it("Owner dapat mencabut otorisasi staf TI", async function () {
      await auditTrail.connect(owner).authorizeRecorder(itStaff.address);
      await auditTrail.connect(owner).revokeRecorder(itStaff.address);

      expect(await auditTrail.authorizedRecorders(itStaff.address)).to.be.false;

      // Setelah dicabut, staf TI tidak bisa mencatat lagi
      await expect(
        auditTrail.connect(itStaff).recordAudit(3, sampleDataHash)
      ).to.be.revertedWith("ITAuditTrail: Wallet Anda tidak memiliki izin mencatat audit");
    });

    it("Gagal jika owner mencoba mencabut izin dirinya sendiri atau otorisasi alamat 0", async function () {
      await expect(
        auditTrail.connect(owner).authorizeRecorder(ethers.ZeroAddress)
      ).to.be.revertedWith("ITAuditTrail: Alamat wallet tidak valid");

      await expect(
        auditTrail.connect(owner).revokeRecorder(owner.address)
      ).to.be.revertedWith("ITAuditTrail: Izin pemilik contract tidak dapat dicabut");
    });
  });

  describe("5. Pengambilan Detail & Pemindahan Kepemilikan (getAuditRecord & transferOwnership)", function () {
    it("getAuditRecord mengembalikan detail lengkap untuk ID yang ada dan exists=false jika tidak ada", async function () {
      await auditTrail.connect(owner).recordAudit(auditId, sampleDataHash);

      const [storedHash, timestamp, recorder, exists] = await auditTrail.getAuditRecord(auditId);
      expect(exists).to.be.true;
      expect(storedHash).to.equal(sampleDataHash);
      expect(recorder).to.equal(owner.address);
      expect(timestamp).to.be.greaterThan(0);

      const [, , , missingExists] = await auditTrail.getAuditRecord(999);
      expect(missingExists).to.be.false;
    });

    it("Owner dapat memindahkan kepemilikan kontrak dan memancarkan OwnershipTransferred", async function () {
      await expect(auditTrail.connect(owner).transferOwnership(itStaff.address))
        .to.emit(auditTrail, "OwnershipTransferred")
        .withArgs(owner.address, itStaff.address);

      expect(await auditTrail.owner()).to.equal(itStaff.address);
    });

    it("Gagal jika non-owner atau alamat 0 digunakan dalam transferOwnership", async function () {
      await expect(
        auditTrail.connect(unauthorizedUser).transferOwnership(itStaff.address)
      ).to.be.revertedWith("ITAuditTrail: Hanya pemilik contract yang diizinkan");

      await expect(
        auditTrail.connect(owner).transferOwnership(ethers.ZeroAddress)
      ).to.be.revertedWith("ITAuditTrail: Pemilik baru tidak boleh alamat 0");
    });
  });
});
