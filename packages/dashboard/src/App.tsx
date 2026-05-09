import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Header } from './components/Header'
import { Dashboard } from './pages/Dashboard'
import { DeployWallet } from './pages/DeployWallet'
import { WalletDetail } from './pages/WalletDetail'
import './index.css'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-950">
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/deploy" element={<DeployWallet />} />
            <Route path="/wallet/:address" element={<WalletDetail />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
