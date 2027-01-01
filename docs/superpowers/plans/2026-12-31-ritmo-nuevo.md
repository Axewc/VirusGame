# Ritmo nuevo y cuenta de cartas: plan de implementación

**Goal:** que cada jugada rival se vea antes de hacer efecto, que la pausa entre turnos la elija quien juega, que la mano responda siempre y que se puedan contar las cartas con información pública. En los tres temas actuales.
**Spec:** [diseño de Techo de Vidrio](../specs/2026-12-31-techo-de-vidrio-design.md), etapa 1; requisitos R-2 a R-7 y E-1 a E-4 del [PRD](../../PRD.md).
**Ejecución:** en la misma sesión, sin confirmar cambios en git.

## Restricciones

- El motor no cambia, en ninguna de sus dos versiones. Sin dependencias nuevas.
- Pausa de 0 a 3 s, de .25 en .25, **1.25 s por defecto**, guardada en `cyber-systems/pause`. Vive en un botón de engrane, junto con los sonidos.
- Lo que un rival tira sin enseñar **no se revela**: ni en la animación, ni en la cuenta, ni en un texto.
- Solo posición, giro, escala y opacidad. Con movimiento reducido, nada se desplaza.

## Piezas

| Archivo | Qué hace |
|---|---|
| `src/game/pace.ts` | Cuánto dura cada paso de una jugada: `paceOf(record, moves, {rivals, reducedMotion}) → {show, leave, arrive, read}`; `PAUSE = {min: 0, max: 3, step: .25, initial: 1.25}` |
| `src/game/useGame.ts` | Fase nueva `showing` antes de `leaving`; pausa antes de cada rival; `hurry` para ir al triple |
| `src/game/record.ts` | `hits(record, player)` y `aimOf(record)`: a dónde apunta la jugada |
| `src/game/census.ts` | `censusOf(session) → {rows, deck, hands, tossed}`, función pura |
| `src/game/turn.ts` | `Session.tossed?`: descartes que la persona nunca vio. Es opcional: `KEY` no cambia |
| `src/ui/places.ts` | Dónde está cada asiento, módulo, lugar vacío y carta; qué hay bajo un punto |
| `src/ui/Flight.tsx` | La carta del rival: sale de su asiento, se enseña y viaja a su blanco |
| `src/ui/useDrag.ts` | Arrastrar una carta: imán, blanco tocado, regreso |
| `src/ui/Sheet.tsx`, `SettingsSheet.tsx`, `CountSheet.tsx`, `Slider.tsx`, `Gear.tsx` | Hojas y controles |

## Casos que más pueden morder

1. Un segundo toque que iba para «Adelantar» cae en «Instalar» o en un blanco: los primeros 400 ms de tu turno no se juega nada.
2. Una partida guardada antes de este cambio no sabe qué descartes viste: todo el descarte cuenta como no visto hasta que se baraje.
3. Te tiran la mano mientras tienes una carta elegida: la elección se pierde, sin jugar otra.
4. Se abre la cuenta a media jugada: espera a que termine y detiene a los rivales.
5. Un módulo que no sirve queda pegado a uno que sí: nunca se juega contra el vecino.

## Tareas

- [x] **1. Ritmo.** `pace.ts`, `record.ts`, `useGame.ts`. Prueba: la espera mediana sin pausa es ≤ 1.6 s con 1 rival y ≤ 4.2 s con 5; lo que te toca dura más; las jugadas propias no se anuncian.
- [x] **2. Ajustes.** Guardado, control deslizante, engrane en la mesa y en el inicio. Prueba: valores fuera de rango o dañados vuelven a 1.25 s.
- [x] **3. Carta del rival.** `places.ts`, `Flight.tsx`. Prueba: `aimOf` señala bien cada jugada; un descarte rival no lleva sus cartas a la pantalla.
- [x] **4. Mano viva, arrastre y toque directo.** `GameScreen.tsx`, `useDrag.ts`. Prueba: lo que se toca manda; el imán solo actúa sobre suelo vacío.
- [x] **5. Cuenta.** `census.ts`, `turn.ts`, `CountSheet.tsx`. Prueba: repartir otra vez lo oculto no cambia la cuenta; todo suma 68.
- [x] **6. Verificación.** Tres temas, tamaños, texto al 200 %, movimiento reducido y teclado, en el sitio construido.
- [x] **7. Documentos.** PRD, arquitectura, diseño y README.
