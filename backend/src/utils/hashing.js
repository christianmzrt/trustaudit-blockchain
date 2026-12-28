const crypto = require("crypto");

/**
 * Menghasilkan Canonical String dari data audit log.
 * Canonical string memastikan urutan atribut selalu konsisten saat di-hash.
 * 
 * @param {Object} data Objek data audit
 * @returns {string} String kanonikal
 */
function createCanonicalString(data) {
  const auditId = data.auditId !== undefined ? data.auditId : "";
  const kategori = (data.kategori || "").trim();
  const namaAktivitas = (data.namaAktivitas || "").trim();
  const sistemAset = (data.sistemAset || "").trim();
  const tingkatRisiko = (data.tingkatRisiko || "").trim().toLowerCase();
  const deskripsi = (data.deskripsi || "").trim();
  
  // Format tanggal terstandarisasi (ISO String)
  const tanggal = data.tanggalAktivitas 
    ? new Date(data.tanggalAktivitas).toISOString() 
    : "";
    
  const pencatatEmail = data.pencatat?.email || data.pencatatEmail || "";
  const catatanTambahan = (data.catatanTambahan || "").trim();

  return `${auditId}|${kategori}|${namaAktivitas}|${sistemAset}|${tingkatRisiko}|${deskripsi}|${tanggal}|${pencatatEmail}|${catatanTambahan}`;
}

/**
 * Menghasilkan hash kriptografis SHA-256 dalam format bytes32 Ethereum (0x + 64 karakter hex)
 * 
 * @param {Object} data Objek data audit
 * @returns {{ canonicalString: string, hash: string }}
 */
function calculateAuditHash(data) {
  const canonicalString = createCanonicalString(data);
  const hashHex = crypto
    .createHash("sha256")
    .update(canonicalString, "utf8")
    .digest("hex");

  return {
    canonicalString,
    hash: "0x" + hashHex,
  };
}

module.exports = {
  createCanonicalString,
  calculateAuditHash,
};
