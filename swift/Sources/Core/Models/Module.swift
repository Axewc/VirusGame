/// A module's condition, holding the cards that caused it.
public enum ModuleStatus: Codable, Hashable, Sendable {
    case healthy
    case infected(Card)
    case protected(Card)
    case immunized(Card, Card)
}

/// A module installed in a player's system.
public struct Module: Identifiable, Codable, Hashable, Sendable {
    public let card: Card
    public let color: CardColor
    public var status: ModuleStatus

    /// The id of the module's card.
    public var id: Int { card.id }

    /// Returns nil when `card` is not a module card.
    public init?(card: Card, status: ModuleStatus = .healthy) {
        guard case .module(let color) = card.kind else { return nil }
        self.card = card
        self.color = color
        self.status = status
    }

    public var isInfected: Bool {
        if case .infected = status { return true }
        return false
    }

    /// The color of the malware infecting this module, if any.
    public var malwareColor: CardColor? {
        guard case .infected(let card) = status, case .malware(let color) = card.kind else { return nil }
        return color
    }

    public var isImmunized: Bool {
        if case .immunized = status { return true }
        return false
    }

    /// The module card and everything attached to it.
    public var allCards: [Card] {
        switch status {
        case .healthy: return [card]
        case .infected(let attached), .protected(let attached): return [card, attached]
        case .immunized(let first, let second): return [card, first, second]
        }
    }
}
