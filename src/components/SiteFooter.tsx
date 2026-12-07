import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ViewTab } from '../types/lodge';
import { YetiEmblem } from './YetiEmblem';

interface SiteFooterProps {
  onNavigateView: (view: ViewTab, sectionId?: string) => void;
  onSelectRoomAndEnter: (roomId: string) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onNavigateView,
  onSelectRoomAndEnter,
}) => {
  return (
    <footer className="border-t border-[#E2DDD2] bg-[#F6F4EF] pb-16 md:pb-0">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        {/* Top Multi-Column Directory (modeled after clean 4-column editorial footer) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Editorial Statement */}
          <div className="lg:col-span-4 space-y-4">
            <p className="font-serif-editorial text-xl text-[#16221D] leading-snug max-w-xs">
              Yeti Study Lodge —{' '}
              <span className="text-[#52605A]">
                calm focus accountability built for the Sui Network.
              </span>
            </p>
            <div>
              <button
                type="button"
                onClick={() => onNavigateView('room')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F4E3D] hover:underline underline-offset-4"
              >
                <span>Enter Study Room</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right 4 Direct-Navigation Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
            <div className="space-y-3">
              <div className="font-semibold text-[#16221D]">Study Rooms</div>
              <ul className="space-y-2.5 text-[#52605A]">
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectRoomAndEnter('room-midnight-lofi')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    2m Quick Test Room
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectRoomAndEnter('room-move-builders')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    25m Focus Round
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectRoomAndEnter('room-deepbook-quant')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    50m Deep Block
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('room')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    Cabin Soundscape
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-semibold text-[#16221D]">Plain Guide</div>
              <ul className="space-y-2.5 text-[#52605A]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('guide', 'guide-overview')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    Overview
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('guide', 'guide-steps')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    How a Session Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('guide', 'guide-statuses')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    Status Meanings
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('guide', 'guide-faq')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    Plain-English FAQ
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-semibold text-[#16221D]">Documentation</div>
              <ul className="space-y-2.5 text-[#52605A]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('guide', 'guide-builders')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    Builder &amp; Contract Docs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('guide', 'guide-builders')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    Move Structs &amp; 0x6 Clock
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('guide', 'guide-boundaries')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    What It Does &amp; Does Not
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('how', 'guide-solves')}
                    className="hover:text-[#1F4E3D] transition-colors text-left"
                  >
                    Why We Built It
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-semibold text-[#16221D]">Network &amp; Tools</div>
              <ul className="space-y-2.5 text-[#52605A]">
                <li>
                  <a
                    href="https://suiscan.xyz/testnet/home"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#1F4E3D] transition-colors"
                  >
                    Suiscan Testnet
                  </a>
                </li>
                <li>
                  <a
                    href="https://faucet.sui.io/"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#1F4E3D] transition-colors"
                  >
                    Sui Testnet Faucet
                  </a>
                </li>
                <li>
                  <a
                    href="https://docs.sui.io/"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#1F4E3D] transition-colors"
                  >
                    Sui Move Docs
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Oversized Brand Lockup + Copyright */}
        <div className="pt-8 border-t border-[#E2DDD2] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigateView('how')}
            className="inline-flex items-center gap-3 text-left group"
          >
            <YetiEmblem className="w-10 h-10" />
            <span className="font-serif-editorial text-3xl sm:text-4xl tracking-tight text-[#16221D] group-hover:text-[#1F4E3D] transition-colors">
              Yeti Study Lodge
            </span>
          </button>

          <div className="text-xs text-[#52605A]">
            Sui CLAY Hackathon · Focus Accountability Protocol
          </div>
        </div>
      </div>
    </footer>
  );
};
