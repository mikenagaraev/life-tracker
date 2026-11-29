import { useRef, useState } from 'react';
import { pref } from '../core/db';
import { Icon } from '../core/icons';
import { toast } from '../core/ui';
import type { Category } from './logic';
import { useDay } from './store';

export interface Added { cat: string; row?: number; oneId?: string }

/**
 * «Новое дело»: постоянное — строка в таблице (только онлайн, один запрос без повтора, дубли сервер отклоняет);
 * «на этот день» — разовое через очередь, работает и без сети.
 */
export function AddTaskBox({ cat: fixed, cats, onAdded }: { cat?: Category; cats?: Category[]; onAdded: (a: Added) => void }) {
  const structTry = useDay((s) => s.structTry);
  const addOneOff = useDay((s) => s.addOneOff);
  const offline = useDay((s) => s.net === 'offline');
  const [text, setText] = useState('');
  const [catName, setCatName] = useState(() => fixed?.name || pref('day:addCat') || cats?.[0]?.name || '');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false); // мгновенная блокировка: состояние экрана между двумя быстрыми касаниями не успевает обновиться
  const [err, setErr] = useState('');
  const target = fixed || cats?.find((c) => c.name === catName) || cats?.[0];
  const name = text.trim();

  async function permanent() {
    if (!name || !target || inFlight.current) return;
    inFlight.current = true;
    setBusy(true); setErr('');
    const r = await structTry('addTask', [target.row, name]);
    inFlight.current = false;
    setBusy(false);
    if (!r.ok) { setErr(r.error); return; }
    setText('');
    toast(`«${name}» — постоянное дело в «${target.name}»`);
    onAdded({ cat: target.name, row: typeof r.result === 'number' ? r.result : undefined });
  }
  function oneDay() {
    if (!name || !target || inFlight.current) return;
    const oneId = addOneOff(name, target.name);
    setText(''); setErr('');
    toast(`«${name}» — на этот день`);
    onAdded({ cat: target.name, oneId });
  }

  return (
    <div className="col" style={{ gap: 8 }}>
      {cats && (
        <label className="col" style={{ gap: 4 }}><span className="label">Категория</span>
          <select className="field" value={target?.name || ''} style={{ height: 44, padding: '0 10px' }}
            onChange={(e) => { setCatName(e.target.value); pref('day:addCat', e.target.value); setErr(''); }}>
            {cats.map((c) => <option key={c.row} value={c.name}>{c.name}</option>)}
          </select>
        </label>
      )}
      <input className="field" value={text} placeholder="Новое дело" maxLength={200} aria-label={`Новое дело${target ? ` в «${target.name}»` : ''}`}
        onChange={(e) => { setText(e.target.value); if (err) setErr(''); }} style={{ height: 44, padding: '0 12px' }} />
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="chip on" style={{ flex: 1, height: 40 }} disabled={!name || busy || offline} onClick={permanent}>
          {busy ? 'Добавляю…' : '+ Постоянное'}
        </button>
        <button type="button" className="chip" style={{ flex: 1, height: 40 }} disabled={!name || busy} onClick={oneDay}>+ На этот день</button>
      </div>
      {err && <div className="banner err" role="alert" style={{ padding: '10px 12px' }}><Icon name="alert" size={18} /><div>{err}</div></div>}
      {offline && !err && <div className="muted">Без интернета можно добавить только на этот день — постоянные дела меняют таблицу.</div>}
    </div>
  );
}
