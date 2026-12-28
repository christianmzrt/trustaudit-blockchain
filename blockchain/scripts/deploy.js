const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("----------------------------------------------------");
  console.log("🚀 Memulai proses deployment Smart Contract ITAuditTrail...");
  console.log("----------------------------------------------------");

  const signers = await hre.ethers.getSigners();
  const deployer = signers[0];
  console.log(`Menggunakan akun deployer (Admin IT): ${deployer.address}`);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Saldo akun: ${hre.ethers.formatEther(balance)} ETH`);

  // Deploy contract
  const ITAuditTrail = await hre.ethers.getContractFactory("ITAuditTrail");
  const auditTrail = await ITAuditTrail.deploy();
  await auditTrail.waitForDeployment();

  const contractAddress = await auditTrail.getAddress();
  const authorizedWallets = [deployer.address];

  // Pada jaringan lokal (hardhat/localhost), otorisasi otomatis akun Staf IT default (Account #2)
  // agar akun Staf IT (staf@trustaudit.id) dapat langsung menandatangani pencatatan audit via MetaMask.
  const isLocalNetwork = hre.network.name === "localhost" || hre.network.name === "hardhat";
  if (isLocalNetwork && signers.length >= 3) {
    const stafAccount = signers[2];
    const alreadyAuthorized = await auditTrail.authorizedRecorders(stafAccount.address);
    if (!alreadyAuthorized) {
      const authTx = await auditTrail.authorizeRecorder(stafAccount.address);
      await authTx.wait();
      authorizedWallets.push(stafAccount.address);
      console.log(`🔐 Akun Staf IT lokal terotorisasi otomatis: ${stafAccount.address}`);
    }
  }

  console.log("----------------------------------------------------");
  console.log(`✅ Smart Contract ITAuditTrail BERHASIL di-deploy!`);
  console.log(`📍 Alamat Contract: ${contractAddress}`);
  console.log("----------------------------------------------------");

  // Ekspor informasi deployment (alamat & metadata) untuk digunakan oleh Frontend & Backend
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: contractAddress,
    deployer: deployer.address,
    authorizedRecorders: authorizedWallets,
    deployedAt: new Date().toISOString(),
  };

  const outputDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputPath = path.join(outputDir, `${hre.network.name}-deployment.json`);
  fs.writeFileSync(outputPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(`💾 Informasi deployment tersimpan di: ${outputPath}`);
}

main().catch((error) => {
  console.error("❌ Terjadi kesalahan saat deployment:", error);
  process.exitCode = 1;
});
