# Cyber Systems

Juego de cartas contra rivales de la máquina. React Native 0.88 y Expo 58, TypeScript estricto, web primero. Sin servidor.

Responde en el idioma de quien escribe. Interfaz y documentación en español de México, de «tú»; código, comentarios y commits en inglés.

## Comandos

- `npm run typecheck`: tipos.
- `npm test`: todas las pruebas. Una sola: `node --test src/engine/engine.test.ts`.
- `npm run test:db`: tablas de `supabase/`, en un Postgres temporal.
- `npm run build:web`: sitio en `dist/`.
- `npm run web`: desarrollo.

## Mapa

- `src/engine/`: reglas, mazo y rivales. Funciones puras; no importa nada de fuera.
- `src/game/`: turnos, textos (`skins.ts`, `text.ts`), objetivos (`targeting.ts`), guardado. No importa de `ui`.
- `src/room/`: la sala en línea como la lleva el servidor. Funciones puras; las usa `supabase/functions/room`. Nada de `ui`.
- `src/online/`: conexión con la sala. Solo `service.ts` conoce Supabase, que se descarga al entrar a este modo.
- `src/ui/`: pantallas; `online/` es entrar, esperar y jugar con personas; un tema por carpeta (`systems`, `workshop`, `body`, `glass`) con el tipo `Pieces` de `table.ts`.
- `src/sound/`: qué suena y cuándo; las ondas se calculan.
- `swift/`: segundo motor, atado al primero por `swift-parity.test.ts`.

Lee `docs/arquitectura.md` antes de tocar turnos o temas, `docs/reglas.md` antes de tocar el motor y `docs/PRD.md` antes de proponer funciones.

## Reglas del proyecto

- Las reglas del juego no cambian sin que lo pida quien mantiene el proyecto. Si cambian, cambian en ambos motores: `/cambiar-reglas`.
- La pantalla no decide qué es legal: usa `legalMoves` y `narrow`.
- No se muta el estado: `play` devuelve otro.
- Textos que cambian con el tema: `src/game/skins.ts`, `src/game/text.ts` y la carpeta del tema (`prompt.ts`; en `body`, `Table.tsx`). Revísalos en todos los temas y con el género correcto. Textos comunes: `src/ui/prompt.ts`, `slots.tsx`, `GameScreen.tsx`, `HomeScreen.tsx`, `HelpSheet.tsx`, `SettingsSheet.tsx`, `CountSheet.tsx` y `src/install/`.
- Un identificador de carta puede ser `0`: compara con `null` o `undefined`, nunca por verdad o falsedad.
- Si una partida guardada ya no se puede leer con la nueva forma de `Session` o `GameState`, sube el número de `KEY` en `src/game/storage.ts`. Un campo opcional no lo necesita.
- Las importaciones llevan extensión, salvo `sound/player` e `install/useInstall`, que tienen versión web.
- Sin dependencias nuevas sin preguntar.

## Interfaz

- Se anima solo posición, giro, escala y opacidad. Con movimiento reducido, nada se desplaza.
- El color nunca es la única pista. Texto 4.5:1, formas 3:1.
- Todo se puede jugar con teclado y se anuncia a lectores de pantalla.
- Las pruebas no ven la pantalla: si el cambio se ve, míralo. `/verificar`.

## Originalidad

Nombres, dibujos, personajes, textos y sonidos propios. No copies los de otros juegos, marcas ni sistemas de señalización, aunque te pidan «el estilo de»: toma cualidades y haz algo nuevo.

## Pide permiso antes de

Publicar el sitio, subir ramas, fusionar, descargar archivos o instalar dependencias. El repositorio es público: nada de claves, correos ni datos personales.

Al terminar, di qué comprobaste y qué no.
