# 04 - Fusion and end screen

Status: open
Blocked by: 03

## What

The winning moment and the end of a game. See the spec, sections A round (step 6) and End screen.

## Behaviour

- **Fusion** when the round's words are the same: both cards slide together (anticipation then snap), merge into one gold card showing the word and both player tags, the threads end in it. Flash, small screen shake, confetti in the heat colours from the fused card (small hand-written canvas, or `canvas-confetti`).
- About 2 s later, the **end screen** slides up over the game screen (replaces the `BaseModal` of `GameSettingsArea`):
  - Win: "Même mot au round N", the word in a large gold card, the **stars** (they pop in one after the other), stats (rounds, time, best heat), path recap (colour square, `my word · partner's word`, level).
  - Stars: 3 up to 3 rounds, 2 from 4 to 6, 1 from 7, none on a loss. Thresholds in one constant, to tune by playing.
  - Loss: "Temps écoulé", "Pas cette fois", the closest pair and its heat, stats, recap.
  - Recap: revealed rounds only.
  - One button: "Retour à l'accueil".
- `prefers-reduced-motion`: no slide or shake, few confetti.

## Logic to extract and test

- `endSummary(game, userId)`: outcome, rounds count, time used, best heat, closest pair, recap rows (revealed rounds only).
- `starsFor(outcome, rounds)`: 0 to 3, test each threshold boundary (3/4 and 6/7 rounds) and the loss.

## Done when

- Win and loss both show the end screen, with a human partner and with the bot.
- Tests for `endSummary` pass.
