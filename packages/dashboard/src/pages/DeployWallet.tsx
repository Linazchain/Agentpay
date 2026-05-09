import { useState } from 'react'
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseUnits, decodeEventLog } from 'viem'
import { useNavigate } from 'react-router-dom'
import { useWalletStore } from '../store/wallets'
import { AGENT_WALLET_FACTORY_ABI } from '../abis/AgentWalletFactory'
import { FACTORY_ADDRESS, USDC_AMOY } from '../config/wagmi'

export function DeployWallet() {
  const { address, isConnected } = useAccount()
  const navigate = useNavigate()
  const { addWallet } = useWalletStore()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: '',
    agentAddress: '',
    dailyLimit: '',
    maxSingleTx: '',
    recipients: '',
  })

  const { writeContract, data: txHash, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess, data: receipt } = useWaitForTransactionReceipt({ hash: txHash })

  // Once confirmed, parse wallet address from event and save
  if (isSuccess && receipt) {
    for (const log of receipt.logs) {
      try {
        const decoded = decodeEventLog({
          abi: AGENT_WALLET_FACTORY_ABI,
          data: log.data,
          topics: log.topics,
        })
        if (decoded.eventName === 'WalletDeployed') {
          const walletAddress = (decoded.args as { wallet: `0x${string}` }).wallet
          addWallet({
            address: walletAddress,
            name: form.name,
            agentAddress: form.agentAddress,
            dailyLimit: parseFloat(form.dailyLimit),
            addedAt: Date.now(),
          })
          navigate('/')
          break
        }
      } catch {}
    }
  }

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <h2 className="text-2xl font-bold text-white">Connect your wallet first</h2>
      </div>
    )
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  function handleDeploy() {
    const recipients = form.recipients
      .split('\n')
      .map(r => r.trim())
      .filter(r => r.startsWith('0x')) as `0x${string}`[]

    writeContract({
      address: FACTORY_ADDRESS,
      abi: AGENT_WALLET_FACTORY_ABI,
      functionName: 'deploy',
      args: [{
        owner: address!,
        agent: form.agentAddress as `0x${string}`,
        maxSingleTx: parseUnits(form.maxSingleTx, 6),
        dailyLimit: parseUnits(form.dailyLimit, 6),
        allowedRecipients: recipients,
        allowedTokens: [USDC_AMOY],
        salt: BigInt(Date.now()),
      }],
    })
  }

  const isDeploying = isPending || isConfirming

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Deploy Agent Wallet</h1>
        <p className="text-gray-400 text-sm mt-1">Set up a new autonomous payment account on Polygon Amoy</p>
      </div>

      <div className="flex gap-2 mb-8">
        {[1, 2, 3].map(s => (
          <div key={s} className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? 'bg-blue-500' : 'bg-gray-800'}`} />
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-white font-semibold text-lg">Basic Info</h2>
          <div>
            <label className="text-gray-400 text-sm block mb-1">Wallet Name</label>
            <input name="name" value={form.name} onChange={handleChange}
              placeholder="e.g. Research Agent"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="text-gray-400 text-sm block mb-1">Agent Address</label>
            <input name="agentAddress" value={form.agentAddress} onChange={handleChange}
              placeholder="0x..."
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 font-mono focus:outline-none focus:border-blue-500" />
          </div>
          <button onClick={() => setStep(2)} disabled={!form.name || !form.agentAddress}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition-colors mt-4">
            Next →
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-white font-semibold text-lg">Spending Limits</h2>
          <div>
            <label className="text-gray-400 text-sm block mb-1">Daily Limit (USDC)</label>
            <input name="dailyLimit" value={form.dailyLimit} onChange={handleChange}
              type="number" placeholder="500"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="text-gray-400 text-sm block mb-1">Max Single Transaction (USDC)</label>
            <input name="maxSingleTx" value={form.maxSingleTx} onChange={handleChange}
              type="number" placeholder="100"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500" />
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={() => setStep(1)}
              className="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-lg font-medium transition-colors">
              ← Back
            </button>
            <button onClick={() => setStep(3)} disabled={!form.dailyLimit || !form.maxSingleTx}
              className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition-colors">
              Next →
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-white font-semibold text-lg">Allowed Recipients</h2>
          <div>
            <label className="text-gray-400 text-sm block mb-1">Recipient Addresses (one per line)</label>
            <textarea name="recipients" value={form.recipients} onChange={handleChange}
              placeholder="0x..."
              rows={4}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 font-mono focus:outline-none focus:border-blue-500" />
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2">
            <p className="text-gray-400 text-sm font-medium">Summary</p>
            <div className="flex justify-between text-sm py-1">
              <span className="text-gray-500">Name</span>
              <span className="text-white">{form.name}</span>
            </div>
            <div className="flex justify-between text-sm py-1">
              <span className="text-gray-500">Daily limit</span>
              <span className="text-white">${form.dailyLimit} USDC</span>
            </div>
            <div className="flex justify-between text-sm py-1">
              <span className="text-gray-500">Max per tx</span>
              <span className="text-white">${form.maxSingleTx} USDC</span>
            </div>
            <div className="flex justify-between text-sm py-1">
              <span className="text-gray-500">Protocol fee</span>
              <span className="text-white">0.5%</span>
            </div>
            <div className="flex justify-between text-sm py-1">
              <span className="text-gray-500">Network</span>
              <span className="text-white">Polygon Amoy</span>
            </div>
          </div>

          {txHash && (
            <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-3 text-sm">
              <p className="text-blue-400">Transaction submitted</p>
              <a href={`https://amoy.polygonscan.com/tx/${txHash}`} target="_blank" rel="noreferrer"
                className="text-blue-500 font-mono text-xs hover:underline">{txHash.slice(0, 20)}...</a>
            </div>
          )}

          <div className="flex gap-3 mt-4">
            <button onClick={() => setStep(2)} disabled={isDeploying}
              className="flex-1 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white py-3 rounded-lg font-medium transition-colors">
              ← Back
            </button>
            <button onClick={handleDeploy} disabled={isDeploying}
              className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-40 text-white py-3 rounded-lg font-medium transition-colors">
              {isPending ? 'Confirm in wallet...' : isConfirming ? 'Deploying...' : 'Deploy Wallet'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
