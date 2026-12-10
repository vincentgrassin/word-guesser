# Lobby: a home page that explains the game and gets you playing

Status: done

## Goal

The lobby (`HomeView`) explains nothing and has no main action. A newcomer sees a title, a random ID, two buttons of equal weight and a grid of unreadable cards. Solo, the fastest way to play alone, is hidden behind a radio button in a modal.

Rebuild it so that a newcomer understands the rule in a few seconds and starts a game in one click.

Mockup, the reference for layout and texts: https://claude.ai/artifact/9rj2VFoUhxmi1MDixNpXBE (desktop, phone with no open game, first visit, create game). Diagnosis and mockup validated on 2026-11-30.

## Scope

- The lobby page, the user name modal and the create game modal.
- The game screen is not touched: the game-feel spec (`.scratch/game-feel/`) already rebuilt it.
- No backend change: the server already does everything the lobby needs.

## Visual identity

Same as the game screen (see the game-feel spec): neo-brutalist base, light theme, dotted background, the app's blue `#88AAEE`. The mockup uses Space Grotesk for titles: use the app's display font, **Bricolage Grotesque**, instead. Body text stays Inter.

- **Yellow** (`#FFD91A`) marks the main action only: the "Contre le bot" card.
- Every clickable thing is a real `<button>` or link, at least 44 px high.
- Mobile first: a single column on a phone, and nothing scrolls sideways.

## Page, top to bottom

1. **Header**: the app name on the left. On the right: "Tu joues en tant que **<pseudo>**" and an edit button (`aria-label="Modifier mon pseudo"`) that opens the user name modal. On a phone, only the pseudo and the pencil are shown.
2. **Pitch**: the title "Trouvez le même mot, sans vous parler." and one sentence: "Chacun écrit un mot en secret. Round après round, rapprochez-vous du mot de l'autre. Vous gagnez quand vous écrivez le même."
3. **How it works**: 3 numbered steps.
   - "Écris un mot": N'importe lequel, en secret.
   - "Rapprochez-vous": Un mot qui relie les deux derniers.
   - "Même mot = gagné": Avant la fin du temps.

   On desktop they sit under the pitch. On a phone they move below the game lists, as "Comment ça marche".
4. **Jouer**: two cards side by side, stacked on a phone.
   - **Contre le bot** (yellow): "Seul ? Le bot joue avec toi, tout de suite." It has a segmented "Niveau du bot" control (Facile / Normal / Difficile, Normal selected) and a "Lancer la partie →" button.
   - **À plusieurs** (white): "Crée une partie et envoie le lien à tes amis." It has a "Créer une partie" button that opens the create game modal. On desktop, an "ou rejoindre une partie ↓" link scrolls to the open games.
5. **Tes parties en cours**: the games I am a player of or created, whose status is `opened` or `started`. Each row shows the name, the mode (Solo with its level, or the number of players), the round number, the time left, and a "Reprendre" link to the game. The section is hidden when the list is empty.
6. **Parties qui attendent des joueurs**: the games with status `opened` that I am not in and did not create. Each card shows the name, "Créée par <pseudo of the creator>", "<n> / <max> joueurs", "<duration> de jeu", and a "Rejoindre" link to the game. The section title shows the count, e.g. "3 parties ouvertes".
   - **Empty state**: "Aucune partie ouverte pour l'instant" and "Crée-en une et partage le lien, ou joue contre le bot en attendant."
7. **Footer**: the licence credits of the word vectors, unchanged (required by CC BY-SA).

**Finished games** (`win`, `loss`) and **started games I am not in** are not shown anywhere in the lobby.

## Starting a game

- **Contre le bot**: one click creates a Solo game with the chosen level, the default duration (2 min) and the name "Partie de <pseudo>". The player then lands on the game screen, which shows the bot already seated.
- **À plusieurs**: the create game modal asks for:
  - **Nom de la partie**: prefilled with "Partie de <pseudo>", 40 characters max (the server's limit).
  - **Nombre de joueurs**: buttons from 2 to 6, 2 selected. The server accepts up to 8, but 6 is enough for the lobby.
  - **Temps pour trouver le mot**: buttons for 2, 5 and 10 min, 2 selected.

  The modal also says "Elle démarre quand tous les joueurs sont là." It has two buttons, "Annuler" and "Créer la partie", and the "Basic / Solo" mode choice is gone. On "Créer la partie", the player lands on the game screen, which shows the waiting slot and the invite link.
- **Landing on a created game**: today the server answers `CREATE_GAME` with the game, broadcast to everyone, and the player stays on the lobby. The frontend remembers that it asked for a game. On the first `CREATE_GAME` whose `createdBy` is me, it goes to `/game/<gameId>`. A refusal (`ERROR`) clears that request and shows the error banner, as today.

## User name

- **First visit**: no user name is saved in the browser (`localStorage` `userName`). Before anything else, a modal shows "Bienvenue !", "Avant de jouer, choisis le nom que verront les autres joueurs.", a "Ton pseudo" field and a "C'est parti" button. The field is empty and required, 30 characters max (the server's limit). The modal cannot be dismissed without a pseudo.
- The random user ID is never shown as a name in the lobby.
- **Later**: the header's edit button opens the same form, prefilled, titled "Modifier mon pseudo". This one can be closed without saving.
- Saving works as today: `setUserName` then `updatePlayerSettings`.

## Accessibility

- One `h1` (the pitch title), and an `h2` per section.
- The bot level and the create form choices are radio groups (`fieldset` + `legend`), usable with the keyboard.
- The modals trap focus and give it back to the button that opened them. The first-visit modal focuses the field.

## Delivery

One ticket per step, in order. Each step leaves the lobby usable.

1. `01-page-and-pitch`: layout, header, pitch, steps, footer, font. The current buttons and game grid stay for now.
2. `02-play-cards`: the two play cards, the new create game modal, landing on the created game.
3. `03-game-lists`: "Tes parties en cours", the open games and the empty state. Old lobby components removed.
4. `04-user-name`: the pseudo in the header, the first-visit modal, the edit modal.

## Tests

- Vitest on the pure logic: splitting the games into "mine, in progress" and "open, to join" for a given user. A "Partie de <pseudo>" default name, if it is a helper.
- `HomeView.spec.ts` (Testing Library, with the fake game server):
  - one click on "Lancer la partie" sends a Solo `CREATE_GAME` with the level, then lands on the game;
  - the create form sends the chosen players and duration;
  - each list shows the right games, and the empty state shows when no game is open;
  - the first-visit modal shows when no pseudo is saved, and not otherwise.
- The look is checked by hand, on desktop and at phone width.

## Out of scope

- Renaming the app (see `.scratch/ideas.md`).
- A filter or search in the game lists.
- Spectating a started game.
- Avatar or colour choice.
- Rematch, daily challenge, stats.
