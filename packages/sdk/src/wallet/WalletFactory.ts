import {
  createPublicClient,
  http,
  parseUnits,
  type WalletClient,
  type PublicClient,
} from "viem";
import { base, baseSepolia } from "viem/chains";
import { AGENT_WALLET_FACTORY_ABI } from "../abis/AgentWalletFactory";
import type { CreateWalletParams } from "../types";
import { USDC_BASE_MAINNET, USDC_BASE_SEPOLIA } from "../types";

export class WalletFactory {
  private factoryAddress: `0x${string}`;
  private walletClient: WalletClient | null;
  private usdcAddress: `0x${string}`;
  private publicClient: PublicClient;

  constructor(
    factoryAddress: `0x${string}`,
    walletClient: WalletClient | null,
    usdcAddress: `0x${string}`
  ) {
    this.factoryAddress = factoryAddress;
    this.walletClient = walletClient;
    this.usdcAddress = usdcAddress;

    const isMainnet = usdcAddress === USDC_BASE_MAINNET;
    this.publicClient = createPublicClient({
      chain: isMainnet ? base : baseSepolia,
      transport: http(),
    });
  }

  async deploy(params: CreateWalletParams): Promise<`0x${string}`> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error("WalletClient required for deployment");
    }

    const maxSingleTx = parseUnits(
      params.policy.maxSingleTxUsdc.toString(),
      6
    );
    const dailyLimit = parseUnits(params.policy.dailyLimitUsdc.toString(), 6);

    const allowedTokens =
      params.policy.allowedTokens ?? [this.usdcAddress];

    const hash = await this.walletClient.writeContract({
      address: this.factoryAddress,
      abi: AGENT_WALLET_FACTORY_ABI,
      functionName: "deploy",
      args: [
        {
          owner: params.ownerAddress,
          agent: params.agentAddress,
          maxSingleTx,
          dailyLimit,
          allowedRecipients: params.policy.allowedRecipients,
          allowedTokens,
          salt: params.salt ?? 0n,
        },
      ],
      chain: this.walletClient.chain,
      account: this.walletClient.account,
    });

    const receipt = await this.publicClient.waitForTransactionReceipt({ hash });

    // Parse WalletDeployed event to get wallet address
    const deployedLog = receipt.logs[0];
    if (!deployedLog?.topics[1]) {
      throw new Error("Could not parse WalletDeployed event");
    }

    return `0x${deployedLog.topics[1].slice(26)}` as `0x${string}`;
  }

  async computeAddress(
    ownerAddress: `0x${string}`,
    salt: bigint = 0n
  ): Promise<`0x${string}`> {
    const result = await this.publicClient.readContract({
      address: this.factoryAddress,
      abi: AGENT_WALLET_FACTORY_ABI,
      functionName: "computeAddress",
      args: [ownerAddress, salt],
    });
    return result as `0x${string}`;
  }
}
