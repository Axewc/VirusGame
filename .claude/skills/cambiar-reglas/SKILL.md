---
name: cambiar-reglas
description: Cambiar las reglas, el mazo o la estrategia de los rivales sin romper la paridad entre TypeScript y Swift. Úsala ante cualquier cambio en src/engine o swift/Sources/Core.
---

# Cambiar las reglas

El orden del mazo, el generador de azar y cada decisión de los rivales deben coincidir entre ambos motores.

1. **Confirma** con quien lo pide la regla exacta y sus casos raros: inmunes, comodín, cinco módulos, mano vacía, empate.
2. **Escribe las pruebas** en `src/engine/engine.test.ts` y en `swift/Tests/CyberSystemsTests/`. Deben fallar.
3. **Cambia** `src/engine/` y `swift/Sources/Core/`.
4. **Graba** las partidas de referencia:

   ```bash
   cd swift && TRACE_OUTPUT=../src/engine/swift-games.json swift test --filter exportGames
   ```

5. **Corre** `npm test` en la raíz y `swift test` en `swift/`.
6. **Actualiza** `docs/reglas.md`, la ayuda y las pistas de cada tema en `src/game/skins.ts`, y los motivos de `src/game/text.ts`.
7. **Partidas guardadas:** si con la nueva forma de `Session` o `GameState` ya no se pueden leer, sube el número de `KEY` en `src/game/storage.ts`. Un campo opcional no lo necesita.

Si no tienes Swift en el equipo, no edites `swift-games.json` a mano: dilo y deja el cambio marcado como incompleto.
