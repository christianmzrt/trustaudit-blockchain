const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

let isMongoConnected = false;

// Fallback File-based DB jika MongoDB lokal belum berjalan
const dataDir = path.join(__dirname, "../../data");
const localDbFile = path.join(dataDir, "local_audit_db.json");

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

if (!fs.existsSync(localDbFile)) {
  fs.writeFileSync(
    localDbFile,
    JSON.stringify({ users: [], audit_entries: [] }, null, 2)
  );
}

async function connectDB() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/trustaudit";
  try {
    // Timeout cepat 2 detik agar tidak hang jika MongoDB offline
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    isMongoConnected = true;
    console.log("🍃 Terhubung ke MongoDB database secara sukses!");
  } catch (err) {
    isMongoConnected = false;
    console.log("⚠️ MongoDB lokal tidak terdeteksi.");
    console.log("📁 Sistem secara otomatis menggunakan Embedded File Store (data/local_audit_db.json).");
    console.log("💡 Anda dapat menginstal MongoDB nanti tanpa perlu mengubah kode!");
  }
}

function getLocalData() {
  try {
    const raw = fs.readFileSync(localDbFile, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    return { users: [], audit_entries: [] };
  }
}

function saveLocalData(data) {
  fs.writeFileSync(localDbFile, JSON.stringify(data, null, 2));
}

module.exports = {
  connectDB,
  isUsingMongo: () => isMongoConnected,
  getLocalData,
  saveLocalData,
};
