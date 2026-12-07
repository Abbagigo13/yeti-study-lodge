import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppMode,
  DurationPreset,
  LedgerEvent,
  SessionTicket,
  SettlementReceipt,
  StudyRoom,
  ToastMessage,
  ViewTab,
  WalletState,
  YetiFocusPass,
} from './types/lodge';
import {
  connectWalletProvider,
  createInitialFocusPass,
  createInitialLedger,
  createInitialRooms,
  fetchSuiTestnetClockMs,
  fetchTestnetBalance,
  generateSuiObjectId,
  generateTxDigest,
  shortenAddress,
} from './lib/suiService';
import { lofiAudio } from './lib/lofiAudio';
import { TopNav } from './components/TopNav';
import { EditorialLandingAndGuide } from './components/EditorialLandingAndGuide';
import { StudyRoomView } from './components/StudyRoomView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CreateRoomModal } from './components/CreateRoomModal';
import { WalletModal } from './components/WalletModal';
import { ToastContainer } from './components/ToastContainer';
import { SiteFooter } from './components/SiteFooter';

export default function App() {
  const [activeView, setActiveView] = useState<ViewTab>('how');
  const [appMode, setAppMode] = useState<AppMode>('simulated');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioVolume, setAudioVolume] = useState<number>(() => lofiAudio.getVolume());

  const [wallet, setWallet] = useState<WalletState>({
    connected: false,
    provider: null,
    address: '',
    balanceSui: 0,
  });

  const [rooms, setRooms] = useState<StudyRoom[]>(() => createInitialRooms());
  const [selectedRoomId, setSelectedRoomId] = useState<string>('room-midnight-lofi');
  const [activeTicket, setActiveTicket] = useState<SessionTicket | null>(null);
  const [focusPass, setFocusPass] = useState<YetiFocusPass>(() => createInitialFocusPass());
  const [ledgerEvents, setLedgerEvents] = useState<LedgerEvent[]>(() => createInitialLedger());

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [inlineReceipt, setInlineReceipt] = useState<SettlementReceipt | null>(null);
  const [bonusHighlightKey, setBonusHighlightKey] = useState(0);
  const [scrollTarget, setScrollTarget] = useState<{ id: string; nonce: number } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'emerald') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      lofiAudio.stop();
    };
  }, []);

  // Pressing Enter on the landing page ("how") launches directly into the Study Room dashboard
  useEffect(() => {
    if (activeView !== 'how' || createRoomOpen || walletModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') return;
      setActiveView('room');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, createRoomOpen, walletModalOpen]);

  const handleNavigateView = useCallback((view: ViewTab, sectionId?: string) => {
    setActiveView(view);
    if (sectionId) {
      setScrollTarget({ id: sectionId, nonce: Date.now() });
    } else {
      setScrollTarget(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const secondsRemaining = useMemo(() => {
    if (!activeTicket || activeTicket.status !== 'active') return 0;
    return Math.max(0, Math.ceil((activeTicket.unlockTimeMs - nowMs) / 1000));
  }, [activeTicket, nowMs]);

  const handleToggleAudio = async () => {
    const nextState = await lofiAudio.toggle();
    setAudioPlaying(nextState);
  };

  const handleChangeAudioVolume = (vol: number) => {
    setAudioVolume(vol);
    lofiAudio.setVolume(vol);
  };

  const handleChangeMode = async (mode: AppMode) => {
    setAppMode(mode);
    if (mode === 'testnet') {
      const clockMs = await fetchSuiTestnetClockMs();
      if (wallet.connected && wallet.provider !== 'demo') {
        const bal = await fetchTestnetBalance(wallet.address);
        if (bal !== null) {
          setWallet((prev) => ({ ...prev, balanceSui: bal }));
        }
      }
      pushToast(
        'Switched to Sui Testnet',
        clockMs
          ? `Connected to Testnet network clock (${new Date(clockMs).toLocaleTimeString()}).`
          : 'Sui Testnet mode active.',
        'emerald'
      );
    } else {
      pushToast(
        'Switched to Demo Mode',
        'Instant local simulation active with zero gas fees.',
        'emerald'
      );
    }
  };

  const handleConnectWallet = async (provider: 'demo' | 'slush' | 'sui') => {
    const { wallet: nextWallet, note } = await connectWalletProvider(provider, appMode);
    setWallet(nextWallet);
    setFocusPass((prev) => ({ ...prev, ownerAddress: nextWallet.address }));
    pushToast('Wallet Connected', note, 'emerald');
  };

  const handleDisconnectWallet = () => {
    setWallet({ connected: false, provider: null, address: '', balanceSui: 0 });
    pushToast('Wallet Disconnected', 'Connect a Demo or Sui Wallet to join a room.', 'amber');
  };

  const handleCreateRoom = (payload: {
    title: string;
    subtitle: string;
    durationSeconds: DurationPreset;
    stakeSui: number;
  }) => {
    const host = wallet.connected
      ? shortenAddress(wallet.address, 6, 4)
      : '0x7a9f...3e1c';
    const newRoom: StudyRoom = {
      id: `room-${Date.now()}`,
      objectId: generateSuiObjectId(payload.title),
      title: payload.title,
      subtitle: payload.subtitle,
      durationSeconds: payload.durationSeconds,
      stakeSui: payload.stakeSui,
      activeStakers: 1,
      bailedCount: 0,
      vaultSui: payload.stakeSui,
      forfeitPoolSui: 0,
      createdAtMs: Date.now(),
      hostAddress: host,
    };

    const digest = generateTxDigest();
    setRooms((prev) => [newRoom, ...prev]);
    setSelectedRoomId(newRoom.id);
    setLedgerEvents((prev) => [
      {
        id: `evt-${Date.now()}`,
        roomId: newRoom.id,
        roomTitle: newRoom.title,
        type: 'create',
        actor: host,
        amountSui: newRoom.stakeSui,
        timestampMs: Date.now(),
        txDigest: digest,
      },
      ...prev,
    ]);
    pushToast('Room Opened', `"${newRoom.title}" (${newRoom.stakeSui} SUI deposit) is ready.`, 'emerald');
  };

  const handleStakeAndMint = (room: StudyRoom) => {
    if (!wallet.connected) {
      setWalletModalOpen(true);
      pushToast('Connect a Wallet First', 'Choose the Demo Wallet or a Sui browser wallet to deposit.', 'amber');
      return;
    }
    if (wallet.balanceSui < room.stakeSui) {
      pushToast(
        'Insufficient Balance',
        `You need ${room.stakeSui} SUI to join this room.`,
        'amber'
      );
      return;
    }

    const startedAtMs = Date.now();
    const unlockTimeMs = startedAtMs + room.durationSeconds * 1000;
    const digest = generateTxDigest();
    const ticketId = generateSuiObjectId(room.id + startedAtMs);

    setWallet((prev) => ({
      ...prev,
      balanceSui: Number((prev.balanceSui - room.stakeSui).toFixed(4)),
    }));

    setRooms((prev) =>
      prev.map((r) =>
        r.id === room.id
          ? {
              ...r,
              activeStakers: r.activeStakers + 1,
              vaultSui: Number((r.vaultSui + room.stakeSui).toFixed(4)),
            }
          : r
      )
    );

    setInlineReceipt(null);
    setActiveTicket({
      objectId: ticketId,
      roomId: room.id,
      ownerAddress: wallet.address,
      stakeSui: room.stakeSui,
      startedAtMs,
      unlockTimeMs,
      durationSeconds: room.durationSeconds,
      status: 'active',
      txDigest: digest,
    });
    setNowMs(startedAtMs);

    setLedgerEvents((prev) => [
      {
        id: `evt-${startedAtMs}`,
        roomId: room.id,
        roomTitle: room.title,
        type: 'join',
        actor: shortenAddress(wallet.address, 6, 4),
        amountSui: room.stakeSui,
        timestampMs: startedAtMs,
        txDigest: digest,
      },
      ...prev,
    ]);

    pushToast(
      'Session Started',
      `Deposited ${room.stakeSui} SUI. Stay until 00:00 to reclaim 100% plus any early-exit share.`,
      'emerald'
    );
  };

  const handleBailEarly = () => {
    if (!activeTicket || activeTicket.status !== 'active') return;
    const room = rooms.find((r) => r.id === activeTicket.roomId);
    if (!room) return;

    const slashAmount = Number((activeTicket.stakeSui * 0.2).toFixed(4));
    const refundAmount = Number((activeTicket.stakeSui * 0.8).toFixed(4));
    const digest = generateTxDigest();
    const ts = Date.now();

    setWallet((prev) => ({
      ...prev,
      balanceSui: Number((prev.balanceSui + refundAmount).toFixed(4)),
    }));

    setRooms((prev) =>
      prev.map((r) =>
        r.id === room.id
          ? {
              ...r,
              activeStakers: Math.max(1, r.activeStakers - 1),
              bailedCount: r.bailedCount + 1,
              vaultSui: Math.max(0, Number((r.vaultSui - activeTicket.stakeSui).toFixed(4))),
              forfeitPoolSui: Number((r.forfeitPoolSui + slashAmount).toFixed(4)),
            }
          : r
      )
    );

    setActiveTicket(null);
    setBonusHighlightKey((k) => k + 1);

    setLedgerEvents((prev) => [
      {
        id: `evt-${ts}`,
        roomId: room.id,
        roomTitle: room.title,
        type: 'bail',
        actor: shortenAddress(wallet.address || '0x7a9f...3e1c', 6, 4),
        amountSui: refundAmount,
        forfeitDeltaSui: slashAmount,
        timestampMs: ts,
        txDigest: digest,
      },
      ...prev,
    ]);

    pushToast(
      'Left Room Early',
      `${refundAmount.toFixed(2)} SUI returned to your wallet · ${slashAmount.toFixed(2)} SUI stayed in the room pot.`,
      'amber'
    );
  };

  const handleSimulateOtherBail = (room: StudyRoom) => {
    const slashAmount = Number((room.stakeSui * 0.2).toFixed(4));
    const refundAmount = Number((room.stakeSui * 0.8).toFixed(4));
    const digest = generateTxDigest();
    const ts = Date.now();
    const mockActor = `0x${Math.floor(1000 + Math.random() * 8999).toString(16)}...${Math.floor(
      1000 + Math.random() * 8999
    ).toString(16)}`;

    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== room.id) return r;
        const nextStakers = r.activeStakers > 2 ? r.activeStakers - 1 : r.activeStakers;
        return {
          ...r,
          activeStakers: nextStakers,
          bailedCount: r.bailedCount + 1,
          forfeitPoolSui: Number((r.forfeitPoolSui + slashAmount).toFixed(4)),
        };
      })
    );

    setBonusHighlightKey((k) => k + 1);

    setLedgerEvents((prev) => [
      {
        id: `evt-${ts}-${Math.random()}`,
        roomId: room.id,
        roomTitle: room.title,
        type: 'bail',
        actor: mockActor,
        amountSui: refundAmount,
        forfeitDeltaSui: slashAmount,
        timestampMs: ts,
        txDigest: digest,
      },
      ...prev,
    ]);

    pushToast(
      'Another Student Left Early',
      `+${slashAmount.toFixed(2)} SUI added to "${room.title}" Early-Exit Bonus.`,
      'emerald'
    );
  };

  const handleFastForwardDemo = () => {
    if (!activeTicket || activeTicket.status !== 'active') return;
    const now = Date.now();
    setActiveTicket((prev) =>
      prev
        ? {
            ...prev,
            unlockTimeMs: now + 10 * 1000,
            startedAtMs: now - (prev.durationSeconds - 10) * 1000,
          }
        : null
    );
    setNowMs(now);
    pushToast('Demo Timer Fast-Forwarded', '10 seconds remaining until payout.', 'emerald');
  };

  const handleClaimSettlement = () => {
    if (!activeTicket || activeTicket.status !== 'active') return;
    const room = rooms.find((r) => r.id === activeTicket.roomId);
    if (!room) return;

    const proRataYield = Number(
      (room.forfeitPoolSui / Math.max(1, room.activeStakers)).toFixed(4)
    );
    const totalPayout = Number((activeTicket.stakeSui + proRataYield).toFixed(4));
    const minutesAdded = Math.max(1, Math.round(activeTicket.durationSeconds / 60));
    const digest = generateTxDigest();
    const ts = Date.now();

    setWallet((prev) => ({
      ...prev,
      balanceSui: Number((prev.balanceSui + totalPayout).toFixed(4)),
    }));

    setRooms((prev) =>
      prev.map((r) =>
        r.id === room.id
          ? {
              ...r,
              activeStakers: Math.max(1, r.activeStakers - 1),
              vaultSui: Math.max(0, Number((r.vaultSui - activeTicket.stakeSui).toFixed(4))),
              forfeitPoolSui: Math.max(
                0,
                Number((r.forfeitPoolSui - proRataYield).toFixed(4))
              ),
            }
          : r
      )
    );

    setFocusPass((prev) => ({
      ...prev,
      totalFocusMinutes: prev.totalFocusMinutes + minutesAdded,
      completedSessions: prev.completedSessions + 1,
      currentStreak: prev.currentStreak + 1,
      totalYieldEarnedSui: Number((prev.totalYieldEarnedSui + proRataYield).toFixed(4)),
    }));

    setLedgerEvents((prev) => [
      {
        id: `evt-${ts}`,
        roomId: room.id,
        roomTitle: room.title,
        type: 'settle',
        actor: shortenAddress(wallet.address || '0x7a9f...3e1c', 6, 4),
        amountSui: totalPayout,
        timestampMs: ts,
        txDigest: digest,
      },
      ...prev,
    ]);

    setInlineReceipt({
      roomTitle: room.title,
      principalReturnedSui: activeTicket.stakeSui,
      forfeitYieldSui: proRataYield,
      totalPayoutSui: totalPayout,
      minutesAdded,
      txDigest: digest,
      settledAtMs: ts,
      passObjectId: focusPass.objectId,
    });

    setActiveTicket(null);
    pushToast(
      'Deposit & Share Claimed',
      `Returned ${totalPayout.toFixed(3)} SUI to your wallet.`,
      'emerald'
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#16221D] flex flex-col">
      <TopNav
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        appMode={appMode}
        onChangeMode={handleChangeMode}
        wallet={wallet}
        onOpenWalletModal={() => setWalletModalOpen(true)}
      />

      <div className="flex-1">
        {activeView === 'room' ? (
          <StudyRoomView
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            onSelectRoom={setSelectedRoomId}
            onOpenCreateRoom={() => setCreateRoomOpen(true)}
            activeTicket={activeTicket}
            secondsRemaining={secondsRemaining}
            nowMs={nowMs}
            onStakeAndMint={handleStakeAndMint}
            onBailEarly={handleBailEarly}
            onClaimSettlement={handleClaimSettlement}
            onSimulateOtherBail={handleSimulateOtherBail}
            onFastForwardDemo={handleFastForwardDemo}
            focusPass={focusPass}
            ledgerEvents={ledgerEvents}
            wallet={wallet}
            appMode={appMode}
            audioPlaying={audioPlaying}
            audioVolume={audioVolume}
            onToggleAudio={handleToggleAudio}
            onChangeAudioVolume={handleChangeAudioVolume}
            inlineReceipt={inlineReceipt}
            onDismissReceipt={() => setInlineReceipt(null)}
            bonusHighlightKey={bonusHighlightKey}
          />
        ) : (
          <EditorialLandingAndGuide
            mode={activeView}
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            onSelectRoomAndOpen={(id) => {
              setSelectedRoomId(id);
              handleNavigateView('room');
            }}
            onOpenStudyRoom={() => handleNavigateView('room')}
            onChangeView={handleNavigateView}
            scrollTarget={scrollTarget}
          />
        )}
      </div>

      <SiteFooter
        onNavigateView={handleNavigateView}
        onSelectRoomAndEnter={(roomId) => {
          setSelectedRoomId(roomId);
          handleNavigateView('room');
        }}
      />

      <MobileBottomNav
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <CreateRoomModal
        open={createRoomOpen}
        onClose={() => setCreateRoomOpen(false)}
        onCreate={handleCreateRoom}
      />

      <WalletModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        wallet={wallet}
        appMode={appMode}
        onChangeMode={handleChangeMode}
        onConnect={handleConnectWallet}
        onDisconnect={handleDisconnectWallet}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
