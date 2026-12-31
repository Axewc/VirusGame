/// Applies the effect of an action. Does not end the turn: see `TurnManager`.
public enum ActionResolver {
    /// Throws a `RuleViolation` if the action is not allowed.
    public static func resolve(_ action: GameAction, in state: GameState) throws -> GameState {
        try MoveValidator.validate(action, in: state)
        var next = state
        let current = state.currentPlayerIndex

        switch action {
        case .installModule(let cardID):
            if let module = Module(card: next.takeFromHand(cardID)) {
                next.players[current].system.append(module)
            }

        case .attack(let cardID, let moduleID):
            let malware = next.takeFromHand(cardID)
            next.updateModule(moduleID) { module in
                switch module.status {
                case .healthy:
                    module.status = .infected(malware)
                    return []
                case .protected(let defense):
                    module.status = .healthy
                    return [malware, defense]
                case .infected, .immunized:
                    return [malware]
                }
            }
            if let target = state.location(ofModule: moduleID),
               state.players[target.player].system[target.slot].isInfected {
                let destroyed = next.players[target.player].system.remove(at: target.slot)
                next.discardPile += destroyed.allCards
            }

        case .defend(let cardID, let moduleID):
            let defense = next.takeFromHand(cardID)
            next.updateModule(moduleID) { module in
                switch module.status {
                case .healthy:
                    module.status = .protected(defense)
                    return []
                case .protected(let first):
                    module.status = .immunized(first, defense)
                    return []
                case .infected(let malware):
                    module.status = .healthy
                    return [defense, malware]
                case .immunized:
                    return [defense]
                }
            }

        case .transplant(let cardID, let firstID, let secondID):
            next.discardFromHand(cardID)
            if let first = state.location(ofModule: firstID), let second = state.location(ofModule: secondID) {
                next.players[first.player].system[first.slot] = state.players[second.player].system[second.slot]
                next.players[second.player].system[second.slot] = state.players[first.player].system[first.slot]
            }

        case .steal(let cardID, let moduleID):
            next.discardFromHand(cardID)
            if let target = state.location(ofModule: moduleID) {
                let module = next.players[target.player].system.remove(at: target.slot)
                next.players[current].system.append(module)
            }

        case .contagion(let cardID, let transfers):
            next.discardFromHand(cardID)
            for transfer in transfers {
                var status = ModuleStatus.healthy
                next.updateModule(transfer.from) { module in
                    swap(&status, &module.status)
                    return []
                }
                next.updateModule(transfer.to) { module in
                    module.status = status
                    return []
                }
            }

        case .forceDiscard(let cardID):
            next.discardFromHand(cardID)
            for player in next.players.indices where player != current {
                next.discardPile += next.players[player].hand
                next.players[player].hand = []
            }

        case .swapSystems(let cardID, let player):
            next.discardFromHand(cardID)
            next.players[current].system = state.players[player].system
            next.players[player].system = state.players[current].system

        case .discard(let cardIDs):
            for cardID in cardIDs { next.discardFromHand(cardID) }

        case .pass:
            break
        }
        return next
    }
}

private extension GameState {
    /// The card must be in the current player's hand, which validation guarantees.
    mutating func takeFromHand(_ cardID: Int) -> Card {
        guard let index = currentPlayer.hand.firstIndex(where: { $0.id == cardID }) else {
            preconditionFailure("Card \(cardID) is not in the current player's hand")
        }
        return players[currentPlayerIndex].hand.remove(at: index)
    }

    mutating func discardFromHand(_ cardID: Int) {
        discardPile.append(takeFromHand(cardID))
    }

    /// Changes a module in place and discards the cards `change` returns.
    mutating func updateModule(_ id: Int, _ change: (inout Module) -> [Card]) {
        guard let location = location(ofModule: id) else { return }
        discardPile += change(&players[location.player].system[location.slot])
    }
}
