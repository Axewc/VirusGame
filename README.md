# Cyber Systems

Juego de cartas inspirado en la mecánica de «VIRUS!», con iconos propios al estilo del metro de la Ciudad de México. Completa cuatro colores antes de que tus rivales te los infecten.

Se juega con tres temas, que se eligen al inicio y comparten reglas y partida guardada:

- **Sistemas** (*Cyber Systems*): módulos, malware y defensas.
- **Taller** (*Garantía Anulada*): piezas, plagas y sellos de garantía. Tiene insectos dibujados.
- **Órganos** (*Contagio Cero*): órganos, virus y medicinas.

Un solo código con React Native y Expo. La versión principal es la web, que se instala desde el navegador y funciona sin conexión; el mismo proyecto puede generar las apps para iPhone y Android.

## Empezar

Necesitas Node 24 o posterior.

```bash
npm install
npm run web
```

| Comando | Para qué |
|---|---|
| `npm run web` | Desarrollo en el navegador |
| `npm run build:web` | Genera el sitio en `dist/`, instalable y sin conexión |
| `npm test` | Pruebas del motor, los bots y la lógica de la interfaz |
| `npm run typecheck` | Revisión de tipos |

`dist/` son archivos estáticos: sirven en cualquier hosting, en la raíz de un dominio y con HTTPS.

## Estructura

```
src/engine/    Reglas, turnos y bots: funciones puras, sin React
src/game/      Partida en curso, textos y selección de objetivos
src/ui/        Pantallas, cartas e iconos
src/install/   Instalación desde el navegador
public/        Página, manifiesto e iconos de la web
scripts/       Service worker que permite jugar sin conexión
swift/         Versión nativa en Swift: motor, bots y juego de terminal
docs/          Diseños y planes
Diagramas/     Diagrama de clases original
```

Para añadir un tema: sus textos van en `src/game/skins.ts`, sus colores en `src/ui/theme.ts` y sus dibujos, movimiento y sonidos en su propia carpeta dentro de `src/ui/`, registrada en `src/ui/pieces.ts`.

## Las dos versiones

`swift/` se conserva para una futura app nativa. Las reglas están escritas dos veces, así que una prueba reproduce en TypeScript partidas grabadas con Swift y exige que cada turno coincida. Si cambias las reglas o los bots, cámbialos en ambas y vuelve a grabar:

```bash
cd swift && TRACE_OUTPUT=../src/engine/swift-games.json swift test --filter exportGames
```

## Equipo

Axel Casas, Bruno Martínez e Ignacio Rivera.
