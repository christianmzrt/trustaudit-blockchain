const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { connectDB } = require("./config/db");
const { seedDatabase } = require("./scripts/seed");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require("./routes/authRoutes");
const auditRoutes = require("./routes/auditRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/audits", auditRoutes);

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "TrustAudit Backend API",
    version: "1.0.0",
    time: new Date().toISOString(),
  });
});

// Start Server
async function startServer() {
  await connectDB();
  await seedDatabase(false);

  app.listen(PORT, "0.0.0.0", () => {
    console.log("====================================================");
    console.log(`TrustAudit API Server berjalan di http://localhost:${PORT}`);
    console.log(`Mendengarkan di semua interface: http://127.0.0.1:${PORT}`);
    console.log("====================================================");
  });
}

startServer();
