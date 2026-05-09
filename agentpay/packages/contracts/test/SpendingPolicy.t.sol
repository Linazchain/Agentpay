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

        vm.prank(owner);
        policy = new BasicSpendingPolicy(owner, wallet, 100e6, 500e6, recipients, tokens);
    }

    function test_AllowsValidSpend() public view {
        ISpendingPolicy.SpendRequest memory req = ISpendingPolicy.SpendRequest({
            token: token,
            recipient: recipient,
            amount: 50e6,
            purposeHash: keccak256("test")
        });
        (bool allowed,) = policy.canSpend(req);
        assertTrue(allowed);
    }
}
