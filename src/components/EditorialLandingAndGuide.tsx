import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Copy } from 'lucide-react';
import { StudyRoom, ViewTab } from '../types/lodge';
import { formatCountdown, formatDurationBadge, YETI_PACKAGE_ID } from '../lib/suiService';
import { HeroAtmosphere } from './HeroAtmosphere';

interface EditorialLandingAndGuideProps {
  mode: 'how' | 'guide';
  rooms: StudyRoom[];
  selectedRoomId: string;
  onSelectRoomAndOpen: (roomId: string) => void;
  onOpenStudyRoom: () => void;
  onChangeView: (view: ViewTab, sectionId?: string) => void;
  scrollTarget?: { id: string; nonce: number } | null;
}

const BUILDER_STRUCTS = `module yeti_study_lodge::yeti_study_lodge;

/// Shared room: holds every deposit plus the early-exit bonus pot.
public struct Room has key {
    id: UID,
    name: String,
    duration_ms: u64,
    stake_mist: u64,
    locked: Balance<SUI>,
    bonus: Balance<SUI>,
    active: u64,
    completed: u64,
}

/// Owned by the participant while the timer runs (no \`store\`, so it cannot be transferred).
public struct SessionTicket has key {
    id: UID,
    room_id: ID,
    owner: address,
    deposit: u64,
    started_ms: u64,
    ends_ms: u64,
}

/// Minted to the participant when they claim a finished session.
public struct YetiFocusPass has key, store {
    id: UID,
    room_id: ID,
    duration_ms: u64,
    completed_ms: u64,
}`;

const BUILDER_PTB = `import { Transaction } from '@mysten/sui/transactions';

const PACKAGE_ID = '0xabe053245eb805641abd65fbc4d083920878f9dcd107d915143173ce0a9b0cee';
const ROOM_ID = '0xafd275864b139d829736678ec7b0d5abeb223d6a0ff5baf7ab8aa9c4fa2bf512'; // 2m Quick Test Room

const tx = new Transaction();
const [deposit] = tx.splitCoins(tx.gas, [tx.pure.u64(100_000_000)]); // 0.1 SUI

tx.moveCall({
  target: \`\${PACKAGE_ID}::yeti_study_lodge::join\`,
  arguments: [
    tx.object(ROOM_ID),  // Shared Room
    deposit,             // Exact Coin<SUI> deposit
    tx.object('0x6'),    // Sui Clock
  ],
});`;

const BUILDER_CLI = `sui move build
sui client switch --env testnet
sui client publish --gas-budget 1100000000
npm install && npm run dev`;

const GUIDE_TOC = [
  { id: 'guide-overview', label: 'Overview' },
  { id: 'guide-solves', label: 'What it solves' },
  { id: 'guide-steps', label: 'How a session works' },
  { id: 'guide-statuses', label: 'What each status means' },
  { id: 'guide-boundaries', label: 'What it does & does not do' },
  { id: 'guide-faq', label: 'Plain-English FAQ' },
  { id: 'guide-builders', label: 'For builders (technical notes)' },
];

const CopySmall: React.FC<{ text: string; label?: string }> = ({ text, label = 'Copy' }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1.5 text-xs text-[#52605A] hover:text-[#16221D] transition-colors"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-[#1F4E3D]" />
          <span className="text-[#1F4E3D] font-medium">Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};

export const EditorialLandingAndGuide: React.FC<EditorialLandingAndGuideProps> = ({
  mode,
  rooms,
  selectedRoomId,
  onSelectRoomAndOpen,
  onOpenStudyRoom,
  onChangeView,
  scrollTarget,
}) => {
  const [heroPresetId, setHeroPresetId] = useState<string>(selectedRoomId || rooms[0]?.id || '');
  const [buildersOpen, setBuildersOpen] = useState(false);
  const [activeGuideId, setActiveGuideId] = useState<string>('guide-overview');

  const scrollToSection = (id: string) => {
    setActiveGuideId(id);
    if (id === 'guide-builders') {
      setBuildersOpen(true);
    }
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 45);
  };

  useEffect(() => {
    if (scrollTarget?.id) {
      scrollToSection(scrollTarget.id);
    }
  }, [scrollTarget]);

  const heroRoom = rooms.find((r) => r.id === heroPresetId) ?? rooms[0];

  const PlainSections = (
    <div className="space-y-16">
      {/* What It Solves (Open Two-Column Editorial Split) */}
      <section id="guide-solves" className="scroll-mt-24 pt-10 border-t border-[#E2DDD2]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
          <div className="md:col-span-4">
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#16221D] leading-snug">
              Why free timers are so easy to quit
            </h2>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-8 text-[15px] text-[#52605A] leading-relaxed">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#16221D]">
                The problem with studying alone
              </h3>
              <p>
                A regular countdown timer has no real consequence when you pick up your phone
                or close your laptop ten minutes in. Without gentle accountability, even well-planned
                study blocks dissolve into distractions.
              </p>
            </div>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#16221D]">
                Refundable commitment, not trading
              </h3>
              <p>
                Yeti Study Lodge asks you to place a small, temporary SUI deposit into a shared
                study room. Finish the session and every bit of your deposit comes straight back,
                along with a share from anyone who left early.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How a Session Works (Simple Numbered List 1 to 4, NOT boxed cards) */}
      <section id="guide-steps" className="scroll-mt-24 pt-10 border-t border-[#E2DDD2]">
        <div className="max-w-2xl mb-8">
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#16221D]">
            How a session works
          </h2>
          <p className="text-[15px] text-[#52605A] mt-2 leading-relaxed">
            Every study round follows four predictable steps from start to finish.
          </p>
        </div>

        <ol className="divide-y divide-[#E2DDD2] border-y border-[#E2DDD2]">
          {[
            {
              num: '1.',
              title: 'Pick or start a room',
              desc: 'Choose the 2-minute quick test room, a 25-minute focus round, or a 50-minute deep block. Each room has its own SUI deposit.',
            },
            {
              num: '2.',
              title: 'Join with your deposit',
              desc: 'Your SUI goes into that room’s pot and gives you an active session pass while the clock counts down.',
            },
            {
              num: '3.',
              title: 'Stay with the timer',
              desc: 'Keep your session going until the clock finishes. If you leave early, 20% of your deposit stays in the room’s bonus pot for finishers and 80% returns to you immediately.',
            },
            {
              num: '4.',
              title: 'Finish and collect',
              desc: 'Once time is up, claim your full deposit back plus your share of any early-exit pot, and receive a Yeti Focus Pass as proof of the completed session.',
            },
          ].map((step) => (
            <li
              key={step.num}
              className="py-5 grid grid-cols-1 sm:grid-cols-[56px_220px_1fr] gap-2 sm:gap-6 items-baseline"
            >
              <span className="font-serif-editorial text-xl text-[#1F4E3D] font-medium">
                {step.num}
              </span>
              <span className="text-[15px] font-semibold text-[#16221D]">{step.title}</span>
              <span className="text-[14.5px] text-[#52605A] leading-relaxed">{step.desc}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* What Each Status Means (Clean Table) */}
      <section id="guide-statuses" className="scroll-mt-24 pt-10 border-t border-[#E2DDD2]">
        <div className="max-w-2xl mb-6">
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#16221D]">
            What each status means
          </h2>
          <p className="text-[15px] text-[#52605A] mt-2 leading-relaxed">
            At every point in a study round, your room shows one clear status.
          </p>
        </div>

        <div className="overflow-x-auto border-y border-[#E2DDD2]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD2] text-xs font-semibold text-[#16221D]">
                <th className="py-3.5 pr-4">Status</th>
                <th className="py-3.5 px-4">Who Sees It</th>
                <th className="py-3.5 pl-4">What Happens Next</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD2] text-[14px]">
              <tr>
                <td className="py-4 pr-4 font-medium text-[#16221D] whitespace-nowrap">
                  Open Room
                </td>
                <td className="py-4 px-4 text-[#52605A]">Anyone browsing study rooms</td>
                <td className="py-4 pl-4 text-[#52605A]">
                  Place the room&apos;s SUI deposit to start your countdown timer.
                </td>
              </tr>
              <tr>
                <td className="py-4 pr-4 font-medium text-[#1F4E3D] whitespace-nowrap">
                  In Session
                </td>
                <td className="py-4 px-4 text-[#52605A]">Participants with an active timer</td>
                <td className="py-4 pl-4 text-[#52605A]">
                  Stay until 00:00 for a full refund, or exit early and leave 20% in the pot.
                </td>
              </tr>
              <tr>
                <td className="py-4 pr-4 font-medium text-[#B45309] whitespace-nowrap">
                  Finished Early
                </td>
                <td className="py-4 px-4 text-[#52605A]">Anyone who clicked Leave Early</td>
                <td className="py-4 pl-4 text-[#52605A]">
                  80% of your deposit returns right away; 20% stays in the room bonus pot.
                </td>
              </tr>
              <tr>
                <td className="py-4 pr-4 font-medium text-[#16221D] whitespace-nowrap">
                  Completed &amp; Settled
                </td>
                <td className="py-4 px-4 text-[#52605A]">Participants whose timer reached 00:00</td>
                <td className="py-4 pl-4 text-[#52605A]">
                  Collect 100% of your deposit plus your equal share of any early-exit bonus.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* What This App Does and Does Not Do (Two Side-by-Side Plain Columns) */}
      <section id="guide-boundaries" className="scroll-mt-24 pt-10 border-t border-[#E2DDD2]">
        <div className="max-w-2xl mb-8">
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#16221D]">
            What this app does and does not do
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#1F4E3D] pb-2 border-b border-[#E2DDD2]">
              What it does
            </h3>
            <ul className="space-y-3 text-[14.5px] text-[#52605A] leading-relaxed">
              <li>• Tracks timed focus rooms (2-minute, 25-minute, and 50-minute blocks).</li>
              <li>• Holds each participant&apos;s refundable SUI deposit safely for that room.</li>
              <li>• Rewards finishers with an equal share of any early-exit pot.</li>
              <li>• Gives you a Yeti Focus Pass for every session you complete.</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#16221D] pb-2 border-b border-[#E2DDD2]">
              What it does not do
            </h3>
            <ul className="space-y-3 text-[14.5px] text-[#52605A] leading-relaxed">
              <li>• Does not promise guaranteed investment profits or passive returns.</li>
              <li>• Does not force long lockups—your deposit only lasts as long as your sprint.</li>
              <li>• Does not require you to understand blockchain jargon just to use the timer.</li>
              <li>• Does not track your browser tabs or install invasive screen-monitoring tools.</li>
              <li>• Has not been security audited. It is a hackathon prototype running on Sui Testnet.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Plain-English FAQ */}
      <section id="guide-faq" className="scroll-mt-24 pt-10 border-t border-[#E2DDD2]">
        <div className="max-w-2xl mb-8">
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#16221D]">
            Common questions
          </h2>
        </div>

        <dl className="divide-y divide-[#E2DDD2] border-y border-[#E2DDD2]">
          {[
            {
              q: 'What happens if I close my tab or lose internet during a session?',
              a: 'Your deposit stays safe. Your session end time is stored on the Sui network clock, not inside your browser tab. If your laptop goes to sleep or your Wi-Fi drops, you can return after the timer finishes and still claim your full deposit and any earned share.',
            },
            {
              q: 'Where does extra SUI in the pot come from?',
              a: 'Extra SUI only comes from people in the same study room who decide to leave before their timer finishes. When someone leaves early, 80% of their deposit goes back to them and 20% stays in that room’s bonus pot for the people who finish.',
            },
            {
              q: 'Do I need real money to try it?',
              a: 'No. The app runs on Sui Testnet, where SUI has no real-world value. Get free testnet SUI from the Sui faucet (linked in the footer), connect a Sui wallet set to Testnet, and join the 2-minute quick test room. Every deposit and payout is a real on-chain transaction you can open on Suiscan.',
            },
            {
              q: 'How do I view the Move contract and setup steps if I am a developer?',
              a: 'Everything technical is tucked right below in the “For Builders (Technical Notes)” section so everyday students aren’t distracted by code.',
            },
          ].map((item) => (
            <div key={item.q} className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8">
              <dt className="md:col-span-5 text-[15px] font-semibold text-[#16221D]">
                {item.q}
              </dt>
              <dd className="md:col-span-7 text-[14.5px] text-[#52605A] leading-relaxed">
                {item.a}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Collapsible For Builders (Technical Notes) at the very bottom */}
      <section id="guide-builders" className="scroll-mt-24 pt-10 border-t border-[#E2DDD2]">
        <button
          type="button"
          onClick={() => setBuildersOpen((prev) => !prev)}
          aria-expanded={buildersOpen}
          className="w-full flex items-center justify-between py-3 text-left group"
        >
          <div>
            <div className="text-xs font-medium text-[#52605A]">Optional developer appendix</div>
            <h2 className="font-serif-editorial text-2xl font-medium text-[#16221D] group-hover:text-[#1F4E3D] transition-colors">
              For Builders (Developer &amp; Contract Reference)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4E3D] shrink-0">
            <span>{buildersOpen ? 'Hide technical notes' : 'Show Move contract & CLI'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                buildersOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {buildersOpen && (
          <div className="mt-6 space-y-8 pt-6 border-t border-[#E2DDD2]">
            <p className="text-sm text-[#52605A] max-w-2xl leading-relaxed">
              Under the hood, each room is a Sui shared object (
              <code className="font-mono text-xs text-[#16221D]">Room</code>) holding{' '}
              <code className="font-mono text-xs text-[#16221D]">Balance&lt;SUI&gt;</code> for
              deposits and for the early-exit bonus. Each participant holds an owned{' '}
              <code className="font-mono text-xs text-[#16221D]">SessionTicket</code> whose end time
              is set from the Sui Clock{' '}
              <code className="font-mono text-xs text-[#16221D]">0x6</code> when they join, and
              receives a <code className="font-mono text-xs text-[#16221D]">YetiFocusPass</code>{' '}
              when they claim. Package on Sui Testnet:{' '}
              <a
                href={`https://suiscan.xyz/testnet/object/${YETI_PACKAGE_ID}`}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-[#1F4E3D] hover:underline break-all"
              >
                {YETI_PACKAGE_ID}
              </a>
              . This is a hackathon prototype and has not been audited.
            </p>

            {/* Move Structs */}
            <div className="rounded-sm border border-[#E2DDD2] bg-[#FFFFFF] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#E2DDD2] bg-[#EFECE4]/60 flex items-center justify-between">
                <span className="font-mono text-xs text-[#52605A]">sources/yeti_study_lodge.move</span>
                <CopySmall text={BUILDER_STRUCTS} label="Copy Move" />
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono text-[#16221D] leading-relaxed">
                <code>{BUILDER_STRUCTS}</code>
              </pre>
            </div>

            {/* Entry Functions Table */}
            <div className="overflow-x-auto border-y border-[#E2DDD2]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2DDD2] text-[#16221D] font-semibold">
                    <th className="py-3 pr-4">Move Entry Function</th>
                    <th className="py-3 px-4">Key Arguments</th>
                    <th className="py-3 pl-4">Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DDD2] text-[#52605A]">
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[#1F4E3D]">create_room</td>
                    <td className="py-3 px-4 font-mono">name, duration_ms, stake_mist</td>
                    <td className="py-3 pl-4">Creates and shares a new Room object</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[#1F4E3D]">join</td>
                    <td className="py-3 px-4 font-mono">&amp;mut Room, Coin&lt;SUI&gt;, &amp;Clock</td>
                    <td className="py-3 pl-4">Deposits exactly the room stake and gives you a SessionTicket</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[#B45309]">leave_early</td>
                    <td className="py-3 px-4 font-mono">&amp;mut Room, SessionTicket, &amp;Clock</td>
                    <td className="py-3 pl-4">Before the timer ends: returns 80%, moves 20% to the bonus pot</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[#1F4E3D]">claim</td>
                    <td className="py-3 px-4 font-mono">&amp;mut Room, SessionTicket, &amp;Clock</td>
                    <td className="py-3 pl-4">After the timer ends: returns 100% plus an equal share of the bonus pot, and mints a YetiFocusPass</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* PTB + CLI */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-sm border border-[#E2DDD2] bg-[#FFFFFF] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#E2DDD2] bg-[#EFECE4]/60 flex items-center justify-between">
                  <span className="font-mono text-xs text-[#52605A]">@mysten/sui PTB Example</span>
                  <CopySmall text={BUILDER_PTB} label="Copy TypeScript" />
                </div>
                <pre className="p-4 overflow-x-auto text-xs font-mono text-[#16221D] leading-relaxed">
                  <code>{BUILDER_PTB}</code>
                </pre>
              </div>

              <div className="rounded-sm border border-[#E2DDD2] bg-[#FFFFFF] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#E2DDD2] bg-[#EFECE4]/60 flex items-center justify-between">
                  <span className="font-mono text-xs text-[#52605A]">Test &amp; Publish CLI</span>
                  <CopySmall text={BUILDER_CLI} label="Copy Commands" />
                </div>
                <pre className="p-4 overflow-x-auto text-xs font-mono text-[#16221D] leading-relaxed">
                  <code>{BUILDER_CLI}</code>
                </pre>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );

  // MODE B: Dedicated "Plain Guide" layout (mode === 'guide') patterned after GidaLink Trust /docs screenshot
  if (mode === 'guide') {
    return (
      <main className="max-w-290 mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24">
        {/* Top Documentation Heading */}
        <header className="max-w-3xl pb-10">
          <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#52605A] mb-3">
            Plain Guide
          </div>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl font-normal text-[#16221D] leading-[1.08] tracking-tight">
            How Yeti Study Lodge{' '}
            <em className="italic text-[#1F4E3D] font-normal">earns focus.</em>
          </h1>
          <p className="text-[15.5px] text-[#52605A] mt-4 leading-relaxed max-w-2xl">
            A plain-language guide to how study rooms work, what happens to your SUI deposit,
            how early exits fund finishers, and how you can try it in two minutes.
          </p>
        </header>

        {/* Left Hairline TOC + Right Prose Column (matches GidaLink /docs) */}
        <div className="grid grid-cols-1 lg:grid-cols-[230px_1fr] gap-10 lg:gap-14 items-start pt-2">
          <aside className="hidden lg:block sticky top-24">
            <nav
              aria-label="Guide sections"
              className="border-l border-[#E2DDD2] pl-4 space-y-2.5"
            >
              {GUIDE_TOC.map((item) => {
                const active = activeGuideId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`block text-left text-[13px] transition-colors ${
                      active
                        ? 'text-[#1F4E3D] font-semibold'
                        : 'text-[#52605A] hover:text-[#16221D]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="mt-8 pt-6 border-t border-[#E2DDD2]">
              <button
                type="button"
                onClick={onOpenStudyRoom}
                className="w-full h-9 px-3 rounded-sm bg-[#1F4E3D] hover:bg-[#173D2F] text-[#FFFFFF] text-xs font-medium transition-colors"
              >
                Open the study room →
              </button>
            </div>
          </aside>

          <div className="min-w-0 space-y-12">
            {/* Overview Block */}
            <section id="guide-overview" className="scroll-mt-24 space-y-4 max-w-2xl">
              <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#16221D]">
                Overview
              </h2>
              <p className="text-[15px] text-[#52605A] leading-relaxed">
                Yeti Study Lodge is a quiet study accountability space built on Sui. Anyone can
                open a room or join an existing timer. What makes it work is simple: every student
                places a temporary SUI deposit when their clock starts.
              </p>
              <ul className="space-y-2 text-[14.5px] text-[#52605A] leading-relaxed pt-1">
                <li>• Finish the timer and reclaim 100% of your SUI deposit.</li>
                <li>• Split any bonus SUI left behind by people who quit early.</li>
                <li>• Leave early at any moment—80% returns immediately and 20% stays in the pot.</li>
              </ul>
            </section>

            {PlainSections}
          </div>
        </div>
      </main>
    );
  }

  // MODE A: Default "How It Works" Landing Flow with live animated atmosphere + Enter Study Room CTA
  return (
    <main className="pb-24">
      {/* ANIMATED HERO SECTION */}
      <section className="relative border-b border-[#E2DDD2] overflow-hidden">
        <HeroAtmosphere />

        <div className="relative max-w-290 mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-14 text-center">
          <div className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#52605A]">
            Calm Study Accountability on Sui
          </div>

          <h1
            className="font-serif-editorial text-4xl sm:text-5xl lg:text-[58px] font-normal text-[#16221D] leading-[1.06] tracking-tight mt-4 max-w-3xl mx-auto"
            style={{ textWrap: 'balance' }}
          >
            Put real focus behind{' '}
            <em className="italic text-[#1F4E3D] font-normal">every study session.</em>
          </h1>

          <p className="text-[15.5px] sm:text-base text-[#52605A] leading-relaxed max-w-xl mx-auto mt-4">
            Place a small SUI deposit into a timed study room. Finish the clock to get 100% back
            plus a share from anyone who quits early; leave early and 20% stays in the pot.
          </p>

          {/* Primary Enter CTA */}
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onSelectRoomAndOpen(heroRoom?.id || rooms[0].id)}
              className="h-11 px-6 rounded-full bg-[#1F4E3D] hover:bg-[#173D2F] text-[#FFFFFF] text-sm font-medium transition-colors inline-flex items-center gap-2 shadow-sm"
            >
              <span>Enter Study Room</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeView('guide', 'guide-overview')}
              className="h-11 px-5 rounded-full bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] border border-[#E2DDD2] text-sm font-medium text-[#16221D] transition-colors"
            >
              Read Plain Guide
            </button>
          </div>

          <div className="mt-3 text-[11px] text-[#52605A]">
            Press <kbd className="px-1.5 py-0.5 rounded bg-[#FFFFFF] border border-[#E2DDD2] font-mono text-[10px] text-[#16221D]">Enter</kbd> to launch the study dashboard · Runs on Sui Testnet
          </div>

          {/* Room Preset Pill Strip (inspired by tool selector bar) */}
          <div className="mt-9 inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-full bg-[#FFFFFF]/95 border border-[#E2DDD2] shadow-xs">
            {rooms.slice(0, 3).map((room) => {
              const active = heroPresetId === room.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setHeroPresetId(room.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1F4E3D] text-[#FFFFFF]'
                      : 'text-[#52605A] hover:text-[#16221D]'
                  }`}
                >
                  {room.title} · {room.stakeSui} SUI
                </button>
              );
            })}
          </div>

          {/* Crisp Interactive Room Preview Card Peek */}
          {heroRoom && (
            <div className="mt-6 max-w-3xl mx-auto bg-[#FFFFFF]/95 backdrop-blur-xs border border-[#E2DDD2] rounded-md shadow-sm overflow-hidden text-left">
              <div className="px-5 py-3 border-b border-[#E2DDD2] flex items-center justify-between text-xs bg-[#EFECE4]/40">
                <span className="font-medium text-[#16221D]">
                  Live Cohort Preview · {heroRoom.title}
                </span>
                <span className="font-mono tabular-nums text-[#1F4E3D]">
                  {formatDurationBadge(heroRoom.durationSeconds)} timer
                </span>
              </div>

              <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-4 border-b sm:border-b-0 sm:border-r border-[#E2DDD2] pb-4 sm:pb-0 sm:pr-5">
                  <div className="text-[11px] text-[#52605A]">Countdown</div>
                  <div className="font-mono tabular-nums text-3xl font-medium text-[#16221D] mt-1">
                    {formatCountdown(heroRoom.durationSeconds)}
                  </div>
                  <div className="text-[11px] text-[#52605A] mt-1">
                    {heroRoom.activeStakers} studying right now
                  </div>
                </div>

                <div className="sm:col-span-5 grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-[11px] text-[#52605A]">Room Pot</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-[#16221D] mt-0.5">
                      {heroRoom.vaultSui.toFixed(2)} SUI
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#52605A]">Early-Exit Bonus</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-[#1F4E3D] mt-0.5">
                      +{heroRoom.forfeitPoolSui.toFixed(2)} SUI
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-3 flex sm:justify-end">
                  <button
                    type="button"
                    onClick={() => onSelectRoomAndOpen(heroRoom.id)}
                    className="w-full sm:w-auto h-9 px-4 rounded-sm bg-[#1F4E3D] hover:bg-[#173D2F] text-[#FFFFFF] text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    Join Room →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Open Plain-English Sections Below Hero */}
      <div className="max-w-310 mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {PlainSections}
      </div>
    </main>
  );
};