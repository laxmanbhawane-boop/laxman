import { readPlan, type PlanDoc } from '../geometry';
import { ConflictError, NotFoundError, type Project, type ProjectMeta, type ProjectStore } from './store';

type KV = Pick<Storage, 'getItem' | 'setItem'>;

interface Saved {
  projects: (Project & { trashed?: boolean })[];
}

const KEY = 'vastu-studio-local-v1';

/**
 * Keeps plans in this browser's storage. Used when no cloud project is set up,
 * and in tests. Same rules as the cloud: revisions and conflict checks.
 */
export class LocalStore implements ProjectStore {
  readonly kind = 'local' as const;
  constructor(private readonly kv: KV, private readonly now: () => Date = () => new Date()) {}

  private read(): Saved {
    try {
      const raw = this.kv.getItem(KEY);
      const v = raw ? (JSON.parse(raw) as Saved) : null;
      return v && Array.isArray(v.projects) ? v : { projects: [] };
    } catch {
      return { projects: [] };
    }
  }

  private write(s: Saved): void {
    this.kv.setItem(KEY, JSON.stringify(s));
  }

  async list(): Promise<ProjectMeta[]> {
    return this.read()
      .projects.filter((p) => !p.trashed)
      .map(({ id, name, revision, updatedAt }) => ({ id, name, revision, updatedAt }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async get(id: string): Promise<Project> {
    const p = this.read().projects.find((q) => q.id === id && !q.trashed);
    if (!p) throw new NotFoundError();
    return { id: p.id, name: p.name, revision: p.revision, updatedAt: p.updatedAt, doc: readPlan(p.doc) };
  }

  async create(doc: PlanDoc): Promise<Project> {
    const s = this.read();
    const p: Project = { id: crypto.randomUUID(), name: doc.name, revision: 1, updatedAt: this.now().toISOString(), doc: readPlan(doc) };
    s.projects.push(p);
    this.write(s);
    return p;
  }

  async save(id: string, doc: PlanDoc, baseRevision: number): Promise<number> {
    const s = this.read();
    const p = s.projects.find((q) => q.id === id && !q.trashed);
    if (!p) throw new NotFoundError();
    if (p.revision !== baseRevision) throw new ConflictError(p.revision);
    p.doc = readPlan(doc);
    p.name = doc.name;
    p.revision += 1;
    p.updatedAt = this.now().toISOString();
    this.write(s);
    return p.revision;
  }

  async trash(id: string): Promise<void> {
    const s = this.read();
    const p = s.projects.find((q) => q.id === id && !q.trashed);
    if (!p) throw new NotFoundError();
    p.trashed = true;
    this.write(s);
  }
}

/** A storage stand-in kept in memory, for tests. */
export function memoryKV(): KV {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}
