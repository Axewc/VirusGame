# Motor del juego: diseño

**Propósito:** tener las reglas completas de VIRUS!, con el tema de Cyber Systems, funcionando y probadas antes de construir bots o interfaz.

**No incluye:** bots, interfaz, red ni guardado en disco (el estado es `Codable`, así que guardarlo será directo).

## Enfoques

1. **Funciones puras sobre un `GameState` de valor, con una clase delgada para SwiftUI (elegido).** Es lo que ya describe `TECHNICAL_ARCHITECTURE.md`; se prueba sin interfaz y los bots pueden simular jugadas.
2. Clases con estado mutable: menos código al inicio, pero difícil de simular, guardar y probar.

## Reglas

Mazo de 68 cartas:

| Tipo | Por color (azul, rojo, verde, amarillo) | Comodín | Total |
|---|---|---|---|
| Módulo | 5 | 1 | 21 |
| Malware | 4 | 1 | 17 |
| Defensa | 4 | 4 | 20 |
| Operación | trasplante 3, robo 3, contagio 2, descarte forzado 1, intercambio de sistemas 1 | | 10 |

- De 2 a 6 jugadores, 3 cartas cada uno. En su turno, cada quien juega una carta o descarta de 1 a 3, y repone hasta tener 3.
- Si el mazo se agota, se baraja el descarte. Si tampoco alcanza, se roba lo que haya.
- Con la mano vacía solo se puede pasar: se roban 3 cartas y termina el turno.
- Un sistema no puede tener dos módulos del mismo color.
- Un malware o defensa sirve si coincide con el color del **módulo**, o si la carta o el módulo es comodín.
- Malware: sano → infectado; infectado → destruido; protegido → sano.
- Defensa: infectado → sano; sano → protegido; protegido → inmunizado.
- Un módulo inmunizado no admite malware, defensas, trasplante ni robo. El intercambio de sistemas sí lo mueve.
- Trasplante: intercambia módulos de dos jugadores distintos, sin crear colores repetidos.
- Robo: toma un módulo rival con lo que tenga encima, sin repetir color.
- Contagio: pasa malware propio a módulos rivales sanos y sin protección, hasta que no quede ninguno que pueda pasar. Requiere al menos uno.
- Gana quien tenga 4 módulos no infectados. Se revisa después de cada jugada; en empate gana quien jugó.

## Decisiones tomadas al diseñar

- El malware solo se juega contra rivales y las defensas solo en el sistema propio.
- El trasplante puede hacerse entre dos rivales cualesquiera.
- Los identificadores de carta son enteros y no `UUID`, para que una semilla reproduzca la misma partida.
- El turno es una sola acción, así que no hace falta `TurnPhase`.
- Las pruebas usan Swift Testing, que funciona sin Xcode.
