const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

function boot(records = new Map(), date = '2026-11-20', extra = [], beforeCamp = []) {
  const window = { addEventListener() {} };
  const document = { addEventListener() {}, querySelector: () => null };
  const localStorage = {
    get length() { return records.size; },
    key: (i) => [...records.keys()][i] ?? null,
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: (key) => records.delete(key)
  };
  const context = vm.createContext({ window, document, localStorage, console, Blob, structuredClone });
  for (const file of ['config', 'data', 'program-forge-exercises', 'program-forge',
    'program-champion-arenes', 'rewards', 'state', ...beforeCamp, 'camp', ...extra, 'progress', 'programs', 'backup']) {
    const filename = 'app-' + file + '.js';
    vm.runInContext(readFileSync(join(__dirname, '..', filename), 'utf8'), context, { filename });
  }
  const { FitnessRpgState: state, FitnessRpgCamp: camp, FitnessRpgPrograms: programs,
    FitnessRpgBackup: backup } = window;
  const profileKey = window.FitnessRpgConfig.storageKeys.profile;
  state.todayKey = () => date;
  state.loadProfile() || state.setProfile(state.createDefaultProfile({ name: 'Aventurière', gender: 'femme' }));
  return { state, camp, programs, backup, profileKey, records, window, setDate: (next) => { date = next; } };
}

module.exports = boot;
