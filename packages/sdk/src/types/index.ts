import type { Address, Hex } from "viem";

export interface PolicyConfig {
  /** Max USDC per single transaction (human units e.g. 10 = $10) */
  maxSingleTxUsdc: number;
  /** Max USDC per rolling 24h window */
  dailyLimitUsdc: number;
  /** Allowed recipient addresses */
  allowedRecipients: Address[];
  /** Allowed token addresses — defaults to [USDC_BASE] */
  allowedTokens?: Address[];
}

export interface CreateWalletParams {
  ownerAddress: Address;
  agentAddress: Address;
  policy: PolicyConfig;
  salt?: bigint;
}

export interface PaymentParams {
  to: Address;
  amountUsdc: number;
  memo: string;
}

export interface PaymentResult {
  txHash: Hex;
  amountPaid: number;
  feePaid: number;
  timestamp: number;
}

export interface WalletInfo {
  address: Address;
  owner: Address;
  agent: Address;
  policyAddress: Address;
  usdcBalance: number;
  dailySpent: number;
  dailyLimit: number;
  remainingToday: number;
}

export interface AgentPayConfig {
  bundlerUrl: string;
  paymasterUrl?: string;
  factoryAddress: Address;
  chainId?: number;
}

// ─── Constants ───────────────────────────────────────────────────────────────

export const USDC_BASE_MAINNET: Address =
  "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

export const USDC_BASE_SEPOLIA: Address =
  "0x036CbD53842c5426634e7929541eC2318f3dCF7e";

export const PERMIT2_ADDRESS: Address =
  "0x000000000022D473030F116dDEE9F6B43aC78BA3";

export const ENTRYPOINT_V7: Address =
  "0x0000000071727De22E5E9d8BAf0edAc6f37da032";

export const FEE_BPS = 50n;
