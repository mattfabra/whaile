// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/governance/TimelockController.sol";

/**
 * @title WhaileTimelock
 * @notice Timelock controller for WhaileGovernor
 * @dev Adds a delay between proposal execution and actual execution
 */
contract WhaileTimelock is TimelockController {
    /**
     * @param minDelay Minimum delay in seconds before execution
     * @param proposers List of addresses that can propose (typically the Governor)
     * @param executors List of addresses that can execute (address(0) = anyone)
     * @param admin Admin address (can manage timelock, should be Governor or multisig)
     */
    constructor(
        uint256 minDelay,
        address[] memory proposers,
        address[] memory executors,
        address admin
    ) TimelockController(minDelay, proposers, executors, admin) {}
}
