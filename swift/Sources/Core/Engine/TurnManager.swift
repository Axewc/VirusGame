public enum TurnManager {
    public static let handSize = 3
    public static let playerCount = 2...6

    /// Shuffles and deals. The same names and seed always give the same game.
    public static func newGame(playerNames: [String], seed: UInt64) throws -> GameState {
        guard playerCount.contains(playerNames.count) else { throw RuleViolation.invalidPlayerCount }
        var state = GameState(
            players: playerNames.map { Player(name: $0) },
            generator: SeededGenerator(seed: seed)
        )
        state.deck = DeckGenerator.standardDeck().shuffled(using: &state.generator)
        for player in state.players.indices { state.refillHand(of: player) }
        return state
    }

    /// Plays a whole turn: resolves the action, checks for a winner, refills the hand and moves on.
    public static func play(_ action: GameAction, in state: GameState) throws -> GameState {
        var next = try ActionResolver.resolve(action, in: state)
        next.winnerIndex = WinConditionChecker.winner(in: next)
        guard next.winnerIndex == nil else { return next }
        next.refillHand(of: next.currentPlayerIndex)
        next.currentPlayerIndex = (next.currentPlayerIndex + 1) % next.players.count
        return next
    }
}

private extension GameState {
    mutating func refillHand(of player: Int) {
        while players[player].hand.count < TurnManager.handSize {
            if deck.isEmpty {
                deck = discardPile.shuffled(using: &generator)
                discardPile = []
            }
            guard let card = deck.popLast() else { return }
            players[player].hand.append(card)
        }
    }
}
