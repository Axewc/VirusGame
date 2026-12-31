/// Picks the legal action that leaves the best table. Deterministic, and blind to hidden cards.
public struct BotPlayer: Sendable {
    public var strategy: BotStrategy

    public init(strategy: BotStrategy = BotStrategy()) {
        self.strategy = strategy
    }

    /// The action for the current player. Throws `RuleViolation.gameOver` if the game has ended.
    public func decide(in state: GameState) throws -> GameAction {
        var best: (action: GameAction, score: Int)?
        for action in LegalMoves.all(in: state) {
            let score = try self.score(action, in: state)
            if best.map({ score > $0.score }) ?? true { best = (action, score) }
        }
        guard let best else { throw RuleViolation.gameOver }
        return best.action
    }

    private func score(_ action: GameAction, in state: GameState) throws -> Int {
        let me = state.currentPlayerIndex
        let next = try ActionResolver.resolve(action, in: state)

        if let winner = WinConditionChecker.winner(in: next) {
            return winner == me ? 1_000_000 : -1_000_000
        }

        var score = 0
        for player in next.players.indices {
            let value = strategy.value(of: next.players[player].system)
            score += player == me ? value : -value
        }

        // Cards that leave the hand are replaced by unknown ones.
        let kept = Set(next.players[me].hand)
        for card in state.players[me].hand where !kept.contains(card) {
            score += strategy.unknownCard - strategy.value(of: card, for: state.players[me].system)
        }

        if case .forceDiscard = action {
            for player in next.players.indices where player != me {
                let healthyCount = next.players[player].system.filter { !$0.isInfected }.count
                let nearWin = healthyCount == WinConditionChecker.modulesToWin - 1
                score += nearWin ? strategy.emptiedHandNearWin : strategy.emptiedHand
            }
        }
        return score
    }
}
