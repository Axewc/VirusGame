public enum LegalMoves {
    /// Every action the current player can take. Empty once the game is over.
    public static func all(in state: GameState) -> [GameAction] {
        let candidates = state.currentPlayer.hand.flatMap { plays(for: $0, in: state) }
            + discards(from: state.currentPlayer.hand.map(\.id))
            + [.pass]
        return candidates.filter { (try? MoveValidator.validate($0, in: state)) != nil }
    }

    /// Candidate plays; some may be illegal.
    private static func plays(for card: Card, in state: GameState) -> [GameAction] {
        let modules = state.players.flatMap(\.system).map(\.id)
        switch card.kind {
        case .module:
            return [.installModule(card: card.id)]
        case .malware:
            return modules.map { .attack(card: card.id, module: $0) }
        case .defense:
            return modules.map { .defend(card: card.id, module: $0) }
        case .operation(.transplant):
            return modules.indices.flatMap { first in
                modules[(first + 1)...].map { .transplant(card: card.id, first: modules[first], second: $0) }
            }
        case .operation(.steal):
            return modules.map { .steal(card: card.id, module: $0) }
        case .operation(.contagion):
            return transferSets(from: MoveValidator.contagionOptions(in: state))
                .map { .contagion(card: card.id, transfers: $0) }
        case .operation(.forceDiscard):
            return [.forceDiscard(card: card.id)]
        case .operation(.swapSystems):
            return state.players.indices.map { .swapSystems(card: card.id, player: $0) }
        }
    }

    /// Every way to combine transfers so that no module is used twice.
    private static func transferSets(from options: [GameAction.Transfer]) -> [[GameAction.Transfer]] {
        guard let source = options.first?.from else { return [[]] }
        let others = options.filter { $0.from != source }
        let withoutSource = transferSets(from: others)
        let withSource = options.filter { $0.from == source }.flatMap { choice in
            transferSets(from: others.filter { $0.to != choice.to }).map { [choice] + $0 }
        }
        return withoutSource + withSource
    }

    private static func discards(from hand: [Int]) -> [GameAction] {
        hand.reduce(into: [[Int]]([[]])) { subsets, card in
            subsets += subsets.map { $0 + [card] }
        }
        .map { .discard(cards: $0) }
    }
}
