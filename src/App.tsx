import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useCurrentAccount,
  useCurrentWallet,
  useDAppKit,
  useWallets,
} from '@mysten/dapp-kit-react';
import {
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
import { shortenAddress } from './lib/suiService';
import {
  chainBalanceSui,
  chainClaim,
  chainClockMs,
  chainCreateRoom,
  chainJoinRoom,
  chainLeaveEarly,
  chainOwnedPasses,
  chainOwnedTickets,
  chainRoomSnapshot,
} from './lib/suiChain';
import { loadLiveRooms, saveCreatedLiveRoom } from './lib/testnetRooms';
import { lofiAudio } from './lib/lofiAudio';
import { TopNav } from './components/TopNav';
import { EditorialLandingAndGuide } from './components/EditorialLandingAndGuide';
import { StudyRoomView } from './components/StudyRoomView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CreateRoomModal } from './components/CreateRoomModal';
import { WalletModal } from './components/WalletModal';
import { ToastContainer } from './components/ToastContainer';
import { SiteFooter } from './components/SiteFooter';

function errorText(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  return m.length > 160 ? `${m.slice(0, 160)}…` : m;
}

export default function App() {
  const dAppKit = useDAppKit();
  const account = useCurrentAccount();
  const currentWallet = useCurrentWallet();
  const installedWallets = useWallets();

  const [activeView, setActiveView] = useState<ViewTab>('how');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioVolume, setAudioVolume] = useState<number>(() => lofiAudio.getVolume());

  const [wallet, setWallet] = useState<WalletState>({
    connected: false,
    provider: null,
    address: '',
    balanceSui: 0,
  });

  // Real study rooms on Sui testnet (plus any this browser created).
  const [rooms, setRooms] = useState<StudyRoom[]>(() => loadLiveRooms());
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    () => rooms[0]?.id ?? ''
  );
  const [activeTicket, setActiveTicket] = useState<SessionTicket | null>(null);
  const [focusPass, setFocusPass] = useState<YetiFocusPass>({
    ownerAddress: '',
    totalFocusMinutes: 0,
    completedSessions: 0,
  });
  const [ledgerEvents, setLedgerEvents] = useState<LedgerEvent[]>([]);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [inlineReceipt, setInlineReceipt] = useState<SettlementReceipt | null>(null);
  const [bonusHighlightKey, setBonusHighlightKey] = useState(0);
  const [scrollTarget, setScrollTarget] = useState<{ id: string; nonce: number } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [chainBusy, setChainBusy] = useState(false);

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

  const refreshPasses = useCallback(async (address: string) => {
    const totals = await chainOwnedPasses(address);
    if (totals) {
      setFocusPass({
        ownerAddress: address,
        completedSessions: totals.sessions,
        totalFocusMinutes: totals.minutes,
      });
    }
  }, []);

  const refreshRealBalance = useCallback(async (address: string) => {
    const bal = await chainBalanceSui(address);
    if (bal !== null) {
      setWallet((prev) => (prev.address === address ? { ...prev, balanceSui: bal } : prev));
    }
  }, []);

  // Keep the app's wallet state in sync with the wallet connected through dApp Kit.
  useEffect(() => {
    if (!account) {
      setWallet({ connected: false, provider: null, address: '', balanceSui: 0 });
      setActiveTicket(null);
      setFocusPass({ ownerAddress: '', totalFocusMinutes: 0, completedSessions: 0 });
      return;
    }
    let cancelled = false;
    const walletName = currentWallet?.name ?? '';
    (async () => {
      const bal = await chainBalanceSui(account.address);
      if (cancelled) return;
      setWallet({
        connected: true,
        provider: /slush/i.test(walletName) ? 'slush' : 'sui',
        address: account.address,
        balanceSui: bal ?? 0,
      });
      void refreshPasses(account.address);
    })();
    return () => {
      cancelled = true;
    };
  }, [account?.address, currentWallet?.name, refreshPasses]);

  // Pull the real room numbers (people inside, bonus pot) from Sui testnet.
  const refreshRooms = useCallback(async (list: StudyRoom[]) => {
    const snaps = await Promise.all(list.map((r) => chainRoomSnapshot(r.objectId)));
    setRooms((prev) =>
      prev.map((r) => {
        const i = list.findIndex((x) => x.id === r.id);
        const s = i >= 0 ? snaps[i] : null;
        return s
          ? { ...r, activeStakers: s.active, vaultSui: s.lockedSui, forfeitPoolSui: s.bonusSui }
          : r;
      })
    );
  }, []);

  useEffect(() => {
    void refreshRooms(rooms);
    const id = window.setInterval(() => void refreshRooms(rooms), 20000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms.length]);

  // Restore a running session (the ticket lives in the wallet) after a page reload.
  useEffect(() => {
    if (!wallet.connected) return;
    let cancelled = false;
    (async () => {
      const tickets = await chainOwnedTickets(wallet.address);
      if (cancelled) return;
      const found = tickets.find((t) => rooms.some((r) => r.objectId === t.roomId));
      if (!found) return;
      const room = rooms.find((r) => r.objectId === found.roomId);
      if (!room) return;
      setActiveTicket(
        (prev) =>
          prev ?? {
            objectId: found.ticketId,
            roomId: room.id,
            ownerAddress: wallet.address,
            stakeSui: found.depositSui,
            startedAtMs: found.startedMs,
            unlockTimeMs: found.endsMs,
            durationSeconds: room.durationSeconds,
            status: 'active',
            txDigest: '',
          }
      );
      setSelectedRoomId(room.id);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet.connected, wallet.address]);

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

  const handleConnectWallet = async (provider: 'slush' | 'sui') => {
    const target =
      installedWallets.find((w) =>
        provider === 'slush' ? /slush/i.test(w.name) : !/slush/i.test(w.name)
      ) ?? installedWallets[0];

    if (!target) {
      pushToast(
        'No Sui Wallet Found',
        'Install the Slush wallet extension (or another Sui wallet), then try again.',
        'amber'
      );
      return;
    }

    try {
      await dAppKit.connectWallet({ wallet: target });
      pushToast('Wallet Connected', `Connected ${target.name} on Sui Testnet.`, 'emerald');
    } catch (e) {
      pushToast('Wallet Not Connected', errorText(e), 'amber');
    }
  };

  const handleDisconnectWallet = async () => {
    try {
      await dAppKit.disconnectWallet();
    } catch {
      // Wallet may already be disconnected.
    }
    setActiveTicket(null);
    pushToast('Wallet Disconnected', 'Connect a Sui wallet to join a room.', 'amber');
  };

  const requireWallet = (): boolean => {
    if (wallet.connected) return true;
    setWalletModalOpen(true);
    pushToast(
      'Connect a Wallet First',
      'This app sends real Sui Testnet transactions. Connect Slush or another Sui wallet.',
      'amber'
    );
    return false;
  };

  const handleCreateRoom = async (payload: {
    title: string;
    subtitle: string;
    durationSeconds: DurationPreset;
    stakeSui: number;
  }) => {
    if (chainBusy || !requireWallet()) return;

    setChainBusy(true);
    let objectId = '';
    let digest = '';
    try {
      pushToast('Confirm in Your Wallet', 'Approve the room creation on Sui Testnet.', 'emerald');
      const res = await chainCreateRoom(payload.title, payload.durationSeconds, payload.stakeSui);
      if (!res.roomId) throw new Error('Room was created but its object ID was not found.');
      objectId = res.roomId;
      digest = res.digest;
    } catch (e) {
      pushToast('Room Not Created', errorText(e), 'coral');
      return;
    } finally {
      setChainBusy(false);
    }

    const newRoom: StudyRoom = {
      id: `live-${objectId}`,
      objectId,
      title: payload.title,
      subtitle: payload.subtitle,
      durationSeconds: payload.durationSeconds,
      stakeSui: payload.stakeSui,
      activeStakers: 0,
      bailedCount: 0,
      vaultSui: 0,
      forfeitPoolSui: 0,
      createdAtMs: Date.now(),
      hostAddress: shortenAddress(wallet.address, 6, 4),
    };

    saveCreatedLiveRoom(newRoom);
    setRooms((prev) => [newRoom, ...prev]);
    setSelectedRoomId(newRoom.id);
    setLedgerEvents((prev) => [
      {
        id: `evt-${Date.now()}`,
        roomId: newRoom.id,
        roomTitle: newRoom.title,
        type: 'create',
        actor: shortenAddress(wallet.address, 6, 4),
        amountSui: newRoom.stakeSui,
        timestampMs: Date.now(),
        txDigest: digest,
      },
      ...prev,
    ]);
    pushToast(
      'Room Opened',
      `"${newRoom.title}" (${newRoom.stakeSui} SUI deposit) is live on Sui Testnet.`,
      'emerald'
    );
    void refreshRealBalance(wallet.address);
  };

  const handleStakeAndMint = async (room: StudyRoom) => {
    if (chainBusy) return;
    if (!requireWallet()) return;

    // Keep a little SUI aside for network fees.
    const needed = room.stakeSui + 0.02;
    if (wallet.balanceSui < needed) {
      pushToast(
        'Insufficient Balance',
        `You need about ${needed.toFixed(2)} SUI (deposit plus network fee). Get free Testnet SUI from the faucet.`,
        'amber'
      );
      return;
    }

    let startedAtMs = Date.now();
    let unlockTimeMs = startedAtMs + room.durationSeconds * 1000;
    let digest = '';
    let ticketId = '';

    setChainBusy(true);
    try {
      pushToast('Confirm in Your Wallet', `Approve the ${room.stakeSui} SUI deposit.`, 'emerald');
      const res = await chainJoinRoom(room.objectId, room.stakeSui);
      digest = res.digest;
      if (!res.ticketId) throw new Error('Joined, but the session ticket was not found.');
      ticketId = res.ticketId;
      const tickets = await chainOwnedTickets(wallet.address);
      const t = tickets.find((x) => x.ticketId === res.ticketId);
      if (t) {
        startedAtMs = t.startedMs;
        unlockTimeMs = t.endsMs;
      }
    } catch (e) {
      pushToast('Deposit Not Sent', errorText(e), 'coral');
      return;
    } finally {
      setChainBusy(false);
    }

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
    setNowMs(Date.now());

    setLedgerEvents((prev) => [
      {
        id: `evt-${startedAtMs}`,
        roomId: room.id,
        roomTitle: room.title,
        type: 'join',
        actor: shortenAddress(wallet.address, 6, 4),
        amountSui: room.stakeSui,
        timestampMs: Date.now(),
        txDigest: digest,
      },
      ...prev,
    ]);

    pushToast(
      'Session Started',
      `Deposited ${room.stakeSui} SUI. Stay until 00:00 to reclaim 100% plus any early-exit share.`,
      'emerald'
    );

    void refreshRealBalance(wallet.address);
    void refreshRooms(rooms);
  };

  const handleBailEarly = async () => {
    if (chainBusy) return;
    if (!activeTicket || activeTicket.status !== 'active') return;
    const room = rooms.find((r) => r.id === activeTicket.roomId);
    if (!room) return;

    let digest = '';
    setChainBusy(true);
    try {
      pushToast('Confirm in Your Wallet', 'Approve leaving early (80% returns to you).', 'emerald');
      const res = await chainLeaveEarly(room.objectId, activeTicket.objectId);
      digest = res.digest;
    } catch (e) {
      pushToast('Could Not Leave Early', errorText(e), 'coral');
      return;
    } finally {
      setChainBusy(false);
    }

    const slashAmount = Number((activeTicket.stakeSui * 0.2).toFixed(4));
    const refundAmount = Number((activeTicket.stakeSui * 0.8).toFixed(4));
    const ts = Date.now();

    setActiveTicket(null);
    setBonusHighlightKey((k) => k + 1);

    setLedgerEvents((prev) => [
      {
        id: `evt-${ts}`,
        roomId: room.id,
        roomTitle: room.title,
        type: 'bail',
        actor: shortenAddress(wallet.address, 6, 4),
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

    void refreshRealBalance(wallet.address);
    void refreshRooms(rooms);
  };

  const handleClaimSettlement = async () => {
    if (chainBusy) return;
    if (!activeTicket || activeTicket.status !== 'active') return;
    const room = rooms.find((r) => r.id === activeTicket.roomId);
    if (!room) return;

    let proRataYield = 0;
    let digest = '';
    let passObjectId = '';

    setChainBusy(true);
    try {
      // The contract checks the Sui network clock, which can run a few seconds apart from this browser.
      const clock = await chainClockMs();
      if (clock !== null && clock < activeTicket.unlockTimeMs) {
        const wait = Math.ceil((activeTicket.unlockTimeMs - clock) / 1000);
        pushToast(
          'Almost There',
          `The Sui network clock needs about ${wait}s more. Try Claim again in a moment.`,
          'amber'
        );
        return;
      }
      // Read the bonus pot right before claiming so the receipt matches the contract.
      const snap = await chainRoomSnapshot(room.objectId);
      if (snap) {
        proRataYield = Number((snap.bonusSui / Math.max(1, snap.active)).toFixed(4));
      }
      pushToast('Confirm in Your Wallet', 'Approve claiming your deposit and share.', 'emerald');
      const res = await chainClaim(room.objectId, activeTicket.objectId);
      digest = res.digest;
      passObjectId = res.passId ?? '';
    } catch (e) {
      pushToast('Claim Not Sent', errorText(e), 'coral');
      return;
    } finally {
      setChainBusy(false);
    }

    const totalPayout = Number((activeTicket.stakeSui + proRataYield).toFixed(4));
    const minutesAdded = Math.max(1, Math.round(activeTicket.durationSeconds / 60));
    const ts = Date.now();

    setLedgerEvents((prev) => [
      {
        id: `evt-${ts}`,
        roomId: room.id,
        roomTitle: room.title,
        type: 'settle',
        actor: shortenAddress(wallet.address, 6, 4),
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
      passObjectId,
    });

    setActiveTicket(null);
    pushToast(
      'Deposit & Share Claimed',
      `Returned ${totalPayout.toFixed(3)} SUI to your wallet.`,
      'emerald'
    );

    void refreshRealBalance(wallet.address);
    void refreshRooms(rooms);
    void refreshPasses(wallet.address);
  };

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#16221D] flex flex-col">
      <TopNav
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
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
            focusPass={focusPass}
            ledgerEvents={ledgerEvents}
            wallet={wallet}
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
        onConnect={handleConnectWallet}
        onDisconnect={handleDisconnectWallet}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}