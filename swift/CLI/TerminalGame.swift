import CyberSystems

/// One person, always player 0, against bots. Input and output are injected so that games can be tested.
struct TerminalGame {
    enum Outcome: Equatable {
        case won(player: Int)
        case quit
    }

    static let human = 0

    let engine: GameEngine
    var renderer = Renderer()
    var bot = BotPlayer()
    /// Returns nil at the end of the input.
    let read: () -> String?
    let write: (String) -> Void

    static let help = """

        Gana quien junte 4 módulos sin infectar, de distinto color. El comodín cuenta como cualquiera.
        En tu turno juegas una carta o descartas de 1 a 3; después vuelves a tener 3.
          · Malware: infecta un módulo sano, destruye uno infectado o quita una protección.
          · Defensa: cura un módulo infectado, protege uno sano o inmuniza uno protegido.
          · Un módulo inmune ya no se puede atacar, robar ni trasplantar.

        Escribe el número de una carta para jugarla, "d 1 3" para descartar la 1 y la 3,
        "a" para ver esta ayuda o "s" para salir.
        """

    func run() throws -> Outcome {
        write("CYBER SYSTEMS")
        write(Self.help)
        while engine.state.winnerIndex == nil {
            let state = engine.state
            let isHuman = state.currentPlayerIndex == Self.human
            if isHuman { write("\n" + renderer.board(state)) }

            let action: GameAction
            if !isHuman {
                action = try bot.decide(in: state)
            } else if state.currentPlayer.hand.isEmpty {
                action = .pass
            } else if let choice = chooseAction(in: state) {
                action = choice
            } else {
                write("\nPartida terminada antes de tiempo.")
                return .quit
            }

            write("  \(state.currentPlayer.name) » \(renderer.describe(action, in: state))")
            try engine.perform(action)
        }

        let winner = engine.state.winnerIndex ?? Self.human
        write("\n" + renderer.board(engine.state))
        write(winner == Self.human ? "\n¡Ganaste!" : "\nGanó \(engine.state.players[winner].name).")
        return .won(player: winner)
    }

    /// Asks until the answer is a legal action. Returns nil if the player quits.
    private func chooseAction(in state: GameState) -> GameAction? {
        let hand = state.currentPlayer.hand
        let legal = LegalMoves.all(in: state)
        while true {
            write("\nTu mano:\n" + renderer.hand(hand))
            write("¿Qué haces? (número, d = descartar, a = ayuda, s = salir)")
            guard let words = readWords() else { return nil }

            switch words.first {
            case "s": return nil
            case "a": write(Self.help)
            case "d":
                let numbers = words.dropFirst().map { Int($0) ?? 0 }
                guard !numbers.isEmpty, Set(numbers).count == numbers.count,
                      numbers.allSatisfy({ (1...hand.count).contains($0) }) else {
                    write("Indica qué cartas descartar, por ejemplo: d 1 3")
                    continue
                }
                return .discard(cards: numbers.map { hand[$0 - 1].id })
            default:
                guard words.count == 1, let number = Int(words[0]), (1...hand.count).contains(number) else {
                    write("No entendí. Escribe un número del 1 al \(hand.count), d, a o s.")
                    continue
                }
                let plays = legal.filter { $0.playedCard == hand[number - 1].id }
                switch choosePlay(among: plays, in: state) {
                case .play(let action): return action
                case .back: continue
                case .quit: return nil
                }
            }
        }
    }

    private enum Choice {
        case play(GameAction), back, quit
    }

    private func choosePlay(among plays: [GameAction], in state: GameState) -> Choice {
        guard let only = plays.first else {
            write("Ahora no puedes jugar esa carta. Elige otra o descártala.")
            return .back
        }
        if plays.count == 1 { return .play(only) }
        while true {
            write("Elige:\n" + plays.enumerated()
                .map { "  \($0.offset + 1)) \(renderer.describe($0.element, in: state))" }
                .joined(separator: "\n") + "\n  0) Volver")
            guard let words = readWords(), words != ["s"] else { return .quit }
            if words == ["0"] { return .back }
            if words.count == 1, let number = Int(words[0]), plays.indices.contains(number - 1) {
                return .play(plays[number - 1])
            }
            write("Escribe un número del 0 al \(plays.count).")
        }
    }

    private func readWords() -> [String]? {
        guard let line = read() else { return nil }
        let words = line.lowercased().split(whereSeparator: \.isWhitespace).map(String.init)
        return words.isEmpty ? [""] : words
    }
}

private extension GameAction {
    /// The card played, or nil when discarding or passing.
    var playedCard: Int? {
        switch self {
        case .installModule(let card), .attack(let card, _), .defend(let card, _), .transplant(let card, _, _),
             .steal(let card, _), .contagion(let card, _), .forceDiscard(let card), .swapSystems(let card, _):
            return card
        case .discard, .pass:
            return nil
        }
    }
}
