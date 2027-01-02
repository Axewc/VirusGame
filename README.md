# Cyber Systems

**Un juego de cartas para arruinarle el plan a tus rivales antes de que te lo arruinen a ti.** Junta cuatro piezas que funcionen mientras los demás las infectan, las roban y las cambian de lugar.

Se juega en el navegador, contra 1 a 5 rivales controlados por la máquina o con hasta cinco personas en una sala. Sin cuenta ni anuncios. Contra la máquina, también sin conexión una vez abierto.

### [▶ Jugar ahora](https://cyber-systems-seven.vercel.app)

![La misma partida en los temas Sistemas, Taller, Órganos y Techo de Vidrio](docs/img/portada.png)

## Un juego, cuatro mundos

Las reglas son las mismas. Cambian el dibujo, las palabras, el movimiento y el sonido, y puedes cambiar de tema sin perder la partida.

### Sistemas · *Cyber Systems*

Módulos, malware y defensas sobre franjas de color. Un tren marca de quién es el turno.

![Tema Sistemas: inicio, elegir objetivo y victoria](docs/img/tema-sistemas.png)

### Taller · *Garantía Anulada*

Un mostrador de reparaciones: piezas, plagas y sellos de garantía. Tiene insectos dibujados, y avisa antes de elegirlo.

![Tema Taller: inicio, elegir objetivo y victoria](docs/img/tema-taller.png)

### Órganos · *Contagio Cero*

Órganos, virus y medicinas, en su versión más sencilla.

![Tema Órganos: inicio, elegir objetivo y victoria](docs/img/tema-organos.png)

### Techo de Vidrio

Todos tienen techo de vidrio; todos tienen piedras. Cuida cuatro invernaderos frente a cinco piedras con carácter: presumen, se disculpan o casi no hablan. Las cartas vuelan, los golpes pesan y el vidrio truena.

![Tema Techo de Vidrio: inicio, elegir objetivo y victoria](docs/img/tema-techo.png)

## Cómo se juega

1. **En tu turno, juega una carta o descarta hasta tres.** Después robas hasta tener tres.
2. **Construye.** Junta cuatro módulos de distinto color.
3. **Ataca.** El malware infecta un módulo de su color. Otro más lo destruye.
4. **Defiende.** Una defensa cura o protege. Con dos, el módulo queda inmune.
5. **Desordena.** Las operaciones roban, intercambian y dejan a los demás sin cartas.

Gana quien tenga primero cuatro módulos sin infectar. [Reglas completas](docs/reglas.md).

## Qué incluye

- **Instalable,** desde el navegador. Contra la máquina se juega sin conexión.
- **En línea:** de 2 a 6 personas entran con un enlace o un código, cada una con su tema. Los lugares libres pueden ser de bots.
- **Guarda cada turno:** cierra y continúa después.
- **A tu ritmo:** cada rival enseña su carta antes de usarla. La pausa entre turnos se ajusta en el engrane y se puede adelantar.
- **Toca o arrastra** tus cartas.
- **Cuenta cartas:** toca «Mazo» para ver cuáles faltan, solo con lo que cualquiera en la mesa habría visto.
- **Explica:** dice por qué una carta no se puede jugar y qué hizo cada rival.
- **Accesible:** teclado (flechas entre blancos, Escape para soltar la carta), lector de pantalla, texto grande, modo oscuro y movimiento reducido.
- **Privado:** sin cuentas ni analítica. Contra la máquina, la partida no sale de tu dispositivo. En línea se guarda lo mínimo por un tiempo corto: lo explica el aviso de privacidad, antes de entrar.
- **Del teléfono a la computadora.**

![La carta que juega un rival, arrastrar sobre un blanco, la cuenta de cartas y los ajustes](docs/img/ritmo.png)

![Cinco rivales en una computadora, temas Sistemas y Taller](docs/img/escritorio.png)

## Desarrollo

Necesitas Node 24 o posterior.

```bash
npm install
```

```bash
npm run web
```

| Comando | Para qué |
|---|---|
| `npm run web` | Desarrollo en el navegador |
| `npm test` | Pruebas del motor, los rivales y la lógica de la interfaz |
| `npm run test:db` | Tablas del modo en línea. Necesita Postgres instalado |
| `npm run typecheck` | Revisión de tipos |
| `npm run build:web` | Genera el sitio en `dist/`, instalable y sin conexión |

React Native y Expo, con TypeScript. El motor son funciones puras, sin React, y cada tema dibuja su mesa encima.

```mermaid
flowchart LR
    web["Web instalable"] --> ui["ui<br/>pantallas y temas"]
    ui --> game["game<br/>turnos, textos, guardado"]
    ui --> online["online<br/>conexión con la sala"] -.-> server["Supabase<br/>room + engine"]
    ui --> sound["sound"] --> game
    game --> engine["engine<br/>reglas y rivales"]
```

```
src/engine/    Reglas, turnos y rivales
src/game/      Partida en curso, textos y selección de objetivos
src/ui/        Pantallas y temas
src/online/    Conexión con la sala en línea
src/room/      La sala, como la lleva el servidor
src/sound/     Sonidos calculados, sin archivos de audio
src/install/   Instalación desde el navegador
public/        Página, manifiesto e iconos
scripts/       Service worker para jugar sin conexión, y herramientas del modo en línea
supabase/      Tablas y función del modo en línea
swift/         Motor, rivales y juego de terminal en Swift
docs/          Producto, arquitectura, reglas y diseños
```

## Documentación

| Documento | Para qué |
|---|---|
| [PRD](docs/PRD.md) | Qué es el producto, para quién, qué falta y cómo se mide |
| [Arquitectura](docs/arquitectura.md) | Capas, flujo de un turno y diagramas |
| [Reglas](docs/reglas.md) | Las reglas exactas y los nombres en cada tema |
| [Crear un tema](docs/crear-un-tema.md) | Paso a paso y lista de aceptación |
| [Contribuir](CONTRIBUTING.md) | Flujo, convenciones y revisión |
| [Diseños](docs/superpowers/specs/) | Las decisiones detrás de cada tema |

## Estado

Publicado y jugable. Todavía no se ha probado con personas ajenas al equipo, y las apps para iPhone y Android están pendientes.

## Créditos

Axel Casas, Bruno Martínez e Ignacio Rivera.

Las reglas se inspiran en la mecánica del juego de mesa «VIRUS!». Este proyecto no está afiliado a él; sus dibujos y sonidos son propios. Letras con licencia SIL Open Font License: [Archivo y Archivo Narrow](assets/fonts/OFL.txt), y [Jost](assets/fonts/OFL-Jost.txt) en Techo de Vidrio.

El código todavía no tiene licencia de uso.
