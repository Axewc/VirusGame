import Foundation
import Testing
@testable import CyberSystems

@Suite struct TurnTests {
    private let complete = [module(1, .blue), module(2, .red), protected(3, .green)]

    @Test(arguments: 2...6) func dealsThreeCardsEach(count: Int) throws {
        let state = try TurnManager.newGame(playerNames: (0..<count).map { "P\($0)" }, seed: 1)
        #expect(state.players.allSatisfy { $0.hand.count == 3 && $0.system.isEmpty })
        #expect(Set(state.allCards) == Set(DeckGenerator.standardDeck()))
        #expect(state.deck.count == 68 - 3 * count)
    }

    @Test(arguments: [0, 1, 7]) func rejectsInvalidPlayerCounts(count: Int) {
        #expect(throws: RuleViolation.invalidPlayerCount) {
            try TurnManager.newGame(playerNames: Array(repeating: "P", count: count), seed: 1)
        }
    }

    @Test func refillsTheHandAndPassesTheTurn() throws {
        var state = try TurnManager.newGame(playerNames: ["A", "B"], seed: 1)
        state = try TurnManager.play(.discard(cards: state.players[0].hand.map(\.id)), in: state)
        #expect(state.players[0].hand.count == 3)
        #expect(state.discardPile.count == 3)
        #expect(state.currentPlayerIndex == 1)
        state = try TurnManager.play(.discard(cards: [state.players[1].hand[0].id]), in: state)
        #expect(state.currentPlayerIndex == 0)
    }

    @Test func passingRefillsAnEmptyHand() throws {
        var state = try TurnManager.newGame(playerNames: ["A", "B"], seed: 1)
        state.discardPile = state.players[0].hand
        state.players[0].hand = []
        #expect(try TurnManager.play(.pass, in: state).players[0].hand.count == 3)
    }

    @Test func reshufflesTheDiscardPileWhenTheDeckRunsOut() throws {
        var state = table(playing: .malware(.red), [], [])
        state.deck = [card(1, .malware(.blue))]
        state.discardPile = [card(2, .malware(.green)), card(3, .malware(.yellow))]
        let next = try TurnManager.play(.discard(cards: [0]), in: state)
        #expect(next.players[0].hand.count == 3)
        #expect(next.players[0].hand[0].id == 1)
        #expect(next.discardPile.isEmpty)
        #expect(next.deck.count == 1)
    }

    @Test func drawsWhatIsLeftWhenNoCardsRemain() throws {
        let next = try TurnManager.play(.discard(cards: [0]), in: table(playing: .malware(.red), [], []))
        #expect(next.players[0].hand.map(\.id) == [0])
    }

    @Test func fourHealthyModulesWin() throws {
        let next = try TurnManager.play(.installModule(card: 0), in: table(playing: .module(.purple), complete, []))
        #expect(next.winnerIndex == 0)
        #expect(next.currentPlayerIndex == 0)
        #expect(throws: RuleViolation.gameOver) { try TurnManager.play(.pass, in: next) }
    }

    @Test func infectedModulesDoNotCount() throws {
        let system = [module(1, .blue), module(2, .red), infected(3, .green)]
        let next = try TurnManager.play(.installModule(card: 0), in: table(playing: .module(.yellow), system, []))
        #expect(next.winnerIndex == nil)
    }

    @Test func fourHealthyModulesWinDespiteAFifthInfected() {
        let state = table(playing: .module(.red), complete + [module(4, .yellow), infected(5, .purple)], [])
        #expect(WinConditionChecker.winner(in: state) == 0)
    }

    @Test func anOpponentCanWinFromYourMove() throws {
        let next = try TurnManager.play(.swapSystems(card: 0, player: 1),
                                        in: table(playing: .operation(.swapSystems), complete + [module(4, .yellow)], []))
        #expect(next.winnerIndex == 1)
    }

    @Test func thePlayerWhoMovedWinsATie() {
        let other = [module(11, .blue), module(12, .red), module(13, .green), module(14, .yellow)]
        var state = table(playing: .module(.red), other, complete + [module(4, .yellow)])
        state.currentPlayerIndex = 1
        #expect(WinConditionChecker.winner(in: state) == 1)
    }

    @Test func engineKeepsItsStateAfterAnIllegalAction() throws {
        let engine = try GameEngine(playerNames: ["A", "B"], seed: 3)
        let before = engine.state
        #expect(throws: RuleViolation.handNotEmpty) { try engine.perform(.pass) }
        #expect(engine.state == before)
        try engine.perform(.discard(cards: [before.players[0].hand[0].id]))
        #expect(engine.state.currentPlayerIndex == 1)
    }
}
