# Rules

Pure, deterministic, testable game rule logic.

## Contents:
- `DeckGenerator.swift` - The 68-card deck
- `MoveValidator.swift` - Decides whether an action is legal, and why not
- `ActionResolver.swift` - Applies an action's effect
- `LegalMoves.swift` - Lists every legal action
- `WinConditionChecker.swift` - Detects victory

## Requirements:
- Must be pure functions (no side effects)
- Must be deterministic
- Must be testable without UI
- No randomness except card draw
