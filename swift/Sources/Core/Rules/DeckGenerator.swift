public enum DeckGenerator {
    /// The 68 cards of a game, unshuffled.
    public static func standardDeck() -> [Card] {
        var kinds: [CardKind] = []
        func add(_ count: Int, _ kind: CardKind) {
            kinds += Array(repeating: kind, count: count)
        }
        for color in CardColor.regular {
            add(5, .module(color))
            add(4, .malware(color))
            add(4, .defense(color))
        }
        add(1, .module(.purple))
        add(1, .malware(.purple))
        add(4, .defense(.purple))
        add(3, .operation(.transplant))
        add(3, .operation(.steal))
        add(2, .operation(.contagion))
        add(1, .operation(.forceDiscard))
        add(1, .operation(.swapSystems))
        return kinds.enumerated().map { Card(id: $0.offset, kind: $0.element) }
    }
}
