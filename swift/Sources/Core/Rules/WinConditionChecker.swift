public enum WinConditionChecker {
    public static let modulesToWin = 4

    /// The winning player's index. If a move completes two systems, the player who moved wins.
    public static func winner(in state: GameState) -> Int? {
        let count = state.players.count
        return (0..<count)
            .map { (state.currentPlayerIndex + $0) % count }
            .first { player in
                // A system never repeats a color, so counting is enough.
                state.players[player].system.filter { !$0.isInfected }.count >= modulesToWin
            }
    }
}
