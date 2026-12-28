const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { authenticateToken, requireRole } = require("../middleware/auth");

// Registrasi pengguna baru dibatasi hanya untuk Admin IT
router.post("/register", authenticateToken, requireRole(["admin"]), authController.register);
router.post("/login", authController.login);
router.get("/me", authenticateToken, authController.getMe);

module.exports = router;
