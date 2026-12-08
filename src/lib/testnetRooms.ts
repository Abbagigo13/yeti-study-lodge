import { StudyRoom } from '../types/lodge';

/**
 * Real study rooms that exist on Sui testnet (created from the published package).
 * Each objectId is a shared `Room` object created with `create_room`.
 */
export interface TestnetRoomSeed {
  objectId: string;
  title: string;
  subtitle: string;
  durationSeconds: number;
  stakeSui: number;
}

export const TESTNET_ROOM_SEEDS: TestnetRoomSeed[] = [
  {
    objectId: '0xafd275864b139d829736678ec7b0d5abeb223d6a0ff5baf7ab8aa9c4fa2bf512',
    title: '2m Quick Test Room',
    subtitle: 'Short practice timer so you can test deposits and payouts right away',
    durationSeconds: 120,
    stakeSui: 0.1,
  },
  {
    objectId: '0xa43c12c4b6da50d1b2310449caa6f8d0115ee6739239345ae7bb2ba0bef66ece',
    title: '25m Focus Round',
    subtitle: 'Standard Pomodoro block for reading, coding, or exam prep',
    durationSeconds: 1500,
    stakeSui: 0.25,
  },
  {
    objectId: '0x8624b383065d6a34f8eb5b5b90d78a56475350f08ab0cb8f7907ccd9a281b7db',
    title: '50m Deep Block',
    subtitle: 'Uninterrupted cabin block for long writing and problem sets',
    durationSeconds: 3000,
    stakeSui: 0.5,
  },
];

const STORAGE_KEY = 'yeti-study-lodge:live-rooms';

function seedToRoom(seed: TestnetRoomSeed): StudyRoom {
  return {
    id: `live-${seed.objectId}`,
    objectId: seed.objectId,
    title: seed.title,
    subtitle: seed.subtitle,
    durationSeconds: seed.durationSeconds,
    stakeSui: seed.stakeSui,
    activeStakers: 0,
    bailedCount: 0,
    vaultSui: 0,
    forfeitPoolSui: 0,
    createdAtMs: Date.now(),
    hostAddress: 'on-chain',
  };
}

/** Seed rooms plus any rooms this browser created in Testnet mode. */
export function loadLiveRooms(): StudyRoom[] {
  const rooms = TESTNET_ROOM_SEEDS.map(seedToRoom);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const extra = JSON.parse(raw) as StudyRoom[];
      for (const r of extra) {
        if (!rooms.some((x) => x.objectId === r.objectId)) rooms.push(r);
      }
    }
  } catch {
    // Storage can be unavailable (private mode); seed rooms still work.
  }
  return rooms;
}

export function saveCreatedLiveRoom(room: StudyRoom): void {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as StudyRoom[]) : [];
    list.push(room);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage failures.
  }
}