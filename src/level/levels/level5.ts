import type { LevelDef } from '../../types';

export const level5: LevelDef = {
  id: 'level5',
  name: 'Garden Village',
  palette: [
    { num: 1, prop: 'grass' },
    { num: 2, prop: 'path' },
    { num: 3, prop: 'water' },
    { num: 4, prop: 'sand' },
    { num: 5, prop: 'flower' },
    { num: 6, prop: 'bush' },
    { num: 7, prop: 'tree' },
    { num: 8, prop: 'pine' },
    { num: 9, prop: 'house' },
    { num: 10, prop: 'duck' },
  ],
  layers: [
    {
      // a lake with a sandy beach, ringed by a promenade
      map: `
        11111111111111
        12222222222221
        12111111111121
        12144444444121
        12143333334121
        12143333334121
        12143333334121
        12143333334121
        12143333334121
        12144444444121
        12111111111121
        12222222222221
        11111111111111
        11111111111111
      `,
      legend: { '1': 1, '2': 2, '3': 3, '4': 4 },
    },
    {
      // flowerbeds and hedges around the promenade
      map: `
        5....6..6....5
        ..............
        ..5........5..
        ..............
        ..............
        ..............
        ..............
        ..............
        ..............
        ..............
        ..............
        ..............
        .6..5....5..6.
        5.....66.....5
      `,
      legend: { '5': 5, '6': 6 },
    },
    {
      // the village: houses, trees, and ducks on the lake
      map: `
        ..7........8..
        ..............
        ....9....9....
        ..............
        ..............
        .....d........
        ......d.......
        ........d.....
        ..............
        ..............
        ...7......7...
        ..............
        ......99......
        ..8........7..
      `,
      legend: { '7': 7, '8': 8, '9': 9, d: 10 },
    },
  ],
};
