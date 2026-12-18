(function (global) {
  'use strict';
  const { Engine } = global.XianTu;

  const STORAGE_KEY = 'xiantu_idle_save_v1';

  Engine.Storage = {
    save(state) {
      try {
        if (typeof localStorage === 'undefined') return false;
        const copy = { ...state, lastTickAt: Date.now() };
        delete copy.computed;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
        return true;
      } catch (e) {
        return false;
      }
    },
    load() {
      try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        return Engine.migrateState(JSON.parse(raw));
      } catch (e) {
        return null;
      }
    },
    clear() {
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        // ignore
      }
    },
    exportString(state) {
      const copy = { ...state, lastTickAt: Date.now() };
      delete copy.computed;
      return JSON.stringify(copy, null, 2);
    },
    importString(str) {
      const parsed = JSON.parse(str);
      const migrated = Engine.migrateState(parsed);
      if (!migrated) throw new Error('存档格式无效');
      return migrated;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
