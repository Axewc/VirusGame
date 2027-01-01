# Cómo contribuir

## Preparar el proyecto

Necesitas Node 24 o posterior.

```bash
npm install
```

```bash
npm run web
```

## Flujo de trabajo

1. **Acuerda el cambio.** Un arreglo pequeño puede ir directo. Un tema, una regla o un cambio de interacción empieza con un diseño corto en `docs/superpowers/specs/`.
2. **Crea una rama** desde `main`, con un nombre que diga qué hace: `fix/foco-del-descarte`.
3. **Escribe la prueba junto con el cambio.** Un error corregido lleva la prueba que lo habría detectado.
4. **Comprueba:**

   ```bash
   npm run typecheck && npm test && npm run build:web
   ```

5. **Abre un pull request** con qué cambia, por qué, cómo lo probaste y qué quedó sin probar. Si se ve, incluye capturas de antes y después.

Publicar el sitio es un paso aparte y lo autoriza quien mantiene el proyecto.

## Convenciones

- **Idioma.** Código, comentarios y commits en inglés. Interfaz y documentación en español de México, de «tú».
- **Commits.** [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) en imperativo: `feat: add the workshop theme`.
- **Código.** TypeScript estricto. Las importaciones llevan extensión (`./rules.ts`), salvo los módulos con versión `.web.ts`.
- **Comentarios.** Explican por qué, no qué.
- **Capas.** `engine` no importa nada de fuera; `game` no importa de `ui`. Ver [Arquitectura](docs/arquitectura.md).
- **Dependencias.** Cada una se justifica en el pull request. Primero, lo que ya hay.

## Cambiar las reglas

Están escritas en TypeScript y en Swift, y una prueba exige que coincidan.

1. Cambia `src/engine/` y `swift/Sources/Core/`.
2. Vuelve a grabar las partidas de referencia:

   ```bash
   cd swift && TRACE_OUTPUT=../src/engine/swift-games.json swift test --filter exportGames
   ```

3. Corre `npm test` en la raíz y `swift test` en `swift/`.
4. Actualiza [docs/reglas.md](docs/reglas.md) y la ayuda de cada tema en `src/game/skins.ts`.
5. Si una partida guardada ya no se puede leer con la nueva forma de `Session` o `GameState`, sube el número de la clave en `src/game/storage.ts`. Un campo opcional no lo necesita.

## Añadir un tema

Sigue [Crear un tema](docs/crear-un-tema.md).

## Revisar la interfaz

Las pruebas no ven la pantalla. Si tu cambio se ve, revísalo con cinco rivales y una carta elegida en:

| Tamaño | Qué representa |
|---|---|
| 320×568 | Teléfono pequeño |
| 360×640 | Android común |
| 375×812 | Teléfono común |
| 812×375 | Horizontal |
| 768×1024 | Tableta |
| 1280×800 | Computadora |

Y además: de día y de noche, texto al 200 %, movimiento reducido, solo con teclado y en todos los temas.

## Diseño y originalidad

- Todo dibujo, nombre, personaje, texto y sonido es propio. No se copian los de otros juegos, marcas ni sistemas de señalización.
- Un icono por carta, sin caras. El color nunca es la única pista.
- Por defecto, sin degradados, neón, vidrio esmerilado ni partículas. Una excepción se justifica en el diseño del tema.
- Las letras necesitan una licencia que permita incluirlas; su texto va en `assets/fonts/`.

## Lista del pull request

- [ ] `npm run typecheck`, `npm test` y `npm run build:web` terminan bien.
- [ ] Hay una prueba nueva, o explico por qué no.
- [ ] Revisé la interfaz en los tamaños de arriba, si aplica.
- [ ] Actualicé la documentación que dejó de ser cierta.
- [ ] No hay claves, correos ni datos personales.

## Trabajar con Claude Code

El repositorio incluye `.claude/` con las instrucciones del proyecto y tres guías: `/nuevo-tema`, `/cambiar-reglas` y `/verificar`. Lo que entregue un asistente se revisa igual que lo demás. Tus preferencias personales van en `CLAUDE.local.md`, que no se sube.

## Licencia

El repositorio todavía no tiene licencia. Antes de una contribución grande, pregúntalo en un issue.
