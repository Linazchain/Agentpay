// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {BaseAccount} from "@account-abstraction/contracts/core/BaseAccount.sol";
import {IEntryPoint} from "@account-abstraction/contracts/interfaces/IEntryPoint.sol";
import {PackedUserOperation} from "@account-abstraction/contracts/interfaces/PackedUserOperation.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SIG_VALIDATION_FAILED, SIG_VALIDATION_SUCCESS} from "@account-abstraction/contracts/core/Helpers.sol";
import {ISpendingPolicy} from "../policies/ISpendingPolicy.sol";

/// @title AgentWallet
/// @notice ERC-4337 smart account for autonomous AI agents
contract AgentWallet is BaseAccount, ReentrancyGuard {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    address public agent;
    address public owner;
    ISpendingPolicy public spendingPolicy;
    IEntryPoint private immutable _entryPoint;
    address public immutable feeReceiver;

    uint256 public constant FEE_BPS = 50; // 0.5%

    bool private _initialized;

    event AgentPaid(
        address indexed token,
        address indexed recipient,
        uint256 amount,
        uint256 fee,
        bytes32 purposeHash
    );
    event PolicyUpdated(address indexed oldPolicy, address indexed newPolicy);
    event AgentUpdated(address indexed oldAgent, address indexed newAgent);

    error NotOwnerOrAgent();
    error NotOwner();
    error PolicyDenied(string reason);
    error AlreadyInitialized();
    error ZeroAddress();

    constructor(IEntryPoint entryPointAddr, address _feeReceiver) {
        _entryPoint = entryPointAddr;
        feeReceiver = _feeReceiver;
    }

    function initialize(
        address _owner,
        address _agent,
        ISpendingPolicy _policy
    ) external {
        if (_initialized) revert AlreadyInitialized();
        if (_owner == address(0) || _agent == address(0)) revert ZeroAddress();
        _initialized = true;
        owner = _owner;
        agent = _agent;
        spendingPolicy = _policy;
    }

    function entryPoint() public view override returns (IEntryPoint) {
        return _entryPoint;
    }

    function _validateSignature(
        PackedUserOperation calldata userOp,
        bytes32 userOpHash
    ) internal view override returns (uint256 validationData) {
        bytes32 hash = userOpHash.toEthSignedMessageHash();
        address signer = hash.recover(userOp.signature);
        if (signer != owner && signer != agent) {
            return SIG_VALIDATION_FAILED;
        }
        return SIG_VALIDATION_SUCCESS;
    }

    /// @notice Execute a payment — enforces spending policy
    function pay(
        address token,
        address recipient,
        uint256 amount,
        string calldata purpose
    ) external nonReentrant {
        if (msg.sender != agent && msg.sender != owner) revert NotOwnerOrAgent();

        bytes32 purposeHash = keccak256(bytes(purpose));

        ISpendingPolicy.SpendRequest memory request = ISpendingPolicy.SpendRequest({
            token: token,
            recipient: recipient,
            amount: amount,
            purposeHash: purposeHash
        });

        (bool allowed, string memory reason) = spendingPolicy.canSpend(request);
        if (!allowed) revert PolicyDenied(reason);

        // CEI pattern: record state before external calls
        spendingPolicy.recordSpend(request);

        uint256 fee = (amount * FEE_BPS) / 10000;
        uint256 netAmount = amount - fee;

        IERC20(token).transfer(recipient, netAmount);
        if (fee > 0) IERC20(token).transfer(feeReceiver, fee);

        emit AgentPaid(token, recipient, netAmount, fee, purposeHash);
    }

    /// @notice Execute arbitrary calldata — owner only
    function execute(address target, uint256 value, bytes calldata data) external {
        if (msg.sender != owner && msg.sender != address(entryPoint())) revert NotOwner();
        (bool success, bytes memory result) = target.call{value: value}(data);
        if (!success) {
            assembly { revert(add(result, 32), mload(result)) }
        }
    }

    function updatePolicy(ISpendingPolicy newPolicy) external {
        if (msg.sender != owner) revert NotOwner();
        emit PolicyUpdated(address(spendingPolicy), address(newPolicy));
        spendingPolicy = newPolicy;
    }

    function updateAgent(address newAgent) external {
        if (msg.sender != owner) revert NotOwner();
        if (newAgent == address(0)) revert ZeroAddress();
        emit AgentUpdated(agent, newAgent);
        agent = newAgent;
    }

    function depositToEntryPoint() external payable {
        entryPoint().depositTo{value: msg.value}(address(this));
    }

    receive() external payable {}
}
