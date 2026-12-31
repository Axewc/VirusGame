import Testing
@testable import CyberSystems

@Suite struct ActionTests {
    private func resolve(_ action: GameAction, _ state: GameState) throws -> GameState {
        let next = try ActionResolver.resolve(action, in: state)
        #expect(Set(next.allCards) == Set(state.allCards), "cards were lost or created")
        #expect(next.allCards.count == state.allCards.count)
        return next
    }

    private func rejects(_ violation: RuleViolation, _ action: GameAction, _ state: GameState,
                         sourceLocation: SourceLocation = #_sourceLocation) {
        #expect(throws: violation, sourceLocation: sourceLocation) {
            try ActionResolver.resolve(action, in: state)
        }
    }

    // MARK: Modules

    @Test func installsAModule() throws {
        let next = try resolve(.installModule(card: 0), table(playing: .module(.red), [module(1, .blue)], []))
        #expect(next.players[0].system == [module(1, .blue), module(0, .red)])
        #expect(next.players[0].hand.isEmpty)
    }

    @Test func rejectsASecondModuleOfTheSameColor() {
        rejects(.duplicateColor, .installModule(card: 0), table(playing: .module(.red), [infected(1, .red)], []))
    }

    @Test func wildcardModuleFitsNextToAnyColor() throws {
        let next = try resolve(.installModule(card: 0), table(playing: .module(.purple), [module(1, .red)], []))
        #expect(next.players[0].system.count == 2)
    }

    // MARK: Malware

    @Test func malwareInfectsAHealthyModule() throws {
        let next = try resolve(.attack(card: 0, module: 1), table(playing: .malware(.red), [], [module(1, .red)]))
        #expect(next.players[1].system[0].status == .infected(card(0, .malware(.red))))
    }

    @Test func malwareDestroysAnInfectedModule() throws {
        let next = try resolve(.attack(card: 0, module: 1), table(playing: .malware(.red), [], [infected(1, .red)]))
        #expect(next.players[1].system.isEmpty)
        #expect(next.discardPile.count == 3)
    }

    @Test func malwareRemovesProtection() throws {
        let next = try resolve(.attack(card: 0, module: 1), table(playing: .malware(.red), [], [protected(1, .red)]))
        #expect(next.players[1].system == [module(1, .red)])
        #expect(next.discardPile.count == 2)
    }

    @Test(arguments: [(CardColor.purple, CardColor.red), (.red, .purple)])
    func wildcardsMatchAnyColor(malware: CardColor, target: CardColor) throws {
        let next = try resolve(.attack(card: 0, module: 1), table(playing: .malware(malware), [], [module(1, target)]))
        #expect(next.players[1].system[0].isInfected)
    }

    @Test func rejectsIllegalAttacks() {
        rejects(.colorMismatch, .attack(card: 0, module: 1), table(playing: .malware(.red), [], [module(1, .blue)]))
        rejects(.moduleImmunized, .attack(card: 0, module: 1), table(playing: .malware(.red), [], [immunized(1, .red)]))
        rejects(.wrongOwner, .attack(card: 0, module: 1), table(playing: .malware(.red), [module(1, .red)], []))
        rejects(.moduleNotFound, .attack(card: 0, module: 9), table(playing: .malware(.red), [], [module(1, .red)]))
    }

    // MARK: Defenses

    @Test func defenseCuresThenProtectsThenImmunizes() throws {
        let cured = try resolve(.defend(card: 0, module: 1), table(playing: .defense(.red), [infected(1, .red)], []))
        #expect(cured.players[0].system == [module(1, .red)])
        #expect(cured.discardPile.count == 2)

        let shielded = try resolve(.defend(card: 0, module: 1), table(playing: .defense(.red), [module(1, .red)], []))
        #expect(shielded.players[0].system[0].status == .protected(card(0, .defense(.red))))

        let immune = try resolve(.defend(card: 0, module: 1), table(playing: .defense(.purple), [protected(1, .red)], []))
        #expect(immune.players[0].system[0].isImmunized)
    }

    @Test func rejectsIllegalDefenses() {
        rejects(.colorMismatch, .defend(card: 0, module: 1), table(playing: .defense(.red), [module(1, .blue)], []))
        rejects(.moduleImmunized, .defend(card: 0, module: 1), table(playing: .defense(.red), [immunized(1, .red)], []))
        rejects(.wrongOwner, .defend(card: 0, module: 1), table(playing: .defense(.red), [], [module(1, .red)]))
    }

    // MARK: Transplant

    @Test func transplantSwapsModulesWithTheirAttachments() throws {
        let state = table(playing: .operation(.transplant), [infected(1, .red)], [protected(2, .blue)])
        let next = try resolve(.transplant(card: 0, first: 1, second: 2), state)
        #expect(next.players[0].system == [protected(2, .blue)])
        #expect(next.players[1].system == [infected(1, .red)])
    }

    @Test func transplantAllowsSameColorsAndTwoOpponents() throws {
        let state = table(playing: .operation(.transplant), [], [module(1, .red)], [infected(2, .red)])
        let next = try resolve(.transplant(card: 0, first: 1, second: 2), state)
        #expect(next.players[1].system == [infected(2, .red)])
    }

    @Test func rejectsIllegalTransplants() {
        let kind = CardKind.operation(.transplant)
        rejects(.duplicateColor, .transplant(card: 0, first: 1, second: 2),
                table(playing: kind, [module(1, .red), module(3, .blue)], [module(2, .blue)]))
        rejects(.duplicateColor, .transplant(card: 0, first: 2, second: 1),
                table(playing: kind, [module(1, .red), module(3, .blue)], [module(2, .blue)]))
        rejects(.moduleImmunized, .transplant(card: 0, first: 1, second: 2),
                table(playing: kind, [module(1, .red)], [immunized(2, .blue)]))
        rejects(.wrongOwner, .transplant(card: 0, first: 1, second: 2),
                table(playing: kind, [module(1, .red), module(2, .blue)], []))
    }

    // MARK: Steal

    @Test func stealTakesTheModuleWithItsAttachments() throws {
        let next = try resolve(.steal(card: 0, module: 1),
                               table(playing: .operation(.steal), [], [protected(1, .red), module(2, .blue)]))
        #expect(next.players[0].system == [protected(1, .red)])
        #expect(next.players[1].system == [module(2, .blue)])
    }

    @Test func rejectsIllegalSteals() {
        let kind = CardKind.operation(.steal)
        rejects(.duplicateColor, .steal(card: 0, module: 1), table(playing: kind, [module(2, .red)], [module(1, .red)]))
        rejects(.moduleImmunized, .steal(card: 0, module: 1), table(playing: kind, [], [immunized(1, .red)]))
        rejects(.wrongOwner, .steal(card: 0, module: 1), table(playing: kind, [module(1, .red)], []))
    }

    // MARK: Contagion

    @Test func contagionMovesMalwareToSeveralOpponents() throws {
        let state = table(playing: .operation(.contagion),
                          [infected(1, .red), infected(2, .blue)], [module(3, .red)], [module(4, .blue)])
        let next = try resolve(.contagion(card: 0, transfers: [.init(from: 1, to: 3), .init(from: 2, to: 4)]), state)
        #expect(next.players[0].system == [module(1, .red), module(2, .blue)])
        #expect(next.players[1].system[0].status == .infected(card(101, .malware(.red))))
        #expect(next.players[2].system[0].status == .infected(card(102, .malware(.blue))))
    }

    @Test func contagionMatchesTheMalwareColorNotTheModules() throws {
        let state = table(playing: .operation(.contagion), [infected(1, .red, by: .purple)], [module(3, .green)])
        let next = try resolve(.contagion(card: 0, transfers: [.init(from: 1, to: 3)]), state)
        #expect(next.players[1].system[0].isInfected)
    }

    @Test func rejectsIllegalContagions() {
        let kind = CardKind.operation(.contagion)
        let two = table(playing: kind, [infected(1, .red), infected(2, .blue)], [module(3, .red), module(4, .blue)])
        rejects(.incompleteContagion, .contagion(card: 0, transfers: []), two)
        rejects(.incompleteContagion, .contagion(card: 0, transfers: [.init(from: 1, to: 3)]), two)
        rejects(.colorMismatch, .contagion(card: 0, transfers: [.init(from: 1, to: 4)]), two)
        rejects(.invalidTransfer, .contagion(card: 0, transfers: [.init(from: 1, to: 3), .init(from: 1, to: 3)]), two)
        rejects(.incompleteContagion, .contagion(card: 0, transfers: []), table(playing: kind, [], [module(3, .red)]))
        for target in [infected(3, .red), protected(3, .red), immunized(3, .red)] {
            rejects(.invalidTransfer, .contagion(card: 0, transfers: [.init(from: 1, to: 3)]),
                    table(playing: kind, [infected(1, .red)], [target]))
        }
        rejects(.invalidTransfer, .contagion(card: 0, transfers: [.init(from: 1, to: 3)]),
                table(playing: kind, [module(1, .red)], [module(3, .red)]))
    }

    // MARK: Hands and systems

    @Test func forceDiscardEmptiesOnlyOpponentsHands() throws {
        var state = table(playing: .operation(.forceDiscard), [], [], [])
        state.players[0].hand.append(card(1, .malware(.red)))
        state.players[1].hand = [card(2, .malware(.blue))]
        state.players[2].hand = [card(3, .malware(.green))]
        let next = try resolve(.forceDiscard(card: 0), state)
        #expect(next.players.map(\.hand.count) == [1, 0, 0])
        #expect(next.discardPile.count == 3)
    }

    @Test func swapSystemsMovesEvenImmunizedModules() throws {
        let next = try resolve(.swapSystems(card: 0, player: 1),
                               table(playing: .operation(.swapSystems), [], [immunized(1, .red)]))
        #expect(next.players[0].system == [immunized(1, .red)])
        #expect(next.players[1].system.isEmpty)
    }

    @Test(arguments: [0, 2, -1]) func rejectsSwappingWithAnInvalidPlayer(player: Int) {
        rejects(.invalidPlayer, .swapSystems(card: 0, player: player),
                table(playing: .operation(.swapSystems), [], []))
    }

    @Test func discardsOneToThreeDistinctCards() throws {
        var state = table(playing: .malware(.red), [], [])
        state.players[0].hand.append(card(1, .malware(.red)))
        #expect(try resolve(.discard(cards: [0, 1]), state).discardPile.count == 2)
        rejects(.invalidDiscard, .discard(cards: []), state)
        rejects(.invalidDiscard, .discard(cards: [0, 0]), state)
        rejects(.cardNotInHand, .discard(cards: [0, 7]), state)
    }

    @Test func passingNeedsAnEmptyHand() throws {
        var state = table(playing: .malware(.red), [], [])
        rejects(.handNotEmpty, .pass, state)
        state.players[0].hand = []
        #expect(try resolve(.pass, state) == state)
    }

    @Test func rejectsCardsNotHeldOrOfTheWrongKind() {
        let state = table(playing: .malware(.red), [], [module(1, .red)])
        rejects(.cardNotInHand, .attack(card: 5, module: 1), state)
        rejects(.wrongCardKind, .installModule(card: 0), state)
        rejects(.wrongCardKind, .steal(card: 0, module: 1), state)
    }

    @Test func rejectsActionsAfterTheGameEnds() {
        var state = table(playing: .module(.red), [], [])
        state.winnerIndex = 1
        rejects(.gameOver, .installModule(card: 0), state)
    }
}
