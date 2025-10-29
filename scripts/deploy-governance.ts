import { ethers } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

async function main() {
  console.log("\n🚀 Starting Whaile Governance Deployment...\n");

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log("📍 Deployment Details:");
  console.log("├─ Network:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("├─ Deployer:", deployer.address);
  console.log("└─ Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH\n");

  // Get WhaileToken address
  const whaileTokenAddress = process.env.WHAILE_TOKEN_ADDRESS;
  if (!whaileTokenAddress) {
    throw new Error("WHAILE_TOKEN_ADDRESS not set in .env");
  }

  console.log("📝 Using WhaileToken at:", whaileTokenAddress);

  // Deploy WhaileTimelock
  console.log("\n📦 Deploying WhaileTimelock...");
  const minDelay = 86400; // 1 day
  
  const WhaileTimelock = await ethers.getContractFactory("WhaileTimelock");
  const timelock = await WhaileTimelock.deploy(
    minDelay,
    [], // proposers (will add Governor after deployment)
    [], // executors (anyone can execute)
    deployer.address // admin (should be transferred to governance later)
  );
  await timelock.waitForDeployment();
  const timelockAddress = await timelock.getAddress();

  console.log("✅ WhaileTimelock deployed to:", timelockAddress);

  // Deploy WhaileGovernor
  console.log("\n📦 Deploying WhaileGovernor...");
  
  const WhaileGovernor = await ethers.getContractFactory("WhaileGovernor");
  const governor = await WhaileGovernor.deploy(
    whaileTokenAddress,
    timelockAddress
  );
  await governor.waitForDeployment();
  const governorAddress = await governor.getAddress();

  console.log("✅ WhaileGovernor deployed to:", governorAddress);

  // Setup roles
  console.log("\n🔐 Setting up roles...");
  
  const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
  const EXECUTOR_ROLE = await timelock.EXECUTOR_ROLE();
  const TIMELOCK_ADMIN_ROLE = await timelock.DEFAULT_ADMIN_ROLE();

  // Grant proposer role to Governor
  console.log("├─ Granting PROPOSER_ROLE to Governor...");
  await timelock.grantRole(PROPOSER_ROLE, governorAddress);
  
  // Grant executor role to everyone (0x0)
  console.log("├─ Granting EXECUTOR_ROLE to everyone...");
  await timelock.grantRole(EXECUTOR_ROLE, ethers.ZeroAddress);
  
  console.log("└─ Roles configured successfully");

  // Get governance parameters
  const votingDelay = await governor.votingDelay();
  const votingPeriod = await governor.votingPeriod();
  const proposalThreshold = await governor.proposalThreshold();
  const quorumNumerator = await governor.quorumNumerator();

  console.log("\n📊 Governance Parameters:");
  console.log(`├─ Voting Delay: ${votingDelay} blocks (~${Number(votingDelay) * 12 / 3600} hours)`);
  console.log(`├─ Voting Period: ${votingPeriod} blocks (~${Number(votingPeriod) * 12 / 86400} days)`);
  console.log(`├─ Proposal Threshold: ${ethers.formatEther(proposalThreshold)} WHAI`);
  console.log(`├─ Quorum: ${quorumNumerator}% of total supply`);
  console.log(`└─ Timelock Delay: ${minDelay} seconds (~${minDelay / 86400} day)`);

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("=".repeat(60));
  console.log(`Network: ${network.name} (Chain ID: ${network.chainId})`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`WhaileToken: ${whaileTokenAddress}`);
  console.log(`WhaileTimelock: ${timelockAddress}`);
  console.log(`WhaileGovernor: ${governorAddress}`);
  console.log("=".repeat(60));

  // Output for frontend configuration
  console.log("\n📝 Frontend Configuration (add to contractAddresses.ts):");
  console.log(JSON.stringify({
    timelock: timelockAddress,
    governor: governorAddress,
    votingDelay: votingDelay.toString(),
    votingPeriod: votingPeriod.toString(),
    proposalThreshold: proposalThreshold.toString(),
    quorumPercentage: quorumNumerator.toString()
  }, null, 2));

  // Verification commands
  if (network.chainId !== 31337n && network.chainId !== 1337n) {
    console.log("\n🔍 Verification Commands:");
    console.log(`npx hardhat verify --network ${network.name} ${timelockAddress} ${minDelay} "[]" "[]" "${deployer.address}"`);
    console.log(`npx hardhat verify --network ${network.name} ${governorAddress} "${whaileTokenAddress}" "${timelockAddress}"`);
  }

  // Important notes
  console.log("\n⚠️  IMPORTANT NEXT STEPS:");
  console.log("1. Transfer WhaileToken ownership to Timelock for full on-chain governance");
  console.log("2. Consider revoking TIMELOCK_ADMIN_ROLE from deployer and granting to Governor");
  console.log("3. Users must delegate their votes to participate in governance");
  console.log("4. Test governance flow on testnet before mainnet deployment");

  console.log("\n✅ Deployment completed successfully!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
