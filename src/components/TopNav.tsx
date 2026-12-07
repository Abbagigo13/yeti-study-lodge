import React from 'react';
import { AppMode, ViewTab, WalletState } from '../types/lodge';
import { shortenAddress } from '../lib/suiService';
import { YetiEmblem } from './YetiEmblem';

interface TopNavProps {
  activeView: ViewTab;
  onChangeView: (view: ViewTab) => void;
  appMode: AppMode;
  onChangeMode: (mode: AppMode) => void;
  wallet: WalletState;
  onOpenWalletModal: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onChangeView,
  appMode,
  onChangeMode,
  wallet,
  onOpenWalletModal,
}) => {
  const navLinks: { id: ViewTab; label: string }[] = [
    { id: 'room', label: 'Study Room' },
    { id: 'how', label: 'How It Works' },
    { id: 'guide', label: 'Plain Guide' },
  ];

  return (
    <header className="sticky top-0 z-40 h-16 w-full bg-[#F6F4EF]/95 backdrop-blur-sm border-b border-[#E2DDD2]">
      <div className="max-w-[1240px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
        {/* Left: Editorial Mark & Wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('how')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E3D] rounded-sm"
        >
          <YetiEmblem className="w-7 h-7" />
          <span className="text-[17px] tracking-tight text-[#16221D] whitespace-nowrap">
            <span className="font-semibold">yetistudy</span>
            <span className="font-normal text-[#52605A]">lodge</span>
          </span>
        </button>

        {/* Center: Simple Text Links (no pill boxes) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-8 text-[13.5px] font-medium"
        >
          {navLinks.map((link) => {
            const active = activeView === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onChangeView(link.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-[1.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E3D] ${
                  active
                    ? 'text-[#16221D] border-[#1F4E3D]'
                    : 'text-[#52605A] border-transparent hover:text-[#16221D]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Calm Testnet Mode Toggle + Connect Wallet CTA */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => onChangeMode(appMode === 'simulated' ? 'testnet' : 'simulated')}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#52605A] hover:text-[#16221D] transition-colors whitespace-nowrap shrink-0"
            title="Switch between Demo simulation and Sui Testnet RPC"
          >
            <span>{appMode === 'simulated' ? 'Demo Mode' : 'Sui Testnet'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenWalletModal}
            className={`h-9 px-4 rounded-[4px] text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E3D] ${
              wallet.connected
                ? 'bg-[#FFFFFF] text-[#16221D] border border-[#E2DDD2] hover:border-[#1F4E3D]'
                : 'bg-[#1F4E3D] text-[#FFFFFF] hover:bg-[#173D2F]'
            }`}
          >
            {wallet.connected ? (
              <span className="font-mono tabular-nums text-xs">
                {shortenAddress(wallet.address, 5, 4)} · {wallet.balanceSui.toFixed(2)} SUI
              </span>
            ) : (
              'Connect Wallet'
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
