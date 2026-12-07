# Agent & AI Contributor Guidelines — Yeti Study Lodge

This file documents the engineering conventions, design guardrails, and verification rules for AI agents and contributors working on **Yeti Study Lodge**.

---

## 1. Visual & Editorial Guardrails
- **Never reintroduce dark mode or neon Web3 aesthetics.** Keep the warm stone/paper editorial palette (`#F6F4EF` background, `#EFECE4` surface tint, `#FFFFFF` panels, `#16221D` ink, `#52605A` slate body copy, `#1F4E3D` deep pine accent, `#B45309` subtle amber for early-exit warnings, `#E2DDD2` 1px hairline borders).
- **Typography**: Preserve `Newsreader` (with italic `#1F4E3D` emphasis) for editorial headings, `Inter` for plain-English prose and tables, and `JetBrains Mono` (`tabular-nums`) for countdown timers, SUI amounts, and Sui IDs.
- **Plain-English Copy First**: Keep user-facing Study Room and Guide copy free of Move compiler jargon (`Balance<SUI>`, `has key`, `0x6`) outside of the collapsible `For Builders (Developer & Contract Reference)` appendix.

---

## 2. Codebase & Architecture Conventions
- **Stack**: React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@import "tailwindcss";` in `src/index.css`), `lucide-react` icons.
- **Zero External Media Fragility**:
  - Do not reference external CDN MP3s or unverified third-party image URLs.
  - Ambient cabin audio must remain self-contained in `src/lib/lofiAudio.ts` using browser Web Audio API (`AudioContext` initialized strictly on user gesture).
- **State Integrity**:
  - Timer progress and expiration must calculate from `unlockTimeMs - nowMs` rather than decrementing integers in `setInterval`.
  - Early-exit actions must always require the inline two-step confirmation guard before mutating balances.

---

## 3. Verification Checklist Before Merging
1. Run `npm run lint` (`tsc --noEmit`) — must pass with zero errors.
2. Run `npm run build` (`vite build`) — must produce a clean `dist/` bundle.
3. Verify mobile viewport (`375px` width) has zero horizontal page overflow in `Study Room`, `How It Works`, and `Plain Guide`.
4. Verify `Cabin Rain & Rhodes` toggles cleanly without throwing `AudioContext` warnings on initial page load.
