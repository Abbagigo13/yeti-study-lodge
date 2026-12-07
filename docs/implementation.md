# Implementation Notes — Yeti Study Lodge

## 1. Key State & Lifecycle (`src/App.tsx`)
- **Single Source of Truth**: `App.tsx` owns `rooms`, `activeTicket`, `focusPass`, `ledgerEvents`, `wallet`, `appMode`, and `inlineReceipt`.
- **1-Second Heartbeat**: A `setInterval` updates `nowMs` every `1000ms`. Remaining seconds are computed deterministically as `Math.max(0, Math.ceil((activeTicket.unlockTimeMs - nowMs) / 1000))`, avoiding drift if the browser throttles background tabs.
- **80/20 Payout Math**:
  - Early exit: `slashAmount = stake * 0.20`, `refundAmount = stake * 0.80`.
  - Settlement: `proRataYield = room.forfeitPoolSui / Math.max(1, room.activeStakers)`, `totalPayout = stake + proRataYield`.

---

## 2. Sui Network Service (`src/lib/suiService.ts`)
- **Pre-Populated Cohorts**:
  - `2m Quick Test Room` (`120s`, `5 SUI`)
  - `25m Focus Round` (`1500s`, `10 SUI`)
  - `50m Deep Block` (`3000s`, `25 SUI`)
- **Testnet JSON-RPC Integration**:
  - `fetchSuiTestnetClockMs()` reads object `0x6` from `https://fullnode.testnet.sui.io:443`.
  - `fetchTestnetBalance(address)` queries `suix_getBalance` in `MIST` and formats to `SUI` (`10^9`).
- **Wallet Handshake**:
  - Checks `window.slush` and `window.suiWallet`, with instant fallback to a deterministic sandbox session or the pre-funded `Demo Wallet` (`100.00 Testnet SUI`).

---

## 3. Component Responsibilities
- `src/components/TopNav.tsx`: Sticky header (`Study Room`, `How It Works`, `Plain Guide`, `Demo Mode / Sui Testnet`, `Connect Wallet`).
- `src/components/EditorialLandingAndGuide.tsx`: Renders both the default `How It Works` editorial landing page (with hero room quick-pick bar and `Room Rules at a Glance`) and the `Plain Guide` view (with left hairline Table of Contents and collapsible Builder notes).
- `src/components/StudyRoomView.tsx`: Renders the Cabin Soundscape bar, mobile horizontal pill bar, thin circular `#1F4E3D` progress ring, 3-column horizontal ledger strip, 1-click bail confirmation guard, inline Session Receipt banner, and responsive activity log.
- `src/components/CreateRoomModal.tsx`: Validated cohort creation modal (`0.5–500 SUI`, `2m / 25m / 50m` presets).
- `src/components/WalletModal.tsx`: Network mode switch + Demo / Slush / Sui Wallet selector.
