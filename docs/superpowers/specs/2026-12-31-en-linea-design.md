# Partidas en línea con salas por código

**Estado:** aprobado el 31 de diciembre de 2026. Publicado el 1 de enero de 2027. Falta la prueba con personas. Después de aprobarlo, una revisión cambió cómo llegan las cartas a cada dispositivo, el reloj y las ausencias; está marcado con «Ajuste».

**Propósito:** que de 2 a 6 personas jueguen la misma partida, cada una en su dispositivo y con el tema que prefiera, sin cuenta ni descarga.

**Lo que no cambia:** las reglas, los rivales de la máquina y el modo actual, que sigue funcionando sin conexión.

## Cómo se ve

1. En el inicio, «Jugar en línea» abre dos opciones: crear sala o entrar con código.
2. Escribes un apodo de 2 a 12 caracteres. Se recuerda en tu dispositivo.
3. La sala enseña el código, un botón para compartir el enlace, quién está y los lugares libres.
4. Quien creó la sala añade o quita bots, elige el límite por turno y empieza. Hacen falta al menos dos personas.
5. Se juega en la mesa de siempre: tú al frente y los demás en el orden de turnos.
6. Al terminar, quien toca «Revancha» regresa a la misma sala. El código vuelve a servir y puede entrar gente nueva.

```
┌──────────────────────────┐
│ Sala  K7M 4QX            │
│ [ Compartir enlace ]     │
│                          │
│ 1  Ana      creó la sala │
│ 2  Beto                  │
│ 3  Bot            [Quitar]│
│ 4  Libre  [Añadir bot]   │
│                          │
│ Límite por turno         │
│ (45 s) ( 90 s ) ( Sin )  │
│                          │
│ [       Empezar       ]  │
└──────────────────────────┘
```

## Comportamiento

| Situación | Qué pasa |
|---|---|
| Se acaba tu tiempo | Un bot juega ese turno por ti |
| Se te acaba dos veces seguidas | Quedas «ausente»: el bot juega tus turnos sin esperar, hasta que toques «Volver» |
| Pierdes la conexión | Tu lugar se conserva y al regresar ves la mesa como va. Si llevas 60 s sin dar señal y es tu turno, un bot lo juega, también «sin límite» |
| Te quedas sin cartas | El turno se pierde solo, sin reloj y sin contar como ausencia |
| Nadie está presente | La partida espera. Los bots no siguen solos |
| Sales a propósito | Un bot ocupa tu lugar hasta el final. Conserva tu apodo, con la marca «bot» |
| Se va quien creó la sala, o lleva 60 s sin dar señal | La sala pasa a la siguiente persona presente |
| Solo queda una persona | La partida sigue contra bots |
| Alguien entra con la partida empezada | «Esta partida ya empezó». No hay espectadores |
| No hay conexión o el servicio está caído | Lo dice y ofrece jugar contra la máquina |
| Se abre en dos pestañas | Las dos ven la mesa. Una jugada repetida no cuenta |

- **Tiempo:** 45 s por defecto, 90 s o sin límite. Avisa a los 10 s con texto y con el lector de pantalla, nunca solo con color. *Ajuste:* la hora límite la pone el servidor: momento de la jugada + límite + 3 s por cada jugada que haya que ver. Se aceptan jugadas hasta 2 s tarde por la red. Abrir la ayuda no detiene el reloj.
- **Más tiempo:** cada persona puede pedir el doble en sus ajustes, sin depender de quien creó la sala.
- **Ritmo:** «Adelantar» solo apura lo que tú ves. La pausa entre turnos no aplica. Si llegan varias jugadas juntas, se enseñan en orden.
- **Temas:** cada quien ve el suyo. Las personas conservan su apodo, único en la sala. Cada bot tiene un número fijo, así que se llama igual para todos los que usan el mismo tema. En Techo de Vidrio solo hablan los bots de la sala: el juego no pone frases en boca de una persona ni de quien la sustituye.
- **Aviso de turno:** el título de la pestaña cambia a «Tu turno», además del sonido si está activo.
- **Cuenta de cartas:** funciona igual, con lo que tú pudiste ver.

## Opciones consideradas

| Opción | Por qué sí o no |
|---|---|
| **Supabase** | **Elegida.** Base de datos, tiempo real, funciones e identidad anónima en un solo servicio |
| Cloudflare Durable Objects | Un objeto por sala encaja mejor y no se pausa, pero añade otro servicio |
| Vercel con base de datos aparte | En el plan gratis, las conexiones se cortan a los 5 minutos |
| Sin servidor, de dispositivo a dispositivo | Quien reparte podría ver todas las manos |

## Arquitectura

```mermaid
sequenceDiagram
    participant A as Ana
    participant F as Función «mesa»
    participant D as Base de datos
    participant B as Beto
    A->>F: jugar (sala, versión, jugada)
    F->>D: lee el estado completo
    F->>F: valida y juega, y sigue con bots y turnos perdidos
    F->>D: en una transacción, si la versión no cambió
    F-->>A: sus pasos, de la versión 7 a la 9
    D-->>B: aviso: versión 9
    B->>F: dame lo que sigue de la 6
    F-->>B: sus pasos, en orden
```

- **El servidor manda.** Una sola función de Supabase usa `src/engine` y `src/game/view.ts` tal cual. Ningún dispositivo reparte, valida ni ve el estado completo.
- **Ajuste: las cartas nunca viajan por tiempo real.** El canal de la sala solo avisa «hay versión 9». Cada dispositivo pide sus pasos a la función, que comprueba quién es cada vez. Supabase conserva el permiso de un canal mientras dure la conexión y guarda sus mensajes hasta 72 horas: con manos en los mensajes, alguien a quien sacaron de la sala podría ver las de otra persona.
- **Nadie lee las tablas.** Viven en un esquema que la API no expone. La función llama a cinco funciones de la base que solo ella puede usar, y cada jugada se guarda completa o no se guarda.
- **Pasos en orden.** Cada jugada, también de un bot, es una versión con su paso. Así se enseñan una por una aunque lleguen juntas. Si al dispositivo le falta demasiado, o acaba de abrir, recibe la vista completa.
- **Avisos perdidos.** Mientras espera, cada dispositivo pregunta cada 20 s. Eso también dice quién sigue presente y avisa de los turnos vencidos, que el servidor comprueba con su propio reloj.
- **Versión de la app.** Cada llamada dice con qué versión habla. Si ya no sirve, la pantalla pide actualizar.

### La vista de cada persona

El servidor gira la mesa para que esa persona sea siempre el jugador 0, como ya supone la interfaz en más de 80 lugares. Después oculta:

- **El mazo y las manos ajenas:** solo cuántas cartas hay.
- **El número de las cartas ocultas.** Hoy el número revela qué carta es, así que se cambia por uno negativo que solo indica su posición y se calcula de nuevo en cada vista.
- **Los descartes que esa persona no vio,** también dentro de la pila.
- **El estado del generador de azar,** que permitiría calcular el mazo. La semilla sale de un generador seguro.

El servidor no manda frases: manda la jugada y cada dispositivo la cuenta con las palabras de su tema.

### Datos

Todas en el esquema privado `rooms`:

| Tabla | Contenido |
|---|---|
| `rooms` | La sala completa en un solo documento: lugares, partida, reloj. Con su código, un sello que cambia en cada guardado y la última actividad |
| `steps` | Las últimas 20 jugadas, como las ve cada lugar |
| `tries` | Intentos, para ponerles límite cada 10 minutos por persona: 10 de crear, 20 de entrar y 120 de lo demás. Jugar y preguntar qué hay de nuevo no tienen límite |

### Cambios en el código

| Archivo | Cambio |
|---|---|
| `src/game/turn.ts` | ✅ `advance` se divide en jugar (`playOut`) y anotar (`annotate`), para anotar también jugadas que llegan del servidor |
| `src/game/view.ts` (nuevo) | ✅ La vista de un lugar, sus pasos y cómo recibirlos, como funciones puras |
| `src/game/useGame.ts` | ✅ La presentación de una jugada pasa a `useShow`, que usan los dos modos |
| `src/online/` (nuevo) | ✅ Conexión, sala y `useOnline`, que entrega lo mismo que `useGame` |
| `src/ui/` | ✅ Pantallas de entrada y sala; reloj, «ausente» y «sin conexión» en la mesa |
| `src/room/` (nuevo) | ✅ La sala como la lleva el servidor: quién entra, turnos, reloj, ausencias, revancha. Funciones puras |
| `supabase/` (nuevo) | ✅ Función, tablas, permisos y limpieza, en el repositorio |

**Dependencia nueva, autorizada:** `@supabase/supabase-js`, con versión fija. Para no descargarla a quien solo juega contra la máquina, hay que separarla y sacarla de la lista que guarda el service worker, que hoy incluye todo.

## Seguridad y privacidad

- **Identidad anónima,** sin correo ni contraseña. Su llave vive en el dispositivo: si se borran los datos del navegador, se pierde el lugar.
- **Qué se guarda:** apodo, jugadas y una identidad al azar. Supabase guarda con ella la dirección IP y el navegador. El juego lo explica antes de entrar, con un aviso completo en `src/ui/online/privacy.ts`.
- **Cuándo se borra:** la sala, una hora después de terminar o tras 24 horas sin actividad; las identidades, a los 30 días de creadas si no están en una sala ni se usaron en el último día.
- **Código:** 6 caracteres al azar, sin letras que se confundan. Deja de servir al empezar, y los intentos fallidos tienen límite.
- **Entradas:** la función revisa la forma y el tamaño de todo lo que recibe antes de pasarlo al motor.
- **Apodos:** solo los ve la sala. Sin chat ni frases libres. Quien creó la sala puede sacar a alguien antes de empezar.
- **Claves:** la dirección y la clave publicable pueden ir en el código. La secreta solo existe dentro de Supabase, nunca en el repositorio.

## Límites del plan gratis

Consultados el 31 de diciembre de 2026.

| Límite | Alcanza para |
|---|---|
| [200 conexiones a la vez](https://supabase.com/docs/guides/realtime/limits) | 50 mesas de 4 |
| [500,000 llamadas a funciones al mes](https://supabase.com/pricing) | Unas 1,000 partidas de 4 personas. **Es el límite que llega primero** |
| [2 millones de mensajes al mes](https://supabase.com/docs/guides/realtime/pricing) | Más de 4,000 partidas: solo llevan avisos |
| [30 identidades anónimas por hora e IP](https://supabase.com/docs/guides/auth/auth-anonymous) | Puede estorbar en una escuela; se puede ajustar |

Estimado con 76 turnos por partida de 4, la mediana de 150 partidas entre bots: unas 300 llamadas por las jugadas y 180 por las preguntas cada 20 s en una partida de 15 minutos. Con personas puede cambiar.

**La pausa:** un proyecto gratis [se detiene tras 7 días con poca actividad](https://supabase.com/docs/guides/platform/free-project-pausing) y hay que reactivarlo a mano. Mientras está en pausa no se borra nada; lo vencido se borra al reactivarlo. Sirve para probar. Si el modo se queda, conviene el plan de pago.

## Cómo se comprueba

- **Nada se filtra:** si se reparte de otro modo todo lo oculto, la vista y los pasos de cada persona quedan idénticos. ✅ Prueba automática, en todos los turnos de 48 partidas.
- **Misma partida:** lo que se cuenta, se marca y se puede jugar desde una vista coincide con la partida completa, para cada lugar. ✅ Prueba automática.
- **Dos jugadas a la vez, repetidas o fuera de turno:** solo cuenta una.
- **Permisos:** una identidad no puede leer tablas, pedir los pasos de otro lugar ni jugar por otra persona.
- **En la mesa:** de 2 a 6 navegadores a la vez, con cortes de red, recargas, ausencias y revancha, en los cuatro temas.
- **Con personas:** al menos una partida de 4 en teléfonos reales antes de anunciarlo.

## Etapas

1. ✅ **Vistas y anotación:** solo código y pruebas. No necesita cuenta ni dependencia.
2. ✅ **Servidor:** tablas, función, permisos y pruebas. Necesita un proyecto de Supabase.
3. ✅ **Pantallas:** entrada, sala y mesa en línea, en los cuatro temas.
4. **Cierre:** ✅ accesibilidad, cortes de red, aviso de privacidad y publicación. Pendiente: la [prueba con personas](../../pruebas/en-linea.md).

## Fuera de alcance

Partidas con desconocidos, chat, cuentas, clasificación, espectadores y avisos con la app cerrada.

## Pendiente de quien mantiene el proyecto

- Si el aviso de privacidad debe llevar nombre y domicilio. Por ahora solo da un correo de contacto.
