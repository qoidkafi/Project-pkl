import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AppDatabaseState,
  UserAccount,
} from '../../domain/models/domain';

type StateCollection =
  | 'users'
  | 'schools'
  | 'units'
  | 'periods'
  | 'enrollments'
  | 'attendance'
  | 'attendanceCorrections'
  | 'dailyEntries'
  | 'projects'
  | 'feedbacks'
  | 'reports'
  | 'aiDrafts'
  | 'auditLogs';

const collectionPaths: Record<StateCollection, string> = {
  users: 'users',
  schools: 'schools',
  units: 'units',
  periods: 'internship_periods',
  enrollments: 'enrollments',
  attendance: 'attendance',
  attendanceCorrections: 'attendance_corrections',
  dailyEntries: 'daily_entries',
  projects: 'projects',
  feedbacks: 'feedback',
  reports: 'reports',
  aiDrafts: 'ai_drafts',
  auditLogs: 'audit_logs',
};

type AppDocument = {
  collection_path: string;
  id: string;
  data: Record<string, unknown>;
};

export function emptyAppState(): AppDatabaseState {
  return {
    users: [],
    schools: [],
    units: [],
    periods: [],
    enrollments: [],
    attendance: [],
    attendanceCorrections: [],
    dailyEntries: [],
    projects: [],
    feedbacks: [],
    reports: [],
    aiDrafts: [],
    auditLogs: [],
  };
}

export class SupabaseStateRepository {
  private baseline = new Map<string, string>();
  private pending: Promise<void> = Promise.resolve();

  constructor(private readonly client: SupabaseClient) {}

  async load(): Promise<{ state: AppDatabaseState; user: UserAccount }> {
    const { data: authData, error: authError } = await this.client.auth.getUser();
    if (authError || !authData.user) {
      throw authError ?? new Error('Sesi Supabase tidak ditemukan.');
    }
    const [
      { data: profile, error: profileError },
      { data: profiles, error: profilesError },
      { data: documents, error: documentsError },
    ] = await Promise.all([
        this.client
          .from('user_profiles')
          .select('*')
          .eq('auth_user_id', authData.user.id)
          .single(),
        this.client.from('user_profiles').select('*'),
        this.client.from('app_documents').select('collection_path,id,data'),
      ]);
    if (profileError) throw profileError;
    if (profilesError) throw profilesError;
    if (documentsError) throw documentsError;

    const state = emptyAppState();
    for (const document of (documents ?? []) as AppDocument[]) {
      const key = (Object.keys(collectionPaths) as StateCollection[]).find(
        (candidate) => collectionPaths[candidate] === document.collection_path
      );
      if (key) {
        (state[key] as Array<{ id: string }>).push({
          ...document.data,
          id: document.id,
        });
      }
    }

    const profileUser = (row: typeof profile): UserAccount => ({
      id: row.app_user_id,
      email: row.email,
      fullName: row.full_name,
      accountStatus: row.account_status,
      roles: row.roles,
      unitId: row.unit_id ?? undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
    for (const row of profiles ?? []) {
      const profileAccount = profileUser(row);
      const index = state.users.findIndex((record) => record.id === profileAccount.id);
      if (index === -1) state.users.push(profileAccount);
      else state.users[index] = { ...state.users[index], ...profileAccount };
    }

    const user = profileUser(profile);
    this.baseline.clear();
    this.recordBaseline(state);
    return { state, user };
  }

  async save(state: AppDatabaseState): Promise<void> {
    const snapshot = structuredClone(state);
    this.pending = this.pending.catch(() => undefined).then(() => this.saveSnapshot(snapshot));
    return this.pending;
  }

  private async saveSnapshot(state: AppDatabaseState): Promise<void> {
    for (const key of Object.keys(collectionPaths) as StateCollection[]) {
      const table = collectionPaths[key];
      const current = state[key] as Array<{ id: string }>;
      for (const record of current) {
        const serialized = JSON.stringify(record);
        const baselineKey = `${key}\u0000${record.id}`;
        const previous = this.baseline.get(baselineKey);
        if (previous === serialized) continue;

        if (previous !== undefined) {
          const result = await this.client
            .from('app_documents')
            .update({ data: record })
            .eq('collection_path', table)
            .eq('id', record.id)
            .select('id')
            .maybeSingle();
          if (result.error) throw result.error;
          if (!result.data) {
            throw new Error(`Supabase tidak menyimpan dokumen ${table}/${record.id}.`);
          }
        } else {
          const result = await this.client.from('app_documents').insert({
            collection_path: table,
            id: record.id,
            data: record,
          });
          if (result.error) throw result.error;
        }
        this.baseline.set(baselineKey, serialized);
      }
    }
  }

  private recordBaseline(state: AppDatabaseState): void {
    for (const key of Object.keys(collectionPaths) as StateCollection[]) {
      for (const record of state[key] as Array<{ id: string }>) {
        this.baseline.set(`${key}\u0000${record.id}`, JSON.stringify(record));
      }
    }
  }
}
