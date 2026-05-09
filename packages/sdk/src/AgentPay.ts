import {
  createWalletClient,
  createPublicClient,
  http,
} from "viem";
import { base, baseSepolia } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import type {
  AgentPayConfig,
  CreateWalletParams,
} from "./types";
import { USDC_BASE_MAINNET, USDC_BASE_SEPOLIA } from "./types";
import { AgentWalletClient } from "./wallet/AgentWallet";
import { WalletFactory } from "./wallet/WalletFactory";

export class AgentPay {
  private config: AgentPayConfig;
  private chain: typeof base | typeof baseSepolia;
  private usdcAddress: `0x${string}`;

  constructor(config: AgentPayConfig) {
    this.config = config;
    const isMainnet = (config.chainId ?? 8453) === 8453;
    this.chain = isMainnet ? base : baseSepolia;
    this.usdcAddress = isMainnet ? USDC_BASE_MAINNET : USDC_BASE_SEPOLIA;
  }

  /**
   * Deploy a new agent wallet with spending policy.
   * Called once by the human owner.
   */
  async createWallet(
    params: CreateWalletParams,
    ownerPrivateKey: `0x${string}`
  ): Promise<AgentWalletClient> {
    const account = privateKeyToAccount(ownerPrivateKey);
    const walletClient = createWalletClient({
      account,
      chain: this.chain,
      transport: http(),
    });

    const factory = new WalletFactory(
      this.config.factoryAddress,
      walletClient,
      this.usdcAddress
    );

    const walletAddress = await factory.deploy(params);
    return new AgentWalletClient(walletAddress, this.config, this.chain);
  }

  /**
   * Load an existing agent wallet by address.
   */
  loadWallet(walletAddress: `0x${string}`): AgentWalletClient {
    return new AgentWalletClient(walletAddress, this.config, this.chain);
  }

  /**
   * Compute the wallet address before deploying (counterfactual).
   */
  async computeWalletAddress(
    ownerAddress: `0x${string}`,
    salt: bigint = 0n
  ): Promise<`0x${string}`> {
    const factory = new WalletFactory(
      this.config.factoryAddress,
      null,
      this.usdcAddress
    );
    return factory.computeAddress(ownerAddress, salt);
  }
}
