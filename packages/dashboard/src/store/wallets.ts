import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AgentWalletEntry {
  address: string;
  name: string;
  agentAddress: string;
  dailyLimit: number;
  addedAt: number;
}

interface WalletStore {
  wallets: AgentWalletEntry[];
  addWallet: (wallet: AgentWalletEntry) => void;
  removeWallet: (address: string) => void;
}

export const useWalletStore = create<WalletStore>()(
  persist(
    (set) => ({
      wallets: [],
      addWallet: (wallet) =>
        set((s) => ({ wallets: [...s.wallets, wallet] })),
      removeWallet: (address) =>
        set((s) => ({ wallets: s.wallets.filter((w) => w.address !== address) })),
    }),
    { name: "agentpay-wallets" }
  )
);
