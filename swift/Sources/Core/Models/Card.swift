public enum Operation: String, Codable, CaseIterable, Sendable {
    /// Swap one module between two players.
    case transplant
    /// Take a module from an opponent.
    case steal
    /// Move your malware onto opponents' healthy modules.
    case contagion
    /// Every opponent discards their hand.
    case forceDiscard
    /// Swap your whole system with an opponent's.
    case swapSystems
}

public enum CardKind: Codable, Hashable, Sendable {
    case module(CardColor)
    case malware(CardColor)
    case defense(CardColor)
    case operation(Operation)
}

public struct Card: Identifiable, Codable, Hashable, Sendable {
    /// Unique within a game. An integer, so that a seed reproduces a whole game.
    public let id: Int
    public let kind: CardKind

    public init(id: Int, kind: CardKind) {
        self.id = id
        self.kind = kind
    }
}
