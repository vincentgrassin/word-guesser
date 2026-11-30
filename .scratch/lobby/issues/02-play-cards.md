# 02 - Play cards and create game modal

Status: open

## What

The two ways to start a game, and landing on the game once it is created. See the spec, "Page" item 4 and "Starting a game", and the mockup's "Créer une partie à plusieurs" artboard.

- **"Contre le bot" card** (yellow): a "Niveau du bot" radio group shown as a segmented control (Facile / Normal / Difficile, Normal selected) and a "Lancer la partie →" button. One click sends `CREATE_GAME` with `type: 'solo'`, the level, the default duration (2 min) and the name "Partie de <pseudo>".
- **"À plusieurs" card** (white): a "Créer une partie" button that opens the new create game modal. On desktop, an "ou rejoindre une partie ↓" link goes to `#open-games` (the anchor lands with ticket 03).
- **Create game modal**:
  - "Nom de la partie", prefilled with "Partie de <pseudo>", `maxlength` 40.
  - "Nombre de joueurs", radio buttons from 2 to 6.
  - "Temps pour trouver le mot", radio buttons for 2, 5 and 10 min.
  - "Annuler" and "Créer la partie" buttons.
  - The mode choice (Classique / Solo) is gone: this form always creates a `basic` game.
- **Landing on the created game**:
  - In `useGamesStore`, remember that this client asked for a game, e.g. `pendingCreation`.
  - On the next `CREATE_GAME` whose `settings.createdBy` is my `userId`, clear it and go to `/game/<gameId>`.
  - On `ERROR`, clear it: the error banner shows as today.
  - Keep the store free of router logic if possible: `HomeView` can watch a `lastCreatedGameId` and navigate.
- Remove the old "Créer une partie" header button and `GameCreationForm.vue`'s mode and bot level fields. Rewrite the form, or replace it with a new `CreateGameForm.vue`.

## Tests

In `HomeView.spec.ts`, with the fake game server:

- "Lancer la partie" with "Difficile" selected sends a Solo `CREATE_GAME` with `botLevel: 'hard'`. When the server answers, the app shows the game.
- The create form sends the chosen `maxPlayers` and `duration` (in milliseconds) and the prefilled name, then shows the game.
- A `CREATE_GAME` created by another player does not navigate.

## Done when

- A player alone reaches a game against the bot in one click from the lobby.
- A player creating a multiplayer game lands on its waiting screen, where the invite link can be copied.
- Frontend tests pass.
