/// Why an action is not allowed.
public enum RuleViolation: Error, Equatable, Sendable {
    case gameOver
    case cardNotInHand
    case wrongCardKind
    case moduleNotFound
    /// The module belongs to a player this action cannot target.
    case wrongOwner
    case colorMismatch
    /// A system would end up with two modules of the same color.
    case duplicateColor
    case moduleImmunized
    /// A contagion transfer does not go from infected to healthy, or repeats a module.
    case invalidTransfer
    /// Contagion must move at least one malware, and all that can move.
    case incompleteContagion
    case invalidPlayer
    case invalidDiscard
    case handNotEmpty
    case invalidPlayerCount
}

public enum MoveValidator {
    /// Throws a `RuleViolation` if the current player cannot take `action`.
    public static func validate(_ action: GameAction, in state: GameState) throws {
        guard state.winnerIndex == nil else { throw RuleViolation.gameOver }
        let current = state.currentPlayerIndex

        switch action {
        case .installModule(let cardID):
            guard case .module(let color) = try kind(of: cardID, in: state) else { throw RuleViolation.wrongCardKind }
            try requireNoDuplicate(color, in: state.players[current].system)

        case .attack(let cardID, let moduleID):
            guard case .malware(let color) = try kind(of: cardID, in: state) else { throw RuleViolation.wrongCardKind }
            let target = try locate(moduleID, in: state)
            guard target.owner != current else { throw RuleViolation.wrongOwner }
            try requireAffects(color, target.module)

        case .defend(let cardID, let moduleID):
            guard case .defense(let color) = try kind(of: cardID, in: state) else { throw RuleViolation.wrongCardKind }
            let target = try locate(moduleID, in: state)
            guard target.owner == current else { throw RuleViolation.wrongOwner }
            try requireAffects(color, target.module)

        case .transplant(let cardID, let firstID, let secondID):
            try require(.transplant, cardID, in: state)
            let first = try locate(firstID, in: state)
            let second = try locate(secondID, in: state)
            guard first.owner != second.owner else { throw RuleViolation.wrongOwner }
            guard !first.module.isImmunized, !second.module.isImmunized else { throw RuleViolation.moduleImmunized }
            try requireNoDuplicate(second.module.color, in: state.players[first.owner].system, ignoring: firstID)
            try requireNoDuplicate(first.module.color, in: state.players[second.owner].system, ignoring: secondID)

        case .steal(let cardID, let moduleID):
            try require(.steal, cardID, in: state)
            let target = try locate(moduleID, in: state)
            guard target.owner != current else { throw RuleViolation.wrongOwner }
            guard !target.module.isImmunized else { throw RuleViolation.moduleImmunized }
            try requireNoDuplicate(target.module.color, in: state.players[current].system)

        case .contagion(let cardID, let transfers):
            try require(.contagion, cardID, in: state)
            try validateContagion(transfers, in: state)

        case .forceDiscard(let cardID):
            try require(.forceDiscard, cardID, in: state)

        case .swapSystems(let cardID, let player):
            try require(.swapSystems, cardID, in: state)
            guard state.players.indices.contains(player), player != current else { throw RuleViolation.invalidPlayer }

        case .discard(let cardIDs):
            guard (1...3).contains(cardIDs.count), Set(cardIDs).count == cardIDs.count else {
                throw RuleViolation.invalidDiscard
            }
            for cardID in cardIDs { _ = try kind(of: cardID, in: state) }

        case .pass:
            guard state.currentPlayer.hand.isEmpty else { throw RuleViolation.handNotEmpty }
        }
    }

    private static func validateContagion(_ transfers: [GameAction.Transfer], in state: GameState) throws {
        guard Set(transfers.map(\.from)).count == transfers.count,
              Set(transfers.map(\.to)).count == transfers.count else { throw RuleViolation.invalidTransfer }

        for transfer in transfers {
            let source = try locate(transfer.from, in: state)
            let target = try locate(transfer.to, in: state)
            guard source.owner == state.currentPlayerIndex, target.owner != state.currentPlayerIndex else {
                throw RuleViolation.wrongOwner
            }
            guard let malware = source.module.malwareColor, target.module.status == .healthy else {
                throw RuleViolation.invalidTransfer
            }
            guard malware.matches(target.module.color) else { throw RuleViolation.colorMismatch }
        }

        let used = Set(transfers.flatMap { [$0.from, $0.to] })
        let canMoveMore = contagionOptions(in: state).contains { option in
            !used.contains(option.from) && !used.contains(option.to)
        }
        guard !transfers.isEmpty, !canMoveMore else { throw RuleViolation.incompleteContagion }
    }

    /// Every single transfer the current player could make with contagion.
    static func contagionOptions(in state: GameState) -> [GameAction.Transfer] {
        let targets = state.players.indices
            .filter { $0 != state.currentPlayerIndex }
            .flatMap { state.players[$0].system }
            .filter { $0.status == .healthy }
        return state.currentPlayer.system.flatMap { source -> [GameAction.Transfer] in
            guard let malware = source.malwareColor else { return [] }
            return targets
                .filter { malware.matches($0.color) }
                .map { GameAction.Transfer(from: source.id, to: $0.id) }
        }
    }

    private static func kind(of cardID: Int, in state: GameState) throws -> CardKind {
        guard let card = state.currentPlayer.hand.first(where: { $0.id == cardID }) else {
            throw RuleViolation.cardNotInHand
        }
        return card.kind
    }

    private static func require(_ operation: Operation, _ cardID: Int, in state: GameState) throws {
        guard try kind(of: cardID, in: state) == .operation(operation) else { throw RuleViolation.wrongCardKind }
    }

    private static func locate(_ moduleID: Int, in state: GameState) throws -> (owner: Int, module: Module) {
        guard let location = state.location(ofModule: moduleID) else { throw RuleViolation.moduleNotFound }
        return (location.player, state.players[location.player].system[location.slot])
    }

    private static func requireAffects(_ color: CardColor, _ module: Module) throws {
        guard !module.isImmunized else { throw RuleViolation.moduleImmunized }
        guard color.matches(module.color) else { throw RuleViolation.colorMismatch }
    }

    private static func requireNoDuplicate(_ color: CardColor, in system: [Module], ignoring moduleID: Int? = nil) throws {
        guard !system.contains(where: { $0.color == color && $0.id != moduleID }) else {
            throw RuleViolation.duplicateColor
        }
    }
}
