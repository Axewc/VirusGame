# Techo de Vidrio: cuarto tema y nueva forma de jugar

**Estado:** las cuatro etapas están programadas. La 1 mejoró los tres temas anteriores; las demás son el tema nuevo.

**Propósito:** que jugar contra la máquina se sienta vivo. Son dos cosas: un tema nuevo y un ritmo de turnos mejor para todos los temas.

**Mundo:** cuatro invernaderos en tu lote. Los rivales son piedras con carácter. Gana quien junta cuatro plantas con techo.

**Referencia:** la petición fue «el aura de Balatro, sin clonarlo». Se toman cualidades: cartas con peso, tensión, golpe, cuenta que sube y humor. No se usa nada suyo: ni dibujos, ni comodines, ni póker, ni pantalla de tubo, ni letra, música o nombres.

**Prototipo jugable:** [techo-de-vidrio.html](prototipos/techo-de-vidrio.html). Usa las reglas y los rivales reales del juego. Es desechable: sirve para decidir, no para publicarse.

## Revisión del juego actual

Medido con el código real: 600 partidas simuladas por caso (250 con tres y cinco rivales) y un turno grabado cada 75 ms en los tres temas.

| | 1 rival | 2 | 3 | 5 |
|---|---|---|---|---|
| Espera entre tus turnos, mediana | 2.28 s | 3.76 s | 4.34 s | 6.66 s |
| Movimiento por jugada rival, promedio | 0.22 s | 0.24 s | 0.25 s | 0.24 s |
| Pausa quieta por jugada rival | 1.2 s | 1.2 s | 0.9 s | 0.9 s |
| Jugadas rivales sin ningún movimiento | 24 % | 17 % | 16 % | 22 % |

Lo que eso provoca:

1. **El turno rival es una espera, no una escena.** Con un rival, 85 % del tiempo nada se mueve.
2. **Nunca ves la carta del rival.** Cambia una casilla y un texto lo explica: hay que leer para entender.
3. **Tu mano se apaga** mientras juegan los demás. No puedes ni ir pensando con una carta en la mano.
4. **Todo pesa igual.** Plantar la primera pieza y la que gana duran y se ven casi igual.
5. **Son tres toques por jugada:** carta, objetivo y botón. No se puede arrastrar.
6. **Nadie tiene carácter.** Los rivales solo son un nombre.

Órganos, además, no tiene movimiento.

## Enfoques

1. **Ritmo nuevo para todos y Techo como tema de estreno (propuesto).** El ritmo, la mano viva y el arrastre son comunes; cada tema pone sus dibujos y sus golpes. Cuesta tocar la base una vez.
2. Solo en Techo. Más seguro, pero los otros tres temas seguirían sintiéndose lentos.
3. Solo acortar las pausas actuales. Un día de trabajo, pero sin ver la carta rival se entendería menos que hoy.

## Siete reglas del movimiento

1. **Nada aparece: todo viaja.** La carta sale del rival, enseña qué es y golpea.
2. **Anticipa, golpea, asienta.** La víctima tiembla antes; el impacto detiene la mesa un instante; la casa rebota.
3. **El resultado no se adelanta.** Texto, marcador y sonido cambian con el golpe, no antes.
4. **Lo que te toca pesa más.** Más tiempo, más pausa y vibración. Lo ajeno pasa rápido.
5. **La mano siempre responde.** Sigue al dedo sin atraso, no se congela y no se apaga en turno ajeno.
6. **Crece hacia el final.** Con alguien a una planta de ganar, los golpes pesan más; la jugada que gana se sostiene.
7. **Quieto también es diseño.** Las cartas se mecen cuatro segundos al empezar tu turno y paran.

Las tres primeras hacen que la jugada se entienda sin leer; la pausa queda a tu gusto.

## Un turno

| Momento | Qué pasa | Duración |
|---|---|---|
| Tomas una carta | Crece 7 % y sube | al instante |
| La arrastras | Se inclina según la velocidad; cerca de un blanco se encoge y dice qué hará | sigue al dedo |
| La sueltas encima | Sube y se azota | 140 ms |
| La juegas de lejos | Toma vuelo, se vuelve piedra y vuela | 235 a 355 ms |
| Golpe | La mesa se detiene | 60 ms; 85 si es contra ti; 110 con alguien a una de ganar |
| Asienta | La casa rebota y llega tu carta nueva | 220 ms |
| Pausa entre turnos | La piedra que sigue se balancea, pensando | la que elijas; 1.25 s por defecto |
| Rival que no te toca | Brinca, enseña la carta sobre su lote y la juega | unos 600 ms |
| Rival que te toca | Igual, con «Laja te apunta…» | unos 900 ms |
| Rival que tira cartas | Salen hacia la composta | 200 ms |
| Cambiazo | Los dos lotes se levantan, se cruzan por lados opuestos y caen en cadena | unos 700 ms |

**Espera entre tus turnos, mediana**

| | 1 rival | 3 | 5 |
|---|---|---|---|
| Juego actual | 2.3 s | 4.3 s | 6.7 s |
| Prototipo, sin pausa | 1.5 s | 3.3 s | 4.0 s |
| Prototipo, pausa de 1 s | 2.3 s | 5.7 s | 8.1 s |

La muestra del prototipo es chica: entre 5 y 31 turnos por caso, en un navegador de computadora. Con esa pausa se espera lo mismo o más que hoy, pero la espera ya muestra algo: qué carta salió, a quién le pegó y quién sigue. Las medidas de la app, con 1.25 s, están en el [PRD](../../PRD.md#7-cómo-se-mide).

**Controles**

- **Arrastrar o tocar.** Tocar el blanco juega de inmediato: se quita el botón de confirmar en las jugadas que señalan una planta. Helada y plantar conservan su botón.
- **Lo que tocas manda,** igual al tocar que al arrastrar. Una planta que no sirve se sacude y dice por qué. Nunca se juega contra la vecina; el imán solo ayuda sobre suelo vacío.
- **El blanco no se tapa.** Al apuntar, la carta se encoge al tamaño de la casa y un letrero dice de quién es y qué pasará: «Jacinto de Cascajo: rompe el techo».
- **Arrepentirse es igual con todas:** toca la carta otra vez, toca fuera o suéltala.
- **Puedes elegir carta en turno ajeno.** Queda lista para cuando te toque.
- **Adelantar:** mantén el dedo en la mesa o usa el botón; todo va al triple.
- **Pausa entre turnos:** de 0 a 3 s, en Ajustes, detrás de un engrane en la mesa y en el inicio. No se pierde la partida. Se recuerda. El movimiento va siempre a la misma velocidad: lo que cambia es el hueco antes de que juegue cada rival. Solo existe contra la máquina; entre personas, el ritmo lo ponen ellas.

**Semillero.** Al tocar «Mazo» se abre la cuenta de cartas: una semilla por copia, llena si falta por verse y hueca si ya salió. La partida se detiene mientras lo consultas. Si lo tocas a media jugada, se abre en cuanto termina de mostrarse, para que la cuenta coincida con la mesa.

![Semillero](img/techo-semillero.png)

- **Solo usa información pública:** tu mano, la mesa y lo que se jugó a la vista.
- **El mazo y las manos rivales se cuentan juntos.** Dice cuántas cartas hay en cada lado, no cuáles.
- **Lo que un rival tira sin enseñar sigue sin verse,** aunque esté en la composta. Igual con las manos que tira una helada.
- Cuando la composta se baraja, esas cartas vuelven a contar como faltantes.
- Los rivales no lo usan: siguen decidiendo sin memoria.

La función viene de una petición con referencia a otro juego; la presentación es propia.

**Qué pasó.** Al volver tu turno, el letrero dice lo que te hicieron: una frase completa; «Van 2 contra ti: Laja al Jacinto; Risco al Tulipán»; o, desde tres, cuántas fueron y cuántos techos te quedan. Lo golpeado lleva un «!». Donde te quitaron una planta queda su maceta rota. «Qué pasó» abre la ronda completa.

## Final

Las cuatro casas pasan al frente, suenan una por una (1, 2, 3, 4, cada una más aguda) y un solo techo cae sobre todas. Después entra «¡Invernadero completo!». El cierre cuenta la verdad: «Nadie te alcanzó con la piedra» o «Y eso que te dieron 3 pedradas». Si pierdes, habla la piedra que ganó.

## Carácter

Cada rival es una piedra con silueta propia, sin cara.

| Rival | Cómo es | Dice |
|---|---|---|
| Laja | Plana y vanidosa | «Plana, pero certera.» |
| Risco | Pesado y seco | «Mm.» |
| Grava | Son varias y hablan a la vez | «¡Ella empezó!» |
| Cascajo | Veterano gruñón | «Ya no hacen vidrio como antes.» |
| Guija | Chiquita y de peligro | «Perdón, se me resbaló.» |

Una sola frase a la vez, máximo una cada tres turnos rivales, salvo cuando te atacan, hay Cambiazo o Helada, o a alguien le falta una: ahí siempre hablan, junto al nombre. Si no cabe sin tapar un marcador o una planta, pasa al letrero de abajo o no sale. Las frases no cambian cómo juegan.

## Dibujo

![Piezas](img/techo-piezas.png)

| Estado | Dibujo |
|---|---|
| Vacío | Marca en el suelo |
| Con techo | Invernadero de vidrio claro |
| Doble vidrio | Un segundo techo, suelto y verde |
| Te tronaron uno | Dos restos verdes, hasta tu siguiente jugada |
| Con herrería (inmune) | Marco grueso con remaches |
| Techo roto | Falta medio techo; planta ladeada y piedra |
| Piedra de otro color | La piedra lleva dibujada su planta |
| Se puede elegir | Marco de tinta con fondo claro |
| No se puede elegir | Baja al 55 % |

- **Las cinco plantas comparten maceta:** es su rasgo de familia.
- **El Injerto** es un arbolito vendado con cuatro copas de color. Sustituye a un dibujo negro de cuatro colores en cruz, que recordaba a los comodines de otros juegos.
- **El Jacinto es morado,** no azul, para alejar la paleta de la del juego de mesa original.
- **Cuatro clases, cuatro siluetas:** casa (Planta), piedra tallada (Piedra), dos hojas de vidrio (Vidrio) y globo de diálogo (Treta).

![Mesas](img/techo-mesas.png)

| Uso | Día | Noche |
|---|---|---|
| Cielo | `#F3AE8E` | `#33204A` |
| Tierra | `#3A2136` | `#160D1C` |
| Vidrio | `#EAF8F1` | `#FFE9B0`, encendido |
| Canto del vidrio | `#4FB79E` | `#4FB79E` |
| Tinta | `#22162B` | `#22162B`, con filo claro donde toca el cielo |
| Papel | `#FFF8EF` | `#FFF8EF` |

Plantas: Jacinto `#5B43BF`, Tulipán `#CC2B36`, Nopal `#1F8048`, Girasol `#F6BE22`. Piedra de Injerto `#DCCDBC`.

| Par | Contraste |
|---|---|
| Tinta sobre cielo / papel sobre cielo de noche | 9.24 / 13.78 |
| Papel sobre tierra, día / noche | 13.73 / 17.98 |
| Tinta sobre vidrio, día / noche | 15.76 / 14.40 |
| Papel sobre Jacinto, Tulipán y Nopal | 6.64, 5.02 y 4.70 |
| Tinta sobre Girasol y piedra de Injerto | 10.11 y 11.09 |
| Jacinto, Tulipán y Nopal sobre vidrio | 6.40, 4.84 y 4.53 |
| Girasol sobre vidrio; canto sobre vidrio y cielo | 1.56; 2.23 y 1.31 |

La última fila no alcanza 3:1. Por eso el girasol y todos los cantos llevan contorno de tinta: la forma nunca depende de ese color.

**Letra:** **Jost**, en dos pesos y con licencia libre (OFL). Los archivos están en `assets/fonts/` y el prototipo ya los usa. En la app se cargan aparte, como Archivo Narrow.

## Palabras

- **Título:** «Techo de Vidrio». **Entrada:** «Todos tienen techo de vidrio. Todos tienen piedras.»
- **Verbos:** plantar, romper el techo, reponerlo, poner doble vidrio, tronarlo, poner herrería, acabar con la planta.

| Operación | Nombre | Qué hace |
|---|---|---|
| Trasplante | Trueque | Cambia una planta entre dos jugadores |
| Robo | De raíz | Te llevas una planta |
| Contagio | Rebote | Tus piedras rebotan en techos ajenos |
| Apagón | Helada | Los demás pierden sus cartas y un turno |
| Migración | Cambiazo | Cambias tu lote completo por otro |

«Treta» sustituye a «Maña», que en el norte del país puede aludir al crimen organizado.

## Sonido

Calculado, apagado al abrir, con el interruptor de siempre: tomar y soltar carta, lanzamiento, vidrio que truena, vidrio que se coloca, herrería, planta que brota, cuenta ascendente, helada, tu turno, victoria y derrota. Falta oírlo en bocinas reales.

## Accesibilidad

- **Movimiento reducido:** nada vuela, tiembla ni se mece. La carta rival aparece en su lote y el resultado queda al menos 1.2 s si te toca.
- **Lector de pantalla:** cada jugada se dice al momento, y al llegar tu turno, cuántas piedras te tocaron y los techos que te quedan. «Lleva 3 de 4» está en el nombre de cada lote. Cada blanco dice su resultado: «Jacinto con doble vidrio, de Risco: truena el doble vidrio».
- **Teclado:** elegir carta lleva el foco al primer blanco; flechas entre blancos; Escape regresa a la carta; al volver tu turno, el foco vuelve a la mano.
- **Foco:** aro doble, papel y tinta.
- **Blancos pequeños:** con cinco rivales y cinco plantas las casas miden 36 px de ancho en pantallas de 375 px, 34 en 360 y 30 en 320, y al menos 44 de alto. Lo compensa que tocar una planta que no sirve no juega y dice por qué.

## Pantallas

Hasta tres rivales, un lote por fila si cabe; con más, dos columnas. En horizontal, rivales a la izquierda y tú a la derecha. Con la app, además: texto al 200 %, ventanas muy pequeñas con desplazamiento y letra de carta de 12 px como mínimo. El prototipo no resuelve esos tres casos.

En cartas chicas (360 px o menos, y horizontal) se quita el rótulo de la clase: queda la silueta, y el lector de pantalla sí la dice.

## Base técnica

- **Motor de movimiento propio, sin dependencias:** unos cientos de líneas en `src/ui/feel/`, con un solo reloj. Hace falta para pausar el golpe, adelantar y pausar la partida; `Animated` no tiene un reloj común. Escribe sobre `Animated.Value`, y solo mueve, gira, escala y cambia opacidad.
- **Alternativa:** Reanimated y Gesture Handler. Mejor si las apps nativas pasan a ser prioridad; hoy son dos dependencias más para una versión web.
- **Turnos:** `useGame.ts` sigue siendo el dueño del estado y ya tiene `showing → leaving → arriving → reading → settled` y una pausa aparte (etapa 1).
- **Las reglas y los rivales no cambian.** La partida guardada gana un campo opcional: qué descartes no se enseñaron. En una partida anterior al cambio, todo el descarte cuenta como no visto hasta que se baraje.
- **Riesgo por medir en la etapa 1:** 30 cuerpos en un teléfono Android modesto. Si no mantiene 60 cuadros, se quitan primero los trozos de vidrio y el balanceo.

## Etapas

1. **Ritmo y mano viva en los tres temas actuales:** la carta rival se ve, pausas nuevas, arrastrar, jugar al tocar el blanco, Adelantar, la pausa ajustable y la cuenta de cartas, con el nombre que le dé cada tema. Se detiene para que lo pruebes.
2. **Techo, aspecto:** mesa, cartas, inicio y ayuda.
3. **Techo, movimiento, voces y sonido.**
4. **Cierre:** accesibilidad, tamaños y publicación, solo con tu autorización.

La etapa 1 va primero porque es la queja original y mejora lo que ya está publicado.

## Qué se revisó del prototipo

Seis revisiones independientes, en dos vueltas: errores, ritmo, acceso e identidad; después, robustez y lectura. Los fallos graves encontrados se corrigieron y se repitieron las mismas escenas. Los que más enseñan para programar la app:

- Una carta con identificador 0 no se podía jugar.
- Una helada con una carta en el dedo trababa la partida.
- El imán atacaba a la planta vecina.
- Con movimiento reducido, una planta robada quedaba encimada con otra.
- Girar con el menú abierto dejaba la mano fuera de la pantalla.
- El Trueque decía que te dieron una planta distinta de la que llegó.

Cada uno será una prueba automática en la app.

**Sin probar:** teléfonos reales, Safari, Firefox, lectores de pantalla, sonido en bocinas, vibración y personas. Todo fue en Chrome, con toques simulados.

## Cómo saber si funciona

- Sin pausa, la espera mediana entre turnos es de 1.6 s o menos con un rival y 4.2 s o menos con cinco.
- La cuenta de cartas da lo mismo si se reparte de otro modo todo lo oculto. Será una prueba automática.
- Cinco personas juegan sin ayuda. Cuatro dicen quién las atacó y con qué, sin abrir «Qué pasó».
- Cuatro prefieren el ritmo nuevo al actual, probando ambos en orden alternado.
- Ningún toque juega contra una planta que la persona no eligió.

## Riesgos

- **Reglas:** el tema es original en nombre, dibujo, personajes y sonido, pero las reglas y las cantidades de cartas siguen siendo las del juego actual, inspiradas en un juego de mesa comercial. El consejo legal pendiente aplica igual aquí, sobre todo antes de cobrar.
- **Cansancio:** lo que divierte en la primera partida puede estorbar en la décima. Por eso existen la pausa ajustable y Adelantar, y las frases son escasas.
- **Cinco rivales en 320 px:** se juega, pero apretado.

## Decidido

- La pausa por defecto es de 1.25 s, también con cinco rivales.
- Los descartes rivales siguen ocultos.
- El movimiento se siente bien como está.
- La pausa entre turnos se ajusta a mano y es más lenta por defecto.
- Jost es la letra del tema.
- Se pueden contar cartas, solo con información pública.
