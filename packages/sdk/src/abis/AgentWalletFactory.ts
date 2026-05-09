export const AGENT_WALLET_FACTORY_ABI = [
  {
    name: "deploy",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "owner", type: "address" },
          { name: "agent", type: "address" },
          { name: "maxSingleTx", type: "uint256" },
          { name: "dailyLimit", type: "uint256" },
          { name: "allowedRecipients", type: "address[]" },
          { name: "allowedTokens", type: "address[]" },
          { name: "salt", type: "uint256" },
        ],
      },
    ],
    outputs: [{ name: "wallet", type: "address" }],
  },
  {
    name: "computeAddress",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "salt", type: "uint256" },
    ],
    outputs: [{ name: "", type: "address" }],
  },
  {
    name: "WalletDeployed",
    type: "event",
    inputs: [
      { name: "wallet", type: "address", indexed: true },
      { name: "owner", type: "address", indexed: true },
      { name: "agent", type: "address", indexed: true },
      { name: "policy", type: "address", indexed: false },
    ],
  },
] as const;
