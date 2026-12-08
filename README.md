# Yeti Study Lodge

**Put real focus behind every study session.**
A calm focus-accountability app on the **Sui Network**, built for the **CLAY Hackathon** (Lofi Foundation).

- **Live app:** https://yeti-study-lodge.vercel.app
- **Network:** Sui Testnet (testnet SUI has no real-world value)
- **Move package:** [`0xabe053245eb805641abd65fbc4d083920878f9dcd107d915143173ce0a9b0cee`](https://suiscan.xyz/testnet/object/0xabe053245eb805641abd65fbc4d083920878f9dcd107d915143173ce0a9b0cee)
- **Publish transaction:** [`EGodwEUuPspMKyTAQX9L2eZcLdJGGaJ3xrU2eJRS5FY7`](https://suiscan.xyz/testnet/tx/EGodwEUuPspMKyTAQX9L2eZcLdJGGaJ3xrU2eJRS5FY7)

| Room | Duration | Deposit | Room object (shared) |
|---|---|---|---|
| 2m Quick Test Room | 2 minutes | 0.1 SUI | [`0xafd27586…bf512`](https://suiscan.xyz/testnet/object/0xafd275864b139d829736678ec7b0d5abeb223d6a0ff5baf7ab8aa9c4fa2bf512) |
| 25m Focus Round | 25 minutes | 0.25 SUI | [`0xa43c12c4…66ece`](https://suiscan.xyz/testnet/object/0xa43c12c4b6da50d1b2310449caa6f8d0115ee6739239345ae7bb2ba0bef66ece) |
| 50m Deep Block | 50 minutes | 0.5 SUI | [`0x8624b383…b7db`](https://suiscan.xyz/testnet/object/0x8624b383065d6a34f8eb5b5b90d78a56475350f08ab0cb8f7907ccd9a281b7db) |

---

## Why we built it

A normal study timer has one flaw: **quitting costs nothing**. At minute twelve, when your phone lights up, closing the tab has no consequence.

Yeti Study Lodge adds a small, refundable commitment, without trading, token emissions or jargon:

- **Finish the timer:** you get 100% of your deposit back, plus an equal share of the room's early-exit bonus pot.
- **Leave early:** 80% of your deposit returns immediately and 20% stays in the room's bonus pot for the people who finish.
- **No yield from outside:** the bonus pot only ever contains deposits from students who left early.

## How a session works

1. **Pick a room** and connect a Sui wallet set to Testnet.
2. **Join:** your wallet signs a transaction that deposits the room's stake and gives you a `SessionTicket`. Your end time is set from the Sui network clock.
3. **Stay with the timer.** The ticket lives in your wallet, so closing the tab does not lose your session; the app restores it when you reconnect.
4. **Claim or leave early.**
   - After the timer ends, **Claim** returns your full deposit plus your share of the bonus pot and mints a `YetiFocusPass`.
   - Before the timer ends, **Leave Early** returns 80% and moves 20% to the bonus pot.

## Smart contract

Source: [`contracts/yeti_study_lodge/sources/yeti_study_lodge.move`](contracts/yeti_study_lodge/sources/yeti_study_lodge.move)

| Object | Kind | Purpose |
|---|---|---|
| `Room` | shared | Holds every participant's locked deposit and the early-exit bonus pot |
| `SessionTicket` | owned, `key` only (not transferable) | Your active session: deposit, start and end time |
| `YetiFocusPass` | owned, `key + store` | Minted when you claim a finished session |

| Function | What it does |
|---|---|
| `create_room(name, duration_ms, stake_mist)` | Creates and shares a new room |
| `join(room, coin, clock)` | Deposits exactly the room stake and creates your ticket |
| `leave_early(room, ticket, clock)` | Aborts if the timer is over; returns 80%, moves 20% to the bonus pot |
| `claim(room, ticket, clock)` | Aborts if the timer is not over; returns 100% plus an equal share of the bonus pot, and mints a pass |

Safety checks in the contract:
- Timing uses the Sui `Clock` (`0x6`), never the browser clock.
- A ticket can only be used in the room it was issued for (`room_id` check).
- The deposit must equal the room stake exactly.
- Penalty math uses `u128` intermediate values, so it cannot overflow.

## Try it (2 minutes)

1. Install the [Slush wallet](https://slush.app) (or another Sui wallet) and switch it to **Testnet**.
2. Get free testnet SUI from the [Sui faucet](https://faucet.sui.io).
3. Open https://yeti-study-lodge.vercel.app, go to **Study Room**, and click **Connect Wallet**.
4. Join the **2m Quick Test Room** (0.1 SUI) and approve the transaction in your wallet.
5. Wait for `00:00`, then click **Claim Deposit & Share**. Every receipt in **Recent room activity** links to Suiscan.

## Honest limitations

- This is a **hackathon prototype on Testnet**. The contract has **not been audited**, and there are **no automated Move tests** yet.
- The Study Room list is the three seeded rooms plus rooms your browser created. A room's people-count and bonus pot are read live from the chain, but the **Recent room activity** table only shows actions from your current browser session.
- Your focus stats come from the `YetiFocusPass` objects in your wallet (sessions and minutes), not from a separate database.

## Project structure

```text
├── README.md
├── contracts/
│   └── yeti_study_lodge/               # Sui Move package (Move.toml + sources/)
├── docs/
│   ├── design-system.md                # Palette, typography, layout rules
│   └── agents.md                       # Contributor conventions
├── public/assets/                      # Project logo
└── src/
    ├── App.tsx                         # State, wallet sync, join / leave / claim flows
    ├── dapp-kit.ts                     # Sui dApp Kit setup (testnet, gRPC client)
    ├── lib/
    │   ├── suiChain.ts                 # Transaction builders and on-chain reads
    │   ├── testnetRooms.ts             # The three seeded on-chain rooms
    │   ├── suiService.ts               # Package ID, formatters, explorer links
    │   └── lofiAudio.ts                # Web Audio cabin rain and Rhodes synth
    └── components/                     # Landing, Study Room, wallet modal, guide
```

## Running locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # TypeScript check
npm run build    # production bundle
```

To publish your own copy of the contract: `cd contracts/yeti_study_lodge`, then `sui client publish --gas-budget 1100000000`, then create rooms with `sui client call ... create_room` and put the new IDs in `src/lib/testnetRooms.ts` and `src/lib/suiService.ts`.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Sui:** `@mysten/sui`, `@mysten/dapp-kit-react` (wallet connection and signing)
- **Contract:** Sui Move
- **Audio:** browser-native Web Audio API, no external audio files