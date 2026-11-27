# 03 - A round: presence, input, reveal and heat

Status: open
Blocked by: 02

## What

Make each round react. See the spec, section A round, and the mockup for timings.

## Behaviour

- **Waiting for a partner** (game `opened`): dotted slot "En attente d'un partenaire…", "Copier le lien d'invitation" button (`navigator.clipboard`, select the URL as a fallback), input disabled.
- **Partner played**: their card drops in face down (solid violet, halftone dots, "a joué ✓"). Status text "<partner> a joué ✓ À toi !".
- **Submit**: my card rises into my slot, input disabled with "En attente de <partner>…".
- **Refused word** (`ERROR` event while playing): reason under the input, input shakes, the word stays in the input to fix it.
- **Reveal**, no countdown: flip of the partner's card (~450 ms), then gauge fill, label pop and card gap animation. Input usable right away.
- **Pulse**: only the latest revealed row, heartbeat speed by level (Tiède 1.5 s, Chaud 0.95 s, Brûlant 0.6 s + tremble), glow in the heat colour.
- **Tint**: the screen background takes the latest heat colour, stronger when hotter.
- Unknown word and semantics off: as in the spec (no gauge, no pulse).
- `prefers-reduced-motion`: no flip, drop, rise, shake or pulse.

## Done when

- A full game shows each step above, with a human partner and with the bot.
- Reduced motion checked in the browser settings.
