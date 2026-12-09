# Greggy v21 redesign: clean and organised

**Feedback from the user on v20:** "still bland and unappealing". They want it organised and clean like other fitness apps.

**Why v20 failed:**
- The glow effects (beams, spotlight, shimmer) were decoration on top of a cluttered layout.
- Every card has the same grey box, border and weight, so nothing stands out.
- Cards hold paragraphs of explanation.
- The condensed display font shouts everywhere.

Fixing it means structure and restraint, not more effects.

## References (patterns only; copy no branding, assets or text)
- **Strong:** native iOS look. Grouped inset lists, tons of whitespace, one accent colour, set table with columns.
- **Hevy:** dark, calm and organised. Exercise rows with round thumbnails, a set table (SET / PREVIOUS / KG / REPS / ✓), a clear routine list, and one blue accent.
- **Apple Fitness:** true black, a few bold coloured numbers, big stat tiles, small grey uppercase section labels.

## Foundations
- **Background:**
  - Dark mode: true black `#000`. Grouped surfaces `#1C1C1E`, raised surfaces `#2C2C2E`.
  - Light mode: background `#F2F2F7`, surfaces `#FFFFFF`.
  - No borders on cards. Separate them with surface colour and spacing.
- **Corners:** 14px on cards, 10px on buttons and inputs, full pill on chips.
- **Spacing:** an 8px grid. 16px page padding, 12px gap between cards, 24–28px between sections.
- **Type:**
  - System font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif`).
  - Large page title 32/700 with tight tracking. Card title 17/600. Body 15/400. Secondary text 13/400 in grey `#8E8E93`.
  - Section labels 13/600, UPPERCASE, grey, letter-spacing .04em, sitting above each group like iOS.
  - Keep Barlow Condensed only for big numbers (stats, weights, timer), or drop it.
  - Use tabular numbers everywhere.
- **Colour:**
  - One accent for actions and active states (use the brand red/orange from the icon, or a clean blue; pick one and use it everywhere).
  - Day colours (`C[r.col]`) appear only as small markers: a 4px left bar, a dot, or a ring. Never fill whole cards with them.
  - Green only for completed sets.
- **Effects:** remove `body::before` glow, the panel spotlight, `.beam`, `.shim`, `.shiny` and the ripple. Keep the progress rings, the sliding tab pill and a subtle fade-in (opacity only, no blur).
- **Icons:** one consistent stroke icon set as inline SVG (1.75px stroke), in the nav and in list rows.
- **Copy:** cut it hard. Each card gets a title plus at most one short line. Move explanations behind an info button or into a detail sheet.

## Components
- **List row:**
  - 56–64px tall. Leading 40px rounded thumbnail or icon, then title and grey subtitle, then a trailing value or chevron.
  - Hairline separators inset from the left, grouped in one surface card.
  - Exercise thumbnails come from `form/<F[n].id>/0.jpg`, which is already local. Fall back to a muscle-coloured monogram.
- **Stat tile:** grey label on top, big number, small unit, optional tiny sparkline or ring. Use a 2-column grid.
- **Primary button:** full-width, 50px, accent fill, white 17/600 text. Secondary buttons use a tinted surface.
- **Chip:** 32px pill on the raised surface. When selected, it takes an accent tint.
- **Week strip:** 7 day circles with letters. Done days get a filled day colour; today gets an accent ring.
- **Sheets:** bottom sheet with a grabber, 20px top corners, and grouped rows inside.
- **Tab bar:** translucent blur, hairline on top, 5 icons with labels. The active tab uses the accent colour. No blob pill, or only a very subtle one.

## Screens
- **Today**
  - Header: date in small grey text, then the large title "Today". Greg avatar at the top right opens Coach.
  - Week strip.
  - Today's workout card:
    - Day name, a coloured dot and the split label.
    - The meta line "6 exercises · ~55 min · Chest, Shoulders, Triceps".
    - A horizontal row of exercise thumbnails.
    - A full-width Start button.
    - The Preview link becomes a secondary text button.
  - Coach tip: one compact row with an icon, a one-line headline and a chevron into Coach. No paragraphs.
  - Stats grid: streak, this week as a ring, volume this week, and bodyweight trend.
  - "This week" grouped list of the days, each with a status (done ✓ / today / upcoming) and a chevron.
- **Workout** (keep the swipe carousel, one exercise per slide, and all current behaviour)
  - Top bar: routine name, elapsed timer, Finish button. Under it, a thin progress bar.
  - Exercise header: thumbnail, name, muscle in grey, a "⋯" menu, and the form demo behind a thumbnail tap.
  - Sets as a **table** with the columns SET | PREVIOUS | KG | REPS | ✓.
    - Rows are tappable. The active row is highlighted, and completed rows get a soft green tint.
    - Keep the existing big steppers for the active set, directly under the table.
  - The goal or target goes in a single slim tinted line, not a box.
  - Rest timer: a floating pill above the tab bar.
- **Progress:** segmented control (Charts / History / Calendar). Charts are cards with a title, current value and delta, and a clean line with no grid clutter. History is a grouped list by week.
- **Coach:**
  - Greg header with the one-line verdict.
  - Bento stats.
  - "Today's targets" as a grouped list with weight×reps on the right and a small green delta chip.
  - Findings as compact rows (icon plus title plus one line), expandable for detail and actions.
- **Me:** grouped settings-style lists: Profile, Body (weight, calories), Equipment and plates, Plan (onboarding, restore trainer plan), Data (backup, export), About.
- **Onboarding** (being built now): one question per screen, large title, option cards with icon and subtitle, a progress bar at the top, and a sticky Continue button.

## Rules
- Do not change features, data or `gymlog.*` keys. This is presentation only.
- The `data-*` handlers must keep working.
- Light and dark mode must both be clean. Check at 375×812.
