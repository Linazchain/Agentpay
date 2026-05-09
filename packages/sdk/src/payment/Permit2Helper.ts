import { parseUnits, type WalletClient, type PublicClient } from "viem";
import { PERMIT2_ADDRESS, USDC_BASE_MAINNET } from "../types";
import { ERC20_ABI } from "../abis/ERC20";

export class Permit2Helper {
  private walletClient: WalletClient;
  private publicClient: PublicClient;

  constructor(walletClient: WalletClient, publicClient: PublicClient) {
    this.walletClient = walletClient;
    this.publicClient = publicClient;
  }

  /**
   * Check if Permit2 has a sufficient allowance from owner
   */
  async hasPermit2Approval(ownerAddress: `0x${string}`): Promise<boolean> {
    const allowance = await this.publicClient.readContract({
      address: USDC_BASE_MAINNET,
      abi: ERC20_ABI,
      functionName: "allowance",
      args: [ownerAddress, PERMIT2_ADDRESS],
    });
    // If allowance is > some threshold, assume Permit2 is approved
    return (allowance as bigint) > parseUnits("1000000", 6);
  }

  /**
   * One-time Permit2 max approval (called once per wallet)
   */
  async approvePermit2(): Promise<`0x${string}`> {
    if (!this.walletClient.account) throw new Error("No account in walletClient");
    const MAX = 2n ** 256n - 1n;
    return this.walletClient.writeContract({
      address: USDC_BASE_MAINNET,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [PERMIT2_ADDRESS, MAX],
      chain: this.walletClient.chain!,
      account: this.walletClient.account,
    });
  }
}
