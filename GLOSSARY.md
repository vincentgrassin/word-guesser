# Glossary

Terms used in the code, specs and tickets. French words in quotes are what the player sees.

## Game

- **Round**: every player writes one word; the round is complete when all have played, then the words are revealed.
- **Fusion**: the moment both players of a team write the same word in a round. Wins the game. "Même mot".

## Heat

- **Heat**: how close in meaning the words of a round are, shown to the player as a hint. Derived from the semantic score.
  - **Heat level**: `low` "Froid", `medium` "Tiède", `high` "Chaud", `extreme` "Brûlant". Same values as `ScoreLevel` in `shared`.
  - **Degrees**: the score × 100, rounded, between 0° and 100°. A fusion is 100°.
  - Unknown word: no heat, shown as `?`.
- Avoid: "proximity", "similarity" in the UI; use heat.

## Game screen

- **Path**: the list of a game's rounds, newest at the bottom.
- **Row**: one round in the path: my card, the link (gauge and heat), the partner's card.
- **Card gap**: the space between the two cards of a row; smaller when hotter.
- **Thread**: the line, in a player's colour, linking that player's cards from one round to the next.
- **Reveal**: the moment a complete round shows the partner's word and its heat.
