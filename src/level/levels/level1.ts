import type { LevelDef } from '../../types';

export const level1: LevelDef = {
  id: 'level1',
  name: 'First Sprout',
  palette: [
    { num: 1, prop: 'grass' },
    { num: 2, prop: 'water' },
    { num: 3, prop: 'path' },
    { num: 4, prop: 'tree' },
    { num: 5, prop: 'flower' },
    { num: 6, prop: 'duck' },
  ],
  layers: [
    {
      // ground: a pond with a path along the south edge
      map: `
        11111111
        11221111
        12222111
        12222111
        11221331
        13333331
        13111111
        11111111
      `,
      legend: { '1': 1, '2': 2, '3': 3 },
    },
    {
      // props: trees around the edge, flowers, one duck in the pond
      map: `
        4......4
        ........
        ......5.
        ..6.....
        .5......
        ........
        ....5..4
        4...4...
      `,
      legend: { '4': 4, '5': 5, '6': 6 },
    },
  ],
};
