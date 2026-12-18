import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { formatLength, planBox, roomSizes, ROOM_RULES, wallCorners, type PlanDoc, type Room } from '../geometry';

export type SizeMode = 'inside' | 'centre' | 'outside';

interface Props {
  plan: PlanDoc;
  selected: string | null;
  sizeMode: SizeMode;
  onSelect: (id: string | null) => void;
  /** Called while dragging with the room's new position; `done` on release. */
  onMove: (id: string, x: number, y: number, done: boolean) => void;
}

const SNAP = 1 / 12; // drag in whole inches

export function PlanView({ plan, selected, sizeMode, onSelect, onMove }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; x: number; y: number; moved: boolean } | null>(null);
  const [frame, setFrame] = useState<string | null>(null);

  // Frame the plan once per room count, so dragging does not shift the view.
  const view = useMemo(() => {
    const b = planBox(plan.rooms) ?? { x: 0, y: 0, w: 30, h: 30 };
    const m = 4;
    return `${b.x - m} ${b.y - m} ${b.w + 2 * m} ${b.h + 2 * m}`;
  }, [plan.rooms.length, frame]);

  const toPlan = (e: { clientX: number; clientY: number }) => {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!el || !m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const down = (e: RPointerEvent, r: Room) => {
    e.stopPropagation();
    onSelect(r.id);
    const p = toPlan(e);
    drag.current = { id: r.id, dx: p.x - r.x, dy: p.y - r.y, x: r.x, y: r.y, moved: false };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toPlan(e);
    const x = Math.round((p.x - d.dx) / SNAP) * SNAP;
    const y = Math.round((p.y - d.dy) / SNAP) * SNAP;
    if (x === d.x && y === d.y) return;
    d.x = x;
    d.y = y;
    d.moved = true;
    onMove(d.id, x, y, false);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) onMove(d.id, d.x, d.y, true);
  };

  const box = planBox(plan.rooms);
  const fontFor = (r: Room) => Math.max(0.45, Math.min(0.9, r.w / 9, r.h / 4));

  return (
    <div className="plan-wrap">
      <svg
        ref={svg}
        className="plan"
        viewBox={view}
        role="img"
        aria-label={`Floor plan of ${plan.name} with ${plan.rooms.length} rooms`}
        onPointerDown={() => onSelect(null)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <defs>
          <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
            <path d="M1 0H0V1" fill="none" stroke="var(--grid)" strokeWidth="0.02" />
          </pattern>
        </defs>
        <rect x="-500" y="-500" width="1000" height="1000" fill="url(#grid)" />
        {plan.rooms.map((r) => (
          <rect
            key={r.id}
            data-room={r.id}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            fill={ROOM_RULES[r.type].colour}
            fillOpacity={0.55}
            className={r.id === selected ? 'room sel' : 'room'}
            onPointerDown={(e) => down(e, r)}
          />
        ))}
        {plan.walls.map((w) => (
          <polygon key={w.id} points={wallCorners(w).map((p) => p.join(',')).join(' ')} className="wall" />
        ))}
        {plan.rooms.map((r) => {
          const s = roomSizes(r, plan.walls)[sizeMode];
          const f = fontFor(r);
          return (
            <g key={r.id} className="label" style={{ fontSize: f }} pointerEvents="none">
              <text x={r.x + r.w / 2} y={r.y + r.h / 2 - f * 0.2} textAnchor="middle">{r.label}</text>
              <text x={r.x + r.w / 2} y={r.y + r.h / 2 + f * 1.05} textAnchor="middle" className="size">
                {formatLength(s.w, plan.units)} × {formatLength(s.h, plan.units)}
              </text>
            </g>
          );
        })}
        {box && (
          <g transform={`translate(${box.x + box.w + 2.2} ${box.y - 1.5}) rotate(${-plan.north})`} className="north" pointerEvents="none">
            <circle r="1.1" />
            <path d="M0 -0.9 L0.4 0.5 L0 0.25 L-0.4 0.5 Z" />
            <text y="-1.4" textAnchor="middle">N</text>
          </g>
        )}
      </svg>
      <button type="button" className="ghost fit" onClick={() => setFrame(String(Date.now()))} title="Fit the plan to the view">Fit</button>
    </div>
  );
}
