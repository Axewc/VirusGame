# Engine

Game engine orchestration and turn management.

## Contents:
- `GameAction.swift` - Everything a player can do on their turn
- `TurnManager.swift` - Deals, plays whole turns and refills hands
- `GameEngine.swift` - Observable wrapper for SwiftUI

## Responsibilities:
- Coordinate turn flow
- Apply rules via Rules module
- Emit state changes
- Manage AI vs human player interactions
