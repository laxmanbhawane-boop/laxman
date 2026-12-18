import { useEffect, useState } from 'react';
import { formatLength, parseLength, parseRoomSize, type Units } from '../geometry';

/** A length box that reads typed sizes like 12'6" when you press Enter or leave it. */
export function LengthInput({ value, units, onChange, label, min }: { value: number; units: Units; onChange: (v: number) => void; label: string; min?: number }) {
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

/** A W x L box for two sizes at once, such as a room's inside size. */
export function SizeInput({ w, h, units, onChange, label }: { w: number; h: number; units: Units; onChange: (w: number, h: number) => void; label: string }) {
  const show = () => `${formatLength(w, units)} x ${formatLength(h, units)}`;
  const [text, setText] = useState(show());
  const [bad, setBad] = useState(false);
  useEffect(() => setText(show()), [w, h, units]);
  const commit = () => {
    const s = parseRoomSize(text, units);
    setBad(!s);
    if (s && (Math.abs(s.w - w) > 1e-9 || Math.abs(s.h - h) > 1e-9)) onChange(s.w, s.h);
  };
  return (
    <label className="field">
      <span>{label}</span>
      <input value={text} aria-invalid={bad} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />
    </label>
  );
}
