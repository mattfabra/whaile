import { expect } from "chai";
import { ethers } from "hardhat";
import { WhaileFactory, WhaileRouter, WhailePair, MockWETH, WhaileToken } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("WhaileRouter", function () {
  let factory: WhaileFactory;
  let router: WhaileRouter;
  let weth: MockWETH;
  let tokenA: WhaileToken;
  let tokenB: WhaileToken;
  let owner: SignerWithAddress;
  let user1: SignerWithAddress;

  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();

    // Deploy WETH
    const MockWETH = await ethers.getContractFactory("MockWETH");
    weth = await MockWETH.deploy();

    // Deploy Factory
    const WhaileFactory = await ethers.getContractFactory("WhaileFactory");
    factory = await WhaileFactory.deploy(owner.address);

    // Deploy Router
    const WhaileRouter = await ethers.getContractFactory("WhaileRouter");
    router = await WhaileRouter.deploy(await factory.getAddress(), await weth.getAddress());

    // Deploy test tokens
    const WhaileToken = await ethers.getContractFactory("WhaileToken");
    tokenA = await WhaileToken.deploy(owner.address);
    tokenB = await WhaileToken.deploy(owner.address);

    // Transfer tokens to user1
    await tokenA.transfer(user1.address, ethers.parseEther("1000"));
    await tokenB.transfer(user1.address, ethers.parseEther("1000"));
  });

  describe("Liquidity Management", function () {
    it("Should add liquidity correctly", async function () {
      const amountA = ethers.parseEther("100");
      const amountB = ethers.parseEther("100");

      // Approve router
      await tokenA.connect(user1).approve(await router.getAddress(), amountA);
      await tokenB.connect(user1).approve(await router.getAddress(), amountB);

      // Add liquidity
      const deadline = Math.floor(Date.now() / 1000) + 3600;
      await router.connect(user1).addLiquidity(
        await tokenA.getAddress(),
        await tokenB.getAddress(),
        amountA,
        amountB,
        0,
        0,
        user1.address,
        deadline
      );

      // Get pair address
      const pairAddress = await factory.getPair(await tokenA.getAddress(), await tokenB.getAddress());
      expect(pairAddress).to.not.equal(ethers.ZeroAddress);

      // Check LP balance
      const pair = await ethers.getContractAt("WhailePair", pairAddress);
      const lpBalance = await pair.balanceOf(user1.address);
      expect(lpBalance).to.be.gt(0);
    });

    it("Should remove liquidity correctly", async function () {
      const amountA = ethers.parseEther("100");
      const amountB = ethers.parseEther("100");

      // Approve and add liquidity
      await tokenA.connect(user1).approve(await router.getAddress(), amountA);
      await tokenB.connect(user1).approve(await router.getAddress(), amountB);

      const deadline = Math.floor(Date.now() / 1000) + 3600;
      await router.connect(user1).addLiquidity(
        await tokenA.getAddress(),
        await tokenB.getAddress(),
        amountA,
        amountB,
        0,
        0,
        user1.address,
        deadline
      );

      // Get pair and LP balance
      const pairAddress = await factory.getPair(await tokenA.getAddress(), await tokenB.getAddress());
      const pair = await ethers.getContractAt("WhailePair", pairAddress);
      const lpBalance = await pair.balanceOf(user1.address);

      // Approve router to spend LP tokens
      await pair.connect(user1).approve(await router.getAddress(), lpBalance);

      // Remove liquidity
      const balanceABefore = await tokenA.balanceOf(user1.address);
      const balanceBBefore = await tokenB.balanceOf(user1.address);

      await router.connect(user1).removeLiquidity(
        await tokenA.getAddress(),
        await tokenB.getAddress(),
        lpBalance,
        0,
        0,
        user1.address,
        deadline
      );

      // Check token balances increased
      const balanceAAfter = await tokenA.balanceOf(user1.address);
      const balanceBAfter = await tokenB.balanceOf(user1.address);

      expect(balanceAAfter).to.be.gt(balanceABefore);
      expect(balanceBAfter).to.be.gt(balanceBBefore);
    });
  });

  describe("Swaps", function () {
    beforeEach(async function () {
      // Add initial liquidity
      const amountA = ethers.parseEther("1000");
      const amountB = ethers.parseEther("1000");

      await tokenA.approve(await router.getAddress(), amountA);
      await tokenB.approve(await router.getAddress(), amountB);

      const deadline = Math.floor(Date.now() / 1000) + 3600;
      await router.addLiquidity(
        await tokenA.getAddress(),
        await tokenB.getAddress(),
        amountA,
        amountB,
        0,
        0,
        owner.address,
        deadline
      );
    });

    it("Should swap tokens correctly", async function () {
      const amountIn = ethers.parseEther("10");
      await tokenA.connect(user1).approve(await router.getAddress(), amountIn);

      const balanceBBefore = await tokenB.balanceOf(user1.address);

      const deadline = Math.floor(Date.now() / 1000) + 3600;
      const path = [await tokenA.getAddress(), await tokenB.getAddress()];

      await router.connect(user1).swapExactTokensForTokens(
        amountIn,
        0,
        path,
        user1.address,
        deadline
      );

      const balanceBAfter = await tokenB.balanceOf(user1.address);
      expect(balanceBAfter).to.be.gt(balanceBBefore);
    });

    it("Should calculate correct slippage", async function () {
      const amountIn = ethers.parseEther("10");
      const path = [await tokenA.getAddress(), await tokenB.getAddress()];
      
      const amounts = await router.getAmountsOut(amountIn, path);
      const expectedOut = amounts[1];

      // Calculate slippage (should be minimal for small trades)
      const actualSlippage = (amountIn - expectedOut) * 100n / amountIn;
      expect(actualSlippage).to.be.lt(5); // Less than 5% slippage
    });

    it("Should revert on expired deadline", async function () {
      const amountIn = ethers.parseEther("10");
      await tokenA.connect(user1).approve(await router.getAddress(), amountIn);

      const expiredDeadline = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
      const path = [await tokenA.getAddress(), await tokenB.getAddress()];

      await expect(
        router.connect(user1).swapExactTokensForTokens(
          amountIn,
          0,
          path,
          user1.address,
          expiredDeadline
        )
      ).to.be.revertedWith("WhaileRouter: EXPIRED");
    });
  });

  describe("Quote Functions", function () {
    it("Should calculate correct quote", async function () {
      const amountA = ethers.parseEther("100");
      const reserveA = ethers.parseEther("1000");
      const reserveB = ethers.parseEther("2000");

      const quote = await router.quote(amountA, reserveA, reserveB);
      expect(quote).to.equal(ethers.parseEther("200"));
    });

    it("Should calculate correct amount out", async function () {
      const amountIn = ethers.parseEther("10");
      const reserveIn = ethers.parseEther("1000");
      const reserveOut = ethers.parseEther("1000");

      const amountOut = await router.getAmountOut(amountIn, reserveIn, reserveOut);
      
      // With 0.3% fee, output should be slightly less than input
      expect(amountOut).to.be.lt(amountIn);
      expect(amountOut).to.be.gt(ethers.parseEther("9")); // Should be > 9 tokens
    });
  });
});
