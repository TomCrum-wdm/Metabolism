import { useEffect, useState } from 'react';
import {
  applyAppUpdateAndReload,
  checkForAppUpdatesManual,
  getSwUpdateSnapshot,
  subscribeSwUpdate,
  SwUpdateSnapshot,
} from './swManager';

export function useAppUpdate() {
  const [state, setState] = useState<SwUpdateSnapshot>(getSwUpdateSnapshot);

  useEffect(() => subscribeSwUpdate(() => setState(getSwUpdateSnapshot())), []);

  return {
    ...state,
    checkForUpdates: checkForAppUpdatesManual,
    applyUpdate: applyAppUpdateAndReload,
  };
}
