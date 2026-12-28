import { AppDatabaseState } from '../../domain/models/domain';

export class LocalStateRepository {
  private readonly storageKey = 'sipkl_kominfo_bjn_v1';

  load(createInitialState: () => AppDatabaseState): AppDatabaseState {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        return JSON.parse(raw) as AppDatabaseState;
      }
    } catch {
      // Keep the demo usable when browser storage is unavailable or malformed.
    }
    return createInitialState();
  }

  save(state: AppDatabaseState): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(state));
    } catch {
      // Browser storage can fail when the quota is exhausted.
    }
  }
}

export const localStateRepository = new LocalStateRepository();
