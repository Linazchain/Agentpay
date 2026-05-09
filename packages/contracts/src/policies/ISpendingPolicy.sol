// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

interface ISpendingPolicy {
    struct SpendRequest {
        address token;
        address recipient;
        uint256 amount;
        bytes32 purposeHash;
    }

    function canSpend(SpendRequest calldata request)
        external
        view
        returns (bool allowed, string memory reason);

    function recordSpend(SpendRequest calldata request) external;

}
