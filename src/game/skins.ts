import type { Card, Color, ModuleStatus, Operation } from '../engine/types.ts';

export type SkinId = 'systems' | 'body';

/** The words of a skin. Its colors and icons are in src/ui. The rules are the same in every skin. */
export type Skin = {
  readonly id: SkinId;
  readonly name: string;
  readonly title: string;
  readonly lead: string;
  readonly kinds: Record<Card['kind'], string>;
  readonly colors: Record<Color, string>;
  /** The article of each color. Its status agrees with it. */
  readonly articles: Record<Color, Article>;
  readonly status: Record<ModuleStatus, string>;
  /** Everything a player has on the table. */
  readonly system: string;
  readonly operations: Record<Operation, { readonly name: string; readonly hint: string }>;
  readonly hints: { readonly module: string; readonly malware: string; readonly defense: string };
  /** As [you did, they did, to do]. */
  readonly verbs: { readonly install: Verb; readonly protect: Verb; readonly unprotect: Verb };
  readonly rivals: readonly string[];
  readonly help: {
    readonly goal: string;
    readonly modulesTitle: string;
    readonly modules: string;
    readonly malwareTitle: string;
    readonly malware: string;
    readonly defense: string;
    readonly match: string;
    readonly operationsTitle: string;
  };
  readonly won: string;
};

export type Verb = readonly [you: string, they: string, todo: string];
export type Article = 'el' | 'la' | 'los';

export const SKINS: Record<SkinId, Skin> = {
  systems: {
    id: 'systems',
    name: 'Sistemas',
    title: 'Cyber Systems',
    lead: 'Completa tu línea de cuatro módulos antes de que te la infecten.',
    kinds: { module: 'Módulo', malware: 'Malware', defense: 'Defensa', operation: 'Operación' },
    colors: { blue: 'Nube', red: 'Procesador', green: 'Disco', yellow: 'Energía', wild: 'Comodín' },
    articles: { blue: 'la', red: 'el', green: 'el', yellow: 'la', wild: 'el' },
    status: { healthy: 'sano', infected: 'infectado', protected: 'protegido', immunized: 'inmune' },
    system: 'sistema',
    operations: {
      transplant: { name: 'Trasplante', hint: 'Intercambia un módulo entre dos jugadores.' },
      steal: { name: 'Robo', hint: 'Quédate con un módulo rival.' },
      contagion: { name: 'Contagio', hint: 'Pasa tu malware a módulos rivales sanos.' },
      forceDiscard: { name: 'Apagón', hint: 'Los rivales pierden su mano y un turno.' },
      swapSystems: { name: 'Migración', hint: 'Cambia tu sistema completo por el de un rival.' },
    },
    hints: {
      module: 'Instálalo en tu sistema.',
      malware: 'Infecta, desprotege o destruye un módulo rival.',
      defense: 'Cura, protege o inmuniza un módulo tuyo.',
    },
    verbs: {
      install: ['Instalaste', 'Instaló', 'Instalar'],
      protect: ['Protegiste', 'Protegió', 'Proteger'],
      unprotect: ['Desprotegiste', 'Desprotegió', 'Desproteger'],
    },
    rivals: ['Kernel', 'Pixel', 'Nodo', 'Proxy', 'Búfer'],
    help: {
      goal: 'Gana quien complete primero su línea: cuatro módulos de distinto color y sin infectar.',
      modulesTitle: 'Módulos',
      modules: 'El comodín cuenta como cualquier color. No puedes tener dos módulos del mismo color.',
      malwareTitle: 'Malware y defensas',
      malware: 'Infecta un módulo sano, destruye uno infectado o quita una protección.',
      defense: 'Cura un módulo infectado, protege uno sano o vuelve inmune uno protegido.',
      match:
        'Solo sirven en módulos de su color, que es el que llevan dibujado. A un módulo inmune ya no le afecta nada, salvo una migración.',
      operationsTitle: 'Operaciones',
    },
    won: '¡Completaste tu línea!',
  },
  body: {
    id: 'body',
    name: 'Órganos',
    title: 'Contagio Cero',
    lead: 'Completa un cuerpo con cuatro órganos sanos antes de que te lo contagien.',
    kinds: { module: 'Órgano', malware: 'Virus', defense: 'Medicina', operation: 'Tratamiento' },
    colors: { blue: 'Pulmones', red: 'Corazón', green: 'Riñón', yellow: 'Cerebro', wild: 'Comodín' },
    articles: { blue: 'los', red: 'el', green: 'el', yellow: 'el', wild: 'el' },
    status: { healthy: 'sano', infected: 'infectado', protected: 'vacunado', immunized: 'inmune' },
    system: 'cuerpo',
    operations: {
      transplant: { name: 'Trasplante', hint: 'Intercambia un órgano entre dos jugadores.' },
      steal: { name: 'Extracción', hint: 'Quédate con un órgano rival.' },
      contagion: { name: 'Contagio', hint: 'Pasa tus virus a órganos rivales sanos.' },
      forceDiscard: { name: 'Cuarentena', hint: 'Los rivales pierden su mano y un turno.' },
      swapSystems: { name: 'Relevo', hint: 'Cambia tu cuerpo completo por el de un rival.' },
    },
    hints: {
      module: 'Colócalo en tu cuerpo.',
      malware: 'Infecta o extirpa un órgano rival, o anula su vacuna.',
      defense: 'Cura, vacuna o inmuniza un órgano tuyo.',
    },
    verbs: {
      install: ['Colocaste', 'Colocó', 'Colocar'],
      protect: ['Vacunaste', 'Vacunó', 'Vacunar'],
      unprotect: ['Anulaste la vacuna de', 'Anuló la vacuna de', 'Anular la vacuna de'],
    },
    rivals: ['Bacilo', 'Fiebre', 'Placebo', 'Jarabe', 'Tos'],
    help: {
      goal: 'Gana quien complete primero su cuerpo: cuatro órganos de distinto color y sin infectar.',
      modulesTitle: 'Órganos',
      modules: 'El comodín cuenta como cualquier color. No puedes tener dos órganos del mismo color.',
      malwareTitle: 'Virus y medicinas',
      malware: 'Infecta un órgano sano, destruye uno infectado o anula una vacuna.',
      defense: 'Cura un órgano infectado, vacuna uno sano o vuelve inmune uno vacunado.',
      match:
        'Solo sirven en órganos de su color, que es el que llevan dibujado. A un órgano inmune ya no le afecta nada, salvo un relevo.',
      operationsTitle: 'Tratamientos',
    },
    won: '¡Completaste tu cuerpo!',
  },
};

export const SKIN_IDS = Object.keys(SKINS) as SkinId[];
