# Crear un tema

Un tema es un mundo completo sobre las mismas reglas: nombre, palabras, dibujos, movimiento y sonidos. TypeScript te guía: al añadir su identificador, marca lo que falta en cada tabla.

## Antes de programar

1. Escribe un diseño corto en `docs/superpowers/specs/`. Sirven de modelo los de [Sistemas](superpowers/specs/2026-12-30-anden-design.md) y [Taller](superpowers/specs/2026-12-31-sello-design.md).
2. Dibuja los cuatro estados de un módulo y comprueba que se distinguen **en gris y a 24 px**.
3. Haz la prueba de la miniatura: sin leer el nombre, nadie debería confundirlo con otro tema ni con otro juego.
4. Consigue el visto bueno del equipo.

## Pasos

1. **Identificador.** Añádelo a `SkinId` en `src/game/skins.ts`.
2. **Palabras.** Completa su entrada de `SKINS`: clases, colores con su artículo, estados, operaciones, verbos, motivos, plurales de cada clase (`plurals`), ayuda, cinco rivales, una historia propia de cuatro frases como máximo (`story`) y su cierre de una línea al ganar (`epilogue`). Si su módulo es femenino, usa `feminine: true`.
   - Escribe los estados en masculino singular («sellado»): el código los concuerda con cada color. Una frase («con techo») se queda como está.
   - El módulo debe formar su plural con «s» (pieza, órgano). Si no, cambia antes `src/game/text.ts` y `src/ui/slots.tsx`.
3. **Apariencia general.** Añade su entrada a cada tabla de `src/ui/theme.ts`: `PALETTES`, `HEADER_WIDTH`, `ALWAYS_DARK`, `BUTTON`, `LETTERS` y `READY`.
4. **Letra propia, si la hay.** Pon el archivo y su licencia en `assets/fonts/`, cárgala aparte en `src/App.tsx` y súmala a `Fonts`. Si falla, el tema usa la del sistema.
5. **Piezas.** Crea `src/ui/<tema>/` y exporta un objeto de tipo `Pieces` (`src/ui/table.ts`):

   | Campo | Qué es |
   |---|---|
   | `Table` | La mesa completa |
   | `timing` | Cuánto tarda en mostrar una jugada. `timingWith` en `src/ui/timing.ts` lo calcula a partir de una tabla de duraciones |
   | `sound` | Qué suena con cada efecto, en tu turno y al final |
   | `Banner`, `Sample` | La cabecera del inicio y la muestra del selector |
   | `ModuleSign`, `CardSign`, `StatusMark` | Los dibujos de la ayuda |

   No empieces de cero: `src/ui/slots.tsx` tiene las casillas que se tocan y se leen en voz alta, y `promptWith`, en `src/ui/prompt.ts`, las frases de cada paso.

   Para que se pueda arrastrar y la carta rival sepa a dónde volar:

   - Dibuja cada módulo, hueco y carta con las casillas de `slots.tsx`. Ellas avisan dónde están; un hueco necesita saber de quién es.
   - Dibuja el lugar de cada jugador con `SeatSlot`.
   - Usa `Scroller` en vez de `ScrollView`. Si no, una carta soltada puede pegarle a un módulo que no se ve.
   - Elige en `CardSlot` hacia dónde se arrastra (`drag`): `any` si la mano no se desliza, `sideways` si se desliza en vertical, `none` si toda la mesa se desliza como una sola página y solo se juega tocando.
   - Una carta con `lifted` está bajo el dedo: su lugar en la mano se ve vacío.
   - Enseña `aside` en el mismo sitio que las indicaciones: dice qué pasará al soltar o por qué algo no sirve.

   Un sonido nuevo se añade a `SOUNDS` y `RECIPES` en `src/sound/waves.ts`; `sound.test.ts` revisa su duración y volumen.

6. **Registro.** Añádelo a `PIECES` en `src/ui/pieces.ts`.
7. **Pruebas.** Cubre medidas y frases, como `src/ui/workshop/workshop.test.ts`.
8. **Documentos.** Añade sus nombres a [Reglas](reglas.md), su sección e imagen al README, y corrige las menciones a «tres temas».

## Qué no decide un tema

- Las reglas, los rivales ni qué se puede tocar.
- El formato de la partida guardada: se puede cambiar de tema a media partida.

## Lista de aceptación

- [ ] Los cuatro estados se distinguen sin color y a 24 px.
- [ ] Malware de otro color se reconoce sobre el módulo infectado.
- [ ] Texto con contraste de 4.5:1 y formas con 3:1, de día y de noche.
- [ ] Cinco rivales y carta elegida caben en los tamaños de [CONTRIBUTING](../CONTRIBUTING.md#revisar-la-interfaz).
- [ ] Con movimiento reducido, nada se desplaza y todo se entiende.
- [ ] Se puede jugar una partida completa solo con teclado, y también arrastrando donde `drag` no sea `none`.
- [ ] La carta rival se distingue sobre cualquier cosa de la mesa.
- [ ] Ningún texto de otro tema se ve ni se lee en voz alta. Si la mesa enseña `broken`, escribe su frase en `broken`, en `skins.ts`: sin ella no se lee nada.
- [ ] Dibujos, nombres y sonidos son propios, y cada letra lleva su licencia.
- [ ] Los demás temas se ven igual que antes.
