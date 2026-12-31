public struct Player: Codable, Hashable, Sendable {
    public var name: String
    public var hand: [Card]
    public var system: [Module]

    public init(name: String, hand: [Card] = [], system: [Module] = []) {
        self.name = name
        self.hand = hand
        self.system = system
    }
}
