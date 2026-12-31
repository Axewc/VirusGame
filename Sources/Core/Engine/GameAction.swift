/// Everything a player can do on their turn. Cards and modules are referred to by card id.
public enum GameAction: Codable, Hashable, Sendable {
    case installModule(card: Int)
    /// Play malware on an opponent's module.
    case attack(card: Int, module: Int)
    /// Play a defense on one of your own modules.
    case defend(card: Int, module: Int)
    case transplant(card: Int, first: Int, second: Int)
    case steal(card: Int, module: Int)
    case contagion(card: Int, transfers: [Transfer])
    case forceDiscard(card: Int)
    /// `player` is an index into `GameState.players`.
    case swapSystems(card: Int, player: Int)
    /// Discard one to three cards instead of playing.
    case discard(cards: [Int])
    /// Only available with an empty hand.
    case pass

    /// Malware moving from one of your modules to an opponent's.
    public struct Transfer: Codable, Hashable, Sendable {
        public let from: Int
        public let to: Int

        public init(from: Int, to: Int) {
            self.from = from
            self.to = to
        }
    }
}
