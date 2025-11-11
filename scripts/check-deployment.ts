import { ethers } from "hardhat";
import * as dotenv from "dotenv";
import { CONTRACT_ADDRESSES } from "../src/config/contractAddresses";

dotenv.config();

async function main() {
  console.log("\n🔍 Checking Deployment Status...\n");

  const network = await ethers.provider.getNetwork();
  const chainId = Number(network.chainId);

  console.log("📍 Network:", network.name, `(Chain ID: ${chainId})\n`);

  const contracts = CONTRACT_ADDRESSES[chainId];

  if (!contracts) {
    console.log("❌ No contracts configured for this network");
    return;
  }

  console.log("📋 Checking Contract Addresses:\n");

  const contractsToCheck = [
    { name: "WhaileToken", address: contracts.WhaileToken },
    { name: "WhaileFactory", address: contracts.WhaileFactory },
    { name: "WhaileRouter", address: contracts.WhaileRouter },
    { name: "WETH", address: contracts.WETH },
    { name: "LiquidityMining", address: contracts.LiquidityMining },
    { name: "WhaileStaking", address: contracts.WhaileStaking },
    { name: "WhaileGovernor", address: contracts.WhaileGovernor },
    { name: "WhaileTimelock", address: contracts.WhaileTimelock },
  ];

  let deployedCount = 0;
  let notDeployedCount = 0;

  for (const contract of contractsToCheck) {
    if (!contract.address || contract.address === '' || contract.address === '0x0000000000000000000000000000000000000000') {
      console.log(`⚪ ${contract.name.padEnd(20)} - Not deployed`);
      notDeployedCount++;
      continue;
    }

    try {
      const code = await ethers.provider.getCode(contract.address);
      
      if (code === '0x') {
        console.log(`❌ ${contract.name.padEnd(20)} - Invalid address (no code)`);
        notDeployedCount++;
      } else {
        console.log(`✅ ${contract.name.padEnd(20)} - ${contract.address}`);
        deployedCount++;
      }
    } catch (error) {
      console.log(`❌ ${contract.name.padEnd(20)} - Error checking: ${error}`);
      notDeployedCount++;
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("📊 Summary:");
  console.log(`   Deployed: ${deployedCount}`);
  console.log(`   Not Deployed: ${notDeployedCount}`);
  console.log(`   Total: ${contractsToCheck.length}`);
  console.log("=".repeat(60) + "\n");

  if (notDeployedCount > 0) {
    console.log("💡 Next Steps:");
    console.log("   1. Run: npx hardhat run scripts/deploy.ts --network", network.name);
    console.log("   2. Run: npx hardhat run scripts/deploy-staking.ts --network", network.name);
    console.log("   3. Run: npx hardhat run scripts/deploy-governance.ts --network", network.name);
    console.log("   4. Update src/config/contractAddresses.ts with deployed addresses\n");
  } else {
    console.log("✅ All contracts deployed successfully!\n");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
