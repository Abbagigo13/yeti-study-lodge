# Architecture — Yeti Study Lodge

## 1. Frontend Architecture
Yeti Study Lodge is a modular React + TypeScript + Vite single-page application styled with Tailwind CSS v4.

```text
src/
├── App.tsx                             # Root state machine (rooms, ticket, timer heartbeat, wallet, toasts)
├── main.tsx                            # React 19 DOM entry point
├── index.css                           # Tailwind v4 import, font variables, tabular-nums, equalizer CSS
├── types/
│   └── lodge.ts                        # Domain interfaces (StudyRoom, SessionTicket, YetiFocusPass, etc.)
├── lib/
│   ├── lofiAudio.ts                    # Pure browser Web Audio API rain + Rhodes chord synthesizer
│   └── suiService.ts                   # Room presets, Sui Testnet JSON-RPC queries, wallet connectors
└── components/
    ├── TopNav.tsx                      # Sticky stone header (Study Room | How It Works | Plain Guide | Wallet)
    ├── MobileBottomNav.tsx             # Mobile (<768px) fixed bottom view switcher
    ├── EditorialLandingAndGuide.tsx    # How It Works landing + Plain Guide docs + collapsible Builder notes
    ├── StudyRoomView.tsx               # Interactive timer, Cabin Soundscape bar, 3-col ledger, activity table
    ├── CreateRoomModal.tsx             # Modal for launching custom duration & deposit cohorts
    ├── WalletModal.tsx                 # Demo Wallet, Slush Wallet, Sui Wallet + Demo/Testnet toggle
    ├── ToastContainer.tsx              # Non-intrusive notification stack
    └── YetiEmblem.tsx                  # Editorial square pine mark + 3-bar CSS waveform indicator
```

---

## 2. Sui Network Object Model (Builder Reference)
Yeti Study Lodge leverages Sui's object-centric architecture to eliminate global state contention:

1. **`StudyRoom` (Shared Object)**:
   - One independent shared object per study cohort (`has key`).
   - Stores `vault: Balance<SUI>`, `forfeit_pool: Balance<SUI>`, `active_stakers: u64`, `duration_ms: u64`, and `stake_amount_mist: u64`.
   - Because each cohort is its own object, transactions in separate rooms execute in parallel without locking a global contract map.
2. **`SessionTicket` (Owned Object)**:
   - Minted upon `join_room` and transferred to the participant (`has key, store`).
   - Anchors `unlock_time_ms = clock.timestamp_ms() + room.duration_ms` against Sui's canonical consensus Clock (`0x6`).
   - Burned on either `abandon_session` or `settle_session`.
3. **`YetiFocusPass` (Soulbound Owned Object)**:
   - Uses `has key` **without** `store`, making it non-transferable at the Move bytecode level.
   - Tracks `total_focus_minutes`, `completed_sessions`, and `current_streak`.

---

## 3. Web Audio Synthesis Pipeline (`src/lib/lofiAudio.ts`)
To keep the study room distraction-free and free of external MP3 dependencies:
- **Lazy Initialization**: `AudioContext` is instantiated only on user click (`start()` / `toggle()`), preventing browser autoplay warnings.
- **Brown-Noise Rain**: A 4-second stereo brown-noise buffer is looped through a `95Hz` high-pass filter and `520Hz` low-pass `BiquadFilter` for gentle cabin rain ambience.
- **Rhodes Chord Loop**: Triangle + sine oscillator pairs with slight tape detune (`±3 cents`) and exponential low-pass envelopes play a `Dm9 -> G13 -> Cmaj9 -> A7sus4` progression every `3.6s`.
- **Live Volume Control**: A `GainNode` master bus smoothly ramps gain (`linearRampToValueAtTime`) from the Cabin Soundscape volume slider.
