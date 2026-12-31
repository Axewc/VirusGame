# Bots

Heuristic-based AI opponents.

## Contents:
- `BotPlayer.swift` - Tries every legal action and picks the one that leaves the best table
- `BotStrategy.swift` - The weights used to value a table

## Priorities:
1. Win now; never play an action that makes someone else win
2. Weigh its own progress against the opponents', counting most those close to winning
3. Keep useful cards and discard the least useful

## Requirements:
- Must use same game API as human players
- No randomness (deterministic)
- No machine learning

- Must not use hidden information: other hands, the deck or the discard pile
