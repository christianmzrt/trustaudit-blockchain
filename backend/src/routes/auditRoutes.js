const express = require("express");
const router = express.Router();
const auditController = require("../controllers/auditController");
const { authenticateToken, requireRole } = require("../middleware/auth");

// Protected read endpoints (seluruh data audit wajib terautentikasi & mengikuti RBAC)
router.get("/stats", authenticateToken, auditController.getStats);
router.get("/", authenticateToken, auditController.getAllAudits);
router.get("/:id", authenticateToken, auditController.getAuditById);

// Verifikasi integritas khusus Admin & Auditor (Segregation of Duties)
router.get(
  "/:id/verify",
  authenticateToken,
  requireRole(["admin", "auditor"]),
  auditController.verifyIntegrity
);

// Pencatatan audit & pembaruan bukti blockchain khusus Admin & Staf IT (Auditor bersifat read-only)
router.post(
  "/",
  authenticateToken,
  requireRole(["admin", "staf_it"]),
  auditController.createAudit
);
router.put(
  "/:id/blockchain",
  authenticateToken,
  requireRole(["admin", "staf_it"]),
  auditController.updateBlockchainStatus
);
router.put(
  "/:id/signature",
  authenticateToken,
  requireRole(["admin", "staf_it"]),
  auditController.saveSignatureProof
);

// Endpoint khusus simulasi manipulasi data dan pemulihan demo (Admin & Auditor)
router.post(
  "/:id/tamper",
  authenticateToken,
  requireRole(["admin", "auditor"]),
  auditController.simulateTamper
);
router.post(
  "/:id/restore",
  authenticateToken,
  requireRole(["admin", "auditor"]),
  auditController.restoreOriginalData
);

module.exports = router;
