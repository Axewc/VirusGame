import Testing
@testable import CyberSystems

@Suite struct BotTests {
    private let bot = BotPlayer()

    @Test func takesTheWinningMove() throws {
        var state = table(playing: .malware(.red),
                          [module(1, .blue), module(2, .green), module(3, .yellow)], [module(4, .red)])
        state.players[0].hand += [card(5, .module(.red)), card(6, .defense(.blue))]
        #expect(try bot.decide(in: state) == .installModule(card: 5))
    }

    @Test func stopsAnOpponentAboutToWin() throws {
        var state = table(playing: .malware(.red), [],
                          [module(1, .red), module(2, .green), module(3, .yellow)], [module(4, .red)])
        state.players[0].hand.append(card(5, .module(.blue)))
        #expect(try bot.decide(in: state) == .attack(card: 0, module: 1))
    }

    @Test func attacksTheLeader() throws {
        let state = table(playing: .malware(.red), [], [module(1, .red)], [module(2, .red), module(3, .blue)])
        #expect(try bot.decide(in: state) == .attack(card: 0, module: 2))
    }

    @Test func curesItsOwnModule() throws {
        let state = table(playing: .defense(.purple), [module(1, .red), infected(2, .blue)], [])
        #expect(try bot.decide(in: state) == .defend(card: 0, module: 2))
    }

    @Test func neverGivesAwayTheGame() throws {
        // Swapping systems would hand the opponent a win.
        let mine = [module(1, .blue), module(2, .red), module(3, .green)]
        let state = table(playing: .operation(.swapSystems), mine, [infected(4, .blue)])
        #expect(try bot.decide(in: state) == .discard(cards: [0]))
    }

    @Test func passesWithAnEmptyHand() throws {
        var state = table(playing: .malware(.red), [], [])
        state.players[0].hand = []
        #expect(try bot.decide(in: state) == .pass)
    }

    @Test func refusesToPlayAFinishedGame() {
        var state = table(playing: .malware(.red), [], [])
        state.winnerIndex = 0
        #expect(throws: RuleViolation.gameOver) { try bot.decide(in: state) }
    }

    @Test func doesNotLookAtHiddenCards() throws {
        for seed in UInt64(0)..<30 {
            var state = try TurnManager.newGame(playerNames: ["A", "B", "C"], seed: seed)
            for _ in 0..<12 where state.winnerIndex == nil {
                var hidden = state
                hidden.deck.reverse()
                hidden.discardPile = []
                hidden.players[(state.currentPlayerIndex + 1) % 3].hand = []
                let move = try bot.decide(in: state)
                #expect(try bot.decide(in: hidden) == move)
                state = try TurnManager.play(move, in: state)
            }
        }
    }

    @Test(arguments: 2...6) func botGamesFinish(players: Int) throws {
        for seed in UInt64(0)..<20 {
            var state = try TurnManager.newGame(playerNames: (0..<players).map { "P\($0)" }, seed: seed)
            var turns = 0
            while state.winnerIndex == nil, turns < 2_000 {
                state = try TurnManager.play(try bot.decide(in: state), in: state)
                turns += 1
            }
            #expect(state.winnerIndex != nil, "seed \(seed) did not finish")
        }
    }

    @Test func beatsRandomPlay() throws {
        var wins = 0
        for seed in UInt64(0)..<60 {
            var random = SeededGenerator(seed: seed &+ 500)
            var state = try TurnManager.newGame(playerNames: ["A", "B"], seed: seed)
            let botSeat = Int(seed % 2)
            while state.winnerIndex == nil {
                let move = state.currentPlayerIndex == botSeat
                    ? try bot.decide(in: state)
                    : try #require(LegalMoves.all(in: state).randomElement(using: &random))
                state = try TurnManager.play(move, in: state)
            }
            if state.winnerIndex == botSeat { wins += 1 }
        }
        #expect(wins >= 54, "won \(wins) of 60")
    }
}
