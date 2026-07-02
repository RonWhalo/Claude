import type { LevelDef } from '../../types';

export const level3: LevelDef = {
  id: 'level3',
  name: 'Duck Pond',
  palette: [
    { num: 1, prop: 'grass' },
    { num: 2, prop: 'sand' },
    { num: 3, prop: 'water' },
    { num: 4, prop: 'lily' },
    { num: 5, prop: 'flower' },
    { num: 6, prop: 'bush' },
    { num: 7, prop: 'duck' },
    { num: 8, prop: 'tree' },
  ],
  layers: [
    {
      // a big pond ringed with sand
      map: `
        11111111111
        11122221111
        11233332111
        12333333211
        12333333211
        12333333211
        12333333211
        11233332111
        11122221111
        11111111111
        11111111111
      `,
      legend: { '1': 1, '2': 2, '3': 3 },
    },
    {
      // lilies float, flowers bloom at the shore
      map: `
        .....5.....
        ...........
        ....4......
        ......4....
        ...4.......
        .......4...
        ....4......
        ...........
        5.........5
        ...5.......
        .........5.
      `,
      legend: { '4': 4, '5': 5 },
    },
    {
      // ducks arrive, trees and bushes fill the banks
      map: `
        8.........8
        ...........
        ...........
        ....7......
        ......7....
        ..7........
        ...........
        ...........
        ...........
        6.....6...8
        ..8....6...
      `,
      legend: { '6': 6, '7': 7, '8': 8 },
    },
  ],
};
