# 01 - Every displayed text in French

Status: done

## What

Translate every text a player can see into French, in the whole app: lobby, game screen, modals, forms, error page, connection banner, and the error messages the backend sends. Can ship on its own, before the redesign; the next tickets write their new texts directly in French.

## Frontend

Hard-coded French strings, no i18n library (the app has one language). Files with visible texts (labels, placeholders, titles, `aria-label`, `content`):

- `views/ErrorView.vue`, `App.vue` (connection banner)
- `components/WelcomeArea.vue`, `SettingsArea.vue`, `UserSettingsForm.vue`, `GameCreationForm.vue`, `GameItem.vue`
- `components/GameSettingsArea.vue`, `ActionsArea.vue`, `BetFormArea.vue`, `BetItem.vue`, `PlayersArea.vue`, `RoundsArea.vue`, `GameSettingItem.vue`
- `components/ui/BaseModal.vue` (`Close modal`)
- `index.html` `lang` attribute: `fr`.

Game type names (`basic`, `solo`) are shown as is today: show French labels (`Classique`, `Solo`) without changing the values sent to the server.

## Backend

The `refuse(...)` reasons and connection refusals in `packages/backend/src/server.ts` are shown to the player: write them in French. Examples: `One word only` → `Un seul mot : pas d'espace. Les tirets et apostrophes passent.`, `Time is up` → `Temps écoulé`, `Unknown game` → `Partie introuvable`. Logs (`console.*`) stay in English.

## Tests

Update the tests that assert on these texts (frontend and backend specs).

## Done when

- No English text left on any screen, in the modals or in the server's error messages.
- Frontend and backend tests pass.

## Comments

### 2026-11-27 - Implemented

- Connection refusals (`socket.close` reasons) stay in English: the player never sees them, only the logs do.
- The bot's name is French too (`Bot (difficile)`): `botLevelLabels` in `shared` is used by the backend for the name and by the frontend for the level.
- Game types shown through `gameTypeLabels` in `utils/helpers.ts` (`Classique`, `Solo`).
