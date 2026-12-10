# 02 - Visual identity, header and path

Status: done
Blocked by: 01

## What

Lay out the new game screen and the new visual identity, without the round animations yet (ticket 03). See the spec, sections Visual identity and Layout, and the mockup.

## Behaviour

- **Light theme only**: remove the dark block of `main.css`, add `color-scheme: light`. Applies to the whole app.
- **Font**: `@fontsource` Bricolage Grotesque for titles and played words. Remove the global `font-weight: normal`.
- **Tokens**: heat colours (existing blue, yellow, orange, red), gold for the fusion, player colours (teal, violet) as CSS variables and Tailwind colours.
- **Header** replaces `GameSettingsArea` as a sidebar: game name, round number, avatars (initial, robot icon for the bot), timer as text for now, menu with Quit / Delete.
- **Path**: rows `my card · link · partner's card`, newest at the bottom, scrolls to the newest. Replaces `RoundsArea` / `RoundItem` / `BetItem`.
- **Threads**: one line per player in their colour between their consecutive cards, drawn in an SVG layer behind the rows and recomputed when the layout changes. Dotted towards a card not played yet.
- **Card gap** from the row's score: maximum when cold or unknown, minimum when hot, neutral when semantics are off. For now the heat label shows level + degrees without animation.
- **Input** docked at the bottom (refusal and animations come in ticket 03).

## Logic to extract and test

- `heatOf(score)`: level (`low` … `extreme`, or unknown) and degrees (score × 100, rounded, clamped to 0–100). Reuses `scoreLevel` from `shared`.
- `cardGap(score)`: the gap for a score, unknown, or semantics off.
- `pathRows(game, userId)`: one row per round with my word, the partner's word (or played / not played), the score. Builds on `sortRoundMessages`.

## Done when

- The game is fully playable on the new layout, desktop and phone width.
- Tests for the three functions above pass.

## Comments

### 2026-11-27 - Implemented with ticket 03

- Tickets 02 and 03 touch the same components (rows, cards, input): implemented and committed together.
- New components in `src/components/game/`: `GameHeader`, `PlayerAvatar`, `GamePath` (threads in an SVG layer, redrawn on every animation frame), `PathRow`, `WordCard`, `WordComposer`. Logic in `src/game/heat.ts` and `src/game/path.ts`.
- Removed: `GameSettingsArea`, `GameSettingItem`, `ActionsArea`, `PlayersArea`, `RoundsArea`, `RoundItem`, `BetItem`, `BetFormArea`, and `formatTime` (no longer shown).
- The game over modal moved into `GameView` until ticket 04 replaces it.
- The global server error banner is hidden on the game route: the refusal shows under the input there.
