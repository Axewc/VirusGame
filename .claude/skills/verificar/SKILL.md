---
name: verificar
description: Comprobar un cambio antes de darlo por terminado, con pruebas y mirando la interfaz en los tamaños y modos del proyecto. Úsala antes de un commit, un pull request o de decir que algo está listo.
---

# Verificar

1. Corre en paralelo `npm run typecheck` y `npm test`; después, `npm run build:web`.
2. Si el cambio se ve, abre `dist/` con la configuración `web-build` de `.claude/launch.json` y juega una partida. Necesita `npm run build:web` antes.
3. Revisa los tamaños de `CONTRIBUTING.md`, con cinco rivales y una carta elegida.
4. Revisa de día y de noche, texto al 200 %, movimiento reducido y una partida solo con teclado.
5. Repítelo en todos los temas si tocaste algo fuera de la carpeta de uno.

Para preparar una mesa concreta, escribe la partida en `localStorage` con la clave de `src/game/storage.ts` y recarga.

Casos que ya han fallado antes y conviene repetir:

- Una carta con identificador `0`.
- Quedarse sin cartas mientras hay una elegida.
- Girar el teléfono con un panel abierto o en la pantalla final.
- Tocar dos veces muy rápido.
- Robar un módulo con movimiento reducido.

Termina diciendo qué comprobaste, con qué resultado, y qué quedó sin probar. No digas que algo funciona en teléfonos reales si solo lo viste en un navegador de computadora.
