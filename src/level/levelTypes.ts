import type { LayerDef, LevelDef, ParsedCell, ParsedLevel } from '../types';

function rowsOf(map: string): string[] {
  return map
    .split('\n')
    .map((r) => r.trim())
    .filter((r) => r.length > 0);
}

function parseLayer(ld: LayerDef, layerIndex: number, def: LevelDef): ParsedCell[] {
  const rows = rowsOf(ld.map);
  if (rows.length === 0) {
    throw new Error(`${def.id}: layer ${layerIndex} is empty`);
  }
  const width = rows[0].length;
  const validNums = new Set(def.palette.map((p) => p.num));
  const cells: ParsedCell[] = [];
  rows.forEach((row, r) => {
    if (row.length !== width) {
      throw new Error(`${def.id}: layer ${layerIndex} row ${r} has width ${row.length}, expected ${width}`);
    }
    for (let c = 0; c < width; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      const num = ld.legend[ch];
      if (num === undefined) {
        throw new Error(`${def.id}: layer ${layerIndex} char '${ch}' missing from legend`);
      }
      if (!validNums.has(num)) {
        throw new Error(`${def.id}: layer ${layerIndex} legend '${ch}' -> ${num} is not a palette entry`);
      }
      cells.push({ layer: layerIndex, row: r, col: c, num });
    }
  });
  return cells;
}

export function parseLevel(def: LevelDef): ParsedLevel {
  if (def.layers.length === 0) throw new Error(`${def.id}: no layers`);
  const nums = def.palette.map((p) => p.num);
  if (new Set(nums).size !== nums.length) {
    throw new Error(`${def.id}: duplicate palette numbers`);
  }

  const firstRows = rowsOf(def.layers[0].map);
  const width = firstRows[0]?.length ?? 0;
  const height = firstRows.length;

  const layers = def.layers.map((ld, i) => {
    const rows = rowsOf(ld.map);
    if (rows.length !== height || (rows[0]?.length ?? 0) !== width) {
      throw new Error(`${def.id}: layer ${i} grid size differs from layer 0 (${width}x${height})`);
    }
    return { cells: parseLayer(ld, i, def) };
  });

  const counts = new Map<number, number>();
  for (const layer of layers) {
    for (const cell of layer.cells) {
      counts.set(cell.num, (counts.get(cell.num) ?? 0) + 1);
    }
  }
  for (const p of def.palette) {
    if (!counts.get(p.num)) {
      throw new Error(`${def.id}: palette entry ${p.num} (${p.prop}) has no tiles`);
    }
  }

  return { def, width, height, layers, counts };
}
