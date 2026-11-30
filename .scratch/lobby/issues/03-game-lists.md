# 03 - Game lists and empty state

Status: open

## What

Replace the grid of game cards with two lists that say what you can do with each game. See the spec, "Page" items 5 and 6, and the mockup's desktop artboard (both lists) and phone artboard (empty state).

- **A pure helper** in `utils/helpers.ts`, e.g. `splitLobbyGames(games, userId)`, returning `{ mine, open }`:
  - `mine`: games with status `opened` or `started` that I am a player of or created (`settings.createdBy`). A `basic` game's creator only takes a seat when opening the game.
  - `open`: games with status `opened` that I am neither a player of nor the creator of.
  - Everything else is left out: finished games, and started games I am not in.
- **"Tes parties en cours"** (hidden when empty): one row per game.
  - The name.
  - The mode: "Contre le bot · <level>" for Solo, "<n> joueurs" otherwise. Reuse `botLevelLabels` and `gameTypeLabels`.
  - "Round <n>" and the time left (`useGameTimer`, or a helper on `startedAt` and `duration`). A game not started yet shows "En attente de joueurs" instead.
  - A "Reprendre" link to `/game/<gameId>`.
- **"Parties qui attendent des joueurs"** (`id="open-games"`), with the count in the title: "1 partie ouverte" / "<n> parties ouvertes".
  - One card per game: the name, "Créée par <creator's user name>" (the player whose `userId` is `settings.createdBy`; leave the line out if the creator is not seated), "<n> / <max> joueurs", "<duration> de jeu" (e.g. "2 min").
  - A "Rejoindre" link to `/game/<gameId>`: `GameView` joins on mount, as today.
- **Empty state** when `open` is empty, with the texts of the spec.
- Remove `GameItem.vue`. Remove the status and type icons (`computeGameStatusIcon`, `DoorIcon`, `SkullIcon`, `DiamondIcon`, `AcidIcon`…) and `BaseText.vue` if nothing uses them any more.

## Tests

- `splitLobbyGames`: covers each status, my game against another player's, and a full game I am not in.
- `HomeView.spec.ts`: a game I created shows in "Tes parties en cours" with "Reprendre". Another player's open game shows with "Rejoindre". A finished game shows nowhere. With no open game, the empty state shows.

## Done when

- Every game shown in the lobby has an explicit action ("Reprendre" or "Rejoindre").
- No unexplained icon is left.
- Frontend tests pass.
