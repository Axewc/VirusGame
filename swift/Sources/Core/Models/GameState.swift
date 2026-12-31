public struct GameState: Codable, Hashable, Sendable {
    public var players: [Player]
    /// Cards are drawn from the end.
    public var deck: [Card]
    public var discardPile: [Card]
    public var currentPlayerIndex: Int
    /// Index of the winning player, or nil while the game is in progress.
    public var winnerIndex: Int?
    public var generator: SeededGenerator

    public init(
        players: [Player],
        deck: [Card] = [],
        discardPile: [Card] = [],
        currentPlayerIndex: Int = 0,
        winnerIndex: Int? = nil,
        generator: SeededGenerator = SeededGenerator(seed: 0)
    ) {
        self.players = players
        self.deck = deck
        self.discardPile = discardPile
        self.currentPlayerIndex = currentPlayerIndex
        self.winnerIndex = winnerIndex
        self.generator = generator
    }

    public var currentPlayer: Player { players[currentPlayerIndex] }

    /// Where a module is installed, or nil if it is not in play.
    public func location(ofModule id: Int) -> (player: Int, slot: Int)? {
        for player in players.indices {
            if let slot = players[player].system.firstIndex(where: { $0.id == id }) {
                return (player, slot)
            }
        }
        return nil
    }
}
