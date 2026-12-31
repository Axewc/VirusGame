import CyberSystems
import Foundation

@main
enum Main {
    static func main() throws {
        let options: Options
        do {
            options = try Options.parse(Array(CommandLine.arguments.dropFirst()))
        } catch let error as Options.Invalid {
            FileHandle.standardError.write(Data("\(error.message)\n\n\(Options.usage)\n".utf8))
            exit(2)
        }
        if options.showsHelp {
            print(Options.usage)
            return
        }

        let names = ["Tú"] + (1...options.bots).map { "Bot \($0)" }
        let game = TerminalGame(
            engine: try GameEngine(playerNames: names, seed: options.seed ?? .random(in: .min ... .max)),
            renderer: Renderer(
                usesColor: isatty(STDOUT_FILENO) == 1 && ProcessInfo.processInfo.environment["NO_COLOR"] == nil
            ),
            read: {
                print("> ", terminator: "")
                fflush(stdout)
                return readLine()
            },
            write: { print($0) }
        )
        _ = try game.run()
    }
}
