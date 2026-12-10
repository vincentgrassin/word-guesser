# Game feel: a game screen that reacts

Status: done

## Goal

The game screen feels flat: nothing moves or reacts at the key moments of a round. Rebuild it around **heat** (see `GLOSSARY.md`): the closer the two words of a round, the hotter the screen gets and the faster it pulses, up to the **fusion** when both players write the same word.

Interactive mockup, the reference for look, timings and sounds: https://claude.ai/artifact/QYzcddnCEFL3M3NnSBEpPw (scripted partner, simulated scores). Decided in a grilling session on 2026-11-27.

## Scope

- The game screen (`GameView`) only. The lobby is redesigned later, and only gets the global changes: French texts, font, light theme.
- One team of 2 players: a human pair, or a human and the bot (Solo). What the screen shows of another team is decided with the Duel spec.
- All displayed texts in French, across the whole app, including the error messages sent by the backend.

## Visual identity

- Keep the neo-brutalist base: thick black borders, hard offset shadows, dotted background, the app's blue.
- **Light theme only.** Remove the `prefers-color-scheme: dark` block of `main.css` and declare `color-scheme: light`, for the whole app.
- Display font **Bricolage Grotesque** for titles and played words, self-hosted with `@fontsource` (no request to Google). Body text stays Inter. Remove the global `font-weight: normal` of `main.css`.
- **Player colours**, outside the heat palette: on every screen, *me* is teal and on the left, the partner is violet and on the right. Avatars show the initial of the user name. The bot shows a robot icon instead.

## Layout

- A **header** replaces the yellow sidebar: game name, round number, avatars, timer, mute button, and a small menu with Quit and Delete (Delete for the creator only, as today).
- The **path** takes the full width, with a maximum width on desktop. The newest round is at the bottom, above the input, and the path scrolls to it.
- Each round is a row: `my card · link (gauge + heat) · partner's card`.
- **Threads**: one line per player, in the player's colour, links their cards from one round to the next. Dotted while the current round's card is not played yet. At the fusion, both threads end in the fused card.
- **Card gap**: the gap between the two cards of a row shows the heat. Cold rows sit far apart, hot rows close in. The gap animates at the reveal. There is no "warmer / colder" text: the threads leaning in or out show the trend.
- The **input** is docked at the bottom, large, focused at each new round, Enter submits.

## A round

1. **Waiting for a partner** (game `opened`): an empty dotted slot "En attente d'un partenaire…", a "Copier le lien d'invitation" button (the game URL), and the input disabled.
2. **Playing**: when the partner has played, their card drops in **face down** (solid violet with a halftone dot pattern, "a joué ✓"). The server already hides the partner's word until the round is complete. After I submit, my card rises from the input into my slot and the input shows "En attente de <partner>…".
3. **Refused word**: the server's reason (in French) shows under the input, and the input shakes.
4. **Reveal**, as soon as the round is complete, **with no countdown**: the partner's card flips, then the gauge fills and the heat label pops. Under one second in all. The next round's input is usable right away.
5. **Heat** of the row: level label + degrees, e.g. `Chaud · 49°`. Degrees are the score × 100, rounded, between 0 and 100.
   - **Only the latest revealed row pulses**, until the next reveal. Heartbeat that speeds up with heat: Froid still, Tiède slow, Chaud fast with a glow, Brûlant very fast with a glow and a tremble. Older rows keep their colour and stop.
   - The screen background takes a tint of the latest heat.
   - **Unknown word** (score `null`): `?`, no gauge, maximum gap, no pulse.
   - **Semantics off on the server** (no scores on a complete round): neutral fixed gap, no gauge, no degrees, no pulse.
6. **Fusion** (same word): both cards slide together and merge into one gold card (100°), with a flash, a small screen shake, a rising chord and confetti in the heat colours. Then the end screen.

## Timer

- A full-width bar at the top of the screen that shrinks. Fixed thresholds, whatever the game duration:
  - under 30 s: orange, slow pulse;
  - under 10 s: red, and the stress kicks in: a big ghost number behind the path that hits at each second, a pulsing red vignette on the screen edges, a heartbeat sound each second that doubles under 5 s, and the bar trembles.
- The server still ends the game (`END_GAME`); the frontend only displays.

## End screen

Replaces the modal.

- **Win**: the shared word in large, a **star rating**, stats (rounds, time, best heat), path recap.
  - Stars from the number of rounds only: 3 stars up to 3 rounds, 2 stars from 4 to 6, 1 star from 7. Thresholds to tune by playing, kept in one constant.
  - No stars on a loss.
- **Loss**, not punishing: "Temps écoulé", the closest pair of words and its heat, stats, path recap.
- The recap shows revealed rounds only: a round left half-played when time runs out is not in it.
- One action: **"Retour à l'accueil"**. No share, no rematch.

## Sound

- On by default, with a mute button in the header; the choice is remembered in the browser (`localStorage`, wrapped in try/catch).
- Generated with Web Audio, no audio files. As in the mockup: pop on submit, tick when the partner plays, card flip, a heat note whose pitch rises with the score, a rising chord on fusion, a ticking clock and a heartbeat in the last 10 s, a soft falling note on loss.
- Browsers block sound until the first click or key press: create the audio context then.

## Accessibility

- `prefers-reduced-motion`: no flip, pulse, tremble, shake, vignette, gauge animation or ghost-number hit. The ghost number stays, fixed, and sounds stay.
- Status texts (partner played, waiting, refused word) go through a `role="status"` region.

## Delivery

One ticket per step, in order. Each step is playable on its own.

1. `01-french-texts`: every displayed text in French, backend messages included.
2. `02-identity-and-path`: light theme, font, player colours, header, path, threads, card gap.
3. `03-round-and-reveal`: face-down card, input, refused word, reveal, gauge, degrees, pulse, tint, waiting slot.
4. `04-fusion-and-end-screen`.
5. `05-timer-and-sound`.

## Tests

Vitest on the pure logic only: heat level and degrees from a score, card gap from a score, path rows and recap from the game's rounds, timer stage from the time left. No visual or end-to-end tests for animations: the feel is checked by playing.

## Out of scope

- The lobby redesign.
- What the screen shows of another team (Duel).
- A partner who leaves or disconnects: current behaviour, texts translated.
- A "typing…" indicator (needs a backend event).
- Share text, rematch, dark theme.
