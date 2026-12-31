# Cyber Systems

Juego de cartas inspirado en la mecánica de «VIRUS!», con tema de ciberseguridad e iconos al estilo del metro de la Ciudad de México. Completa tu línea de cuatro módulos antes de que tus rivales te la infecten.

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

## Las dos versiones

`swift/` se conserva para una futura app nativa. Las reglas están escritas dos veces, así que una prueba reproduce en TypeScript partidas grabadas con Swift y exige que cada turno coincida. Si cambias las reglas o los bots, cámbialos en ambas y vuelve a grabar:

```bash
cd swift && TRACE_OUTPUT=../src/engine/swift-games.json swift test --filter exportGames
```

## Equipo

Axel Casas, Bruno Martínez e Ignacio Rivera.
