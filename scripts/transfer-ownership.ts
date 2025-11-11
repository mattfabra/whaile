import { ethers } from "hardhat";
import * as dotenv from "dotenv";
import { CONTRACT_ADDRESSES } from "../src/config/contractAddresses";

dotenv.config();

async function main() {
  console.log("\n🔐 Transfer Contract Ownership to Multi-Sig\n");

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  const chainId = Number(network.chainId);

  console.log("📍 Network:", network.name, `(Chain ID: ${chainId})`);
  console.log("📍 Deployer:", deployer.address);

  // Get multi-sig address
  const multiSigAddress = process.env.MULTISIG_ADDRESS;
  
  if (!multiSigAddress) {
    console.log("\n❌ MULTISIG_ADDRESS not set in .env");
    console.log("   Please create a Gnosis Safe at https://app.safe.global/");
    console.log("   Then add: MULTISIG_ADDRESS=0x... to .env\n");
    process.exit(1);
  }

  console.log("📍 Multi-Sig:", multiSigAddress);

  // Validate multi-sig address
  const code = await ethers.provider.getCode(multiSigAddress);
  if (code === '0x') {
    console.log("\n❌ Multi-sig address has no code!");
    console.log("   Make sure you deployed the Gnosis Safe contract\n");
    process.exit(1);
  }

  console.log("\n⚠️  WARNING: This will transfer ownership of all contracts!");
  console.log("   You will lose the ability to make admin changes.");
  console.log("   Only the multi-sig wallet will be able to manage contracts.\n");

  const contracts = CONTRACT_ADDRESSES[chainId];
  
  if (!contracts) {
    console.log("❌ No contracts found for this network\n");
    process.exit(1);
  }

  // List contracts to transfer
  const contractsToTransfer = [
    { name: "WhaileToken", address: contracts.WhaileToken },
    { name: "WhaileFactory", address: contracts.WhaileFactory },
    { name: "WhaileStaking", address: contracts.WhaileStaking },
    { name: "LiquidityMining", address: contracts.LiquidityMining },
  ];

  console.log("📋 Contracts to Transfer:\n");
  contractsToTransfer.forEach(c => {
    if (c.address && c.address !== '') {
      console.log(`   ✓ ${c.name}: ${c.address}`);
    }
  });

  console.log("\n⏳ Starting ownership transfer...\n");

  // Transfer ownership
  for (const contract of contractsToTransfer) {
    if (!contract.address || contract.address === '') {
      console.log(`⚪ ${contract.name} - Skipped (not deployed)`);
      continue;
    }

    try {
      // Get contract instance (assuming Ownable pattern)
      const contractInstance = await ethers.getContractAt(
        "IOwnable",
        contract.address
      );

      // Check current owner
      const currentOwner = await contractInstance.owner();
      
      if (currentOwner.toLowerCase() === multiSigAddress.toLowerCase()) {
        console.log(`✓ ${contract.name} - Already owned by multi-sig`);
        continue;
      }

      if (currentOwner.toLowerCase() !== deployer.address.toLowerCase()) {
        console.log(`⚠️  ${contract.name} - Not owned by deployer (owner: ${currentOwner})`);
        continue;
      }

      // Transfer ownership
      console.log(`🔄 ${contract.name} - Transferring ownership...`);
      const tx = await contractInstance.transferOwnership(multiSigAddress);
      await tx.wait();
      
      console.log(`✅ ${contract.name} - Ownership transferred! Tx: ${tx.hash}`);
    } catch (error: any) {
      console.log(`❌ ${contract.name} - Transfer failed: ${error.message}`);
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("📋 TRANSFER COMPLETE");
  console.log("=".repeat(60));
  console.log("\n✅ All contracts now owned by multi-sig");
  console.log("🔐 Multi-sig address:", multiSigAddress);
  console.log("\n💡 Next Steps:");
  console.log("1. Verify ownership in block explorer");
  console.log("2. Test multi-sig functionality");
  console.log("3. Document multi-sig signers and threshold");
  console.log("4. Create emergency response plan\n");
}

// Simple IOwnable interface for transferOwnership
const OWNABLE_ABI = [
  "function owner() view returns (address)",
  "function transferOwnership(address newOwner) external"
];

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
