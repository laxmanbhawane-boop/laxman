import { useMemo, useState } from 'react';
import {
  centreLength, checkPlan, LINE_KINDS, overlappingWalls, type Dim, type Line, type LineKind, type Note, formatArea, formatLength, judgeItem, judgeMarker, judgeRoom, parseRoomSize, ROOM_RULES, roomSizes, ZONE_NAME,
  type Floor, type Item, type Marker, type PlanDoc, type Room, type RoomType, type Sel, type Units, type Wall,
} from '../geometry';
import { FURNITURE, LINE_STYLES, MARKERS, safeColour, WALL_TYPES } from '../library';
import { LengthInput, SizeInput } from './inputs';

const TYPES = Object.keys(ROOM_RULES) as RoomType[];
const VERDICT_NAME = { good: 'Good', ok: 'Acceptable', avoid: 'Avoid' } as const;
const CUT = { structural: ['avoid', 'Do not cut'], heavy: ['ok', 'Cut only with care'], light: ['good', 'Can be cut'], easy: ['good', 'Easy to cut'] } as const;

export function Verdict({ v }: { v: 'good' | 'ok' | 'avoid' }) {
  return <span className={`tag ${v}`}>{VERDICT_NAME[v]}</span>;
}

export function RoomPanel({ room, floor, units, onChange, onDelete }: { room: Room; floor: Floor; units: Units; onChange: (p: Partial<Room>) => void; onDelete: () => void }) {
  const s = roomSizes(room, floor.walls);
  return (
    <section aria-label="Selected room">
      <h2>Room</h2>
      <label className="field"><span>Name</span><input value={room.label} onChange={(e) => onChange({ label: e.target.value.slice(0, 60) })} /></label>
      <label className="field">
        <span>Type</span>
        <select value={room.type} onChange={(e) => onChange({ type: e.target.value as RoomType })}>
          {TYPES.map((t) => <option key={t} value={t}>{ROOM_RULES[t].label}</option>)}
        </select>
      </label>
      <SizeInput label="Inside size (W x L)" w={room.w} h={room.h} units={units} onChange={(w, h) => onChange({ w, h })} />
      <div className="pair">
        <LengthInput label="Left (X)" value={room.x} units={units} onChange={(x) => onChange({ x })} />
        <LengthInput label="Top (Y)" value={room.y} units={units} onChange={(y) => onChange({ y })} />
      </div>
      <p className="muted small">
        Wall centre {formatLength(s.centre.w, units)} × {formatLength(s.centre.h, units)} · outside {formatLength(s.outside.w, units)} × {formatLength(s.outside.h, units)} · carpet {formatArea(room.w * room.h, units)}
      </p>
      <label className="check">
        <input type="checkbox" checked={!!room.noWalls} onChange={(e) => onChange({ noWalls: e.target.checked || undefined })} />
        Open area with no outer walls (balcony, terrace)
      </label>
      <p className="muted">{ROOM_RULES[room.type].tip}</p>
      {!floor.autoWalls && <p className="muted small">Walls are edited by hand on this floor, so they stay put when you change the room.</p>}
      <button type="button" className="danger" onClick={onDelete}>Delete room</button>
    </section>
  );
}

export function WallPanel({ wall, units, onChange, onLength, onDelete }: { wall: Wall; units: Units; onChange: (p: Partial<Wall>) => void; onLength: (len: number) => void; onDelete: () => void }) {
  const T = wall.type ? WALL_TYPES[wall.type] : undefined;
  const cut = T ? CUT[T.cut] : null;
  return (
    <section aria-label="Selected wall">
      <h2>Wall</h2>
      <label className="field">
        <span>Type</span>
        <select value={wall.type ?? ''} onChange={(e) => {
          const k = e.target.value;
          const def = WALL_TYPES[k];
          onChange(def ? { type: k, t: def.t } : { type: undefined });
        }}>
          <option value="">Not set</option>
          {Object.entries(WALL_TYPES).map(([k, d]) => <option key={k} value={k}>{d.label}</option>)}
        </select>
      </label>
      <div className="pair">
        <LengthInput label={wall.bulge ? 'Length, end to end' : 'Length (centre line)'} value={Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1)} units={units} min={0.05} onChange={onLength} />
        <LengthInput label="Thickness" value={wall.t} units={units} min={1 / 48} onChange={(t) => onChange({ t })} />
      </div>
      <div className="pair">
        <LengthInput label="Curve depth (0 = straight)" value={wall.bulge ?? 0} units={units} onChange={(b) => onChange({ bulge: Math.abs(b) < 0.02 ? undefined : b })} />
        <div className="field">
          <span>&nbsp;</span>
          <button type="button" className="ghost" onClick={() => onChange({ bulge: wall.bulge ? -wall.bulge : Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1) * 0.25 })}>{wall.bulge ? 'Bow the other way' : 'Make it curved'}</button>
        </div>
      </div>
      {wall.bulge ? <p className="muted small">Along the curve: {formatLength(centreLength(wall), units)}</p> : null}
      {T && cut && (
        <p className="advice"><span className={`tag ${cut[0]}`}>{cut[1]}</span> {T.advice}</p>
      )}
      {wall.fromRoom && <p className="muted small">Built from the room outlines.</p>}
      <button type="button" className="danger" onClick={onDelete}>Delete wall</button>
    </section>
  );
}

export function ItemPanel({ item, floor, north, units, onChange, onDelete, onCopy }: { item: Item; floor: Floor; north: number; units: Units; onChange: (p: Partial<Item>) => void; onDelete: () => void; onCopy: () => void }) {
  const F = FURNITURE[item.kind];
  const v = judgeItem({ rooms: floor.rooms, north }, item);
  if (!F) return null;
  const turn = (d: number) => onChange({ rot: (((item.rot + d) % 360) + 360) % 360 });
  return (
    <section aria-label="Selected item">
      <h2>{F.label}</h2>
      <label className="field"><span>Name</span><input value={item.label ?? F.label} onChange={(e) => onChange({ label: e.target.value.slice(0, 60) || undefined })} /></label>
      <SizeInput label="Size (W x D)" w={item.w} h={item.d} units={units} onChange={(w, d) => onChange({ w, d })} />
      <div className="row">
        <button type="button" className="ghost" onClick={() => turn(-90)} aria-label="Turn left 90 degrees">⟲ 90°</button>
        <button type="button" className="ghost" onClick={() => turn(-15)} aria-label="Turn left 15 degrees">⟲ 15°</button>
        <button type="button" className="ghost" onClick={() => turn(15)} aria-label="Turn right 15 degrees">15° ⟳</button>
        <button type="button" className="ghost" onClick={() => turn(90)} aria-label="Turn right 90 degrees">90° ⟳</button>
      </div>
      <div className="pair">
        <label className="field"><span>Angle (°)</span><input type="number" step={1} value={Math.round(item.rot * 100) / 100} onChange={(e) => onChange({ rot: (((Number(e.target.value) || 0) % 360) + 360) % 360 })} /></label>
        <label className="field"><span>Colour</span><input type="color" value={safeColour(item.colour, F.colour).length === 7 ? safeColour(item.colour, F.colour) : '#cfd8dc'} onChange={(e) => onChange({ colour: e.target.value })} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={!!item.flip} onChange={(e) => onChange({ flip: e.target.checked || undefined })} /> Mirror (hinge on the other side)</label>
      {v && <p className="advice"><Verdict v={v.verdict} /> {v.where}.</p>}
      <p className="muted">{F.tip}</p>
      <div className="row">
        <button type="button" className="ghost" onClick={onCopy}>Copy</button>
        <button type="button" className="danger" onClick={onDelete}>Delete</button>
      </div>
    </section>
  );
}

export function DimPanel({ dim, units, onChange, onDelete }: { dim: Dim; units: Units; onChange: (p: Partial<Dim>) => void; onDelete: () => void }) {
  return (
    <section aria-label="Selected dimension">
      <h2>Dimension</h2>
      <p className="big">{formatLength(Math.hypot(dim.x2 - dim.x1, dim.y2 - dim.y1), units)}</p>
      <LengthInput label="Distance from the measured points (minus for the other side)" value={dim.off} units={units} onChange={(off) => onChange({ off })} />
      <button type="button" className="danger" onClick={onDelete}>Delete dimension</button>
    </section>
  );
}

export function NotePanel({ note, units, onChange, onDelete }: { note: Note; units: Units; onChange: (p: Partial<Note>) => void; onDelete: () => void }) {
  return (
    <section aria-label="Selected note">
      <h2>Note</h2>
      <label className="field"><span>Text</span><textarea rows={3} value={note.text} onChange={(e) => onChange({ text: e.target.value.slice(0, 500) || ' ' })} autoFocus /></label>
      <LengthInput label="Letter height" value={note.size} units={units} min={0.2} onChange={(size) => onChange({ size: Math.min(10, size) })} />
      <p className="muted small">Drag the note to move it.</p>
      <button type="button" className="danger" onClick={onDelete}>Delete note</button>
    </section>
  );
}

export function LinePanel({ line, units, onChange, onDelete }: { line: Line; units: Units; onChange: (p: Partial<Line>) => void; onDelete: () => void }) {
  return (
    <section aria-label="Selected service run">
      <h2>{LINE_STYLES[line.kind].label}</h2>
      <label className="field">
        <span>Kind</span>
        <select value={line.kind} onChange={(e) => onChange({ kind: e.target.value as LineKind })}>
          {LINE_KINDS.map((k) => <option key={k} value={k}>{LINE_STYLES[k].label}</option>)}
        </select>
      </label>
      <p className="muted">Length {formatLength(Math.hypot(line.x2 - line.x1, line.y2 - line.y1), units)}</p>
      <button type="button" className="danger" onClick={onDelete}>Delete run</button>
    </section>
  );
}

export function MarkerPanel({ mark, floor, north, onDelete }: { mark: Marker; floor: Floor; north: number; onDelete: () => void }) {
  const M = MARKERS[mark.kind];
  const v = judgeMarker({ rooms: floor.rooms, north }, mark);
  if (!M) return null;
  return (
    <section aria-label="Selected marker">
      <h2>{M.label}</h2>
      {v && <p className="advice"><Verdict v={v.verdict} /> {v.where}.</p>}
      <p className="muted">{M.tip}</p>
      <button type="button" className="danger" onClick={onDelete}>Delete marker</button>
    </section>
  );
}

export function PlanPanel({ doc, floor, onDoc, onFloor, onRebuild, onDeleteFloor }: {
  doc: PlanDoc; floor: Floor; onDoc: (d: PlanDoc) => void; onFloor: (p: Partial<Floor>) => void; onRebuild: () => void; onDeleteFloor: (() => void) | null;
}) {
  return (
    <>
      <section>
        <h2>This floor</h2>
        <label className="field"><span>Name</span><input value={floor.name} onChange={(e) => onFloor({ name: e.target.value.slice(0, 60) || 'Floor' })} /></label>
        <LengthInput label="Floor to floor height" value={floor.height} units={doc.units} min={6} onChange={(height) => onFloor({ height })} />
        <label className="check">
          <input type="checkbox" checked={floor.autoWalls} onChange={(e) => (e.target.checked ? onRebuild() : onFloor({ autoWalls: false }))} />
          Walls follow the rooms
        </label>
        <p className="muted small">
          {floor.autoWalls
            ? 'Changing a room rebuilds its walls. Trimming or deleting one of those walls turns this off, so your edit is kept.'
            : 'Walls stay as you edited them. Tick the box to build the room walls again (walls you drew yourself are kept).'}
        </p>
        {onDeleteFloor && <button type="button" className="danger" onClick={onDeleteFloor}>Delete this floor</button>}
      </section>
      <section>
        <h2>Plan</h2>
        <label className="field">
          <span>Flat number (for Compare flats and numerology)</span>
          <input value={doc.flatNo ?? ''} placeholder="D 1301" onChange={(e) => onDoc({ ...doc, flatNo: e.target.value.slice(0, 20) || undefined })} />
        </label>
        <LengthInput label="Outer wall thickness" value={doc.wallT} units={doc.units} min={1 / 12} onChange={(wallT) => onDoc({ ...doc, wallT })} />
        <label className="field">
          <span>North (degrees clockwise from the top)</span>
          <input type="number" min={0} max={359} value={doc.north} onChange={(e) => onDoc({ ...doc, north: (((Number(e.target.value) || 0) % 360) + 360) % 360 })} />
        </label>
        <label className="field">
          <span>Units</span>
          <select value={doc.units} onChange={(e) => onDoc({ ...doc, units: e.target.value as Units })}>
            <option value="ft">Feet and inches</option>
            <option value="m">Metric (mm, m)</option>
          </select>
        </label>
      </section>
    </>
  );
}

export function AddPanel({ units, placing, onPlace, onAddRoom, nextTo }: {
  units: Units; placing: string | null; onPlace: (kind: string | null) => void; onAddRoom: (type: RoomType, w: number, h: number) => void; nextTo: string | null;
}) {
  const [type, setType] = useState<RoomType>('bed');
  const [size, setSize] = useState("10'x10'");
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const m = new Map<string, [string, string][]>();
    const s = q.trim().toLowerCase();
    for (const [k, f] of Object.entries(FURNITURE)) {
      if (s && !f.label.toLowerCase().includes(s) && !f.group.toLowerCase().includes(s)) continue;
      m.set(f.group, [...(m.get(f.group) ?? []), [k, f.label]]);
    }
    const marks = Object.entries(MARKERS).filter(([, d]) => !s || d.label.toLowerCase().includes(s)).map(([k, d]) => [`marker:${k}`, d.label] as [string, string]);
    if (marks.length) m.set('Vastu markers', marks);
    return [...m.entries()];
  }, [q]);
  const parsed = parseRoomSize(size, units);
  return (
    <>
      <section>
        <h2>Add a room</h2>
        <div className="pair">
          <label className="field">
            <span>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value as RoomType)}>
              {TYPES.map((t) => <option key={t} value={t}>{ROOM_RULES[t].label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Inside size</span>
            <input value={size} onChange={(e) => setSize(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && parsed && onAddRoom(type, parsed.w, parsed.h)} aria-invalid={!parsed} />
          </label>
        </div>
        <button type="button" onClick={() => parsed && onAddRoom(type, parsed.w, parsed.h)} disabled={!parsed}>Add {nextTo ? `next to ${nextTo}` : 'room'}</button>
        <p className="muted small">Or use the Room tool and click two corners, or type ROOM.</p>
      </section>
      <section>
        <h2>Furniture, fittings and markers</h2>
        <input type="search" placeholder="Search: bed, stove, window…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the library" />
        {placing && (
          <p className="banner small">
            Click on the plan to place it. Esc or <button type="button" className="linkish" onClick={() => onPlace(null)}>stop</button> when done.
          </p>
        )}
        {groups.map(([g, items]) => (
          <details key={g} open={!!q || g === 'Doors and windows'}>
            <summary>{g} <span className="muted">({items.length})</span></summary>
            <div className="chips">
              {items.map(([k, label]) => (
                <button type="button" key={k} className={placing === k ? 'chip on' : 'chip'} aria-pressed={placing === k} onClick={() => onPlace(placing === k ? null : k)}>{label}</button>
              ))}
            </div>
          </details>
        ))}
      </section>
    </>
  );
}

export function VastuPanel({ floor, north, onSelect }: { floor: Floor; north: number; onSelect: (s: Sel) => void }) {
  const ctx = { rooms: floor.rooms, north };
  const rooms = floor.rooms.map((r) => ({ r, v: judgeRoom(ctx, r) })).filter((x) => x.v);
  const items = floor.items.map((i) => ({ i, v: judgeItem(ctx, i) })).filter((x) => x.v);
  const marks = floor.marks.map((m) => ({ m, v: judgeMarker(ctx, m) })).filter((x) => x.v);
  if (!rooms.length) return <section><p className="muted">Add rooms to see where each one falls.</p></section>;
  const count = (k: 'good' | 'ok' | 'avoid') => [...rooms, ...items, ...marks].filter((x) => x.v!.verdict === k).length;
  return (
    <>
      <section>
        <p className="summary"><Verdict v="good" /> {count('good')} <Verdict v="ok" /> {count('ok')} <Verdict v="avoid" /> {count('avoid')}</p>
      </section>
      <section>
        <h2>Rooms</h2>
        <ul className="verdicts">
          {rooms.map(({ r, v }) => (
            <li key={r.id}>
              <button type="button" className="linkish" onClick={() => onSelect({ t: 'room', id: r.id })}>{r.label}</button>
              <Verdict v={v!.verdict} />
              <small>{ZONE_NAME[v!.zone]}</small>
            </li>
          ))}
        </ul>
      </section>
      {items.length > 0 && (
        <section>
          <h2>Furniture</h2>
          <ul className="verdicts">
            {items.map(({ i, v }) => (
              <li key={i.id}>
                <button type="button" className="linkish" onClick={() => onSelect({ t: 'item', id: i.id })}>{i.label ?? FURNITURE[i.kind]!.label}</button>
                <Verdict v={v!.verdict} />
                <small>{v!.where}</small>
              </li>
            ))}
          </ul>
        </section>
      )}
      {marks.length > 0 && (
        <section>
          <h2>Markers</h2>
          <ul className="verdicts">
            {marks.map(({ m, v }) => (
              <li key={m.id}>
                <button type="button" className="linkish" onClick={() => onSelect({ t: 'mark', id: m.id })}>{MARKERS[m.kind]!.label}</button>
                <Verdict v={v!.verdict} />
                <small>{v!.where}</small>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function CheckPanel({ floor, onSelect, onJoin }: { floor: Floor; onSelect: (s: Sel) => void; onJoin: () => void }) {
  const issues = checkPlan(floor);
  const joinable = overlappingWalls(floor.walls).filter((o) => o.sameLine).length;
  const kindOf = (id: string): Sel['t'] | null =>
    floor.walls.some((w) => w.id === id) ? 'wall' : floor.rooms.some((r) => r.id === id) ? 'room' : null;
  return (
    <section>
      <h2>Drawing check</h2>
      {joinable > 0 && (
        <p className="banner small">
          {joinable} pair{joinable > 1 ? 's' : ''} of walls lie on top of each other. <button type="button" onClick={onJoin}>Join overlapping walls</button>
        </p>
      )}
      {issues.length ? (
        <ul className="issues">
          {issues.map((i, k) => {
            const t = kindOf(i.ids[0] ?? '');
            return (
              <li key={k}>
                {t ? <button type="button" className="linkish" onClick={() => onSelect({ t, id: i.ids[0]! })}>{i.message}</button> : i.message}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="clean">All clean: every room edge meets a wall face, and no wall cuts into a room.</p>
      )}
    </section>
  );
}
