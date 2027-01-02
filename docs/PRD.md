# PRD: Cyber Systems

| | |
|---|---|
| **Producto** | Juego de cartas contra la máquina o con otras personas, web e instalable |
| **Versión del documento** | 1.2, 1 de enero de 2027 |
| **Estado** | Cuatro temas, con ritmo ajustable y cuenta de cartas. Lo más reciente: partidas en línea |
| **Sitio** | <https://cyber-systems-seven.vercel.app> |

## 1. Problema

Los juegos de cartas de ataque y defensa son rápidos y divertidos, pero piden reunir gente y una baraja. Sus versiones digitales suelen exigir descarga, cuenta, conexión o anuncios. Y cuando se juega contra la máquina, el turno rival se siente como una espera: pasa algo y hay que leer para enterarse.

## 2. Visión

Una partida completa en pocos minutos, desde un enlace, en cualquier dispositivo, y sin conexión si es contra la máquina. Con identidad propia, para que se reconozca sin leer el nombre, y con turnos que se entienden con solo verlos.

## 3. Para quién

Estos perfiles son supuestos de trabajo; todavía no se han validado con personas.

| Perfil | Qué necesita |
|---|---|
| Quien tiene cinco minutos libres | Abrir, jugar, interrumpir y continuar después |
| Quien no conoce el juego | Entender qué pasó sin leer un manual |
| Quien juega con teclado, lector de pantalla, letra grande o menos movimiento | Jugar la misma partida que los demás |

## 4. Objetivos

1. Que alguien sin experiencia termine una partida sin ayuda.
2. Que cada jugada rival se entienda al verla: quién, qué y a quién.
3. Que funcione en teléfonos pequeños, tabletas y computadoras. Contra la máquina, también sin conexión.
4. Que añadir un tema no toque las reglas.

**Fuera de alcance por ahora:** partidas con desconocidos, chat, cuentas, clasificación, compras, anuncios, niveles de dificultad y tiendas de apps.

## 5. Requisitos funcionales

Estados: ✅ publicado · 🎨 en diseño, con prototipo · ⬜ pendiente.

### Partida

| ID | Requisito | Estado |
|---|---|---|
| P-1 | Jugar contra 1 a 5 rivales con las [reglas completas](reglas.md) | ✅ |
| P-2 | Ofrecer solo jugadas legales y explicar por qué una carta no se puede jugar | ✅ |
| P-3 | Guardar la partida en cada turno y continuarla después | ✅ |
| P-4 | Mostrar qué hizo cada rival y marcar lo que cambió desde tu última jugada | ✅ |
| P-5 | Decir qué te faltó al perder | ✅ |
| P-6 | Consultar las reglas sin salir de la partida | ✅ |
| P-7 | Explicar lo básico en tres pasos la primera vez, en una ventana que se puede cerrar y volver a ver | ✅ |

### Ritmo y movimiento

| ID | Requisito | Estado |
|---|---|---|
| R-1 | Mostrar cada jugada con movimiento propio del tema | ✅ en Sistemas y Taller; Órganos no tiene |
| R-2 | Mostrar la carta que juega el rival antes de su efecto. Si descarta, solo cuántas | ✅ |
| R-3 | **Ajustar a mano la pausa entre turnos,** de 0 a 3 s, 1.25 s por defecto, y recordarla. Está en Ajustes, detrás del engrane | ✅ |
| R-4 | Adelantar los turnos rivales: al triple, con un botón o manteniendo la mesa oprimida | ✅ |
| R-5 | Arrastrar cartas, además de tocarlas | ✅ |
| R-6 | Elegir carta mientras juegan los demás | ✅ |
| R-7 | Jugar al tocar el blanco, sin botón de confirmar. Instalar y dejar a todos sin cartas conservan su botón | ✅ |

R-3 solo existe frente a la máquina. Entre personas, el ritmo lo ponen ellas y el límite por turno.

### Estrategia

| ID | Requisito | Estado |
|---|---|---|
| E-1 | **Contar cartas:** ver cuántas copias de cada carta faltan por verse, al tocar «Mazo» | ✅ |
| E-2 | Usar solo información pública: tu mano, la mesa y lo jugado a la vista | ✅ |
| E-3 | Contar como no vistas las cartas que un rival tira sin enseñar | ✅ |
| E-4 | Coincidir siempre con lo que muestra la mesa, también si se abre durante un turno rival | ✅ |

Criterio de aceptación de E-2: si se reparte de otro modo todo lo oculto, la cuenta no cambia. Hay una prueba automática. Depende de R-2: sin ver la carta del rival, no se sabría si usó un comodín.

### Temas

| ID | Requisito | Estado |
|---|---|---|
| T-1 | Elegir entre Sistemas, Taller, Órganos y Techo de Vidrio, y recordarlo | ✅ |
| T-2 | Cambiar de tema sin perder la partida | ✅ |
| T-3 | Avisar antes de elegir un tema con insectos | ✅ |
| T-4 | Techo de Vidrio: invernaderos, piedras con carácter y golpes con peso | ✅ |

### En línea

| ID | Requisito | Estado |
|---|---|---|
| L-1 | Jugar de 2 a 6 personas con un enlace o código, sin cuenta | ✅ |
| L-2 | Cada quien con su tema; bots en los lugares libres | ✅ |
| L-3 | Límite por turno de 45 s, 90 s o ninguno, y el doble para quien lo pida | ✅ |
| L-4 | Conservar el lugar tras un corte; un bot juega los turnos perdidos | ✅ |
| L-5 | Ningún dispositivo recibe cartas que esa persona no puede ver | ✅ |
| L-6 | Decir qué se guarda antes de entrar | ✅ |

### Plataforma y sonido

| ID | Requisito | Estado |
|---|---|---|
| W-1 | Instalar desde el navegador | ✅ |
| W-2 | Jugar contra la máquina sin conexión después de la primera visita | ✅ |
| W-3 | Modo claro y oscuro según el dispositivo | ✅ |
| W-4 | Sonidos propios, apagados hasta que se activan | ✅ |
| W-5 | Apps para iPhone y Android | ⬜ |

## 6. Requisitos de calidad

| Área | Criterio |
|---|---|
| Accesibilidad | Objetivo: WCAG 2.2 AA. Partida completa con teclado, con flechas entre blancos y Escape para soltar la carta, jugadas anunciadas a lectores de pantalla, texto hasta 200 % y respeto al movimiento reducido |
| Objetivos táctiles | 44 px, salvo en dos casos. En Órganos con tres o más rivales en un teléfono angosto, un órgano rival baja a unos 30 px de ancho. En Techo de Vidrio con cinco rivales las casas miden de 30 a 38 px de ancho y al menos 44 de alto; tocar una planta que no sirve no juega nada y explica por qué |
| Tamaños | De 320×568 a 1280×800, vertical y horizontal |
| Privacidad | Sin cuentas ni analítica. Contra la máquina, la partida no sale del dispositivo. En línea se guarda lo mínimo, con borrado automático y un aviso antes de entrar |
| Reglas | Las versiones en TypeScript y Swift coinciden turno por turno |
| Originalidad | Meta: nombres, dibujos, personajes, textos y sonidos propios. Pendiente: revisar los nombres de Órganos y de sus tratamientos. Cada letra lleva su licencia |

## 7. Cómo se mide

El juego no mide a quien juega, así que se evalúa con pruebas automáticas, simulaciones, [cinco personas](pruebas/cinco-personas.md) y una [partida en línea de cuatro](pruebas/en-linea.md).

| Pregunta | Meta | Hoy |
|---|---|---|
| ¿Se entiende un ataque al verlo? | 4 de 5 personas dicen quién, qué y a quién | Sin medir |
| ¿Se entienden los estados? | 4 de 5 dicen cuál no cuenta y cuál está más segura | Sin medir |
| ¿Se siente mejor el ritmo nuevo? | 4 de 5 lo prefieren, probando ambos en orden alternado | Sin medir |
| ¿Se juega sobre algo no elegido? | Nunca | 0 casos en las pruebas automáticas y en la mesa, con ratón y toques simulados |

**Espera entre tus turnos.** Con la pausa ajustable, la espera ya no es una meta fija: la decide cada persona. Referencia, en mediana:

| | 1 rival | 3 | 5 |
|---|---|---|---|
| Ritmo anterior | 2.3 s | 4.3 s | 6.7 s |
| Ritmo nuevo, sin pausa | 1.4 s | 2.7 s | 4.2 s |
| Ritmo nuevo, pausa de 1.25 s | 2.7 s | 6.4 s | 10.4 s |

Todo sale de partidas simuladas, con el tema Sistemas. Con la pausa por defecto se espera más que antes a propósito: cada rival enseña su carta y da tiempo de verla. «Adelantar» la reduce a un tercio.

## 8. Plan

| Etapa | Contenido | Estado |
|---|---|---|
| 1 | Motor, rivales y juego de terminal | ✅ |
| 2 | Web instalable con los temas Sistemas y Órganos | ✅ |
| 3 | Rediseño de Sistemas, movimiento y sonido | ✅ |
| 4 | Tema Taller | ✅ |
| 5 | Ritmo nuevo y cuenta de cartas en los tres temas: R-2 a R-7 y E-1 a E-4 | ✅ Publicado; falta probarlo con personas |
| 6 | Techo de Vidrio: aspecto, movimiento, voces y sonido | ✅ |
| 7 | Prueba con cinco personas y ajustes | Pendiente, ya con los cuatro temas |
| 8 | Partidas en línea con salas por código | ✅ Publicado; falta probarlo con personas |
| 9 | Apps nativas | Por decidir |

## 9. Riesgos

| Riesgo | Qué hacemos |
|---|---|
| Las reglas se inspiran en un juego de mesa comercial | Arte y sonidos propios; revisar los nombres de Órganos y de sus tratamientos. Consulta legal antes de cobrar o publicar en tiendas |
| Nadie ajeno al equipo lo ha probado | Prueba con cinco personas ya escrita |
| El movimiento puede ir lento en teléfonos modestos | Falta medirlo en un teléfono real; recortar primero los adornos |
| Lo vistoso cansa al repetirse | Pausa ajustable, adelantar y frases escasas |
| Las reglas están escritas dos veces | Prueba de paridad obligatoria |
| El servicio gratis se pausa tras una semana con poca actividad, y alcanza para unas 1,000 partidas al mes | Sirve para probar. Si el modo se usa, plan de pago. Un proyecto en pausa se reactiva pronto o se borra: mientras, no se borra lo vencido |
| El repositorio no tiene licencia | Decidirla antes de aceptar contribuciones externas |

## 10. Por decidir

- Nombre definitivo del producto: «Cyber Systems» es también el de un tema.
- Licencia del código.
- Si Órganos sigue visible cuando haya cuatro temas.
- Un interruptor «Sin insectos» para Taller.

## Decidido

- Los descartes rivales no se enseñan y cuentan como no vistos.
- La pausa por defecto es de 1.25 s con cualquier número de rivales.

## Referencias

[Reglas](reglas.md) · [Arquitectura](arquitectura.md) · [Diseño de Techo de Vidrio](superpowers/specs/2026-12-31-techo-de-vidrio-design.md) · [Prueba con cinco personas](pruebas/cinco-personas.md)
