import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  checkPlan, formatArea, formatLength, judgeRoom, parseLength, parseRoomSize, PARTITION, planBox, ROOM_RULES, wallsFromRooms,
  idMaker, ZONE_NAME, type PlanDoc, type Room, type RoomType,
} from '../geometry';
import { ConflictError, type Project, type ProjectStore } from '../data/store';
import { PlanView, type SizeMode } from './PlanView';
import { download } from './files';

interface Props {
  store: ProjectStore;
  project: Project;
  onClose: () => void;
}

type SaveState = { k: 'saved' } | { k: 'dirty' } | { k: 'saving' } | { k: 'conflict'; latest: number } | { k: 'error'; msg: string };

const TYPES = Object.keys(ROOM_RULES) as RoomType[];
const rebuild = (doc: PlanDoc, rooms: Room[]): PlanDoc => ({ ...doc, rooms, walls: wallsFromRooms(rooms, doc.wallT, idMaker('w')) });

/** A length box that reads typed sizes like 12'6" when you press Enter or leave it. */
function LengthInput({ value, units, onChange, label, min }: { value: number; units: PlanDoc['units']; onChange: (v: number) => void; label: string; min?: number }) {
  const [text, setText] = useState(formatLength(value, units));
  const [bad, setBad] = useState(false);
  useEffect(() => setText(formatLength(value, units)), [value, units]);
  const commit = () => {
    const v = parseLength(text, units);
    if (Number.isNaN(v) || (min !== undefined && v < min)) {
      setBad(true);
      return;
    }
    setBad(false);
    if (Math.abs(v - value) > 1e-9) onChange(v);
    else setText(formatLength(value, units));
  };
  return (
    <label className="field">
      <span>{label}</span>
      <input value={text} aria-invalid={bad} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />
    </label>
  );
}

export function Editor({ store, project, onClose }: Props) {
  const [doc, setDoc] = useState<PlanDoc>(project.doc);
  const [rev, setRev] = useState(project.revision);
  const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<SizeMode>('inside');
  const [save, setSave] = useState<SaveState>({ k: 'saved' });
  const [newType, setNewType] = useState<RoomType>('bed');
  const [newSize, setNewSize] = useState("10'x10'");
  const [sizeText, setSizeText] = useState('');
  const undo = useRef<PlanDoc[]>([]);
  const redo = useRef<PlanDoc[]>([]);
  const dragStart = useRef<PlanDoc | null>(null);
  const docRef = useRef(doc);
  docRef.current = doc;
  const revRef = useRef(rev);
  revRef.current = rev;

  const room = doc.rooms.find((r) => r.id === sel) ?? null;
  useEffect(() => {
    if (room) setSizeText(`${formatLength(room.w, doc.units)} x ${formatLength(room.h, doc.units)}`);
  }, [room?.id, room?.w, room?.h, doc.units]);

  const change = useCallback((next: PlanDoc, keepUndo = true) => {
    if (keepUndo) {
      undo.current.push(docRef.current);
      if (undo.current.length > 100) undo.current.shift();
      redo.current = [];
    }
    setDoc(next);
    setSave((s) => (s.k === 'conflict' ? s : { k: 'dirty' }));
  }, []);

  const setRooms = (rooms: Room[]) => change(rebuild(doc, rooms));
  const patchRoom = (id: string, p: Partial<Room>) => setRooms(doc.rooms.map((r) => (r.id === id ? { ...r, ...p } : r)));

  // Save a moment after the last change; never over a newer copy.
  const saveNow = useCallback(async () => {
    setSave({ k: 'saving' });
    const sent = docRef.current;
    try {
      const r = await store.save(project.id, sent, revRef.current);
      setRev(r);
      setSave(docRef.current === sent ? { k: 'saved' } : { k: 'dirty' });
    } catch (e) {
      if (e instanceof ConflictError) setSave({ k: 'conflict', latest: e.latest });
      else setSave({ k: 'error', msg: (e as Error).message });
    }
  }, [store, project.id]);

  useEffect(() => {
    if (save.k !== 'dirty') return;
    const t = setTimeout(saveNow, 1200);
    return () => clearTimeout(t);
  }, [save, doc, saveNow]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (save.k === 'dirty' || save.k === 'saving') e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [save.k]);

  const doUndo = () => {
    const prev = undo.current.pop();
    if (!prev) return;
    redo.current.push(docRef.current);
    change(prev, false);
  };
  const doRedo = () => {
    const next = redo.current.pop();
    if (!next) return;
    undo.current.push(docRef.current);
    change(next, false);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea')) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) doRedo();
        else doUndo();
      } else if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        doRedo();
      } else if ((k === 'delete' || k === 'backspace') && sel) {
        e.preventDefault();
        setRooms(doc.rooms.filter((r) => r.id !== sel));
        setSel(null);
      } else if (k === 'escape') setSel(null);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const addRoom = () => {
    const size = parseRoomSize(newSize, doc.units);
    if (!size) return;
    const box = planBox(doc.rooms);
    const anchor = room ?? null;
    // Place it beside the selected room, or to the right of the plan, one partition away.
    const x = anchor ? anchor.x + anchor.w + PARTITION : box ? box.x + box.w + PARTITION : 0;
    const y = anchor ? anchor.y : box ? box.y : 0;
    const ids = new Set(doc.rooms.map((r) => r.id));
    let n = doc.rooms.length + 1;
    while (ids.has(`r${n}`)) n++;
    const count = doc.rooms.filter((r) => r.type === newType).length;
    const r: Room = { id: `r${n}`, type: newType, label: ROOM_RULES[newType].label.split(' /')[0] + (count ? ` ${count + 1}` : ''), x, y, w: size.w, h: size.h };
    setRooms([...doc.rooms, r]);
    setSel(r.id);
  };

  const verdicts = useMemo(() => doc.rooms.map((r) => judgeRoom(doc, r)).filter((v) => v !== null), [doc]);
  const issues = useMemo(() => checkPlan(doc), [doc]);
  const carpet = doc.rooms.reduce((s, r) => s + r.w * r.h, 0);

  const status = {
    saved: `Saved · version ${rev}${store.kind === 'local' ? ' · this browser' : ''}`,
    dirty: 'Unsaved changes…',
    saving: 'Saving…',
    conflict: 'Changed elsewhere',
    error: 'Not saved',
  }[save.k];

  return (
    <div className="editor">
      <header className="bar">
        <button type="button" className="ghost" onClick={onClose} aria-label="Back to my plans">← Plans</button>
        <input className="title" aria-label="Plan name" value={doc.name} onChange={(e) => change({ ...doc, name: e.target.value.slice(0, 120) || 'Untitled plan' })} />
        <span className={`status ${save.k}`} role="status">{status}</span>
        <button type="button" className="ghost" onClick={doUndo} disabled={!undo.current.length} title="Undo (Ctrl+Z)">Undo</button>
        <button type="button" className="ghost" onClick={doRedo} disabled={!redo.current.length} title="Redo (Ctrl+Y)">Redo</button>
        <button type="button" className="ghost" onClick={() => download(`${doc.name}.vastu.json`, JSON.stringify(doc, null, 1))}>Download</button>
      </header>

      {save.k === 'conflict' && (
        <div className="banner warn" role="alert">
          This plan was saved on another device or tab (version {save.latest}). Your changes here are not saved.
          <button type="button" onClick={async () => { const p = await store.get(project.id); setDoc(p.doc); setRev(p.revision); undo.current = []; setSave({ k: 'saved' }); }}>Load the latest</button>
          <button type="button" className="ghost" onClick={async () => { const p = await store.create({ ...docRef.current, name: `${docRef.current.name} (my copy)` }); setRev(p.revision); setSave({ k: 'saved' }); onClose(); }}>Keep mine as a copy</button>
        </div>
      )}
      {save.k === 'error' && (
        <div className="banner warn" role="alert">
          Could not save: {save.msg} <button type="button" onClick={saveNow}>Try again</button>
        </div>
      )}

      <div className="work">
        <PlanView
          plan={doc}
          selected={sel}
          sizeMode={mode}
          onSelect={setSel}
          onMove={(id, x, y, done) => {
            if (!dragStart.current) dragStart.current = docRef.current;
            const rooms = docRef.current.rooms.map((r) => (r.id === id ? { ...r, x, y } : r));
            const next = rebuild(docRef.current, rooms);
            if (done) {
              undo.current.push(dragStart.current);
              redo.current = [];
              dragStart.current = null;
              change(next, false);
            } else setDoc(next);
          }}
        />

        <aside className="panel">
          <section>
            <h2>Show sizes</h2>
            <div className="seg" role="radiogroup" aria-label="Which size to show">
              {(['inside', 'centre', 'outside'] as SizeMode[]).map((m) => (
                <button type="button" key={m} role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>
                  {m === 'inside' ? 'Inside (clear)' : m === 'centre' ? 'Wall centre' : 'Outside'}
                </button>
              ))}
            </div>
            <p className="muted">Carpet area {formatArea(carpet, doc.units)} · {doc.rooms.length} rooms · {doc.walls.length} walls</p>
          </section>

          {room ? (
            <section aria-label="Selected room">
              <h2>{room.label}</h2>
              <label className="field"><span>Name</span><input value={room.label} onChange={(e) => patchRoom(room.id, { label: e.target.value.slice(0, 60) })} /></label>
              <label className="field">
                <span>Type</span>
                <select value={room.type} onChange={(e) => patchRoom(room.id, { type: e.target.value as RoomType })}>
                  {TYPES.map((t) => <option key={t} value={t}>{ROOM_RULES[t].label}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Inside size (W x L)</span>
                <input
                  value={sizeText}
                  onChange={(e) => setSizeText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    const s = parseRoomSize(sizeText, doc.units);
                    if (s) patchRoom(room.id, s);
                  }}
                  onBlur={() => {
                    const s = parseRoomSize(sizeText, doc.units);
                    if (s && (s.w !== room.w || s.h !== room.h)) patchRoom(room.id, s);
                  }}
                />
              </label>
              <div className="pair">
                <LengthInput label="Left (X)" value={room.x} units={doc.units} onChange={(x) => patchRoom(room.id, { x })} />
                <LengthInput label="Top (Y)" value={room.y} units={doc.units} onChange={(y) => patchRoom(room.id, { y })} />
              </div>
              <label className="check">
                <input type="checkbox" checked={!!room.noWalls} onChange={(e) => patchRoom(room.id, { noWalls: e.target.checked || undefined })} />
                Open area with no outer walls (balcony, terrace)
              </label>
              <p className="muted">{ROOM_RULES[room.type].tip}</p>
              <div className="row">
                <button type="button" className="danger" onClick={() => { setRooms(doc.rooms.filter((r) => r.id !== room.id)); setSel(null); }}>Delete room</button>
              </div>
            </section>
          ) : (
            <section>
              <h2>Plan</h2>
              <LengthInput label="Outer wall thickness" value={doc.wallT} units={doc.units} min={1 / 12} onChange={(wallT) => change(rebuild({ ...doc, wallT }, doc.rooms))} />
              <label className="field">
                <span>North (degrees clockwise from the top)</span>
                <input type="number" min={0} max={359} value={doc.north} onChange={(e) => change({ ...doc, north: ((Number(e.target.value) % 360) + 360) % 360 })} />
              </label>
              <label className="field">
                <span>Units</span>
                <select value={doc.units} onChange={(e) => change({ ...doc, units: e.target.value as PlanDoc['units'] })}>
                  <option value="ft">Feet and inches</option>
                  <option value="m">Metric (mm, m)</option>
                </select>
              </label>
              <p className="muted">Click a room to edit it. Drag to move it in whole inches. Rooms one partition apart share a wall.</p>
            </section>
          )}

          <section>
            <h2>Add a room</h2>
            <div className="pair">
              <label className="field">
                <span>Type</span>
                <select value={newType} onChange={(e) => setNewType(e.target.value as RoomType)}>
                  {TYPES.map((t) => <option key={t} value={t}>{ROOM_RULES[t].label}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Inside size</span>
                <input value={newSize} onChange={(e) => setNewSize(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addRoom()} aria-invalid={!parseRoomSize(newSize, doc.units)} />
              </label>
            </div>
            <button type="button" onClick={addRoom} disabled={!parseRoomSize(newSize, doc.units)}>Add {room ? `next to ${room.label}` : 'room'}</button>
          </section>

          <section>
            <h2>Vastu</h2>
            {verdicts.length ? (
              <ul className="verdicts">
                {verdicts.map((v) => {
                  const r = doc.rooms.find((q) => q.id === v.roomId)!;
                  return (
                    <li key={v.roomId} className={v.verdict}>
                      <button type="button" className="linkish" onClick={() => setSel(r.id)}>{r.label}</button>
                      <span className="tag">{v.verdict === 'good' ? 'Good' : v.verdict === 'ok' ? 'Acceptable' : 'Avoid'}</span>
                      <small>{ZONE_NAME[v.zone]}</small>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted">Add rooms to see where each one falls.</p>
            )}
          </section>

          <section>
            <h2>Drawing check</h2>
            {issues.length ? (
              <ul className="issues">{issues.map((i, k) => <li key={k}>{i.message}</li>)}</ul>
            ) : (
              <p className="clean">All clean: every room edge meets a wall face, and no wall cuts into a room.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
