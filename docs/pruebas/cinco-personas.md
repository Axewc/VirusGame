# Prueba con cinco personas

Unos 20 minutos por persona, y 2 más al día siguiente. Sirve para saber si el juego se entiende sin que nadie lo explique.

## A quién buscar

Cinco personas que no conozcan el juego, una por una. Entre ellas, al menos una que no distinga bien el rojo del verde y una que use letra grande en su teléfono.

## Antes de empezar

- Ten a la mano las tres imágenes de esta carpeta, en tu teléfono.
- El juego tiene que abrir en el teléfono de la otra persona. Hay dos maneras:
  - **Con una versión publicada.** Es la más cómoda, y la única en la que se puede instalar.
  - **Sin publicar.** Con los dos aparatos en la misma red wifi, ejecuta los comandos de abajo en tu computadora y abre en el teléfono `http://` seguido de la dirección IP de tu computadora y `:8081`.
- Para el último paso, prepara una hoja con cinco miniaturas del mismo tamaño y sin nombres: `6-miniatura.png` y cuatro capturas de juegos de cartas que tengas instalados.

```bash
npm run build:web
```

```bash
npx expo serve --port 8081
```

## Qué decir

> Estoy probando un juego, no a ti. Si algo no se entiende, el problema es del juego. Ve diciendo en voz alta lo que piensas.

No expliques las reglas, no digas si acertó y no ayudes hasta terminar. Si pregunta, responde: «¿Tú qué crees?». Anota sus palabras tal cual.

## Los seis pasos

| | Enseña | Pregunta | Respuesta correcta |
|---|---|---|---|
| 1 | `1-mesa.png`, tres segundos, y tápala | ¿A quién le toca? ¿Quién está más cerca de ganar? | Pixel. Proxy |
| 2 | `2-estados.png` | Estas son cuatro piezas. ¿Cuál crees que no cuenta? ¿Cuál está más segura? | La del chip, con la cortina. La del rayo, con dos barras |
| 3 | `3-operaciones.png` | ¿Qué crees que hace cada una? | Ver abajo |
| 4 | Una partida con tres rivales, en su teléfono. Deja que lea la ayuda si quiere. La primera vez que vuelva a ser su turno, tapa la pantalla | ¿Quién jugó, qué hizo y a quién? | Destápala y toca el tren: ahí está la última jugada de cada rival |
| 5 | El final de esa partida | Descríbela con tres palabras | No hay |
| 6 | Al día siguiente, las cinco miniaturas | ¿Cuál jugaste ayer? ¿Cómo lo supiste? | La del juego, y un rasgo propio: las franjas, el tren, la cortina |

Operaciones, en el orden de la imagen:

- **Trasplante:** cambia un módulo por otro entre dos jugadores.
- **Robo:** se lleva un módulo de un rival.
- **Contagio:** pasa tu malware a los rivales.
- **Apagón:** deja a los demás sin cartas.
- **Migración:** cambia todo tu sistema por el de otro.

Basta con que diga la idea con sus palabras.

## Hoja de respuestas

Escribe **sí** o **no**, y al lado lo que dijo.

| | Persona 1 | Persona 2 | Persona 3 | Persona 4 | Persona 5 | Funcionó si |
|---|---|---|---|---|---|---|
| Teléfono, letra grande, ve rojo y verde | | | | | | |
| 1. Turno y líder | | | | | | 4 aciertan ambas |
| 2. Cuál no cuenta y cuál es más segura | | | | | | 4 aciertan ambas |
| 3. Trasplante | | | | | | 3 aciertan |
| 3. Robo | | | | | | 3 aciertan |
| 3. Contagio | | | | | | 3 aciertan |
| 3. Apagón | | | | | | 3 aciertan |
| 3. Migración | | | | | | 3 aciertan |
| 4. Quién, qué y a quién | | | | | | 4 aciertan dos de tres |
| 5. Tres palabras | | | | | | 3 dicen algo cercano a tenso, claro o gracioso |
| 6. La reconoce | | | | | | Las 5 |
| 6. Nombra un rasgo propio | | | | | | 3 |

Anota también:

- dónde se detuvo o dudó más de cinco segundos;
- qué tocó que no respondía;
- si activó el sonido, y qué le pareció;
- si alguien dijo «el Metro» sin que se le preguntara. Con dos o más, se usa la variante de tren.

## Qué hacer con el resultado

Lo que no llegue a su número se cambia y se repite solo ese paso, con personas nuevas.
