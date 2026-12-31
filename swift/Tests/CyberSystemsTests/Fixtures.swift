@testable import CyberSystems

func card(_ id: Int, _ kind: CardKind) -> Card { Card(id: id, kind: kind) }

func module(_ id: Int, _ color: CardColor, _ status: ModuleStatus = .healthy) -> Module {
    Module(card: card(id, .module(color)), status: status)!
}

func infected(_ id: Int, _ color: CardColor, by malware: CardColor? = nil) -> Module {
    module(id, color, .infected(card(id + 100, .malware(malware ?? color))))
}

func protected(_ id: Int, _ color: CardColor) -> Module {
    module(id, color, .protected(card(id + 200, .defense(color))))
}

func immunized(_ id: Int, _ color: CardColor) -> Module {
    module(id, color, .immunized(card(id + 200, .defense(color)), card(id + 300, .defense(color))))
}

/// Two or more players; player 0 is to move and holds only `playing`, with id 0.
func table(playing kind: CardKind, _ systems: [Module]...) -> GameState {
    var players = systems.enumerated().map { Player(name: "P\($0.offset)", system: $0.element) }
    players[0].hand = [card(0, kind)]
    return GameState(players: players)
}

extension GameState {
    /// Every card in the game, wherever it is.
    var allCards: [Card] {
        deck + discardPile + players.flatMap { $0.hand + $0.system.flatMap(\.allCards) }
    }
}
