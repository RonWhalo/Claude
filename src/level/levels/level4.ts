import type { LevelDef } from '../../types';

export const level4: LevelDef = {
  id: 'level4',
  name: 'Cottage Grove',
  palette: [
    { num: 1, prop: 'grass' },
    { num: 2, prop: 'path' },
    { num: 3, prop: 'dirt' },
    { num: 4, prop: 'water' },
    { num: 5, prop: 'fence' },
    { num: 6, prop: 'flower' },
    { num: 7, prop: 'pine' },
    { num: 8, prop: 'tree' },
    { num: 9, prop: 'house' },
  ],
  layers: [
    {
      // a looping lane, a dirt garden bed, a small pond
      map: `
        111111111111
        122222222111
        121111112111
        121333112111
        121333112211
        121333111211
        121111111211
        122222222211
        111111112111
        114411112111
        114411112221
        111111111111
      `,
      legend: { '1': 1, '2': 2, '3': 3, '4': 4 },
    },
    {
      // fences guard the garden bed, flowers everywhere
      map: `
        6..........6
        ............
        ...555......
        ..........6.
        ............
        6...........
        ...555......
        ............
        6......6....
        .........6..
        ............
        .6.....6....
      `,
      legend: { '5': 5, '6': 6 },
    },
    {
      // the cottage arrives among the trees
      map: `
        ..7......7..
        ............
        8...........
        ............
        ..........9.
        ............
        ............
        ............
        .8.........7
        ............
        8.....7.....
        ...........8
      `,
      legend: { '7': 7, '8': 8, '9': 9 },
    },
  ],
};
