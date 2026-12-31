import CyberSystems

/// Turns the game into text. Reads only what the human player may see.
struct Renderer {
    var usesColor = false

    /// Defenses are feminine in Spanish, modules and malware masculine.
    func name(_ color: CardColor, feminine: Bool = false) -> String {
        let (masculine, code) = switch color {
        case .blue: ("azul", 34)
        case .red: ("rojo", 31)
        case .green: ("verde", 32)
        case .yellow: ("amarillo", 33)
        case .purple: ("comodín", 35)
        }
        let text = feminine && masculine.hasSuffix("o") ? masculine.dropLast() + "a" : masculine
        return usesColor ? "\u{1B}[1;\(code)m\(text)\u{1B}[0m" : text
    }

    func name(_ card: Card) -> String {
        switch card.kind {
        case .module(let color): return "Módulo \(name(color))"
        case .malware(let color): return "Malware \(name(color))"
        case .defense(let color): return "Defensa \(name(color, feminine: true))"
        case .operation(.transplant): return "Trasplante"
        case .operation(.steal): return "Robo"
        case .operation(.contagion): return "Contagio"
        case .operation(.forceDiscard): return "Descarte forzado"
        case .operation(.swapSystems): return "Intercambio de sistemas"
        }
    }

    /// What a card does, for the help and the hand.
    func summary(_ card: Card) -> String {
        switch card.kind {
        case .module: return "instálalo en tu sistema"
        case .malware: return "infecta, desprotege o destruye un módulo rival"
        case .defense: return "cura, protege o inmuniza un módulo tuyo"
        case .operation(.transplant): return "intercambia un módulo entre dos jugadores"
        case .operation(.steal): return "quédate con un módulo rival"
        case .operation(.contagion): return "pasa tu malware a módulos rivales sanos"
        case .operation(.forceDiscard): return "los rivales pierden su mano"
        case .operation(.swapSystems): return "cambia tu sistema completo por el de un rival"
        }
    }

    func describe(_ module: Module) -> String {
        let status = switch module.status {
        case .healthy: "sano"
        case .infected(let malware): malwareIsWild(malware) ? "INFECTADO (comodín)" : "INFECTADO"
        case .protected: "protegido"
        case .immunized: "inmune"
        }
        return "\(name(module.color)) \(status)"
    }

    private func malwareIsWild(_ card: Card) -> Bool { card.kind == .malware(.purple) }

    func board(_ state: GameState) -> String {
        let width = state.players.map(\.name.count).max() ?? 0
        let rows = state.players.map { player in
            let padding = String(repeating: " ", count: width - player.name.count)
            let modules = player.system.isEmpty ? "(vacío)" : player.system.map(describe).joined(separator: " · ")
            let healthy = player.system.filter { !$0.isInfected }.count
            return "  \(player.name)\(padding)  \(healthy)/\(WinConditionChecker.modulesToWin)  \(modules)"
        }
        return "Mazo: \(state.deck.count) · Descarte: \(state.discardPile.count)\n" + rows.joined(separator: "\n")
    }

    func hand(_ cards: [Card]) -> String {
        cards.enumerated()
            .map { "  \($0.offset + 1)) \(name($0.element)): \(summary($0.element))" }
            .joined(separator: "\n")
    }

    /// Describes an action about to be taken in `state`.
    func describe(_ action: GameAction, in state: GameState) -> String {
        switch action {
        case .installModule(let id):
            guard let card = state.currentPlayer.hand.first(where: { $0.id == id }) else { return "" }
            return "Instalar: \(name(card))"
        case .attack(_, let id):
            guard let module = module(id, in: state) else { return "" }
            let verb = switch module.status {
            case .healthy, .immunized: "Infectar"
            case .infected: "Destruir"
            case .protected: "Quitar la protección"
            }
            return "\(verb): \(reference(id, in: state))"
        case .defend(_, let id):
            guard let module = module(id, in: state) else { return "" }
            let verb = switch module.status {
            case .healthy: "Proteger"
            case .infected: "Curar"
            case .protected, .immunized: "Inmunizar"
            }
            return "\(verb): \(reference(id, in: state))"
        case .transplant(_, let first, let second):
            return "Trasplante: \(reference(first, in: state)) ↔ \(reference(second, in: state))"
        case .steal(_, let id):
            return "Robar: \(reference(id, in: state))"
        case .contagion(_, let transfers):
            return "Contagiar: " + transfers
                .map { "\(reference($0.from, in: state)) → \(reference($0.to, in: state))" }
                .joined(separator: ", ")
        case .forceDiscard:
            return "Descarte forzado: los demás pierden su mano"
        case .swapSystems(_, let player):
            return "Intercambiar sistemas " + (player == TerminalGame.human ? "contigo" : "con \(state.players[player].name)")
        case .discard(let cards):
            return cards.count == 1 ? "Descartar 1 carta" : "Descartar \(cards.count) cartas"
        case .pass:
            return "Pierde el turno por no tener cartas"
        }
    }

    private func module(_ id: Int, in state: GameState) -> Module? {
        state.location(ofModule: id).map { state.players[$0.player].system[$0.slot] }
    }

    private func reference(_ id: Int, in state: GameState) -> String {
        guard let location = state.location(ofModule: id) else { return "" }
        let player = state.players[location.player]
        let owner = location.player == TerminalGame.human ? "tuyo" : "de \(player.name)"
        return "\(describe(player.system[location.slot])) \(owner)"
    }
}
