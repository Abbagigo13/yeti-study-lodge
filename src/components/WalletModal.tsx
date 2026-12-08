import React, { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { WalletState } from '../types/lodge';
import { shortenAddress } from '../lib/suiService';

interface WalletModalProps {
  open: boolean;
  onClose: () => void;
  wallet: WalletState;
  onConnect: (provider: 'slush' | 'sui') => Promise<void>;
  onDisconnect: () => void | Promise<void>;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  open,
  onClose,
  wallet,
  onConnect,
  onDisconnect,
}) => {
  const [connecting, setConnecting] = useState<'slush' | 'sui' | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleSelect = async (provider: 'slush' | 'sui') => {
    setConnecting(provider);
    try {
      await onConnect(provider);
      onClose();
    } finally {
      setConnecting(null);
    }
  };

  const handleCopy = () => {
    if (!wallet.address) return;
    navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16221D]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
    >
      <div className="w-full max-w-md rounded-md bg-[#FFFFFF] border border-[#E2DDD2] shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DDD2]">
          <h2 id="wallet-modal-title" className="font-serif-editorial text-xl font-medium text-[#16221D]">
            {wallet.connected ? 'Wallet & Network' : 'Connect a Wallet'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#52605A] hover:text-[#16221D] transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="pb-4 border-b border-[#E2DDD2]">
            <div className="text-xs font-semibold text-[#16221D]">Session Network</div>
            <div className="text-xs text-[#52605A] mt-0.5">
              Sui Testnet · every deposit and payout is a real on-chain transaction (testnet SUI has no real-world value)
            </div>
          </div>

          {wallet.connected && (
            <div className="p-4 rounded-sm bg-[#F6F4EF] border border-[#E2DDD2] space-y-3">
              <div className="flex items-center justify-between text-xs text-[#52605A]">
                <span>
                  Connected:{' '}
                  <strong className="text-[#16221D] font-medium">
                    {wallet.provider === 'slush' ? 'Slush Wallet' : 'Sui Wallet'}
                  </strong>
                </span>
                <span className="font-mono tabular-nums text-[#1F4E3D] font-medium">
                  {wallet.balanceSui.toFixed(2)} SUI
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-[#16221D] tabular-nums">
                  {shortenAddress(wallet.address, 10, 8)}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs text-[#52605A] hover:text-[#16221D]"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1F4E3D]" />
                      <span className="text-[#1F4E3D]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onDisconnect();
                  onClose();
                }}
                className="w-full h-8 border border-[#E2DDD2] bg-[#FFFFFF] hover:border-[#B45309] text-[#B45309] text-xs font-medium rounded-sm transition-colors"
              >
                Disconnect Wallet
              </button>
            </div>
          )}

          <div className="divide-y divide-[#E2DDD2] border border-[#E2DDD2] rounded-sm">
            {/* Slush Wallet */}
            <button
              type="button"
              disabled={connecting !== null}
              onClick={() => handleSelect('slush')}
              className="w-full flex items-center justify-between p-4 hover:bg-[#F6F4EF] transition-colors text-left"
            >
              <div>
                <div className="text-sm font-semibold text-[#16221D]">Slush Wallet</div>
                <div className="text-xs text-[#52605A] mt-0.5">
                  Signs real Sui Testnet transactions
                </div>
              </div>
              <span className="text-xs text-[#52605A] shrink-0 ml-3">
                {connecting === 'slush' ? 'Connecting...' : 'Connect'}
              </span>
            </button>

            {/* Sui Wallet */}
            <button
              type="button"
              disabled={connecting !== null}
              onClick={() => handleSelect('sui')}
              className="w-full flex items-center justify-between p-4 hover:bg-[#F6F4EF] transition-colors text-left"
            >
              <div>
                <div className="text-sm font-semibold text-[#16221D]">Sui Wallet</div>
                <div className="text-xs text-[#52605A] mt-0.5">
                  Any Sui wallet extension · switch it to Testnet
                </div>
              </div>
              <span className="text-xs text-[#52605A] shrink-0 ml-3">
                {connecting === 'sui' ? 'Connecting...' : 'Connect'}
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-[#52605A]">
            <span>Need free Testnet SUI?</span>
            <a
              href="https://faucet.sui.io/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#1F4E3D] hover:underline font-medium"
            >
              <span>Open Sui Faucet</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};