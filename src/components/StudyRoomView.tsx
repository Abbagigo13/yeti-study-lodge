import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Pause, Play, Plus, Volume2, X } from 'lucide-react';
import {
  AppMode,
  LedgerEvent,
  SessionTicket,
  SettlementReceipt,
  StudyRoom,
  WalletState,
  YetiFocusPass,
} from '../types/lodge';
import {
  formatCountdown,
  formatDurationBadge,
  formatRelativeTime,
  getExplorerTxUrl,
} from '../lib/suiService';
import { EqualizerBars } from './YetiEmblem';

interface StudyRoomViewProps {
  rooms: StudyRoom[];
  selectedRoomId: string;
  onSelectRoom: (roomId: string) => void;
  onOpenCreateRoom: () => void;
  activeTicket: SessionTicket | null;
  secondsRemaining: number;
  nowMs: number;
  onStakeAndMint: (room: StudyRoom) => void;
  onBailEarly: () => void;
  onClaimSettlement: () => void;
  onSimulateOtherBail: (room: StudyRoom) => void;
  onFastForwardDemo: () => void;
  focusPass: YetiFocusPass;
  ledgerEvents: LedgerEvent[];
  wallet: WalletState;
  appMode: AppMode;
  audioPlaying: boolean;
  audioVolume: number;
  onToggleAudio: () => void;
  onChangeAudioVolume: (volume: number) => void;
  inlineReceipt: SettlementReceipt | null;
  onDismissReceipt: () => void;
  bonusHighlightKey: number;
}

function getMobileShortTitle(room: StudyRoom): string {
  if (room.id === 'room-midnight-lofi') return '2m Quick Test';
  if (room.id === 'room-move-builders') return '25m Focus';
  if (room.id === 'room-deepbook-quant') return '50m Deep Block';
  return `${formatDurationBadge(room.durationSeconds)} · ${room.title}`;
}

export const StudyRoomView: React.FC<StudyRoomViewProps> = ({
  rooms,
  selectedRoomId,
  onSelectRoom,
  onOpenCreateRoom,
  activeTicket,
  secondsRemaining,
  nowMs,
  onStakeAndMint,
  onBailEarly,
  onClaimSettlement,
  onSimulateOtherBail,
  onFastForwardDemo,
  focusPass,
  ledgerEvents,
  wallet,
  appMode,
  audioPlaying,
  audioVolume,
  onToggleAudio,
  onChangeAudioVolume,
  inlineReceipt,
  onDismissReceipt,
  bonusHighlightKey,
}) => {
  const [filterRoomOnly, setFilterRoomOnly] = useState(false);
  const [confirmBailOpen, setConfirmBailOpen] = useState(false);
  const [bonusHighlighted, setBonusHighlighted] = useState(false);

  // Brief soft-green highlight when another student leaves early
  useEffect(() => {
    if (bonusHighlightKey === 0) return;
    setBonusHighlighted(true);
    const timer = window.setTimeout(() => setBonusHighlighted(false), 1600);
    return () => window.clearTimeout(timer);
  }, [bonusHighlightKey]);

  // Reset bail confirmation when room or ticket changes
  useEffect(() => {
    setConfirmBailOpen(false);
  }, [selectedRoomId, activeTicket?.status]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? rooms[0] ?? null,
    [rooms, selectedRoomId]
  );

  const isJoinedInSelectedRoom = Boolean(
    activeTicket &&
      selectedRoom &&
      activeTicket.roomId === selectedRoom.id &&
      activeTicket.status === 'active'
  );
  const isTimerExpired = isJoinedInSelectedRoom && secondsRemaining <= 0;

  const totalSeconds = isJoinedInSelectedRoom
    ? activeTicket!.durationSeconds
    : selectedRoom?.durationSeconds ?? 120;

  const displaySeconds = isJoinedInSelectedRoom
    ? secondsRemaining
    : selectedRoom?.durationSeconds ?? 120;

  const progressRatio = isJoinedInSelectedRoom
    ? Math.min(1, Math.max(0, (totalSeconds - displaySeconds) / totalSeconds))
    : 0;

  const projectedShare = useMemo(() => {
    if (!selectedRoom) return 0;
    const denominator = isJoinedInSelectedRoom
      ? Math.max(1, selectedRoom.activeStakers)
      : Math.max(1, selectedRoom.activeStakers + 1);
    return selectedRoom.forfeitPoolSui / denominator;
  }, [selectedRoom, isJoinedInSelectedRoom]);

  const projectedTotal = selectedRoom ? selectedRoom.stakeSui + projectedShare : 0;

  const visibleEvents = useMemo(() => {
    if (!filterRoomOnly || !selectedRoom) return ledgerEvents;
    return ledgerEvents.filter((e) => e.roomId === selectedRoom.id);
  }, [filterRoomOnly, ledgerEvents, selectedRoom]);

  // Thin circular pine-green progress ring geometry
  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const statusLabel = isTimerExpired
    ? 'Ready to Claim'
    : isJoinedInSelectedRoom
      ? 'In Focus Session'
      : 'Open to Join';

  const statusPillClasses = isTimerExpired
    ? 'bg-[#E8F3EE] text-[#1F4E3D] border-[#1F4E3D]/25'
    : isJoinedInSelectedRoom
      ? 'bg-[#EFECE4] text-[#1F4E3D] border-[#1F4E3D]/20'
      : 'bg-[#F6F4EF] text-[#52605A] border-[#E2DDD2]';

  return (
    <main className="max-w-[1000px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-7 pb-24 space-y-6 sm:space-y-8">
      {/* Header + Compact Cabin Soundscape Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-[#E2DDD2]">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#52605A]">
              Study Room
            </span>
            <span className="md:hidden text-[11px] font-mono tabular-nums text-[#52605A]">
              {focusPass.completedSessions} sessions · {focusPass.currentStreak}d streak
            </span>
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-normal text-[#16221D] mt-0.5 leading-tight">
            Quiet timer &amp;{' '}
            <em className="italic text-[#1F4E3D] font-normal">shared room pot.</em>
          </h1>
          <p className="hidden md:block text-xs text-[#52605A] mt-1.5 tabular-nums">
            Your record: {focusPass.completedSessions} completed sessions ·{' '}
            {focusPass.currentStreak}-day streak · {focusPass.totalFocusMinutes} total minutes
          </p>
        </div>

        {/* Built-In Cabin Soundscape Bar */}
        <div
          aria-label="Cabin Soundscape Controls"
          className="flex items-center justify-between md:justify-start gap-3 px-3 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#E2DDD2] shrink-0"
        >
          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioPlaying}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#16221D] hover:text-[#1F4E3D] transition-colors whitespace-nowrap shrink-0"
          >
            <span className="w-6 h-6 rounded-full bg-[#EFECE4] border border-[#E2DDD2] flex items-center justify-center text-[#1F4E3D]">
              {audioPlaying ? (
                <Pause className="w-3 h-3" strokeWidth={2} />
              ) : (
                <Play className="w-3 h-3 ml-0.5" strokeWidth={2} />
              )}
            </span>
            <span>Cabin Rain &amp; Rhodes</span>
            <EqualizerBars active={audioPlaying} />
          </button>

          <div className="h-4 w-px bg-[#E2DDD2] shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-1.5 shrink-0">
            <Volume2 className="w-3.5 h-3.5 text-[#52605A]" strokeWidth={1.75} aria-hidden="true" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audioVolume}
              onChange={(e) => onChangeAudioVolume(Number(e.target.value))}
              aria-label="Cabin soundscape volume"
              className="w-16 sm:w-20 h-1.5 accent-[#1F4E3D] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Mobile (<768px): Horizontal Scrollable Pill Bar */}
      <div className="md:hidden -mx-3 px-3 overflow-x-auto">
        <div className="flex items-center gap-2 w-max pb-1">
          {rooms.map((room) => {
            const selected = selectedRoom?.id === room.id;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectRoom(room.id)}
                className={`px-3.5 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap transition-colors ${
                  selected
                    ? 'bg-[#1F4E3D] border-[#1F4E3D] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] border-[#E2DDD2] text-[#16221D]'
                }`}
              >
                {getMobileShortTitle(room)}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenCreateRoom}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-[#E2DDD2] bg-[#EFECE4] text-xs font-medium text-[#16221D] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>New Room</span>
          </button>
        </div>
      </div>

      {/* Desktop (>=768px): Clean Room Selector Bar + Start a Room */}
      <div className="hidden md:flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {rooms.map((room) => {
            const selected = selectedRoom?.id === room.id;
            const lockedHere =
              activeTicket?.roomId === room.id && activeTicket.status === 'active';
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectRoom(room.id)}
                className={`px-3.5 py-2 rounded-[4px] border text-left transition-colors shrink-0 ${
                  selected
                    ? 'bg-[#FFFFFF] border-[#1F4E3D] text-[#16221D]'
                    : 'bg-[#EFECE4]/70 border-[#E2DDD2] text-[#52605A] hover:bg-[#FFFFFF] hover:text-[#16221D]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <span>{room.title}</span>
                  {lockedHere && (
                    <span className="text-[11px] font-normal text-[#1F4E3D]">(Active)</span>
                  )}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[#52605A] mt-0.5">
                  {formatDurationBadge(room.durationSeconds)} · {room.stakeSui} SUI ·{' '}
                  {room.activeStakers} studying
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenCreateRoom}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[4px] bg-[#EFECE4] hover:bg-[#E5E0D5] border border-[#E2DDD2] text-xs font-medium text-[#16221D] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Start a Room</span>
        </button>
      </div>

      {/* Clean Plain-English Session Receipt Banner (shown after claiming at 00:00) */}
      {inlineReceipt && (
        <section
          aria-label="Session Receipt"
          className="rounded-[4px] bg-[#FFFFFF] border border-[#1F4E3D]/40 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#1F4E3D] shrink-0 mt-0.5" strokeWidth={2} />
              <div>
                <h2 className="font-serif-editorial text-lg font-medium text-[#16221D]">
                  Session Receipt · {inlineReceipt.roomTitle}
                </h2>
                <p className="text-xs text-[#52605A] mt-0.5">
                  Deposit returned:{' '}
                  <span className="font-mono tabular-nums text-[#16221D] font-medium">
                    {inlineReceipt.principalReturnedSui.toFixed(2)} SUI
                  </span>{' '}
                  · Early-exit bonus:{' '}
                  <span className="font-mono tabular-nums text-[#1F4E3D] font-medium">
                    +{inlineReceipt.forfeitYieldSui.toFixed(3)} SUI
                  </span>{' '}
                  · Updated streak:{' '}
                  <span className="font-mono tabular-nums text-[#16221D] font-medium">
                    {focusPass.currentStreak} days ({focusPass.completedSessions} sessions)
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissReceipt}
              aria-label="Dismiss session receipt"
              className="p-1 text-[#52605A] hover:text-[#16221D]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E2DDD2] text-xs">
            <span className="font-mono tabular-nums font-semibold text-[#1F4E3D]">
              Total Settled: {inlineReceipt.totalPayoutSui.toFixed(3)} SUI
            </span>
            <a
              href={getExplorerTxUrl(inlineReceipt.txDigest)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#1F4E3D] hover:underline"
            >
              <span>View Testnet Receipt</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </section>
      )}

      {/* Main Clean White Study Room Stage */}
      {selectedRoom && (
        <div className="space-y-3">
          <section
            aria-label="Active Study Room Timer"
            className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-[4px] overflow-hidden"
          >
            {/* Timer Stage (compact vertical rhythm so mobile keeps timer + ledger + CTA above the fold) */}
            <div className="px-4 sm:px-6 pt-5 pb-5 sm:py-8 flex flex-col items-center text-center border-b border-[#E2DDD2]">
              {/* Status Pill Above Timer */}
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full border text-[11px] font-medium tracking-wide ${statusPillClasses}`}
              >
                {statusLabel}
              </span>

              <h2 className="font-serif-editorial text-lg sm:text-xl font-medium text-[#16221D] mt-2">
                {selectedRoom.title}
              </h2>

              {/* Tactile Countdown Clock with Thin Circular Pine-Green Progress Ring (#1F4E3D) */}
              <div className="relative my-4 sm:my-6 flex items-center justify-center">
                <svg
                  className="w-[172px] h-[172px] sm:w-[208px] sm:h-[208px] -rotate-90"
                  viewBox="0 0 168 168"
                  role="img"
                  aria-label={`Timer showing ${formatCountdown(displaySeconds)}`}
                >
                  {/* Background Ring */}
                  <circle
                    cx="84"
                    cy="84"
                    r={ringRadius}
                    fill="none"
                    stroke="#EFECE4"
                    strokeWidth="4"
                  />
                  {/* Thin Circular Pine-Green Progress Ring */}
                  <circle
                    cx="84"
                    cy="84"
                    r={ringRadius}
                    fill="none"
                    stroke="#1F4E3D"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={isJoinedInSelectedRoom ? ringOffset : 0}
                    className="transition-all duration-700 ease-out"
                    style={{ opacity: isJoinedInSelectedRoom ? 1 : 0.25 }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                  <div
                    className={`font-mono tabular-nums text-[38px] sm:text-[46px] font-medium leading-none tracking-tight ${
                      isTimerExpired ? 'text-[#1F4E3D]' : 'text-[#16221D]'
                    }`}
                  >
                    {formatCountdown(displaySeconds)}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#52605A] mt-2">
                    {selectedRoom.activeStakers} studying · {selectedRoom.bailedCount} left
                  </div>
                </div>
              </div>
            </div>

            {/* Clean 3-Column Horizontal Ledger Strip (hairline vertical dividers, stays 3 columns on mobile) */}
            <div className="grid grid-cols-3 divide-x divide-[#E2DDD2] border-b border-[#E2DDD2]">
              <div className="px-2.5 py-3 sm:px-5 sm:py-4 text-center sm:text-left">
                <div className="text-[11px] text-[#52605A] truncate">Room Pot</div>
                <div className="font-mono tabular-nums text-sm sm:text-lg font-semibold text-[#16221D] mt-0.5">
                  {selectedRoom.vaultSui.toFixed(2)}{' '}
                  <span className="text-[11px] font-normal text-[#52605A]">SUI</span>
                </div>
              </div>

              <div
                className={`px-2.5 py-3 sm:px-5 sm:py-4 text-center sm:text-left transition-colors duration-500 ${
                  bonusHighlighted ? 'bg-[#E6F4EC]' : 'bg-transparent'
                }`}
              >
                <div className="text-[11px] text-[#52605A] truncate">Early-Exit Bonus</div>
                <div className="font-mono tabular-nums text-sm sm:text-lg font-semibold text-[#1F4E3D] mt-0.5">
                  +{selectedRoom.forfeitPoolSui.toFixed(2)}{' '}
                  <span className="text-[11px] font-normal text-[#52605A]">SUI</span>
                </div>
              </div>

              <div className="px-2.5 py-3 sm:px-5 sm:py-4 text-center sm:text-left">
                <div className="text-[11px] text-[#52605A] truncate">Your Payout</div>
                <div className="font-mono tabular-nums text-sm sm:text-lg font-semibold text-[#16221D] mt-0.5">
                  {projectedTotal.toFixed(2)}{' '}
                  <span className="text-[11px] font-normal text-[#52605A]">SUI</span>
                </div>
              </div>
            </div>

            {/* Primary & Secondary Action Area */}
            <div className="p-4 sm:p-5 bg-[#F6F4EF]/55 space-y-3">
              {!isJoinedInSelectedRoom ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onStakeAndMint(selectedRoom)}
                    disabled={Boolean(activeTicket && activeTicket.status === 'active')}
                    className="w-full sm:w-auto h-10 px-5 rounded-[4px] bg-[#1F4E3D] hover:bg-[#173D2F] disabled:opacity-50 disabled:cursor-not-allowed text-[#FFFFFF] text-xs font-medium transition-colors"
                  >
                    {activeTicket && activeTicket.status === 'active'
                      ? 'Another Session Is Currently Active'
                      : `Join Room & Deposit ${selectedRoom.stakeSui} SUI`}
                  </button>
                  <span className="text-[11px] text-[#52605A] text-center sm:text-right">
                    {!wallet.connected
                      ? 'Connect Demo or Sui Wallet to deposit.'
                      : appMode === 'simulated'
                        ? 'Demo Mode · zero real funds used'
                        : 'Sui Testnet connected'}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={onClaimSettlement}
                      disabled={!isTimerExpired}
                      className="w-full sm:w-auto h-10 px-5 rounded-[4px] bg-[#1F4E3D] hover:bg-[#173D2F] disabled:bg-[#1F4E3D]/35 disabled:cursor-not-allowed text-[#FFFFFF] text-xs font-medium transition-colors"
                    >
                      {isTimerExpired
                        ? `Claim Deposit & Share (${projectedTotal.toFixed(3)} SUI)`
                        : 'Claim Deposit & Share (Unlocks at 00:00)'}
                    </button>

                    {!isTimerExpired && !confirmBailOpen && (
                      <button
                        type="button"
                        onClick={() => setConfirmBailOpen(true)}
                        className="text-xs font-medium text-[#B45309] hover:underline py-1.5 px-2 text-center sm:text-left"
                      >
                        Leave Early (80% Refund, 20% to Pot)
                      </button>
                    )}
                  </div>

                  {!isTimerExpired && appMode === 'simulated' && displaySeconds > 12 && (
                    <button
                      type="button"
                      onClick={onFastForwardDemo}
                      className="text-xs font-medium text-[#1F4E3D] hover:underline text-center sm:text-right"
                    >
                      Demo: Jump to 00:10
                    </button>
                  )}
                </div>
              )}

              {/* Quick 1-Click Confirmation for Leave Early */}
              {isJoinedInSelectedRoom && !isTimerExpired && confirmBailOpen && (
                <div className="p-3 rounded-[4px] bg-[#FFFFFF] border border-[#B45309]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <span className="text-xs text-[#16221D]">
                    Leaving early returns{' '}
                    <strong className="font-mono tabular-nums">
                      {(selectedRoom.stakeSui * 0.8).toFixed(2)} SUI
                    </strong>{' '}
                    and leaves{' '}
                    <strong className="font-mono tabular-nums text-[#B45309]">
                      {(selectedRoom.stakeSui * 0.2).toFixed(2)} SUI
                    </strong>{' '}
                    in the room pot.
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmBailOpen(false)}
                      className="h-8 px-3 rounded-[4px] border border-[#E2DDD2] text-xs text-[#52605A] hover:text-[#16221D]"
                    >
                      Keep Focusing
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmBailOpen(false);
                        onBailEarly();
                      }}
                      className="h-8 px-3 rounded-[4px] bg-[#B45309] hover:bg-[#9A4607] text-[#FFFFFF] text-xs font-medium"
                    >
                      Confirm Leave Early
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Discreet Demo Trigger Below Panel */}
          <div className="flex items-center justify-between px-1 text-xs">
            <button
              type="button"
              onClick={() => onSimulateOtherBail(selectedRoom)}
              className="text-[#52605A] hover:text-[#1F4E3D] underline underline-offset-4 transition-colors"
            >
              Demo: Simulate Another Student Leaving Early
            </button>
            <span className="hidden sm:inline text-[#52605A] font-mono tabular-nums">
              Adds +{(selectedRoom.stakeSui * 0.2).toFixed(2)} SUI to Early-Exit Bonus
            </span>
          </div>
        </div>
      )}

      {/* Room Activity Table (Two-line mobile rows + clean flat desktop table) */}
      <section aria-label="Room Activity" className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-editorial text-xl sm:text-2xl font-medium text-[#16221D]">
            Recent room activity
          </h2>
          <button
            type="button"
            onClick={() => setFilterRoomOnly((v) => !v)}
            className="text-xs font-medium text-[#1F4E3D] hover:underline"
          >
            {filterRoomOnly ? 'Show all rooms' : 'Filter to this room'}
          </button>
        </div>

        {/* Mobile Compact Two-Line Rows (< 640px) */}
        <div className="sm:hidden bg-[#FFFFFF] border border-[#E2DDD2] rounded-[4px] divide-y divide-[#E2DDD2]">
          {visibleEvents.length === 0 ? (
            <div className="py-6 px-4 text-center text-xs text-[#52605A]">
              No activity recorded in this room yet.
            </div>
          ) : (
            visibleEvents.map((evt) => {
              const label =
                evt.type === 'bail'
                  ? 'Student left early (20% to pot)'
                  : evt.type === 'settle'
                    ? 'Finished & claimed payout'
                    : evt.type === 'create'
                      ? 'Opened study room'
                      : 'Joined with deposit';
              const tone =
                evt.type === 'bail'
                  ? 'text-[#B45309]'
                  : evt.type === 'settle'
                    ? 'text-[#1F4E3D]'
                    : 'text-[#16221D]';

              return (
                <div key={evt.id} className="px-3.5 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-medium truncate ${tone}`}>{label}</span>
                    <span className="font-mono tabular-nums text-[#16221D] shrink-0">
                      {evt.type === 'bail' && evt.forfeitDeltaSui
                        ? `+${evt.forfeitDeltaSui.toFixed(2)} SUI pot`
                        : `${evt.amountSui.toFixed(2)} SUI`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#52605A]">
                    <span className="truncate">
                      {evt.roomTitle} · <span className="font-mono">{evt.actor}</span>
                    </span>
                    <a
                      href={getExplorerTxUrl(evt.txDigest)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-mono text-[#1F4E3D] shrink-0"
                    >
                      <span>{formatRelativeTime(evt.timestampMs, nowMs)}</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop & Tablet Flat Table (>= 640px) */}
        <div className="hidden sm:block overflow-x-auto bg-[#FFFFFF] border border-[#E2DDD2] rounded-[4px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD2] text-xs font-semibold text-[#16221D]">
                <th className="py-3 px-4">Activity</th>
                <th className="py-3 px-4">Room</th>
                <th className="py-3 px-4">Participant</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">When</th>
                <th className="py-3 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD2] text-xs">
              {visibleEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-[#52605A]">
                    No activity recorded in this room yet.
                  </td>
                </tr>
              ) : (
                visibleEvents.map((evt) => {
                  const label =
                    evt.type === 'bail'
                      ? 'Left early (20% to pot)'
                      : evt.type === 'settle'
                        ? 'Finished & claimed'
                        : evt.type === 'create'
                          ? 'Opened room'
                          : 'Joined with deposit';

                  const tone =
                    evt.type === 'bail'
                      ? 'text-[#B45309]'
                      : evt.type === 'settle'
                        ? 'text-[#1F4E3D]'
                        : 'text-[#16221D]';

                  return (
                    <tr key={evt.id} className="hover:bg-[#F6F4EF]/60">
                      <td className={`py-3.5 px-4 font-medium whitespace-nowrap ${tone}`}>
                        {label}
                      </td>
                      <td className="py-3.5 px-4 text-[#52605A]">{evt.roomTitle}</td>
                      <td className="py-3.5 px-4 font-mono text-[#16221D] whitespace-nowrap">
                        {evt.actor}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-right text-[#16221D] whitespace-nowrap">
                        {evt.type === 'bail' && evt.forfeitDeltaSui
                          ? `+${evt.forfeitDeltaSui.toFixed(2)} SUI pot`
                          : `${evt.amountSui.toFixed(2)} SUI`}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-right text-[#52605A] whitespace-nowrap">
                        {formatRelativeTime(evt.timestampMs, nowMs)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <a
                          href={getExplorerTxUrl(evt.txDigest)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[#1F4E3D] hover:underline"
                        >
                          <span>{evt.txDigest.slice(0, 6)}…</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
