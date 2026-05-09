import { useAccount } from 'wagmi'
import { useNavigate } from 'react-router-dom'
import { useWalletStore } from '../store/wallets'
import type { AgentWalletEntry } from '../store/wallets'

export function Dashboard() {
  const { isConnected } = useAccount()
  const { wallets } = useWalletStore()
  const navigate = useNavigate()

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <h2 className="text-2xl font-bold text-white">Connect your wallet</h2>
        <p className="text-gray-400">Connect to view your agent wallets</p>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Agent Wallets</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your autonomous agent payment accounts</p>
        </div>
        <button onClick={() => navigate('/deploy')}
          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          + New Agent Wallet
        </button>
      </div>

      {wallets.length === 0 ? (
        <div className="border border-dashed border-gray-700 rounded-xl p-12 text-center">
          <p className="text-gray-400 text-lg">No agent wallets yet</p>
          <p className="text-gray-600 text-sm mt-2">Deploy your first agent wallet to get started</p>
          <button onClick={() => navigate('/deploy')}
            className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors">
            Deploy First Wallet
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {wallets.map((wallet) => (
            <WalletCard key={wallet.address} wallet={wallet} />
          ))}
        </div>
      )}
    </div>
  )
}

function WalletCard({ wallet }: { wallet: AgentWalletEntry }) {
  const navigate = useNavigate()
  return (
    <div onClick={() => navigate(`/wallet/${wallet.address}`)}
      className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-600 cursor-pointer transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-white font-semibold">{wallet.name}</h3>
          <p className="text-gray-500 text-xs font-mono mt-0.5">
            {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
          </p>
        </div>
        <span className="text-xs bg-green-900/40 text-green-400 border border-green-800 rounded px-2 py-0.5">Active</span>
      </div>
      <div className="text-gray-400 text-xs mt-3 pt-3 border-t border-gray-800">
        Daily limit: ${wallet.dailyLimit.toLocaleString()} USDC
      </div>
    </div>
  )
}
