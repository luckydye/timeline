import * as migration_20250901_094347 from './20250901_094347';
import * as migration_20250905_150136 from './20250905_150136';
import * as migration_20250908_171833 from './20250908_171833';

export const migrations = [
  {
    up: migration_20250901_094347.up,
    down: migration_20250901_094347.down,
    name: '20250901_094347',
  },
  {
    up: migration_20250905_150136.up,
    down: migration_20250905_150136.down,
    name: '20250905_150136',
  },
  {
    up: migration_20250908_171833.up,
    down: migration_20250908_171833.down,
    name: '20250908_171833'
  },
];
