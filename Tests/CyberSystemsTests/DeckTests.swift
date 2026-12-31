import Testing
@testable import CyberSystems

@Suite struct DeckTests {
    @Test func hasTheStandardComposition() {
        let deck = DeckGenerator.standardDeck()
        let counts = Dictionary(grouping: deck, by: \.kind).mapValues(\.count)
        #expect(deck.count == 68)
        #expect(Set(deck.map(\.id)).count == 68)
        for color in CardColor.regular {
            #expect(counts[.module(color)] == 5)
            #expect(counts[.malware(color)] == 4)
            #expect(counts[.defense(color)] == 4)
        }
        #expect(counts[.module(.purple)] == 1)
        #expect(counts[.malware(.purple)] == 1)
        #expect(counts[.defense(.purple)] == 4)
        #expect(counts[.operation(.transplant)] == 3)
        #expect(counts[.operation(.steal)] == 3)
        #expect(counts[.operation(.contagion)] == 2)
        #expect(counts[.operation(.forceDiscard)] == 1)
        #expect(counts[.operation(.swapSystems)] == 1)
    }

    @Test func sameSeedGivesTheSameShuffle() {
        func shuffled(_ seed: UInt64) -> [Card] {
            var generator = SeededGenerator(seed: seed)
            return DeckGenerator.standardDeck().shuffled(using: &generator)
        }
        #expect(shuffled(7) == shuffled(7))
        #expect(shuffled(7) != shuffled(8))
    }
}
