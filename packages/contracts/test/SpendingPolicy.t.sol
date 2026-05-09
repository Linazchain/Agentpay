// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {Test} from "forge-std/Test.sol";
import {BasicSpendingPolicy} from "../src/policies/BasicSpendingPolicy.sol";
import {ISpendingPolicy} from "../src/policies/ISpendingPolicy.sol";

contract SpendingPolicyTest is Test {
    BasicSpendingPolicy policy;
    address owner = makeAddr("owner");
    address wallet = makeAddr("wallet");
    address recipient = makeAddr("recipient");
    address token = makeAddr("token");

    function setUp() public {
        address[] memory recipients = new address[](1);
        recipients[0] = recipient;
        address[] memory tokens = new address[](1);
        tokens[0] = token;

        policy = new BasicSpendingPolicy(
            owner, wallet, 100e6, 500e6, recipients, tokens
        );
    }

    function test_AllowsValidSpend() public view {
        ISpendingPolicy.SpendRequest memory req = ISpendingPolicy.SpendRequest({
            token: token, recipient: recipient, amount: 50e6,
            purposeHash: keccak256("test payment")
        });
        (bool allowed, string memory reason) = policy.canSpend(req);
        assertTrue(allowed);
        assertEq(reason, "");
    }

    function test_RejectsExceedsMaxSingleTx() public view {
        ISpendingPolicy.SpendRequest memory req = ISpendingPolicy.SpendRequest({
            token: token, recipient: recipient, amount: 200e6,
            purposeHash: keccak256("test")
        });
        (bool allowed,) = policy.canSpend(req);
        assertFalse(allowed);
    }

    function test_RejectsUnknownRecipient() public {
        ISpendingPolicy.SpendRequest memory req = ISpendingPolicy.SpendRequest({
            token: token, recipient: makeAddr("unknown"), amount: 10e6,
            purposeHash: keccak256("test")
        });
        (bool allowed,) = policy.canSpend(req);
        assertFalse(allowed);
    }

    function test_RejectsUnknownToken() public {
        ISpendingPolicy.SpendRequest memory req = ISpendingPolicy.SpendRequest({
            token: makeAddr("badtoken"), recipient: recipient, amount: 10e6,
            purposeHash: keccak256("test")
        });
        (bool allowed,) = policy.canSpend(req);
        assertFalse(allowed);
    }

    function test_DailyLimitResets() public {
        vm.prank(wallet);
        ISpendingPolicy.SpendRequest memory req = ISpendingPolicy.SpendRequest({
            token: token, recipient: recipient, amount: 500e6,
            purposeHash: keccak256("fill limit")
        });
        policy.recordSpend(req);

        (bool allowed,) = policy.canSpend(req);
        assertFalse(allowed);

        vm.warp(block.timestamp + 25 hours);

        ISpendingPolicy.SpendRequest memory smallReq = ISpendingPolicy.SpendRequest({
            token: token, recipient: recipient, amount: 10e6,
            purposeHash: keccak256("after reset")
        });
        (allowed,) = policy.canSpend(smallReq);
        assertTrue(allowed);
    }

    function test_OnlyWalletCanRecordSpend() public {
        ISpendingPolicy.SpendRequest memory req = ISpendingPolicy.SpendRequest({
            token: token, recipient: recipient, amount: 10e6,
            purposeHash: keccak256("test")
        });
        vm.expectRevert(BasicSpendingPolicy.CallerNotAgentWallet.selector);
        vm.prank(makeAddr("random"));
        policy.recordSpend(req);
    }

    function testFuzz_RejectsAboveMaxSingleTx(uint256 amount) public view {
        vm.assume(amount > 100e6);
        ISpendingPolicy.SpendRequest memory req = ISpendingPolicy.SpendRequest({
            token: token, recipient: recipient, amount: amount,
            purposeHash: keccak256("fuzz")
        });
        (bool allowed,) = policy.canSpend(req);
        assertFalse(allowed);
    }
}
