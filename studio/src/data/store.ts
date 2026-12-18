import type { PlanDoc } from '../geometry';

export interface ProjectMeta {
  id: string;
  name: string;
  revision: number;
  updatedAt: string;
}

export interface Project extends ProjectMeta {
  doc: PlanDoc;
}

/** Raised when a save is based on an older revision than the one stored. */
export class ConflictError extends Error {
  constructor(public readonly latest: number) {
    super('This plan was changed on another device or tab since you opened it');
  }
}

export class NotFoundError extends Error {
  constructor() {
    super('This plan was not found. It may have been deleted.');
  }
}

/** One interface for saving plans, whether in the cloud or in this browser. */
export interface ProjectStore {
  readonly kind: 'cloud' | 'local';
  list(): Promise<ProjectMeta[]>;
  get(id: string): Promise<Project>;
  create(doc: PlanDoc): Promise<Project>;
  /** Save over `baseRevision`. Returns the new revision, or throws ConflictError. */
  save(id: string, doc: PlanDoc, baseRevision: number): Promise<number>;
  trash(id: string): Promise<void>;
}
