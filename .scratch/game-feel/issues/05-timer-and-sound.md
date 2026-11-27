# 05 - Timer and sound

Status: done
Blocked by: 04

## What

Time pressure and sound. See the spec, sections Timer and Sound, and the mockup ("10 dernières secondes" button).

## Timer

- Full-width bar at the top of the screen that shrinks, built on `useGameTimer`.
- Fixed thresholds: under 30 s orange + slow pulse; under 10 s red + ghost number behind the path hitting each second + pulsing red vignette + trembling bar; under 5 s everything twice as fast.
- `prefers-reduced-motion`: ghost number fixed, no vignette pulse, no tremble.

## Sound

- A small Web Audio module, no audio files: pop (submit), tick (partner played), flip (reveal), heat note (pitch rises with the score), chord (fusion), clock tick + heartbeat (last 10 s, heartbeat doubles under 5 s), falling note (loss), low buzz (refused word).
- Audio context created on the first click or key press.
- Mute button in the header, on by default, choice remembered in `localStorage` (wrapped in try/catch).

## Logic to extract and test

- `timerStage(msLeft)`: `calm` / `warn` / `danger` / `hurry`.

## Done when

- The last 10 s feel stressful in a real game, and sounds play at each step.
- Muting works and survives a reload.
- Tests for `timerStage` pass.

## Comments

### 2026-11-27 - Implemented

- `src/game/timer.ts` (`timerStage`, thresholds in `TIMER_THRESHOLDS_MS`), `src/game/sound.ts` (Web Audio, mute switch shared app-wide, stored under `wg-sound`), `TimerBar` component. The ghost number, the vignette and the sounds are wired in `GameView`.
- The stress effects only run once the server has started the clock (`startedAt`, after round 1).
- Sounds were not heard during development (no audio in the test browser): check them by playing.
