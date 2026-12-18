import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import {
  addPoint, addWall, angleOf, CHAIN_TOOLS, emptyFloor, joinOverlapping, type Dim, type Line, type LineKind, type Note, endChain, extendWall, formatLength, idsFor, initialDraft, nextId, orthoPoint, PARTITION,
  placeItem, planBox, rebuildWalls, removeSel, ROOM_RULES, setTool, setWallLength, snapPoint, trimWall, typeText, withRooms, withWalls,
  type DraftState, type Effect, type Floor, type Item, type PlanDoc, type Pt, type Room, type RoomType, type Sel, type Snap, type Tool, type Wall,
} from '../geometry';
import { FURNITURE, LINE_STYLES, WALL_TYPES } from '../library';
import { ConflictError, type Project, type ProjectStore } from '../data/store';
import { PlanView, type Hit, type PlanViewHandle, type Preview, type SizeMode } from './PlanView';
import { AddPanel, CheckPanel, DimPanel, ItemPanel, LinePanel, MarkerPanel, NotePanel, PlanPanel, RoomPanel, VastuPanel, WallPanel } from './panels';
import { download } from './files';
import { ask, framed } from './confirm';

interface Props {
  store: ProjectStore;
  project: Project;
  onClose: () => void;
}

type SaveState = { k: 'saved' } | { k: 'dirty' } | { k: 'saving' } | { k: 'conflict'; latest: number } | { k: 'error'; msg: string };
type Tab = 'props' | 'add' | 'vastu' | 'check';

const TOOLS: { tool: Tool; label: string; key: string; tip: string }[] = [
  { tool: 'select', label: 'Select', key: 'V', tip: 'Select and move. Drag empty space to pan.' },
  { tool: 'room', label: 'Room', key: 'ROOM', tip: 'Click two corners, or click one and type the inside size' },
  { tool: 'wall', label: 'Wall', key: 'W', tip: 'Click point to point, or type lengths. C closes, Enter ends.' },
  { tool: 'arc', label: 'Curved wall', key: 'ARC', tip: 'Like Wall, but curved. Set the curve depth in Properties.' },
  { tool: 'dim', label: 'Dimension', key: 'DIM', tip: 'Click two points to dimension them' },
  { tool: 'text', label: 'Text', key: 'TEXT', tip: 'Click where the note goes, then type it in Properties' },
  { tool: 'line', label: 'Pipe / wire', key: 'PIPE', tip: 'Draw service runs point to point' },
  { tool: 'measure', label: 'Measure', key: 'DI', tip: 'Distance and angle between two points' },
  { tool: 'trim', label: 'Trim', key: 'TR', tip: 'Click the part of a wall to cut away between crossing walls' },
  { tool: 'extend', label: 'Extend', key: 'EX', tip: 'Click near a wall end to run it to the next wall' },
  { tool: 'erase', label: 'Erase', key: 'E', tip: 'Click anything to delete it' },
];

/** Wall types offered when drawing walls by hand. */
const DRAW_TYPES = ['brick45', 'brick9', 'aac6', 'aac8', 'rcc', 'gyp', 'wood', 'glass'];

const hitOf = (t: EventTarget | null): Hit | null => {
  const v = (t as Element | null)?.closest?.('[data-hit]')?.getAttribute('data-hit');
  if (!v) return null;
  const i = v.indexOf(':');
  return { t: v.slice(0, i) as Hit['t'], id: v.slice(i + 1) };
};

export function Editor({ store, project, onClose }: Props) {
  const [doc, setDoc] = useState<PlanDoc>(project.doc);
  const [rev, setRev] = useState(project.revision);
  const [save, setSave] = useState<SaveState>({ k: 'saved' });
  const [fid, setFid] = useState(project.doc.floors[0]!.id);
  const [sel, setSel] = useState<Sel | null>(null);
  const [tab, setTab] = useState<Tab>('props');
  const [mode, setMode] = useState<SizeMode>('inside');
  const [draft, setDraft] = useState<DraftState>(initialDraft());
  const [placing, setPlacing] = useState<string | null>(null);
  const [grid, setGrid] = useState(1 / 12);
  const [wallType, setWallType] = useState('brick45');
  const [lineKind, setLineKind] = useState<LineKind>('elec');
  const [log, setLog] = useState<string[]>(['Pick a tool, or type a command such as WALL or HELP below.']);
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [cmd, setCmd] = useState('');
  const [show, setShow] = useState({ vastu: true, labels: true });

  const undo = useRef<PlanDoc[]>([]);
  const redo = useRef<PlanDoc[]>([]);
  const drag = useRef<{ t: 'room' | 'item' | 'mark' | 'note'; id: string; dx: number; dy: number; start: PlanDoc; moved: boolean } | null>(null);
  const view = useRef<PlanViewHandle>(null);
  const cmdBox = useRef<HTMLInputElement>(null);
  const docRef = useRef(doc);
  docRef.current = doc;
  const revRef = useRef(rev);
  revRef.current = rev;
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const floor = doc.floors.find((f) => f.id === fid) ?? doc.floors[0]!;
  const units = doc.units;
  const say = useCallback((text: string) => setLog((l) => [...l, ...text.split('\n')].slice(-40)), []);

  // ---------- changing the plan ----------
  const change = useCallback((next: PlanDoc, keepUndo = true) => {
    if (keepUndo) {
      undo.current.push(docRef.current);
      if (undo.current.length > 100) undo.current.shift();
      redo.current = [];
    }
    docRef.current = next;
    setDoc(next);
    setSave((s) => (s.k === 'conflict' ? s : { k: 'dirty' }));
  }, []);

  const editFloor = useCallback(
    (fn: (f: Floor) => Floor, keepUndo = true) => {
      const d = docRef.current;
      change({ ...d, floors: d.floors.map((f) => (f.id === fid ? fn(f) : f)) }, keepUndo);
    },
    [change, fid],
  );

  /** Apply a hand edit to the walls, and say so if walls stop following rooms. */
  const editWalls = (walls: Wall[], message?: string) => {
    let detached = false;
    editFloor((f) => {
      const r = withWalls(f, walls);
      detached = r.detached;
      return r.floor;
    });
    if (message) say(message);
    if (detached) say('Walls now stay as you edit them. Tick "Walls follow the rooms" under Properties to rebuild them.');
  };

  const setRooms = (rooms: Room[]) => editFloor((f) => withRooms(f, rooms, docRef.current.wallT));
  const patchRoom = (id: string, p: Partial<Room>) => setRooms(floor.rooms.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const patchItem = (id: string, p: Partial<Item>) =>
    editFloor((f) => ({ ...f, items: f.items.map((i) => (i.id === id ? placeItem(f, { ...i, ...p }) : i)) }));
  const deleteSel = (s: Sel) => {
    let detached = false;
    editFloor((f) => {
      const r = removeSel(f, s, docRef.current.wallT);
      detached = r.detached;
      return r.floor;
    });
    setSel(null);
    if (detached) say('Walls now stay as you edit them.');
  };

  // ---------- saving ----------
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
    if (save.k !== 'dirty' || drag.current) return;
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
    if (!prev) return say('Nothing to undo');
    redo.current.push(docRef.current);
    change(prev, false);
    if (!prev.floors.some((f) => f.id === fid)) setFid(prev.floors[0]!.id);
  };
  const doRedo = () => {
    const next = redo.current.pop();
    if (!next) return say('Nothing to redo');
    undo.current.push(docRef.current);
    change(next, false);
  };

  // ---------- tools and commands ----------
  const run = (effects: Effect[]) => {
    for (const e of effects) {
      switch (e.k) {
        case 'log':
          say(e.text);
          break;
        case 'wall': {
          const T = WALL_TYPES[wallType];
          editFloor((f) => addWall(f, e, T?.t ?? PARTITION, wallType));
          break;
        }
        case 'arc': {
          const T = WALL_TYPES[wallType];
          const L = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
          editFloor((f) => addWall(f, e, T?.t ?? PARTITION, wallType, L * 0.25));
          break;
        }
        case 'dim':
          editFloor((f) => ({ ...f, dims: [...f.dims, { id: nextId('d', f.dims), x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, off: 1.5 } satisfies Dim] }));
          break;
        case 'line':
          editFloor((f) => ({ ...f, lines: [...f.lines, { id: nextId('l', f.lines), kind: lineKind, x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2 } satisfies Line] }));
          break;
        case 'text': {
          const f = docRef.current.floors.find((x) => x.id === fid)!;
          const n: Note = { id: nextId('n', f.notes), x: e.x, y: e.y, text: 'Note', size: 1 };
          editFloor((g) => ({ ...g, notes: [...g.notes, n] }));
          setSel({ t: 'note', id: n.id });
          setTab('props');
          break;
        }
        case 'join': {
          const f = docRef.current.floors.find((x) => x.id === fid)!;
          const r = joinOverlapping(f.walls);
          if (!r.removed) say('No walls lie on top of each other on this floor');
          else editWalls(r.walls, `Joined ${r.removed} overlapping wall${r.removed > 1 ? 's' : ''}`);
          break;
        }
        case 'check':
          setTab('check');
          break;
        case 'room': {
          const f = docRef.current.floors.find((x) => x.id === fid)!;
          const r: Room = { id: nextId('r', f.rooms), type: 'bed', label: `Room ${f.rooms.length + 1}`, x: e.x, y: e.y, w: e.w, h: e.h };
          editFloor((g) => withRooms(g, [...g.rooms, r], docRef.current.wallT));
          setSel({ t: 'room', id: r.id });
          setTab('props');
          break;
        }
        case 'tool':
          setPlacing(null);
          setSel(null);
          break;
        case 'undo':
          doUndo();
          break;
        case 'redo':
          doRedo();
          break;
        case 'fit':
          view.current?.fit();
          break;
        case 'snapGrid':
          setGrid(e.step);
          break;
      }
    }
  };
  const step = (r: { state: DraftState; effects: Effect[] }) => {
    draftRef.current = r.state;
    setDraft(r.state);
    run(r.effects);
  };
  const pickTool = (t: Tool) => step(setTool(draftRef.current, t));

  /** Snap a pointer position: objects first, then the grid. Alt turns snapping off. */
  const resolve = (p: Pt, e?: { altKey: boolean }): { p: Pt; s: Snap | null } => {
    if (e?.altKey) return { p, s: null };
    const s = snapPoint(p, floor, 12 * (view.current?.ftPerPx() ?? 0.05));
    if (s) return { p: { x: s.x, y: s.y }, s };
    return { p: grid ? { x: Math.round(p.x / grid) * grid, y: Math.round(p.y / grid) * grid } : p, s: null };
  };

  const onDown = (p0: Pt, hit: Hit | null, e: RPointerEvent) => {
    const tool = draftRef.current.tool;
    if (placing) {
      const { p } = resolve(p0, e);
      if (placing.startsWith('marker:')) {
        const m = { id: nextId('m', floor.marks), kind: placing.slice(7), x: p.x, y: p.y };
        editFloor((g) => ({ ...g, marks: [...g.marks, m] }));
        setSel({ t: 'mark', id: m.id });
      } else {
        const F = FURNITURE[placing]!;
        const it = placeItem(floor, { id: nextId('i', floor.items), kind: placing, x: p.x, y: p.y, w: F.w, d: F.d, rot: 0 });
        editFloor((g) => ({ ...g, items: [...g.items, it] }));
        setSel({ t: 'item', id: it.id });
      }
      return;
    }
    if (CHAIN_TOOLS.includes(tool)) {
      step(addPoint(draftRef.current, resolve(p0, e).p, units));
      return;
    }
    if (tool === 'trim' || tool === 'extend') {
      if (hit?.t !== 'wall') return say('Click on a wall');
      const r = tool === 'trim' ? trimWall(floor.walls, hit.id, p0, idsFor('w', floor.walls)) : extendWall(floor.walls, hit.id, p0);
      if (!r.ok) return say(r.message);
      editWalls(r.walls, r.message.replace(/(-?\d+(?:\.\d+)?) ft/, (_, n: string) => formatLength(Number(n), units)));
      return;
    }
    if (tool === 'erase') {
      if (!hit) return;
      deleteSel(hit);
      say(`Deleted the ${{ mark: 'marker', dim: 'dimension', note: 'note', line: 'run', room: 'room', wall: 'wall', item: 'item' }[hit.t]}`);
      return;
    }
    // Select: pick, and start dragging rooms, items and markers.
    setSel(hit);
    if (hit) setTab('props');
    if (hit && (hit.t === 'room' || hit.t === 'item' || hit.t === 'mark' || hit.t === 'note')) {
      const t = hit.t;
      const o = t === 'room' ? floor.rooms.find((r) => r.id === hit.id) : t === 'item' ? floor.items.find((i) => i.id === hit.id) : t === 'mark' ? floor.marks.find((m) => m.id === hit.id) : floor.notes.find((n) => n.id === hit.id);
      if (o) drag.current = { t, id: hit.id, dx: p0.x - o.x, dy: p0.y - o.y, start: docRef.current, moved: false };
    }
  };

  const onMove = (p: Pt, e: RPointerEvent) => {
    setCursor(p);
    const d = drag.current;
    if (d) {
      const g = (v: number) => (grid ? Math.round(v / grid) * grid : v);
      const x = g(p.x - d.dx);
      const y = g(p.y - d.dy);
      const d0 = docRef.current;
      const f = d0.floors.find((q) => q.id === fid)!;
      let nf: Floor;
      if (d.t === 'room') {
        const r = f.rooms.find((q) => q.id === d.id);
        if (!r || (r.x === x && r.y === y)) return;
        nf = withRooms(f, f.rooms.map((q) => (q.id === d.id ? { ...q, x, y } : q)), d0.wallT);
      } else if (d.t === 'item') {
        const it = f.items.find((q) => q.id === d.id);
        if (!it || (it.x === x && it.y === y)) return;
        nf = { ...f, items: f.items.map((q) => (q.id === d.id ? placeItem(f, { ...q, x, y }) : q)) };
      } else if (d.t === 'note') {
        const n = f.notes.find((q) => q.id === d.id);
        if (!n || (n.x === x && n.y === y)) return;
        nf = { ...f, notes: f.notes.map((q) => (q.id === d.id ? { ...q, x, y } : q)) };
      } else {
        const m = f.marks.find((q) => q.id === d.id);
        if (!m || (m.x === x && m.y === y)) return;
        nf = { ...f, marks: f.marks.map((q) => (q.id === d.id ? { ...q, x, y } : q)) };
      }
      d.moved = true;
      change({ ...d0, floors: d0.floors.map((q) => (q.id === fid ? nf : q)) }, false);
      return;
    }
    const tool = draftRef.current.tool;
    if (CHAIN_TOOLS.includes(tool) || placing) setSnap(resolve(p, e).s);
    else if (snap) setSnap(null);
    if (tool === 'trim' || tool === 'extend' || tool === 'erase') {
      const h = hitOf(e.target);
      setHover(h?.t === 'wall' ? h.id : null);
    } else if (hover) setHover(null);
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) {
      undo.current.push(d.start);
      redo.current = [];
      setSave({ k: 'dirty' });
    }
  };

  // ---------- keyboard ----------
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const inField = (e.target as HTMLElement).closest('input,select,textarea');
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && !inField && k.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) doRedo();
        else doUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !inField && k.toLowerCase() === 'y') {
        e.preventDefault();
        doRedo();
        return;
      }
      if (inField) return;
      if (k === 'Escape') {
        if (draftRef.current.chain) step(endChain(draftRef.current));
        else if (placing) setPlacing(null);
        else if (draftRef.current.tool !== 'select') pickTool('select');
        else setSel(null);
      } else if (k === 'Enter' && draftRef.current.chain) {
        step(endChain(draftRef.current));
      } else if ((k === 'Delete' || k === 'Backspace') && sel) {
        e.preventDefault();
        deleteSel(sel);
      } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && /[\w@'".,<-]/.test(k)) {
        // Typing anywhere goes to the command line, as in CAD programs.
        cmdBox.current?.focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const submitCmd = () => {
    const text = cmd;
    setCmd('');
    step(typeText(draftRef.current, text, cursor, units));
  };

  // ---------- floors ----------
  const addFloor = (copy: boolean) => {
    const d = docRef.current;
    const id = nextId('f', d.floors);
    const f: Floor = copy
      ? { ...floor, id, name: `${floor.name} copy`, items: [], marks: [] }
      : emptyFloor(id, `Floor ${d.floors.length + 1}`, floor.height);
    change({ ...d, floors: [...d.floors, f] });
    setFid(id);
    setSel(null);
  };

  // ---------- add a room beside the selection ----------
  const addRoom = (type: RoomType, w: number, h: number) => {
    const anchor = sel?.t === 'room' ? floor.rooms.find((r) => r.id === sel.id) : undefined;
    const box = planBox(floor.rooms);
    const x = anchor ? anchor.x + anchor.w + PARTITION : box ? box.x + box.w + PARTITION : 0;
    const y = anchor ? anchor.y : box ? box.y : 0;
    const count = floor.rooms.filter((r) => r.type === type).length;
    const r: Room = { id: nextId('r', floor.rooms), type, label: ROOM_RULES[type].label.split(' /')[0] + (count ? ` ${count + 1}` : ''), x, y, w, h };
    setRooms([...floor.rooms, r]);
    setSel({ t: 'room', id: r.id });
    setTab('props');
  };

  // ---------- preview while drawing ----------
  const preview: Preview = { snap, wallId: hover ?? undefined };
  const ch = draft.chain;
  if (ch && cursor) {
    let b = resolve(cursor).p;
    if (draft.tool === 'room') {
      const w = Math.abs(b.x - ch.start.x);
      const h = Math.abs(b.y - ch.start.y);
      preview.rect = { x: Math.min(b.x, ch.start.x), y: Math.min(b.y, ch.start.y), w, h, label: `${formatLength(w, units)} × ${formatLength(h, units)}` };
    } else {
      if (draft.ortho) b = orthoPoint(ch.last, b);
      preview.line = { a: ch.last, b, label: `${formatLength(Math.hypot(b.x - ch.last.x, b.y - ch.last.y), units)}  ${angleOf(ch.last, b)}°` };
    }
  }

  const selRoom = sel?.t === 'room' ? floor.rooms.find((r) => r.id === sel.id) : undefined;
  const selWall = sel?.t === 'wall' ? floor.walls.find((w) => w.id === sel.id) : undefined;
  const selItem = sel?.t === 'item' ? floor.items.find((i) => i.id === sel.id) : undefined;
  const selMark = sel?.t === 'mark' ? floor.marks.find((m) => m.id === sel.id) : undefined;
  const selDim = sel?.t === 'dim' ? floor.dims.find((d) => d.id === sel.id) : undefined;
  const selNote = sel?.t === 'note' ? floor.notes.find((n) => n.id === sel.id) : undefined;
  const selLine = sel?.t === 'line' ? floor.lines.find((l) => l.id === sel.id) : undefined;
  const patch = <K extends 'dims' | 'notes' | 'lines'>(key: K, id: string, p: Partial<Floor[K][number]>) =>
    editFloor((f) => ({ ...f, [key]: (f[key] as { id: string }[]).map((o) => (o.id === id ? { ...o, ...p } : o)) }));

  const status = {
    saved: `Saved · version ${rev}${store.kind === 'local' ? ' · this browser' : ''}`,
    dirty: 'Unsaved changes…',
    saving: 'Saving…',
    conflict: 'Changed elsewhere',
    error: 'Not saved',
  }[save.k];

  const cursorCss = placing || CHAIN_TOOLS.includes(draft.tool) ? 'cross' : draft.tool === 'select' ? 'grab' : 'pick';

  return (
    <div className="editor">
      <header className="bar">
        <button type="button" className="ghost" onClick={onClose} aria-label="Back to my plans">← Plans</button>
        <input className="title" aria-label="Plan name" value={doc.name} onChange={(e) => change({ ...doc, name: e.target.value.slice(0, 120) || 'Untitled plan' })} />
        <span className={`status ${save.k}`} role="status">{status}</span>
        <button type="button" className="ghost" onClick={doUndo} disabled={!undo.current.length} title="Undo (Ctrl+Z)">Undo</button>
        <button type="button" className="ghost" onClick={doRedo} disabled={!redo.current.length} title="Redo (Ctrl+Y)">Redo</button>
        {!framed && <button type="button" className="ghost" onClick={() => download(`${doc.name}.vastu.json`, JSON.stringify(doc, null, 1))}>Download</button>}
      </header>

      {save.k === 'conflict' && (
        <div className="banner warn" role="alert">
          This plan was saved on another device or tab (version {save.latest}). Your changes here are not saved.
          <button type="button" onClick={async () => { const p = await store.get(project.id); change(p.doc, false); setRev(p.revision); undo.current = []; setFid(p.doc.floors[0]!.id); setSave({ k: 'saved' }); }}>Load the latest</button>
          <button type="button" className="ghost" onClick={async () => { await store.create({ ...docRef.current, name: `${docRef.current.name} (my copy)` }); setSave({ k: 'saved' }); onClose(); }}>Keep mine as a copy</button>
        </div>
      )}
      {save.k === 'error' && (
        <div className="banner warn" role="alert">Could not save: {save.msg} <button type="button" onClick={saveNow}>Try again</button></div>
      )}

      <div className="work">
        <div className="canvas">
          <div className="toolbar" role="toolbar" aria-label="Drawing tools">
            {TOOLS.map((t) => (
              <button type="button" key={t.tool} className={draft.tool === t.tool && !placing ? 'tool on' : 'tool'} aria-pressed={draft.tool === t.tool && !placing} title={`${t.tip} (${t.key})`} onClick={() => { setPlacing(null); pickTool(t.tool); }}>
                {t.label}
              </button>
            ))}
            <span className="sep" />
            <button type="button" className={draft.ortho ? 'tool on' : 'tool'} aria-pressed={draft.ortho} title="Keep walls level or plumb (ORTHO)" onClick={() => step(typeText(draftRef.current, 'ORTHO', cursor, units))}>Ortho</button>
            {draft.tool === 'line' && (
              <select aria-label="Service run kind" value={lineKind} onChange={(e) => setLineKind(e.target.value as LineKind)}>
                {(Object.keys(LINE_STYLES) as LineKind[]).map((k) => <option key={k} value={k}>{LINE_STYLES[k].label}</option>)}
              </select>
            )}
            {(draft.tool === 'wall' || draft.tool === 'arc') && (
              <select aria-label="New wall type" value={wallType} onChange={(e) => setWallType(e.target.value)}>
                {DRAW_TYPES.map((k) => <option key={k} value={k}>{WALL_TYPES[k]!.label}</option>)}
              </select>
            )}
            <span className="sep" />
            <div className="seg small" role="radiogroup" aria-label="Which size to show">
              {(['inside', 'centre', 'outside'] as SizeMode[]).map((m) => (
                <button type="button" key={m} role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>
                  {m === 'inside' ? 'Inside' : m === 'centre' ? 'Centre' : 'Outside'}
                </button>
              ))}
            </div>
            <button type="button" className="tool" onClick={() => view.current?.fit()} title="Fit the floor in view (FIT)">Fit</button>
            <button type="button" className={show.vastu ? 'tool on' : 'tool'} aria-pressed={show.vastu} title="Show the 8 directions, the Brahmasthan and each room's verdict" onClick={() => setShow((s) => ({ ...s, vastu: !s.vastu }))}>Vastu grid</button>
            <button type="button" className={show.labels ? 'tool on' : 'tool'} aria-pressed={show.labels} title="Show furniture names" onClick={() => setShow((s) => ({ ...s, labels: !s.labels }))}>Labels</button>
          </div>

          <div className="floors" role="tablist" aria-label="Floors">
            {doc.floors.map((f) => (
              <button type="button" role="tab" key={f.id} aria-selected={f.id === floor.id} className={f.id === floor.id ? 'on' : ''} onClick={() => { setFid(f.id); setSel(null); step(endChain(draftRef.current)); }}>{f.name}</button>
            ))}
            <button type="button" className="ghost small" onClick={() => addFloor(false)} title="Add an empty floor">+ Floor</button>
            <button type="button" className="ghost small" onClick={() => addFloor(true)} title="Add a floor with the same rooms and walls">Copy floor</button>
          </div>

          <div className="plan-wrap">
            <PlanView ref={view} floor={floor} units={units} north={doc.north} selected={sel} sizeMode={mode} preview={preview} cursor={cursorCss} show={show} onDown={onDown} onMove={onMove} onUp={onUp} />
          </div>

          <div className="cmdline">
            <pre className="cmdlog" aria-live="polite">{log.slice(-3).join('\n')}</pre>
            <div className="cmdrow">
              <label htmlFor="cmd" className="prompt">
                {placing ? 'Click to place' : !draft.chain ? (CHAIN_TOOLS.includes(draft.tool) ? 'Start point' : 'Command') : draft.tool === 'room' ? 'Opposite corner or size' : 'Next point'}
              </label>
              <input
                id="cmd"
                ref={cmdBox}
                value={cmd}
                autoComplete="off"
                spellCheck={false}
                placeholder={draft.chain ? (draft.tool === 'room' ? "12'6x10'" : "12'6\"  @12'6\"<90  @5',-3'  C") : 'WALL, ROOM, TRIM, EXTEND, MEASURE, UNDO, FIT, HELP…'}
                onChange={(e) => setCmd(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submitCmd();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setCmd('');
                    if (draftRef.current.chain) step(endChain(draftRef.current));
                    cmdBox.current?.blur();
                  }
                }}
              />
              <span className="readout" aria-label="Pointer position">
                {cursor ? `${formatLength(cursor.x, units)}, ${formatLength(cursor.y, units)}` : ''}
                {grid ? ` · grid ${formatLength(grid, units)}` : ' · grid off'}
              </span>
            </div>
          </div>
        </div>

        <aside className="panel">
          <div className="tabs" role="tablist" aria-label="Panel">
            {([['props', 'Properties'], ['add', 'Add'], ['vastu', 'Vastu'], ['check', 'Check']] as [Tab, string][]).map(([k, l]) => (
              <button type="button" role="tab" key={k} aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          {tab === 'props' &&
            (selRoom ? (
              <RoomPanel room={selRoom} floor={floor} units={units} onChange={(p) => patchRoom(selRoom.id, p)} onDelete={() => deleteSel({ t: 'room', id: selRoom.id })} />
            ) : selWall ? (
              <WallPanel
                wall={selWall}
                units={units}
                onChange={(p) => editWalls(floor.walls.map((w) => (w.id === selWall.id ? { ...w, ...p } : w)))}
                onLength={(len) => editWalls(floor.walls.map((w) => (w.id === selWall.id ? setWallLength(w, len) : w)))}
                onDelete={() => deleteSel({ t: 'wall', id: selWall.id })}
              />
            ) : selItem ? (
              <ItemPanel
                item={selItem}
                floor={floor}
                north={doc.north}
                units={units}
                onChange={(p) => patchItem(selItem.id, p)}
                onDelete={() => deleteSel({ t: 'item', id: selItem.id })}
                onCopy={() => {
                  const c = { ...selItem, id: nextId('i', floor.items), x: selItem.x + 1, y: selItem.y + 1 };
                  editFloor((f) => ({ ...f, items: [...f.items, placeItem(f, c)] }));
                  setSel({ t: 'item', id: c.id });
                }}
              />
            ) : selDim ? (
              <DimPanel dim={selDim} units={units} onChange={(p) => patch('dims', selDim.id, p)} onDelete={() => deleteSel({ t: 'dim', id: selDim.id })} />
            ) : selNote ? (
              <NotePanel note={selNote} units={units} onChange={(p) => patch('notes', selNote.id, p)} onDelete={() => deleteSel({ t: 'note', id: selNote.id })} />
            ) : selLine ? (
              <LinePanel line={selLine} units={units} onChange={(p) => patch('lines', selLine.id, p)} onDelete={() => deleteSel({ t: 'line', id: selLine.id })} />
            ) : selMark ? (
              <MarkerPanel mark={selMark} floor={floor} north={doc.north} onDelete={() => deleteSel({ t: 'mark', id: selMark.id })} />
            ) : (
              <PlanPanel
                doc={doc}
                floor={floor}
                onDoc={(d) => change(d.wallT !== doc.wallT ? { ...d, floors: d.floors.map((f) => withRooms(f, f.rooms, d.wallT)) } : d)}
                onFloor={(p) => editFloor((f) => ({ ...f, ...p }))}
                onRebuild={async () => {
                  if (!floor.autoWalls && floor.walls.some((w) => w.fromRoom) && !(await ask('Build the room walls again? Hand edits to those walls are replaced. Walls you drew yourself are kept.', 'Rebuild walls'))) return;
                  editFloor((f) => rebuildWalls(f, docRef.current.wallT));
                  say('Room walls rebuilt; they follow the rooms again');
                }}
                onDeleteFloor={
                  doc.floors.length > 1
                    ? async () => {
                        if (!(await ask(`Delete ${floor.name}? Undo brings it back.`, 'Delete floor'))) return;
                        const rest = doc.floors.filter((f) => f.id !== floor.id);
                        change({ ...doc, floors: rest });
                        setFid(rest[0]!.id);
                      }
                    : null
                }
              />
            ))}
          {tab === 'add' && (
            <AddPanel
              units={units}
              placing={placing}
              nextTo={selRoom?.label ?? null}
              onPlace={(k) => {
                setPlacing(k);
                if (k) {
                  step(setTool(draftRef.current, 'select'));
                  setPlacing(k);
                  say(`Click on the plan to place: ${k.startsWith('marker:') ? 'marker' : FURNITURE[k]!.label}`);
                }
              }}
              onAddRoom={addRoom}
            />
          )}
          {tab === 'vastu' && <VastuPanel floor={floor} north={doc.north} onSelect={(s) => { setSel(s); setTab('props'); }} />}
          {tab === 'check' && <CheckPanel floor={floor} onSelect={(s) => { setSel(s); setTab('props'); }} onJoin={() => run([{ k: 'join' }])} />}
        </aside>
      </div>
    </div>
  );
}
