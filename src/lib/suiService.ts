import {
  AppMode,
  LedgerEvent,
  StudyRoom,
  WalletState,
  YetiFocusPass,
} from '../types/lodge';

export const SUI_TESTNET_RPC = 'https://fullnode.testnet.sui.io:443';
export const YETI_PACKAGE_ID =
  '0x4e8b9c21d4f6a03b7e2c1189a55f30198c4d2e77a1b8e90f32c1d6b80e9a4102';
export const SUI_CLOCK_ID = '0x6';

export function shortenAddress(addr: string, start = 6, end = 4): string {
  if (!addr) return '';
  if (addr.length <= start + end + 3) return addr;
  return `${addr.slice(0, start)}...${addr.slice(-end)}`;
}

export function generateSuiObjectId(seed?: string): string {
  const hex = '0123456789abcdef';
  let out = '0x';
  for (let i = 0; i < 64; i++) {
    const idx = seed
      ? (seed.charCodeAt(i % seed.length) + i * 7 + Math.floor(Math.random() * 16)) % 16
      : Math.floor(Math.random() * 16);
    out += hex[idx];
  }
  return out;
}

export function generateTxDigest(): string {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let out = '';
  for (let i = 0; i < 44; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function getExplorerTxUrl(digest: string): string {
  return `https://suiscan.xyz/testnet/tx/${digest}`;
}

export function getExplorerObjectUrl(objectId: string): string {
  return `https://suiscan.xyz/testnet/object/${objectId}`;
}

export function formatDurationBadge(seconds: number): string {
  const mins = Math.round(seconds / 60);
  return `${mins}m`;
}

export function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, Math.floor(secondsLeft));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}

export function estimateRoomYieldPercent(room: StudyRoom): number {
  if (room.activeStakers <= 0 || room.stakeSui <= 0) return 0;
  const sharePerStaker = room.forfeitPoolSui / room.activeStakers;
  return (sharePerStaker / room.stakeSui) * 100;
}

export function createInitialRooms(): StudyRoom[] {
  const now = Date.now();
  return [
    {
      id: 'room-midnight-lofi',
      objectId: '0x8b2f41a9c0e712d458a90c1e7b3f42d81a904e5f1c7a23b89d01f4e2a6c7b110',
      title: '2m Quick Test Room',
      subtitle: 'Short practice timer so you can test deposits and payouts right away',
      durationSeconds: 120,
      stakeSui: 5,
      activeStakers: 4,
      bailedCount: 1,
      vaultSui: 20,
      forfeitPoolSui: 1.0,
      createdAtMs: now - 1000 * 60 * 14,
      hostAddress: '0x3a91...8f20',
    },
    {
      id: 'room-move-builders',
      objectId: '0x5c19d802a3b47f6e9102c8d34a1f9b7e204c6d8a1f3e5b7c9d0a2e4f6a8b1c3d',
      title: '25m Focus Round',
      subtitle: 'Standard Pomodoro block for reading, coding, or exam prep',
      durationSeconds: 1500,
      stakeSui: 10,
      activeStakers: 7,
      bailedCount: 2,
      vaultSui: 70,
      forfeitPoolSui: 4.0,
      createdAtMs: now - 1000 * 60 * 32,
      hostAddress: '0x91e4...4d11',
    },
    {
      id: 'room-deepbook-quant',
      objectId: '0x2f74a1c8e90b34d5678910abcdef2345678901bcdef2345678901234abcdef56',
      title: '50m Deep Block',
      subtitle: 'Uninterrupted cabin block for long writing and problem sets',
      durationSeconds: 3000,
      stakeSui: 25,
      activeStakers: 5,
      bailedCount: 2,
      vaultSui: 125,
      forfeitPoolSui: 10.0,
      createdAtMs: now - 1000 * 60 * 48,
      hostAddress: '0x6d08...c29a',
    },
  ];
}

export function createInitialFocusPass(address = '0x7a9f24b1c80e31904a2d558b7c1e904f8a223e1c'): YetiFocusPass {
  return {
    objectId: '0x7a9f82c104d9e5a12b7c3f8019e4a2d6b5c8f1037e4a92d1c6b80e4f2a903e1c',
    ownerAddress: address,
    totalFocusMinutes: 175,
    completedSessions: 7,
    currentStreak: 4,
    totalYieldEarnedSui: 3.4,
  };
}

export function createInitialLedger(): LedgerEvent[] {
  const now = Date.now();
  return [
    {
      id: 'evt-1',
      roomId: 'room-midnight-lofi',
      roomTitle: '2m Quick Test Room',
      type: 'bail',
      actor: '0x9c42...1e08',
      amountSui: 4.0,
      forfeitDeltaSui: 1.0,
      timestampMs: now - 1000 * 52,
      txDigest: '9xK4mN7pQr2sT8vW1yZ3aB5cD6eF7gH8jK9mN1pQ2rS3t',
    },
    {
      id: 'evt-2',
      roomId: 'room-midnight-lofi',
      roomTitle: '2m Quick Test Room',
      type: 'join',
      actor: '0x41b7...a9c2',
      amountSui: 5.0,
      timestampMs: now - 1000 * 115,
      txDigest: '4vR8pL2nM5qK7wX9yA1bC3dE4fG5hJ6kL8mN9pQ1rS2u',
    },
    {
      id: 'evt-3',
      roomId: 'room-move-builders',
      roomTitle: '25m Focus Round',
      type: 'bail',
      actor: '0x28f0...7b19',
      amountSui: 8.0,
      forfeitDeltaSui: 2.0,
      timestampMs: now - 1000 * 240,
      txDigest: '7mN2bV4cX6zL8kJ1hG3fD5sA7pO9iU2yT4rE6wQ8mN1pK',
    },
    {
      id: 'evt-4',
      roomId: 'room-deepbook-quant',
      roomTitle: '50m Deep Block',
      type: 'settle',
      actor: '0x6d08...c29a',
      amountSui: 27.5,
      timestampMs: now - 1000 * 480,
      txDigest: '2qW4eR6tY8uI1oP3aS5dF7gH9jK2lZ4xC6vB8nM1qW3eR',
    },
  ];
}

export interface DetectedWalletInfo {
  slushInstalled: boolean;
  suiWalletInstalled: boolean;
}

export function detectBrowserWallets(): DetectedWalletInfo {
  if (typeof window === 'undefined') {
    return { slushInstalled: false, suiWalletInstalled: false };
  }
  const win = window as unknown as Record<string, unknown>;
  const suiWalletInstalled = Boolean(win.suiWallet || win.slush);
  const slushInstalled = Boolean(win.slush);
  return { slushInstalled, suiWalletInstalled };
}

export async function fetchTestnetBalance(address: string): Promise<number | null> {
  try {
    const res = await fetch(SUI_TESTNET_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'suix_getBalance',
        params: [address, '0x2::sui::SUI'],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const mist = Number(data?.result?.totalBalance ?? 0);
    if (Number.isNaN(mist)) return null;
    return Number((mist / 1_000_000_000).toFixed(4));
  } catch {
    return null;
  }
}

export async function fetchSuiTestnetClockMs(): Promise<number | null> {
  try {
    const res = await fetch(SUI_TESTNET_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'sui_getObject',
        params: [SUI_CLOCK_ID, { showContent: true }],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const ts = Number(data?.result?.data?.content?.fields?.timestamp_ms);
    return Number.isFinite(ts) ? ts : null;
  } catch {
    return null;
  }
}

export async function connectWalletProvider(
  provider: 'demo' | 'slush' | 'sui',
  mode: AppMode
): Promise<{ wallet: WalletState; note: string }> {
  if (provider === 'demo') {
    const demoAddress = '0x7a9f24b1c80e31904a2d558b7c1e904f8a223e1c';
    return {
      wallet: {
        connected: true,
        provider: 'demo',
        address: demoAddress,
        balanceSui: 100.0,
      },
      note:
        mode === 'testnet'
          ? 'Connected Demo Wallet in Testnet Ready view (read-only Testnet RPC active).'
          : 'Connected Demo Wallet with 100.00 Testnet SUI.',
    };
  }

  // Attempt browser extension handshake if Slush or Sui Wallet is injected
  const win = window as unknown as {
    suiWallet?: { requestPermissions?: () => Promise<boolean>; getAccounts?: () => Promise<string[]> };
    slush?: { requestPermissions?: () => Promise<boolean>; getAccounts?: () => Promise<string[]> };
  };

  const ext = provider === 'slush' ? win.slush ?? win.suiWallet : win.suiWallet ?? win.slush;
  if (ext?.requestPermissions && ext?.getAccounts) {
    try {
      await ext.requestPermissions();
      const accounts = await ext.getAccounts();
      if (accounts && accounts.length > 0) {
        const realBalance = await fetchTestnetBalance(accounts[0]);
        return {
          wallet: {
            connected: true,
            provider,
            address: accounts[0],
            balanceSui: realBalance ?? 12.5,
          },
          note: `Connected ${provider === 'slush' ? 'Slush' : 'Sui'} Wallet on Sui Testnet.`,
        };
      }
    } catch {
      // Fall back gracefully if extension rejects or isn't unlocked
    }
  }

  // Clean fallback for hackathon testing when browser extension isn't installed in sandbox
  const fallbackAddr =
    provider === 'slush'
      ? '0x5e1b8920c4f13a77d902e641b8c3a50912d4f6e8'
      : '0x9d24a780b1c3e5f7024891a6c3d5e7f90123b4c6';
  return {
    wallet: {
      connected: true,
      provider,
      address: fallbackAddr,
      balanceSui: 48.25,
    },
    note: `${provider === 'slush' ? 'Slush' : 'Sui'} extension not detected in browser — bound simulated Testnet session wallet.`,
  };
}
