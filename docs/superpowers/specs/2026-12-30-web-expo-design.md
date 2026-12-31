# Versión web con Expo: diseño

**Propósito:** un juego multiplataforma, web primero, que se instale desde el navegador y se sienta nativo.

**No incluye:** cuentas, servidor, multijugador en línea ni publicación en tiendas.

## Enfoques

1. **React Native con Expo (elegido).** Web, iPhone y Android desde el mismo código, y apps nativas más adelante sin rehacer la interfaz.
2. React para web con Capacitor: más ligero en web, menos nativo en las tiendas.
3. Swift nativo: la mejor experiencia en iPhone, pero solo Apple y con Xcode. Se conserva en `swift/`.

## Interfaz

- Cada sistema es una línea de metro con cuatro estaciones. Ganar es completar la línea.
- Colores sólidos y un solo icono por carta, sin texto dentro. El malware y las defensas llevan recortado el icono de su módulo, para no depender del color.
- Estados: insecto (infectado), escudo (protegido), candado (inmune).
- Se toca una carta y se marcan los objetivos válidos. Si solo hay una jugada posible, aparece «Jugar».
- «Apagón» es el descarte forzado y «Migración» el intercambio de sistemas.
- Claro y oscuro según el dispositivo. Las animaciones respetan «reducir movimiento».

## Instalación y modo sin conexión

- El service worker guarda todos los archivos. La página se pide siempre primero a la red, así nadie se queda en una versión vieja.
- La partida se guarda en el dispositivo en cada turno.

## Temas

- Un tema cambia nombres, iconos, paleta y forma de las fichas (cuadradas o redondas). Las reglas no cambian.
- «Órganos» es original: no usa nombres de cartas, ilustraciones ni marca del juego comercial.
- Se puede cambiar de tema con una partida a medias.

## Accesibilidad y tamaños

Criterios: WCAG 2.2 AA y las guías de Modern Web Guidance.

- Zonas táctiles de 44 px o más. A 320 px de ancho, las fichas de los rivales bajan a 37 px (el mínimo AA es 24).
- El texto sigue el tamaño elegido en el sistema (`rem`). Con texto muy grande o poca altura, toda la mesa se desplaza como una página.
- Teléfono en horizontal: rivales a la izquierda, tu juego a la derecha.
- Solo es botón lo que se puede elegir en ese momento. Lo demás se atenúa.
- Tras cada jugada el foco vuelve a la mano, y se anuncia lo que hizo cada jugador.
