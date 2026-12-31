import Foundation
import Testing
@testable import CyberSystems

@Suite struct SimulationTests {
    /// Plays random legal moves, checking after each that no card is lost and no system repeats a color.
    @Test(arguments: 2...6) func randomGamesKeepTheRulesAndFinish(players: Int) throws {
        let all = Set(DeckGenerator.standardDeck())
        for seed in UInt64(0)..<40 {
            var random = SeededGenerator(seed: seed &+ 1_000)
            var state = try TurnManager.newGame(playerNames: (0..<players).map { "P\($0)" }, seed: seed)
            var turns = 0
            while state.winnerIndex == nil, turns < 5_000 {
                let moves = LegalMoves.all(in: state)
                // Prefer playing over discarding so that games progress.
                let plays = moves.filter { if case .discard = $0 { return false } else { return true } }
                let move = try #require((plays.isEmpty ? moves : plays).randomElement(using: &random))
                state = try TurnManager.play(move, in: state)
                turns += 1

                let cards = state.allCards
                try #require(cards.count == 68 && Set(cards) == all, "seed \(seed), turn \(turns), \(move)")
                for player in state.players {
                    try #require(Set(player.system.map(\.color)).count == player.system.count)
                }
            }
            #expect(state.winnerIndex != nil, "seed \(seed) did not finish")
        }
    }

    @Test func aSavedGameContinuesIdentically() throws {
        var original = try TurnManager.newGame(playerNames: ["A", "B", "C"], seed: 9)
        var restored = try JSONDecoder().decode(GameState.self, from: JSONEncoder().encode(original))
        // Long enough to go through several reshuffles.
        for _ in 0..<150 {
            let move = GameAction.discard(cards: original.currentPlayer.hand.map(\.id))
            original = try TurnManager.play(move, in: original)
            restored = try TurnManager.play(move, in: restored)
        }
        #expect(original == restored)
    }

    @Test func legalMovesListsEachKindOfMove() {
        func moves(_ state: GameState) -> Set<GameAction> { Set(LegalMoves.all(in: state)) }

        #expect(moves(table(playing: .malware(.red), [module(1, .red)], [module(2, .red), module(3, .blue)]))
            == [.attack(card: 0, module: 2), .discard(cards: [0])])
        #expect(moves(table(playing: .operation(.swapSystems), [], [], []))
            == [.swapSystems(card: 0, player: 1), .swapSystems(card: 0, player: 2), .discard(cards: [0])])
        #expect(moves(table(playing: .operation(.transplant), [module(1, .red)], [module(2, .blue)]))
            == [.transplant(card: 0, first: 1, second: 2), .discard(cards: [0])])
        #expect(moves(table(playing: .operation(.contagion), [infected(1, .red)], [module(2, .red)], [module(3, .red)]))
            == [.contagion(card: 0, transfers: [.init(from: 1, to: 2)]),
                .contagion(card: 0, transfers: [.init(from: 1, to: 3)]),
                .discard(cards: [0])])
        var empty = table(playing: .module(.red), [], [])
        empty.players[0].hand = []
        #expect(moves(empty) == [.pass])
        empty.winnerIndex = 0
        #expect(moves(empty).isEmpty)
    }
}
