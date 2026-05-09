// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {Script, console} from "forge-std/Script.sol";
import {AgentWalletFactory} from "../src/core/AgentWalletFactory.sol";
import {IEntryPoint} from "@account-abstraction/contracts/interfaces/IEntryPoint.sol";

contract Deploy is Script {
    address constant ENTRY_POINT = 0x0000000071727De22E5E9d8BAf0edAc6f37da032;

    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address feeReceiver = vm.envAddress("FEE_RECEIVER");

        vm.startBroadcast(deployerKey);

        AgentWalletFactory factory = new AgentWalletFactory(
            IEntryPoint(ENTRY_POINT),
            feeReceiver
        );

        console.log("AgentWalletFactory deployed at:", address(factory));

        vm.stopBroadcast();
    }
}
