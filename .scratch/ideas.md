# Ideas and things to do

Not specified yet. When one is picked up, it gets its own folder under `.scratch/` with a spec and tickets.

## Game modes

- **Solo** (1 human + 1 bot): being specified in `.scratch/solo-mode/`.
- **Duel**: 2 teams of 2 humans, the first team whose two players write the same word wins. Open questions: do teams play their rounds at the same time? Does a team see the other team's words? What if both teams match in the same round? Time out: everybody loses, or a draw?
- **AI Duel**: Duel where any seat can be a bot. Comes almost for free once Solo (bot seats) and Duel (teams) exist.
- **Expert bot level** using an LLM instead of the word vectors.
- **Bot personalities** for Solo: literal, poetic, stubborn (moves little). One bot gets predictable fast.
- **Words the bot never plays**, if it plays grammatical or filler words too often (it played `pourquoi` in round 1). Today it may play any lemma among the 20,000 most frequent words. A list in `semantic.ts`, built from the real file: grammatical and filler words (`pas`, `est`, `alors`, `très`, `jamais`, `pourquoi`), conjugated forms marked as lemmas (`sais`, `doit`, `trouvé`), single letters and abbreviations (`i`, `etc`, `mme`), English (`to`, `out`), rude words (`con`, `cul`). Plus letters only and at least 2 letters. Keep short nouns playable (`mer`, `feu`, `eau`): a 4-letter minimum was tried and removed for that reason.
- **3+ players with partial points**: every pair that matches scores, since getting everyone on the same word gets very hard.
- **Secret word**: a hidden target word, players get closer to it with the proximity scores (solo or co-op). Same infrastructure, different game.

## Game rules

- **Typo tolerance in the win condition**: normalise (case, accents) and accept one typo (Levenshtein distance 1) from 6 letters. Short words stay exact (`chat` / `char`).
- **Forbid replaying a word already said in the game**, for everyone (the bot already avoids it).
- **Multi-word expressions** (`coup de foudre`): today one word per answer. Would need the local embedding model (option 2) behind `getSemanticScore`.

## Game mechanics

Today a game is only won or lost, round 1 is free, and nothing makes you want to play again. Ideas to give each game stakes, variety and replay value (brainstorm of 2026-11-27). Suggested order: per-round timer + forbidden replays (see Game rules), then score, then imposed starting words.

- **Per-round timer** (e.g. 15 s), instead of or on top of the global one: no time to overthink. Keeps the "no countdown" reveal of Game feel.
- **Score** instead of win/loss only: fewer rounds and more time left give more points, shown as stars ("Fusion en 3 rounds ⭐⭐⭐"). A first version, stars from the round count only, is in the Game feel end screen (`.scratch/game-feel/`, ticket 04); this idea is about adding the time left and real points.
- **Imposed starting words**: each player gets a random word for round 1 (`volcan` / `bibliothèque`). Today round 1 is free, so games look alike.
- **Daily challenge**: the same starting words for everyone on a given day, compare rounds to win. Builds on imposed starting words and the share text.
- **Theme card** drawn at the start (cuisine, cinéma…): the shared word must fit it.
- **Round constraints**, now and then: "starts with M", "5 letters max", "no E".
- **Jokers** (one per game): see the letter count of the partner's word, or ask the bot for a hint.
- **Word map** on the end screen: the played words projected in 2D from their vectors (`packages/backend/src/wordVectors.ts`), each player's path converging to the shared word. Upgrade of the path recap in Game feel; the most striking idea, and the most expensive.
- **Stats and achievements**: "Télépathe" (win in 2 rounds), win streak, most unexpected shared word.

## Game feel

Specified in `.scratch/game-feel/` (spec + tickets, French texts first). Mockup: https://claude.ai/artifact/QYzcddnCEFL3M3NnSBEpPw. Left for later:

- **Other team on screen** (Duel): what the game screen shows of the other team, at least an indicator of its progress.
- **Partner who leaves or disconnects**: today's behaviour is kept; show it on the game screen (their card, their thread, a message).
- **Customise your avatar**: pick your colour and your avatar (icon or image) instead of the initial. Player colours must stay outside the heat palette.
- **"Typing…" indicator** for the partner: needs a backend event.
- **Share text and rematch**: dropped from the end screen for now.

## Responsive

- **Check every screen on a phone** (lobby, game, modals, end screen): no horizontal scroll, readable words, input reachable above the on-screen keyboard. Fix what breaks.

## Lobby

Specified in `.scratch/lobby/` (spec + tickets). Mockup: https://claude.ai/artifact/9rj2VFoUhxmi1MDixNpXBE. Left for later:

- **Example game on the lobby** (volcan / bibliothèque → feu / feu, with the heat of each round): dropped from the mockup on 2026-11-30, could come back as an animated demo.
- **Rename "Word guesser"**: misleading, nothing is guessed, players converge on a word.
- **Filter or search** in the open games, if the list grows.

## Semantics

- **Tune the level thresholds** by playing (`SCORE_THRESHOLDS` in `packages/shared/src/index.ts`).
- **Modern words** missing from Lexique (`smartphone`, `selfie`, `covid`, `wifi`): a hand-written allowlist, if `?` shows up too often.
- Words with an inner apostrophe (`aujourd'hui`) are unknown: fastText splits them.

## Deployment and tooling

- After merging `feat/semantic-vectors`: check `/health` shows `semantic: "on"` on the server, and remove the Hugging Face variables from the server's `.env`.
- Domain name + `SITE_ADDRESS` for HTTPS.
- Redis for the game state.
- A dedicated `deploy` user on the server, so `vincent` can leave the `docker` group.
- Frontend type-check and lint errors (the Dockerfile and CI only build).
- Decide on pnpm `minimumReleaseAge`.
- VS Code: use the workspace TypeScript version, to see the same errors as CI.
