/// How a bot values what it can see: every system on the table and its own hand.
public struct BotStrategy: Sendable {
    public var healthy = 10
    public var infected = 3
    public var protected = 13
    public var immunized = 18
    /// Multiplied by the square of the healthy count, so that systems close to winning matter most.
    public var progress = 3
    /// What a card not drawn yet is worth, compared with `value(of:for:)`.
    public var unknownCard = 4
    /// Making an opponent lose their hand, and with it a turn.
    public var emptiedHand = 4
    /// The same, when that opponent is one module away from winning.
    public var emptiedHandNearWin = 15

    public init() {}

    func value(of system: [Module]) -> Int {
        let modules = system.reduce(0) { total, module in
            switch module.status {
            case .healthy: return total + healthy
            case .infected: return total + infected
            case .protected: return total + protected
            case .immunized: return total + immunized
            }
        }
        let healthyCount = system.filter { !$0.isInfected }.count
        return modules + progress * healthyCount * healthyCount
    }

    /// How much a card is worth keeping in hand.
    func value(of card: Card, for system: [Module]) -> Int {
        switch card.kind {
        case .module(let color):
            return system.contains { $0.color == color } ? 0 : 8
        case .defense(let color):
            return system.contains { !$0.isImmunized && color.matches($0.color) } ? 6 : 3
        case .malware:
            return 4
        case .operation:
            return 5
        }
    }
}
