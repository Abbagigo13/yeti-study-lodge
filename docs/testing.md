# Testing & Verification Guide — Yeti Study Lodge

## 1. Automated Build & Type Checks
Run the TypeScript compiler check and Vite production bundle build:

```bash
npm run lint    # Runs tsc --noEmit
npm run build   # Builds production bundle into dist/
```

---

## 2. Interactive End-to-End Test Walkthrough

### A. Demo Wallet & Quick Test Flow (2 Minutes or Instant Skip)
1. Open the app and verify the default **How It Works** editorial landing page loads cleanly on `#F6F4EF`.
2. Click **Connect Wallet** in the top bar and select **Demo Wallet** (`100.00 Testnet SUI`).
3. Click **Open the study room** (or **Study Room** in the header) and select `2m Quick Test Room` (`5 SUI`).
4. Click **Join Room & Deposit 5 SUI**:
   - Confirm wallet balance drops by `5.00 SUI`.
   - Confirm status pill updates from `Open to Join` to `In Focus Session`.
   - Confirm `Claim Deposit & Share` is disabled while the timer runs.
   - Confirm `Recent room activity` logs a new `Joined with deposit` row.

### B. Simulating Early-Exit Bonus Growth
1. While in an active room (or before joining), click **Demo: Simulate Another Student Leaving Early** below the panel.
2. Confirm `Early-Exit Bonus` flashes soft green (`#E6F4EC`) and increases by `20%` of the room stake (`+1.00 SUI` in the 2m room).
3. Confirm `Your Payout` increases proportionally and a `Left early (20% to pot)` row is appended to `Recent room activity`.

### C. Leave Early Confirmation Guard
1. During an active session, click **Leave Early (80% Refund, 20% to Pot)**.
2. Confirm an inline confirmation prompt appears (`Keep Focusing` / `Confirm Leave Early`) rather than immediately slashing.
3. Click **Confirm Leave Early** to verify `80%` returns to your wallet and `20%` moves to `Early-Exit Bonus`.

### D. Timer Completion & Session Receipt
1. Re-join the `2m Quick Test Room` and click **Demo: Jump to 00:10** (available in Demo Mode).
2. Let the countdown reach `00:00`:
   - Confirm status pill updates to `Ready to Claim`.
   - Confirm `Claim Deposit & Share` becomes enabled.
3. Click **Claim Deposit & Share**:
   - Confirm wallet balance receives principal + pro-rata bonus.
   - Confirm the inline **Session Receipt** banner displays deposit returned, bonus earned, updated streak count, and a `View Testnet Receipt` link.

### E. Web Audio Cabin Soundscape & Mobile Viewport (`375px`)
1. Toggle **Cabin Rain & Rhodes** on and adjust the volume slider; verify zero console errors before or after interaction.
2. Resize viewport to `375px` width:
   - Verify the horizontal scrollable room pill bar (`2m Quick Test` | `25m Focus` | `50m Deep Block` | `+ New Room`) works cleanly.
   - Verify timer, 3-column ledger strip, and primary CTA fit cleanly without horizontal page overflow.
