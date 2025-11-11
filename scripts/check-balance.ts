import { ethers } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

async function main() {
  console.log("\n💰 Checking Wallet Balance...\n");

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log("📍 Network Details:");
  console.log("├─ Network:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("├─ Deployer:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  const balanceInEth = ethers.formatEther(balance);

  console.log("└─ Balance:", balanceInEth, "ETH\n");

  // Gas price check
  const feeData = await ethers.provider.getFeeData();
  const gasPrice = feeData.gasPrice || 0n;
  const gasPriceInGwei = ethers.formatUnits(gasPrice, "gwei");

  console.log("⛽ Gas Information:");
  console.log("├─ Current Gas Price:", gasPriceInGwei, "gwei");

  // Estimate deployment costs
  const estimatedGasForDeploy = 5000000n; // ~5M gas for full deploy
  const estimatedCostWei = gasPrice * estimatedGasForDeploy;
  const estimatedCostEth = ethers.formatEther(estimatedCostWei);

  console.log("└─ Estimated Deploy Cost:", estimatedCostEth, "ETH\n");

  // Check if sufficient
  const sufficientFunds = balance >= estimatedCostWei;

  if (sufficientFunds) {
    console.log("✅ Sufficient funds for deployment!");
  } else {
    console.log("❌ Insufficient funds!");
    console.log(`   Need at least ${estimatedCostEth} ETH`);
    console.log(`   Currently have ${balanceInEth} ETH`);
    
    const needed = ethers.formatEther(estimatedCostWei - balance);
    console.log(`   Required: ${needed} ETH more`);

    if (network.chainId === 11155111n) {
      console.log("\n💡 Get Sepolia ETH from faucets:");
      console.log("   - https://sepoliafaucet.com/");
      console.log("   - https://www.alchemy.com/faucets/ethereum-sepolia");
    }
  }

  console.log("\n" + "=".repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
