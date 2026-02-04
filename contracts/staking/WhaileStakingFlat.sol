// SPDX-License-Identifier: MIT
// Flattened WhaileStaking Contract for Remix IDE Deployment
// Deploy Parameters:
//   - _whaileToken: 0x814cba55bcC89E95505fbC81E6a3F417135051D2
//   - initialOwner: (your deployer address)
//   - _rewardPerSecond: 100000000000000000 (0.1 WHAI/second)

pragma solidity ^0.8.20;

// ============================================================================
// OpenZeppelin Contracts v5.0.0 - Context
// ============================================================================

abstract contract Context {
    function _msgSender() internal view virtual returns (address) {
        return msg.sender;
    }

    function _msgData() internal view virtual returns (bytes calldata) {
        return msg.data;
    }

    function _contextSuffixLength() internal view virtual returns (uint256) {
        return 0;
    }
}

// ============================================================================
// OpenZeppelin Contracts v5.0.0 - IERC20
// ============================================================================

interface IERC20 {
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 value) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
}

// ============================================================================
// OpenZeppelin Contracts v5.0.0 - IERC20Permit
// ============================================================================

interface IERC20Permit {
    function permit(
        address owner,
        address spender,
        uint256 value,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external;
    function nonces(address owner) external view returns (uint256);
    function DOMAIN_SEPARATOR() external view returns (bytes32);
}

// ============================================================================
// OpenZeppelin Contracts v5.0.0 - Address
// ============================================================================

library Address {
    error AddressInsufficientBalance(address account);
    error AddressEmptyCode(address target);
    error FailedInnerCall();

    function sendValue(address payable recipient, uint256 amount) internal {
        if (address(this).balance < amount) {
            revert AddressInsufficientBalance(address(this));
        }

        (bool success, ) = recipient.call{value: amount}("");
        if (!success) {
            revert FailedInnerCall();
        }
    }

    function functionCall(address target, bytes memory data) internal returns (bytes memory) {
        return functionCallWithValue(target, data, 0);
    }

    function functionCallWithValue(address target, bytes memory data, uint256 value) internal returns (bytes memory) {
        if (address(this).balance < value) {
            revert AddressInsufficientBalance(address(this));
        }
        (bool success, bytes memory returndata) = target.call{value: value}(data);
        return verifyCallResultFromTarget(target, success, returndata);
    }

    function functionStaticCall(address target, bytes memory data) internal view returns (bytes memory) {
        (bool success, bytes memory returndata) = target.staticcall(data);
        return verifyCallResultFromTarget(target, success, returndata);
    }

    function functionDelegateCall(address target, bytes memory data) internal returns (bytes memory) {
        (bool success, bytes memory returndata) = target.delegatecall(data);
        return verifyCallResultFromTarget(target, success, returndata);
    }

    function verifyCallResultFromTarget(
        address target,
        bool success,
        bytes memory returndata
    ) internal view returns (bytes memory) {
        if (!success) {
            _revert(returndata);
        } else {
            if (returndata.length == 0 && target.code.length == 0) {
                revert AddressEmptyCode(target);
            }
            return returndata;
        }
    }

    function verifyCallResult(bool success, bytes memory returndata) internal pure returns (bytes memory) {
        if (!success) {
            _revert(returndata);
        } else {
            return returndata;
        }
    }

    function _revert(bytes memory returndata) private pure {
        if (returndata.length > 0) {
            assembly {
                let returndata_size := mload(returndata)
                revert(add(32, returndata), returndata_size)
            }
        } else {
            revert FailedInnerCall();
        }
    }
}

// ============================================================================
// OpenZeppelin Contracts v5.0.0 - SafeERC20
// ============================================================================

library SafeERC20 {
    using Address for address;

    error SafeERC20FailedOperation(address token);
    error SafeERC20FailedDecreaseAllowance(address spender, uint256 currentAllowance, uint256 requestedDecrease);

    function safeTransfer(IERC20 token, address to, uint256 value) internal {
        _callOptionalReturn(token, abi.encodeCall(token.transfer, (to, value)));
    }

    function safeTransferFrom(IERC20 token, address from, address to, uint256 value) internal {
        _callOptionalReturn(token, abi.encodeCall(token.transferFrom, (from, to, value)));
    }

    function safeApprove(IERC20 token, address spender, uint256 value) internal {
        if (value != 0 && token.allowance(address(this), spender) != 0) {
            _callOptionalReturn(token, abi.encodeCall(token.approve, (spender, 0)));
        }
        _callOptionalReturn(token, abi.encodeCall(token.approve, (spender, value)));
    }

    function safeIncreaseAllowance(IERC20 token, address spender, uint256 value) internal {
        uint256 oldAllowance = token.allowance(address(this), spender);
        forceApprove(token, spender, oldAllowance + value);
    }

    function safeDecreaseAllowance(IERC20 token, address spender, uint256 requestedDecrease) internal {
        unchecked {
            uint256 currentAllowance = token.allowance(address(this), spender);
            if (currentAllowance < requestedDecrease) {
                revert SafeERC20FailedDecreaseAllowance(spender, currentAllowance, requestedDecrease);
            }
            forceApprove(token, spender, currentAllowance - requestedDecrease);
        }
    }

    function forceApprove(IERC20 token, address spender, uint256 value) internal {
        bytes memory approvalCall = abi.encodeCall(token.approve, (spender, value));

        if (!_callOptionalReturnBool(token, approvalCall)) {
            _callOptionalReturn(token, abi.encodeCall(token.approve, (spender, 0)));
            _callOptionalReturn(token, approvalCall);
        }
    }

    function _callOptionalReturn(IERC20 token, bytes memory data) private {
        bytes memory returndata = address(token).functionCall(data);
        if (returndata.length != 0 && !abi.decode(returndata, (bool))) {
            revert SafeERC20FailedOperation(address(token));
        }
    }

    function _callOptionalReturnBool(IERC20 token, bytes memory data) private returns (bool) {
        (bool success, bytes memory returndata) = address(token).call(data);
        return success && (returndata.length == 0 || abi.decode(returndata, (bool))) && address(token).code.length > 0;
    }
}

// ============================================================================
// OpenZeppelin Contracts v5.0.0 - Ownable
// ============================================================================

abstract contract Ownable is Context {
    address private _owner;

    error OwnableUnauthorizedAccount(address account);
    error OwnableInvalidOwner(address owner);

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    constructor(address initialOwner) {
        if (initialOwner == address(0)) {
            revert OwnableInvalidOwner(address(0));
        }
        _transferOwnership(initialOwner);
    }

    modifier onlyOwner() {
        _checkOwner();
        _;
    }

    function owner() public view virtual returns (address) {
        return _owner;
    }

    function _checkOwner() internal view virtual {
        if (owner() != _msgSender()) {
            revert OwnableUnauthorizedAccount(_msgSender());
        }
    }

    function renounceOwnership() public virtual onlyOwner {
        _transferOwnership(address(0));
    }

    function transferOwnership(address newOwner) public virtual onlyOwner {
        if (newOwner == address(0)) {
            revert OwnableInvalidOwner(address(0));
        }
        _transferOwnership(newOwner);
    }

    function _transferOwnership(address newOwner) internal virtual {
        address oldOwner = _owner;
        _owner = newOwner;
        emit OwnershipTransferred(oldOwner, newOwner);
    }
}

// ============================================================================
// OpenZeppelin Contracts v5.0.0 - ReentrancyGuard
// ============================================================================

abstract contract ReentrancyGuard {
    uint256 private constant NOT_ENTERED = 1;
    uint256 private constant ENTERED = 2;

    uint256 private _status;

    error ReentrancyGuardReentrantCall();

    constructor() {
        _status = NOT_ENTERED;
    }

    modifier nonReentrant() {
        _nonReentrantBefore();
        _;
        _nonReentrantAfter();
    }

    function _nonReentrantBefore() private {
        if (_status == ENTERED) {
            revert ReentrancyGuardReentrantCall();
        }
        _status = ENTERED;
    }

    function _nonReentrantAfter() private {
        _status = NOT_ENTERED;
    }

    function _reentrancyGuardEntered() internal view returns (bool) {
        return _status == ENTERED;
    }
}

// ============================================================================
// WhaileStaking Contract
// ============================================================================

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
