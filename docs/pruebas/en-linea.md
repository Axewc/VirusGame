# Prueba en línea con cuatro personas

Unos 30 minutos. Sirve para saber si el modo en línea aguanta teléfonos, redes y personas de verdad. Hay que hacerla antes de anunciarlo.

## Quién y con qué

Cuatro personas, cada una con su teléfono. Entre todos los aparatos, al menos:

- un iPhone con Safari y un Android con Chrome;
- uno con datos móviles, no con wifi;
- uno con letra grande o lector de pantalla, si alguien ya lo usa a diario.

## Antes de empezar

- **Con una versión publicada:** basta con el enlace.
- **Sin publicar:** con todos los aparatos en la misma red wifi, ejecuta los comandos de abajo en tu computadora y abre en cada teléfono `http://` seguido de la dirección IP de tu computadora y `:8081`. Así no se puede instalar ni probar con datos móviles, y en lugar de abrir el menú para compartir, el juego enseña el enlace para copiarlo.

```bash
npm run build:web
```

```bash
npx expo serve --port 8081
```

Pide que usen un apodo, no su nombre completo. No grabes ni anotes datos personales: en la hoja, cada quien es «Persona 1» a «Persona 4».

## Los ocho pasos

No ayudes, salvo que se atoren más de un minuto. Si pasa, anótalo.

| | Qué hacer | Funciona si |
|---|---|---|
| 1 | La persona 1 crea una sala y comparte el enlace por el chat que ya usen | Las otras tres entran sin que nadie les explique |
| 2 | Cada quien elige un tema distinto y empiezan, con 45 s por turno | Todos ven la misma partida, cada uno con su tema |
| 3 | Juegan hasta que haya pasado un turno de cada quien. Tapen las pantallas | Cada persona dice quién acaba de jugar y qué hizo |
| 4 | La persona 2 pone el modo avión un minuto y lo quita | Lee «Sin conexión», regresa sola y conserva su lugar |
| 5 | La persona 3 bloquea su teléfono durante dos de sus turnos | Los demás siguen jugando. Ella ve que quedó ausente y sabe cómo volver |
| 6 | La persona 4 cierra el navegador y abre otra vez el enlace | Regresa a la misma partida |
| 7 | Terminan la partida y piden revancha | Todos llegan a la misma sala y empieza otra |
| 8 | La persona 1 sale a media partida | Un bot ocupa su lugar y los demás terminan |

## Al final

Pregunta a cada persona, por separado:

1. ¿Alguna vez no supiste de quién era el turno?
2. ¿45 segundos te parecieron pocos, bien o muchos?
3. ¿Algo se sintió lento o trabado? ¿Cuándo?
4. ¿Qué crees que guarda el juego sobre ti?

## Hoja de respuestas

Escribe **sí** o **no**, y al lado lo que pasó.

| | Persona 1 | Persona 2 | Persona 3 | Persona 4 | Funcionó si |
|---|---|---|---|---|---|
| Aparato, navegador y red | | | | | |
| 1. Entró sin ayuda | | | | | Las 4 |
| 2. Ve la misma mesa | | | | | Las 4 |
| 3. Dice quién jugó y qué hizo | | | | | 3 |
| 4. Corte de red | | | | | Conserva su lugar |
| 5. Ausencia y regreso | | | | | Regresa sin ayuda |
| 6. Cerrar y volver | | | | | Regresa a su partida |
| 7. Revancha | | | | | Las 4 |
| 8. Alguien sale | | | | | Los demás terminan |
| Supo siempre de quién era el turno | | | | | 3 |
| Tiempo por turno | | | | | 3 dicen «bien» |
| Qué guarda el juego | | | | | 3 mencionan el apodo o las jugadas |

Anota también la hora si algo falla: ayuda a encontrarlo en los registros del servidor, que duran poco.

## Qué hacer con el resultado

Si falla algún paso del 4 al 8, no se anuncia hasta corregirlo y repetir ese paso. Lo demás que no llegue a su número se cambia y se prueba con personas nuevas.
