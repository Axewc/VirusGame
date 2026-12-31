public enum CardColor: String, Codable, CaseIterable, Sendable {
    case blue, red, green, yellow
    /// Wildcard: matches every color.
    case purple

    public static let regular: [CardColor] = [.blue, .red, .green, .yellow]

    public func matches(_ other: CardColor) -> Bool {
        self == other || self == .purple || other == .purple
    }
}
