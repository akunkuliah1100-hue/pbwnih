// Shared per-tab package selection for the services and contact pages.
(() => {
  const storageKey = 'textilecare_selected_packages';

  function get() {
    try {
      const savedValue = sessionStorage.getItem(storageKey);
      const packageIds = savedValue ? JSON.parse(savedValue) : [];
      return Array.isArray(packageIds)
        ? [...new Set(packageIds.filter(packageId => typeof packageId === 'string'))]
        : [];
    } catch {
      return [];
    }
  }

  function has() {
    try {
      return sessionStorage.getItem(storageKey) !== null;
    } catch {
      return false;
    }
  }

  function set(packageIds) {
    if (!Array.isArray(packageIds)) return false;
    try {
      const uniqueIds = [...new Set(packageIds.filter(packageId => typeof packageId === 'string'))];
      sessionStorage.setItem(storageKey, JSON.stringify(uniqueIds));
      return true;
    } catch {
      return false;
    }
  }

  function add(packageId) {
    if (typeof packageId !== 'string') return false;
    const packageIds = get();
    if (!packageIds.includes(packageId)) packageIds.push(packageId);
    return set(packageIds);
  }

  function remove(packageId) {
    return set(get().filter(id => id !== packageId));
  }

  function clear() {
    try {
      sessionStorage.removeItem(storageKey);
      return true;
    } catch {
      return false;
    }
  }

  window.textileCarePackageStorage = Object.freeze({ get, has, set, add, remove, clear });
})();
