import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useCurrentAccount,
  useCurrentWallet,
  useDAppKit,
  useWallets,
} from '@mysten/dapp-kit-react';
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
  generateSuiObjectId,
  generateTxDigest,
  shortenAddress,
} from './lib/suiService';
import {
  chainBalanceSui,
  chainClaim,
  chainClockMs,
  chainCreateRoom,
  chainJoinRoom,
  chainLeaveEarly,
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
  const [appMode, setAppMode] = useState<AppMode>('simulated');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioVolume, setAudioVolume] = useState<number>(() => lofiAudio.getVolume());

  const [wallet, setWallet] = useState<WalletState>({
    connected: false,
    provider: null,
    address: '',
    balanceSui: 0,
  });

  // Two room lists: instant local simulation, and real rooms on Sui testnet.
  const [simRooms, setSimRooms] = useState<StudyRoom[]>(() => createInitialRooms());
  const [liveRooms, setLiveRooms] = useState<StudyRoom[]>(() => loadLiveRooms());
  const isLive = appMode === 'testnet';
  const rooms = isLive ? liveRooms : simRooms;
  const setRooms = isLive ? setLiveRooms : setSimRooms;
  const hasRealWallet = wallet.connected && wallet.provider !== 'demo';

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

  // Keep the app's wallet state in sync with the real wallet connected through dApp Kit.
  useEffect(() => {
    if (!account) {
      setWallet((prev) =>
        prev.provider === 'demo' || !prev.connected
          ? prev
          : { connected: false, provider: null, address: '', balanceSui: 0 }
      );
      return;
    }
    let cancelled = false;
    const walletName = currentWallet?.name ?? '';
    (async () => {
      const bal = await chainBalanceSui(account.address);
      if (cancelled) return;
      setWallet((prev) =>
        prev.provider === 'demo'
          ? prev
          : {
              connected: true,
              provider: /slush/i.test(walletName) ? 'slush' : 'sui',
              address: account.address,
              balanceSui: bal ?? prev.balanceSui,
            }
      );
      setFocusPass((prev) => ({ ...prev, ownerAddress: account.address }));
    })();
    return () => {
      cancelled = true;
    };
  }, [account?.address, currentWallet?.name]);

  // Pull the real room numbers (people inside, bonus pot) from Sui testnet.
  const refreshLiveRooms = useCallback(async (list: StudyRoom[]) => {
    const snaps = await Promise.all(list.map((r) => chainRoomSnapshot(r.objectId)));
    setLiveRooms((prev) =>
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
    if (!isLive) return;
    void refreshLiveRooms(liveRooms);
    const id = window.setInterval(() => void refreshLiveRooms(liveRooms), 20000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLive, liveRooms.length]);

  // Restore a running session (the ticket lives in the wallet) after a page reload.
  useEffect(() => {
    if (!isLive || !hasRealWallet) return;
    let cancelled = false;
    (async () => {
      const tickets = await chainOwnedTickets(wallet.address);
      if (cancelled) return;
      const found = tickets.find((t) => liveRooms.some((r) => r.objectId === t.roomId));
      if (!found) return;
      const room = liveRooms.find((r) => r.objectId === found.roomId);
      if (!room) return;
      setActiveTicket((prev) =>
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
  }, [isLive, hasRealWallet, wallet.address]);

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

  const refreshRealBalance = useCallback(async (address: string) => {
    const bal = await chainBalanceSui(address);
    if (bal !== null) {
      setWallet((prev) => (prev.address === address ? { ...prev, balanceSui: bal } : prev));
    }
  }, []);

  const handleChangeMode = async (mode: AppMode) => {
    if (mode === appMode) return;
    setAppMode(mode);
    setActiveTicket(null);
    setInlineReceipt(null);
    const target = mode === 'testnet' ? liveRooms : simRooms;
    if (target.length > 0) setSelectedRoomId(target[0].id);

    if (mode === 'testnet') {
      const clockMs = await chainClockMs();
      if (hasRealWallet) await refreshRealBalance(wallet.address);
      pushToast(
        'Switched to Sui Testnet',
        clockMs
          ? `Real transactions are on. Network clock: ${new Date(clockMs).toLocaleTimeString()}.`
          : 'Real transactions are on. Connect a Sui wallet to deposit.',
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
    if (provider === 'demo') {
      const { wallet: nextWallet, note } = await connectWalletProvider('demo', appMode);
      setWallet(nextWallet);
      setFocusPass((prev) => ({ ...prev, ownerAddress: nextWallet.address }));
      pushToast('Wallet Connected', note, 'emerald');
      return;
    }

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
    if (hasRealWallet) {
      try {
        await dAppKit.disconnectWallet();
      } catch {
        // Wallet may already be disconnected.
      }
    }
    setWallet({ connected: false, provider: null, address: '', balanceSui: 0 });
    setActiveTicket(null);
    pushToast('Wallet Disconnected', 'Connect a Demo or Sui Wallet to join a room.', 'amber');
  };

  const requireRealWallet = (): boolean => {
    if (!isLive) return true;
    if (hasRealWallet) return true;
    setWalletModalOpen(true);
    pushToast(
      'Real Wallet Needed',
      'Testnet mode sends real transactions. Connect Slush or another Sui wallet (the Demo Wallet only works in Demo Mode).',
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
    if (!requireRealWallet()) return;

    const host = wallet.connected
      ? shortenAddress(wallet.address, 6, 4)
      : '0x7a9f...3e1c';
    let objectId = generateSuiObjectId(payload.title);
    let digest = generateTxDigest();

    if (isLive) {
      setChainBusy(true);
      try {
        pushToast('Confirm in Your Wallet', 'Approve the room creation on Sui Testnet.', 'emerald');
        const res = await chainCreateRoom(
          payload.title,
          payload.durationSeconds,
          payload.stakeSui
        );
        if (!res.roomId) throw new Error('Room was created but its object ID was not found.');
        objectId = res.roomId;
        digest = res.digest;
      } catch (e) {
        pushToast('Room Not Created', errorText(e), 'coral');
        return;
      } finally {
        setChainBusy(false);
      }
    }

    const newRoom: StudyRoom = {
      id: isLive ? `live-${objectId}` : `room-${Date.now()}`,
      objectId,
      title: payload.title,
      subtitle: payload.subtitle,
      durationSeconds: payload.durationSeconds,
      stakeSui: payload.stakeSui,
      activeStakers: isLive ? 0 : 1,
      bailedCount: 0,
      vaultSui: isLive ? 0 : payload.stakeSui,
      forfeitPoolSui: 0,
      createdAtMs: Date.now(),
      hostAddress: host,
    };

    if (isLive) saveCreatedLiveRoom(newRoom);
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
    pushToast(
      'Room Opened',
      `"${newRoom.title}" (${newRoom.stakeSui} SUI deposit) is ready.`,
      'emerald'
    );
  };

  const handleStakeAndMint = async (room: StudyRoom) => {
    if (chainBusy) return;
    if (!wallet.connected) {
      setWalletModalOpen(true);
      pushToast('Connect a Wallet First', 'Choose the Demo Wallet or a Sui browser wallet to deposit.', 'amber');
      return;
    }
    if (!requireRealWallet()) return;

    // Keep a little SUI aside for network fees on real transactions.
    const needed = room.stakeSui + (isLive ? 0.02 : 0);
    if (wallet.balanceSui < needed) {
      pushToast(
        'Insufficient Balance',
        isLive
          ? `You need about ${needed.toFixed(2)} SUI (deposit plus network fee). Get free Testnet SUI from the faucet.`
          : `You need ${room.stakeSui} SUI to join this room.`,
        'amber'
      );
      return;
    }

    let startedAtMs = Date.now();
    let unlockTimeMs = startedAtMs + room.durationSeconds * 1000;
    let digest = generateTxDigest();
    let ticketId = generateSuiObjectId(room.id + startedAtMs);

    if (isLive) {
      setChainBusy(true);
      try {
        pushToast('Confirm in Your Wallet', `Approve the ${room.stakeSui} SUI deposit.`, 'emerald');
        const res = await chainJoinRoom(room.objectId, room.stakeSui);
        digest = res.digest;
        if (res.ticketId) {
          ticketId = res.ticketId;
          const tickets = await chainOwnedTickets(wallet.address);
          const t = tickets.find((x) => x.ticketId === res.ticketId);
          if (t) {
            startedAtMs = t.startedMs;
            unlockTimeMs = t.endsMs;
          }
        }
      } catch (e) {
        pushToast('Deposit Not Sent', errorText(e), 'coral');
        return;
      } finally {
        setChainBusy(false);
      }
    }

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

    if (isLive) {
      void refreshRealBalance(wallet.address);
      void refreshLiveRooms(liveRooms);
    }
  };

  const handleBailEarly = async () => {
    if (chainBusy) return;
    if (!activeTicket || activeTicket.status !== 'active') return;
    const room = rooms.find((r) => r.id === activeTicket.roomId);
    if (!room) return;

    let digest = generateTxDigest();
    if (isLive) {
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
    }

    const slashAmount = Number((activeTicket.stakeSui * 0.2).toFixed(4));
    const refundAmount = Number((activeTicket.stakeSui * 0.8).toFixed(4));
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
              activeStakers: Math.max(isLive ? 0 : 1, r.activeStakers - 1),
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

    if (isLive) {
      void refreshRealBalance(wallet.address);
      void refreshLiveRooms(liveRooms);
    }
  };

  const handleSimulateOtherBail = (room: StudyRoom) => {
    if (isLive) {
      pushToast(
        'Demo-Only Button',
        'On Testnet the bonus pot only grows when real students leave early. Switch to Demo Mode to simulate it.',
        'amber'
      );
      return;
    }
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
    if (isLive) return;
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

  const handleClaimSettlement = async () => {
    if (chainBusy) return;
    if (!activeTicket || activeTicket.status !== 'active') return;
    const room = rooms.find((r) => r.id === activeTicket.roomId);
    if (!room) return;

    let proRataYield = Number(
      (room.forfeitPoolSui / Math.max(1, room.activeStakers)).toFixed(4)
    );
    let digest = generateTxDigest();
    let passObjectId = focusPass.objectId;

    if (isLive) {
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
        if (res.passId) passObjectId = res.passId;
      } catch (e) {
        pushToast('Claim Not Sent', errorText(e), 'coral');
        return;
      } finally {
        setChainBusy(false);
      }
    }

    const totalPayout = Number((activeTicket.stakeSui + proRataYield).toFixed(4));
    const minutesAdded = Math.max(1, Math.round(activeTicket.durationSeconds / 60));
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
              activeStakers: Math.max(isLive ? 0 : 1, r.activeStakers - 1),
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
      objectId: passObjectId,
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
      passObjectId,
    });

    setActiveTicket(null);
    pushToast(
      'Deposit & Share Claimed',
      `Returned ${totalPayout.toFixed(3)} SUI to your wallet.`,
      'emerald'
    );

    if (isLive) {
      void refreshRealBalance(wallet.address);
      void refreshLiveRooms(liveRooms);
    }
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