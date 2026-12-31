import Combine

/// Holds a game in progress for SwiftUI to observe. All the rules live in `TurnManager` and `Rules`.
public final class GameEngine: ObservableObject {
    @Published public private(set) var state: GameState

    public init(state: GameState) {
        self.state = state
    }

    public convenience init(playerNames: [String], seed: UInt64 = .random(in: .min ... .max)) throws {
        self.init(state: try TurnManager.newGame(playerNames: playerNames, seed: seed))
    }

    public var legalActions: [GameAction] { LegalMoves.all(in: state) }

    /// Plays the current player's turn. Throws a `RuleViolation`, leaving the state as it was, if not allowed.
    public func perform(_ action: GameAction) throws {
        state = try TurnManager.play(action, in: state)
    }
}
