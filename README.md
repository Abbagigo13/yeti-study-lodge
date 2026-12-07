# Yeti Study Lodge

**Put real focus behind every study session.**  
A calm, plain-English focus accountability app built for the **Sui Network (CLAY Hackathon)**.

---

## Why We Built Yeti Study Lodge

Studying alone with a standard countdown timer has one obvious flaw: **quitting costs nothing**. When a free timer reaches minute twelve and your phone lights up, closing the tab carries zero consequence.

At the same time, most crypto "focus-to-earn" apps alienate ordinary students with speculative token emissions, noisy dark-neon interfaces, and blockchain jargon before you can even start a 25-minute timer.

**Yeti Study Lodge** takes a quieter approach:
- **Accountability without trading:** You place a temporary, refundable **SUI** deposit into a timed study room. Finish the session and 100% of your deposit returns to you.
- **Real, zero-inflation yield:** If anyone in your room quits before the timer finishes, they get **80%** of their deposit back immediately and leave **20%** in the room's bonus pot—split equally among everyone who stays until `00:00`.
- **Designed like a calm reading room:** Built on a warm paper/stone editorial palette (`#F6F4EF` / `#1F4E3D`), clear plain-English explanations, and a built-in Web Audio cabin rain & electric piano soundscape.

---

## How the Focus Game & Payout Loop Works

1. **Pick or start a room:** Choose `2m Quick Test Room` (5 SUI), `25m Focus Round` (10 SUI), `50m Deep Block` (25 SUI), or click **Start a Room** to set your own duration and deposit.
2. **Join with your deposit:** Connect the pre-funded **Demo Wallet** (100 Testnet SUI, zero setup) or a Sui wallet (`Slush` / `Sui Wallet`) and lock your deposit for the sprint.
3. **Stay with the timer:** Keep your focus steady until `00:00`. Optionally toggle **Cabin Rain & Rhodes** for distraction-free ambient audio synthesized directly in your browser.
4. **Collect or leave early:**
   - **Finish (`00:00`):** Click **Claim Deposit & Share** to reclaim 100% of your deposit plus your equal share of any early-exit bonus pot, and view your inline **Session Receipt**.
   - **Leave early:** Click **Leave Early (80% Refund, 20% to Pot)** and confirm once—80% returns immediately and 20% rewards the students who finish.

---

## How to Explore the App

1. **How It Works (Landing Page):** Read the plain-English overview, pick a room duration directly from the hero bar, and inspect the *Room Rules at a Glance*, *What Each Status Means* table, and *Common Questions*.
2. **Study Room (Interactive Demo):**
   - Click **Connect Wallet** → **Demo Wallet** to start with `100.00 Testnet SUI`.
   - Join the **2m Quick Test Room** (`5 SUI`).
   - Click **Demo: Simulate Another Student Leaving Early** below the timer panel to watch the **Early-Exit Bonus** highlight and **Your Payout** increase in real time.
   - Click **Demo: Jump to 00:10** to fast-forward the timer, let it hit `00:00`, and claim your **Session Receipt**.
   - Toggle **Cabin Rain & Rhodes** and adjust the volume slider in the Study Room header.
3. **Plain Guide:** Click **Plain Guide** in the top navigation for a hairline-indexed reader view, including a collapsible **For Builders (Developer & Contract Reference)** section at the bottom with Sui Move structs (`StudyRoom`, `SessionTicket`, `YetiFocusPass`), `0x6` Clock verification, `@mysten/sui` PTB snippets, and CLI publish commands.

---

## Project Structure & Documentation

```text
├── README.md                           # Project overview & exploration guide
├── docs/
│   ├── prd.md                          # Product requirements, target users, and scope
│   ├── design-system.md                # Warm paper/pine palette, typography, and layout rules
│   ├── architecture.md                 # React modules, Sui object model, and Web Audio pipeline
│   ├── implementation.md               # State lifecycle, Sui JSON-RPC service, and components
│   ├── security.md                     # Move invariants, 80/20 math safety, and UX guards
│   ├── testing.md                      # Automated checks and interactive QA walkthrough
│   └── agents.md                       # AI/contributor conventions and verification checklist
└── src/
    ├── App.tsx                         # Main state machine and timer loop
    ├── lib/
    │   ├── lofiAudio.ts                # Pure Web Audio API brown-noise rain & Rhodes synth
    │   └── suiService.ts               # Room presets, Testnet JSON-RPC, and wallet helpers
    └── components/
        ├── TopNav.tsx                  # Sticky editorial header
        ├── EditorialLandingAndGuide.tsx# How It Works + Plain Guide + Builder appendix
        ├── StudyRoomView.tsx           # Interactive timer, soundscape bar, ledger, & activity
        ├── CreateRoomModal.tsx         # Custom room launcher
        └── WalletModal.tsx             # Demo / Slush / Sui Wallet + Testnet toggle
```

---

## Running Locally

```bash
# Install dependencies
npm install

# Start development server on port 3000
npm run dev

# Run TypeScript typecheck
npm run lint

# Build production bundle
npm run build
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Audio:** Browser-native Web Audio API (`LofiSynthEngine`, zero external audio dependencies)
- **Blockchain Target:** Sui Network (`StudyRoom` Shared Object, `SessionTicket` Owned Object, `YetiFocusPass` Soulbound Object, System Clock `0x6`)
