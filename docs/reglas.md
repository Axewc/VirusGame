# Reglas

Este documento describe lo que hace el motor (`src/engine/`). Usa los nombres del código, que son los mismos en todos los temas; al final está cómo se llama cada cosa en pantalla.

## Objetivo

Gana quien junte primero **cuatro módulos que funcionen**. Cuentan los sanos, los protegidos y los inmunes; los infectados, no. Un sistema nunca repite color, y el comodín es un color más.

## Preparación

- De 2 a 6 jugadores. En la app, tú y de 1 a 5 rivales controlados por la máquina.
- Cada quien empieza con 3 cartas y sin módulos.

## Tu turno

Haz una sola cosa:

- juega una carta, o
- descarta de 1 a 3.

Después robas hasta tener 3 cartas y sigue el siguiente jugador. Si empiezas el turno sin cartas, lo pierdes y solo robas. Cuando el mazo se acaba, se baraja el descarte.

## Las 68 cartas

| Clase | Por color (4 colores) | Comodín | Total |
|---|---|---|---|
| Módulo | 5 | 1 | 21 |
| Malware | 4 | 1 | 17 |
| Defensa | 4 | 4 | 20 |

| Operación | Copias | Qué hace |
|---|---|---|
| Trasplante | 3 | Intercambia dos módulos de jugadores distintos. Pueden ser dos rivales. Nadie puede quedar con un color repetido |
| Robo | 3 | Te llevas un módulo rival, tal como esté, si no tienes ese color |
| Contagio | 2 | Tu malware pasa a módulos rivales sanos de un color compatible. Sigues pasando mientras quede alguno con un destino libre |
| Descarte forzado | 1 | Los demás tiran su mano, y por eso pierden su siguiente turno |
| Cambio de sistemas | 1 | Cambias todos tus módulos por los de un rival. Es lo único que mueve un módulo inmune |

## Qué le pasa a un módulo

Malware y defensas solo sirven en un módulo de su color. El comodín combina con todos, en ambos sentidos. El malware se juega sobre rivales; las defensas, sobre módulos propios.

```mermaid
stateDiagram-v2
    direction LR
    state "Sano" as healthy
    state "Infectado" as infected
    state "Protegido" as protected
    state "Inmune" as immunized
    [*] --> healthy: instalar
    healthy --> infected: malware
    healthy --> protected: defensa
    infected --> healthy: defensa
    infected --> [*]: malware (se destruye)
    protected --> healthy: malware
    protected --> immunized: defensa
```

Un inmune ya no cambia de estado. Tampoco se puede robar ni trasplantar.

## Casos poco comunes

- **Cinco módulos.** Se puede tener un quinto, el comodín. Si hay uno infectado, los otros cuatro bastan para ganar.
- **Dos sistemas completos a la vez.** Gana quien hizo la jugada.
- **Tu jugada puede darle la victoria a otro,** por ejemplo al intercambiar módulos entre dos rivales.

## Nombres en cada tema

| Motor | Sistemas | Taller | Órganos | Techo de Vidrio |
|---|---|---|---|---|
| `module` | Módulo | Pieza | Órgano | Planta |
| `malware` | Malware | Plaga | Virus | Piedra |
| `defense` | Defensa | Sello | Medicina | Vidrio |
| `operation` | Operación | Servicio | Tratamiento | Treta |
| `blue` | Nube | Pantalla | Pulmones | Jacinto |
| `red` | Procesador | Batería | Corazón | Tulipán |
| `green` | Disco | Ventilador | Riñón | Nopal |
| `yellow` | Energía | Bocina | Cerebro | Girasol |
| `wild` | Comodín | Genérica | Comodín | Injerto |
| `protected` | protegido | sellado | vacunado | con doble vidrio |
| `immunized` | inmune | garantizado | inmune | con herrería |
| `transplant` | Trasplante | Cambio | Trasplante | Trueque |
| `steal` | Robo | Embargo | Extracción | De raíz |
| `contagion` | Contagio | Mudanza | Contagio | Rebote |
| `forceDiscard` | Apagón | Cerrado | Cuarentena | Helada |
| `swapSystems` | Migración | Traspapeleo | Relevo | Cambiazo |

Si cambias una regla, sigue la guía [Cambiar las reglas](../CONTRIBUTING.md#cambiar-las-reglas): están escritas dos veces.
