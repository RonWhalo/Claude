export type PropId =
  // flat terrain (layer 0 cubes / thin slabs on upper layers)
  | 'grass'
  | 'water'
  | 'path'
  | 'dirt'
  | 'sand'
  | 'stone'
  // 3D props (built on top of the ground)
  | 'tree'
  | 'pine'
  | 'flower'
  | 'sunflower'
  | 'bush'
  | 'rock'
  | 'duck'
  | 'house'
  | 'fence'
  | 'lily'
  | 'mushroom'
  | 'bench';

export interface PaletteEntry {
  /** Number shown on tiles and the palette button (unique within a level). */
  num: number;
  prop: PropId;
}

export interface LayerDef {
  /** ASCII rows; '.' = no tile, other chars looked up in legend. */
  map: string;
  /** char -> palette num */
  legend: Record<string, number>;
}

export interface LevelDef {
  id: string;
  name: string;
  palette: PaletteEntry[];
  /** Index 0 = ground; revealed bottom-up. All layers share the same grid size. */
  layers: LayerDef[];
}

export interface ParsedCell {
  layer: number;
  row: number;
  col: number;
  num: number;
}

export interface ParsedLayer {
  cells: ParsedCell[];
}

export interface ParsedLevel {
  def: LevelDef;
  width: number;
  height: number;
  layers: ParsedLayer[];
  /** total tile count per palette num across all layers */
  counts: Map<number, number>;
}

export interface SaveData {
  version: 1;
  completedLevels: string[];
  inProgress?: {
    levelId: string;
    /** painted cell keys "layer:row:col" */
    painted: string[];
  };
  settings: {
    muted: boolean;
  };
}

export type GameState = 'boot' | 'map' | 'level' | 'celebration';

/** cell key helper shared by controller and save */
export function cellKey(layer: number, row: number, col: number): string {
  return `${layer}:${row}:${col}`;
}
