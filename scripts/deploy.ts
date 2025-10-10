import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());
  
  // 1. Deploy Whaile Token (Governance)
  console.log("\n1. Deploying WhaileToken...");
  const WhaileToken = await ethers.getContractFactory("WhaileToken");
  const whaileToken = await WhaileToken.deploy(deployer.address);
  await whaileToken.waitForDeployment();
  const whaileTokenAddress = await whaileToken.getAddress();
  console.log("WhaileToken deployed to:", whaileTokenAddress);
  
  // 2. Deploy Factory
  console.log("\n2. Deploying WhaileFactory...");
  const WhaileFactory = await ethers.getContractFactory("WhaileFactory");
  const factory = await WhaileFactory.deploy(deployer.address);
  await factory.waitForDeployment();
  const factoryAddress = await factory.getAddress();
  console.log("WhaileFactory deployed to:", factoryAddress);
  
  // 3. Get or Deploy WETH (for testnet, use a mock WETH)
  // For mainnet, use the official WETH address
  const network = await ethers.provider.getNetwork();
  let wethAddress: string;
  
  if (network.chainId === 1n) {
    // Ethereum Mainnet
    wethAddress = "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2";
  } else if (network.chainId === 11155111n) {
    // Sepolia
    wethAddress = "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14";
  } else if (network.chainId === 56n) {
    // BSC Mainnet
    wethAddress = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c"; // WBNB
  } else if (network.chainId === 97n) {
    // BSC Testnet
    wethAddress = "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd"; // WBNB Testnet
  } else if (network.chainId === 137n) {
    // Polygon
    wethAddress = "0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270"; // WMATIC
  } else {
    // Deploy a mock WETH for local testing
    console.log("\n3. Deploying Mock WETH...");
    const MockWETH = await ethers.getContractFactory("contracts/mocks/MockWETH.sol:MockWETH");
    const weth = await MockWETH.deploy();
    await weth.waitForDeployment();
    wethAddress = await weth.getAddress();
    console.log("Mock WETH deployed to:", wethAddress);
  }
  
  console.log("Using WETH at:", wethAddress);
  
  // 4. Deploy Router
  console.log("\n4. Deploying WhaileRouter...");
  const WhaileRouter = await ethers.getContractFactory("WhaileRouter");
  const router = await WhaileRouter.deploy(factoryAddress, wethAddress);
  await router.waitForDeployment();
  const routerAddress = await router.getAddress();
  console.log("WhaileRouter deployed to:", routerAddress);
  
  // 5. Deploy Liquidity Mining
  console.log("\n5. Deploying LiquidityMining...");
  const rewardPerBlock = ethers.parseEther("10"); // 10 WHAI per block
  const startBlock = await ethers.provider.getBlockNumber();
  
  const LiquidityMining = await ethers.getContractFactory("LiquidityMining");
  const liquidityMining = await LiquidityMining.deploy(
    whaileTokenAddress,
    rewardPerBlock,
    startBlock,
    deployer.address
  );
  await liquidityMining.waitForDeployment();
  const liquidityMiningAddress = await liquidityMining.getAddress();
  console.log("LiquidityMining deployed to:", liquidityMiningAddress);
  
  // 6. Transfer tokens to LiquidityMining contract for rewards
  console.log("\n6. Transferring tokens to LiquidityMining...");
  const rewardAmount = ethers.parseEther("100000000"); // 100M WHAI for rewards
  await whaileToken.transfer(liquidityMiningAddress, rewardAmount);
  console.log("Transferred", ethers.formatEther(rewardAmount), "WHAI to LiquidityMining");
  
  // Summary
  console.log("\n========== DEPLOYMENT SUMMARY ==========");
  console.log("Network:", network.name, "(Chain ID:", network.chainId.toString(), ")");
  console.log("Deployer:", deployer.address);
  console.log("\nContract Addresses:");
  console.log("-------------------");
  console.log("WhaileToken:", whaileTokenAddress);
  console.log("WhaileFactory:", factoryAddress);
  console.log("WhaileRouter:", routerAddress);
  console.log("WETH:", wethAddress);
  console.log("LiquidityMining:", liquidityMiningAddress);
  console.log("\n========================================");
  
  // Save deployment info
  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId.toString(),
    deployer: deployer.address,
    contracts: {
      WhaileToken: whaileTokenAddress,
      WhaileFactory: factoryAddress,
      WhaileRouter: routerAddress,
      WETH: wethAddress,
      LiquidityMining: liquidityMiningAddress
    },
    timestamp: new Date().toISOString()
  };
  
  console.log("\nSave this configuration to your frontend:");
  console.log(JSON.stringify(deploymentInfo, null, 2));
  
  // Verification commands
  console.log("\n========== VERIFICATION COMMANDS ==========");
  console.log(`npx hardhat verify --network ${network.name} ${whaileTokenAddress} "${deployer.address}"`);
  console.log(`npx hardhat verify --network ${network.name} ${factoryAddress} "${deployer.address}"`);
  console.log(`npx hardhat verify --network ${network.name} ${routerAddress} "${factoryAddress}" "${wethAddress}"`);
  console.log(`npx hardhat verify --network ${network.name} ${liquidityMiningAddress} "${whaileTokenAddress}" "${rewardPerBlock}" "${startBlock}" "${deployer.address}"`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
