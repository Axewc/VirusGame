struct Options: Equatable {
    var bots = 2
    var seed: UInt64?
    var showsHelp = false

    struct Invalid: Error, Equatable {
        let message: String
    }

    static let usage = """
        Uso: cyber-systems [--bots N] [--seed N]

          --bots N   Número de rivales, de 1 a 5 (2 si no se indica)
          --seed N   Repite el mismo reparto de cartas
          --help     Muestra esta ayuda
        """

    static func parse(_ arguments: [String]) throws -> Options {
        var options = Options()
        var rest = arguments[...]
        while let argument = rest.popFirst() {
            switch argument {
            case "--bots":
                guard let count = rest.popFirst().flatMap({ Int($0) }), (1...5).contains(count) else {
                    throw Invalid(message: "--bots necesita un número de 1 a 5.")
                }
                options.bots = count
            case "--seed":
                guard let seed = rest.popFirst().flatMap({ UInt64($0) }) else {
                    throw Invalid(message: "--seed necesita un número entero positivo.")
                }
                options.seed = seed
            case "--help", "-h":
                options.showsHelp = true
            default:
                throw Invalid(message: "Opción desconocida: \(argument)")
            }
        }
        return options
    }
}
