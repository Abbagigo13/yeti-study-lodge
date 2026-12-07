# Design System — Yeti Study Lodge

## 1. Design Philosophy
Yeti Study Lodge follows a **calm, high-trust editorial** visual language ("Warm Alpine Paper meets Plain-English Utility"). It deliberately avoids dark neon Web3 clichés, glowing gradients, and nested card clutter.

---

## 2. Color Tokens

| Token | Hex | Usage |
| :--- | :--- | :--- |
| **Paper Canvas** | `#F6F4EF` | Primary page background and sticky header surface |
| **Warm Stone Tint** | `#EFECE4` | Inactive tabs, modal button surfaces, progress ring track |
| **Crisp Panel** | `#FFFFFF` | Study Room stage, white hero quick-pick bar, activity table, modals |
| **Forest Ink** | `#16221D` | Primary headings, body emphasis, active countdown numbers |
| **Muted Slate** | `#52605A` | Body copy, subtitles, table headers, secondary labels |
| **Hairline Border** | `#E2DDD2` | 1px section dividers, table row lines, panel borders |
| **Deep Pine** | `#1F4E3D` | Primary CTAs, italic hero emphasis, circular progress ring, completed states |
| **Deep Pine Hover** | `#173D2F` | Hover state for primary buttons |
| **Warm Amber** | `#B45309` | Early-exit warnings (`Leave Early`) and form validation notices |
| **Soft Mint Highlight** | `#E6F4EC` | Temporary 1.6s highlight on `Early-Exit Bonus` when a student leaves early |

---

## 3. Typography

- **Editorial Serif (`--font-serif`)**: `'Newsreader', Georgia, serif`
  - Used for page headlines, section titles, and modal titles.
  - Key emotional phrases in hero headlines use italic Deep Pine (`<em className="italic text-[#1F4E3D]">`).
- **UI & Body Sans (`--font-sans`)**: `'Inter', system-ui, -apple-system, sans-serif`
  - Used for plain-English prose, tables, form inputs, and navigation links.
- **Numeric & Timer Mono (`--font-mono`)**: `'JetBrains Mono', monospace` with `font-variant-numeric: tabular-nums`
  - Strictly reserved for countdown clocks, SUI balances, transaction digests, and Move snippets.

---

## 4. Layout & Structural Rules
- **Hairline Separation Over Card Grids**: Sections are separated by `1px solid #E2DDD2` horizontal rules and generous vertical whitespace rather than wrapping every item in elevated boxes.
- **Tabular Ledger Strips**: Metrics (`Room Pot`, `Early-Exit Bonus`, `Your Payout`) sit in a 3-column grid divided by `divide-x divide-[#E2DDD2]`.
- **Single-Line Navigation**: Top header navigation links are unboxed text links (`whitespace-nowrap shrink-0`) with a subtle `1.5px` bottom indicator for the active view.
- **Mobile-First Study Stage (`< 768px`)**:
  - Top room selector collapses into a horizontal scrollable pill bar (`2m Quick Test` | `25m Focus` | `50m Deep Block` | `+ New Room`).
  - Countdown timer, 3-column ledger strip, and primary CTA remain visible above the fold on `375px–412px` viewports.
  - Activity table renders as compact two-line rows below `640px` to prevent horizontal scrolling.
