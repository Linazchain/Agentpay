import {
  createPublicClient,
  createWalletClient,
  http,
  parseUnits,
  formatUnits,
  encodeFunctionData,
} from "viem";
import { base, baseSepolia } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { createSmartAccountClient } from "@biconomy/account";
import { AGENT_WALLET_ABI } from "../abis/AgentWallet";
import { ERC20_ABI } from "../abis/ERC20";
import type {
  AgentPayConfig,
  PaymentParams,
  PaymentResult,
  WalletInfo,
} from "../types";
import { USDC_BASE_MAINNET, USDC_BASE_SEPOLIA } from "../types";

export class AgentWalletClient {
  private walletAddress: `0x${string}`;
  private config: AgentPayConfig;
  private chain: typeof base | typeof baseSepolia;
  private usdcAddress: `0x${string}`;
  private publicClient: ReturnType<typeof createPublicClient>;

  constructor(
    walletAddress: `0x${string}`,
    config: AgentPayConfig,
    chain: typeof base | typeof baseSepolia
  ) {
    this.walletAddress = walletAddress;
    this.config = config;
    this.chain = chain;
    this.usdcAddress =
      chain.id === 8453 ? USDC_BASE_MAINNET : USDC_BASE_SEPOLIA;

    this.publicClient = createPublicClient({ chain, transport: http() });
  }

  /**
   * Execute a payment from the agent wallet.
   * Called autonomously by the AI agent.
   */
  async pay(
    params: PaymentParams,
    agentPrivateKey: `0x${string}`
  ): Promise<PaymentResult> {
    // Validate amount before submitting
    if (params.amountUsdc <= 0) {
      throw new Error("Amount must be greater than 0");
    }
    if (params.amountUsdc > 1_000_000) {
      throw new Error("Amount exceeds safety limit");
    }

    const agentAccount = privateKeyToAccount(agentPrivateKey);
    const walletClient = createWalletClient({
      account: agentAccount,
      chain: this.chain,
      transport: http(),
    });

    // @ts-ignore - viem version mismatch with biconomy
      const smartAccount = await createSmartAccountClient({
      signer: walletClient as any,
      bundlerUrl: this.config.bundlerUrl,
      ...(this.config.paymasterUrl && {
        paymasterUrl: this.config.paymasterUrl,
      }),
    });

    const callData = encodeFunctionData({
      abi: AGENT_WALLET_ABI,
      functionName: "pay",
      args: [
        this.usdcAddress,
        params.to,
        parseUnits(params.amountUsdc.toString(), 6),
        params.memo,
      ],
    });

    const { wait } = await smartAccount.sendTransaction({
      to: this.walletAddress,
      data: callData,
    });

    const { receipt, success } = await wait();

    if (!success) {
      throw new Error(`Payment failed. TxHash: ${receipt.transactionHash}`);
    }

    const fee = params.amountUsdc * (50 / 10000); // 0.5%
    const netAmount = params.amountUsdc - fee;

    return {
      txHash: receipt.transactionHash as `0x${string}`,
      amountPaid: netAmount,
      feePaid: fee,
      timestamp: Date.now(),
    };
  }

  /**
   * Get wallet info and balances
   */
  async getInfo(): Promise<WalletInfo> {
    const [owner, agent, policyAddress, usdcBalanceRaw] = await Promise.all([
      this.publicClient.readContract({
        address: this.walletAddress,
        abi: AGENT_WALLET_ABI,
        functionName: "owner",
      }),
      this.publicClient.readContract({
        address: this.walletAddress,
        abi: AGENT_WALLET_ABI,
        functionName: "agent",
      }),
      this.publicClient.readContract({
        address: this.walletAddress,
        abi: AGENT_WALLET_ABI,
        functionName: "spendingPolicy",
      }),
      this.publicClient.readContract({
        address: this.usdcAddress,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [this.walletAddress],
      }),
    ]);

    return {
      address: this.walletAddress,
      owner: owner as `0x${string}`,
      agent: agent as `0x${string}`,
      policyAddress: policyAddress as `0x${string}`,
      usdcBalance: parseFloat(formatUnits(usdcBalanceRaw as bigint, 6)),
      dailySpent: 0,     // TODO: query from policy contract
      dailyLimit: 0,     // TODO: query from policy contract
      remainingToday: 0, // TODO: query from policy contract
    };
  }

  get address(): `0x${string}` {
    return this.walletAddress;
  }
}
