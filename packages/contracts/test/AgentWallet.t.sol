// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {AgentWallet} from "../src/core/AgentWallet.sol";
import {BasicSpendingPolicy} from "../src/policies/BasicSpendingPolicy.sol";
import {ISpendingPolicy} from "../src/policies/ISpendingPolicy.sol";
import {IEntryPoint} from "@account-abstraction/contracts/interfaces/IEntryPoint.sol";
import {MockERC20} from "./mocks/MockERC20.sol";

contract AgentWalletTest is Test {
    AgentWallet wallet;
    BasicSpendingPolicy policy;
    MockERC20 usdc;

    address entryPoint = makeAddr("entryPoint");
    address feeReceiver = makeAddr("feeReceiver");
    address owner = makeAddr("owner");
    address agent = makeAddr("agent");
    address recipient = makeAddr("recipient");

    function setUp() public {
        usdc = new MockERC20("USDC", "USDC", 6);

        address[] memory recipients = new address[](1);
        recipients[0] = recipient;
        address[] memory tokens = new address[](1);
        tokens[0] = address(usdc);

        wallet = new AgentWallet(IEntryPoint(entryPoint), feeReceiver);

        policy = new BasicSpendingPolicy(
            owner, address(wallet), 100e6, 500e6, recipients, tokens
        );

        wallet.initialize(owner, agent, ISpendingPolicy(address(policy)));

        // Fund wallet with USDC
        usdc.mint(address(wallet), 1000e6);
    }

    function test_Initialize() public view {
        assertEq(wallet.owner(), owner);
        assertEq(wallet.agent(), agent);
        assertEq(address(wallet.spendingPolicy()), address(policy));
    }

    function test_CannotReinitialize() public {
        vm.expectRevert(AgentWallet.AlreadyInitialized.selector);
        wallet.initialize(owner, agent, ISpendingPolicy(address(policy)));
    }

    function test_AgentCanPay() public {
        vm.prank(agent);
        wallet.pay(address(usdc), recipient, 50e6, "test payment");

        uint256 fee = (50e6 * 50) / 10000;
        assertEq(usdc.balanceOf(recipient), 50e6 - fee);
        assertEq(usdc.balanceOf(feeReceiver), fee);
    }

    function test_OwnerCanPay() public {
        vm.prank(owner);
        wallet.pay(address(usdc), recipient, 50e6, "owner payment");
        assertGt(usdc.balanceOf(recipient), 0);
    }

    function test_RandomCannotPay() public {
        vm.prank(makeAddr("random"));
        vm.expectRevert(AgentWallet.NotOwnerOrAgent.selector);
        wallet.pay(address(usdc), recipient, 10e6, "unauthorized");
    }

    function test_PolicyDeniedReverts() public {
        vm.prank(agent);
        vm.expectRevert();
        wallet.pay(address(usdc), makeAddr("unknown"), 10e6, "bad recipient");
    }

    function test_OwnerCanExecute() public {
        vm.prank(owner);
        wallet.execute(address(usdc), 0, abi.encodeWithSignature(
            "transfer(address,uint256)", recipient, 1e6
        ));
        assertEq(usdc.balanceOf(recipient), 1e6);
    }

    function test_RandomCannotExecute() public {
        vm.prank(makeAddr("random"));
        vm.expectRevert(AgentWallet.NotOwner.selector);
        wallet.execute(address(usdc), 0, "");
    }

    function test_OwnerCanUpdatePolicy() public {
        BasicSpendingPolicy newPolicy = new BasicSpendingPolicy(
            owner, address(wallet), 200e6, 1000e6,
            new address[](0), new address[](0)
        );
        vm.prank(owner);
        wallet.updatePolicy(ISpendingPolicy(address(newPolicy)));
        assertEq(address(wallet.spendingPolicy()), address(newPolicy));
    }

    function test_OwnerCanUpdateAgent() public {
        address newAgent = makeAddr("newAgent");
        vm.prank(owner);
        wallet.updateAgent(newAgent);
        assertEq(wallet.agent(), newAgent);
    }

    function test_FeeCalculation() public {
        vm.prank(agent);
        wallet.pay(address(usdc), recipient, 10000e6 / 100, "fee test");
        uint256 expected = (100e6 * 50) / 10000; // 0.5%
        assertEq(usdc.balanceOf(feeReceiver), expected);
    }
}
