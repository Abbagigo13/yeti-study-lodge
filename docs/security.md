# Security & Trust Model — Yeti Study Lodge

## 1. Smart Contract Invariants (Sui Move)
- **Consensus Time Verification (`0x6` Clock)**:
  - `settle_session` asserts `clock::timestamp_ms(clock) >= ticket.unlock_time_ms` using Sui's immutable system Clock (`0x6`). Client-side JavaScript timers are strictly for UI display and cannot unlock deposits early.
  - `abandon_session` asserts `clock::timestamp_ms(clock) < ticket.unlock_time_ms` (or routes early exits strictly through the 80/20 slash path) so users never accidentally forfeit 20% after completing their sprint.
- **80/20 Slash Arithmetic Safety**:
  - Calculations operate in integer `MIST` (`1 SUI = 1_000_000_000 MIST`) using `u128` intermediate widening (`((stake_mist as u128) * 20 / 100) as u64`) to prevent overflow.
  - Exact coin checks require `coin::value(&payment) == room.stake_amount_mist`.
- **Soulbound Credential Enforcement**:
  - `YetiFocusPass` declares `has key` without `store`. The Sui Move VM prevents `transfer::public_transfer` or marketplace wrapping.
- **Ticket-to-Room Binding**:
  - `abandon_session` and `settle_session` verify `ticket.room_id == object::id(room)` so a ticket minted in a 2-minute room cannot drain a 50-minute room's forfeit pool.

---

## 2. Frontend & Browser Security
- **Zero Private Keys or Secrets in Client Bundle**:
  - No API secrets, mnemonics, or private keys exist anywhere in client code or `.env.example`.
  - Wallet signing is delegated to browser-injected Sui Wallet Standard providers (Slush Wallet / Sui Wallet) or sandboxed Demo Wallet state.
- **Safe External Links & Rendering**:
  - All Sui Testnet Explorer links (`suiscan.xyz/testnet/...`) open with `rel="noreferrer"`.
  - All user-entered room titles and goals are rendered strictly through React JSX text escaping—never `dangerouslySetInnerHTML`.
- **Accidental Exit Protection**:
  - Clicking `Leave Early (80% Refund, 20% to Pot)` triggers a two-step inline confirmation (`Confirm Leave Early` / `Keep Focusing`) so users cannot trigger an irreversible 20% slash by misclick.
- **Browser Audio Safety**:
  - `LofiSynthEngine` never initializes `AudioContext` prior to explicit user interaction and handles suspended/unavailable audio contexts gracefully without uncaught exceptions.
