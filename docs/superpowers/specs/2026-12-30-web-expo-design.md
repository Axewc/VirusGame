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
