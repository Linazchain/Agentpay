import { ConnectButton } from "@rainbow-me/rainbowkit";

export function Header() {
  return (
    <header className="border-b border-gray-800 bg-gray-950 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center text-white font-bold text-sm">
          AP
        </div>
        <span className="text-white font-semibold text-lg tracking-tight">AgentPay</span>
        <span className="text-xs text-gray-500 border border-gray-700 rounded px-2 py-0.5">Beta</span>
      </div>
      <ConnectButton />
    </header>
  );
}
