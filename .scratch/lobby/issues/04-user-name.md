# 04 - User name in the header and first visit

Status: open

## What

Make the player's identity visible and never show the random ID as a name. See the spec, "User name", and the mockup's "Premier passage" artboard and header.

- **Header**:
  - Desktop: "Tu joues en tant que **<pseudo>**" with an edit button (pencil icon, `aria-label="Modifier mon pseudo"`).
  - Phone: the pseudo and the pencil only, as one button.
  - Both open the user name modal. Remove the "Mes réglages" button.
- **First visit**: when `localStorage` has no `userName`, a modal opens on arrival.
  - Title "Bienvenue !", the sentence of the spec, an empty "Ton pseudo" field (required, `maxlength` 30, focused) and a "C'est parti" button.
  - No close button. Escape and a click outside do nothing.
- **Edit**: the same form, prefilled, titled "Modifier mon pseudo", with a close button.
- Saving: `setUserName` then `updatePlayerSettings`, as `UserSettingsForm.vue` does today. Trim the value and refuse an empty pseudo.
- `useUserConnect` still connects with the user ID as the server-side name until a pseudo is chosen. Only the lobby must not display it.
- Read `localStorage` through a try/catch helper: the browser may block it. If it does, treat it as a first visit.

## Tests

In `HomeView.spec.ts`:

- With no saved pseudo, the first-visit modal shows and cannot be closed. Saving a pseudo closes it and shows the pseudo in the header.
- With a saved pseudo, no modal shows on arrival. The edit button opens the prefilled form.

## Done when

- A newcomer chooses a pseudo before anything else, and the other players see that pseudo.
- The random user ID shows nowhere in the lobby.
- Frontend tests pass.
