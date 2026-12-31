import Foundation
import Testing
@testable import CyberSystems

/// Records games for the TypeScript version to replay. Runs only when asked to:
/// `TRACE_OUTPUT=../src/engine/swift-games.json swift test --filter exportGames`
@Suite struct TraceExport {
    private static let output = ProcessInfo.processInfo.environment["TRACE_OUTPUT"]

    private struct Turn: Codable {
        let legalMoves: Int
        let bot: String
        let action: String
        let after: String
    }

    private struct Game: Codable {
        let players: Int
        let seed: UInt64
        let start: String
        let turns: [Turn]
    }

    @Test(.enabled(if: output != nil)) func exportGames() throws {
        var games: [Game] = []
        for players in 2...6 {
            for seed in UInt64(0)..<4 {
                var random = SeededGenerator(seed: seed &+ 77)
                var state = try TurnManager.newGame(playerNames: (0..<players).map { "P\($0)" }, seed: seed)
                let start = snapshot(state)
                var turns: [Turn] = []
                while state.winnerIndex == nil {
                    let moves = LegalMoves.all(in: state)
                    let bot = try BotPlayer().decide(in: state)
                    // One game of each four is played by bots; the rest at random, to reach odd situations.
                    let plays = moves.filter { if case .discard = $0 { return false } else { return true } }
                    let action = seed == 0 ? bot : (plays.isEmpty ? moves : plays).randomElement(using: &random)!
                    state = try TurnManager.play(action, in: state)
                    turns.append(Turn(legalMoves: moves.count, bot: text(bot), action: text(action), after: snapshot(state)))
                }
                games.append(Game(players: players, seed: seed, start: start, turns: turns))
            }
        }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        try encoder.encode(games).write(to: URL(fileURLWithPath: try #require(Self.output)))
    }

    private func text(_ action: GameAction) -> String {
        switch action {
        case .installModule(let card): "install \(card)"
        case .attack(let card, let module): "attack \(card) \(module)"
        case .defend(let card, let module): "defend \(card) \(module)"
        case .transplant(let card, let first, let second): "transplant \(card) \(first) \(second)"
        case .steal(let card, let module): "steal \(card) \(module)"
        case .contagion(let card, let transfers):
            "contagion \(card) " + transfers.map { "\($0.from)>\($0.to)" }.joined(separator: " ")
        case .forceDiscard(let card): "forceDiscard \(card)"
        case .swapSystems(let card, let player): "swapSystems \(card) \(player)"
        case .discard(let cards): "discard " + ids(cards)
        case .pass: "pass"
        }
    }

    /// turn/winner/hands/systems/deck/discard pile
    private func snapshot(_ state: GameState) -> String {
        let systems = state.players.map { player in
            player.system.map { module in
                let status = switch module.status {
                case .healthy: "healthy"
                case .infected: "infected"
                case .protected: "protected"
                case .immunized: "immunized"
                }
                return "\(module.id):\(status):" + ids(module.allCards.dropFirst().map(\.id))
            }.joined(separator: ";")
        }
        return [
            "\(state.currentPlayerIndex)",
            state.winnerIndex.map(String.init) ?? "-",
            state.players.map { ids($0.hand.map(\.id)) }.joined(separator: "|"),
            systems.joined(separator: "|"),
            ids(state.deck.map(\.id)),
            ids(state.discardPile.map(\.id))
        ].joined(separator: "/")
    }

    private func ids(_ values: [Int]) -> String { values.map(String.init).joined(separator: ",") }
}
