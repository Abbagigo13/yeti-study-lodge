export type ViewTab = 'how' | 'guide' | 'room';
export type MobileTab = 'timer' | 'rooms' | 'pass' | 'docs';
export type AppMode = 'simulated' | 'testnet';
export type DurationPreset = 120 | 1500 | 3000; // 2m (120s), 25m (1500s), 50m (3000s)

export interface StudyRoom {
  id: string;
  objectId: string;
  title: string;
  subtitle: string;
  durationSeconds: number;
  stakeSui: number;
  activeStakers: number;
  bailedCount: number;
  vaultSui: number;
  forfeitPoolSui: number;
  createdAtMs: number;
  hostAddress: string;
}

export interface SessionTicket {
  objectId: string;
  roomId: string;
  ownerAddress: string;
  stakeSui: number;
  startedAtMs: number;
  unlockTimeMs: number;
  durationSeconds: number;
  status: 'active' | 'settled' | 'bailed';
  txDigest: string;
}

export interface YetiFocusPass {
  objectId: string;
  ownerAddress: string;
  totalFocusMinutes: number;
  completedSessions: number;
  currentStreak: number;
  totalYieldEarnedSui: number;
}

export type LedgerEventType = 'join' | 'bail' | 'settle' | 'create';

export interface LedgerEvent {
  id: string;
  roomId: string;
  roomTitle: string;
  type: LedgerEventType;
  actor: string;
  amountSui: number;
  forfeitDeltaSui?: number;
  timestampMs: number;
  txDigest: string;
}

export interface SettlementReceipt {
  roomTitle: string;
  principalReturnedSui: number;
  forfeitYieldSui: number;
  totalPayoutSui: number;
  minutesAdded: number;
  txDigest: string;
  settledAtMs: number;
  passObjectId: string;
}

export interface WalletState {
  connected: boolean;
  provider: 'demo' | 'slush' | 'sui' | null;
  address: string;
  balanceSui: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'cyan' | 'emerald' | 'amber' | 'coral';
}
