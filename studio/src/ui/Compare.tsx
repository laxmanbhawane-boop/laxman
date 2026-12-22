import { useEffect, useState } from 'react';
import { carpetTotal, formatArea, houseNumber, NUMBER_MEANING, vastuScore, type PlanDoc } from '../geometry';
import type { ProjectMeta, ProjectStore } from '../data/store';

const MAX = 5;

/** Plans side by side: carpet area, Vastu score and house number. */
export function Compare({ store, onOpen }: { store: ProjectStore; onOpen: (id: string) => void }) {
  const [list, setList] = useState<ProjectMeta[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [docs, setDocs] = useState<Record<string, PlanDoc>>({});
  const [err, setErr] = useState('');

  useEffect(() => {
    store.list().then((l) => {
      setList(l);
      setPicked(l.slice(0, Math.min(MAX, l.length)).map((p) => p.id));
    }, (e: Error) => setErr(e.message));
  }, [store]);

  useEffect(() => {
    for (const id of picked) {
      if (docs[id]) continue;
      store.get(id).then((p) => setDocs((d) => ({ ...d, [id]: p.doc })), (e: Error) => setErr(e.message));
    }
  }, [picked, docs, store]);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX ? p : [...p, id]));

  const rows = picked.map((id) => ({ id, doc: docs[id] })).filter((r): r is { id: string; doc: PlanDoc } => !!r.doc);
  const figs = rows.map(({ id, doc }) => {
    const hn = doc.flatNo ? houseNumber(doc.flatNo) : null;
    return { id, doc, carpet: carpetTotal(doc), vastu: vastuScore(doc), hn };
  });
  const best = (f: (x: (typeof figs)[number]) => number) => Math.max(...figs.map(f));

  return (
    <main className="projects compare">
      <h1>Compare flats</h1>
      <p className="muted">Pick up to {MAX} plans. Give each plan its flat number in the editor (Properties, with nothing selected) to see its house number.</p>
      {err && <p className="banner warn" role="alert">{err}</p>}
      {list === null ? (
        <p className="muted">Loading…</p>
      ) : list.length < 2 ? (
        <div className="empty"><p>Draw at least two flats to compare them.</p></div>
      ) : (
        <>
          <div className="chips" role="group" aria-label="Plans to compare">
            {list.map((p) => (
              <button type="button" key={p.id} className={picked.includes(p.id) ? 'chip on' : 'chip'} aria-pressed={picked.includes(p.id)} onClick={() => toggle(p.id)} disabled={!picked.includes(p.id) && picked.length >= MAX}>
                {p.name}
              </button>
            ))}
          </div>
          {figs.length > 0 && (
            <div className="scroll">
              <table className="table cmp">
                <thead>
                  <tr>
                    <th scope="col">What</th>
                    {figs.map((f) => (
                      <th scope="col" key={f.id}>
                        <button type="button" className="linkish" onClick={() => onOpen(f.id)}>{f.doc.name}</button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Flat number</th>
                    {figs.map((f) => <td key={f.id}>{f.doc.flatNo ?? <span className="muted">not set</span>}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Carpet area (drawn, inside)</th>
                    {figs.map((f) => <td key={f.id} className={figs.length > 1 && f.carpet === best((x) => x.carpet) ? 'win' : ''}>{formatArea(f.carpet, f.doc.units)}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Vastu score</th>
                    {figs.map((f) => (
                      <td key={f.id} className={figs.length > 1 && f.vastu.score === best((x) => x.vastu.score) ? 'win' : ''}>
                        <strong>{f.vastu.score}</strong> / 100
                        <div className="meter" aria-hidden="true"><span style={{ width: `${f.vastu.score}%` }} /></div>
                        <small className="muted">{f.vastu.good} good · {f.vastu.ok} acceptable · {f.vastu.avoid} avoid</small>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Rooms to avoid where they are</th>
                    {figs.map((f) => <td key={f.id}>{f.vastu.avoidRooms.length ? f.vastu.avoidRooms.join(', ') : 'None'}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">House number (numerology)</th>
                    {figs.map((f) => {
                      const hn = f.hn;
                      if (!hn || !hn.value) return <td key={f.id} className="muted">Set the flat number</td>;
                      const m = NUMBER_MEANING[hn.value]!;
                      return (
                        <td key={f.id}>
                          <span className={`tag ${m.tone}`}>{hn.value} · {m.planet}</span>
                          <div className="small">{hn.working}</div>
                          <div className="small muted">{m.meaning}</div>
                          {hn.withLetters && (
                            <div className="small muted">
                              With "{hn.withLetters.letters}": {hn.withLetters.chaldean === hn.withLetters.pythagorean
                                ? hn.withLetters.chaldean
                                : `${hn.withLetters.chaldean} (Chaldean) or ${hn.withLetters.pythagorean} (Pythagorean)`}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          <p className="muted small">
            The Vastu score counts each room twice (moving a room needs construction) and each item and marker once: Good counts fully, Acceptable half.
            House-number numerology is a tradition, not a measurement, and readings differ between numerologists: use it only as a tie-breaker.
          </p>
        </>
      )}
    </main>
  );
}
