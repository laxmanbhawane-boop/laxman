import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import {
  arcOf, DIRS, formatArea, formatLength, judgeItem, judgeMarker, judgeRoom, planBox, roomSizes, ROOM_RULES, ZONE_NAME, type Zone, wallCorners, wallOutline, type Dim, type Floor, type Pt, type Sel, type Snap, type Units,
} from '../geometry';
import { FURNITURE, LINE_STYLES, MARKERS, safeColour, symbolMarkup, WALL_TYPES } from '../library';

export type SizeMode = 'inside' | 'centre' | 'outside';

export interface Hit {
  t: Sel['t'];
  id: string;
}

export interface Preview {
  /** Rubber band from the last point to the cursor while drawing walls or measuring. */
  line?: { a: Pt; b: Pt; label: string };
  /** Rectangle while drawing a room. */
  rect?: { x: number; y: number; w: number; h: number; label: string };
  /** The wall a trim, extend or erase click would act on. */
  wallId?: string;
  snap?: Snap | null;
}

interface Props {
  floor: Floor;
  units: Units;
  north: number;
  selected: Sel | null;
  sizeMode: SizeMode;
  preview: Preview;
  cursor: string;
  /** Show the Vastu direction grid and verdicts on rooms; show names on furniture. */
  show: { vastu: boolean; labels: boolean };
  /** Pointer events in plan feet. `hit` is the object under the pointer, if any. */
  onDown: (p: Pt, hit: Hit | null, e: RPointerEvent) => void;
  onMove: (p: Pt, e: RPointerEvent) => void;
  onUp: (p: Pt, e: RPointerEvent) => void;
}

export interface PlanViewHandle {
  fit: () => void;
  /** Plan feet per screen pixel, for snap distances. */
  ftPerPx: () => number;
}

interface View {
  cx: number;
  cy: number;
  /** Screen pixels per foot. */
  k: number;
}

const PAL = { line: 'var(--sym-line)', paper: 'var(--bg)', wall: 'var(--wall)' };
const VERDICT = { good: 'var(--good)', ok: 'var(--ok)', avoid: 'var(--bad)' };
const VERDICT_NAME = { good: 'Good', ok: 'Acceptable', avoid: 'Avoid' };
/** Tints for the eight directions, as in the prototype's Vastu grid. */
const ZONE_TINT: Record<Exclude<Zone, 'C'>, string> = {
  N: '#4f86e8', NE: '#2f9fd0', E: '#e8a92c', SE: '#ef6b45', S: '#de4d4d', SW: '#8d6e63', W: '#6f7f9e', NW: '#8e9aab',
};

/** The eight direction wedges and the centre square of a box, as zoneOf() divides it. */
function zoneShapes(box: { x: number; y: number; w: number; h: number }, north: number) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const P = (u: number, v: number) => `${cx + (u * box.w) / 2},${cy + (v * box.h) / 2}`;
  // A point on the edge of the [-1,1] square in the direction of a drawing bearing.
  const ray = (deg: number) => {
    const r = (deg * Math.PI) / 180;
    const u = Math.sin(r);
    const v = -Math.cos(r);
    const k = 1 / Math.max(Math.abs(u), Math.abs(v));
    return [u * k, v * k] as const;
  };
  return DIRS.map((z, i) => {
    const mid = north + i * 45;
    const a = mid - 22.5;
    const b = mid + 22.5;
    const pts = [P(0, 0), P(...ray(a))];
    // Corners of the square lie at bearings 45, 135, 225, 315.
    for (const c of [45, 135, 225, 315]) {
      let d = c;
      while (d < a) d += 360;
      if (d < b) pts.push(P(...ray(d)));
    }
    pts.push(P(...ray(b)));
    const [lu, lv] = ray(mid);
    return { z: z as Exclude<Zone, 'C'>, points: pts.join(' '), label: { x: cx + (lu * 0.78 * box.w) / 2, y: cy + (lv * 0.78 * box.h) / 2 } };
  });
}

function bounds(f: Floor): { x0: number; y0: number; x1: number; y1: number } | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x: number, y: number) => {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  };
  for (const r of f.rooms) { add(r.x, r.y); add(r.x + r.w, r.y + r.h); }
  for (const w of f.walls) {
    const a = arcOf(w);
    if (a) {
      add(a.mid.x - w.t, a.mid.y - w.t); add(a.mid.x + w.t, a.mid.y + w.t);
      add(w.x1, w.y1); add(w.x2, w.y2);
    } else for (const [x, y] of wallCorners(w)) add(x, y);
  }
  for (const l of f.lines) { add(l.x1, l.y1); add(l.x2, l.y2); }
  for (const n of f.notes) add(n.x, n.y);
  for (const i of f.items) { add(i.x - i.w / 2, i.y - i.d / 2); add(i.x + i.w / 2, i.y + i.d / 2); }
  return x0 === Infinity ? null : { x0, y0, x1, y1 };
}

export const PlanView = forwardRef<PlanViewHandle, Props>(function PlanView(props, ref) {
  const { floor, units, north, selected, sizeMode, preview, cursor, show, onDown, onMove, onUp } = props;
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [view, setView] = useState<View>({ cx: 15, cy: 15, k: 20 });
  const pan = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; k: number } | null>(null);

  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 800, h: el.clientHeight || 600 }));
    ro.observe(el);
    setSize({ w: el.clientWidth || 800, h: el.clientHeight || 600 });
    return () => ro.disconnect();
  }, []);

  const fit = useCallback(() => {
    const b = bounds(floor) ?? { x0: 0, y0: 0, x1: 30, y1: 30 };
    const m = 3;
    const k = Math.max(2, Math.min(200, Math.min(size.w / (b.x1 - b.x0 + 2 * m), size.h / (b.y1 - b.y0 + 2 * m))));
    setView({ cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, k });
  }, [floor, size]);

  // Frame the floor when it is first shown or the window size changes.
  const framed = useRef<string>('');
  useEffect(() => {
    const key = `${floor.id}|${size.w}|${size.h}`;
    if (framed.current !== key) {
      framed.current = key;
      fit();
    }
  }, [floor.id, size, fit]);

  useImperativeHandle(ref, () => ({ fit, ftPerPx: () => 1 / view.k }), [fit, view.k]);

  const vb = { x: view.cx - size.w / 2 / view.k, y: view.cy - size.h / 2 / view.k, w: size.w / view.k, h: size.h / view.k };
  const toPlan = (e: { clientX: number; clientY: number }): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return { x: vb.x + (e.clientX - r.left) / view.k, y: vb.y + (e.clientY - r.top) / view.k };
  };

  const zoomAt = (clientX: number, clientY: number, factor: number) => {
    const r = svg.current!.getBoundingClientRect();
    setView((v) => {
      const k = Math.max(2, Math.min(400, v.k * factor));
      const px = clientX - r.left - size.w / 2;
      const py = clientY - r.top - size.h / 2;
      // Keep the point under the pointer still.
      return { k, cx: v.cx + px / v.k - px / k, cy: v.cy + py / v.k - py / k };
    });
  };

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
      else setView((v) => ({ ...v, cx: v.cx + e.deltaX / v.k }));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });

  const hitOf = (t: EventTarget | null): Hit | null => {
    const el = (t as Element | null)?.closest?.('[data-hit]');
    const v = el?.getAttribute('data-hit');
    if (!v) return null;
    const i = v.indexOf(':');
    return { t: v.slice(0, i) as Hit['t'], id: v.slice(i + 1) };
  };

  const down = (e: RPointerEvent<SVGSVGElement>) => {
    svg.current?.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch') {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.current.size === 2) {
        const [a, b] = [...touches.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
        pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), k: view.k };
        pan.current = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, cx: view.cx, cy: view.cy };
        return;
      }
    }
    const hit = hitOf(e.target);
    if (e.button === 1 || (e.button === 0 && !hit && cursor === 'grab')) {
      pan.current = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy };
      return;
    }
    onDown(toPlan(e), hit, e);
  };
  const move = (e: RPointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch' && touches.current.has(e.pointerId)) touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && touches.current.size === 2) {
      const [a, b] = [...touches.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const k = Math.max(2, Math.min(400, (pinch.current.k * d) / pinch.current.d));
      const p0 = pan.current!;
      setView({ k, cx: p0.cx - ((a.x + b.x) / 2 - p0.x) / k, cy: p0.cy - ((a.y + b.y) / 2 - p0.y) / k });
      return;
    }
    if (pan.current) {
      const p0 = pan.current;
      setView((v) => ({ ...v, cx: p0.cx - (e.clientX - p0.x) / v.k, cy: p0.cy - (e.clientY - p0.y) / v.k }));
      return;
    }
    onMove(toPlan(e), e);
  };
  const up = (e: RPointerEvent<SVGSVGElement>) => {
    touches.current.delete(e.pointerId);
    if (touches.current.size < 2) pinch.current = null;
    if (pan.current) {
      pan.current = null;
      return;
    }
    onUp(toPlan(e), e);
  };

  const px = 1 / view.k; // one screen pixel in feet
  const fs = (n: number) => n * px; // font size from screen pixels
  const sel = (t: Hit['t'], id: string) => selected?.t === t && selected.id === id;
  const ctx = { rooms: floor.rooms, north };
  const box = planBox(floor.rooms);

  return (
    <svg
      ref={svg}
      className={`plan cur-${cursor}`}
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      role="img"
      aria-label={`Floor plan, ${floor.name}: ${floor.rooms.length} rooms, ${floor.walls.length} walls, ${floor.items.length} items`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
    >
      <defs>
        <pattern id="grid1" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M1 0H0V1" fill="none" stroke="var(--grid)" strokeWidth={px} />
        </pattern>
        <pattern id="hatch-brick" width={0.4} height={0.4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={0.4} height={0.4} fill="#d9906f" />
          <line x1={0} y1={0} x2={0} y2={0.4} stroke="#8d3b2b" strokeWidth={0.07} />
        </pattern>
        <pattern id="hatch-aac" width={0.4} height={0.4} patternUnits="userSpaceOnUse">
          <rect width={0.4} height={0.4} fill="#e6dfcc" />
          <circle cx={0.2} cy={0.2} r={0.05} fill="#9b927e" />
        </pattern>
      </defs>
      {view.k > 6 && <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="url(#grid1)" pointerEvents="none" />}
      {show.vastu && box && (
        <g pointerEvents="none" className="zones">
          {zoneShapes(box, north).map((s) => (
            <polygon key={s.z} points={s.points} fill={ZONE_TINT[s.z]} fillOpacity={0.1} stroke={ZONE_TINT[s.z]} strokeOpacity={0.35} strokeWidth={px} strokeDasharray={`${4 * px} ${4 * px}`} />
          ))}
          <rect x={box.x + box.w / 3} y={box.y + box.h / 3} width={box.w / 3} height={box.h / 3} fill="#d4a017" fillOpacity={0.08} stroke="#b8860b" strokeWidth={1.5 * px} strokeDasharray={`${5 * px} ${4 * px}`} />
          <text x={box.x + box.w / 2} y={box.y + box.h / 2} textAnchor="middle" fontSize={fs(11)} className="zone-c">Brahmasthan</text>
          {zoneShapes(box, north).map((s) => (
            <text key={s.z} x={s.label.x} y={s.label.y} textAnchor="middle" dominantBaseline="middle" fontSize={fs(16)} fill={ZONE_TINT[s.z]} className="zone-l">{s.z}</text>
          ))}
        </g>
      )}

      {floor.rooms.map((r) => (
        <rect key={r.id} data-hit={`room:${r.id}`} x={r.x} y={r.y} width={r.w} height={r.h} fill={ROOM_RULES[r.type].colour} fillOpacity={0.5} className={sel('room', r.id) ? 'room sel' : 'room'} strokeWidth={2 * px} strokeDasharray={`${6 * px} ${4 * px}`} />
      ))}

      {floor.walls.map((w) => (
        <path
          key={w.id}
          data-hit={`wall:${w.id}`}
          d={wallOutline(w)}
          style={sel('wall', w.id) || preview.wallId === w.id ? undefined : w.type?.startsWith('brick') ? { fill: 'url(#hatch-brick)' } : w.type?.startsWith('aac') ? { fill: 'url(#hatch-aac)' } : undefined}
          className={`wall${sel('wall', w.id) ? ' sel' : ''}${preview.wallId === w.id ? ' target' : ''}${w.type && WALL_TYPES[w.type]?.cut === 'structural' ? ' rcc' : ''}`}
          strokeWidth={2 * px}
        />
      ))}

      {floor.lines.map((l) => {
        const S = LINE_STYLES[l.kind];
        return (
          <g key={l.id} data-hit={`line:${l.id}`} className="run">
            <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="transparent" strokeWidth={10 * px} />
            <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={S.colour} strokeWidth={(sel('line', l.id) ? S.width + 2 : S.width) * px}
              strokeDasharray={S.dash ? S.dash.split(' ').map((n) => Number(n) * px).join(' ') : undefined} strokeLinecap="round" />
            <text x={(l.x1 + l.x2) / 2} y={(l.y1 + l.y2) / 2 - 4 * px} fontSize={fs(10)} textAnchor="middle" fill={S.colour} fontWeight={700} pointerEvents="none">{S.tag}</text>
          </g>
        );
      })}

      {floor.items.map((it) => {
        const F = FURNITURE[it.kind];
        if (!F) return null;
        const v = judgeItem(ctx, it);
        return (
          <g key={it.id} data-hit={`item:${it.id}`} transform={`translate(${it.x} ${it.y}) rotate(${it.rot})${it.flip ? ' scale(-1 1)' : ''}`} className={sel('item', it.id) ? 'item sel' : 'item'}>
            <g dangerouslySetInnerHTML={{ __html: symbolMarkup(F.draw, it.w, it.d, safeColour(it.colour, F.colour), view.k, PAL) }} />
            {sel('item', it.id) && <rect x={-it.w / 2 - 3 * px} y={-it.d / 2 - 3 * px} width={it.w + 6 * px} height={it.d + 6 * px} fill="none" stroke="var(--sel)" strokeWidth={2 * px} strokeDasharray={`${5 * px} ${3 * px}`} />}
            {v && <circle cx={it.w / 2 - 6 * px} cy={-it.d / 2 + 6 * px} r={4 * px} fill={VERDICT[v.verdict]} stroke="#fff" strokeWidth={px} />}
          </g>
        );
      })}

      {floor.marks.map((m) => {
        const M = MARKERS[m.kind];
        if (!M) return null;
        const v = judgeMarker(ctx, m);
        const r = 11 * px;
        return (
          <g key={m.id} data-hit={`mark:${m.id}`} transform={`translate(${m.x} ${m.y})`} className="mark">
            <circle r={r} fill={v ? VERDICT[v.verdict] : 'var(--muted)'} stroke={sel('mark', m.id) ? 'var(--sel)' : '#fff'} strokeWidth={(sel('mark', m.id) ? 3 : 1.5) * px} />
            <text y={4 * px} textAnchor="middle" fontSize={fs(11)} fill="#fff" fontWeight={700} pointerEvents="none">{M.label.slice(0, 2)}</text>
          </g>
        );
      })}

      {show.labels && floor.items.map((it) => {
        const F = FURNITURE[it.kind];
        if (!F || view.k < 9 || F.draw === 'door' || F.draw === 'ddoor') return null;
        return (
          <text key={it.id} x={it.x} y={it.y} textAnchor="middle" dominantBaseline="middle" fontSize={fs(10)} className="item-l" pointerEvents="none">
            {it.label ?? F.label}
          </text>
        );
      })}

      {floor.rooms.map((r) => {
        const s = roomSizes(r, floor.walls)[sizeMode];
        const f = Math.min(fs(13), r.w / 8, r.h / 3);
        if (f * view.k < 6) return null;
        const v = show.vastu ? judgeRoom(ctx, r) : null;
        const lines = v ? 3 : 2;
        const y0 = r.y + r.h / 2 - ((lines - 1) * f * 1.15) / 2 + f * 0.35;
        return (
          <g key={r.id} className="label" style={{ fontSize: f }} pointerEvents="none">
            <text x={r.x + r.w / 2} y={y0} textAnchor="middle">{r.label}</text>
            <text x={r.x + r.w / 2} y={y0 + f * 1.15} textAnchor="middle" className="size">
              {formatLength(s.w, units)} × {formatLength(s.h, units)} · {formatArea(r.w * r.h, units)}
            </text>
            {v && (
              <text x={r.x + r.w / 2} y={y0 + f * 2.3} textAnchor="middle" className="verdict" fill={VERDICT[v.verdict]} aria-label={`${ZONE_NAME[v.zone]}: ${VERDICT_NAME[v.verdict]}`}>
                {v.zone} · {VERDICT_NAME[v.verdict]}
              </text>
            )}
          </g>
        );
      })}

      {floor.dims.map((d) => <DimLine key={d.id} d={d} px={px} units={units} selected={sel('dim', d.id)} />)}

      {floor.notes.map((n) => (
        <text key={n.id} data-hit={`note:${n.id}`} x={n.x} y={n.y} fontSize={n.size} className={sel('note', n.id) ? 'note sel' : 'note'}>
          {n.text.split('\n').map((t, i) => <tspan key={i} x={n.x} dy={i ? n.size * 1.25 : 0}>{t}</tspan>)}
        </text>
      ))}

      {preview.rect && (
        <g pointerEvents="none">
          <rect x={preview.rect.x} y={preview.rect.y} width={preview.rect.w} height={preview.rect.h} className="ghost" strokeWidth={2 * px} strokeDasharray={`${6 * px} ${4 * px}`} />
          <text x={preview.rect.x + preview.rect.w / 2} y={preview.rect.y - 6 * px} textAnchor="middle" fontSize={fs(12)} className="tip">{preview.rect.label}</text>
        </g>
      )}
      {preview.line && (
        <g pointerEvents="none">
          <line x1={preview.line.a.x} y1={preview.line.a.y} x2={preview.line.b.x} y2={preview.line.b.y} className="ghost" strokeWidth={2 * px} strokeDasharray={`${6 * px} ${4 * px}`} />
          <text x={(preview.line.a.x + preview.line.b.x) / 2} y={(preview.line.a.y + preview.line.b.y) / 2 - 8 * px} textAnchor="middle" fontSize={fs(12)} className="tip">{preview.line.label}</text>
        </g>
      )}
      {preview.snap && (
        <g transform={`translate(${preview.snap.x} ${preview.snap.y})`} pointerEvents="none" className="snap">
          <rect x={-5 * px} y={-5 * px} width={10 * px} height={10 * px} strokeWidth={2 * px} />
          <text x={8 * px} y={-8 * px} fontSize={fs(11)}>{preview.snap.kind}</text>
        </g>
      )}

      <g transform={`translate(${vb.x + vb.w - 34 * px} ${vb.y + 40 * px}) rotate(${-north})`} className="north" pointerEvents="none">
        <circle r={16 * px} strokeWidth={px} />
        <path d={`M0 ${-13 * px} L${6 * px} ${7 * px} L0 ${3 * px} L${-6 * px} ${7 * px} Z`} />
        <text y={-20 * px} textAnchor="middle" fontSize={fs(12)}>N</text>
      </g>
      <g transform={`translate(${vb.x + 16 * px} ${vb.y + vb.h - 16 * px})`} pointerEvents="none" className="scale">
        {(() => {
          const ft = [1, 2, 5, 10, 20, 50].find((n) => n * view.k >= 60) ?? 100;
          return (
            <>
              <path d={`M0 ${-4 * px}V0H${ft}V${-4 * px}`} fill="none" strokeWidth={1.5 * px} />
              <text x={ft / 2} y={-6 * px} textAnchor="middle" fontSize={fs(11)}>{formatLength(ft, units)}</text>
            </>
          );
        })()}
      </g>
    </svg>
  );
});

/** A dimension: extension lines, the dimension line with ticks, and the length. */
function DimLine({ d, px, units, selected }: { d: Dim; px: number; units: Units; selected: boolean }) {
  const L = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
  if (L < 1e-6) return null;
  const ux = (d.x2 - d.x1) / L;
  const uy = (d.y2 - d.y1) / L;
  // Left of the direction 1 -> 2 on screen.
  const nx = uy;
  const ny = -ux;
  const a = { x: d.x1 + nx * d.off, y: d.y1 + ny * d.off };
  const b = { x: d.x2 + nx * d.off, y: d.y2 + ny * d.off };
  const over = Math.sign(d.off || 1) * 4 * px;
  const tick = 5 * px;
  let ang = (Math.atan2(uy, ux) * 180) / Math.PI;
  if (ang > 90 || ang <= -90) ang += 180;
  const mx = (a.x + b.x) / 2 + nx * Math.sign(d.off || 1) * 5 * px;
  const my = (a.y + b.y) / 2 + ny * Math.sign(d.off || 1) * 5 * px;
  return (
    <g data-hit={`dim:${d.id}`} className={selected ? 'dim sel' : 'dim'} strokeWidth={px}>
      <line x1={d.x1 + nx * 2 * px * Math.sign(d.off || 1)} y1={d.y1 + ny * 2 * px * Math.sign(d.off || 1)} x2={a.x + nx * over} y2={a.y + ny * over} />
      <line x1={d.x2 + nx * 2 * px * Math.sign(d.off || 1)} y1={d.y2 + ny * 2 * px * Math.sign(d.off || 1)} x2={b.x + nx * over} y2={b.y + ny * over} />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      <line x1={a.x - (ux + nx) * tick} y1={a.y - (uy + ny) * tick} x2={a.x + (ux + nx) * tick} y2={a.y + (uy + ny) * tick} strokeWidth={1.6 * px} />
      <line x1={b.x - (ux + nx) * tick} y1={b.y - (uy + ny) * tick} x2={b.x + (ux + nx) * tick} y2={b.y + (uy + ny) * tick} strokeWidth={1.6 * px} />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={10 * px} />
      <text x={mx} y={my} fontSize={12 * px} textAnchor="middle" dominantBaseline="middle" transform={`rotate(${ang} ${mx} ${my})`} stroke="none">
        {formatLength(L, units)}
      </text>
    </g>
  );
}
