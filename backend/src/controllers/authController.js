const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { isUsingMongo, getLocalData, saveLocalData } = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "trustaudit_super_secret_jwt_key_2026";

const ALLOWED_ROLES = ["admin", "auditor", "staf_it"];

exports.register = async (req, res) => {
  try {
    const { nama, email, password, role, walletAddress } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Nama, email, dan password wajib diisi",
      });
    }

    const normalizedRole = role ? role.toLowerCase() : "staf_it";
    if (!ALLOWED_ROLES.includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: "Role tidak valid. Pilihan: admin, auditor, staf_it",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    if (isUsingMongo()) {
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: "Email sudah terdaftar",
        });
      }

      const newUser = new User({
        nama: nama.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role: normalizedRole,
        walletAddress: walletAddress || "",
      });

      await newUser.save();
      return res.status(201).json({
        success: true,
        message: "Pengguna berhasil didaftarkan",
        user: {
          id: newUser._id,
          nama: newUser.nama,
          email: newUser.email,
          role: newUser.role,
        },
      });
    } else {
      // Fallback Local File Store
      const localData = getLocalData();
      const existing = localData.users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase().trim()
      );
      if (existing) {
        return res.status(400).json({
          success: false,
          message: "Email sudah terdaftar",
        });
      }

      const newUser = {
        _id: "user_" + Date.now(),
        nama: nama.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role: normalizedRole,
        walletAddress: walletAddress || "",
        aktif: true,
        createdAt: new Date().toISOString(),
      };

      localData.users.push(newUser);
      saveLocalData(localData);

      return res.status(201).json({
        success: true,
        message: "Pengguna berhasil didaftarkan (Local Store)",
        user: {
          id: newUser._id,
          nama: newUser.nama,
          email: newUser.email,
          role: newUser.role,
        },
      });
    }
  } catch (error) {
    console.error("Error register:", error);
    res.status(500).json({ success: false, message: "Terjadi kesalahan server" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email dan password wajib diisi",
      });
    }

    let user;

    if (isUsingMongo()) {
      user = await User.findOne({ email: email.toLowerCase() });
    } else {
      const localData = getLocalData();
      user = localData.users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah",
      });
    }

    if (user.aktif === false) {
      return res.status(403).json({
        success: false,
        message: "Akun Anda telah dinonaktifkan. Hubungi Admin IT.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        nama: user.nama,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      message: "Login berhasil",
      token,
      user: {
        id: user._id,
        nama: user.nama,
        email: user.email,
        role: user.role,
        walletAddress: user.walletAddress || "",
      },
    });
  } catch (error) {
    console.error("Error login:", error);
    res.status(500).json({ success: false, message: "Terjadi kesalahan server" });
  }
};

exports.getMe = async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
};
