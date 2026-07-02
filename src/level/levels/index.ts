import type { ParsedLevel } from '../../types';
import { parseLevel } from '../levelTypes';
import { level1 } from './level1';
import { level2 } from './level2';
import { level3 } from './level3';
import { level4 } from './level4';
import { level5 } from './level5';

/** all levels, parsed and validated at module load */
export const LEVELS: ParsedLevel[] = [level1, level2, level3, level4, level5].map(parseLevel);
