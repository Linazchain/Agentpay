// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {AgentWalletFactory} from "../src/core/AgentWalletFactory.sol";
import {AgentWallet} from "../src/core/AgentWallet.sol";
import {BasicSpendingPolicy} from "../src/policies/BasicSpendingPolicy.sol";
import {IEntryPoint} from "@account-abstraction/contracts/interfaces/IEntryPoint.sol";
import {MockERC20} from "./mocks/MockERC20.sol";

contract IntegrationTest is Test {
    AgentWalletFactory factory;
    MockERC20 usdc;

    address entryPoint = makeAddr("entryPoint");
    address feeReceiver = makeAddr("feeReceiver");
    address owner = makeAddr("owner");
    address agent = makeAddr("agent");
    address recipient = makeAddr("recipient");

    function setUp() public {
        factory = new AgentWalletFactory(IEntryPoint(entryPoint), feeReceiver);
        usdc = new MockERC20("USDC", "USDC", 6);
    }

    function _deployWallet() internal returns (AgentWallet) {
        address[] memory recipients = new address[](1);
        recipients[0] = recipient;
        address[] memory tokens = new address[](1);
        tokens[0] = address(usdc);

        AgentWalletFactory.DeployParams memory params = AgentWalletFactory.DeployParams({
            owner: owner,
            agent: agent,
            maxSingleTx: 100e6,
            dailyLimit: 500e6,
            allowedRecipients: recipients,
            allowedTokens: tokens,
            salt: 0
        });

        address walletAddr = factory.deploy(params);
        return AgentWallet(payable(walletAddr));
    }

    function test_FullDeployAndPay() public {
        AgentWallet wallet = _deployWallet();

        // Fund wallet
        usdc.mint(address(wallet), 200e6);

        // Agent pays
        vm.prank(agent);
        wallet.pay(address(usdc), recipient, 50e6, "integration test");

        uint256 fee = (50e6 * 50) / 10000;
        assertEq(usdc.balanceOf(recipient), 50e6 - fee);
        assertEq(usdc.balanceOf(feeReceiver), fee);
    }

    function test_CounterfactualAddress() public {
        address predicted = factory.computeAddress(owner, 0);
        AgentWallet wallet = _deployWallet();
        assertEq(predicted, address(wallet));
    }

    function test_DifferentSaltsDifferentAddresses() public view {
        address addr1 = factory.computeAddress(owner, 0);
        address addr2 = factory.computeAddress(owner, 1);
        assertNotEq(addr1, addr2);
    }

    function test_DailyLimitEnforcedAcrossMultiplePays() public {
        AgentWallet wallet = _deployWallet();
        usdc.mint(address(wallet), 1000e6);

        // Pay up to daily limit
        vm.startPrank(agent);
        wallet.pay(address(usdc), recipient, 100e6, "pay 1");
        wallet.pay(address(usdc), recipient, 100e6, "pay 2");
        wallet.pay(address(usdc), recipient, 100e6, "pay 3");
        wallet.pay(address(usdc), recipient, 100e6, "pay 4");
        wallet.pay(address(usdc), recipient, 100e6, "pay 5");

        // 6th should fail — daily limit hit
        vm.expectRevert();
        wallet.pay(address(usdc), recipient, 100e6, "pay 6");
        vm.stopPrank();
    }

    function test_PolicyUpdateTakesEffect() public {
        AgentWallet wallet = _deployWallet();
        usdc.mint(address(wallet), 1000e6);

        // Deploy new policy with higher limit
        address[] memory recipients = new address[](1);
        recipients[0] = recipient;
        address[] memory tokens = new address[](1);
        tokens[0] = address(usdc);

        BasicSpendingPolicy newPolicy = new BasicSpendingPolicy(
            owner, address(wallet), 200e6, 1000e6, recipients, tokens
        );

        vm.prank(owner);
        wallet.updatePolicy(newPolicy);

        // Now 150e6 should pass (was blocked by old 100e6 cap)
        vm.prank(agent);
        wallet.pay(address(usdc), recipient, 150e6, "large pay");
        assertGt(usdc.balanceOf(recipient), 0);
    }
}
