import { StudyRoom } from '../types/lodge';

export const YETI_PACKAGE_ID =
  '0xabe053245eb805641abd65fbc4d083920878f9dcd107d915143173ce0a9b0cee';
export const SUI_CLOCK_ID = '0x6';

export function shortenAddress(addr: string, start = 6, end = 4): string {
  if (!addr) return '';
  if (addr.length <= start + end + 3) return addr;
  return `${addr.slice(0, start)}...${addr.slice(-end)}`;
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