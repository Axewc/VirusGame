# Motor del juego: plan de implementación

**Goal:** motor completo de VIRUS! con pruebas, sin interfaz.
**Spec:** [diseño](../specs/2026-12-30-motor-juego-design.md)
**Tech Stack:** Swift 5.9+, Swift Testing, sin dependencias externas.
**Ejecución:** en la misma sesión.

## Review Focus

- El mazo se agota a mitad de partida: se baraja el descarte y no se pierde ninguna carta.
- Una jugada ilegal no modifica el estado.
- Una jugada le da la victoria a otro jugador (trasplante, intercambio).
- Descartar la misma carta dos veces en una acción se rechaza.
- Una partida guardada y cargada continúa exactamente igual.

## Tareas

- [x] **1. Modelos y mazo.** `Core/Models/*`, `Core/Rules/DeckGenerator.swift`. Prueba: composición de 68 cartas, ids únicos, misma semilla = mismo orden.
- [x] **2. Jugadas.** `Core/Engine/GameAction.swift`, `Core/Rules/MoveValidator.swift` (`validate(_:in:) throws`), `Core/Rules/ActionResolver.swift` (`resolve(_:in:) throws -> GameState`). Prueba: cada transición y cada rechazo del diseño.
- [x] **3. Turnos y victoria.** `Core/Rules/WinConditionChecker.swift`, `Core/Rules/LegalMoves.swift`, `Core/Engine/TurnManager.swift`, `Core/Engine/GameEngine.swift`. Prueba: reponer, pasar, rebarajar, ganar.
- [x] **4. Simulación.** Partidas completas con jugadas legales al azar para 2 a 6 jugadores. Prueba: siempre hay 68 cartas únicas y ningún sistema repite color.
