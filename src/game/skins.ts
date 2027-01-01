import type { Card, Color, ModuleStatus, Operation } from '../engine/types.ts';

export type SkinId = 'systems' | 'workshop' | 'body';

/** The words of a skin. Its colors and icons are in src/ui. The rules are the same in every skin. */
export type Skin = {
  readonly id: SkinId;
  readonly name: string;
  /** Something to know before choosing it. */
  readonly notice?: string;
  readonly title: string;
  readonly lead: string;
  readonly kinds: Record<Card['kind'], string>;
  readonly plurals: Record<Card['kind'], string>;
  readonly colors: Record<Color, string>;
  /** The article of each color. Its status agrees with it. */
  readonly articles: Record<Color, Article>;
  readonly status: Record<ModuleStatus, string>;
  /** Whether the word for a module is feminine: "una pieza", "un módulo". */
  readonly feminine: boolean;
  /** Everything a player has on the table. */
  readonly system: string;
  readonly operations: Record<Operation, { readonly name: string; readonly hint: string }>;
  readonly hints: { readonly module: string; readonly malware: string; readonly defense: string };
  /** As [you did, they did, to do]. */
  readonly verbs: Record<Deed, Verb>;
  /** Why a card cannot be played, where the words depend on the theme. */
  readonly reasons: {
    readonly allImmune: string;
    readonly attackImmune: string;
    readonly defendImmune: string;
    readonly stealOwned: string;
    readonly noReceiver: string;
    readonly nothingToPass: string;
  };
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
  /** What goes before and after the name of a rival who wins. */
  readonly rivalWon: readonly [before: string, after: string];
};

/** What a play does to the table. */
export type Deed =
  | 'install'
  | 'infect'
  | 'destroy'
  | 'cure'
  | 'protect'
  | 'immunize'
  | 'unprotect'
  | 'transplant'
  | 'steal'
  | 'contagion'
  | 'swapSystems';

export type Verb = readonly [you: string, they: string, todo: string];
export type Article = 'el' | 'la' | 'los';

const COMMON = {
  infect: ['Infectaste', 'Infectó', 'Infectar'],
  destroy: ['Destruiste', 'Destruyó', 'Destruir'],
  cure: ['Curaste', 'Curó', 'Curar'],
  immunize: ['Inmunizaste', 'Inmunizó', 'Inmunizar'],
  transplant: ['Cambiaste', 'Cambió', 'Cambiar'],
  steal: ['Robaste', 'Robó', 'Robar'],
  contagion: ['Contagiaste', 'Contagió', 'Contagiar'],
} as const satisfies Partial<Record<Deed, Verb>>;

export const SKINS: Record<SkinId, Skin> = {
  systems: {
    id: 'systems',
    name: 'Sistemas',
    title: 'Cyber Systems',
    lead: 'Completa tu línea de cuatro módulos antes de que te la infecten.',
    kinds: { module: 'Módulo', malware: 'Malware', defense: 'Defensa', operation: 'Operación' },
    plurals: { module: 'Módulos', malware: 'Malware', defense: 'Defensas', operation: 'Operaciones' },
    colors: { blue: 'Nube', red: 'Procesador', green: 'Disco', yellow: 'Energía', wild: 'Comodín' },
    articles: { blue: 'la', red: 'el', green: 'el', yellow: 'la', wild: 'el' },
    status: { healthy: 'sano', infected: 'infectado', protected: 'protegido', immunized: 'inmune' },
    system: 'sistema',
    feminine: false,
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
      ...COMMON,
      swapSystems: ['Cambiaste de sistema', 'Cambió de sistema', 'Cambiar de sistema'],
      install: ['Instalaste', 'Instaló', 'Instalar'],
      protect: ['Protegiste', 'Protegió', 'Proteger'],
      unprotect: ['Desprotegiste', 'Desprotegió', 'Desproteger'],
    },
    reasons: {
      allImmune: 'Solo quedan módulos inmunes',
      attackImmune: 'Lo que puede infectar ya es inmune',
      defendImmune: 'Lo que puede defender ya es inmune',
      stealOwned: 'Ya tienes los que podrías robar',
      noReceiver: 'Ningún rival lo puede recibir',
      nothingToPass: 'No tienes malware que pasar',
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
    rivalWon: ['Ganó ', ''],
  },
  workshop: {
    id: 'workshop',
    name: 'Taller',
    notice: 'Con insectos',
    title: 'Garantía Anulada',
    lead: 'Entrega tu orden con cuatro piezas que funcionen antes de que te las infesten.',
    kinds: { module: 'Pieza', malware: 'Plaga', defense: 'Sello', operation: 'Servicio' },
    plurals: { module: 'Piezas', malware: 'Plagas', defense: 'Sellos', operation: 'Servicios' },
    colors: { blue: 'Pantalla', red: 'Batería', green: 'Ventilador', yellow: 'Bocina', wild: 'Genérica' },
    articles: { blue: 'la', red: 'la', green: 'el', yellow: 'la', wild: 'la' },
    status: { healthy: 'sano', infected: 'infestado', protected: 'sellado', immunized: 'garantizado' },
    system: 'orden',
    feminine: true,
    operations: {
      transplant: { name: 'Cambio', hint: 'Intercambia una pieza entre dos jugadores.' },
      steal: { name: 'Embargo', hint: 'Quédate con una pieza rival.' },
      contagion: { name: 'Mudanza', hint: 'Tus plagas se mudan a piezas rivales sanas.' },
      forceDiscard: { name: 'Cerrado', hint: 'Los rivales pierden su mano y un turno.' },
      swapSystems: { name: 'Traspapeleo', hint: 'Cambia tu orden completa por la de un rival.' },
    },
    hints: {
      module: 'Móntala en tu orden.',
      malware: 'Infesta o destruye una pieza rival, o rompe su sello.',
      defense: 'Repara, sella o garantiza una pieza tuya.',
    },
    verbs: {
      ...COMMON,
      install: ['Montaste', 'Montó', 'Montar'],
      infect: ['Infestaste', 'Infestó', 'Infestar'],
      cure: ['Reparaste', 'Reparó', 'Reparar'],
      protect: ['Sellaste', 'Selló', 'Sellar'],
      immunize: ['Garantizaste', 'Garantizó', 'Garantizar'],
      unprotect: ['Rompiste el sello de', 'Rompió el sello de', 'Romper el sello de'],
      steal: ['Embargaste', 'Embargó', 'Embargar'],
      contagion: ['Mudaste plagas a', 'Mudó plagas a', 'Mudar plagas a'],
      swapSystems: ['Cambiaste tu orden', 'Cambió su orden', 'Cambiar tu orden'],
    },
    reasons: {
      allImmune: 'Solo quedan piezas garantizadas',
      attackImmune: 'Lo que puede infestar ya tiene garantía',
      defendImmune: 'Lo que puede sellar ya tiene garantía',
      stealOwned: 'Ya tienes las que podrías embargar',
      noReceiver: 'Ningún rival la puede recibir',
      nothingToPass: 'No tienes plagas que mudar',
    },
    rivals: ['Tuerca', 'Fusible', 'Chispa', 'Resorte', 'Bujía'],
    help: {
      goal: 'Gana quien entregue primero su orden: cuatro piezas de distinto color y sin infestar.',
      modulesTitle: 'Piezas',
      modules: 'La genérica cuenta como cualquier color. No puedes tener dos piezas del mismo color.',
      malwareTitle: 'Plagas y sellos',
      malware: 'Infesta una pieza sana, destruye una infestada o rompe un sello.',
      defense: 'Repara una pieza infestada, sella una sana o garantiza una sellada.',
      match:
        'Solo sirven en piezas de su color. A una pieza garantizada ya no le afecta nada, salvo un traspapeleo.',
      operationsTitle: 'Servicios',
    },
    won: '¡Orden entregada!',
    rivalWon: ['', ' entregó su orden'],
  },
  body: {
    id: 'body',
    name: 'Órganos',
    title: 'Contagio Cero',
    lead: 'Completa un cuerpo con cuatro órganos sanos antes de que te lo contagien.',
    kinds: { module: 'Órgano', malware: 'Virus', defense: 'Medicina', operation: 'Tratamiento' },
    plurals: { module: 'Órganos', malware: 'Virus', defense: 'Medicinas', operation: 'Tratamientos' },
    colors: { blue: 'Pulmones', red: 'Corazón', green: 'Riñón', yellow: 'Cerebro', wild: 'Comodín' },
    articles: { blue: 'los', red: 'el', green: 'el', yellow: 'el', wild: 'el' },
    status: { healthy: 'sano', infected: 'infectado', protected: 'vacunado', immunized: 'inmune' },
    system: 'cuerpo',
    feminine: false,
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
      ...COMMON,
      swapSystems: ['Cambiaste de cuerpo', 'Cambió de cuerpo', 'Cambiar de cuerpo'],
      install: ['Colocaste', 'Colocó', 'Colocar'],
      protect: ['Vacunaste', 'Vacunó', 'Vacunar'],
      unprotect: ['Anulaste la vacuna de', 'Anuló la vacuna de', 'Anular la vacuna de'],
    },
    reasons: {
      allImmune: 'Solo quedan órganos inmunes',
      attackImmune: 'Lo que puede infectar ya es inmune',
      defendImmune: 'Lo que puede defender ya es inmune',
      stealOwned: 'Ya tienes los que podrías robar',
      noReceiver: 'Ningún rival lo puede recibir',
      nothingToPass: 'No tienes virus que pasar',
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
    rivalWon: ['Ganó ', ''],
  },
};

export const SKIN_IDS = Object.keys(SKINS) as SkinId[];
