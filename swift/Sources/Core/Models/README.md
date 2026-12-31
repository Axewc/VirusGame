# Models

Pure data structures for the Cyber Systems game.

## Contents:
- `CardColor.swift` - Card colors; purple is the wildcard
- `Card.swift` - Card, its kind (module, malware, defense, operation) and the operations
- `Module.swift` - An installed module and its status
- `Player.swift` - Player with hand and system
- `GameState.swift` - Complete game state
- `SeededGenerator.swift` - Reproducible randomness for shuffles

## Rules:
- No game logic in models
- All types should be `struct` or `enum`
- Must conform to `Codable` for persistence
