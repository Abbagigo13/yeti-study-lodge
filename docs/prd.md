# Product Requirements Document (PRD) — Yeti Study Lodge

## 1. Overview & Problem Statement
**Yeti Study Lodge** is a calm, plain-English focus-to-yield accountability application built for the **Sui Network (CLAY Hackathon)**.

Free Pomodoro timers fail because abandoning a session carries zero cost. Meanwhile, overly complex Web3 "study-to-earn" concepts alienate everyday students with jargon, speculative tokenomics, and hyper-stimulating dark neon interfaces.

Yeti Study Lodge solves both problems:
- **Real Commitment Without Speculation**: Participants place a temporary, refundable SUI deposit into a timed study room.
- **Zero-Inflation Yield**: Finishing a timer returns 100% of your deposit plus an equal share of the 20% forfeited by participants who leave before the timer ends.
- **Calm, High-Trust Experience**: Warm paper/stone editorial interface with plain-English copy, built-in Web Audio cabin rain & electric piano soundscapes, and instant Demo Wallet testing.

---

## 2. Target Users
1. **Students & Deep-Work Builders**: People who want gentle financial accountability to stay off distractions for 25–50 minute study blocks without complex DeFi onboarding.
2. **Hackathon Evaluators & Sui Builders**: Developers who want to test a 2-minute live sprint, simulate an early exit, inspect Sui object architecture (`StudyRoom`, `SessionTicket`, `YetiFocusPass`), and verify `0x6` Clock enforcement.

---

## 3. Core User Flows & Functional Requirements

### 3.1 Navigation & Views
- **How It Works (`how`)**: Default editorial landing page introducing the value proposition, a quick room selector (`2m`, `25m`, `50m`), Room Rules at a Glance, What It Solves, 4-step walkthrough, Status table, Boundaries (What It Does / Does Not Do), FAQ, and a collapsible Builder Appendix.
- **Plain Guide (`guide`)**: Structured documentation layout with a sticky left hairline-bordered Table of Contents for effortless reading.
- **Study Room (`room`)**: Dedicated focus workspace with:
  - Room selector bar (`2m Quick Test Room`, `25m Focus Round`, `50m Deep Block`, and `+ Start a Room` modal).
  - Compact **Cabin Soundscape** bar (`Cabin Rain & Rhodes` play/pause toggle, volume slider, 3-bar waveform indicator).
  - Center countdown clock (`JetBrains Mono`, `tabular-nums`) with thin `#1F4E3D` circular progress ring and status pill (`Open to Join`, `In Focus Session`, `Ready to Claim`).
  - 3-column horizontal ledger strip (`Room Pot`, `Early-Exit Bonus`, `Your Payout`).
  - Primary/secondary actions (`Join Room & Deposit`, `Claim Deposit & Share` disabled until `00:00`, `Leave Early` with 1-click confirmation guard).
  - Inline **Session Receipt** banner upon claiming at `00:00`.
  - Discreet `Demo: Simulate Another Student Leaving Early` trigger and `Demo: Jump to 00:10` test helper.
  - Recent Room Activity table (responsive two-line rows on `< 640px`, flat table on `>= 640px`).

### 3.2 Wallet & Execution Modes
- **Demo Mode (`simulated`)**: Instant local execution using the pre-funded Demo Wallet (`100.00 Testnet SUI`), allowing full testing without gas or wallet extensions.
- **Sui Testnet (`testnet`)**: Queries live Sui Testnet JSON-RPC (`https://fullnode.testnet.sui.io:443`) for system `0x6` Clock timestamps and real wallet SUI balances, with Slush Wallet / Sui Wallet detection and sandbox fallback.

---

## 4. Non-Goals (Out of Scope)
- Guaranteed investment returns, APY emissions, or external DeFi yield farming.
- Invasive browser-tab surveillance or webcam monitoring.
- Multi-day lockups or transferable/speculative NFT badges (`YetiFocusPass` omits `store` by design).
