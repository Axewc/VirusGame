# Andén: identidad del juego y base para más mundos

**Propósito:** que el juego se reconozca sin leer su nombre y que cada jugada se sienta. Andén es el tema principal; Sello y Vidrio llegarán después sobre la misma base.

**Mundo:** el muro de enfrente de un andén subterráneo hacia 1970. Cada sistema es una franja pintada; un solo tren marca el turno y recorre la línea de quien gana.

**No incluye:** cambios de reglas, bots nuevos, multijugador, Liquid Glass, Sello ni Vidrio (etapas propias).

**Supuestos por confirmar:** personas que juegan en el teléfono, partidas cortas, sin conocer VIRUS!. Debe sentirse tenso, claro y con humor seco.

![Piloto](img/anden-piloto.png)

*Boceto con pictogramas provisionales y letra del sistema. Las mesas son posibles con la baraja real de 68 cartas.*

## Enfoques

1. **Cada tema aporta sus piezas (elegido).** Una mesa común decide qué se puede tocar; cada tema dibuja módulos, cartas, centro y final.
2. Ampliar el tema actual con más colores y medidas. Más barato, pero todos los temas terminarían iguales: es la causa del problema.
3. Una pantalla completa por tema. Libertad total, pero triplica accesibilidad, tamaños y errores.

## Principios para decir que no

1. **Si no cuenta una regla, no entra.** Cortina = no cuenta; barra = una defensa; tren = turno o victoria.
2. **El naranja es del tren y del botón principal.** De nada más.
3. **La jugada antes que el resultado.** Nada cambia en la mesa sin que se vea quién lo hizo y a qué.
4. **El dibujo debe funcionar en gris y a 20 px,** su tamaño real más pequeño, sano e infectado. Si no, se redibuja.
5. **Inspirado en, nunca copiado de.** Sin nombres, letra ni pictogramas oficiales del Metro. El tren naranja y los cuadros con pictograma se le parecen; por eso la etapa 1 trae también una variante de tren con otro color y otra silueta. En pantalla y en tiendas no aparecen «Metro», «andén» ni «estación».

## Sistema visual

### Color

| Uso | Claro | Oscuro |
|---|---|---|
| Muro (fondo) | `#CDD2CF` | `#24282A` |
| Texto y filetes | `#1A1C1D` | `#F3F5F3` |
| Texto secundario | `#4A5052` | `#A9B1B0` |
| Tinta fija: pictogramas oscuros, placas, texto sobre naranja | `#1A1C1D` | `#1A1C1D` |
| Placa clara | `#F3F5F3` | `#F3F5F3` |
| Foso, con filete del color del texto secundario | `#121415` | `#121415` |
| Tren y botón principal | `#E85D1A` | `#E85D1A` |

Módulos, iguales en ambos modos: Nube `#1F5FA8`, Procesador `#B3262E`, Disco `#1E7348`, con dibujo claro; Energía `#F2B81F`, con dibujo en tinta fija. Comodín: cuatro tiras horizontales con esos colores y un disco de tinta fija.

Toda franja y toda carta llevan filete de 2 px del color del texto. En claro lo necesita el amarillo; en oscuro, los otros tres colores y las placas de tinta.

### Letra

Archivo (licencia OFL) en tres archivos estáticos, cada uno como familia propia: SemiExpanded ExtraBold para títulos y nombres de jugador, SemiBold para cartas, avisos y botones, Regular para la ayuda. Se cargan con `expo-font`, dependencia nueva; si fallan o tardan más de un segundo, se usa la letra del sistema. Los tamaños siguen en `rem`. Órganos conserva la letra del sistema.

### Pictogramas

Once dibujos originales: cinco módulos, malware (rata, con el módulo calado) y cinco operaciones. Silueta llena, retícula de 48, base plana, cortes rectos y hueco mínimo de 5 unidades. La defensa es el módulo con una barra que cruza la carta.

Azul, rojo y verde son casi el mismo gris: cada módulo se distingue por su silueta. Las barras horizontales se reservan para la defensa y el tren para el turno. Por eso Disco es un disco con centro calado y Apagón, un enchufe desconectado.

### Estados

| Estado | Dibujo |
|---|---|
| Vacío | Placa clara con línea discontinua |
| Sano | Color pleno |
| Protegido | Una barra abajo |
| Inmune | Dos barras, arriba y abajo |
| Infectado | Cortina clara con lamas a los lados. Pictograma del color del módulo (Energía, en tinta). Tira inferior del color del malware, que decide a quién puede pasar con Contagio |
| Se puede elegir | Marco doble por fuera, encima de los vecinos: 2 px de placa y 3 px de tinta fija; en oscuro, al revés |
| Ya elegido | El mismo marco y un disco con palomita |
| Se puede elegir un jugador | El marco rodea su nombre y toda su línea |
| No se puede elegir | 75 % de opacidad, con barras y cortinas legibles |
| Cambió desde tu última jugada | Muesca clara con borde de tinta, arriba a la derecha, 10 px o más |
| A un módulo de ganar | El contador 3/4 se invierte |

Las barras miden el 13 % del alto, con un mínimo de 5 px. Entre filas quedan 10 px para que los marcos no se toquen.

### Cartas

| Clase | Placa |
|---|---|
| Módulo | Toda del color |
| Malware | Tinta, con la franja del color |
| Defensa | Clara, con la franja del color y la barra |
| Operación | Tinta, con la franja clara |

Tipo y nombre van dentro; la placa crece con el texto y nunca lo corta. Si un nombre no cabe (320 px o texto grande), la mano pasa a una lista de tres filas. Una carta que no se puede jugar baja 8 px y su franja queda al 75 %. Se puede tocar: dice por qué no sirve y permite descartarla.

### Movimiento

| Jugada | Qué se ve | Duración |
|---|---|---|
| Infectar | Baja la cortina y se detiene en seco | 300 ms |
| Curar | Sube la cortina | 260 ms |
| Proteger o inmunizar | Entra una barra desde la izquierda, abajo o arriba | 200 ms |
| Desproteger | La barra sale hacia la derecha | 200 ms |
| Destruir | La cortina llega abajo y el tramo cae | 380 ms |
| Instalar | El color entra en el tramo desde la izquierda | 240 ms |
| Robo, Trasplante, Migración | Los tramos salen de su franja y después entran en la otra; no cruzan la mesa | 210 + 210 ms |
| Contagio | Cada cortina sube en una línea y baja en la otra, con 120 ms entre ellas | 300 ms por par |
| Apagón | Las ventanas del tren se apagan | 400 ms |
| Descartar | Tus cartas salen de la mano; en un rival, solo el aviso | 200 ms |
| Perder el turno | Solo el aviso. Los seguidos se juntan: «Kernel y Pixel perdieron el turno» | Una sola pausa |
| Victoria o derrota | El tren recorre la línea ganadora | 1600 ms, se salta con un toque |

Terminado el movimiento, hay una pausa para leer cada jugada rival: 1200 ms, o 900 ms con tres rivales o más. Hoy son 1150 y 850 ms en total. Un toque la salta. Con «reducir movimiento» el cambio aparece de golpe, la pausa sube a 1500 y 1200 ms, y al final el tren aparece ya detenido en la línea ganadora.

Con lector de pantalla en iOS y Android, el siguiente rival espera a que termine el anuncio, con un máximo de 5 s. En la web no se puede detectar: se usa el tiempo normal y una región que anuncia en orden.

### Sonido y vibración

Cinco sonidos secos y cortos: cortina, barra, caída, aviso de turno y tren. Apagados al inicio, con un interruptor en la ayuda; nunca son la única señal. Vibración, donde exista, al recibir un ataque y al terminar.

### Textos

- El tren lleva dos renglones: de quién es el turno y la última jugada, o qué elegir. Tocarlo en tu turno muestra la última jugada de cada rival.
- Si queda una sola jugada posible, el botón nombra su efecto real: «Infectar», «Desproteger», «Destruir», «Curar», «Robar». Con varios objetivos no hay botón: se toca el módulo, y su etiqueta accesible dice el efecto.
- Frases con artículo: «Infectaste la Nube de Kernel».
- En la derrota, lo que faltó de verdad: «Te faltó curar tu Nube», «Te faltó un módulo» o «Te faltaron 2 módulos sanos».

## Pantallas

- **Hasta dos rivales:** nombre arriba y franja de borde a borde.
- **Tres o más, o poca altura:** medidas compactas. Nombre a la izquierda en 76 px, tramos de 44 px de alto y tu línea con el mismo esquema.
- **Horizontal:** medidas compactas; rivales a la izquierda; tren, tu línea y mano a la derecha.
- **Si aún no cabe:** el tren pasa a estar pegado a la mano, para que su letrero no se pierda, y se desplazan todas las líneas, nunca solo las rivales. Con texto muy grande se desplaza todo. Al elegir carta se mueve hasta el primer objetivo. Se decide con la altura útil real, sin las áreas seguras.
- **Final:** la línea ganadora pasa de una vez a su tamaño grande, sin juntas. Un quinto módulo infectado se dibuja aparte y el tren no lo recorre; si está sano, recorre los cinco. El contador nunca pasa de 4/4.

Se revisa siempre con cinco rivales, carta elegida y botones visibles en 375×812, 360×640, 320×568 y 812×375.

## Base técnica

- **Registro de jugada.** Función pura que recibe la acción, el antes y el después, y devuelve quién jugó, qué carta y qué efectos tuvo, con módulo, origen y destino. La acción es necesaria: al rebarajar, el antes y el después no bastan para saber qué se jugó. El motor no cambia.
- **Ritmo.** El estado real se guarda de inmediato y nunca va más de una jugada por delante de lo visible. Mientras lo visible no lo alcance, la mano y los objetivos no responden. Contador, turno, etiquetas, foco y final siguen lo visible. El toque que salta una pausa no juega nada.
- **Interrupciones.** Salir o empezar otra partida cancela movimiento, pausa y sonido. Al continuar una partida se muestra el estado real, sin repetir la última jugada. Con la ayuda abierta no empieza otra jugada.
- **Piezas por tema.** Módulo, carta, asiento, centro, final, marcas de estado, letra, colores, esquinas y duraciones. Inicio y ayuda usan las mismas piezas. Qué se puede tocar, el foco, las etiquetas y los anuncios quedan en la mesa común.
- **Órganos conserva su aspecto,** sin centro y con una nota por jugador. Así la base nace probada con dos temas.
- **Partidas guardadas.** El tema mantiene su nombre visible, «Sistemas», y su clave. Los módulos que cambiaron se guardan como dato opcional: las partidas actuales se abren sin migrar.
- **Límite en web.** Solo se animan posición, escala y opacidad; los cambios de alto o de número de tramos son instantáneos.

## Tabla de cambios

| Problema | Cambio exacto | Impacto | Esfuerzo | Prioridad |
|---|---|---|---|---|
| Parece una pantalla de ajustes | Quitar tarjetas; franjas de borde a borde con filete | Alto | Medio | 1 |
| Símbolos de catálogo | Once pictogramas propios | Alto | Alto | 1 |
| Todas las cartas iguales | Cuatro placas según la clase | Alto | Medio | 1 |
| Letra del sistema | Archivo en tres cortes | Medio | Bajo | 1 |
| Centro vacío y turno poco visible | Foso con el tren y sus dos renglones | Alto | Medio | 1 |
| Ataque y defensa se sienten igual | Cortina y barras con su movimiento | Alto | Alto | 2 |
| Los rivales juegan sin tiempo para leer | Pausa después de la jugada; espera con la ayuda abierta | Alto | Medio | 2 |
| Destruir no se ve | El tramo cae | Medio | Medio | 2 |
| Victoria igual a derrota | El tren recorre la línea ganadora; texto propio | Alto | Medio | 2 |
| No se sabe por qué una carta no sirve | Un solo motivo por carta: color repetido, nada de ese color, todos inmunes, nada que contagiar o nada que cambiar. El motor valida jugadas, no cartas, así que hace falta una función propia | Alto | Medio | 3 |
| Nadie ve venir la derrota | Contador 3/4 invertido | Medio | Bajo | 3 |
| Frases con errores | Artículo y número en cada nombre | Medio | Bajo | 3 |
| Silencio | Cinco sonidos opcionales | Medio | Medio | 4 |
| Icono sin identidad | Un tramo con cortina a medio bajar | Medio | Bajo | 4 |

**Los tres que dan más identidad con menos trabajo:** franjas en lugar de tarjetas, cartas con placa y letra propia, y el tren como aviso de turno.

## Etapas

1. **Aspecto.** Primero se separan las piezas por tema, con Órganos igual que hoy, comprobado con capturas de antes y después. Luego franjas, cartas, pictogramas, letra y tren quieto en mesa, inicio y ayuda; claro y oscuro, horizontal, texto grande, foco y lector de pantalla. Se juega completo, con el ritmo actual. **Se detiene aquí para tu visto bueno:** si en captura, en gris y en miniatura no parece otro juego, no se sigue.
2. **Jugadas.** Registro, ritmo, cortina, barras, caída, traslados, muesca de cambio y últimas jugadas.
3. **Final y claridad.** Tren de victoria y derrota, motivos, aviso 3/4, botones con efecto y textos.
4. **Cierre.** Sonido e interruptor, icono, repaso de accesibilidad con movimiento y prueba con cinco personas.
5. **Publicación**, solo con tu autorización.
6. **Sello**, con su propio diseño.
7. **Vidrio**, cuando su «inmune» y su plaga se lean a 20 px.

**Ajustes al construir la etapa 1:** la lista de últimas jugadas se adelantó desde la etapa 2, porque las franjas ya no muestran la nota de cada rival. Un malware de otro color lleva además su pictograma, porque el color solo no basta. La variante del tren se genera con `EXPO_PUBLIC_TRAIN=b`.

**Ajustes al construir la etapa 2:**

- Cada jugada dura al menos 300 ms aunque se toque, para que un doble toque no se coma la siguiente.
- En una jugada, la mesa salta a la línea afectada antes de que empiece el movimiento, y solo si no estaba a la vista. Con texto muy grande, el letrero queda fijo abajo mientras se muestra una jugada.
- La ayuda detiene a los rivales; al cerrarla esperan 600 ms.
- Con lector de pantalla en iOS y Android la pausa es fija, de 3,5 s, en vez de esperar a que termine el anuncio.
- La cortina de un módulo destruido no vuelve a bajar: ya estaba abajo, y solo cae el tramo.

**Ajustes al construir la etapa 3:**

- El tren deja el foso y corre debajo de la línea ganadora, no encima, para no tapar los módulos. Cada tramo se enciende cuando pasa.
- En horizontal, la línea del rival que ganó sube al primer lugar.
- El final espera a que se cierre la ayuda. Un segundo toque seguido no se salta el tren.
- En Contagio se toca primero el módulo infectado y luego quién lo recibe, y se respeta esa pareja.
- Dos botones llevan un texto más corto que su efecto, porque comparten fila: «Cambiar» en Migración y «Vaciar manos» en Apagón. El letrero dice la frase completa.
- Los estados concuerdan con cada nombre: «Nube, infectada».

**Ajustes al construir la etapa 4:**

- Los sonidos se generan con código y suenan con Web Audio: no hay biblioteca nueva ni archivos que descargar. Por ahora solo en la web; en iOS y Android el interruptor no aparece.
- Se oye lo que cambia la suerte de un módulo. Instalar, mover y descartar no suenan. En Órganos, que no tiene tren, el final usa el aviso de turno; también con «reducir movimiento».
- El sonido no interrumpe la música de la persona y respeta el modo silencio del iPhone, donde Safari lo permite.
- El iPhone no vibra: no ofrece una vibración corta en la web.
- El icono usa Energía: es el único que se lee a 16 px. En círculo, los de Disco y Procesador parecían una bola de dos colores.
- En ventanas anchas, los botones del final van al lado del resultado para no cortar tu línea.
- La prueba con cinco personas está lista en `docs/pruebas/cinco-personas.md`. Falta hacerla.

## Pruebas con personas

**En la etapa 1:** se enseña la captura, sin nombre ni explicación, a cinco personas de la Ciudad de México y se pregunta solo «¿Qué es esto?». Si dos o más responden «el Metro», se usa la variante de tren antes de animar nada.

**En la etapa 4:** cinco personas que no conozcan el juego, una por una, en su teléfono. Al menos una no distingue bien rojo y verde, y una usa texto grande.

| Se muestra | Se pregunta | Funcionó si |
|---|---|---|
| Captura con cinco rivales, turno de un rival y un solo líder, 3 segundos | ¿A quién le toca? ¿Quién está más cerca de ganar? | 4 de 5 aciertan ambas |
| Una línea con los cuatro estados, al tamaño de un rival | ¿Cuál no cuenta? ¿Cuál está más segura? | 4 de 5 aciertan ambas |
| Las cinco operaciones | ¿Qué crees que hace cada una? | 3 de 5 aciertan en cada una; si no, se redibuja o explica |
| Una partida, detenida tras tres jugadas rivales | ¿Quién jugó, qué hizo y a quién? | 4 de 5 aciertan dos de tres |
| El final de la partida | Descríbela con tres palabras | 3 de 5 dicen algo cercano a tenso, claro o gracioso |
| Al día siguiente, cinco miniaturas de juegos sin nombre | ¿Cuál jugaste ayer? ¿Cómo lo supiste? | Los 5 lo reconocen y 3 nombran un rasgo propio |

## Riesgos

- **VIRUS!:** la baraja coincide con la del juego comercial, según un resumen de sus reglas, y Órganos es el tema más cercano. Hace falta consejo legal antes de llegar a tiendas.
- **Metro:** no se encontraron las condiciones de uso de su identidad. Cada pictograma se compara con los oficiales antes de publicar.
- **Pictogramas:** son la mitad del resultado y lo más difícil de juzgar sin personas.
- **Rendimiento:** se mide en un Android modesto y en un iPhone.
- **Sonido:** falta oírlo en un iPhone y en un Android reales.
- **Letra:** el ancho real de Archivo no se ha medido en las cartas.

## Por decidir

- Si Órganos sigue visible en el inicio al publicar. Hasta entonces no se toca.
- Si «Cyber Systems» se queda: promete un mundo distinto al que se ve.
