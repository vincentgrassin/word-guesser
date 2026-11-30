# 01 - Page layout, header and pitch

Status: open

## What

Lay out the new lobby and make it explain the game. See the spec, items 1 to 3 and 7, and the mockup's "Accueil — ordinateur" and "Accueil — mobile" artboards.

- **Page container**: centred with a maximum width (about 1120 px), the dotted background, and the vertical gaps of the mockup.
- **Header**: the app name on the left. The right side is a placeholder holding the current buttons ("Créer une partie", "Mes réglages") until tickets 02 and 04 replace them.
- **Pitch**: the `h1` and the sentence, in the display font (`--font-display`, Bricolage Grotesque).
- **How it works**: the 3 numbered steps. They sit under the pitch on desktop. On a phone they move below the game lists, as "Comment ça marche".
- **Footer**: the licence credits, styled as in the mockup.

The current game grid stays in place, below the pitch, until ticket 03.

## Files

- `views/HomeView.vue`: the new layout.
- `components/WelcomeArea.vue`: replaced by the header. Delete it if nothing else uses it.
- New components only if they are reused or keep `HomeView` readable, e.g. `components/lobby/LobbyHeader.vue` and `components/lobby/HowItWorks.vue`.

## Done when

- At desktop width and at 390 px, the page matches the mockup for the parts above. Nothing scrolls sideways.
- There is a single `h1`, the pitch title.
- Creating and joining a game still work through the old buttons and grid.
- Frontend tests pass. Update `HomeView.spec.ts` if it asserts on the old title.
