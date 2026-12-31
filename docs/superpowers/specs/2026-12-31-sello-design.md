# Sello: el taller de reparación

**Estado:** terminado. Aspecto aprobado el 31 de diciembre de 2026; movimiento y sonido programados después.

**Propósito:** un segundo mundo que se juegue con las mismas reglas y no parezca Andén con otra ropa. También comprueba que la base admite temas de verdad distintos.

**Mundo:** el mostrador de un taller de electrónica, años 90. Cada jugador tiene una orden de reparación con cuatro piezas. Los rivales te meten bichos; tú pones sellos de garantía. Gana quien entrega su orden primero.

**Tono:** humor seco de letrero de taller. Sin nostalgia decorativa: ni texturas, ni manchas, ni marcas reales.

**No incluye:** cambios de reglas, Vidrio, sonido en apps nativas ni publicación. Todo es original: nombres, dibujos, colores y textos.

![Mesas](img/sello-mesas.png)

*Muestra dibujada, no el juego. La letra es Arial Narrow, provisional.*

## Enfoques

1. **Mesa propia con órdenes de papel (propuesto).** Otra distribución, otras cartas y otro final, sobre las mismas reglas y objetivos. Cuesta más, pero es lo que distingue un mundo de una capa de color.
2. Reutilizar la mesa de Andén con dibujos nuevos. Más barato; repite el fallo que señaló la auditoría.
3. Un cuaderno de garantía con una página por jugador. Muy distinto, pero esconde a los rivales, y verlos es necesario para jugar.

## Qué cambia respecto a Andén

| | Andén | Sello |
|---|---|---|
| Línea de cada jugador | Franja pintada de borde a borde | Papel con talón a la izquierda |
| Módulo | Todo el tramo de color, dibujo claro | Papel claro, objeto de color con contorno |
| Turno | El tren, en el centro | El talón se desprende y se invierte; un letrero en el mostrador lo dice |
| Infectado | Baja una cortina clara | La casilla se funde a negro, con un bicho |
| Protegido | Barras horizontales | Sellos rosas en las esquinas |
| Cartas | Placas iguales con franja | Cuatro siluetas |
| Final | El tren recorre la línea | Cae un sello de «ENTREGADO» |

## Principios

1. **El rosa es garantía.** Solo está en los sellos, sus cartas y el sello final. El botón principal es papel con tinta.
2. **Negro es que no cuenta.** Una pieza infestada invierte su casilla. Se ve en gris y a 20 px.
3. **Lo que se rompe deja marca.** Si un rival rompe tu sello, sus dos puntas quedan en gris, nunca en rosa, hasta tu siguiente jugada.
4. **El bicho es un escarabajo geométrico,** no una cucaracha realista: debe dar risa, no asco.

## Color

| Uso | Claro | Oscuro |
|---|---|---|
| Tapete (fondo) | `#1D4B45` | `#0E2421` |
| Mostrador | `#12322E` | `#081614` |
| Papel | `#F7F8F3` | `#DDDFD7` |
| Texto sobre fondo | `#F7F8F3` | `#F7F8F3` |
| Texto secundario sobre fondo | `#B9CFCA` | `#9DB3AE` |
| Tinta: contornos, texto sobre papel, casilla infestada | `#1B1D22` | `#1B1D22` |
| Sello | `#FF5C9E` | `#FF5C9E` |
| Papel apagado, al elegir objetivo | `#C4D0CA` | `#A9B3AD` |

Piezas: azul `#2C6BD1`, rojo `#D2362A`, verde `#23894A`, amarillo `#F4B91E`. Siempre con contorno: tinta sobre papel, papel sobre negro.

Contraste medido: texto sobre fondo 9,2 y 15,2; secundario 6,0 o más; tinta sobre papel 15,8 y 12,5; tinta sobre rosa 5,8. El rosa sobre papel da 2,7 y el amarillo 1,7: por eso ambos dependen del contorno y nunca van sin él. En oscuro bajan a 2,2 y 1,3.

**Fondo oscuro también en modo claro.** En la paleta común, `background` es el tapete, `surface` el mostrador, `text` y `chosen` el papel, `muted`, `track` y `edge` el texto secundario, `accent` el papel y `onAccent` la tinta. Los iconos de la barra de estado son siempre claros.

**Foco del teclado.** El anillo azul actual da 1,4 sobre el tapete: casi no se ve. Sello usa un anillo doble, papel y tinta, que contrasta con todos sus fondos.

## Piezas

![Piezas](img/sello-piezas.png)

| Color | Pieza | Silueta |
|---|---|---|
| Azul | Pantalla | Ancha, con pie |
| Rojo | Batería | Alta, con borne |
| Verde | Ventilador | Tres aspas |
| Amarillo | Bocina | Cono con ondas |
| Comodín | Genérica | Cuadro de cuatro colores con tornillo |

| Estado | Dibujo |
|---|---|
| Vacío | Papel con recuadro discontinuo |
| Sana | Papel con la pieza |
| Sellada | Un sello, abajo a la izquierda |
| Garantizada (inmune) | Dos sellos, en esquinas opuestas |
| Infestada | Casilla negra con filete claro por dentro, pieza más pequeña y bicho abajo a la derecha |
| Infestada por una plaga de otro color | Además, una etiqueta con la silueta de ese color, abajo a la izquierda. Decide a quién puede pasar, y el color solo no basta |
| Se puede elegir | Marco doble por fuera de la casilla, tinta y papel, sobre las vecinas. No tapa los sellos |
| Ya elegida | El mismo marco con una palomita |
| Se puede elegir una orden completa | El marco rodea el talón y toda la orden |
| No se puede elegir | El papel se apaga y el dibujo baja al 50 %; los sellos no. Los huecos vacíos se apagan igual |
| Cambió desde tu última jugada | Esquina superior izquierda doblada: ahí no hay sellos ni bichos |
| Un rival rompió tu sello | Sus dos puntas en gris. Desaparecen si la pieza se sella, se infesta o se destruye, o tras tu siguiente jugada. La etiqueta hablada dice «sello roto» |
| A una pieza de ganar | El contador 3/4 se invierte |

![Casos](img/sello-casos.png)

## Cartas

| Clase | Nombre | Silueta |
|---|---|---|
| Módulo | Pieza | Papel recto |
| Malware | Plaga | Negra, rasgada por abajo |
| Defensa | Sello | Rosa, con los lados dentados |
| Operación | Servicio | Etiqueta con ojal y esquinas cortadas |

La clase se reconoce por la silueta antes de leerla. Tipo y nombre siempre visibles y sin apagar.

- **Sin jugada posible:** solo se apaga el dibujo y la carta baja 7 px. Se puede tocar: dice por qué y permite descartarla.
- **Elegida:** marco doble y sube 8 px. Las demás cartas no cambian: siguen siendo jugables.
- **Turno de un rival:** se apagan los tres dibujos.
- **En filas** (320 px o texto grande): la silueta queda en los 44 px de la izquierda; nombre y tipo, a su lado.

## Palabras

- **Tema:** «Taller». **Título:** «Garantía Anulada». **Entrada:** «Entrega tu orden con cuatro piezas que funcionen antes de que te las infesten».
- **Rivales:** Tuerca, Fusible, Chispa, Resorte y Bujía.
- **Verbos:** montar, sellar, garantizar, romper el sello, infestar, reparar y destruir.
- **Final:** «¡Orden entregada!» o «Fusible entregó su orden», con lo que te faltó.

| Operación | Nombre | Qué hace | Dibujo |
|---|---|---|---|
| Trasplante | Cambio | Intercambia una pieza entre dos jugadores | Dos piezas distintas con flechas |
| Robo | Embargo | Quédate con una pieza rival | Unas tenazas que levantan una pieza |
| Contagio | Mudanza | Tus plagas se mudan a piezas rivales | El bicho con una flecha |
| Apagón | Cerrado | Los rivales pierden su mano y un turno | Letrero sobre tres cartas tachadas |
| Migración | Traspapeleo | Cambia tu orden completa por la de un rival | Dos órdenes completas con flechas |

## Letra

Una letra estrecha, de formulario: Archivo Narrow en negrita (licencia OFL), un archivo nuevo, para títulos, nombres y botones. Los textos corridos usan la Archivo Regular que ya está. Se carga aparte: si falla, Sistemas no pierde la suya. Los anchos se miden con la letra real antes de cerrar la mesa; «Traspapeleo» es el nombre más justo. El archivo ya está en `assets/fonts`, con su licencia; «Traspapeleo» cabe desde 360 px.

## Pantallas

- **El talón va siempre a la izquierda,** con nombre y contador. No hay dos esquemas según el número de rivales: solo cambia el alto.
- **El letrero va unido a la mano,** en el borde del mostrador. En tu turno se toca para ver la última jugada de cada rival, y la lista se abre hacia arriba. Cuando también la mano se desplaza (horizontal y texto muy grande), el letrero queda fijo abajo mientras eliges objetivo.
- **Inicio con tres temas:** uno por fila, con su muestra a la izquierda. En una sola hilera no caben en ningún teléfono. Este cambio se ve en los tres temas.
- Con texto grande, el talón pasa arriba de la orden.
- Una quinta pieza estrecha las casillas; la orden no crece.
- **Final:** el sello cae sobre el borde inferior de la orden ganadora, sin tapar las piezas.

Se revisa en los mismos tamaños que Andén, con cinco rivales y carta elegida.

## Movimiento

| Jugada | Qué se ve | Duración |
|---|---|---|
| Montar | La pieza cae en su casilla | 200 ms |
| Infestar | El bicho entra desde el borde y la casilla se funde a negro de golpe | 300 ms |
| Reparar | El negro se retira y el bicho sale | 260 ms |
| Sellar o garantizar | El sello se estampa en su esquina | 180 ms |
| Romper el sello | Se parte en dos; una mitad cae y la otra queda como resto | 260 ms |
| Destruir | La casilla se arranca del papel y cae | 380 ms |
| Cambio, Embargo, Traspapeleo | Las piezas salen de una orden y entran en la otra | 210 + 210 ms |
| Mudanza | Cada bicho sale de una casilla y entra en la otra | 300 ms por par |
| Cerrado | El letrero se voltea a «Cerrado» | 400 ms |
| Victoria o derrota | Cae el sello de «ENTREGADO», una vez, sin rebote | 700 ms |

Mismas pausas de lectura que Andén. Con «reducir movimiento», los cambios aparecen de golpe. Solo se animan posición, escala y opacidad.

## Sonido

Cinco sonidos propios, con el mismo interruptor.

| Sonido | Cuándo |
|---|---|
| Patitas | Infestar y Mudanza |
| Sello | Sellar, garantizar y reparar |
| Rasgado | Romper el sello y destruir |
| Timbre de mostrador | Tu turno y Cerrado |
| Sello final | Fin de la partida |

Montar, mover y descartar no suenan, igual que en Andén.

## Qué cambia en el código común

- **Tema nuevo:** `SkinId` gana `workshop`. Paleta, botones y ancho del encabezado añaden su entrada. La letra no: `useType` y la espera de `App.tsx` solo conocen «Sistemas o no», y pasan a una tabla por tema.
- **Textos:** es el cambio más grande. «Pieza» es el primer nombre femenino, y hoy saldría «Te faltó un pieza» y «3 de 4 piezas sanos». Cada tema aporta el género de su módulo y todos sus verbos, motivos, faltantes y frase de final. Sistemas y Órganos conservan cada palabra, comprobado con sus pruebas actuales.
- **Letrero:** sus frases por paso son propias; las de Andén viven en su carpeta.
- **Resto del sello:** `changed` guarda qué cambió, no cómo. Se añade una lista opcional de sellos rotos por rivales, que llega a la mesa. Las partidas guardadas se abren igual.
- **Sonidos:** los de cada efecto, el de turno y el final pasan a las piezas del tema. El interruptor prueba con el timbre del tema elegido.
- **Barra de estado y foco:** los decide el tema (`App.tsx` y `public/index.html`).
- **Selector del inicio:** filas en lugar de una hilera.
- **Contraste forzado:** órdenes, cartas, letrero y sello final conservan sus colores.
- Lo que Andén y Sello compartan de verdad (tamaño real, desplazamiento hasta el objetivo, final que espera) se saca a un módulo común, comprobado con capturas de antes y después.

## Etapas de Sello

1. **Aspecto:** tema elegible, mesa, cartas, inicio y ayuda, sin movimiento. Se detiene para tu visto bueno.
2. **Jugadas y final:** movimiento, resto del sello y sello final.
3. **Cierre:** sonido, accesibilidad y capturas en todos los tamaños.

Publicarlo se decide aparte.

### Ajustes al programar la etapa 1

- **Sello final:** «ENTREGADO» ya aparece, quieto. En órdenes bajas casi no se monta sobre el papel, para no tapar las piezas. Cae desde un 150 % de su tamaño, no más, para no cortarse contra el borde de la pantalla.
- **Frases de Traspapeleo:** la carta conserva el nombre, pero la jugada se cuenta como «Fusible cambió su orden contigo». «Traspapelar» no expresa un intercambio.
- **Letrero final:** además de lo que te faltó, dice la última jugada. En horizontal con texto muy grande se omite.
- **Lista de jugadas:** tiene un alto máximo y se desplaza por dentro.
- **Foco:** el anillo es discontinuo, para no confundirlo con el marco de «elegida», y va por fuera de ese marco.
- **Botón principal:** lleva un borde del mismo color, visible solo con contraste forzado. También mejora Órganos.
- **Sin extraer todavía:** Andén y Sello repiten la medida de la mesa y el desplazamiento hasta el objetivo. Lo que sí comparten ya es el ritmo de las jugadas (`src/ui/timing.ts`).

## Cómo saber si funciona

- En miniatura y sin nombre, nadie lo confunde con Andén.
- Cuatro de cinco personas dicen cuál pieza no cuenta y cuál está más segura.
- Tres de cinco explican cada servicio por su dibujo y nombre; si no, se redibuja.
- Sistemas y Órganos quedan idénticos en mesa, cartas y ayuda. Solo cambia el selector del inicio.

## Riesgos

- **Rechazo a los insectos:** el dibujo es geométrico, pero hay personas con fobia. No es el tema inicial, el selector avisa «Con insectos» y su muestra no enseña ninguno.
- **Nombres:** «Genérica», «Embargo» y «Mudanza» son los menos obvios. La ayuda los explica y la prueba decide.
- **Rosa junto a rojo:** se distinguen por forma y contorno, no solo por el color.
- **Reglas:** siguen siendo las del juego actual, así que el consejo legal pendiente también aplica aquí.
- **Prueba de Andén pendiente:** lo que digan las cinco personas puede cambiar piezas que ambos temas comparten.
- **Dibujos de los servicios:** en una primera lectura se confundieron cuatro de cinco. Se redibujaron, pero nadie nuevo los ha visto.

## Por decidir

- Si se añade un interruptor «Sin insectos», que cambie el bicho por una chispa. Cuesta un dibujo y un sonido más.
