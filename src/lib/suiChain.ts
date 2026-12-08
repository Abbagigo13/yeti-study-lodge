import { Transaction } from '@mysten/sui/transactions';
import { dAppKit } from '../dapp-kit';
import { SUI_CLOCK_ID, YETI_PACKAGE_ID } from './suiService';

const MODULE = `${YETI_PACKAGE_ID}::yeti_study_lodge`;
const MIST_PER_SUI = 1_000_000_000;

export const toMist = (sui: number): bigint => BigInt(Math.round(sui * MIST_PER_SUI));
export const fromMist = (mist: string | number | bigint): number =>
  Number(mist) / MIST_PER_SUI;

export interface ChainTxResult {
  digest: string;
  created: { id: string; type: string }[];
}

/** Sign with the connected wallet, send, wait for finality, and report created objects. */
async function runTx(tx: Transaction): Promise<ChainTxResult> {
  const result = await dAppKit.signAndExecuteTransaction({ transaction: tx });
  if (result.FailedTransaction) {
    const err = result.FailedTransaction.status.error as unknown;
    const message =
      typeof err === 'string' ? err : (err as { message?: string } | null)?.message;
    throw new Error(message ?? 'Transaction failed on Sui testnet.');
  }
  const digest = result.Transaction.digest;
  const client = dAppKit.getClient();
  const done = await client.core.waitForTransaction({
    digest,
    include: { effects: true, objectTypes: true },
  });
  const tr = done.Transaction ?? done.FailedTransaction;
  const types = tr?.objectTypes ?? {};
  const created = (tr?.effects?.changedObjects ?? [])
    .filter((o) => o.idOperation === 'Created')
    .map((o) => ({ id: o.objectId, type: types[o.objectId] ?? '' }));
  return { digest, created };
}

export async function chainCreateRoom(
  name: string,
  durationSeconds: number,
  stakeSui: number
): Promise<ChainTxResult & { roomId: string | null }> {
  const tx = new Transaction();
  tx.moveCall({
    target: `${MODULE}::create_room`,
    arguments: [
      tx.pure.string(name),
      tx.pure.u64(BigInt(durationSeconds) * 1000n),
      tx.pure.u64(toMist(stakeSui)),
    ],
  });
  const res = await runTx(tx);
  const room = res.created.find((o) => o.type.endsWith('::yeti_study_lodge::Room'));
  return { ...res, roomId: room?.id ?? null };
}

export async function chainJoinRoom(
  roomObjectId: string,
  stakeSui: number
): Promise<ChainTxResult & { ticketId: string | null }> {
  const tx = new Transaction();
  const [deposit] = tx.splitCoins(tx.gas, [tx.pure.u64(toMist(stakeSui))]);
  tx.moveCall({
    target: `${MODULE}::join`,
    arguments: [tx.object(roomObjectId), deposit, tx.object(SUI_CLOCK_ID)],
  });
  const res = await runTx(tx);
  const ticket = res.created.find((o) => o.type.endsWith('::yeti_study_lodge::SessionTicket'));
  return { ...res, ticketId: ticket?.id ?? null };
}

export async function chainLeaveEarly(
  roomObjectId: string,
  ticketId: string
): Promise<ChainTxResult> {
  const tx = new Transaction();
  tx.moveCall({
    target: `${MODULE}::leave_early`,
    arguments: [tx.object(roomObjectId), tx.object(ticketId), tx.object(SUI_CLOCK_ID)],
  });
  return runTx(tx);
}

export async function chainClaim(
  roomObjectId: string,
  ticketId: string
): Promise<ChainTxResult & { passId: string | null }> {
  const tx = new Transaction();
  tx.moveCall({
    target: `${MODULE}::claim`,
    arguments: [tx.object(roomObjectId), tx.object(ticketId), tx.object(SUI_CLOCK_ID)],
  });
  const res = await runTx(tx);
  const pass = res.created.find((o) => o.type.endsWith('::yeti_study_lodge::YetiFocusPass'));
  return { ...res, passId: pass?.id ?? null };
}

export async function chainBalanceSui(address: string): Promise<number | null> {
  try {
    const { balance } = await dAppKit.getClient().core.getBalance({ owner: address });
    return Number(fromMist(balance.balance).toFixed(4));
  } catch {
    return null;
  }
}

/** Current Sui network clock in ms (used to avoid claiming a hair too early). */
export async function chainClockMs(): Promise<number | null> {
  try {
    const { objects } = await dAppKit
      .getClient()
      .core.getObjects({ objectIds: [SUI_CLOCK_ID], include: { json: true } });
    const first = objects[0];
    if (!first || first instanceof Error) return null;
    const ts = Number((first.json as Record<string, unknown> | null)?.timestamp_ms);
    return Number.isFinite(ts) ? ts : null;
  } catch {
    return null;
  }
}

export interface ChainTicket {
  ticketId: string;
  roomId: string;
  depositSui: number;
  startedMs: number;
  endsMs: number;
}

/** Find unfinished session tickets the wallet still holds (restores the timer after a page reload). */
export async function chainOwnedTickets(owner: string): Promise<ChainTicket[]> {
  try {
    const { objects } = await dAppKit.getClient().core.listOwnedObjects({
      owner,
      type: `${MODULE}::SessionTicket`,
      include: { json: true },
    });
    return objects
      .map((o) => {
        const j = (o.json ?? {}) as Record<string, unknown>;
        return {
          ticketId: o.objectId,
          roomId: String(j.room_id ?? ''),
          depositSui: fromMist(String(j.deposit ?? '0')),
          startedMs: Number(j.started_ms ?? 0),
          endsMs: Number(j.ends_ms ?? 0),
        };
      })
      .filter((t) => t.roomId && t.endsMs > 0);
  } catch {
    return [];
  }
}

export async function chainRoomSnapshot(
  roomObjectId: string
): Promise<{ active: number; completed: number; bonusSui: number; lockedSui: number } | null> {
  try {
    const { objects } = await dAppKit
      .getClient()
      .core.getObjects({ objectIds: [roomObjectId], include: { json: true } });
    const first = objects[0];
    if (!first || first instanceof Error) return null;
    const j = (first.json ?? {}) as Record<string, unknown>;
    const bal = (v: unknown): number => {
      if (v && typeof v === 'object' && 'value' in (v as object)) {
        return fromMist(String((v as { value: unknown }).value));
      }
      return fromMist(String(v ?? '0'));
    };
    return {
      active: Number(j.active ?? 0),
      completed: Number(j.completed ?? 0),
      bonusSui: bal(j.bonus),
      lockedSui: bal(j.locked),
    };
  } catch {
    return null;
  }
}

/** Totals from the Yeti Focus Pass objects (one per completed session) the wallet owns. */
export async function chainOwnedPasses(
  owner: string
): Promise<{ sessions: number; minutes: number } | null> {
  try {
    const { objects } = await dAppKit.getClient().core.listOwnedObjects({
      owner,
      type: `${MODULE}::YetiFocusPass`,
      include: { json: true },
    });
    let ms = 0;
    for (const o of objects) {
      const j = (o.json ?? {}) as Record<string, unknown>;
      ms += Number(j.duration_ms ?? 0);
    }
    return { sessions: objects.length, minutes: Math.round(ms / 60000) };
  } catch {
    return null;
  }
}