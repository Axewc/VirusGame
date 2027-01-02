# Arquitectura

Cyber Systems es una app de React Native y Expo que se publica como sitio estático. No tiene cuentas ni analítica. Contra la máquina, la partida vive en el dispositivo; el [modo en línea](#jugar-en-línea) sí usa un servidor.

## Decisiones que sostienen lo demás

| Decisión | Por qué | Qué cuesta |
|---|---|---|
| El motor son funciones puras | Se prueba sin pantalla, y una partida se repite con la misma semilla | La interfaz tiene que deducir qué cambió en cada jugada |
| La interfaz solo ofrece jugadas que el motor da por legales | Las reglas no se escriben por segunda vez en la pantalla | Se calculan todas en cada turno |
| Un tema cambia textos, dibujos, ritmo y sonidos, nunca reglas | Añadir un mundo no puede romper el juego | Cada tema dibuja su propia mesa |
| La partida es JSON simple | Guardar y continuar es escribir y leer un texto | Un cambio de formato obliga a cambiar la clave de guardado |
| Casi sin dependencias | Menos que mantener y menos que descargar | Movimiento, sonido y dibujos son propios |

## Las capas

Las flechas van de quien usa a quien es usado.

```mermaid
flowchart TD
    App["App.tsx<br/>letras, tema, pantallas"] --> ui
    App --> game
    subgraph ui["src/ui: pantallas"]
        Screens["Inicio, mesa, ayuda,<br/>ajustes y cuenta"] --> Pieces["pieces.ts<br/>un conjunto por tema"]
        Pieces --> T1["systems/"]
        Pieces --> T2["workshop/"]
        Pieces --> T3["body/"]
        Pieces --> T4["glass/"]
    end
    ui --> sound["src/sound<br/>qué suena y cuándo"]
    ui --> install["src/install<br/>instalar desde el navegador"]
    ui --> game["src/game<br/>turnos, textos, guardado"]
    sound --> game
    game --> engine["src/engine<br/>reglas, mazo y rivales"]
    ui --> engine
    ui --> online["src/online<br/>conexión y partida en línea"]
    online --> game
    online --> room["src/room<br/>la sala, como la lleva el servidor"]
    room --> game
    room --> engine
```

- **`engine`** no importa nada de fuera de su carpeta. No conoce React, textos ni temas.
- **`game`** es casi todo funciones puras. Las excepciones son `useShow.ts` y `useGame.ts`, hooks de React; `storage.ts`, que escribe en el dispositivo; y `newSession`, que elige la semilla al azar.
- **`ui`** es la única capa que dibuja.

## El motor

```mermaid
classDiagram
    class GameState {
        players: Player[]
        deck: Card[]
        discardPile: Card[]
        current: number
        winner: number | null
        random: string
    }
    class Player {
        name: string
        hand: Card[]
        system: Module[]
    }
    class Module {
        id: number
        color: Color
        status: ModuleStatus
        attached: Card[]
    }
    class Card {
        id: number
        kind: module, malware, defense, operation
        color: Color, salvo en operaciones
        operation: Operation, solo en operaciones
    }
    GameState *-- Player
    GameState *-- Card
    Player *-- Card
    Player *-- Module
    Module *-- Card
```

| Archivo | Qué hace |
|---|---|
| `deck.ts` | Crea las 68 cartas, siempre en el mismo orden |
| `rules.ts` | Dice si una jugada es legal y, si no, por qué (`validate`) |
| `moves.ts` | Da todas las jugadas legales (`legalMoves`) |
| `resolve.ts` | Aplica una jugada, sin terminar el turno |
| `game.ts` | Reparte (`newGame`) y juega un turno completo (`play`) |
| `bot.ts` | Elige la jugada de un rival (`decide`) |
| `random.ts` | Azar repetible a partir de una semilla |

`play` nunca modifica el estado que recibe: devuelve otro.

**Los rivales** prueban cada jugada legal, puntúan cómo queda la mesa y eligen la mejor. No miran cartas ocultas, y con el mismo estado eligen siempre lo mismo. Hay una sola dificultad.

## Un turno, de principio a fin

```mermaid
sequenceDiagram
    actor P as Persona
    participant S as GameScreen
    participant H as useGame y useShow
    participant E as engine
    participant T as Mesa del tema
    P->>S: toca carta y objetivo
    S->>S: narrow() reduce las jugadas legales
    Note over S: si solo queda una, se juega al tocar
    S->>H: act(jugada)
    H->>E: validate() y play()
    E-->>H: estado nuevo
    H->>H: recordOf() deduce qué cambió
    H->>H: guarda la partida
    H-->>T: registro y fase
    Note over T: showing, leaving, arriving, reading
    Note over H: pausa elegida en Ajustes
    H->>E: decide() para el rival
    E-->>H: su jugada
    Note over H,T: el ciclo se repite hasta volver a tu turno
```

El motor resuelve al instante; la pantalla lo cuenta por fases.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> settled
    settled --> showing: juega un rival
    settled --> leaving: juegas tú
    showing --> leaving: se vio la carta
    leaving --> arriving: salió lo que se va
    arriving --> reading: llegó lo nuevo
    reading --> settled: tiempo para leer
    settled --> settled: pausa antes del siguiente rival
```

- **Enseñar la carta** (`showing`) solo pasa en turnos rivales: la carta sale de su lugar y vuela a su blanco (`Flight.tsx`). De un descarte solo se ve cuántas cartas fueron, boca abajo.
- **Cuánto duran `leaving` y `arriving`** lo decide cada tema (`timing`).
- **Cuánto se enseña y cuánto se lee** lo decide `paceOf`, en `src/game/pace.ts`. Lo que te toca dura más; desde tres rivales, todo dura menos. Con movimiento reducido nada viaja y se da más tiempo para leer. En las apps nativas, con lector de pantalla, la lectura sube al menos a 3.5 s.
- **La pausa entre turnos** es un hueco aparte, antes de cada rival: de 0 a 3 s, 1.25 por defecto. No cambia la velocidad del movimiento.
- **Se puede adelantar.** El botón «Adelantar», o mantener la mesa oprimida, divide todos los tiempos entre tres.
- **Se puede saltar.** Un toque en la mesa, Enter o Espacio pasa a la jugada siguiente.
- **Se detiene** mientras Ayuda, Ajustes o el tutorial están abiertos.
- **El tutorial** (`src/ui/Tutorial.tsx`) se abre solo una vez: sobre la primera mesa contra la máquina o en la sala de espera, nunca en una partida en línea, donde corre el reloj. Se vuelve a ver desde la ayuda.
- **Se guarda al resolver, no al terminar de mostrar.** Cerrar la app a media animación no pierde la jugada.

## Tocar y arrastrar

Un solo contenedor en `GameScreen.tsx` recibe los gestos que no son de un botón: arrastrar, mantener oprimido, tocar algo que no sirve y tocar fuera. `places.ts` recuerda dónde está cada lugar de la mesa, y `targetAt`, en `hit.ts`, decide a qué se apunta. Con teclado lo hace `useKeys.ts`: al elegir carta, el foco va al primer blanco; las flechas pasan de uno a otro, y Escape regresa a la carta.

- **Lo que se toca manda.** Si no sirve, se sacude y dice por qué; nunca se juega contra el vecino. El imán, de 28 px, solo actúa sobre suelo vacío: ni sobre tu mano ni antes de alejar la carta.
- **Lo que no se ve no es un blanco.** Cada parte de la mesa que se desliza usa `Scroller`, para que un lugar escondido no reciba la carta.
- **Un toque que el sistema interrumpe no juega nada.** La carta regresa a la mano.
- **Se puede elegir carta en turno ajeno.** Sigue elegida al llegar tu turno, si todavía la tienes.
- **Los primeros 0.4 s de tu turno no juegan nada,** para que un toque que iba a saltar no gaste una carta.

## Contar cartas

`censusOf`, en `src/game/census.ts`, es una función pura: recibe la sesión y devuelve cuántas copias de cada carta faltan por verse. La pantalla es `CountSheet.tsx`, al tocar «Mazo».

```mermaid
flowchart LR
    All["Las 68 cartas"] --> Minus(("resta"))
    Hand["Tu mano"] --> Minus
    Board["Módulos y cartas<br/>sobre ellos"] --> Minus
    Pile["Descarte<br/>jugado a la vista"] --> Minus
    Minus --> Unseen["Sin ver:<br/>mazo, manos rivales y<br/>descartes ocultos, juntos"]
```

- `Session.tossed` recuerda lo que los rivales tiraron sin enseñar y se vacía al barajar. Es opcional: en una partida anterior a este cambio no se sabe qué se enseñó, así que todo su descarte cuenta como no visto hasta la siguiente barajada.
- Repartir de otro modo lo oculto no cambia la cuenta: lo exige `census.test.ts`.
- Si se pide a media jugada, se abre cuando termina de mostrarse. El motor ya avanzó y la mesa todavía no; así siempre coinciden. Mientras está abierta, nadie juega.

## Los temas

Cada tema se compone de tres partes:

| Parte | Dónde | Contenido |
|---|---|---|
| Palabras | `src/game/skins.ts` | Nombres, verbos, motivos, ayuda, rivales, historia |
| Apariencia general | `src/ui/theme.ts` | Paleta clara y oscura, letra, botones |
| Piezas | `src/ui/<tema>/` | Mesa, ritmo, sonidos y muestras: el tipo `Pieces` de `src/ui/table.ts` |

La mesa recibe `TableProps` y decide cómo se ve. Qué se puede tocar llega ya resuelto: `picking` para la mesa, `hand` para las cartas y `canPlay` para saber si es tu momento. El paso a paso está en [Crear un tema](crear-un-tema.md).

## Web instalable y sin conexión

```mermaid
flowchart TD
    Build["npm run build:web"] --> Export["expo export<br/>dist/"]
    Export --> SW["build-sw.mjs<br/>lista los archivos y calcula la versión"]
    SW --> Dist["dist/sw.js"]
    Dist --> Browser["El navegador guarda<br/>lo que pide la página"]
    Browser --> Online{"¿Hay red?"}
    Online -->|sí| Net["Página desde la red,<br/>archivos desde la copia"]
    Online -->|no| Cache["Todo desde la copia"]
```

Las páginas se piden primero a la red, para que nadie se quede con una versión vieja. `dist/` sirve en cualquier hosting con HTTPS, en la raíz de un dominio.

## Qué se guarda

| Clave | Contenido |
|---|---|
| `cyber-systems/session/1` | La partida en curso. Se borra al terminar |
| `cyber-systems/skin` | El tema elegido |
| `cyber-systems/sound` | Si el sonido está activado. Empieza apagado |
| `cyber-systems/name` | El apodo para jugar en línea |
| `cyber-systems/room` | El código de la sala a la que se puede volver |
| `cyber-systems/leaving` | Salas a las que falta avisar que la persona se fue |
| `cyber-systems/slow` | Si se pide más tiempo por turno en línea |
| `cyber-systems/identity` | La identidad al azar que da Supabase. Solo existe si se entró a una sala |
| `cyber-systems/pause` | La pausa entre turnos, en segundos. Empieza en 1.25; un valor dañado vuelve a ese |

Si el navegador bloquea el almacenamiento, el juego funciona igual, sin guardar.

## Dos motores

`swift/` conserva el motor, los rivales y un juego de terminal para una futura app nativa. `swift-parity.test.ts` reproduce en TypeScript partidas grabadas con Swift y exige que cada turno coincida. Por eso el orden del mazo y el generador de azar son parte del contrato.

`swift/README.md`, `swift/TECHNICAL_ARCHITECTURE.md` y `Diagramas/` describen el plan original de la versión nativa, no la app actual.

## Jugar en línea

De 2 a 6 personas comparten una sala por código. El servidor reparte, valida y lleva el reloj; cada dispositivo solo recibe lo que esa persona puede ver.

```mermaid
flowchart LR
    Screen["OnlineScreen<br/>entrada, sala y mesa"] --> Link["link.ts<br/>pregunta, reintenta, avisa"]
    Link --> Service["service.ts<br/>Supabase"]
    Service --> Room["función room<br/>src/room + src/engine"]
    Link --> Feed["feed.ts<br/>jugadas en orden"]
    Feed --> Hook["useOnline"] --> Table["GameScreen<br/>la mesa de siempre"]
```

- **La mesa es la misma.** `GameScreen` recibe un hook que le da los turnos: `useGame` contra la máquina, `useOnline` con personas. Los dos enseñan las jugadas con `useShow`.
- **Tu jugada se ve al instante** y se deshace si el servidor dice otra cosa, por ejemplo que el tiempo ya se había acabado.
- **`link.ts` no conoce Supabase ni React.** Por eso `online.test.ts` juega partidas completas contra la sala de verdad, con mensajes perdidos, tardíos y repetidos.
- **Los avisos son una ayuda, no una garantía.** Cada dispositivo pregunta cada 20 s durante la partida, al vencer el reloj, al volver la red y al regresar a la pestaña.
- **Irse también se reintenta** (`farewells.ts`), aunque se cierre la app: si el aviso se perdiera, los demás esperarían a alguien que no está.
- **Quién está en cada lugar** lo dice `src/ui/cast.ts`. Solo hablan los bots de la sala: el juego no pone frases en boca de una persona ni de quien la sustituye.
- **Tras publicar,** una pestaña vieja ya no encuentra esa librería, o habla con una versión que el servidor no acepta. En los dos casos pide recargar y conserva el lugar. Si cambia `PROTOCOL`, el servidor y el sitio se publican juntos.
- **Un rechazo pasajero no borra la identidad.** `service.ts` convierte en «ahora no» los errores 402, 429 y 540 al renovarla; la librería los tomaría como definitivos.
- **El aviso de privacidad** está en `src/ui/online/privacy.ts` y tiene que decir lo mismo que `supabase/migrations`.
- **La librería de Supabase se descarga aparte,** solo al entrar a este modo, y no está en la copia sin conexión.

`src/game/view.ts` da la partida como la ve cada lugar: girada, para que esa persona sea el jugador 0, y con las cartas ocultas boca abajo. `stepFor` hace lo mismo con una jugada y `receive` la cuenta en el dispositivo como si se hubiera jugado ahí. El número de una carta revela cuál es, así que una oculta lleva uno negativo que solo dice su posición. Detalle: [diseño en línea](superpowers/specs/2026-12-31-en-linea-design.md).

`src/room/` es la sala como la lleva el servidor. `room.ts` son funciones puras: reciben la sala, quién pide, qué pide y la hora, y devuelven otra sala o un motivo para no hacerlo. `request.ts` revisa lo que llega de fuera, `handle.ts` lee, aplica y guarda, y repite si alguien guardó antes. `supabase/functions/room` solo comprueba quién llama y conecta esas piezas con la base de datos.

Las tablas están en `supabase/migrations`, en un esquema que nadie lee desde fuera. `npm run test:db` las prueba en un Postgres temporal; necesita Postgres instalado. Los roles, `auth` y `realtime` son imitaciones de los de Supabase.

Para publicar el servidor hace falta un solo archivo, porque Supabase no recibe lo que está fuera de la carpeta de la función: `node scripts/bundle-room.mjs <salida.js>` lo arma. Se publica como `index.js`, junto con el `deno.json` de la función y con `verify_jwt` activado. Publicar pide permiso, como el sitio.

El proyecto de Supabase necesita tres ajustes que no están en las migraciones: entrada anónima encendida, acceso público de Realtime apagado y la bitácora de Auth sin guardar en la base de datos.

**Orden para publicar:** migración, sitio y, al final, la función. La función nueva necesita la migración, y el sitio nuevo entiende a las dos.

### Seguridad

- **Límites.** Todo lo que se pide cuenta, por persona y por red: consultar y jugar, por minuto; entrar, crear y lo demás, cada diez minutos. Los números están en `room_allow` y quedan lejos de lo que pide una partida. Antes, `pace.ts` frena en memoria para que una avalancha no llegue a la base de datos.
- **La red** sale de `cf-connecting-ip`, que pone Cloudflare. Se guarda una marca cifrada, nunca la dirección.
- **Si alguien se pasa,** la pantalla espera y vuelve a preguntar sin perder la jugada.
- **Cuentas.** Un disparador en `auth.users` rechaza a quien no sea anónimo, aunque el correo siga encendido en Supabase. También frena los correos a terceros y los datos propios de más de 1 KB: con la clave pública, cualquiera habla directo con Auth.
- **Funciones y tablas nuevas** en `public` nacen cerradas: hay que dar permiso a quien las use.
- **Cabeceras del sitio** en `public/vercel.json`. Solo se carga lo propio: un script, una fuente o un servicio de fuera necesita su lugar en `Content-Security-Policy`. No pongas scripts dentro de `index.html`.
- **Lo que no se evita:** una llamada rechazada puede gastar cuota de Supabase, y la cuota es de toda la organización.

Lo que solo se ve en el servidor real:

- Un cuerpo demasiado largo se lee completo antes de rechazarlo. Si se deja a medias, la respuesta no sale y la petición se cuelga unos 160 segundos.
- El primer canal que se abre en un proyecto nuevo puede fallar con `MissingPartition`, y `realtime.send` no da error si no puede avisar. Por eso la app no puede depender solo de los avisos: tiene que reintentar y preguntar cada 20 segundos.
- Quien sale de una sala puede seguir recibiendo avisos en el canal que ya tenía abierto. Solo llevan un número de versión, nunca cartas.

## Movimiento con reloj propio

Por ahora solo lo usa Techo de Vidrio. Cada fase de una jugada tiene un reloj en milisegundos (`useClock`, en `src/ui/feel.ts`) y todo lo que se mueve cuelga de él, así que el golpe detiene a la vez la piedra, el vidrio y la casa. Por dónde pasa cada cosa son listas de momentos y valores (`src/ui/curves.ts`), sin React, para poder probarlas.

- `glass/timing.ts` dice cuándo empieza y acaba cada cambio; `timing` y los sonidos salen de ahí, así que no se desfasan.
- `glass/MovingHouse.tsx` dibuja lo que le pasa a una casa en su lugar, y `glass/Air.tsx` lo que va de un lugar a otro.
- `glass/voices.ts` decide qué piedra habla y cuándo. Es texto de adorno: no se lee en voz alta ni cambia cómo juegan los rivales.

```mermaid
flowchart LR
    useGame["useGame<br/>fases y prisa"] --> Clock["Reloj de la fase<br/>en milisegundos"]
    timing["timing.ts<br/>cuándo y cuánto"] --> Clock
    timing --> Cues["Sonidos"]
    Clock --> Frames["curves.ts<br/>por dónde pasa"]
    Frames --> Animated["Animated<br/>mover, girar, escalar, opacidad"]
```

Detalle y alternativas: [diseño de Techo de Vidrio](superpowers/specs/2026-12-31-techo-de-vidrio-design.md).

## Pruebas

`npm test` corre con el ejecutor de Node, sin navegador. Cubre motor, rivales, paridad con Swift, la sala y la conexión en línea, textos, selección de objetivos, ritmo, cuenta de cartas, a qué apunta un dedo, medidas de las mesas de Sistemas, Taller y Techo de Vidrio, y sonidos.

**No cubre** los temporizadores de `useShow.ts`, el arrastre en pantalla, el guardado, el service worker, las medidas de Órganos ni lo que se ve: eso se revisa a mano en los tamaños de [CONTRIBUTING](../CONTRIBUTING.md#revisar-la-interfaz). El repositorio no tiene integración continua.
