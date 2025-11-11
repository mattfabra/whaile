import { ethers } from "hardhat";
import * as dotenv from "dotenv";
import { execSync } from "child_process";

dotenv.config();

async function main() {
  console.log("\n" + "=".repeat(80));
  console.log("🚀 WHAILE DEX - COMPLETE DEPLOYMENT SUITE");
  console.log("=".repeat(80) + "\n");

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  const balance = await ethers.provider.getBalance(deployer.address);

  console.log("📍 Deployment Configuration:");
  console.log("├─ Network:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("├─ Deployer:", deployer.address);
  console.log("└─ Balance:", ethers.formatEther(balance), "ETH\n");

  // Check balance
  const feeData = await ethers.provider.getFeeData();
  const gasPrice = feeData.gasPrice || 0n;
  const estimatedCost = gasPrice * 5000000n; // Estimate 5M gas

  if (balance < estimatedCost) {
    console.log("❌ Insufficient funds for deployment!");
    console.log(`   Need: ${ethers.formatEther(estimatedCost)} ETH`);
    console.log(`   Have: ${ethers.formatEther(balance)} ETH\n`);
    process.exit(1);
  }

  console.log("✅ Sufficient funds available\n");
  console.log("=".repeat(80));
  console.log("PHASE 1: CORE CONTRACTS (Token, Factory, Router, Mining)");
  console.log("=".repeat(80) + "\n");

  try {
    execSync(`npx hardhat run scripts/deploy.ts --network ${network.name}`, {
      stdio: 'inherit',
      encoding: 'utf-8'
    });
  } catch (error) {
    console.error("❌ Core deployment failed:", error);
    process.exit(1);
  }

  console.log("\n" + "=".repeat(80));
  console.log("PHASE 2: STAKING CONTRACT");
  console.log("=".repeat(80) + "\n");

  // Check if WHAILE_TOKEN_ADDRESS is set
  if (!process.env.WHAILE_TOKEN_ADDRESS) {
    console.log("⚠️  WHAILE_TOKEN_ADDRESS not set in .env");
    console.log("   Please add the deployed token address and re-run:");
    console.log("   npx hardhat run scripts/deploy-staking.ts --network", network.name);
    console.log("\n   Skipping staking deployment...\n");
  } else {
    try {
      execSync(`npx hardhat run scripts/deploy-staking.ts --network ${network.name}`, {
        stdio: 'inherit',
        encoding: 'utf-8'
      });
    } catch (error) {
      console.error("❌ Staking deployment failed:", error);
      console.log("   Continue with governance deployment? (Ctrl+C to cancel)\n");
    }
  }

  console.log("\n" + "=".repeat(80));
  console.log("PHASE 3: GOVERNANCE CONTRACTS (Timelock, Governor)");
  console.log("=".repeat(80) + "\n");

  if (!process.env.WHAILE_TOKEN_ADDRESS) {
    console.log("⚠️  Skipping governance deployment (WHAILE_TOKEN_ADDRESS not set)\n");
  } else {
    try {
      execSync(`npx hardhat run scripts/deploy-governance.ts --network ${network.name}`, {
        stdio: 'inherit',
        encoding: 'utf-8'
      });
    } catch (error) {
      console.error("❌ Governance deployment failed:", error);
    }
  }

  console.log("\n" + "=".repeat(80));
  console.log("✅ DEPLOYMENT COMPLETE!");
  console.log("=".repeat(80) + "\n");

  console.log("📋 Next Steps:");
  console.log("1. Update src/config/contractAddresses.ts with deployed addresses");
  console.log("2. Verify contracts on block explorer");
  console.log("3. Test functionality in frontend");
  console.log("4. Run security audit: npx ts-node scripts/security-audit.ts");
  console.log("5. Transfer ownership to multi-sig (mainnet only)\n");

  console.log("🔍 Verification Commands:");
  console.log("   Check deployment: npx hardhat run scripts/check-deployment.ts --network", network.name);
  console.log("   Check balance: npx hardhat run scripts/check-balance.ts --network", network.name);
  console.log("\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
