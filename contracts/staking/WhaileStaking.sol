// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract WhaileStaking is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable whaileToken;
    
    struct StakePosition {
        uint256 amount;
        uint256 stakedAt;
        uint256 lockPeriod; // in seconds
        uint256 unlockAt;
        uint256 rewardDebt;
        uint256 accumulatedRewards;
        uint256 multiplier; // 100 = 1.0x, 150 = 1.5x, 200 = 2.0x
    }
    
    struct LockPeriodConfig {
        uint256 duration; // in seconds
        uint256 multiplier; // 100 = 1.0x
        uint256 baseAPY; // in basis points (10000 = 100%)
    }
    
    mapping(address => StakePosition[]) public userStakes;
    mapping(uint256 => LockPeriodConfig) public lockPeriods;
    
    uint256 public totalStaked;
    uint256 public rewardPerSecond;
    uint256 public accRewardPerShare;
    uint256 public lastRewardTime;
    uint256 public totalRewardsDistributed;
    
    uint256 private constant PRECISION = 1e18;
    
    event Staked(address indexed user, uint256 positionId, uint256 amount, uint256 lockPeriod, uint256 multiplier);
    event Unstaked(address indexed user, uint256 positionId, uint256 amount, uint256 rewards);
    event RewardsClaimed(address indexed user, uint256 positionId, uint256 amount);
    event LockPeriodAdded(uint256 indexed periodId, uint256 duration, uint256 multiplier, uint256 baseAPY);
    event RewardPerSecondUpdated(uint256 newRewardPerSecond);
    event EmergencyWithdraw(address indexed user, uint256 positionId, uint256 amount);
    
    constructor(
        address _whaileToken,
        address initialOwner,
        uint256 _rewardPerSecond
    ) Ownable(initialOwner) {
        require(_whaileToken != address(0), "Invalid token address");
        whaileToken = IERC20(_whaileToken);
        rewardPerSecond = _rewardPerSecond;
        lastRewardTime = block.timestamp;
        
        // Initialize default lock periods
        // 30 days - 1.1x multiplier - 10% APY
        lockPeriods[0] = LockPeriodConfig(30 days, 110, 1000);
        // 90 days - 1.25x multiplier - 15% APY
        lockPeriods[1] = LockPeriodConfig(90 days, 125, 1500);
        // 180 days - 1.5x multiplier - 25% APY
        lockPeriods[2] = LockPeriodConfig(180 days, 150, 2500);
        // 365 days - 2.0x multiplier - 40% APY
        lockPeriods[3] = LockPeriodConfig(365 days, 200, 4000);
    }
    
    function updatePool() public {
        if (block.timestamp <= lastRewardTime) {
            return;
        }
        
        if (totalStaked == 0) {
            lastRewardTime = block.timestamp;
            return;
        }
        
        uint256 timeElapsed = block.timestamp - lastRewardTime;
        uint256 reward = timeElapsed * rewardPerSecond;
        accRewardPerShare += (reward * PRECISION) / totalStaked;
        lastRewardTime = block.timestamp;
    }
    
    function stake(uint256 amount, uint256 lockPeriodId) external nonReentrant {
        require(amount > 0, "Cannot stake 0");
        require(lockPeriodId < 4, "Invalid lock period");
        
        updatePool();
        
        LockPeriodConfig memory lockConfig = lockPeriods[lockPeriodId];
        
        StakePosition memory newPosition = StakePosition({
            amount: amount,
            stakedAt: block.timestamp,
            lockPeriod: lockConfig.duration,
            unlockAt: block.timestamp + lockConfig.duration,
            rewardDebt: (amount * accRewardPerShare) / PRECISION,
            accumulatedRewards: 0,
            multiplier: lockConfig.multiplier
        });
        
        userStakes[msg.sender].push(newPosition);
        totalStaked += amount;
        
        whaileToken.safeTransferFrom(msg.sender, address(this), amount);
        
        emit Staked(msg.sender, userStakes[msg.sender].length - 1, amount, lockConfig.duration, lockConfig.multiplier);
    }
    
    function unstake(uint256 positionId) external nonReentrant {
        require(positionId < userStakes[msg.sender].length, "Invalid position");
        
        StakePosition storage position = userStakes[msg.sender][positionId];
        require(position.amount > 0, "Position already withdrawn");
        require(block.timestamp >= position.unlockAt, "Still locked");
        
        updatePool();
        
        uint256 pending = _calculatePendingRewards(position);
        uint256 totalReward = position.accumulatedRewards + pending;
        uint256 amount = position.amount;
        
        totalStaked -= amount;
        position.amount = 0;
        position.accumulatedRewards = 0;
        
        if (totalReward > 0) {
            totalRewardsDistributed += totalReward;
            whaileToken.safeTransfer(msg.sender, totalReward);
        }
        
        whaileToken.safeTransfer(msg.sender, amount);
        
        emit Unstaked(msg.sender, positionId, amount, totalReward);
    }
    
    function claimRewards(uint256 positionId) external nonReentrant {
        require(positionId < userStakes[msg.sender].length, "Invalid position");
        
        StakePosition storage position = userStakes[msg.sender][positionId];
        require(position.amount > 0, "No active stake");
        
        updatePool();
        
        uint256 pending = _calculatePendingRewards(position);
        uint256 totalReward = position.accumulatedRewards + pending;
        
        require(totalReward > 0, "No rewards to claim");
        
        position.accumulatedRewards = 0;
        position.rewardDebt = (position.amount * accRewardPerShare) / PRECISION;
        
        totalRewardsDistributed += totalReward;
        whaileToken.safeTransfer(msg.sender, totalReward);
        
        emit RewardsClaimed(msg.sender, positionId, totalReward);
    }
    
    function emergencyWithdraw(uint256 positionId) external nonReentrant {
        require(positionId < userStakes[msg.sender].length, "Invalid position");
        
        StakePosition storage position = userStakes[msg.sender][positionId];
        uint256 amount = position.amount;
        require(amount > 0, "Position already withdrawn");
        
        totalStaked -= amount;
        position.amount = 0;
        position.accumulatedRewards = 0;
        
        // 10% penalty for emergency withdrawal before unlock
        uint256 penalty = 0;
        if (block.timestamp < position.unlockAt) {
            penalty = (amount * 10) / 100;
            amount -= penalty;
        }
        
        whaileToken.safeTransfer(msg.sender, amount);
        
        emit EmergencyWithdraw(msg.sender, positionId, amount);
    }
    
    function _calculatePendingRewards(StakePosition memory position) private view returns (uint256) {
        uint256 accPerShare = accRewardPerShare;
        
        if (block.timestamp > lastRewardTime && totalStaked > 0) {
            uint256 timeElapsed = block.timestamp - lastRewardTime;
            uint256 reward = timeElapsed * rewardPerSecond;
            accPerShare += (reward * PRECISION) / totalStaked;
        }
        
        uint256 baseReward = ((position.amount * accPerShare) / PRECISION) - position.rewardDebt;
        return (baseReward * position.multiplier) / 100;
    }
    
    function getPendingRewards(address user, uint256 positionId) external view returns (uint256) {
        if (positionId >= userStakes[user].length) {
            return 0;
        }
        
        StakePosition memory position = userStakes[user][positionId];
        if (position.amount == 0) {
            return 0;
        }
        
        return position.accumulatedRewards + _calculatePendingRewards(position);
    }
    
    function getUserStakeCount(address user) external view returns (uint256) {
        return userStakes[user].length;
    }
    
    function getUserStake(address user, uint256 positionId) external view returns (
        uint256 amount,
        uint256 stakedAt,
        uint256 unlockAt,
        uint256 pendingRewards,
        uint256 multiplier
    ) {
        require(positionId < userStakes[user].length, "Invalid position");
        StakePosition memory position = userStakes[user][positionId];
        
        return (
            position.amount,
            position.stakedAt,
            position.unlockAt,
            position.accumulatedRewards + _calculatePendingRewards(position),
            position.multiplier
        );
    }
    
    function addLockPeriod(uint256 periodId, uint256 duration, uint256 multiplier, uint256 baseAPY) external onlyOwner {
        require(multiplier >= 100, "Multiplier must be >= 1.0x");
        lockPeriods[periodId] = LockPeriodConfig(duration, multiplier, baseAPY);
        emit LockPeriodAdded(periodId, duration, multiplier, baseAPY);
    }
    
    function setRewardPerSecond(uint256 _rewardPerSecond) external onlyOwner {
        updatePool();
        rewardPerSecond = _rewardPerSecond;
        emit RewardPerSecondUpdated(_rewardPerSecond);
    }
    
    function emergencyRewardWithdraw(uint256 amount) external onlyOwner {
        whaileToken.safeTransfer(owner(), amount);
    }
}
