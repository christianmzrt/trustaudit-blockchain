const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "trustaudit_super_secret_jwt_key_2026";

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Akses ditolak: Token autentikasi tidak ditemukan",
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: "Token tidak valid atau telah kedaluwarsa",
      });
    }
    req.user = user;
    next();
  });
}

function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak: Anda tidak memiliki wewenang untuk aksi ini",
      });
    }
    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole,
};
