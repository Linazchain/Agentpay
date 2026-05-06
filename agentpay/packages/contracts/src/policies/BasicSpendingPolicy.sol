// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {ISpendingPolicy} from "./ISpendingPolicy.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract BasicSpendingPolicy is ISpendingPolicy, Ownable {
    uint256 public maxSingleTx;
    uint256 public dailyLimit;
    uint256 public spentInWindow;
    uint256 public windowStart;
    mapping(address => bool) public allowedRecipients;
    mapping(address => bool) public allowedTokens;
    address public immutable agentWallet;

    event PolicyUpdated(uint256 maxSingleTx, uint256 dailyLimit);
    event SpendRecorded(address token, address recipient, uint256 amount);

    error RecipientNotAllowed(address recipient);
    error TokenNotAllowed(address token);
    error ExceedsMaxSingleTx(uint256 requested, uint256 max);
    error ExceedsDailyLimit(uint256 requested, uint256 remaining);
    error CallerNotAgentWallet();

    constructor(
        address _owner,
        address _agentWallet,
        uint256 _maxSingleTx,
        uint256 _dailyLimit,
        address[] memory _allowedRecipients,
        address[] memory _allowedTokens
    ) Ownable(_owner) {
        agentWallet = _agentWallet;
        maxSingleTx = _maxSingleTx;
        dailyLimit = _dailyLimit;
        windowStart = block.timestamp;

        for (uint i = 0; i < _allowedRecipients.length; i++) {
            allowedRecipients[_allowedRecipients[i]] = true;
        }
        for (uint i = 0; i < _allowedTokens.length; i++) {
            allowedTokens[_allowedTokens[i]] = true;
        }
    }

    modifier onlyAgentWallet() {
        if (msg.sender != agentWallet) revert CallerNotAgentWallet();
        _;
    }

    function canSpend(SpendRequest calldata request) external view override returns (bool allowed, string memory reason) {
        if (!allowedTokens[request.token]) return (false, "Token not allowed");
        if (!allowedRecipients[request.recipient]) return (false, "Recipient not allowed");
        if (request.amount > maxSingleTx) return (false, "Exceeds max single tx");
        uint256 windowSpend = _currentWindowSpend();
        if (windowSpend + request.amount > dailyLimit) return (false, "Exceeds daily limit");
        return (true, "");
    }

    function recordSpend(SpendRequest calldata request) external override onlyAgentWallet {
        _refreshWindow();
        spentInWindow += request.amount;
        emit SpendRecorded(request.token, request.recipient, request.amount);
    }

    function setLimits(uint256 _maxSingleTx, uint256 _dailyLimit) external onlyOwner {
        maxSingleTx = _maxSingleTx;
        dailyLimit = _dailyLimit;
        emit PolicyUpdated(_maxSingleTx, _dailyLimit);
    }

    function allowRecipient(address recipient) external onlyOwner {
        allowedRecipients[recipient] = true;
    }

    function revokeRecipient(address recipient) external onlyOwner {
        allowedRecipients[recipient] = false;
    }

    function allowToken(address token) external onlyOwner {
        allowedTokens[token] = true;
    }

    function _refreshWindow() internal {
        if (block.timestamp >= windowStart + 24 hours) {
            spentInWindow = 0;
            windowStart = block.timestamp;
        }
    }

    function _currentWindowSpend() internal view returns (uint256) {
        if (block.timestamp >= windowStart + 24 hours) return 0;
        return spentInWindow;
    }

    function remainingDailyLimit() external view returns (uint256) {
        uint256 spent = _currentWindowSpend();
        if (spent >= dailyLimit) return 0;
        return dailyLimit - spent;
    }
}
