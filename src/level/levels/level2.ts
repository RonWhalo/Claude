import type { LevelDef } from '../../types';

export const level2: LevelDef = {
  id: 'level2',
  name: 'Flower Path',
  palette: [
    { num: 1, prop: 'grass' },
    { num: 2, prop: 'path' },
    { num: 3, prop: 'water' },
    { num: 4, prop: 'flower' },
    { num: 5, prop: 'bush' },
    { num: 6, prop: 'tree' },
    { num: 7, prop: 'sunflower' },
  ],
  layers: [
    {
      // a winding path from the top-left to the bottom, small pond at right
      map: `
        1111111111
        1222211111
        1111211111
        1111211331
        1111211331
        1111221111
        1111121111
        1111122211
        1111111211
        1111111111
      `,
      legend: { '1': 1, '2': 2, '3': 3 },
    },
    {
      map: `
        6..4.....6
        ......5...
        .7.......4
        .5........
        ..7.......
        5........6
        ..4.......
        .6.......4
        ....5.....
        4...7....6
      `,
      legend: { '4': 4, '5': 5, '6': 6, '7': 7 },
    },
  ],
};
