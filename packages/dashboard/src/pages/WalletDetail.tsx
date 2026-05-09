import { useParams, useNavigate } from 'react-router-dom'
import { useReadContract } from 'wagmi'
import { formatUnits } from 'viem'
import { useWalletStore } from '../store/wallets'
import { USDC_AMOY } from '../config/wagmi'

const AGENT_WALLET_ABI = [
  { name: 'owner', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'address' }] },
  { name: 'agent', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'address' }] },
  { name: 'spendingPolicy', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'address' }] },
] as const

const ERC20_ABI = [
  { name: 'balanceOf', type: 'function', stateMutability: 'view', inputs: [{ name: 'account', type: 'address' }], outputs: [{ type: 'uint256' }] },
] as const

const POLICY_ABI = [
  { name: 'dailyLimit', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  { name: 'spentInWindow', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  { name: 'remainingDailyLimit', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
] as const

export function WalletDetail() {
  const { address } = useParams<{ address: string }>()
  const navigate = useNavigate()
  const { wallets, removeWallet } = useWalletStore()
  const wallet = wallets.find(w => w.address === address)

  const walletAddr = address as `0x${string}`

  const { data: usdcBalance } = useReadContract({
    address: USDC_AMOY,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [walletAddr],
  })

  const { data: policyAddress } = useReadContract({
    address: walletAddr,
    abi: AGENT_WALLET_ABI,
    functionName: 'spendingPolicy',
  })

  const { data: dailyLimit } = useReadContract({
    address: policyAddress as `0x${string}`,
    abi: POLICY_ABI,
    functionName: 'dailyLimit',
    query: { enabled: !!policyAddress },
  })

  const { data: spentInWindow } = useReadContract({
    address: policyAddress as `0x${string}`,
    abi: POLICY_ABI,
    functionName: 'spentInWindow',
    query: { enabled: !!policyAddress },
  })

  const { data: remaining } = useReadContract({
    address: policyAddress as `0x${string}`,
    abi: POLICY_ABI,
    functionName: 'remainingDailyLimit',
    query: { enabled: !!policyAddress },
  })

  if (!wallet) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <h2 className="text-2xl font-bold text-white">Wallet not found</h2>
        <button onClick={() => navigate('/')} className="text-blue-500 hover:underline">← Back</button>
      </div>
    )
  }

  const fmt = (val: bigint | undefined) =>
    val !== undefined ? `$${parseFloat(formatUnits(val, 6)).toFixed(2)}` : '...'

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button onClick={() => navigate('/')} className="text-gray-400 hover:text-white text-sm mb-6 block">
        ← Back
      </button>

      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">{wallet.name}</h1>
          <p className="text-gray-500 font-mono text-sm mt-1">{wallet.address}</p>
        </div>
        <a href={`https://amoy.polygonscan.com/address/${wallet.address}`} target="_blank" rel="noreferrer"
          className="text-xs text-blue-500 hover:underline">View on Polygonscan ↗</a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-500 text-sm mb-1">USDC Balance</p>
          <p className="text-white text-2xl font-bold">{fmt(usdcBalance as bigint)}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-500 text-sm mb-1">Spent Today</p>
          <p className="text-white text-2xl font-bold">{fmt(spentInWindow as bigint)}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-500 text-sm mb-1">Remaining Today</p>
          <p className="text-white text-2xl font-bold">{fmt(remaining as bigint)}</p>
        </div>
      </div>

      {/* Policy info */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
        <h2 className="text-white font-semibold mb-4">Spending Policy</h2>
        <div className="flex justify-between text-sm py-2 border-b border-gray-800">
          <span className="text-gray-500">Daily Limit</span>
          <span className="text-white">{fmt(dailyLimit as bigint)}</span>
        </div>
        <div className="flex justify-between text-sm py-2 border-b border-gray-800">
          <span className="text-gray-500">Policy Contract</span>
          <span className="text-white font-mono text-xs">{policyAddress ? `${(policyAddress as string).slice(0,6)}...${(policyAddress as string).slice(-4)}` : '...'}</span>
        </div>
        <div className="flex justify-between text-sm py-2">
          <span className="text-gray-500">Agent Address</span>
          <span className="text-white font-mono text-xs">{wallet.agentAddress.slice(0,6)}...{wallet.agentAddress.slice(-4)}</span>
        </div>
      </div>

      {/* Transaction history */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
        <h2 className="text-white font-semibold mb-4">Transaction History</h2>
        <div className="text-center py-8">
          <p className="text-gray-500 text-sm">No transactions yet</p>
          <p className="text-gray-700 text-xs mt-1">AgentPaid events will appear here</p>
        </div>
      </div>

      {/* Danger zone */}
      <div className="border border-red-900/40 rounded-xl p-5">
        <h2 className="text-red-400 font-semibold mb-2">Danger Zone</h2>
        <p className="text-gray-500 text-sm mb-4">Remove from dashboard. Does not affect the on-chain wallet.</p>
        <button
          onClick={() => { removeWallet(wallet.address); navigate('/') }}
          className="bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-900 px-4 py-2 rounded-lg text-sm transition-colors">
          Remove Wallet
        </button>
      </div>
    </div>
  )
}
