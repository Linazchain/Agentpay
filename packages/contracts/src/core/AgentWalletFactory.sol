// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {Create2} from "@openzeppelin/contracts/utils/Create2.sol";
import {IEntryPoint} from "@account-abstraction/contracts/interfaces/IEntryPoint.sol";
import {AgentWallet} from "./AgentWallet.sol";
import {BasicSpendingPolicy} from "../policies/BasicSpendingPolicy.sol";
import {ISpendingPolicy} from "../policies/ISpendingPolicy.sol";

/// @title AgentWalletFactory
/// @notice Deterministic deployment of AgentWallet + SpendingPolicy pairs
contract AgentWalletFactory {

    IEntryPoint public immutable entryPoint;
    address public immutable feeReceiver;
    AgentWallet public immutable walletImplementation;

    event WalletDeployed(
        address indexed wallet,
        address indexed owner,
        address indexed agent,
        address policy
    );

    constructor(IEntryPoint _entryPoint, address _feeReceiver) {
        entryPoint = _entryPoint;
        feeReceiver = _feeReceiver;
        walletImplementation = new AgentWallet(_entryPoint, _feeReceiver);
    }

    struct DeployParams {
        address owner;
        address agent;
        uint256 maxSingleTx;
        uint256 dailyLimit;
        address[] allowedRecipients;
        address[] allowedTokens;
        uint256 salt;
    }

    function deploy(DeployParams calldata params) external returns (address wallet) {
        bytes32 salt = keccak256(abi.encode(params.owner, params.salt));

        bytes memory bytecode = abi.encodePacked(
            type(AgentWallet).creationCode,
            abi.encode(entryPoint, feeReceiver)
        );

        wallet = Create2.deploy(0, salt, bytecode);

        BasicSpendingPolicy policy = new BasicSpendingPolicy(
            params.owner,
            wallet,
            params.maxSingleTx,
            params.dailyLimit,
            params.allowedRecipients,
            params.allowedTokens
        );

        AgentWallet(payable(wallet)).initialize(
            params.owner,
            params.agent,
            ISpendingPolicy(address(policy))
        );

        emit WalletDeployed(wallet, params.owner, params.agent, address(policy));
    }

    function computeAddress(address owner, uint256 salt) external view returns (address) {
        bytes32 saltHash = keccak256(abi.encode(owner, salt));
        bytes memory bytecode = abi.encodePacked(
            type(AgentWallet).creationCode,
            abi.encode(entryPoint, feeReceiver)
        );
        return Create2.computeAddress(saltHash, keccak256(bytecode));
    }
}
