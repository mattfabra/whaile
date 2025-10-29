import { ethers } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

async function main() {
  console.log("\n🚀 Starting Whaile Staking Contract Deployment...\n");

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log("📍 Deployment Details:");
  console.log("├─ Network:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("├─ Deployer:", deployer.address);
  console.log("└─ Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH\n");

  // Get WhaileToken address (should be deployed first)
  const whaileTokenAddress = process.env.WHAILE_TOKEN_ADDRESS;
  if (!whaileTokenAddress) {
    throw new Error("WHAILE_TOKEN_ADDRESS not set in .env");
  }

  console.log("📝 Using WhaileToken at:", whaileTokenAddress);

  // Deploy WhaileStaking
  console.log("\n📦 Deploying WhaileStaking...");
  const rewardPerSecond = ethers.parseEther("0.1"); // 0.1 WHAI per second
  
  const WhaileStaking = await ethers.getContractFactory("WhaileStaking");
  const staking = await WhaileStaking.deploy(
    whaileTokenAddress,
    deployer.address,
    rewardPerSecond
  );
  await staking.waitForDeployment();
  const stakingAddress = await staking.getAddress();

  console.log("✅ WhaileStaking deployed to:", stakingAddress);

  // Calculate rewards for different lock periods
  console.log("\n📊 Lock Period Configuration:");
  console.log("├─ 30 days:  1.1x multiplier, ~10% APY");
  console.log("├─ 90 days:  1.25x multiplier, ~15% APY");
  console.log("├─ 180 days: 1.5x multiplier, ~25% APY");
  console.log("└─ 365 days: 2.0x multiplier, ~40% APY");

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("=".repeat(60));
  console.log(`Network: ${network.name} (Chain ID: ${network.chainId})`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`WhaileToken: ${whaileTokenAddress}`);
  console.log(`WhaileStaking: ${stakingAddress}`);
  console.log(`Reward Per Second: ${ethers.formatEther(rewardPerSecond)} WHAI`);
  console.log("=".repeat(60));

  // Output for frontend configuration
  console.log("\n📝 Frontend Configuration (add to contractAddresses.ts):");
  console.log(JSON.stringify({
    staking: stakingAddress,
    rewardPerSecond: rewardPerSecond.toString()
  }, null, 2));

  // Verification commands
  if (network.chainId !== 31337n && network.chainId !== 1337n) {
    console.log("\n🔍 Verification Commands:");
    console.log(`npx hardhat verify --network ${network.name} ${stakingAddress} "${whaileTokenAddress}" "${deployer.address}" "${rewardPerSecond}"`);
  }

  console.log("\n✅ Deployment completed successfully!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
