import Testing
import CyberSystems
@testable import CyberSystemsCLI

private final class Console {
    var input: [String]
    var output: [String] = []
    init(_ input: [String]) { self.input = input }

    func game(_ state: GameState) -> TerminalGame {
        TerminalGame(engine: GameEngine(state: state),
                     read: { self.input.isEmpty ? nil : self.input.removeFirst() },
                     write: { self.output.append($0) })
    }

    var text: String { output.joined(separator: "\n") }
}

private func module(_ id: Int, _ color: CardColor) -> Module {
    Module(card: Card(id: id, kind: .module(color)))!
}

/// You need one more module; playing card 1 wins.
private func almostWon() -> GameState {
    GameState(players: [
        Player(name: "Tú", hand: [Card(id: 0, kind: .module(.red)), Card(id: 1, kind: .malware(.blue))],
               system: [module(2, .blue), module(3, .green), module(4, .yellow)]),
        Player(name: "Bot 1", hand: [Card(id: 5, kind: .malware(.green))], system: [module(6, .blue), module(7, .purple)])
    ])
}

@Suite(.timeLimit(.minutes(1))) struct TerminalGameTests {
    @Test func playingTheLastModuleWins() throws {
        let console = Console(["1"])
        #expect(try console.game(almostWon()).run() == .won(player: 0))
        #expect(console.text.contains("¡Ganaste!"))
    }

    @Test(arguments: [["s"], [], ["2", "s"], ["2"]]) func quitsOnRequestOrAtTheEndOfInput(input: [String]) throws {
        #expect(try Console(input).game(almostWon()).run() == .quit)
    }

    @Test func asksAgainAfterNonsense() throws {
        let console = Console(["", "9", "0", "-1", "hola", "1 2", "d", "d 1 1", "d 9", "d x", "a", "1"])
        #expect(try console.game(almostWon()).run() == .won(player: 0))
        #expect(console.input.isEmpty)
    }

    @Test func choosesATargetAndCanGoBack() throws {
        let console = Console(["2", "7", "0", "2", "2", "s"])
        let game = console.game(almostWon())
        #expect(try game.run() == .quit)
        #expect(console.text.contains("Tú » Infectar: comodín sano de Bot 1"))
    }

    @Test func explainsWhenACardCannotBePlayed() throws {
        var state = almostWon()
        state.players[0].hand[1] = Card(id: 1, kind: .malware(.red))
        state.players[1].system = [module(6, .blue)]
        let console = Console(["2", "s"])
        _ = try console.game(state).run()
        #expect(console.text.contains("Ahora no puedes jugar esa carta"))
    }

    @Test func discardsTheChosenCards() throws {
        let console = Console(["D 1 2", "s"])
        _ = try console.game(almostWon()).run()
        #expect(console.text.contains("Tú » Descartar 2 cartas"))
    }

    @Test func neverShowsAnOpponentsHand() {
        let state = almostWon()
        #expect(!Renderer().board(state).contains("Malware"))
    }

    @Test func namesThingsInProperSpanish() {
        var state = almostWon()
        state.currentPlayerIndex = 1
        let renderer = Renderer()
        #expect(renderer.describe(.attack(card: 5, module: 3), in: state) == "Infectar: verde sano tuyo")
        #expect(renderer.describe(.swapSystems(card: 5, player: 0), in: state) == "Intercambiar sistemas contigo")
        #expect(renderer.name(Card(id: 9, kind: .defense(.red))) == "Defensa roja")
        #expect(renderer.name(Card(id: 9, kind: .defense(.blue))) == "Defensa azul")
        #expect(renderer.name(Card(id: 9, kind: .defense(.purple))) == "Defensa comodín")
    }

    @Test func passesByItselfWithAnEmptyHand() throws {
        var state = almostWon()
        state.players[0].hand = []
        state.deck = DeckGenerator.standardDeck().map { Card(id: $0.id + 100, kind: $0.kind) }
        let console = Console([])
        _ = try console.game(state).run()
        #expect(console.text.contains("Tú » Pierde el turno"))
    }

    @Test func parsesOptions() throws {
        #expect(try Options.parse([]) == Options())
        #expect(try Options.parse(["--bots", "5", "--seed", "42"]) == Options(bots: 5, seed: 42))
        #expect(try Options.parse(["--help"]).showsHelp)
        for bad in [["--bots"], ["--bots", "0"], ["--bots", "6"], ["--seed", "x"], ["--nope"]] {
            #expect(throws: Options.Invalid.self) { try Options.parse(bad) }
        }
    }
}
