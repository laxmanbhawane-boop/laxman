import { useEffect, useRef, useState } from 'react';
import { blankPlan, importPrototype, myFlatPlan, MY_FLAT_ASSUMPTIONS, PlanError, readPlan, samplePlan, type PlanDoc } from '../geometry';
import type { ProjectMeta, ProjectStore } from '../data/store';
import { readFileText } from './files';
import { ask } from './confirm';

interface Props {
  store: ProjectStore;
  onOpen: (id: string) => void;
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function Projects({ store, onOpen }: Props) {
  const [list, setList] = useState<ProjectMeta[] | null>(null);
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const load = () => store.list().then(setList, (e: Error) => setMsg({ kind: 'error', text: e.message }));
  useEffect(() => {
    void load();
  }, [store]);

  const make = async (doc: PlanDoc, note?: string) => {
    try {
      const p = await store.create(doc);
      if (note) setMsg({ kind: 'info', text: note });
      onOpen(p.id);
    } catch (e) {
      setMsg({ kind: 'error', text: (e as Error).message });
    }
  };

  const importFile = async (f: File) => {
    try {
      const data: unknown = JSON.parse(await readFileText(f));
      if (data && typeof data === 'object' && (data as { app?: string }).app === 'vastu-plan-studio') {
        const { plan, notes } = importPrototype(data);
        await make(plan, notes.length ? `Imported. ${notes.join('. ')}.` : undefined);
      } else await make(readPlan(data));
    } catch (e) {
      setMsg({ kind: 'error', text: e instanceof PlanError || e instanceof SyntaxError ? `Could not read that file: ${(e as Error).message}` : (e as Error).message });
    }
  };

  return (
    <main className="projects">
      <div className="head">
        <h1>My plans</h1>
        <div className="row">
          <button type="button" onClick={() => make(blankPlan())}>New blank plan</button>
          <button type="button" onClick={() => make(myFlatPlan(), `Rebuilt from your drawing and corrected. Please check: ${MY_FLAT_ASSUMPTIONS.join(' ')}`)}>Open my 9th-floor flat (corrected)</button>
          <button type="button" className="ghost" onClick={() => make(samplePlan())}>Start from the H903 sketch</button>
          <button type="button" className="ghost" onClick={() => file.current?.click()}>Import a plan file</button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void importFile(f);
            }}
          />
        </div>
      </div>
      {msg && <p className={msg.kind === 'error' ? 'banner warn' : 'banner'} role={msg.kind === 'error' ? 'alert' : 'status'}>{msg.text}</p>}
      {list === null ? (
        <p className="muted">Loading…</p>
      ) : list.length === 0 ? (
        <div className="empty">
          <p>No plans yet. Start from the H903 sketch to see how it works, or bring in a file saved by the first prototype.</p>
        </div>
      ) : (
        <ul className="cards">
          {list.map((p) => (
            <li key={p.id}>
              <button type="button" className="card" onClick={() => onOpen(p.id)}>
                <strong>{p.name}</strong>
                <span className="muted">Version {p.revision} · {when(p.updatedAt)}</span>
              </button>
              <button
                type="button"
                className="ghost small"
                aria-label={`Delete ${p.name}`}
                onClick={async () => {
                  if (!(await ask(`Delete "${p.name}"? ${store.kind === 'cloud' ? 'Support can restore it for 30 days.' : 'It is removed from this browser.'}`, 'Delete'))) return;
                  await store.trash(p.id);
                  void load();
                }}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
