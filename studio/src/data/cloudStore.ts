import type { SupabaseClient } from '@supabase/supabase-js';
import { readPlan, type PlanDoc } from '../geometry';
import { ConflictError, NotFoundError, type Project, type ProjectMeta, type ProjectStore } from './store';

interface Row {
  id: string;
  name: string;
  revision: number;
  updated_at: string;
  doc?: unknown;
}

const meta = (r: Row): ProjectMeta => ({ id: r.id, name: r.name, revision: r.revision, updatedAt: r.updated_at });

/** Plans saved in Supabase. Row-level security limits every call to the signed-in user. */
export class CloudStore implements ProjectStore {
  readonly kind = 'cloud' as const;
  constructor(private readonly db: SupabaseClient) {}

  async list(): Promise<ProjectMeta[]> {
    const { data, error } = await this.db
      .from('projects')
      .select('id,name,revision,updated_at')
      .is('deleted_at', null)
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data as Row[]).map(meta);
  }

  async get(id: string): Promise<Project> {
    const { data, error } = await this.db.from('projects').select('id,name,revision,updated_at,doc').eq('id', id).is('deleted_at', null).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();
    const r = data as Row;
    return { ...meta(r), doc: readPlan(r.doc) };
  }

  async create(doc: PlanDoc): Promise<Project> {
    const clean = readPlan(doc);
    const { data, error } = await this.db.from('projects').insert({ name: clean.name, doc: clean }).select('id,name,revision,updated_at').single();
    if (error) throw new Error(error.message);
    return { ...meta(data as Row), doc: clean };
  }

  async save(id: string, doc: PlanDoc, baseRevision: number): Promise<number> {
    const clean = readPlan(doc);
    const { data, error } = await this.db.rpc('save_project', { project: id, new_doc: clean, base_revision: baseRevision, new_name: clean.name });
    if (error) {
      if (error.code === '40001') {
        const m = /revision (\d+)/.exec(error.message);
        throw new ConflictError(m ? Number(m[1]) : baseRevision + 1);
      }
      if (error.code === 'P0002') throw new NotFoundError();
      throw new Error(error.message);
    }
    return data as number;
  }

  async trash(id: string): Promise<void> {
    const { error } = await this.db.rpc('trash_project', { project: id });
    if (error) throw new Error(error.code === 'P0002' ? new NotFoundError().message : error.message);
  }
}
