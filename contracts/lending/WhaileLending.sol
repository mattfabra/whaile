// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title WhaileLending
 * @notice Lending & Borrowing contract for WhAiLe DEX.
 *         Lenders supply tokens to earn interest.
 *         Borrowers deposit collateral and borrow tokens (LTV 45%).
 * @dev Uses OpenZeppelin 5.x. Deploy via Remix with Solidity 0.8.20, 
 *      Optimization 200 runs, EVM Paris.
 *
 * Deployment order:
 *   1. Deploy WhaileToken (+ other ERC20s)
 *   2. Deploy WhaileLending(owner)
 *   3. Call addMarket() for each supported token
 *
 * Constructor args:
 *   - initialOwner: admin address
 */
contract WhaileLending is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant LTV_BPS = 4500;            // 45% LTV
    uint256 public constant LIQUIDATION_THRESHOLD = 8000; // 80% — liquidation if health < 1
    uint256 public constant LIQUIDATION_BONUS_BPS = 500;  // 5% bonus for liquidators
    uint256 public constant BPS = 10000;
    uint256 public constant INTEREST_RATE_BPS = 500;      // 5% annual base rate
    uint256 public constant SECONDS_PER_YEAR = 365 days;

    struct Market {
        bool isActive;
        uint256 totalSupplied;
        uint256 totalBorrowed;
        uint256 lastAccrualTimestamp;
        uint256 borrowIndex;     // scaled 1e18
        uint256 priceUSD;        // price in USD scaled 1e18 (set by owner/oracle)
    }

    struct SupplyPosition {
        uint256 amount;
    }

    struct BorrowPosition {
        uint256 principal;
        uint256 borrowIndex;  // index at time of borrow (for interest calc)
        address collateralToken;
        uint256 collateralAmount;
    }

    mapping(address => Market) public markets;
    address[] public marketTokens;

    // user => token => SupplyPosition
    mapping(address => mapping(address => SupplyPosition)) public supplyPositions;
    // user => borrow id => BorrowPosition
    mapping(address => BorrowPosition[]) public borrowPositions;

    // Events
    event MarketAdded(address indexed token, uint256 priceUSD);
    event PriceUpdated(address indexed token, uint256 newPrice);
    event Supplied(address indexed user, address indexed token, uint256 amount);
    event Withdrawn(address indexed user, address indexed token, uint256 amount);
    event Borrowed(address indexed user, address indexed borrowToken, uint256 amount, address indexed collateralToken, uint256 collateralAmount);
    event Repaid(address indexed user, uint256 borrowId, uint256 amount);
    event Liquidated(address indexed liquidator, address indexed borrower, uint256 borrowId);

    constructor(address initialOwner) Ownable(initialOwner) {}

    // ─── Admin ───────────────────────────────────────────

    /// @notice Add a supported market token with initial USD price.
    function addMarket(address _token, uint256 _priceUSD) external onlyOwner {
        require(!markets[_token].isActive, "Market exists");
        markets[_token] = Market({
            isActive: true,
            totalSupplied: 0,
            totalBorrowed: 0,
            lastAccrualTimestamp: block.timestamp,
            borrowIndex: 1e18,
            priceUSD: _priceUSD
        });
        marketTokens.push(_token);
        emit MarketAdded(_token, _priceUSD);
    }

    /// @notice Update price (simple oracle — replace with Chainlink in production).
    function setPrice(address _token, uint256 _priceUSD) external onlyOwner {
        require(markets[_token].isActive, "Market not active");
        markets[_token].priceUSD = _priceUSD;
        emit PriceUpdated(_token, _priceUSD);
    }

    // ─── Interest Accrual ────────────────────────────────

    function accrueInterest(address _token) public {
        Market storage market = markets[_token];
        if (block.timestamp <= market.lastAccrualTimestamp) return;

        if (market.totalBorrowed == 0) {
            market.lastAccrualTimestamp = block.timestamp;
            return;
        }

        uint256 elapsed = block.timestamp - market.lastAccrualTimestamp;
        uint256 interestFactor = (INTEREST_RATE_BPS * elapsed * 1e18) / (BPS * SECONDS_PER_YEAR);
        uint256 interestAccumulated = (market.totalBorrowed * interestFactor) / 1e18;

        market.totalBorrowed += interestAccumulated;
        market.borrowIndex += (market.borrowIndex * interestFactor) / 1e18;
        market.lastAccrualTimestamp = block.timestamp;
    }

    // ─── Lending (Supply) ────────────────────────────────

    /// @notice Supply tokens to earn interest.
    function supply(address _token, uint256 _amount) external nonReentrant {
        require(markets[_token].isActive, "Market not active");
        require(_amount > 0, "Amount must be > 0");

        accrueInterest(_token);

        IERC20(_token).safeTransferFrom(msg.sender, address(this), _amount);
        supplyPositions[msg.sender][_token].amount += _amount;
        markets[_token].totalSupplied += _amount;

        emit Supplied(msg.sender, _token, _amount);
    }

    /// @notice Withdraw supplied tokens.
    function withdraw(address _token, uint256 _amount) external nonReentrant {
        require(markets[_token].isActive, "Market not active");
        accrueInterest(_token);

        SupplyPosition storage pos = supplyPositions[msg.sender][_token];
        require(pos.amount >= _amount, "Insufficient supply balance");

        // Ensure enough liquidity
        uint256 available = markets[_token].totalSupplied - markets[_token].totalBorrowed;
        require(available >= _amount, "Insufficient liquidity");

        pos.amount -= _amount;
        markets[_token].totalSupplied -= _amount;
        IERC20(_token).safeTransfer(msg.sender, _amount);

        emit Withdrawn(msg.sender, _token, _amount);
    }

    // ─── Borrowing ───────────────────────────────────────

    /// @notice Borrow tokens by depositing collateral. LTV = 45%.
    function borrow(
        address _borrowToken,
        uint256 _borrowAmount,
        address _collateralToken,
        uint256 _collateralAmount
    ) external nonReentrant {
        require(markets[_borrowToken].isActive, "Borrow market not active");
        require(markets[_collateralToken].isActive, "Collateral market not active");
        require(_borrowToken != _collateralToken, "Same token");

        accrueInterest(_borrowToken);

        // Check LTV
        uint256 collateralValueUSD = (_collateralAmount * markets[_collateralToken].priceUSD) / 1e18;
        uint256 borrowValueUSD = (_borrowAmount * markets[_borrowToken].priceUSD) / 1e18;
        require(borrowValueUSD * BPS <= collateralValueUSD * LTV_BPS, "Exceeds LTV");

        // Check liquidity
        uint256 available = markets[_borrowToken].totalSupplied - markets[_borrowToken].totalBorrowed;
        require(available >= _borrowAmount, "Insufficient liquidity");

        // Take collateral
        IERC20(_collateralToken).safeTransferFrom(msg.sender, address(this), _collateralAmount);

        // Record borrow
        borrowPositions[msg.sender].push(BorrowPosition({
            principal: _borrowAmount,
            borrowIndex: markets[_borrowToken].borrowIndex,
            collateralToken: _collateralToken,
            collateralAmount: _collateralAmount
        }));

        markets[_borrowToken].totalBorrowed += _borrowAmount;

        // Send borrowed tokens
        IERC20(_borrowToken).safeTransfer(msg.sender, _borrowAmount);

        emit Borrowed(msg.sender, _borrowToken, _borrowAmount, _collateralToken, _collateralAmount);
    }

    /// @notice Repay a borrow position (full repayment).
    function repay(address _borrowToken, uint256 _borrowId) external nonReentrant {
        require(_borrowId < borrowPositions[msg.sender].length, "Invalid borrow ID");

        accrueInterest(_borrowToken);

        BorrowPosition storage pos = borrowPositions[msg.sender][_borrowId];
        require(pos.principal > 0, "Already repaid");

        // Calculate owed amount with interest
        uint256 currentIndex = markets[_borrowToken].borrowIndex;
        uint256 owed = (pos.principal * currentIndex) / pos.borrowIndex;

        // Repay
        IERC20(_borrowToken).safeTransferFrom(msg.sender, address(this), owed);
        markets[_borrowToken].totalBorrowed -= pos.principal;

        // Return collateral
        IERC20(pos.collateralToken).safeTransfer(msg.sender, pos.collateralAmount);

        // Clear position
        pos.principal = 0;
        pos.collateralAmount = 0;

        emit Repaid(msg.sender, _borrowId, owed);
    }

    /// @notice Liquidate an undercollateralized position.
    function liquidate(
        address _borrower,
        uint256 _borrowId,
        address _borrowToken
    ) external nonReentrant {
        require(_borrowId < borrowPositions[_borrower].length, "Invalid borrow ID");

        accrueInterest(_borrowToken);

        BorrowPosition storage pos = borrowPositions[_borrower][_borrowId];
        require(pos.principal > 0, "Already repaid");

        // Check health factor
        uint256 currentIndex = markets[_borrowToken].borrowIndex;
        uint256 owed = (pos.principal * currentIndex) / pos.borrowIndex;
        uint256 borrowValueUSD = (owed * markets[_borrowToken].priceUSD) / 1e18;
        uint256 collateralValueUSD = (pos.collateralAmount * markets[pos.collateralToken].priceUSD) / 1e18;

        // Health = collateral * liquidation_threshold / borrow
        uint256 healthNumerator = collateralValueUSD * LIQUIDATION_THRESHOLD;
        require(healthNumerator < borrowValueUSD * BPS, "Position is healthy");

        // Liquidator repays the debt
        IERC20(_borrowToken).safeTransferFrom(msg.sender, address(this), owed);
        markets[_borrowToken].totalBorrowed -= pos.principal;

        // Liquidator receives collateral + bonus
        uint256 bonus = (pos.collateralAmount * LIQUIDATION_BONUS_BPS) / BPS;
        uint256 liquidatorReward = pos.collateralAmount + bonus;

        // Cap at available collateral
        if (liquidatorReward > pos.collateralAmount) {
            liquidatorReward = pos.collateralAmount;
        }

        IERC20(pos.collateralToken).safeTransfer(msg.sender, liquidatorReward);

        // Clear
        pos.principal = 0;
        pos.collateralAmount = 0;

        emit Liquidated(msg.sender, _borrower, _borrowId);
    }

    // ─── View ────────────────────────────────────────────

    function getBorrowCount(address _user) external view returns (uint256) {
        return borrowPositions[_user].length;
    }

    function getMarketCount() external view returns (uint256) {
        return marketTokens.length;
    }
}
