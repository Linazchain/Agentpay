import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { polygonAmoy } from "wagmi/chains";

export const wagmiConfig = getDefaultConfig({
  appName: "AgentPay",
  projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID ?? "agentpay-dev",
  chains: [polygonAmoy],
  ssr: false,
});

export const FACTORY_ADDRESS = import.meta.env.VITE_FACTORY_ADDRESS as `0x${string}`;
export const USDC_AMOY = "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582" as `0x${string}`;
