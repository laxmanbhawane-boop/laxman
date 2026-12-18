import { describe, expect, it } from 'vitest';
import { blankPlan, samplePlan } from '../geometry';
import { LocalStore, memoryKV } from './localStore';
import { ConflictError, NotFoundError } from './store';

describe('local project store', () => {
  it('creates, lists, opens and saves with rising revisions', async () => {
    const s = new LocalStore(memoryKV());
    const p = await s.create(samplePlan());
    expect(p.revision).toBe(1);
    expect((await s.list()).map((m) => m.name)).toEqual(['Flat H903 (sketch)']);
    const doc = { ...p.doc, name: 'H903 measured' };
    expect(await s.save(p.id, doc, 1)).toBe(2);
    const back = await s.get(p.id);
    expect(back).toMatchObject({ name: 'H903 measured', revision: 2 });
    expect(back.doc.floors[0]!.rooms).toHaveLength(9);
  });

  it('refuses a save from an out-of-date copy', async () => {
    const s = new LocalStore(memoryKV());
    const p = await s.create(blankPlan());
    await s.save(p.id, p.doc, 1);
    await expect(s.save(p.id, p.doc, 1)).rejects.toBeInstanceOf(ConflictError);
  });

  it('hides trashed plans', async () => {
    const s = new LocalStore(memoryKV());
    const p = await s.create(blankPlan());
    await s.trash(p.id);
    expect(await s.list()).toEqual([]);
    await expect(s.get(p.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('survives damaged storage', async () => {
    const kv = memoryKV();
    kv.setItem('vastu-studio-local-v1', '{not json');
    expect(await new LocalStore(kv).list()).toEqual([]);
  });
});
